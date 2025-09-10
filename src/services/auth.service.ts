import { Injectable, signal, inject, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { User } from './data.service';

export interface AuthResponse {
  token: string;
  user: User;
}

const AUTH_TOKEN_KEY = 'auth_token';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private API_URL = 'http://localhost/layth/api';
  
  currentUser = signal<User | null>(null);
  authToken = signal<string | null>(localStorage.getItem(AUTH_TOKEN_KEY));

  isAuthenticated = computed(() => !!this.authToken());

  constructor() {
    // Potentially fetch user profile if token exists on app load
    // For now, we assume user data is fetched on login
  }

  login(credentials: { email: string, password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/login.php`, credentials).pipe(
      tap(response => {
        localStorage.setItem(AUTH_TOKEN_KEY, response.token);
        this.authToken.set(response.token);
        this.currentUser.set(response.user);
      })
    );
  }

  logout() {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    this.authToken.set(null);
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return this.authToken();
  }
}
