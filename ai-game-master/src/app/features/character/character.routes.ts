import { Routes } from '@angular/router';
import { CharacterCreationComponent } from './character-creation/character-creation.component';
import { CharacterListComponent } from './character-list/character-list.component';

export const characterRoutes: Routes = [
  { path: '', component: CharacterListComponent },
  { path: 'create', component: CharacterCreationComponent },
  { path: '**', redirectTo: '' }
];