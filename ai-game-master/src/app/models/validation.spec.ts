import {
  validateUserProfile,
  validateAuthCredentials,
  validateCharacter,
  validateCharacterClass,
  validateCampaign,
  validateAct,
  validateMilestone,
  validateCampaignProgress,
  validateGameState,
  validateMessage
} from './validation';
import { UserProfile, AuthCredentials } from './user.model';
import { Character, CharacterClass } from './character.model';
import { Campaign, Act, Milestone, CampaignProgress } from './campaign.model';
import { GameState, Message } from './game.model';

describe('Validation Functions', () => {
  
  describe('validateUserProfile', () => {
    it('should validate a correct user profile', () => {
      const validUser: UserProfile = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-02')
      };

      const result = validateUserProfile(validUser);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject invalid UUID', () => {
      const invalidUser: UserProfile = {
        id: 'invalid-uuid',
        email: 'test@example.com',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-02')
      };

      const result = validateUserProfile(invalidUser);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('User ID must be a valid UUID');
    });

    it('should reject invalid email', () => {
      const invalidUser: UserProfile = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'invalid-email',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-02')
      };

      const result = validateUserProfile(invalidUser);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Email must be a valid email address');
    });

    it('should reject when updated date is before created date', () => {
      const invalidUser: UserProfile = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        email: 'test@example.com',
        createdAt: new Date('2023-01-02'),
        updatedAt: new Date('2023-01-01')
      };

      const result = validateUserProfile(invalidUser);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Updated date cannot be before created date');
    });
  });

  describe('validateAuthCredentials', () => {
    it('should validate correct credentials', () => {
      const validCredentials: AuthCredentials = {
        email: 'test@example.com',
        password: 'password123'
      };

      const result = validateAuthCredentials(validCredentials);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject invalid email', () => {
      const invalidCredentials: AuthCredentials = {
        email: 'invalid-email',
        password: 'password123'
      };

      const result = validateAuthCredentials(invalidCredentials);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Email must be a valid email address');
    });

    it('should reject short password', () => {
      const invalidCredentials: AuthCredentials = {
        email: 'test@example.com',
        password: '123'
      };

      const result = validateAuthCredentials(invalidCredentials);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password must be at least 6 characters long');
    });

    it('should reject empty password', () => {
      const invalidCredentials: AuthCredentials = {
        email: 'test@example.com',
        password: ''
      };

      const result = validateAuthCredentials(invalidCredentials);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Password is required');
    });
  });

  describe('validateCharacterClass', () => {
    it('should validate a correct character class', () => {
      const validClass: CharacterClass = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: 'Warrior',
        description: 'A brave fighter',
        defaultLoraModel: '/models/warrior.safetensors'
      };

      const result = validateCharacterClass(validClass);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject empty name', () => {
      const invalidClass: CharacterClass = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        name: '',
        description: 'A brave fighter',
        defaultLoraModel: '/models/warrior.safetensors'
      };

      const result = validateCharacterClass(invalidClass);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Character class name is required');
    });
  });

  describe('validateCharacter', () => {
    const validCharacterClass: CharacterClass = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Warrior',
      description: 'A brave fighter',
      defaultLoraModel: '/models/warrior.safetensors'
    };

    it('should validate a correct character', () => {
      const validCharacter: Character = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        userId: '123e4567-e89b-12d3-a456-426614174002',
        name: 'Aragorn',
        class: validCharacterClass,
        triggerToken: 'aragorn_token',
        loraModelPath: '/models/aragorn.safetensors',
        createdAt: new Date('2023-01-01')
      };

      const result = validateCharacter(validCharacter);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject character name that is too long', () => {
      const invalidCharacter: Character = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        userId: '123e4567-e89b-12d3-a456-426614174002',
        name: 'A'.repeat(51), // 51 characters
        class: validCharacterClass,
        triggerToken: 'aragorn_token',
        loraModelPath: '/models/aragorn.safetensors',
        createdAt: new Date('2023-01-01')
      };

      const result = validateCharacter(invalidCharacter);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Character name must be 50 characters or less');
    });
  });

  describe('validateMilestone', () => {
    it('should validate a correct milestone', () => {
      const validMilestone: Milestone = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: 'Find the artifact',
        objective: 'Locate the ancient artifact in the ruins',
        description: 'Search through the ancient ruins to find the mystical artifact'
      };

      const result = validateMilestone(validMilestone);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject empty title', () => {
      const invalidMilestone: Milestone = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        title: '',
        objective: 'Locate the ancient artifact in the ruins',
        description: 'Search through the ancient ruins to find the mystical artifact'
      };

      const result = validateMilestone(invalidMilestone);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Milestone title is required');
    });
  });

  describe('validateAct', () => {
    const validMilestone: Milestone = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Find the artifact',
      objective: 'Locate the ancient artifact in the ruins',
      description: 'Search through the ancient ruins to find the mystical artifact'
    };

    it('should validate a correct act', () => {
      const validAct: Act = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        title: 'The Beginning',
        milestones: [validMilestone]
      };

      const result = validateAct(validAct);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject act with no milestones', () => {
      const invalidAct: Act = {
        id: '123e4567-e89b-12d3-a456-426614174001',
        title: 'The Beginning',
        milestones: []
      };

      const result = validateAct(invalidAct);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Act must have at least one milestone');
    });
  });

  describe('validateCampaign', () => {
    const validMilestone: Milestone = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      title: 'Find the artifact',
      objective: 'Locate the ancient artifact in the ruins',
      description: 'Search through the ancient ruins to find the mystical artifact'
    };

    const validAct: Act = {
      id: '123e4567-e89b-12d3-a456-426614174001',
      title: 'The Beginning',
      milestones: [validMilestone]
    };

    it('should validate a correct campaign', () => {
      const validCampaign: Campaign = {
        id: '123e4567-e89b-12d3-a456-426614174002',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: [validAct],
        createdAt: new Date('2023-01-01')
      };

      const result = validateCampaign(validCampaign);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject campaign with no acts', () => {
      const invalidCampaign: Campaign = {
        id: '123e4567-e89b-12d3-a456-426614174002',
        title: 'The Chrono-Waste',
        description: 'A time-shattered adventure',
        acts: [],
        createdAt: new Date('2023-01-01')
      };

      const result = validateCampaign(invalidCampaign);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Campaign must have at least one act');
    });
  });

  describe('validateMessage', () => {
    it('should validate a correct user message', () => {
      const validMessage: Message = {
        role: 'user',
        content: 'I want to explore the forest',
        timestamp: new Date('2023-01-01')
      };

      const result = validateMessage(validMessage);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should validate a correct assistant message', () => {
      const validMessage: Message = {
        role: 'assistant',
        content: 'You enter the dark forest...',
        timestamp: new Date('2023-01-01')
      };

      const result = validateMessage(validMessage);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject invalid role', () => {
      const invalidMessage: Message = {
        role: 'invalid' as any,
        content: 'Some content',
        timestamp: new Date('2023-01-01')
      };

      const result = validateMessage(invalidMessage);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message role must be either "user" or "assistant"');
    });

    it('should reject empty content', () => {
      const invalidMessage: Message = {
        role: 'user',
        content: '',
        timestamp: new Date('2023-01-01')
      };

      const result = validateMessage(invalidMessage);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message content is required');
    });
  });

  describe('validateGameState', () => {
    it('should validate a correct game state', () => {
      const validGameState: GameState = {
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
            timestamp: new Date('2023-01-01')
          }
        ],
        lastSaved: new Date('2023-01-01')
      };

      const result = validateGameState(validGameState);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject game state with invalid message in conversation history', () => {
      const invalidGameState: GameState = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        characterId: '123e4567-e89b-12d3-a456-426614174003',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        conversationHistory: [
          {
            role: 'invalid' as any,
            content: '',
            timestamp: new Date('2023-01-01')
          }
        ],
        lastSaved: new Date('2023-01-01')
      };

      const result = validateGameState(invalidGameState);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Message 1: Message role must be either "user" or "assistant"');
      expect(result.errors).toContain('Message 1: Message content is required');
    });
  });

  describe('validateCampaignProgress', () => {
    it('should validate correct campaign progress', () => {
      const validProgress: CampaignProgress = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['123e4567-e89b-12d3-a456-426614174003'],
        startedAt: new Date('2023-01-01'),
        lastPlayedAt: new Date('2023-01-02')
      };

      const result = validateCampaignProgress(validProgress);
      expect(result.isValid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should reject when last played is before started', () => {
      const invalidProgress: CampaignProgress = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: [],
        startedAt: new Date('2023-01-02'),
        lastPlayedAt: new Date('2023-01-01')
      };

      const result = validateCampaignProgress(invalidProgress);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Last played date cannot be before started date');
    });

    it('should reject invalid UUID in completed milestones', () => {
      const invalidProgress: CampaignProgress = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        userId: '123e4567-e89b-12d3-a456-426614174001',
        campaignId: '123e4567-e89b-12d3-a456-426614174002',
        currentAct: 'act-1',
        currentMilestone: 'milestone-1',
        completedMilestones: ['invalid-uuid'],
        startedAt: new Date('2023-01-01'),
        lastPlayedAt: new Date('2023-01-02')
      };

      const result = validateCampaignProgress(invalidProgress);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Completed milestone 1 must be a valid UUID');
    });
  });
});