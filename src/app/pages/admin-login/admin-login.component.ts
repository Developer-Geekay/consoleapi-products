import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './admin-login.component.html',
  styleUrl: './admin-login.component.css'
})
export class AdminLoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  username = '';
  password = '';
  showPassword = false;
  isLoading = false;
  error: string | null = null;

  handleLogin() {
    this.isLoading = true;
    this.error = null;

    this.authService.login({ username: this.username, password: this.password }).subscribe({
      next: (res) => {
        if (res.success) {
          this.router.navigate(['/admin']);
        } else {
          this.error = res.error || 'Invalid credentials';
        }
        this.isLoading = false;
      },
      error: (err) => {
        this.error = err.error?.error || 'Authentication failed';
        this.isLoading = false;
      }
    });
  }
}
