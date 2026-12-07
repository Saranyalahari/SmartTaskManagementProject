import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.css'
})
export class Settings implements OnInit {
  private authService = inject(AuthService);

  fullName = '';
  username = '';
  email = '';
  previewUrl = signal<string>('images/profile.png');

  newPassword = '';
  confirmPassword = '';

  profileMessage = signal<string>('');
  passwordMessage = signal<string>('');
  isSaving = signal<boolean>(false);

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.email = user.email || '';
      this.fullName = (user.user_metadata?.['full_name'] as string) || '';
      this.username = (user.user_metadata?.['username'] as string) || '';
      this.previewUrl.set(this.authService.avatarUrl());
    }
  }

  // Handles selecting an image file and resizing it to a lightweight avatar
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = 160; // Resizes to 160x160px for fast Supabase metadata storage
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, size, size);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        this.previewUrl.set(compressedDataUrl);
      };
      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  }

  async saveProfile(): Promise<void> {
    this.isSaving.set(true);
    this.profileMessage.set('');

    const { error } = await this.authService.updateProfile(
      this.fullName,
      this.username,
      this.previewUrl()
    );

    this.isSaving.set(false);
    this.profileMessage.set(
      error ? `Error: ${error.message}` : 'Profile and avatar updated successfully!'
    );
  }

  async changePassword(): Promise<void> {
    this.passwordMessage.set('');

    if (this.newPassword.length < 6) {
      this.passwordMessage.set('Error: Password must be at least 6 characters.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      this.passwordMessage.set('Error: Passwords do not match.');
      return;
    }

    const { error } = await this.authService.updatePassword(this.newPassword);
    if (error) {
      this.passwordMessage.set(`Error: ${error.message}`);
    } else {
      this.passwordMessage.set('Password updated successfully!');
      this.newPassword = '';
      this.confirmPassword = '';
    }
  }
}
