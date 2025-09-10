import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService, User } from '../../services/data.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './users.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersComponent {
  dataService = inject(DataService);
  users = signal<User[]>([]);
  isLoading = signal(false);
  loadError = signal('');

  constructor() {
    this.loadUsers();
  }

  loadUsers() {
    this.isLoading.set(true);
    this.loadError.set(''); // Clear previous errors
    this.dataService.getUsers().subscribe({
      next: (data) => {
        this.users.set(data);
        this.isLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        console.error('Failed to load users', err);
        this.loadError.set(this.extractErrorMessage(err));
        this.users.set([]); // Clear users on error
        this.isLoading.set(false);
      }
    });
  }
  
  onRoleChange(event: Event, user: User) {
    const selectElement = event.target as HTMLSelectElement;
    const newRole = selectElement.value as 'user' | 'admin';
    
    this.dataService.updateUserRole(user.user_id, newRole).subscribe({
      next: () => {
        // On success, refresh the user list to show the change from the server
        this.loadUsers();
      },
      error: (err: HttpErrorResponse) => {
        console.error('Failed to update user role', err);
        this.loadError.set(`فشل تحديث صلاحية المستخدم "${user.username}": ${this.extractErrorMessage(err)}`);
        // Optionally revert the dropdown on failure
        selectElement.value = user.role;
      }
    });
  }

  private extractErrorMessage(error: any): string {
    const defaultMessage = 'فشل تحميل البيانات. يرجى التحقق من اتصالك بالشبكة والمحاولة مرة أخرى.';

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