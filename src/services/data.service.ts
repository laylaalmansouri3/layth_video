import { Injectable, signal, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { Observable, tap, map, BehaviorSubject } from 'rxjs';

export interface User {
  user_id: number;
  username: string;
  role: 'user' | 'admin';
  email: string;
  created_at: string;
}

export interface Video {
  video_id: number;
  user_id: number;
  video_path: string;
  thumbnail_path: string;
  description: string;
  upload_timestamp: string;
}

// واجهة جديدة لتمثيل الاستجابة الكاملة من users.php
export interface UsersApiResponse {
  data: User[];
  page: number;
  limit: number;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private http = inject(HttpClient);
  private API_URL = 'http://localhost/layth/api';

  private users = signal<User[]>([]);
  
  private videosSubject = new BehaviorSubject<Video[]>([]);
  videos$ = this.videosSubject.asObservable();

  getUsers(): Observable<User[]> {
    // نتوقع الآن استلام كائن يطابق UsersApiResponse
    return this.http.get<UsersApiResponse>(`${this.API_URL}/users.php`).pipe(
      // نستخدم map لاستخراج مصفوفة المستخدمين من الخاصية 'data'
      map(response => response.data),
      tap(users => this.users.set(users))
    );
  }
  
  getVideos(): Observable<Video[]> {
    return this.http.get<Video[]>(`${this.API_URL}/videos.php`).pipe(
      tap(videos => this.videosSubject.next(videos))
    );
  }

  refreshVideos() {
    this.getVideos().subscribe();
  }

  getUserCount(): Observable<number> {
    // هذه الدالة ستستمر بالعمل بشكل صحيح لأنها تعتمد على خرج دالة getUsers المعدلة
    return this.getUsers().pipe(map(users => users.length));
  }

  getVideoCount(): Observable<number> {
    return this.getVideos().pipe(map(videos => videos.length));
  }

  getUserById(id: number): User | undefined {
    return this.users().find(u => u.user_id === id);
  }

  updateUserRole(userId: number, newRole: 'user' | 'admin'): Observable<any> {
    const url = `${this.API_URL}/users.php?id=${userId}`;
    const body = new FormData();
    body.append('_method', 'PATCH');
    body.append('role', newRole);
    return this.http.post(url, body);
  }

  uploadVideo(formData: FormData): Observable<HttpEvent<any>> {
    return this.http.post(`${this.API_URL}/upload.php`, formData, {
      reportProgress: true,
      observe: 'events'
    });
  }

  updateVideoDescription(videoId: number, newDescription: string): Observable<any> {
    const url = `${this.API_URL}/videos.php?id=${videoId}`;
    const body = new FormData();
    body.append('_method', 'PATCH');
    body.append('description', newDescription);
    return this.http.post(url, body);
  }

  deleteVideo(videoId: number): Observable<any> {
    return this.http.delete(`${this.API_URL}/videos.php?id=${videoId}`);
  }
}
