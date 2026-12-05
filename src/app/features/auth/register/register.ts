import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SupabaseService } from '../../../services/supabase';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class Register {
  private fb = inject(FormBuilder);
  private supabase = inject(SupabaseService);
  private router = inject(Router);

  // Matches all 5 formControlName fields in your register.html
  registerForm: FormGroup = this.fb.group({
    fullName: ['', [Validators.required]],
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirmPassword: ['', [Validators.required]]
  });

  errorMessage = signal<string>('');
  isSubmitting = signal<boolean>(false);

  async onRegister(): Promise<void> {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.errorMessage.set('Please fill in all fields (password must be at least 6 characters).');
      return;
    }

    const { fullName, email, username, password, confirmPassword } = this.registerForm.value;

    // Check that Password and Confirm Password match
    if (password !== confirmPassword) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMessage.set('');

    // Save full_name and username inside Supabase user_metadata
    const { error } = await this.supabase.client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          username: username
        }
      }
    });

    this.isSubmitting.set(false);

    if (error) {
      this.errorMessage.set(error.message);
      return;
    }

    // Redirects to Dashboard and initializes this user's isolated tasks
    this.router.navigate(['/dashboard']);
  }

  onCancel(): void {
    this.router.navigate(['/login']);
  }
}
