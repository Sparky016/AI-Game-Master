import { ComponentFixture } from '@angular/core/testing';
import { DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';

export class TestUtilities {
  /**
   * Find element by test ID
   */
  static findByTestId<T>(fixture: ComponentFixture<T>, testId: string): DebugElement | null {
    return fixture.debugElement.query(By.css(`[data-testid="${testId}"]`));
  }

  /**
   * Find all elements by test ID
   */
  static findAllByTestId<T>(fixture: ComponentFixture<T>, testId: string): DebugElement[] {
    return fixture.debugElement.queryAll(By.css(`[data-testid="${testId}"]`));
  }

  /**
   * Get text content of element by test ID
   */
  static getTextByTestId<T>(fixture: ComponentFixture<T>, testId: string): string {
    const element = this.findByTestId(fixture, testId);
    return element?.nativeElement?.textContent?.trim() || '';
  }

  /**
   * Click element by test ID
   */
  static clickByTestId<T>(fixture: ComponentFixture<T>, testId: string): void {
    const element = this.findByTestId(fixture, testId);
    if (element) {
      element.nativeElement.click();
      fixture.detectChanges();
    }
  }

  /**
   * Set input value by test ID
   */
  static setInputValue<T>(fixture: ComponentFixture<T>, testId: string, value: string): void {
    const element = this.findByTestId(fixture, testId);
    if (element) {
      element.nativeElement.value = value;
      element.nativeElement.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    }
  }

  /**
   * Wait for async operations to complete
   */
  static async waitForAsync(): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, 0));
  }

  /**
   * Create mock user for testing
   */
  static createMockUser(overrides: Partial<any> = {}) {
    return {
      id: 'test-user-id',
      email: 'test@example.com',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...overrides
    };
  }

  /**
   * Create mock character for testing
   */
  static createMockCharacter(overrides: Partial<any> = {}) {
    return {
      id: 'test-character-id',
      user_id: 'test-user-id',
      name: 'Test Hero',
      class: 'warrior',
      trigger_token: 'testhero',
      lora_model_path: '/models/warrior.safetensors',
      created_at: new Date().toISOString(),
      ...overrides
    };
  }

  /**
   * Create mock campaign for testing
   */
  static createMockCampaign(overrides: Partial<any> = {}) {
    return {
      id: 'test-campaign-id',
      title: 'Test Campaign',
      description: 'A test campaign for unit testing',
      acts: [
        {
          id: 'act-1',
          title: 'Test Act',
          milestones: [
            {
              id: 'milestone-1',
              title: 'Test Milestone',
              objective: 'Complete the test',
              description: 'This is a test milestone'
            }
          ]
        }
      ],
      created_at: new Date().toISOString(),
      ...overrides
    };
  }

  /**
   * Create mock game state for testing
   */
  static createMockGameState(overrides: Partial<any> = {}) {
    return {
      id: 'test-game-state-id',
      userId: 'test-user-id',
      campaignId: 'test-campaign-id',
      characterId: 'test-character-id',
      currentAct: 'act-1',
      currentMilestone: 'milestone-1',
      conversationHistory: [
        {
          role: 'assistant' as const,
          content: 'Welcome to the test campaign!',
          timestamp: new Date()
        }
      ],
      lastSaved: new Date(),
      ...overrides
    };
  }

  /**
   * Create mock AI response for testing
   */
  static createMockAIResponse(overrides: Partial<any> = {}) {
    return {
      narrative: 'This is a test narrative response from the AI Game Master.',
      imagePrompt: 'test scene with character in fantasy setting',
      ...overrides
    };
  }

  /**
   * Create mock image response for testing
   */
  static createMockImageResponse(overrides: Partial<any> = {}) {
    return {
      imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjI1MCIgeT0iMTUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+VGVzdCBJbWFnZTwvdGV4dD48L3N2Zz4=',
      ...overrides
    };
  }

  /**
   * Simulate form submission
   */
  static submitForm<T>(fixture: ComponentFixture<T>, formSelector: string = 'form'): void {
    const form = fixture.debugElement.query(By.css(formSelector));
    if (form) {
      form.nativeElement.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
    }
  }

  /**
   * Simulate keyboard event
   */
  static triggerKeyEvent<T>(
    fixture: ComponentFixture<T>, 
    testId: string, 
    eventType: string, 
    key: string
  ): void {
    const element = this.findByTestId(fixture, testId);
    if (element) {
      const event = new KeyboardEvent(eventType, { key });
      element.nativeElement.dispatchEvent(event);
      fixture.detectChanges();
    }
  }

  /**
   * Check if element has CSS class
   */
  static hasClass<T>(fixture: ComponentFixture<T>, testId: string, className: string): boolean {
    const element = this.findByTestId(fixture, testId);
    return element?.nativeElement?.classList?.contains(className) || false;
  }

  /**
   * Get element attribute value
   */
  static getAttribute<T>(fixture: ComponentFixture<T>, testId: string, attribute: string): string | null {
    const element = this.findByTestId(fixture, testId);
    return element?.nativeElement?.getAttribute(attribute) || null;
  }

  /**
   * Check if element is visible
   */
  static isVisible<T>(fixture: ComponentFixture<T>, testId: string): boolean {
    const element = this.findByTestId(fixture, testId);
    if (!element) return false;
    
    const style = window.getComputedStyle(element.nativeElement);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  }

  /**
   * Wait for element to appear
   */
  static async waitForElement<T>(
    fixture: ComponentFixture<T>, 
    testId: string, 
    timeout: number = 5000
  ): Promise<DebugElement> {
    const startTime = Date.now();
    
    while (Date.now() - startTime < timeout) {
      const element = this.findByTestId(fixture, testId);
      if (element) {
        return element;
      }
      
      fixture.detectChanges();
      await this.waitForAsync();
    }
    
    throw new Error(`Element with test-id "${testId}" not found within ${timeout}ms`);
  }

  /**
   * Mock localStorage for testing
   */
  static mockLocalStorage(): Storage {
    const store: Record<string, string> = {};
    
    return {
      getItem: (key: string) => store[key] || null,
      setItem: (key: string, value: string) => { store[key] = value; },
      removeItem: (key: string) => { delete store[key]; },
      clear: () => { Object.keys(store).forEach(key => delete store[key]); },
      key: (index: number) => Object.keys(store)[index] || null,
      length: Object.keys(store).length
    };
  }

  /**
   * Create spy object with methods
   */
  static createSpyObj(baseName: string, methodNames: string[]): jasmine.SpyObj<any> {
    const obj: any = {};
    methodNames.forEach(method => {
      obj[method] = jasmine.createSpy(`${baseName}.${method}`);
    });
    return obj;
  }
}