import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { SupabaseService } from './supabase.service';
import { of, throwError } from 'rxjs';

describe('AuthService', () => {
  let service: AuthService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockSupabaseClient: any;

  beforeEach(() => {
    // Mock Supabase client
    mockSupabaseClient = {
      auth: {
        getSession: jasmine.createSpy('getSession').and.returnValue(
          Promise.resolve({ data: { session: null }, error: null })
        ),
        onAuthStateChange: jasmine.createSpy('onAuthStateChange').and.returnValue({
          data: { subscription: { unsubscribe: jasmine.createSpy() } }
        }),
        signUp: jasmine.createSpy('signUp'),
        signInWithPassword: jasmine.createSpy('signInWithPassword'),
        signOut: jasmine.createSpy('signOut')
      },
      from: jasmine.createSpy('from').and.returnValue({
        insert: jasmine.createSpy('insert').and.returnValue({
          then: jasmine.createSpy('then')
        }),
        select: jasmine.createSpy('select').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            single: jasmine.createSpy('single')
          })
        }),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq')
        })
      })
    };

    // Mock SupabaseService
    mockSupabaseService = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: SupabaseService, useValue: mockSupabaseService }
      ]
    });

    service = TestBed.inject(AuthService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('signUp', () => {
    it('should sign up a user successfully', (done) => {
      const mockUser = { id: '123', email: 'test@example.com' };
      const credentials = { email: 'test@example.com', password: 'password123' };

      mockSupabaseClient.auth.signUp.and.returnValue(
        Promise.resolve({ 
          data: { user: mockUser }, 
          error: null 
        })
      );

      service.signUp(credentials).subscribe(response => {
        expect(response.error).toBeNull();
        expect(mockSupabaseClient.auth.signUp).toHaveBeenCalledWith({
          email: credentials.email,
          password: credentials.password
        });
        done();
      });
    });

    it('should handle sign up error', (done) => {
      const credentials = { email: 'test@example.com', password: 'password123' };
      const errorMessage = 'Email already exists';

      mockSupabaseClient.auth.signUp.and.returnValue(
        Promise.resolve({ 
          data: { user: null }, 
          error: { message: errorMessage } 
        })
      );

      service.signUp(credentials).subscribe(response => {
        expect(response.error).toBe(errorMessage);
        expect(response.user).toBeNull();
        done();
      });
    });
  });

  describe('signIn', () => {
    it('should sign in a user successfully', (done) => {
      const mockUser = { id: '123', email: 'test@example.com' };
      const credentials = { email: 'test@example.com', password: 'password123' };

      mockSupabaseClient.auth.signInWithPassword.and.returnValue(
        Promise.resolve({ 
          data: { user: mockUser }, 
          error: null 
        })
      );

      service.signIn(credentials).subscribe(response => {
        expect(response.error).toBeNull();
        expect(mockSupabaseClient.auth.signInWithPassword).toHaveBeenCalledWith({
          email: credentials.email,
          password: credentials.password
        });
        done();
      });
    });

    it('should handle sign in error', (done) => {
      const credentials = { email: 'test@example.com', password: 'wrongpassword' };
      const errorMessage = 'Invalid credentials';

      mockSupabaseClient.auth.signInWithPassword.and.returnValue(
        Promise.resolve({ 
          data: { user: null }, 
          error: { message: errorMessage } 
        })
      );

      service.signIn(credentials).subscribe(response => {
        expect(response.error).toBe(errorMessage);
        expect(response.user).toBeNull();
        done();
      });
    });
  });

  describe('signOut', () => {
    it('should sign out successfully', (done) => {
      mockSupabaseClient.auth.signOut.and.returnValue(
        Promise.resolve({ error: null })
      );

      service.signOut().subscribe(response => {
        expect(response.error).toBeNull();
        expect(mockSupabaseClient.auth.signOut).toHaveBeenCalled();
        done();
      });
    });

    it('should handle sign out error', (done) => {
      const errorMessage = 'Sign out failed';
      mockSupabaseClient.auth.signOut.and.returnValue(
        Promise.resolve({ error: { message: errorMessage } })
      );

      service.signOut().subscribe(response => {
        expect(response.error).toBe(errorMessage);
        done();
      });
    });
  });

  describe('getCurrentUser', () => {
    it('should return current user', () => {
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Set the current user
      (service as any).currentUserSubject.next(mockUser);

      const currentUser = service.getCurrentUser();
      expect(currentUser).toEqual(mockUser);
    });

    it('should return null when no user is logged in', () => {
      const currentUser = service.getCurrentUser();
      expect(currentUser).toBeNull();
    });
  });

  describe('isAuthenticated$', () => {
    it('should emit true when user is authenticated', (done) => {
      const mockUser = {
        id: '123',
        email: 'test@example.com',
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Set the current user first
      (service as any).currentUserSubject.next(mockUser);

      service.isAuthenticated$.subscribe(isAuthenticated => {
        expect(isAuthenticated).toBe(true);
        done();
      });
    });

    it('should emit false when user is not authenticated', (done) => {
      // Ensure no user is set first
      (service as any).currentUserSubject.next(null);

      service.isAuthenticated$.subscribe(isAuthenticated => {
        expect(isAuthenticated).toBe(false);
        done();
      });
    });
  });
});