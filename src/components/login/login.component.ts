import { Component, ChangeDetectionStrategy, output, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  authService = inject(AuthService);

  email = '';
  password = '';
  loginError = signal('');
  isLoggingIn = signal(false);

  onSubmit() {
    this.isLoggingIn.set(true);
    this.loginError.set('');
    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        // Success is handled by the AuthService and AppComponent effect
      },
      error: (err: HttpErrorResponse) => {
        this.loginError.set(this.extractErrorMessage(err));
        this.isLoggingIn.set(false);
      },
      complete: () => {
        this.isLoggingIn.set(false);
      }
    });
  }

  private extractErrorMessage(error: any): string {
    const defaultMessage = 'فشل تسجيل الدخول. يرجى التحقق من بياناتك والمحاولة مرة أخرى.';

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

    if (typeof error === 'object' && error !== null) {
        if (typeof error.message === 'string' && error.message) {
            return error.message;
        }
        if (typeof error.error === 'string' && error.error) {
            return error.error;
        }
    }

    return defaultMessage;
  }
}
