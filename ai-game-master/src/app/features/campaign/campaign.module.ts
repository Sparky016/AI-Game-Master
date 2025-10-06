import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { CampaignSelectionComponent } from './campaign-selection/campaign-selection.component';

@NgModule({
  imports: [
    CommonModule,
    RouterModule,
    CampaignSelectionComponent
  ],
  exports: [
    CampaignSelectionComponent
  ]
})
export class CampaignModule { }