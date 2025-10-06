import { Injectable } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import { MockAiResponses, MockGMResponse, MockImageResponse } from './mock-ai-responses';
import { GameState } from '../models/game.model';

@Injectable({
  providedIn: 'root'
})
export class MockAiService {
  private shouldSimulateError = false;
  private responseDelay = 1000; // Default 1 second delay
  private errorRate = 0; // 0 = no errors, 1 = always error

  constructor() {}

  generateGameMasterResponse(action: string, gameState: GameState): Promise<MockGMResponse> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (this.shouldSimulateError || Math.random() < this.errorRate) {
          reject(new Error('Mock AI service error'));
          return;
        }

        const response = MockAiResponses.getGMResponse(action);
        resolve(response);
      }, this.responseDelay);
    });
  }

  generateSceneImage(imagePrompt: string, characterId?: string): Promise<MockImageResponse> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (this.shouldSimulateError || Math.random() < this.errorRate) {
          reject(new Error('Mock image generation error'));
          return;
        }

        const response = MockAiResponses.getImageResponse(imagePrompt);
        resolve(response);
      }, this.responseDelay * 2); // Image generation takes longer
    });
  }

  // Observable versions for reactive testing
  generateGameMasterResponse$(action: string, gameState: GameState): Observable<MockGMResponse> {
    if (this.shouldSimulateError || Math.random() < this.errorRate) {
      return throwError(() => new Error('Mock AI service error')).pipe(delay(this.responseDelay));
    }

    const response = MockAiResponses.getGMResponse(action);
    return of(response).pipe(delay(this.responseDelay));
  }

  generateSceneImage$(imagePrompt: string, characterId?: string): Observable<MockImageResponse> {
    if (this.shouldSimulateError || Math.random() < this.errorRate) {
      return throwError(() => new Error('Mock image generation error')).pipe(delay(this.responseDelay * 2));
    }

    const response = MockAiResponses.getImageResponse(imagePrompt);
    return of(response).pipe(delay(this.responseDelay * 2));
  }

  // Test configuration methods
  setErrorMode(shouldError: boolean): void {
    this.shouldSimulateError = shouldError;
  }

  setErrorRate(rate: number): void {
    this.errorRate = Math.max(0, Math.min(1, rate));
  }

  setResponseDelay(delayMs: number): void {
    this.responseDelay = Math.max(0, delayMs);
  }

  simulateSlowResponse(): void {
    this.responseDelay = 5000; // 5 seconds
  }

  simulateFastResponse(): void {
    this.responseDelay = 100; // 100ms
  }

  resetToDefaults(): void {
    this.shouldSimulateError = false;
    this.responseDelay = 1000;
    this.errorRate = 0;
    MockAiResponses.resetToDefaults();
  }

  // Utility methods for testing specific scenarios
  simulateTimeoutError(): Promise<never> {
    return new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error('Request timeout'));
      }, 30000); // 30 second timeout
    });
  }

  simulateNetworkError(): Promise<never> {
    return Promise.reject(new Error('Network connection failed'));
  }

  simulateInvalidResponse(): Promise<any> {
    return Promise.resolve({
      invalid: 'response',
      missing: 'required fields'
    });
  }

  // Batch testing methods
  generateMultipleResponses(actions: string[], gameState: GameState): Promise<MockGMResponse[]> {
    const promises = actions.map(action => this.generateGameMasterResponse(action, gameState));
    return Promise.all(promises);
  }

  generateResponseSequence(actions: string[], gameState: GameState): Observable<MockGMResponse> {
    return new Observable(subscriber => {
      let index = 0;
      
      const processNext = () => {
        if (index >= actions.length) {
          subscriber.complete();
          return;
        }

        this.generateGameMasterResponse$(actions[index], gameState).subscribe({
          next: response => {
            subscriber.next(response);
            index++;
            processNext();
          },
          error: err => subscriber.error(err)
        });
      };

      processNext();
    });
  }
}