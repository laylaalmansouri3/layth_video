
import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent {
  dataService = inject(DataService);

  userCount = signal(0);
  videoCount = signal(0);

  constructor() {
    forkJoin({
      users: this.dataService.getUserCount(),
      videos: this.dataService.getVideoCount()
    }).subscribe(({users, videos}) => {
      this.userCount.set(users);
      this.videoCount.set(videos);
    });
  }
}