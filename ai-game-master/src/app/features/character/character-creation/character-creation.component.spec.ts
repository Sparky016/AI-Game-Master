import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

import { CharacterCreationComponent } from './character-creation.component';
import { CharacterService } from '../../../core/services/character.service';
import { AuthService } from '../../../core/services/auth.service';
import { Character, CharacterClass } from '../../../models/character.model';
import { UserProfile } from '../../../models/user.model';

describe('CharacterCreationComponent', () => {
  let component: CharacterCreationComponent;
  let fixture: ComponentFixture<CharacterCreationComponent>;
  let mockCharacterService: jasmine.SpyObj<CharacterService>;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockUser: UserProfile = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockCharacterClasses: CharacterClass[] = [
    {
      id: '550e8400-e29b-41d4-a716-446655440002',
      name: 'Warrior',
      description: 'A brave fighter',
      defaultLoraModel: 'warrior_lora.safetensors'
    },
    {
      id: '550e8400-e29b-41d4-a716-446655440003',
      name: 'Mage',
      description: 'A powerful spellcaster',
      defaultLoraModel: 'mage_lora.safetensors'
    }
  ];

  const mockCharacter: Character = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    userId: '550e8400-e29b-41d4-a716-446655440001',
    name: 'Test Hero',
    class: mockCharacterClasses[0],
    triggerToken: 'testhero_abc1',
    loraModelPath: 'warrior_lora.safetensors',
    createdAt: new Date()
  };

  beforeEach(async () => {
    mockCharacterService = jasmine.createSpyObj('CharacterService', [
      'getCharacterClasses',
      'createCharacter'
    ]);
    mockAuthService = jasmine.createSpyObj('AuthService', ['getCurrentUser']);
    mockRouter = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [CharacterCreationComponent],
      providers: [
        { provide: CharacterService, useValue: mockCharacterService },
        { provide: AuthService, useValue: mockAuthService },
        { provide: Router, useValue: mockRouter }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CharacterCreationComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize form with empty values', () => {
    expect(component.characterForm.get('name')?.value).toBe('');
    expect(component.characterForm.get('classId')?.value).toBe('');
  });

  it('should load character classes on init', () => {
    mockCharacterService.getCharacterClasses.and.returnValue(of(mockCharacterClasses));

    component.ngOnInit();

    expect(mockCharacterService.getCharacterClasses).toHaveBeenCalled();
    expect(component.availableClasses).toEqual(mockCharacterClasses);
    expect(component.isLoading).toBeFalse();
  });

  it('should handle error when loading character classes', () => {
    mockCharacterService.getCharacterClasses.and.returnValue(
      throwError(() => new Error('Failed to load classes'))
    );

    component.ngOnInit();

    expect(component.error).toBe('Failed to load character classes. Please try again.');
    expect(component.isLoading).toBeFalse();
  });

  it('should select character class', () => {
    component.availableClasses = mockCharacterClasses;

    component.onClassSelect('550e8400-e29b-41d4-a716-446655440002');

    expect(component.selectedClass).toEqual(mockCharacterClasses[0]);
    expect(component.characterForm.get('classId')?.value).toBe('550e8400-e29b-41d4-a716-446655440002');
  });

  it('should validate form fields', () => {
    const nameControl = component.characterForm.get('name');
    const classControl = component.characterForm.get('classId');

    // Test required validation
    nameControl?.setValue('');
    nameControl?.markAsTouched();
    expect(component.getFieldError('name')).toBe('Character name is required');

    classControl?.setValue('');
    classControl?.markAsTouched();
    expect(component.getFieldError('classId')).toBe('Character class is required');

    // Test minlength validation
    nameControl?.setValue('A');
    expect(component.getFieldError('name')).toBe('Character name must be at least 2 characters');

    // Test maxlength validation
    nameControl?.setValue('A'.repeat(51));
    expect(component.getFieldError('name')).toBe('Character name must be no more than 50 characters');

    // Test pattern validation
    nameControl?.setValue('Test123');
    expect(component.getFieldError('name')).toBe('Character name contains invalid characters');

    // Test valid input
    nameControl?.setValue('Test Hero');
    expect(component.getFieldError('name')).toBeNull();
  });

  it('should create character successfully', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.createCharacter.and.returnValue(of(mockCharacter));

    component.availableClasses = mockCharacterClasses;
    component.selectedClass = mockCharacterClasses[0];
    component.characterForm.patchValue({
      name: 'Test Hero',
      classId: '550e8400-e29b-41d4-a716-446655440002'
    });

    component.onSubmit();

    expect(mockCharacterService.createCharacter).toHaveBeenCalledWith({
      userId: '550e8400-e29b-41d4-a716-446655440001',
      name: 'Test Hero',
      class: mockCharacterClasses[0],
      triggerToken: '',
      loraModelPath: 'warrior_lora.safetensors'
    });
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/character/list']);
    expect(component.isCreating).toBeFalse();
  });

  it('should handle error when creating character', () => {
    mockAuthService.getCurrentUser.and.returnValue(mockUser);
    mockCharacterService.createCharacter.and.returnValue(
      throwError(() => new Error('Failed to create character'))
    );

    component.availableClasses = mockCharacterClasses;
    component.selectedClass = mockCharacterClasses[0];
    component.characterForm.patchValue({
      name: 'Test Hero',
      classId: '550e8400-e29b-41d4-a716-446655440002'
    });

    component.onSubmit();

    expect(component.error).toBe('Failed to create character. Please try again.');
    expect(component.isCreating).toBeFalse();
  });

  it('should not submit if form is invalid', () => {
    component.characterForm.patchValue({
      name: '',
      classId: ''
    });

    component.onSubmit();

    expect(mockCharacterService.createCharacter).not.toHaveBeenCalled();
  });

  it('should not submit if no class is selected', () => {
    component.characterForm.patchValue({
      name: 'Test Hero',
      classId: '550e8400-e29b-41d4-a716-446655440002'
    });
    component.selectedClass = null;

    component.onSubmit();

    expect(mockCharacterService.createCharacter).not.toHaveBeenCalled();
  });

  it('should not submit if user is not logged in', () => {
    mockAuthService.getCurrentUser.and.returnValue(null);

    component.availableClasses = mockCharacterClasses;
    component.selectedClass = mockCharacterClasses[0];
    component.characterForm.patchValue({
      name: 'Test Hero',
      classId: '550e8400-e29b-41d4-a716-446655440002'
    });

    component.onSubmit();

    expect(component.error).toBe('You must be logged in to create a character.');
    expect(mockCharacterService.createCharacter).not.toHaveBeenCalled();
  });

  it('should check if form is valid', () => {
    component.characterForm.patchValue({
      name: 'Test Hero',
      classId: '550e8400-e29b-41d4-a716-446655440002'
    });
    component.selectedClass = mockCharacterClasses[0];

    expect(component.isFormValid).toBeTrue();

    component.selectedClass = null;
    expect(component.isFormValid).toBeFalse();

    component.selectedClass = mockCharacterClasses[0];
    component.characterForm.patchValue({ name: '' });
    expect(component.isFormValid).toBeFalse();
  });

  it('should get field display names correctly', () => {
    expect((component as any).getFieldDisplayName('name')).toBe('Character name');
    expect((component as any).getFieldDisplayName('classId')).toBe('Character class');
    expect((component as any).getFieldDisplayName('unknown')).toBe('unknown');
  });

  it('should mark form as touched when submitting invalid form', () => {
    spyOn(component.characterForm.get('name')!, 'markAsTouched');
    spyOn(component.characterForm.get('classId')!, 'markAsTouched');

    component.characterForm.patchValue({
      name: '',
      classId: ''
    });

    component.onSubmit();

    expect(component.characterForm.get('name')!.markAsTouched).toHaveBeenCalled();
    expect(component.characterForm.get('classId')!.markAsTouched).toHaveBeenCalled();
  });
});