import { Component, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPassword {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly emailControl = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email]
  });

  readonly submitted = signal(false);
  readonly errorMessage = signal('');
  readonly isSubmitting = signal(false);

  async onResetPassword() {
    if (this.emailControl.invalid || this.isSubmitting()) {
      this.emailControl.markAsTouched();
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    try {
      const { error } = await this.authService.resetPassword(this.emailControl.getRawValue());
      if (error) throw error;

      this.submitted.set(true);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unable to send reset link.';
      this.errorMessage.set(message);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  backToLogin() {
    this.router.navigate(['/login']);
  }
}
