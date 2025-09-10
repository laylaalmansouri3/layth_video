import { Component, ChangeDetectionStrategy, signal, inject, viewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { HttpErrorResponse, HttpEventType } from '@angular/common/http';

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UploadComponent {
  dataService = inject(DataService);

  description = signal('');
  selectedFile = signal<File | null>(null);
  uploadProgress = signal(0);
  uploadStatus = signal<'idle' | 'success' | 'error' | 'uploading'>('idle');
  uploadError = signal('');
  
  fileInput = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.selectedFile.set(input.files[0]);
      this.uploadStatus.set('idle');
      this.uploadError.set('');
    }
  }

  onSubmit(): void {
    if (!this.selectedFile() || !this.description()) {
      return;
    }

    this.uploadStatus.set('uploading');
    this.uploadProgress.set(0);
    this.uploadError.set('');

    const formData = new FormData();
    formData.append('video', this.selectedFile()!);
    formData.append('description', this.description());

    this.dataService.uploadVideo(formData).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          if (event.total) {
            this.uploadProgress.set(Math.round(100 * (event.loaded / event.total)));
          }
        } else if (event.type === HttpEventType.Response) {
          this.handleUploadSuccess();
        }
      },
      error: (err: HttpErrorResponse) => {
        this.uploadStatus.set('error');
        this.uploadError.set(this.extractErrorMessage(err));
        console.error('Upload failed', err);
      }
    });
  }

  private handleUploadSuccess(): void {
    this.uploadStatus.set('success');
    this.dataService.refreshVideos(); // Refresh videos list in the app
    
    // Reset form
    this.description.set('');
    this.selectedFile.set(null);
    if (this.fileInput()) {
      this.fileInput()!.nativeElement.value = '';
    }

    // Hide success message after a delay
    setTimeout(() => {
      if (this.uploadStatus() === 'success') {
         this.uploadStatus.set('idle');
         this.uploadProgress.set(0);
      }
    }, 4000);
  }

  private extractErrorMessage(error: any): string {
    const defaultMessage = 'فشل رفع الفيديو. يرجى التحقق من اتصالك بالشبكة والمحاولة مرة أخرى.';

    if (error instanceof HttpErrorResponse) {
        if (!error.error && error.statusText) {
            return `خطأ ${error.status}: ${error.statusText}`;
        }
        return this.extractErrorMessage(error.error);
    }

    if (typeof error === 'string') {
        if (error.trim().startsWith('<')) {
            return 'حدث خطأ غير متوقع في الخادم.';
        }
        try {
            const parsedJson = JSON.parse(error);
            return this.extractErrorMessage(parsedJson);
        } catch (e) {
            return error;
        }
    }
    
    if (Array.isArray(error)) {
        const messages = error.map(item => this.extractErrorMessage(item)).filter(msg => msg !== defaultMessage);
        if (messages.length > 0) return messages.join(', ');
    }

    if (typeof error === 'object' && error !== null) {
        if (typeof error.message === 'string' && error.message) {
            return error.message;
        }
        if (typeof error.error === 'string' && error.error) {
            return error.error;
        }
        // Recurse into nested error objects
        if (typeof error.error === 'object' && error.error !== null) {
            return this.extractErrorMessage(error.error);
        }
        // Last resort for objects, try to find any string property.
        for (const key in error) {
            if (typeof error[key] === 'string') {
                return error[key];
            }
        }
    }

    return defaultMessage;
  }
}