import { Routes } from '@angular/router';
import { GameComponent } from './game/game.component';
import { CampaignSelectionComponent } from '../campaign/campaign-selection/campaign-selection.component';

export const gameRoutes: Routes = [
  { path: '', component: CampaignSelectionComponent },
  { path: 'play/:campaignId', component: GameComponent },
  { path: '**', redirectTo: '' }
];