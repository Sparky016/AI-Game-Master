import { Database } from '../../types/database.types';
import { UserProfile } from './user.model';
import { Character, CharacterClass } from './character.model';
import { Campaign, Act, Milestone, CampaignProgress } from './campaign.model';
import { GameState, Message } from './game.model';

// Type aliases for database row types
type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type CharacterClassRow = Database['public']['Tables']['character_classes']['Row'];
type CharacterRow = Database['public']['Tables']['characters']['Row'];
type CampaignRow = Database['public']['Tables']['campaigns']['Row'];
type CampaignProgressRow = Database['public']['Tables']['campaign_progress']['Row'];
type GameStateRow = Database['public']['Tables']['game_states']['Row'];

// User transformers
export function transformProfileFromDatabase(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at)
  };
}

export function transformProfileToDatabase(profile: UserProfile): Database['public']['Tables']['profiles']['Insert'] {
  return {
    id: profile.id,
    email: profile.email,
    created_at: profile.createdAt.toISOString(),
    updated_at: profile.updatedAt.toISOString()
  };
}

// Character transformers
export function transformCharacterClassFromDatabase(row: CharacterClassRow): CharacterClass {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    defaultLoraModel: row.default_lora_model
  };
}

export function transformCharacterClassToDatabase(characterClass: CharacterClass): Database['public']['Tables']['character_classes']['Insert'] {
  return {
    id: characterClass.id,
    name: characterClass.name,
    description: characterClass.description,
    default_lora_model: characterClass.defaultLoraModel
  };
}

export function transformCharacterFromDatabase(
  characterRow: CharacterRow,
  characterClass: CharacterClass
): Character {
  return {
    id: characterRow.id,
    userId: characterRow.user_id,
    name: characterRow.name,
    class: characterClass,
    triggerToken: characterRow.trigger_token,
    loraModelPath: characterRow.lora_model_path,
    createdAt: new Date(characterRow.created_at)
  };
}

export function transformCharacterToDatabase(character: Character): Database['public']['Tables']['characters']['Insert'] {
  return {
    id: character.id,
    user_id: character.userId,
    name: character.name,
    class_id: character.class.id,
    trigger_token: character.triggerToken,
    lora_model_path: character.loraModelPath,
    created_at: character.createdAt.toISOString()
  };
}

// Campaign transformers
export function transformCampaignFromDatabase(row: CampaignRow): Campaign {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    acts: row.acts as Act[], // JSONB field
    createdAt: new Date(row.created_at)
  };
}

export function transformCampaignToDatabase(campaign: Campaign): Database['public']['Tables']['campaigns']['Insert'] {
  return {
    id: campaign.id,
    title: campaign.title,
    description: campaign.description,
    acts: campaign.acts,
    created_at: campaign.createdAt.toISOString()
  };
}

export function transformCampaignProgressFromDatabase(row: CampaignProgressRow): CampaignProgress {
  return {
    id: row.id,
    userId: row.user_id,
    campaignId: row.campaign_id,
    currentAct: row.current_act,
    currentMilestone: row.current_milestone,
    completedMilestones: row.completed_milestones as string[], // JSONB field
    startedAt: new Date(row.started_at),
    lastPlayedAt: new Date(row.last_played_at)
  };
}

export function transformCampaignProgressToDatabase(progress: CampaignProgress): Database['public']['Tables']['campaign_progress']['Insert'] {
  return {
    id: progress.id,
    user_id: progress.userId,
    campaign_id: progress.campaignId,
    current_act: progress.currentAct,
    current_milestone: progress.currentMilestone,
    completed_milestones: progress.completedMilestones,
    started_at: progress.startedAt.toISOString(),
    last_played_at: progress.lastPlayedAt.toISOString()
  };
}

// Game state transformers
export function transformGameStateFromDatabase(row: GameStateRow): GameState {
  const conversationHistory = (row.conversation_history as any[]).map(msg => ({
    role: msg.role as 'user' | 'assistant',
    content: msg.content,
    timestamp: new Date(msg.timestamp)
  }));

  return {
    id: row.id,
    userId: row.user_id,
    campaignId: row.campaign_id,
    characterId: row.character_id,
    currentAct: row.current_act,
    currentMilestone: row.current_milestone,
    conversationHistory,
    lastSaved: new Date(row.last_saved)
  };
}

export function transformGameStateToDatabase(gameState: GameState): Database['public']['Tables']['game_states']['Insert'] {
  const conversationHistory = gameState.conversationHistory.map(msg => ({
    role: msg.role,
    content: msg.content,
    timestamp: msg.timestamp.toISOString()
  }));

  return {
    id: gameState.id,
    user_id: gameState.userId,
    campaign_id: gameState.campaignId,
    character_id: gameState.characterId,
    current_act: gameState.currentAct,
    current_milestone: gameState.currentMilestone,
    conversation_history: conversationHistory,
    last_saved: gameState.lastSaved.toISOString()
  };
}

// Serialization utilities
export function serializeGameState(gameState: GameState): string {
  return JSON.stringify({
    ...gameState,
    conversationHistory: gameState.conversationHistory.map(msg => ({
      ...msg,
      timestamp: msg.timestamp.toISOString()
    })),
    lastSaved: gameState.lastSaved.toISOString()
  });
}

export function deserializeGameState(serialized: string): GameState {
  const parsed = JSON.parse(serialized);
  return {
    ...parsed,
    conversationHistory: parsed.conversationHistory.map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp)
    })),
    lastSaved: new Date(parsed.lastSaved)
  };
}

export function serializeCampaignProgress(progress: CampaignProgress): string {
  return JSON.stringify({
    ...progress,
    startedAt: progress.startedAt.toISOString(),
    lastPlayedAt: progress.lastPlayedAt.toISOString()
  });
}

export function deserializeCampaignProgress(serialized: string): CampaignProgress {
  const parsed = JSON.parse(serialized);
  return {
    ...parsed,
    startedAt: new Date(parsed.startedAt),
    lastPlayedAt: new Date(parsed.lastPlayedAt)
  };
}

// Utility functions for data manipulation
export function createEmptyGameState(
  userId: string,
  campaignId: string,
  characterId: string,
  initialAct: string,
  initialMilestone: string
): GameState {
  return {
    id: crypto.randomUUID(),
    userId,
    campaignId,
    characterId,
    currentAct: initialAct,
    currentMilestone: initialMilestone,
    conversationHistory: [],
    lastSaved: new Date()
  };
}

export function addMessageToGameState(gameState: GameState, message: Message): GameState {
  return {
    ...gameState,
    conversationHistory: [...gameState.conversationHistory, message],
    lastSaved: new Date()
  };
}

export function updateGameStateProgress(
  gameState: GameState,
  newAct: string,
  newMilestone: string
): GameState {
  return {
    ...gameState,
    currentAct: newAct,
    currentMilestone: newMilestone,
    lastSaved: new Date()
  };
}

export function createMessage(role: 'user' | 'assistant', content: string): Message {
  return {
    role,
    content,
    timestamp: new Date()
  };
}