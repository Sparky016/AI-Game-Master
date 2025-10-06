import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CharacterService } from './character.service';
import { SupabaseService } from './supabase.service';
import { Character, CharacterClass } from '../../models/character.model';

describe('CharacterService', () => {
  let service: CharacterService;
  let mockSupabaseService: jasmine.SpyObj<SupabaseService>;
  let mockSupabaseClient: any;

  const mockCharacterClass: CharacterClass = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: 'Warrior',
    description: 'A brave fighter',
    defaultLoraModel: 'warrior_lora.safetensors'
  };

  const mockCharacter: Character = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    userId: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Test Hero',
    class: mockCharacterClass,
    triggerToken: 'testhero_abc1',
    loraModelPath: 'warrior_lora.safetensors',
    createdAt: new Date('2024-01-01T00:00:00Z')
  };

  const mockDbCharacterClass = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: 'Warrior',
    description: 'A brave fighter',
    default_lora_model: 'warrior_lora.safetensors'
  };

  const mockDbCharacter = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    user_id: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Test Hero',
    class_id: '550e8400-e29b-41d4-a716-446655440002',
    trigger_token: 'testhero_abc1',
    lora_model_path: 'warrior_lora.safetensors',
    created_at: '2024-01-01T00:00:00Z',
    character_classes: mockDbCharacterClass
  };

  beforeEach(() => {
    mockSupabaseClient = {
      from: jasmine.createSpy('from').and.returnValue({
        select: jasmine.createSpy('select').and.returnValue({
          order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data: [], error: null })),
          eq: jasmine.createSpy('eq').and.returnValue({
            order: jasmine.createSpy('order').and.returnValue(Promise.resolve({ data: [], error: null })),
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: null, error: null }))
          }),
          single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: null, error: null }))
        }),
        insert: jasmine.createSpy('insert').and.returnValue({
          select: jasmine.createSpy('select').and.returnValue({
            single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: null, error: null }))
          })
        }),
        update: jasmine.createSpy('update').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue({
            select: jasmine.createSpy('select').and.returnValue({
              single: jasmine.createSpy('single').and.returnValue(Promise.resolve({ data: null, error: null }))
            })
          })
        }),
        delete: jasmine.createSpy('delete').and.returnValue({
          eq: jasmine.createSpy('eq').and.returnValue(Promise.resolve({ error: null }))
        })
      })
    };

    mockSupabaseService = jasmine.createSpyObj('SupabaseService', [], {
      client: mockSupabaseClient
    });

    TestBed.configureTestingModule({
      providers: [
        CharacterService,
        { provide: SupabaseService, useValue: mockSupabaseService }
      ]
    });

    service = TestBed.inject(CharacterService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('getCharacterClasses', () => {
    it('should fetch character classes successfully', (done) => {
      const mockData = [mockDbCharacterClass];
      mockSupabaseClient.from().select().order.and.returnValue(
        Promise.resolve({ data: mockData, error: null })
      );

      service.getCharacterClasses().subscribe({
        next: (classes) => {
          expect(classes).toEqual([mockCharacterClass]);
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('character_classes');
          done();
        }
      });
    });

    it('should handle errors when fetching character classes', (done) => {
      const mockError = new Error('Database error');
      mockSupabaseClient.from().select().order.and.returnValue(
        Promise.resolve({ data: null, error: mockError })
      );

      service.getCharacterClasses().subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to fetch character classes');
          done();
        }
      });
    });
  });

  describe('getUserCharacters', () => {
    it('should fetch user characters successfully', (done) => {
      const mockData = [mockDbCharacter];
      mockSupabaseClient.from().select().eq().order.and.returnValue(
        Promise.resolve({ data: mockData, error: null })
      );

      service.getUserCharacters('user-1').subscribe({
        next: (characters) => {
          expect(characters).toEqual([mockCharacter]);
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('characters');
          done();
        }
      });
    });

    it('should handle errors when fetching user characters', (done) => {
      const mockError = new Error('Database error');
      mockSupabaseClient.from().select().eq().order.and.returnValue(
        Promise.resolve({ data: null, error: mockError })
      );

      service.getUserCharacters('user-1').subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to fetch characters');
          done();
        }
      });
    });
  });

  describe('getCharacterById', () => {
    it('should fetch character by ID successfully', (done) => {
      mockSupabaseClient.from().select().eq().single.and.returnValue(
        Promise.resolve({ data: mockDbCharacter, error: null })
      );

      service.getCharacterById('char-1').subscribe({
        next: (character) => {
          expect(character).toEqual(mockCharacter);
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('characters');
          done();
        }
      });
    });

    it('should handle errors when fetching character by ID', (done) => {
      const mockError = new Error('Character not found');
      mockSupabaseClient.from().select().eq().single.and.returnValue(
        Promise.resolve({ data: null, error: mockError })
      );

      service.getCharacterById('char-1').subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to fetch character');
          done();
        }
      });
    });
  });

  describe('createCharacter', () => {
    it('should create character successfully', (done) => {
      const characterData: Omit<Character, 'id' | 'createdAt'> = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        name: 'Test Hero',
        class: mockCharacterClass,
        triggerToken: '',
        loraModelPath: 'warrior_lora.safetensors'
      };

      mockSupabaseClient.from().insert().select().single.and.returnValue(
        Promise.resolve({ data: mockDbCharacter, error: null })
      );

      // Mock crypto.randomUUID
      spyOn(crypto, 'randomUUID').and.returnValue('550e8400-e29b-41d4-a716-446655440000' as `${string}-${string}-${string}-${string}-${string}`);

      service.createCharacter(characterData).subscribe({
        next: (character) => {
          expect(character.name).toBe('Test Hero');
          expect(character.triggerToken).toMatch(/testhero_[a-z0-9]{4}/);
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('characters');
          done();
        }
      });
    });

    it('should handle validation errors when creating character', (done) => {
      const invalidCharacterData: Omit<Character, 'id' | 'createdAt'> = {
        userId: 'invalid-uuid',
        name: '',
        class: {
          id: 'invalid-uuid',
          name: 'Test Class',
          description: 'Test Description',
          defaultLoraModel: 'test.safetensors'
        },
        triggerToken: '',
        loraModelPath: 'warrior_lora.safetensors'
      };

      service.createCharacter(invalidCharacterData).subscribe({
        error: (error) => {
          expect(error.message).toContain('Invalid character data');
          done();
        }
      });
    });

    it('should handle database errors when creating character', (done) => {
      const characterData: Omit<Character, 'id' | 'createdAt'> = {
        userId: '550e8400-e29b-41d4-a716-446655440001',
        name: 'Test Hero',
        class: mockCharacterClass,
        triggerToken: '',
        loraModelPath: 'warrior_lora.safetensors'
      };

      const mockError = new Error('Database error');
      mockSupabaseClient.from().insert().select().single.and.returnValue(
        Promise.resolve({ data: null, error: mockError })
      );

      // Mock crypto.randomUUID
      spyOn(crypto, 'randomUUID').and.returnValue('550e8400-e29b-41d4-a716-446655440000' as `${string}-${string}-${string}-${string}-${string}`);

      service.createCharacter(characterData).subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to create character');
          done();
        }
      });
    });
  });

  describe('updateCharacter', () => {
    it('should update character successfully', (done) => {
      mockSupabaseClient.from().update().eq().select().single.and.returnValue(
        Promise.resolve({ data: mockDbCharacter, error: null })
      );

      service.updateCharacter(mockCharacter).subscribe({
        next: (character) => {
          expect(character).toEqual(mockCharacter);
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('characters');
          done();
        }
      });
    });

    it('should handle validation errors when updating character', (done) => {
      const invalidCharacter: Character = {
        ...mockCharacter,
        userId: 'invalid-uuid',
        class: {
          id: 'invalid-uuid',
          name: 'Test Class',
          description: 'Test Description',
          defaultLoraModel: 'test.safetensors'
        }
      };

      service.updateCharacter(invalidCharacter).subscribe({
        error: (error) => {
          expect(error.message).toContain('Invalid character data');
          done();
        }
      });
    });

    it('should handle database errors when updating character', (done) => {
      const mockError = new Error('Database error');
      mockSupabaseClient.from().update().eq().select().single.and.returnValue(
        Promise.resolve({ data: null, error: mockError })
      );

      service.updateCharacter(mockCharacter).subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to update character');
          done();
        }
      });
    });
  });

  describe('deleteCharacter', () => {
    it('should delete character successfully', (done) => {
      mockSupabaseClient.from().delete().eq.and.returnValue(
        Promise.resolve({ error: null })
      );

      service.deleteCharacter('char-1').subscribe({
        next: () => {
          expect(mockSupabaseClient.from).toHaveBeenCalledWith('characters');
          done();
        }
      });
    });

    it('should handle errors when deleting character', (done) => {
      const mockError = new Error('Database error');
      mockSupabaseClient.from().delete().eq.and.returnValue(
        Promise.resolve({ error: mockError })
      );

      service.deleteCharacter('char-1').subscribe({
        error: (error) => {
          expect(error.message).toBe('Failed to delete character');
          done();
        }
      });
    });
  });

  describe('generateTriggerToken', () => {
    it('should generate valid trigger tokens', () => {
      // Access private method through any cast for testing
      const token1 = (service as any).generateTriggerToken('Test Hero');
      const token2 = (service as any).generateTriggerToken('Test Hero');
      
      expect(token1).toMatch(/^testhero_[a-z0-9]{4}$/);
      expect(token2).toMatch(/^testhero_[a-z0-9]{4}$/);
      expect(token1).not.toBe(token2); // Should be unique
    });

    it('should handle special characters in names', () => {
      const token = (service as any).generateTriggerToken('Test-Hero 123!@#');
      expect(token).toMatch(/^testhero12_[a-z0-9]{4}$/);
    });

    it('should truncate long names', () => {
      const longName = 'ThisIsAVeryLongCharacterNameThatShouldBeTruncated';
      const token = (service as any).generateTriggerToken(longName);
      expect(token).toMatch(/^thisisaver_[a-z0-9]{4}$/);
    });
  });
});