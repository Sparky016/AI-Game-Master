import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { AuthService } from '../../../core/services/auth.service';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockAuthService = jasmine.createSpyObj('AuthService', ['signIn']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, ReactiveFormsModule, RouterTestingModule],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize form with empty values', () => {
    expect(component.loginForm.get('email')?.value).toBe('');
    expect(component.loginForm.get('password')?.value).toBe('');
  });

  it('should validate required fields', () => {
    const emailControl = component.loginForm.get('email');
    const passwordControl = component.loginForm.get('password');

    emailControl?.markAsTouched();
    passwordControl?.markAsTouched();

    expect(emailControl?.hasError('required')).toBe(true);
    expect(passwordControl?.hasError('required')).toBe(true);
  });

  it('should validate email format', () => {
    const emailControl = component.loginForm.get('email');
    emailControl?.setValue('invalid-email');
    emailControl?.markAsTouched();

    expect(emailControl?.hasError('email')).toBe(true);
  });

  it('should validate password minimum length', () => {
    const passwordControl = component.loginForm.get('password');
    passwordControl?.setValue('123');
    passwordControl?.markAsTouched();

    expect(passwordControl?.hasError('minlength')).toBe(true);
  });

  it('should call AuthService.signIn on valid form submission', () => {
    const credentials = { email: 'test@example.com', password: 'password123' };
    mockAuthService.signIn.and.returnValue(of({ user: null, error: null }));

    component.loginForm.patchValue(credentials);
    component.onSubmit();

    expect(mockAuthService.signIn).toHaveBeenCalledWith(credentials);
  });

  it('should navigate to game on successful login', () => {
    const credentials = { email: 'test@example.com', password: 'password123' };
    mockAuthService.signIn.and.returnValue(of({ user: null, error: null }));

    component.loginForm.patchValue(credentials);
    component.onSubmit();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/game']);
  });

  it('should display error message on login failure', () => {
    const credentials = { email: 'test@example.com', password: 'wrongpassword' };
    const errorMessage = 'Invalid credentials';
    mockAuthService.signIn.and.returnValue(of({ user: null, error: errorMessage }));

    component.loginForm.patchValue(credentials);
    component.onSubmit();

    expect(component.errorMessage).toBe(errorMessage);
  });

  it('should handle service errors', () => {
    const credentials = { email: 'test@example.com', password: 'password123' };
    const errorMessage = 'Network error';
    mockAuthService.signIn.and.returnValue(throwError(() => ({ message: errorMessage })));

    component.loginForm.patchValue(credentials);
    component.onSubmit();

    expect(component.errorMessage).toBe(errorMessage);
  });

  it('should not submit invalid form', () => {
    component.onSubmit();

    expect(mockAuthService.signIn).not.toHaveBeenCalled();
    expect(component.loginForm.get('email')?.touched).toBe(true);
    expect(component.loginForm.get('password')?.touched).toBe(true);
  });

  it('should return correct field error messages', () => {
    const emailControl = component.loginForm.get('email');
    const passwordControl = component.loginForm.get('password');

    // Test required error
    emailControl?.markAsTouched();
    expect(component.getFieldError('email')).toBe('Email is required');

    // Test email format error
    emailControl?.setValue('invalid-email');
    expect(component.getFieldError('email')).toBe('Please enter a valid email address');

    // Test password minlength error
    passwordControl?.setValue('123');
    passwordControl?.markAsTouched();
    expect(component.getFieldError('password')).toBe('Password must be at least 6 characters');
  });
});