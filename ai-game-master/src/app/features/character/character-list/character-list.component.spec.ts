import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CharacterListComponent } from './character-list.component';
import { CharacterService } from '../../../core/services/character.service';
import { AuthService } from '../../../core/services/auth.service';
import { Character, CharacterClass } from '../../../models/character.model';
import { UserProfile } from '../../../models/user.model';

describe('CharacterListComponent', () => {
  let component: CharacterListComponent;
  let fixture: ComponentFixture<CharacterListComponent>;
  let mockCharacterService: jasmine.SpyObj<CharacterService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockUser: UserProfile = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockCharacterClass: CharacterClass = {
    id: '550e8400-e29b-41d4-a716-446655440002',
    name: 'Warrior',
    description: 'A brave fighter',
    defaultLoraModel: 'warrior_lora.safetensors'
  };

  const mockCharacters: Character[] = [
    {
      id: '550e8400-e29b-41d4-a716-446655440000',
      userId: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Test Hero',
      class: mockCharacterClass,
      triggerToken: 'testhero_abc1',
      loraModelPath: 'warrior_lora.safetensors',
      createdAt: new Date('2024-01-01T00:00:00Z')
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440003',
      userId: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Another Hero',
      class: mockCharacterClass,
      triggerToken: 'anotherhero_def2',
      loraModelPath: 'warrior_lora.safetensors',
      createdAt: new Date('2024-01-02T00:00:00Z')
    }
  ];

  beforeEach(async () => {
    mockCharacterService = jasmine.createSpyObj('CharacterService', [
      'getUserCharacters',
      'deleteCharacter'
    ]);
    mockAuthService = jasmine.createSpyObj('AuthService', ['getCurrentUser']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [CharacterListComponent],
      providers: [
        { provide: CharacterService, useValue: mockCharacterService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CharacterListComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should load characters on init', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.getUserCharacters.and.returnValue(of(mockCharacters));

    component.ngOnInit();

    expect(mockAuthService.getCurrentUser).toHaveBeenCalled();
    expect(mockCharacterService.getUserCharacters).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440001');
    expect(component.characters).toEqual(mockCharacters);
    expect(component.isLoading).toBeFalse();
  });

  it('should handle error when user is not logged in', () => {
    mockAuthService.getCurrentUser.and.returnValue(null);

    component.ngOnInit();

    expect(component.error).toBe('You must be logged in to view characters.');
    expect(mockCharacterService.getUserCharacters).not.toHaveBeenCalled();
  });

  it('should handle error when loading characters fails', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.getUserCharacters.and.returnValue(
      throwError(() => new Error('Failed to load characters'))
    );

    component.ngOnInit();

    expect(component.error).toBe('Failed to load characters. Please try again.');
    expect(component.isLoading).toBeFalse();
  });

  it('should navigate to character creation', () => {
    component.onCreateCharacter();

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/character/create']);
  });

  it('should navigate to campaign selection with character ID', () => {
    const character = mockCharacters[0];

    component.onSelectCharacter(character);

    expect(mockRouter.navigate).toHaveBeenCalledWith(['/campaign/select'], {
      queryParams: { characterId: '550e8400-e29b-41d4-a716-446655440000' }
    });
  });

  it('should delete character after confirmation', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    mockCharacterService.deleteCharacter.and.returnValue(of(void 0));
    component.characters = [...mockCharacters];

    const mockEvent = new Event('click');
    spyOn(mockEvent, 'stopPropagation');

    component.onDeleteCharacter(mockCharacters[0], mockEvent);

    expect(mockEvent.stopPropagation).toHaveBeenCalled();
    expect(window.confirm).toHaveBeenCalledWith(
      'Are you sure you want to delete "Test Hero"? This action cannot be undone.'
    );
    expect(mockCharacterService.deleteCharacter).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440000');
    expect(component.characters).toEqual([mockCharacters[1]]);
  });

  it('should not delete character if not confirmed', () => {
    spyOn(window, 'confirm').and.returnValue(false);
    component.characters = [...mockCharacters];

    const mockEvent = new Event('click');
    spyOn(mockEvent, 'stopPropagation');

    component.onDeleteCharacter(mockCharacters[0], mockEvent);

    expect(mockEvent.stopPropagation).toHaveBeenCalled();
    expect(window.confirm).toHaveBeenCalled();
    expect(mockCharacterService.deleteCharacter).not.toHaveBeenCalled();
    expect(component.characters).toEqual(mockCharacters);
  });

  it('should handle error when deleting character fails', () => {
    spyOn(window, 'confirm').and.returnValue(true);
    mockCharacterService.deleteCharacter.and.returnValue(
      throwError(() => new Error('Failed to delete character'))
    );
    component.characters = [...mockCharacters];

    const mockEvent = new Event('click');
    spyOn(mockEvent, 'stopPropagation');

    component.onDeleteCharacter(mockCharacters[0], mockEvent);

    expect(component.error).toBe('Failed to delete character. Please try again.');
    expect(component.characters).toEqual(mockCharacters); // Should remain unchanged
  });

  it('should refresh character list', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.getUserCharacters.and.returnValue(of(mockCharacters));

    component.onRefresh();

    expect(mockCharacterService.getUserCharacters).toHaveBeenCalledWith('550e8400-e29b-41d4-a716-446655440001');
  });

  it('should format date correctly', () => {
    const testDate = new Date('2024-01-01T12:30:00Z');
    const formattedDate = component.formatDate(testDate);

    expect(formattedDate).toMatch(/Jan 1, 2024/);
    expect(formattedDate).toMatch(/\d{1,2}:\d{2}/); // Match any time format
  });

  it('should handle empty character list', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.getUserCharacters.and.returnValue(of([]));

    component.ngOnInit();

    expect(component.characters).toEqual([]);
    expect(component.isLoading).toBeFalse();
    expect(component.error).toBeNull();
  });

  it('should clean up subscriptions on destroy', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');

    component.ngOnDestroy();

    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });
});