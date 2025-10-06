export interface MockGMResponse {
  narrative: string;
  imagePrompt: string;
}

export interface MockImageResponse {
  imageUrl: string;
}

export class MockAiResponses {
  private static gmResponses: Record<string, MockGMResponse> = {
    'look around': {
      narrative: 'You find yourself standing in a vast, desolate wasteland. The ground beneath your feet is cracked and dry, with strange crystalline formations jutting out at odd angles. In the distance, you can see the ruins of what might have once been a great city, now twisted and fragmented by temporal anomalies.',
      imagePrompt: 'post-apocalyptic wasteland, cracked earth, crystalline formations, ruined city in distance, dramatic sky'
    },
    'examine artifact': {
      narrative: 'As you approach the glowing artifact, you notice it pulses with an otherworldly energy. The object appears to be made of an unknown metal that shifts between different states of matter. Strange symbols dance across its surface, and you feel a tingling sensation as temporal energy radiates from within.',
      imagePrompt: 'glowing temporal artifact, shifting metal surface, dancing symbols, energy emanation, character examining closely'
    },
    'explore area': {
      narrative: 'You begin to explore the immediate area, carefully stepping over the fractured terrain. Each step reveals new temporal distortions - patches where time moves differently, creating ripples in the air. You discover the remnants of a research facility, its equipment scattered and partially phased between different time periods.',
      imagePrompt: 'character exploring fractured landscape, temporal distortions visible in air, scattered research equipment, time ripples'
    },
    'enter building': {
      narrative: 'You cautiously enter the partially collapsed structure. Inside, you find a laboratory frozen in time - literally. Some equipment hovers in mid-air, caught in temporal stasis, while other devices age rapidly before your eyes. A computer terminal flickers with corrupted data from multiple timelines.',
      imagePrompt: 'interior laboratory, equipment in temporal stasis, floating objects, aging devices, flickering computer terminal'
    },
    'talk to survivor': {
      narrative: 'The survivor looks at you with eyes that have seen too much. "The Chronos Incident," they whisper, "it shattered time itself. We\'re living in the fragments now, where past, present, and future collide. The only way forward is to find the Temporal Core and restore the timeline... if such a thing is even possible anymore."',
      imagePrompt: 'weathered survivor character, intense eyes, post-apocalyptic clothing, speaking urgently, temporal distortions in background'
    },
    'default': {
      narrative: 'You take a moment to assess your situation. The world around you continues to shift and change as temporal energies flow through the landscape. Every decision you make here could have consequences that ripple through time itself.',
      imagePrompt: 'character in contemplative pose, shifting temporal landscape, energy flows, dramatic lighting'
    }
  };

  private static imageResponses: Record<string, MockImageResponse> = {
    'wasteland': {
      imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzMzMzMzMyIvPjx0ZXh0IHg9IjI1MCIgeT0iMTUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2Ij5XYXN0ZWxhbmQgU2NlbmU8L3RleHQ+PC9zdmc+'
    },
    'artifact': {
      imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzIyMjI0NCIvPjxjaXJjbGUgY3g9IjI1MCIgY3k9IjE1MCIgcj0iNTAiIGZpbGw9IiM0NDg4ZmYiIG9wYWNpdHk9IjAuOCIvPjx0ZXh0IHg9IjI1MCIgeT0iMjUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2Ij5HbG93aW5nIEFydGlmYWN0PC90ZXh0Pjwvc3ZnPg=='
    },
    'laboratory': {
      imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzMzNDQ1NSIvPjxyZWN0IHg9IjEwMCIgeT0iMTAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iIzU1NjY3NyIvPjx0ZXh0IHg9IjI1MCIgeT0iMjUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2Ij5BYmFuZG9uZWQgTGFib3JhdG9yeTwvdGV4dD48L3N2Zz4='
    },
    'default': {
      imageUrl: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNTAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzQ0NDQ0NCIvPjx0ZXh0IHg9IjI1MCIgeT0iMTUwIiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2Ij5HZW5lcmF0ZWQgU2NlbmU8L3RleHQ+PC9zdmc+'
    }
  };

  static getGMResponse(action: string): MockGMResponse {
    const normalizedAction = action.toLowerCase().trim();
    
    // Find matching response based on keywords
    for (const [key, response] of Object.entries(this.gmResponses)) {
      if (normalizedAction.includes(key)) {
        return response;
      }
    }
    
    return this.gmResponses['default'];
  }

  static getImageResponse(prompt: string): MockImageResponse {
    const normalizedPrompt = prompt.toLowerCase();
    
    if (normalizedPrompt.includes('wasteland') || normalizedPrompt.includes('desolate')) {
      return this.imageResponses['wasteland'];
    }
    if (normalizedPrompt.includes('artifact') || normalizedPrompt.includes('glowing')) {
      return this.imageResponses['artifact'];
    }
    if (normalizedPrompt.includes('laboratory') || normalizedPrompt.includes('lab')) {
      return this.imageResponses['laboratory'];
    }
    
    return this.imageResponses['default'];
  }

  static getAllGMResponses(): Record<string, MockGMResponse> {
    return { ...this.gmResponses };
  }

  static getAllImageResponses(): Record<string, MockImageResponse> {
    return { ...this.imageResponses };
  }

  // Method to add custom responses for specific tests
  static addCustomGMResponse(key: string, response: MockGMResponse): void {
    this.gmResponses[key] = response;
  }

  static addCustomImageResponse(key: string, response: MockImageResponse): void {
    this.imageResponses[key] = response;
  }

  // Method to reset to default responses
  static resetToDefaults(): void {
    // Remove any custom responses added during tests
    const defaultKeys = ['look around', 'examine artifact', 'explore area', 'enter building', 'talk to survivor', 'default'];
    const currentKeys = Object.keys(this.gmResponses);
    
    currentKeys.forEach(key => {
      if (!defaultKeys.includes(key)) {
        delete this.gmResponses[key];
      }
    });
  }
}