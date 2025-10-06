import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, finalize } from 'rxjs';
import { CharacterService } from '../../../core/services/character.service';
import { AuthService } from '../../../core/services/auth.service';
import { Character } from '../../../models/character.model';

@Component({
  selector: 'app-character-list',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './character-list.component.html',
  styleUrls: ['./character-list.component.scss']
})
export class CharacterListComponent implements OnInit, OnDestroy {
  characters: Character[] = [];
  isLoading = false;
  error: string | null = null;
  
  private destroy$ = new Subject<void>();

  constructor(
    private characterService: CharacterService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCharacters();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCharacters(): void {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      this.error = 'You must be logged in to view characters.';
      return;
    }

    this.isLoading = true;
    this.error = null;

    this.characterService.getUserCharacters(currentUser.id)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoading = false)
      )
      .subscribe({
        next: (characters) => {
          this.characters = characters;
        },
        error: (error) => {
          this.error = 'Failed to load characters. Please try again.';
          console.error('Error loading characters:', error);
        }
      });
  }

  onCreateCharacter(): void {
    this.router.navigate(['/character/create']);
  }

  onSelectCharacter(character: Character): void {
    // Navigate to campaign selection with the selected character
    this.router.navigate(['/campaign/select'], { 
      queryParams: { characterId: character.id } 
    });
  }

  onDeleteCharacter(character: Character, event: Event): void {
    event.stopPropagation(); // Prevent character selection when clicking delete
    
    if (!confirm(`Are you sure you want to delete "${character.name}"? This action cannot be undone.`)) {
      return;
    }

    this.characterService.deleteCharacter(character.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.characters = this.characters.filter(c => c.id !== character.id);
        },
        error: (error) => {
          this.error = 'Failed to delete character. Please try again.';
          console.error('Error deleting character:', error);
        }
      });
  }

  onRefresh(): void {
    this.loadCharacters();
  }

  formatDate(date: Date): string {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }
}