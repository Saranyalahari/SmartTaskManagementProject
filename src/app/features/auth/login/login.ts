import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { SupabaseService } from '../../../services/supabase';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private fb = inject(FormBuilder);
  private supabase = inject(SupabaseService);
  private router = inject(Router);

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  errorMessage = signal<string>('');
  isSubmitting = signal<boolean>(false);

  async onLogin(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Please enter a valid email and password.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    const { email, password } = this.loginForm.value;
    const { error } = await this.supabase.signIn(email, password);

    this.isSubmitting.set(false);

    if (error) {
      this.errorMessage.set(error.message);
      return;
    }

    this.router.navigate(['/dashboard']);
  }

  onRegister(): void {
    this.router.navigate(['/register']);
  }

  async ForgotPassword(): Promise<void> {
    const email = this.loginForm.get('email')?.value;
    if (!email) {
      this.errorMessage.set('Enter your email above first to reset your password.');
      return;
    }
    const { error } = await this.supabase.client.auth.resetPasswordForEmail(email);
    if (error) {
      this.errorMessage.set(error.message);
    } else {
      this.errorMessage.set('Password reset link sent to your email.');
    }
  }
}
