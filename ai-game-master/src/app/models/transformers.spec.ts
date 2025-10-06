import {
  transformProfileFromDatabase,
  transformProfileToDatabase,
  transformCharacterClassFromDatabase,
  transformCharacterClassToDatabase,
  transformCharacterFromDatabase,
  transformCharacterToDatabase,
  transformCampaignFromDatabase,
  transformCampaignToDatabase,
  transformCampaignProgressFromDatabase,
  transformCampaignProgressToDatabase,
  transformGameStateFromDatabase,
  transformGameStateToDatabase,
  serializeGameState,
  deserializeGameState,
  serializeCampaignProgress,
  deserializeCampaignProgress,
  createEmptyGameState,
  addMessageToGameState,
  updateGameStateProgress,
  createMessage
} from './transformers';
import { Database } from '../../types/database.types';
import { UserProfile } from './user.model';
import { Character, CharacterClass } from './character.model';
import { Campaign, CampaignProgress } from './campaign.model';
import { GameState, Message } from './game.model';

describe('Transformer Functions', () => {

  describe('User Profile Transformers', () => {
    it('should transform profile from database format', () => {
      const dbRow: Database['public']['Tables']['profiles']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-02T00:00:00.000Z'
      };

      const result = transformProfileFromDatabase(dbRow);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        createdAt: new Date('2023-01-01T00:00:00.000Z'),
        updatedAt: new Date('2023-01-02T00:00:00.000Z')
      });
    });

    it('should transform profile to database format', () => {
      const profile: UserProfile = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        createdAt: new Date('2023-01-01T00:00:00.000Z'),
        updatedAt: new Date('2023-01-02T00:00:00.000Z')
      };

      const result = transformProfileToDatabase(profile);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        created_at: '2023-01-01T00:00:00.000Z',
        updated_at: '2023-01-02T00:00:00.000Z'
      });
    });
  });

  describe('Character Class Transformers', () => {
    it('should transform character class from database format', () => {
      const dbRow: Database['public']['Tables']['character_classes']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Warrior',
        description: 'A brave fighter',
        default_lora_model: '/models/warrior.safetensors',
        created_at: '2023-01-01T00:00:00.000Z'
      };

      const result = transformCharacterClassFromDatabase(dbRow);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Warrior',
        description: 'A brave fighter',
        defaultLoraModel: '/models/warrior.safetensors'
      });
    });

    it('should transform character class to database format', () => {
      const characterClass: CharacterClass = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Warrior',
        description: 'A brave fighter',
        defaultLoraModel: '/models/warrior.safetensors'
      };

      const result = transformCharacterClassToDatabase(characterClass);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Warrior',
        description: 'A brave fighter',
        default_lora_model: '/models/warrior.safetensors'
      });
    });
  });

  describe('Character Transformers', () => {
    const characterClass: CharacterClass = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Warrior',
      description: 'A brave fighter',
      defaultLoraModel: '/models/warrior.safetensors'
    };

    it('should transform character from database format', () => {
      const dbRow: Database['public']['Tables']['characters']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        user_id: '123e4567-e89b-12d3-a456-426614174002',
        name: 'Aragorn',
        class_id: '123e4567-e89b-12d3-a456-426614174000',
        trigger_token: 'aragorn_token',
        lora_model_path: '/models/aragorn.safetensors',
        created_at: '2023-01-01T00:00:00.000Z'
      };

      const result = transformCharacterFromDatabase(dbRow, characterClass);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174001',
        userId: '123e4567-e89b-12d3-a456-426614174002',
        name: 'Aragorn',
        class: characterClass,
        triggerToken: 'aragorn_token',
        loraModelPath: '/models/aragorn.safetensors',
        createdAt: new Date('2023-01-01T00:00:00.000Z')
      });
    });

    it('should transform character to database format', () => {
      const character: Character = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        userId: '123e4567-e89b-12d3-a456-426614174002',
        name: 'Aragorn',
        class: characterClass,
        triggerToken: 'aragorn_token',
        loraModelPath: '/models/aragorn.safetensors',
        createdAt: new Date('2023-01-01T00:00:00.000Z')
      };

      const result = transformCharacterToDatabase(character);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174001',
        user_id: '123e4567-e89b-12d3-a456-426614174002',
        name: 'Aragorn',
        class_id: '123e4567-e89b-12d3-a456-426614174000',
        trigger_token: 'aragorn_token',
        lora_model_path: '/models/aragorn.safetensors',
        created_at: '2023-01-01T00:00:00.000Z'
      });
    });
  });

  describe('Campaign Transformers', () => {
    const sampleActs = [
      {
        id: 'act-1',
        title: 'The Beginning',
        milestones: [
          {
            id: 'milestone-1',
            title: 'Find the artifact',
            objective: 'Locate the ancient artifact',
            description: 'Search the ruins'
          }
        ]
      }
    ];

    it('should transform campaign from database format', () => {
      const dbRow: Database['public']['Tables']['campaigns']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: sampleActs,
        created_at: '2023-01-01T00:00:00.000Z'
      };

      const result = transformCampaignFromDatabase(dbRow);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: sampleActs,
        createdAt: new Date('2023-01-01T00:00:00.000Z')
      });
    });

    it('should transform campaign to database format', () => {
      const campaign: Campaign = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: sampleActs,
        createdAt: new Date('2023-01-01T00:00:00.000Z')
      };

      const result = transformCampaignToDatabase(campaign);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: sampleActs,
        created_at: '2023-01-01T00:00:00.000Z'
      });
    });
  });

  describe('Campaign Progress Transformers', () => {
    it('should transform campaign progress from database format', () => {
      const dbRow: Database['public']['Tables']['campaign_progress']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        campaign_id: '123e4567-e89b-12d3-a456-426614174002',
        current_act: 'act-1',
        current_milestone: 'milestone-1',
        completed_milestones: ['milestone-0'],
        started_at: '2023-01-01T00:00:00.000Z',
        last_played_at: '2023-01-02T00:00:00.000Z'
      };

      const result = transformCampaignProgressFromDatabase(dbRow);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['milestone-0'],
        startedAt: new Date('2023-01-01T00:00:00.000Z'),
        lastPlayedAt: new Date('2023-01-02T00:00:00.000Z')
      });
    });

    it('should transform campaign progress to database format', () => {
      const progress: CampaignProgress = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['milestone-0'],
        startedAt: new Date('2023-01-01T00:00:00.000Z'),
        lastPlayedAt: new Date('2023-01-02T00:00:00.000Z')
      };

      const result = transformCampaignProgressToDatabase(progress);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        campaign_id: '123e4567-e89b-12d3-a456-426614174002',
        current_act: 'act-1',
        current_milestone: 'milestone-1',
        completed_milestones: ['milestone-0'],
        started_at: '2023-01-01T00:00:00.000Z',
        last_played_at: '2023-01-02T00:00:00.000Z'
      });
    });
  });

  describe('Game State Transformers', () => {
    const sampleConversationHistory = [
      {
        role: 'user',
        content: 'I want to explore',
        timestamp: '2023-01-01T00:00:00.000Z'
      },
      {
        role: 'assistant',
        content: 'You enter the forest...',
        timestamp: '2023-01-01T00:01:00.000Z'
      }
    ];

    it('should transform game state from database format', () => {
      const dbRow: Database['public']['Tables']['game_states']['Row'] = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        campaign_id: '123e4567-e89b-12d3-a456-426614174002',
        character_id: '123e4567-e89b-12d3-a456-426614174003',
        current_act: 'act-1',
        current_milestone: 'milestone-1',
        conversation_history: sampleConversationHistory,
        last_saved: '2023-01-01T00:02:00.000Z'
      };

      const result = transformGameStateFromDatabase(dbRow);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [
          {
            role: 'user',
            content: 'I want to explore',
            timestamp: new Date('2023-01-01T00:00:00.000Z')
          },
          {
            role: 'assistant',
            content: 'You enter the forest...',
            timestamp: new Date('2023-01-01T00:01:00.000Z')
          }
        ],
        lastSaved: new Date('2023-01-01T00:02:00.000Z')
      });
    });

    it('should transform game state to database format', () => {
      const gameState: GameState = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [
          {
            role: 'user',
            content: 'I want to explore',
            timestamp: new Date('2023-01-01T00:00:00.000Z')
          },
          {
            role: 'assistant',
            content: 'You enter the forest...',
            timestamp: new Date('2023-01-01T00:01:00.000Z')
          }
        ],
        lastSaved: new Date('2023-01-01T00:02:00.000Z')
      };

      const result = transformGameStateToDatabase(gameState);

      expect(result).toEqual({
        id: '123e4567-e89b-12d3-a456-426614174000',
        user_id: '123e4567-e89b-12d3-a456-426614174001',
        campaign_id: '123e4567-e89b-12d3-a456-426614174002',
        character_id: '123e4567-e89b-12d3-a456-426614174003',
        current_act: 'act-1',
        current_milestone: 'milestone-1',
        conversation_history: sampleConversationHistory,
        last_saved: '2023-01-01T00:02:00.000Z'
      });
    });
  });

  describe('Serialization Functions', () => {
    it('should serialize and deserialize game state', () => {
      const gameState: GameState = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [
          {
            role: 'user',
            content: 'I want to explore',
            timestamp: new Date('2023-01-01T00:00:00.000Z')
          }
        ],
        lastSaved: new Date('2023-01-01T00:02:00.000Z')
      };

      const serialized = serializeGameState(gameState);
      const deserialized = deserializeGameState(serialized);

      expect(deserialized).toEqual(gameState);
    });

    it('should serialize and deserialize campaign progress', () => {
      const progress: CampaignProgress = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['milestone-0'],
        startedAt: new Date('2023-01-01T00:00:00.000Z'),
        lastPlayedAt: new Date('2023-01-02T00:00:00.000Z')
      };

      const serialized = serializeCampaignProgress(progress);
      const deserialized = deserializeCampaignProgress(serialized);

      expect(deserialized).toEqual(progress);
    });
  });

  describe('Utility Functions', () => {
    it('should create empty game state', () => {
      const result = createEmptyGameState(
        'user-id',
        'campaign-id',
        'character-id',
        'act-1',
        'milestone-1'
      );

      expect(result.userId).toBe('user-id');
      expect(result.campaignId).toBe('campaign-id');
      expect(result.characterId).toBe('character-id');
      expect(result.currentAct).toBe('act-1');
      expect(result.currentMilestone).toBe('milestone-1');
      expect(result.conversationHistory).toEqual([]);
      expect(result.id).toBeDefined();
      expect(result.lastSaved).toBeInstanceOf(Date);
    });

    it('should add message to game state', () => {
      const gameState: GameState = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [],
        lastSaved: new Date('2023-01-01T00:00:00.000Z')
      };

      const message: Message = {
        role: 'user',
        content: 'Hello',
        timestamp: new Date('2023-01-01T00:01:00.000Z')
      };

      const result = addMessageToGameState(gameState, message);

      expect(result.conversationHistory.length).toBe(1);
      expect(result.conversationHistory[0]).toEqual(message);
      expect(result.lastSaved.getTime()).toBeGreaterThan(gameState.lastSaved.getTime());
    });

    it('should update game state progress', () => {
      const gameState: GameState = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [],
        lastSaved: new Date('2023-01-01T00:00:00.000Z')
      };

      const result = updateGameStateProgress(gameState, 'act-2', 'milestone-2');

      expect(result.currentAct).toBe('act-2');
      expect(result.currentMilestone).toBe('milestone-2');
      expect(result.lastSaved.getTime()).toBeGreaterThan(gameState.lastSaved.getTime());
    });

    it('should create message', () => {
      const result = createMessage('user', 'Hello world');

      expect(result.role).toBe('user');
      expect(result.content).toBe('Hello world');
      expect(result.timestamp).toBeInstanceOf(Date);
    });
  });
});