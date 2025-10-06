# Design Document

## Overview

The AI Game Master Angular Game is a sophisticated web application that combines modern frontend technologies with AI services to create an immersive narrative RPG experience. The system architecture follows a client-server pattern with Angular as the frontend, Supabase for backend services, and specialized AI services (Ollama for text generation, ComfyUI for image generation) integrated through proxy functions.

The application implements a reactive, event-driven architecture where user actions trigger AI responses, which in turn generate both narrative content and visual representations. The design emphasizes modularity, scalability, and maintainability while ensuring smooth user experience through proper state management and error handling.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A[Angular Frontend]
        A1[Game Component]
        A2[Auth Component]
        A3[Character Component]
        A4[Campaign Component]
    end
    
    subgraph "Backend Services"
        B[Supabase]
        B1[Authentication]
        B2[Database]
        B3[Edge Functions]
    end
    
    subgraph "AI Services"
        C[Ollama Server]
        D[ComfyUI Server]
    end
    
    A --> B
    B3 --> C
    B3 --> D
    A1 --> A2
    A1 --> A3
    A1 --> A4
```

### Service Architecture Pattern

The application follows a layered service architecture:

1. **Presentation Layer**: Angular components handle user interface and user interactions
2. **Service Layer**: Angular services manage business logic, state, and external API communications
3. **Integration Layer**: Supabase Edge Functions act as proxies to AI services
4. **Data Layer**: Supabase database handles persistent storage
5. **AI Layer**: Ollama and ComfyUI provide specialized AI capabilities

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant GC as Game Component
    participant GS as Game Service
    participant SF as Supabase Functions
    participant O as Ollama
    participant CF as ComfyUI
    participant DB as Database
    
    U->>GC: Enter action
    GC->>GS: Process action
    GS->>SF: Send to GM Proxy
    SF->>O: Generate narrative
    O->>SF: Return JSON response
    SF->>GS: Return narrative + image prompt
    GS->>GC: Update narrative display
    GS->>SF: Send to Image Proxy
    SF->>CF: Generate scene image
    CF->>SF: Return generated image
    SF->>GS: Return image URL
    GS->>GC: Update scene display
    GS->>DB: Save game state
```

## Components and Interfaces

### Frontend Components

#### AuthComponent
- **Purpose**: Handles user authentication (login/register/profile)
- **Key Methods**:
  - `signUp(email: string, password: string): Promise<void>`
  - `signIn(email: string, password: string): Promise<void>`
  - `signOut(): Promise<void>`
- **Dependencies**: AuthService, Router

#### GameComponent
- **Purpose**: Main game interface displaying narrative, images, and handling player input
- **Key Properties**:
  - `currentNarrative: string`
  - `currentImage: string`
  - `isLoading: boolean`
  - `conversationHistory: Message[]`
- **Key Methods**:
  - `submitAction(action: string): void`
  - `loadGameState(): void`
- **Dependencies**: GameService, CampaignService

#### CharacterCreationComponent
- **Purpose**: Character creation interface
- **Key Properties**:
  - `characterName: string`
  - `availableClasses: CharacterClass[]`
  - `selectedClass: CharacterClass`
- **Key Methods**:
  - `createCharacter(): void`
  - `validateCharacterData(): boolean`
- **Dependencies**: CharacterService

#### CampaignSelectionComponent
- **Purpose**: Campaign selection and management
- **Key Properties**:
  - `availableCampaigns: Campaign[]`
  - `playerProgress: CampaignProgress[]`
- **Key Methods**:
  - `selectCampaign(campaignId: string): void`
  - `loadCampaignProgress(): void`
- **Dependencies**: CampaignService

### Frontend Services

#### AuthService
- **Purpose**: Manages user authentication state and operations
- **Key Properties**:
  - `currentUser$: Observable<User | null>`
  - `isAuthenticated$: Observable<boolean>`
- **Key Methods**:
  - `signUp(credentials: AuthCredentials): Promise<AuthResponse>`
  - `signIn(credentials: AuthCredentials): Promise<AuthResponse>`
  - `signOut(): Promise<void>`
  - `getCurrentUser(): User | null`

#### GameService
- **Purpose**: Core game logic and state management
- **Key Properties**:
  - `gameState$: Observable<GameState>`
  - `isProcessing$: Observable<boolean>`
- **Key Methods**:
  - `processPlayerAction(action: string): Promise<void>`
  - `loadGame(campaignId: string): Promise<void>`
  - `saveGameState(): Promise<void>`
  - `resetGame(): void`

#### CampaignService
- **Purpose**: Campaign data and progress management
- **Key Methods**:
  - `getCampaigns(): Promise<Campaign[]>`
  - `getCampaignProgress(userId: string): Promise<CampaignProgress[]>`
  - `updateProgress(progress: CampaignProgress): Promise<void>`

#### CharacterService
- **Purpose**: Character creation and management
- **Key Methods**:
  - `createCharacter(character: Character): Promise<Character>`
  - `getCharacterClasses(): Promise<CharacterClass[]>`
  - `updateCharacter(character: Character): Promise<void>`

### Backend Edge Functions

#### GM Proxy Function
- **Purpose**: Interfaces with Ollama to generate narrative responses
- **Input**: `{ action: string, gameState: GameState, conversationHistory: Message[] }`
- **Output**: `{ narrative: string, imagePrompt: string }`
- **Key Logic**:
  - Constructs system prompt with campaign context
  - Manages conversation history
  - Validates and parses AI response

#### Image Generation Proxy Function
- **Purpose**: Interfaces with ComfyUI to generate scene images
- **Input**: `{ imagePrompt: string, characterId?: string }`
- **Output**: `{ imageUrl: string }`
- **Key Logic**:
  - Selects appropriate ComfyUI workflow
  - Handles character-specific LoRA loading
  - Manages image generation queue

#### Campaign API Function
- **Purpose**: Serves campaign structure and manages progress
- **Endpoints**:
  - `GET /campaigns` - List available campaigns
  - `GET /campaigns/:id` - Get campaign details
  - `PUT /campaigns/:id/progress` - Update player progress

## Data Models

### User Profile
```typescript
interface UserProfile {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Character
```typescript
interface Character {
  id: string;
  userId: string;
  name: string;
  class: CharacterClass;
  triggerToken: string;
  loraModelPath: string;
  createdAt: Date;
}

interface CharacterClass {
  id: string;
  name: string;
  description: string;
  defaultLoraModel: string;
}
```

### Campaign
```typescript
interface Campaign {
  id: string;
  title: string;
  description: string;
  acts: Act[];
  createdAt: Date;
}

interface Act {
  id: string;
  title: string;
  milestones: Milestone[];
}

interface Milestone {
  id: string;
  title: string;
  objective: string;
  description: string;
}
```

### Game State
```typescript
interface GameState {
  id: string;
  userId: string;
  campaignId: string;
  characterId: string;
  currentAct: string;
  currentMilestone: string;
  conversationHistory: Message[];
  lastSaved: Date;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}
```

### Campaign Progress
```typescript
interface CampaignProgress {
  id: string;
  userId: string;
  campaignId: string;
  currentAct: string;
  currentMilestone: string;
  completedMilestones: string[];
  startedAt: Date;
  lastPlayedAt: Date;
}
```

## Error Handling

### Frontend Error Handling
- **Service Level**: All services implement try-catch blocks with proper error logging
- **Component Level**: Components display user-friendly error messages and loading states
- **Global Level**: Angular ErrorHandler captures unhandled exceptions
- **Network Level**: HTTP interceptors handle network errors and retry logic

### Backend Error Handling
- **Edge Functions**: Implement proper error responses with status codes
- **Database Operations**: Handle connection failures and constraint violations
- **AI Service Integration**: Implement timeout handling and fallback responses
- **Rate Limiting**: Implement request throttling to prevent abuse

### AI Service Error Handling
- **Ollama Integration**: Handle model loading failures and response timeouts
- **ComfyUI Integration**: Handle workflow failures and image generation errors
- **Fallback Strategies**: Provide default responses when AI services are unavailable

## Testing Strategy

### Unit Testing
- **Angular Components**: Test component logic, user interactions, and data binding
- **Angular Services**: Test business logic, API calls, and state management
- **Edge Functions**: Test request/response handling and AI service integration
- **Coverage Target**: 80% code coverage minimum

### Integration Testing
- **API Integration**: Test communication between frontend and backend services
- **Database Operations**: Test CRUD operations and data consistency
- **AI Service Integration**: Test Ollama and ComfyUI proxy functions
- **Authentication Flow**: Test complete user authentication workflows

### End-to-End Testing
- **User Workflows**: Test complete user journeys from registration to gameplay
- **Game Loop Testing**: Test the complete action-response-image generation cycle
- **Cross-browser Testing**: Ensure compatibility across major browsers
- **Performance Testing**: Test response times and resource usage

### AI Service Testing
- **Mock AI Responses**: Create mock responses for consistent testing
- **Prompt Engineering**: Test various input scenarios and edge cases
- **Image Generation**: Test different character and scene combinations
- **Error Scenarios**: Test AI service failures and recovery

## Security Considerations

### Authentication Security
- **Password Requirements**: Enforce strong password policies
- **Session Management**: Implement secure session handling with proper timeouts
- **JWT Security**: Use secure JWT tokens with appropriate expiration
- **Rate Limiting**: Implement login attempt limiting

### Data Security
- **Input Validation**: Sanitize all user inputs to prevent injection attacks
- **Database Security**: Use parameterized queries and proper access controls
- **API Security**: Implement proper authorization checks on all endpoints
- **Data Encryption**: Encrypt sensitive data at rest and in transit

### AI Service Security
- **Prompt Injection**: Validate and sanitize prompts sent to AI services
- **Content Filtering**: Implement content moderation for generated content
- **Resource Limits**: Implement proper resource limits for AI operations
- **Access Control**: Secure AI service endpoints with proper authentication

## Performance Optimization

### Frontend Performance
- **Lazy Loading**: Implement route-based code splitting
- **Image Optimization**: Optimize generated images for web delivery
- **Caching Strategy**: Implement proper caching for static assets and API responses
- **Bundle Optimization**: Minimize bundle size through tree shaking and compression

### Backend Performance
- **Database Optimization**: Implement proper indexing and query optimization
- **Connection Pooling**: Use connection pooling for database operations
- **Caching Layer**: Implement Redis caching for frequently accessed data
- **CDN Integration**: Use CDN for static asset delivery

### AI Service Performance
- **Model Optimization**: Use optimized models for faster inference
- **Request Queuing**: Implement proper queuing for AI service requests
- **Parallel Processing**: Process narrative and image generation in parallel when possible
- **Resource Management**: Monitor and manage AI service resource usage