import { computed, Service, signal } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

@Service()
export class AuthService {
    readonly supabase: SupabaseClient;
    readonly currentUser = signal<User | null>(null);
    readonly username = computed(() => {
    const user = this.currentUser();
    if (!user) return '';
    return (user.user_metadata?.['username'] as string) || user.email || 'User';
  });  
  
  constructor() {
    this.supabase = createClient(
      environment.supabaseUrl,
      environment.supabaseKey
    );

    this.supabase.auth.getSession().then(({ data }) => {
      this.currentUser.set(data.session?.user ?? null);
    });

    this.supabase.auth.onAuthStateChange((_event, session) => {
      this.currentUser.set(session?.user ?? null);
    });
  }

  signUp(email: string, password: string, fullName: string, username: string) {
    return this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          username: username
        }
      }
    });
  }

  signIn(email: string, password: string) {
    return this.supabase.auth.signInWithPassword({ email, password });
  }

  resetPassword(email: string) {
    return this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`
    });
  }

  updatePassword(newPassword: string) {
    return this.supabase.auth.updateUser({ password: newPassword });
  }

  signOut() {
    return this.supabase.auth.signOut();
  }

  // Add inside AuthService in src/app/core/services/auth.ts

  readonly avatarUrl = computed(() => {
    const user = this.currentUser();
    return (user?.user_metadata?.['avatar_url'] as string) || 'images/profile.png';
  });


async updateProfile(fullName: string, username: string, avatarUrl?: string) {
  const metadata: Record<string, any> = {
    full_name: fullName,
    username: username
  };
  if (avatarUrl) {
    metadata['avatar_url'] = avatarUrl;
  }

  const { data, error } = await this.supabase.auth.updateUser({
    data: metadata
  });

  if (!error && data.user) {
    this.currentUser.set(data.user);
  }

  return { data, error };
}

}
