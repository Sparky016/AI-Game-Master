import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { Component } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { AuthGuard } from '../../core/guards/auth.guard';
import { GuestGuard } from '../../core/guards/guest.guard';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { ProfileComponent } from './profile/profile.component';

// Mock components for testing
@Component({ 
  template: 'Game Component',
  standalone: true
})
class MockGameComponent { }

@Component({ 
  template: 'Home Component',
  standalone: true
})
class MockHomeComponent { }

describe('Authentication Integration', () => {
  let authService: jasmine.SpyObj<AuthService>;
  let router: Router;
  let location: Location;

  beforeEach(async () => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', 
      ['signIn', 'signUp', 'signOut', 'getCurrentUser'], 
      {
        isAuthenticated$: of(false),
        currentUser$: of(null)
      }
    );

    await TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: '', component: MockHomeComponent },
          { 
            path: 'auth/login', 
            component: LoginComponent,
            canActivate: [GuestGuard]
          },
          { 
            path: 'auth/register', 
            component: RegisterComponent,
            canActivate: [GuestGuard]
          },
          { 
            path: 'profile', 
            component: ProfileComponent,
            canActivate: [AuthGuard]
          },
          { 
            path: 'game', 
            component: MockGameComponent,
            canActivate: [AuthGuard]
          }
        ])
      ],

      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        AuthGuard,
        GuestGuard
      ]
    }).compileComponents();

    authService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    router = TestBed.inject(Router);
    location = TestBed.inject(Location);
  });

  describe('Route Protection', () => {
    it('should redirect unauthenticated users from protected routes to login', async () => {
      // Mock unauthenticated state
      Object.defineProperty(authService, 'isAuthenticated$', {
        value: of(false)
      });

      await router.navigate(['/game']);
      expect(location.path()).toBe('/auth/login');
    });

    it('should allow authenticated users to access protected routes', async () => {
      // Mock authenticated state
      Object.defineProperty(authService, 'isAuthenticated$', {
        value: of(true)
      });

      await router.navigate(['/game']);
      expect(location.path()).toBe('/game');
    });

    it('should redirect authenticated users away from guest-only routes', async () => {
      // Mock authenticated state
      Object.defineProperty(authService, 'isAuthenticated$', {
        value: of(true)
      });

      await router.navigate(['/auth/login']);
      expect(location.path()).toBe('/game');
    });

    it('should allow unauthenticated users to access guest-only routes', async () => {
      // Mock unauthenticated state
      Object.defineProperty(authService, 'isAuthenticated$', {
        value: of(false)
      });

      await router.navigate(['/auth/login']);
      expect(location.path()).toBe('/auth/login');
    });
  });

  describe('Authentication Flow', () => {
    it('should have proper route configuration for auth components', () => {
      const routes = router.config;
      
      const loginRoute = routes.find(r => r.path === 'auth/login');
      const registerRoute = routes.find(r => r.path === 'auth/register');
      const profileRoute = routes.find(r => r.path === 'profile');
      const gameRoute = routes.find(r => r.path === 'game');

      expect(loginRoute?.component).toBe(LoginComponent);
      expect(registerRoute?.component).toBe(RegisterComponent);
      expect(profileRoute?.component).toBe(ProfileComponent);
      expect(gameRoute?.component).toBe(MockGameComponent);

      expect(loginRoute?.canActivate).toContain(GuestGuard);
      expect(registerRoute?.canActivate).toContain(GuestGuard);
      expect(profileRoute?.canActivate).toContain(AuthGuard);
      expect(gameRoute?.canActivate).toContain(AuthGuard);
    });
  });
});