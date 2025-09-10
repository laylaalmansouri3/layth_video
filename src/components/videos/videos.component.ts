import { Component, ChangeDetectionStrategy, inject, signal, output, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { DataService, Video } from '../../services/data.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-videos',
  standalone: true,
  imports: [CommonModule, NgOptimizedImage],
  templateUrl: './videos.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideosComponent implements OnInit, OnDestroy {
  dataService = inject(DataService);
  videos = signal<Video[]>([]);
  watchVideo = output<Video>();
  editVideo = output<Video>();
  private videosSub!: Subscription;

  ngOnInit() {
    this.videosSub = this.dataService.videos$.subscribe(data => this.videos.set(data));
    this.dataService.refreshVideos();
  }

  ngOnDestroy() {
    if (this.videosSub) {
      this.videosSub.unsubscribe();
    }
  }

  onWatch(video: Video) {
    this.watchVideo.emit(video);
  }

  onEdit(video: Video) {
    this.editVideo.emit(video);
  }

  onDelete(video: Video) {
    if (confirm(`هل أنت متأكد من حذف الفيديو "${video.description}"؟`)) {
      this.dataService.deleteVideo(video.video_id).subscribe({
        next: () => {
          this.dataService.refreshVideos();
        },
        error: (err) => console.error('Failed to delete video', err)
      });
    }
  }

  getUserName(userId: number): string {
    return this.dataService.getUserById(userId)?.username ?? 'مستخدم غير معروف';
  }
}