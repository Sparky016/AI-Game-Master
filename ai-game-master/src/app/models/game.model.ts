export interface GameState {
  id: string;
  userId: string;
  campaignId: string;
  characterId: string;
  currentAct: string;
  currentMilestone: string;
  conversationHistory: Message[];
  lastSaved: Date;
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}