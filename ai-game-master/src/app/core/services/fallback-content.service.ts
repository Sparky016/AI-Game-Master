import { Injectable } from '@angular/core';

export interface FallbackImage {
  url: string;
  alt: string;
  description: string;
}

export interface FallbackContent {
  narrative?: string;
  image?: FallbackImage;
}

@Injectable({
  providedIn: 'root'
})
export class FallbackContentService {
  private readonly fallbackImages: { [key: string]: FallbackImage[] } = {
    // Fantasy/Adventure themed fallback images
    adventure: [
      {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMkEyQTJBIi8+CjxjaXJjbGUgY3g9IjIwMCIgY3k9IjE1MCIgcj0iNDAiIGZpbGw9IiM2NjY2NjYiLz4KPHN2ZyB4PSIxNzAiIHk9IjEyMCIgd2lkdGg9IjYwIiBoZWlnaHQ9IjYwIiBmaWxsPSIjOTk5OTk5Ij4KPHN2ZyB4PSIyMCIgeT0iMjAiIHdpZHRoPSIyMCIgaGVpZ2h0PSIyMCIgZmlsbD0iI0ZGRkZGRiI+CjxwYXRoIGQ9Ik0xMCAwTDIwIDIwSDBMMTAgMFoiLz4KPC9zdmc+CjwvZz4KPHR4dCB4PSIyMDAiIHk9IjI1MCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE2IiBmaWxsPSIjQ0NDQ0NDIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5TY2VuZSBJbWFnZSBVbmF2YWlsYWJsZTwvdHh0Pgo8L3N2Zz4K',
        alt: 'Adventure scene placeholder',
        description: 'A mystical adventure scene awaits your imagination'
      },
      {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMUEyMzMzIi8+CjxjaXJjbGUgY3g9IjEwMCIgY3k9IjgwIiByPSIzMCIgZmlsbD0iI0ZGRDcwMCIgb3BhY2l0eT0iMC44Ii8+Cjxwb2x5Z29uIHBvaW50cz0iMjAwLDUwIDI1MCwxNTAgMTUwLDE1MCIgZmlsbD0iIzMzNjY5OSIvPgo8cmVjdCB4PSIzMDAiIHk9IjIwMCIgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjMjI1NTMzIi8+Cjx0ZXh0IHg9IjIwMCIgeT0iMjUwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiNBQUFBQUEiIHRleHQtYW5jaG9yPSJtaWRkbGUiPkltYWdpbmUgdGhlIFNjZW5lPC90ZXh0Pgo8L3N2Zz4K',
        alt: 'Fantasy landscape placeholder',
        description: 'A fantastical landscape stretches before you'
      }
    ],
    
    // Character-focused fallback images
    character: [
      {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMkMyQzJDIi8+CjxjaXJjbGUgY3g9IjIwMCIgY3k9IjEyMCIgcj0iNDAiIGZpbGw9IiM2NjY2NjYiLz4KPHJlY3QgeD0iMTcwIiB5PSIxNjAiIHdpZHRoPSI2MCIgaGVpZ2h0PSI4MCIgZmlsbD0iIzU1NTU1NSIvPgo8dGV4dCB4PSIyMDAiIHk9IjI2MCIgZm9udC1mYW1pbHk9IkFyaWFsLCBzYW5zLXNlcmlmIiBmb250LXNpemU9IjE0IiBmaWxsPSIjQkJCQkJCIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5Zb3VyIENoYXJhY3RlcjwvdGV4dD4KPC9zdmc+',
        alt: 'Character placeholder',
        description: 'Your character stands ready for adventure'
      }
    ],
    
    // Environment/location fallback images
    environment: [
      {
        url: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDQwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjMTEyMjMzIi8+CjxwYXRoIGQ9Ik0wIDIwMEw0MDAgMjUwVjMwMEgwVjIwMFoiIGZpbGw9IiMyMjQ0MzMiLz4KPHN2ZyB4PSI1MCIgeT0iNTAiIHdpZHRoPSIzMDAiIGhlaWdodD0iMTAwIiBmaWxsPSIjNDQ2NjU1Ij4KPHN2ZyB4PSIwIiB5PSI1MCIgd2lkdGg9IjMwMCIgaGVpZ2h0PSI1MCIgZmlsbD0iIzMzNTU0NCIvPgo8L2c+Cjx0ZXh0IHg9IjIwMCIgeT0iMjcwIiBmb250LWZhbWlseT0iQXJpYWwsIHNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiNBQUFBQUEiIHRleHQtYW5jaG9yPSJtaWRkbGUiPkEgTXlzdGVyaW91cyBMb2NhdGlvbjwvdGV4dD4KPC9zdmc+',
        alt: 'Environment placeholder',
        description: 'A mysterious location surrounds you'
      }
    ]
  };

  private readonly fallbackNarratives = [
    "The Game Master pauses to consider your action, gathering thoughts for the next part of your adventure...",
    "Your action echoes through the realm as the story unfolds in unexpected ways...",
    "The threads of fate weave together as your choice shapes the narrative ahead...",
    "Time seems to slow as the consequences of your decision ripple through the world...",
    "The Game Master's voice carries on the wind, preparing to reveal what happens next..."
  ];

  /**
   * Get a fallback image based on context
   */
  getFallbackImage(context?: string, characterId?: string): FallbackImage {
    let imageCategory = 'adventure';
    
    if (characterId) {
      imageCategory = 'character';
    } else if (context) {
      const lowerContext = context.toLowerCase();
      if (lowerContext.includes('character') || lowerContext.includes('person') || lowerContext.includes('figure')) {
        imageCategory = 'character';
      } else if (lowerContext.includes('location') || lowerContext.includes('place') || lowerContext.includes('room') || lowerContext.includes('area')) {
        imageCategory = 'environment';
      }
    }

    const images = this.fallbackImages[imageCategory] || this.fallbackImages['adventure'];
    const randomIndex = Math.floor(Math.random() * images.length);
    return images[randomIndex];
  }

  /**
   * Get a fallback narrative message
   */
  getFallbackNarrative(): string {
    const randomIndex = Math.floor(Math.random() * this.fallbackNarratives.length);
    return this.fallbackNarratives[randomIndex];
  }

  /**
   * Get complete fallback content
   */
  getFallbackContent(context?: string, characterId?: string): FallbackContent {
    return {
      narrative: this.getFallbackNarrative(),
      image: this.getFallbackImage(context, characterId)
    };
  }

  /**
   * Check if an image URL is a fallback image
   */
  isFallbackImage(imageUrl: string): boolean {
    return imageUrl.startsWith('data:image/svg+xml');
  }

  /**
   * Get error-specific fallback content
   */
  getErrorFallbackContent(errorType: 'timeout' | 'network' | 'server' | 'unknown'): FallbackContent {
    const errorMessages = {
      timeout: "The Game Master is taking longer than usual to respond. Your adventure continues...",
      network: "A mystical interference disrupts the connection. The story persists in your imagination...",
      server: "The Game Master's voice fades momentarily, but your journey remains vivid...",
      unknown: "An unexpected twist in the narrative fabric occurs, but your adventure endures..."
    };

    return {
      narrative: errorMessages[errorType] || errorMessages.unknown,
      image: this.getFallbackImage('error')
    };
  }

  /**
   * Create a loading placeholder image
   */
  getLoadingPlaceholder(message = 'Generating scene...'): FallbackImage {
    const loadingSvg = `
      <svg width="400" height="300" viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="400" height="300" fill="#1A1A1A"/>
        <circle cx="200" cy="150" r="30" fill="none" stroke="#666666" stroke-width="3" stroke-dasharray="10 5">
          <animateTransform attributeName="transform" type="rotate" values="0 200 150;360 200 150" dur="2s" repeatCount="indefinite"/>
        </circle>
        <text x="200" y="220" font-family="Arial, sans-serif" font-size="14" fill="#AAAAAA" text-anchor="middle">${message}</text>
      </svg>
    `;
    
    return {
      url: `data:image/svg+xml;base64,${btoa(loadingSvg)}`,
      alt: 'Loading scene',
      description: message
    };
  }

  /**
   * Create a custom fallback image with text
   */
  createCustomFallback(text: string, backgroundColor = '#2A2A2A', textColor = '#CCCCCC'): FallbackImage {
    const customSvg = `
      <svg width="400" height="300" viewBox="0 0 400 300" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="400" height="300" fill="${backgroundColor}"/>
        <text x="200" y="150" font-family="Arial, sans-serif" font-size="16" fill="${textColor}" text-anchor="middle">${text}</text>
      </svg>
    `;
    
    return {
      url: `data:image/svg+xml;base64,${btoa(customSvg)}`,
      alt: text,
      description: text
    };
  }
}