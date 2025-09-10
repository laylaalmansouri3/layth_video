import { Component, ChangeDetectionStrategy, signal, inject, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LoginComponent } from './components/login/login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { VideosComponent } from './components/videos/videos.component';
import { UsersComponent } from './components/users/users.component';
import { UploadComponent } from './components/upload/upload.component';
import { DataService, Video } from './services/data.service';
import { AuthService } from './services/auth.service';

type Page = 'dashboard' | 'videos' | 'users' | 'upload';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LoginComponent,
    DashboardComponent,
    VideosComponent,
    UsersComponent,
    UploadComponent
  ],
})
export class AppComponent {
  dataService = inject(DataService);
  authService = inject(AuthService);
  
  isAuthenticated = this.authService.isAuthenticated;
  currentPage = signal<Page>('dashboard');
  
  selectedVideo = signal<Video | null>(null);
  videoToEdit = signal<Video | null>(null);
  editedDescription = signal('');

  constructor() {
    effect(() => {
      if (this.isAuthenticated()) {
        this.currentPage.set('dashboard');
        // Prime the user cache on login
        this.dataService.getUsers().subscribe();
      }
    });
  }

  logout() {
    this.authService.logout();
  }

  navigate(page: Page) {
    this.currentPage.set(page);
  }

  playVideo(video: Video) {
    this.selectedVideo.set(video);
  }

  closePlayer() {
    this.selectedVideo.set(null);
  }

  handleEditVideo(video: Video) {
    this.videoToEdit.set(video);
    this.editedDescription.set(video.description);
  }

  cancelEdit() {
    this.videoToEdit.set(null);
    this.editedDescription.set('');
  }

  saveVideoDescription() {
    const video = this.videoToEdit();
    if (video && this.editedDescription()) {
      this.dataService.updateVideoDescription(video.video_id, this.editedDescription()).subscribe({
        next: () => {
          // Refresh videos list after editing
          this.dataService.refreshVideos();
          this.cancelEdit();
        },
        error: (err) => console.error('Failed to update video description', err)
      });
    }
  }
}