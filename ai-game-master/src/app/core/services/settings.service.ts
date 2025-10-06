import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, from, map, catchError, of, switchMap } from 'rxjs';
import { SupabaseService } from './supabase.service';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';
import { 
  UserSetting, 
  AppSettings, 
  ComfyUISettings, 
  OllamaSettings,
  DEFAULT_APP_SETTINGS,
  DEFAULT_COMFYUI_SETTINGS,
  DEFAULT_OLLAMA_SETTINGS
} from '../../models/settings.model';

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private settingsSubject = new BehaviorSubject<AppSettings>(DEFAULT_APP_SETTINGS);
  public settings$ = this.settingsSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(false);
  public loading$ = this.loadingSubject.asObservable();

  constructor(
    private supabaseService: SupabaseService,
    private authService: AuthService,
    private notificationService: NotificationService
  ) {
    this.initializeSettings();
  }

  /**
   * Initialize settings when user authenticates
   */
  private initializeSettings(): void {
    this.authService.currentUser$.subscribe(user => {
      if (user) {
        this.loadUserSettings();
      } else {
        this.settingsSubject.next(DEFAULT_APP_SETTINGS);
      }
    });
  }

  /**
   * Load user settings from database
   */
  private async loadUserSettings(): Promise<void> {
    try {
      this.loadingSubject.next(true);
      
      const { data: settings, error } = await this.supabaseService.client
        .from('user_settings')
        .select('*')
        .eq('user_id', (await this.supabaseService.client.auth.getUser()).data.user?.id);

      if (error) {
        console.error('Error loading user settings:', error);
        this.notificationService.showError('Failed to load user settings');
        return;
      }

      // Convert database settings to AppSettings format
      const appSettings = this.convertDatabaseSettingsToAppSettings(settings || []);
      this.settingsSubject.next(appSettings);

    } catch (error) {
      console.error('Error loading user settings:', error);
      this.notificationService.showError('Failed to load user settings');
    } finally {
      this.loadingSubject.next(false);
    }
  }

  /**
   * Convert database settings array to AppSettings object
   */
  private convertDatabaseSettingsToAppSettings(dbSettings: UserSetting[]): AppSettings {
    const settings = { ...DEFAULT_APP_SETTINGS };

    dbSettings.forEach(setting => {
      switch (setting.settingKey) {
        case 'ai.comfyui':
          settings.ai.comfyui = { ...DEFAULT_COMFYUI_SETTINGS, ...setting.settingValue };
          break;
        case 'ai.ollama':
          settings.ai.ollama = { ...DEFAULT_OLLAMA_SETTINGS, ...setting.settingValue };
          break;
        case 'ai.general':
          settings.ai = { 
            ...settings.ai, 
            enableImageGeneration: setting.settingValue.enableImageGeneration ?? true,
            enableTextGeneration: setting.settingValue.enableTextGeneration ?? true,
            autoGenerateImages: setting.settingValue.autoGenerateImages ?? true,
            imageGenerationTriggers: setting.settingValue.imageGenerationTriggers ?? DEFAULT_APP_SETTINGS.ai.imageGenerationTriggers
          };
          break;
        case 'preferences':
          settings.preferences = { ...DEFAULT_APP_SETTINGS.preferences, ...setting.settingValue };
          break;
      }
    });

    return settings;
  }

  /**
   * Save a specific setting to database
   */
  async saveSetting(key: string, value: any): Promise<boolean> {
    try {
      const user = await this.supabaseService.client.auth.getUser();
      if (!user.data.user) {
        throw new Error('User not authenticated');
      }

      const { error } = await this.supabaseService.client
        .from('user_settings')
        .upsert({
          user_id: user.data.user.id,
          setting_key: key,
          setting_value: value
        });

      if (error) {
        console.error('Error saving setting:', error);
        this.notificationService.showError('Failed to save setting');
        return false;
      }

      // Update local settings
      await this.loadUserSettings();
      return true;

    } catch (error) {
      console.error('Error saving setting:', error);
      this.notificationService.showError('Failed to save setting');
      return false;
    }
  }

  /**
   * Save ComfyUI settings
   */
  async saveComfyUISettings(settings: ComfyUISettings): Promise<boolean> {
    const success = await this.saveSetting('ai.comfyui', settings);
    if (success) {
      this.notificationService.showSuccess('ComfyUI settings saved successfully');
    }
    return success;
  }

  /**
   * Save Ollama settings
   */
  async saveOllamaSettings(settings: OllamaSettings): Promise<boolean> {
    const success = await this.saveSetting('ai.ollama', settings);
    if (success) {
      this.notificationService.showSuccess('Ollama settings saved successfully');
    }
    return success;
  }

  /**
   * Save AI general settings
   */
  async saveAIGeneralSettings(settings: {
    enableImageGeneration: boolean;
    enableTextGeneration: boolean;
    autoGenerateImages: boolean;
    imageGenerationTriggers: string[];
  }): Promise<boolean> {
    const success = await this.saveSetting('ai.general', settings);
    if (success) {
      this.notificationService.showSuccess('AI settings saved successfully');
    }
    return success;
  }

  /**
   * Test ComfyUI connection
   */
  async testComfyUIConnection(settings: ComfyUISettings): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${settings.serverUrl}/system_stats`, {
        method: 'GET',
        headers: settings.apiKey ? { 'Authorization': `Bearer ${settings.apiKey}` } : {},
        signal: AbortSignal.timeout(settings.timeout)
      });

      if (!response.ok) {
        return {
          success: false,
          message: `HTTP ${response.status}: ${response.statusText}`
        };
      }

      const data = await response.json();
      return {
        success: true,
        message: `Connected successfully. System: ${data.system?.os || 'Unknown'}`
      };

    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection failed'
      };
    }
  }

  /**
   * Test Ollama connection
   */
  async testOllamaConnection(settings: OllamaSettings): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${settings.serverUrl}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(settings.timeout)
      });

      if (!response.ok) {
        return {
          success: false,
          message: `HTTP ${response.status}: ${response.statusText}`
        };
      }

      const data = await response.json();
      const modelCount = data.models?.length || 0;
      return {
        success: true,
        message: `Connected successfully. ${modelCount} models available`
      };

    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection failed'
      };
    }
  }

  /**
   * Get available ComfyUI models
   */
  async getComfyUIModels(settings: ComfyUISettings): Promise<string[]> {
    try {
      const response = await fetch(`${settings.serverUrl}/object_info`, {
        method: 'GET',
        headers: settings.apiKey ? { 'Authorization': `Bearer ${settings.apiKey}` } : {},
        signal: AbortSignal.timeout(settings.timeout)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      // Extract checkpoint models from the object info
      const checkpointLoader = data.CheckpointLoaderSimple;
      if (checkpointLoader && checkpointLoader.input && checkpointLoader.input.required && checkpointLoader.input.required.ckpt_name) {
        return checkpointLoader.input.required.ckpt_name[0] || [];
      }

      return [];

    } catch (error) {
      console.error('Error fetching ComfyUI models:', error);
      return [];
    }
  }

  /**
   * Get available Ollama models
   */
  async getOllamaModels(settings: OllamaSettings): Promise<string[]> {
    try {
      const response = await fetch(`${settings.serverUrl}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(settings.timeout)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      return data.models?.map((model: any) => model.name) || [];

    } catch (error) {
      console.error('Error fetching Ollama models:', error);
      return [];
    }
  }

  /**
   * Reset settings to defaults
   */
  async resetToDefaults(): Promise<boolean> {
    try {
      const user = await this.supabaseService.client.auth.getUser();
      if (!user.data.user) {
        throw new Error('User not authenticated');
      }

      // Delete all user settings
      const { error } = await this.supabaseService.client
        .from('user_settings')
        .delete()
        .eq('user_id', user.data.user.id);

      if (error) {
        console.error('Error resetting settings:', error);
        this.notificationService.showError('Failed to reset settings');
        return false;
      }

      // Reset local settings
      this.settingsSubject.next(DEFAULT_APP_SETTINGS);
      this.notificationService.showSuccess('Settings reset to defaults');
      return true;

    } catch (error) {
      console.error('Error resetting settings:', error);
      this.notificationService.showError('Failed to reset settings');
      return false;
    }
  }

  /**
   * Export settings as JSON
   */
  exportSettings(): string {
    const currentSettings = this.settingsSubject.value;
    return JSON.stringify(currentSettings, null, 2);
  }

  /**
   * Import settings from JSON
   */
  async importSettings(settingsJson: string): Promise<boolean> {
    try {
      const settings = JSON.parse(settingsJson) as AppSettings;
      
      // Validate settings structure
      if (!settings.ai || !settings.preferences) {
        throw new Error('Invalid settings format');
      }

      // Save each setting category
      const promises = [
        this.saveSetting('ai.comfyui', settings.ai.comfyui),
        this.saveSetting('ai.ollama', settings.ai.ollama),
        this.saveSetting('ai.general', {
          enableImageGeneration: settings.ai.enableImageGeneration,
          enableTextGeneration: settings.ai.enableTextGeneration,
          autoGenerateImages: settings.ai.autoGenerateImages,
          imageGenerationTriggers: settings.ai.imageGenerationTriggers
        }),
        this.saveSetting('preferences', settings.preferences)
      ];

      const results = await Promise.all(promises);
      const allSuccessful = results.every(result => result);

      if (allSuccessful) {
        this.notificationService.showSuccess('Settings imported successfully');
      } else {
        this.notificationService.showWarning('Some settings failed to import');
      }

      return allSuccessful;

    } catch (error) {
      console.error('Error importing settings:', error);
      this.notificationService.showError('Failed to import settings: Invalid format');
      return false;
    }
  }

  /**
   * Get current settings value
   */
  getCurrentSettings(): AppSettings {
    return this.settingsSubject.value;
  }

  /**
   * Get specific setting section
   */
  getComfyUISettings(): ComfyUISettings {
    return this.settingsSubject.value.ai.comfyui;
  }

  getOllamaSettings(): OllamaSettings {
    return this.settingsSubject.value.ai.ollama;
  }
}