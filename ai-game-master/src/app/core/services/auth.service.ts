import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, from, map, catchError, of, switchMap } from 'rxjs';
import { SupabaseService } from './supabase.service';
import { AuthCredentials, AuthResponse, UserProfile } from '../../models/user.model';
import { User } from '@supabase/supabase-js';
import { InputSanitizationService } from './input-sanitization.service';
import { RateLimitingService } from './rate-limiting.service';
import { SecurityHeadersService } from './security-headers.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private currentUserSubject = new BehaviorSubject<UserProfile | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.currentUser$.pipe(
    map(user => !!user)
  );

  constructor(
    private supabaseService: SupabaseService,
    private inputSanitizationService: InputSanitizationService,
    private rateLimitingService: RateLimitingService,
    private securityHeadersService: SecurityHeadersService
  ) {
    this.initializeAuth();
  }

  private async initializeAuth(): Promise<void> {
    try {
      const { data: { session } } = await this.supabaseService.client.auth.getSession();
      if (session?.user) {
        const userProfile = await this.getUserProfile(session.user.id);
        this.currentUserSubject.next(userProfile);
      }

      // Listen for auth state changes
      this.supabaseService.client.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          const userProfile = await this.getUserProfile(session.user.id);
          this.currentUserSubject.next(userProfile);
        } else {
          this.currentUserSubject.next(null);
        }
      });
    } catch (error) {
      console.error('Error initializing auth:', error);
      this.currentUserSubject.next(null);
    }
  }

  signUp(credentials: AuthCredentials): Observable<AuthResponse> {
    // Rate limiting for auth attempts
    return this.rateLimitingService.checkRateLimit('auth', credentials.email).pipe(
      switchMap(() => {
        // Sanitize input credentials
        try {
          const sanitizedEmail = this.inputSanitizationService.sanitizeEmail(credentials.email);
          const sanitizedCredentials = {
            ...credentials,
            email: sanitizedEmail
          };

          return from(
            this.supabaseService.client.auth.signUp({
              email: sanitizedCredentials.email,
              password: sanitizedCredentials.password
            })
          ).pipe(
            map(({ data, error }) => {
              if (error) {
                return { user: null, error: error.message };
              }
              
              if (data.user) {
                // Create user profile
                this.createUserProfile(data.user);
              }
              
              return { user: null, error: null }; // User will be set after email confirmation
            }),
            catchError(error => {
              return of({ user: null, error: error.message || 'Sign up failed' });
            })
          );
        } catch (sanitizationError: any) {
          return of({ user: null, error: `Input validation failed: ${sanitizationError.message}` });
        }
      })
    );
  }

  signIn(credentials: AuthCredentials): Observable<AuthResponse> {
    // Rate limiting for auth attempts
    return this.rateLimitingService.checkRateLimit('auth', credentials.email).pipe(
      switchMap(() => {
        // Sanitize input credentials
        try {
          const sanitizedEmail = this.inputSanitizationService.sanitizeEmail(credentials.email);
          const sanitizedCredentials = {
            ...credentials,
            email: sanitizedEmail
          };

          return from(
            this.supabaseService.client.auth.signInWithPassword({
              email: sanitizedCredentials.email,
              password: sanitizedCredentials.password
            })
          ).pipe(
            map(({ data, error }) => {
              if (error) {
                return { user: null, error: error.message };
              }
              
              // User profile will be set by the auth state change listener
              return { user: null, error: null };
            }),
            catchError(error => {
              return of({ user: null, error: error.message || 'Sign in failed' });
            })
          );
        } catch (sanitizationError: any) {
          return of({ user: null, error: `Input validation failed: ${sanitizationError.message}` });
        }
      })
    );
  }

  signOut(): Observable<{ error: string | null }> {
    return from(this.supabaseService.client.auth.signOut()).pipe(
      map(({ error }) => {
        if (!error) {
          this.currentUserSubject.next(null);
          // Clear security tokens on logout
          this.securityHeadersService.clearSecurityTokens();
        }
        return { error: error?.message || null };
      }),
      catchError(error => {
        return of({ error: error.message || 'Sign out failed' });
      })
    );
  }

  getCurrentUser(): UserProfile | null {
    return this.currentUserSubject.value;
  }

  updateProfile(updates: Partial<UserProfile>): Observable<{ error: string | null }> {
    const currentUser = this.getCurrentUser();
    if (!currentUser) {
      return of({ error: 'No authenticated user' });
    }

    // Sanitize email if provided
    try {
      if (updates.email) {
        updates.email = this.inputSanitizationService.sanitizeEmail(updates.email);
      }
    } catch (sanitizationError: any) {
      return of({ error: `Email validation failed: ${sanitizationError.message}` });
    }

    return from(
      this.supabaseService.client
        .from('profiles')
        .update({
          email: updates.email,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id)
    ).pipe(
      map(({ error }) => {
        if (!error && updates.email) {
          // Update the current user subject with new email
          const updatedUser = { ...currentUser, email: updates.email };
          this.currentUserSubject.next(updatedUser);
        }
        return { error: error?.message || null };
      }),
      catchError(error => {
        return of({ error: error.message || 'Profile update failed' });
      })
    );
  }

  private async createUserProfile(user: User): Promise<void> {
    try {
      const { error } = await this.supabaseService.client
        .from('profiles')
        .insert({
          id: user.id,
          email: user.email || '',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (error) {
        console.error('Error creating user profile:', error);
      }
    } catch (error) {
      console.error('Error creating user profile:', error);
    }
  }

  private async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const { data, error } = await this.supabaseService.client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        // If table doesn't exist, return null silently
        if (error.code === 'PGRST205') {
          console.warn('Profiles table not found. Please run database setup.');
          return null;
        }
        console.error('Error fetching user profile:', error);
        return null;
      }

      if (!data) {
        return null;
      }

      return {
        id: data.id,
        email: data.email,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      };
    } catch (error) {
      console.error('Error fetching user profile:', error);
      return null;
    }
  }
}