export interface Campaign {
  id: string;
  title: string;
  description: string;
  acts: Act[];
  createdAt: Date;
}

export interface Act {
  id: string;
  title: string;
  milestones: Milestone[];
}

export interface Milestone {
  id: string;
  title: string;
  objective: string;
  description: string;
}

export interface CampaignProgress {
  id: string;
  userId: string;
  campaignId: string;
  currentAct: string;
  currentMilestone: string;
  completedMilestones: string[];
  startedAt: Date;
  lastPlayedAt: Date;
}