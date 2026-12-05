// src/app/services/supabase.ts
import { Injectable, inject } from '@angular/core';
import { SupabaseClient, User } from '@supabase/supabase-js';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from '../core/services/auth';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private auth = inject(AuthService);
  readonly client: SupabaseClient = this.auth.supabase; // Reuses the single client!

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  currentUser$ = this.currentUserSubject.asObservable();

  constructor() {
    this.client.auth.getUser().then(({ data }) => {
      this.currentUserSubject.next(data.user ?? null);
    });

    this.client.auth.onAuthStateChange((_event, session) => {
      this.currentUserSubject.next(session?.user ?? null);
    });
  }

  get currentUserId(): string | undefined {
    return this.auth.currentUser()?.id ?? this.currentUserSubject.value?.id;
  }

  async signUp(email: string, password: string, fullName?: string) {
    return await this.client.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });
  }

  async signIn(email: string, password: string) {
    return await this.auth.signIn(email, password);
  }

  async signOut() {
    return await this.auth.signOut();
  }
}
