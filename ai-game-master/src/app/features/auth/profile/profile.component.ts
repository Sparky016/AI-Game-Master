import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { UserProfile } from '../../../models/user.model';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  profileForm: FormGroup;
  currentUser: UserProfile | null = null;
  isLoading = false;
  isUpdating = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.profileForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      if (user) {
        this.profileForm.patchValue({
          email: user.email
        });
      }
    });
  }

  onUpdateProfile(): void {
    if (this.profileForm.valid && !this.isUpdating) {
      this.isUpdating = true;
      this.errorMessage = '';
      this.successMessage = '';

      const updates = {
        email: this.profileForm.value.email
      };

      this.authService.updateProfile(updates).subscribe({
        next: (response) => {
          this.isUpdating = false;
          if (response.error) {
            this.errorMessage = response.error;
          } else {
            this.successMessage = 'Profile updated successfully!';
          }
        },
        error: (error) => {
          this.isUpdating = false;
          this.errorMessage = error.message || 'Profile update failed. Please try again.';
        }
      });
    } else {
      this.markFormGroupTouched();
    }
  }

  onSignOut(): void {
    this.isLoading = true;
    this.authService.signOut().subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.error) {
          this.errorMessage = response.error;
        } else {
          this.router.navigate(['/auth/login']);
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.message || 'Sign out failed. Please try again.';
      }
    });
  }

  private markFormGroupTouched(): void {
    Object.keys(this.profileForm.controls).forEach(key => {
      const control = this.profileForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
    }
    return '';
  }
}