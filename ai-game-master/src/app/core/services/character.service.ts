import { Injectable } from '@angular/core';
import { Observable, from, throwError, switchMap } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { SupabaseService } from './supabase.service';
import { Character, CharacterClass } from '../../models/character.model';
import { Database } from '../../../types/database.types';
import { validateCharacter, validateCharacterClass } from '../../models/validation';
import { InputSanitizationService } from './input-sanitization.service';
import { RateLimitingService } from './rate-limiting.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CharacterService {
  constructor(
    private supabaseService: SupabaseService,
    private inputSanitizationService: InputSanitizationService,
    private rateLimitingService: RateLimitingService,
    private authService: AuthService
  ) {}

  /**
   * Get all available character classes
   */
  getCharacterClasses(): Observable<CharacterClass[]> {
    return from(
      this.supabaseService.client
        .from('character_classes')
        .select('*')
        .order('name')
    ).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return data.map(this.mapDbCharacterClassToModel);
      }),
      catchError(error => {
        console.error('Error fetching character classes:', error);
        return throwError(() => new Error('Failed to fetch character classes'));
      })
    );
  }

  /**
   * Get characters for a specific user
   */
  getUserCharacters(userId: string): Observable<Character[]> {
    // Validate and sanitize user ID
    try {
      const sanitizedUserId = this.inputSanitizationService.sanitizeId(userId);
      
      return from(
        this.supabaseService.client
          .from('characters')
          .select(`
            *,
            character_classes (
              id,
              name,
              description,
              default_lora_model
            )
          `)
          .eq('user_id', sanitizedUserId)
          .order('created_at', { ascending: false })
      ).pipe(
        map(({ data, error }) => {
          if (error) throw error;
          return data.map(this.mapDbCharacterToModel);
        }),
        catchError(error => {
          console.error('Error fetching user characters:', error);
          return throwError(() => new Error('Failed to fetch characters'));
        })
      );
    } catch (sanitizationError: any) {
      return throwError(() => new Error(`Invalid user ID: ${sanitizationError.message}`));
    }
  }

  /**
   * Get a specific character by ID
   */
  getCharacterById(characterId: string): Observable<Character> {
    return from(
      this.supabaseService.client
        .from('characters')
        .select(`
          *,
          character_classes (
            id,
            name,
            description,
            default_lora_model
          )
        `)
        .eq('id', characterId)
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return this.mapDbCharacterToModel(data);
      }),
      catchError(error => {
        console.error('Error fetching character:', error);
        return throwError(() => new Error('Failed to fetch character'));
      })
    );
  }

  /**
   * Create a new character
   */
  createCharacter(characterData: Omit<Character, 'id' | 'createdAt'>): Observable<Character> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      return throwError(() => new Error('User must be authenticated'));
    }

    // Rate limiting for character creation
    return this.rateLimitingService.checkRateLimit('character-creation', currentUser.id).pipe(
      switchMap(() => {
        try {
          // Sanitize character name
          const sanitizedName = this.inputSanitizationService.sanitizeCharacterName(characterData.name);
          
          // Validate user ID and class ID
          const sanitizedUserId = this.inputSanitizationService.sanitizeId(characterData.userId);
          const sanitizedClassId = this.inputSanitizationService.sanitizeId(characterData.class.id);

          // Generate trigger token based on character name
          const triggerToken = this.generateTriggerToken(sanitizedName);
          
          const newCharacter: Character = {
            ...characterData,
            name: sanitizedName,
            userId: sanitizedUserId,
            class: {
              ...characterData.class,
              id: sanitizedClassId
            },
            id: crypto.randomUUID(),
            triggerToken,
            createdAt: new Date()
          };

          // Validate character data
          const validation = validateCharacter(newCharacter);
          if (!validation.isValid) {
            return throwError(() => new Error(`Invalid character data: ${validation.errors.join(', ')}`));
          }

          const dbCharacter: Database['public']['Tables']['characters']['Insert'] = {
            id: newCharacter.id,
            user_id: newCharacter.userId,
            name: newCharacter.name,
            class_id: newCharacter.class.id,
            trigger_token: newCharacter.triggerToken,
            lora_model_path: newCharacter.loraModelPath,
            created_at: newCharacter.createdAt.toISOString()
          };

          return from(
            this.supabaseService.client
              .from('characters')
              .insert(dbCharacter)
              .select(`
                *,
                character_classes (
                  id,
                  name,
                  description,
                  default_lora_model
                )
              `)
              .single()
          ).pipe(
            map(({ data, error }) => {
              if (error) throw error;
              
              // Record successful request for rate limiting
              this.rateLimitingService.recordRequest('character-creation', currentUser.id);
              
              return this.mapDbCharacterToModel(data);
            }),
            catchError(error => {
              console.error('Error creating character:', error);
              return throwError(() => new Error('Failed to create character'));
            })
          );
        } catch (sanitizationError: any) {
          return throwError(() => new Error(`Character validation failed: ${sanitizationError.message}`));
        }
      })
    );
  }

  /**
   * Update an existing character
   */
  updateCharacter(character: Character): Observable<Character> {
    // Validate character data
    const validation = validateCharacter(character);
    if (!validation.isValid) {
      return throwError(() => new Error(`Invalid character data: ${validation.errors.join(', ')}`));
    }

    const dbCharacter: Database['public']['Tables']['characters']['Update'] = {
      name: character.name,
      class_id: character.class.id,
      trigger_token: character.triggerToken,
      lora_model_path: character.loraModelPath
    };

    return from(
      this.supabaseService.client
        .from('characters')
        .update(dbCharacter)
        .eq('id', character.id)
        .select(`
          *,
          character_classes (
            id,
            name,
            description,
            default_lora_model
          )
        `)
        .single()
    ).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return this.mapDbCharacterToModel(data);
      }),
      catchError(error => {
        console.error('Error updating character:', error);
        return throwError(() => new Error('Failed to update character'));
      })
    );
  }

  /**
   * Delete a character
   */
  deleteCharacter(characterId: string): Observable<void> {
    return from(
      this.supabaseService.client
        .from('characters')
        .delete()
        .eq('id', characterId)
    ).pipe(
      map(({ error }) => {
        if (error) throw error;
      }),
      catchError(error => {
        console.error('Error deleting character:', error);
        return throwError(() => new Error('Failed to delete character'));
      })
    );
  }

  /**
   * Generate a unique trigger token for character image generation
   */
  private generateTriggerToken(characterName: string): string {
    // Create a safe trigger token from character name
    const safeName = characterName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 10);
    
    // Add random suffix to ensure uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    
    return `${safeName}_${randomSuffix}`;
  }

  /**
   * Map database character class to model
   */
  private mapDbCharacterClassToModel(dbClass: any): CharacterClass {
    return {
      id: dbClass.id,
      name: dbClass.name,
      description: dbClass.description,
      defaultLoraModel: dbClass.default_lora_model
    };
  }

  /**
   * Map database character to model
   */
  private mapDbCharacterToModel(dbCharacter: any): Character {
    return {
      id: dbCharacter.id,
      userId: dbCharacter.user_id,
      name: dbCharacter.name,
      class: this.mapDbCharacterClassToModel(dbCharacter.character_classes),
      triggerToken: dbCharacter.trigger_token,
      loraModelPath: dbCharacter.lora_model_path,
      createdAt: new Date(dbCharacter.created_at)
    };
  }
}