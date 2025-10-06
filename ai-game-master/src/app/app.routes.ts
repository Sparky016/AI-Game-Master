import { Routes } from '@angular/router';
import { HomeComponent } from './shared/components/home/home.component';
import { LoginComponent } from './features/auth/login/login.component';
import { RegisterComponent } from './features/auth/register/register.component';
import { ProfileComponent } from './features/auth/profile/profile.component';
import { SettingsComponent } from './features/settings/settings.component';
import { AuthGuard } from './core/guards/auth.guard';
import { GuestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', component: HomeComponent },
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
    path: 'settings', 
    component: SettingsComponent,
    canActivate: [AuthGuard]
  },
  { 
    path: 'character', 
    loadChildren: () => import('./features/character/character.routes').then(m => m.characterRoutes),
    canActivate: [AuthGuard]
  },
  { 
    path: 'game', 
    loadChildren: () => import('./features/game/game.routes').then(m => m.gameRoutes),
    canActivate: [AuthGuard]
  },
  { path: '**', redirectTo: '' }
];
