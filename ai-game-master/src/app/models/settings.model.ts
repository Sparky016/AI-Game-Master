export interface UserSetting {
  id: string;
  userId: string;
  settingKey: string;
  settingValue: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface ComfyUISettings {
  serverUrl: string;
  apiKey?: string;
  defaultModel: string;
  imageWidth: number;
  imageHeight: number;
  steps: number;
  cfgScale: number;
  sampler: string;
  scheduler: string;
  seed?: number;
  enableUpscaling: boolean;
  upscaleModel?: string;
  batchSize: number;
  timeout: number;
  enableNSFWFilter: boolean;
  customWorkflow?: string;
}

export interface OllamaSettings {
  serverUrl: string;
  defaultModel: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  topK: number;
  repeatPenalty: number;
  timeout: number;
  systemPrompt?: string;
}

export interface AISettings {
  comfyui: ComfyUISettings;
  ollama: OllamaSettings;
  enableImageGeneration: boolean;
  enableTextGeneration: boolean;
  autoGenerateImages: boolean;
  imageGenerationTriggers: string[];
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  notifications: {
    gameUpdates: boolean;
    systemMessages: boolean;
    emailNotifications: boolean;
  };
  gameplay: {
    autoSave: boolean;
    autoSaveInterval: number;
    showDiceRolls: boolean;
    enableSoundEffects: boolean;
    enableBackgroundMusic: boolean;
  };
  accessibility: {
    highContrast: boolean;
    largeText: boolean;
    reducedMotion: boolean;
    screenReader: boolean;
  };
}

export interface AppSettings {
  ai: AISettings;
  preferences: UserPreferences;
}

// Default settings
export const DEFAULT_COMFYUI_SETTINGS: ComfyUISettings = {
  serverUrl: 'http://localhost:8188',
  defaultModel: 'sd_xl_base_1.0.safetensors',
  imageWidth: 1024,
  imageHeight: 1024,
  steps: 20,
  cfgScale: 7.0,
  sampler: 'euler',
  scheduler: 'normal',
  enableUpscaling: false,
  batchSize: 1,
  timeout: 60000,
  enableNSFWFilter: true
};

export const DEFAULT_OLLAMA_SETTINGS: OllamaSettings = {
  serverUrl: 'http://localhost:11434',
  defaultModel: 'llama2',
  temperature: 0.7,
  maxTokens: 2048,
  topP: 0.9,
  topK: 40,
  repeatPenalty: 1.1,
  timeout: 30000
};

export const DEFAULT_AI_SETTINGS: AISettings = {
  comfyui: DEFAULT_COMFYUI_SETTINGS,
  ollama: DEFAULT_OLLAMA_SETTINGS,
  enableImageGeneration: true,
  enableTextGeneration: true,
  autoGenerateImages: true,
  imageGenerationTriggers: ['character creation', 'scene description', 'combat']
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  theme: 'auto',
  language: 'en',
  notifications: {
    gameUpdates: true,
    systemMessages: true,
    emailNotifications: false
  },
  gameplay: {
    autoSave: true,
    autoSaveInterval: 300000, // 5 minutes
    showDiceRolls: true,
    enableSoundEffects: true,
    enableBackgroundMusic: false
  },
  accessibility: {
    highContrast: false,
    largeText: false,
    reducedMotion: false,
    screenReader: false
  }
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  ai: DEFAULT_AI_SETTINGS,
  preferences: DEFAULT_USER_PREFERENCES
};