import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subject, Observable } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { SettingsService } from '../../core/services/settings.service';
import { NotificationService } from '../../core/services/notification.service';
import { ComfyUISettings, OllamaSettings, AppSettings } from '../../models/settings.model';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss'
})
export class SettingsComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  comfyUIForm!: FormGroup;
  ollamaForm!: FormGroup;
  generalForm!: FormGroup;

  loading$!: Observable<boolean>;

  activeTab = 'comfyui';

  // Connection test results
  comfyUITestResult: { success: boolean; message: string } | null = null;
  ollamaTestResult: { success: boolean; message: string } | null = null;

  // Available models
  availableComfyUIModels: string[] = [];
  availableOllamaModels: string[] = [];

  // Loading states
  testingComfyUI = false;
  testingOllama = false;
  loadingModels = false;

  constructor(
    private fb: FormBuilder,
    private settingsService: SettingsService,
    private notificationService: NotificationService
  ) {
    this.initializeForms();
    this.loading$ = this.settingsService.loading$;
  }

  ngOnInit(): void {
    this.loadSettings();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeForms(): void {
    this.comfyUIForm = this.fb.group({
      serverUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
      apiKey: [''],
      defaultModel: ['', Validators.required],
      imageWidth: [1024, [Validators.required, Validators.min(64), Validators.max(4096)]],
      imageHeight: [1024, [Validators.required, Validators.min(64), Validators.max(4096)]],
      steps: [20, [Validators.required, Validators.min(1), Validators.max(150)]],
      cfgScale: [7.0, [Validators.required, Validators.min(1), Validators.max(30)]],
      sampler: ['euler', Validators.required],
      scheduler: ['normal', Validators.required],
      seed: [''],
      enableUpscaling: [false],
      upscaleModel: [''],
      batchSize: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
      timeout: [60000, [Validators.required, Validators.min(5000)]],
      enableNSFWFilter: [true],
      customWorkflow: ['']
    });

    this.ollamaForm = this.fb.group({
      serverUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/)]],
      defaultModel: ['', Validators.required],
      temperature: [0.7, [Validators.required, Validators.min(0), Validators.max(2)]],
      maxTokens: [2048, [Validators.required, Validators.min(1), Validators.max(8192)]],
      topP: [0.9, [Validators.required, Validators.min(0), Validators.max(1)]],
      topK: [40, [Validators.required, Validators.min(1), Validators.max(100)]],
      repeatPenalty: [1.1, [Validators.required, Validators.min(0.1), Validators.max(2)]],
      timeout: [30000, [Validators.required, Validators.min(5000)]],
      systemPrompt: ['']
    });

    this.generalForm = this.fb.group({
      enableImageGeneration: [true],
      enableTextGeneration: [true],
      autoGenerateImages: [true],
      imageGenerationTriggers: [[]]
    });
  }

  private loadSettings(): void {
    this.settingsService.settings$
      .pipe(takeUntil(this.destroy$))
      .subscribe(settings => {
        this.updateForms(settings);
      });
  }

  private updateForms(settings: AppSettings): void {
    this.comfyUIForm.patchValue(settings.ai.comfyui);
    this.ollamaForm.patchValue(settings.ai.ollama);
    this.generalForm.patchValue({
      enableImageGeneration: settings.ai.enableImageGeneration,
      enableTextGeneration: settings.ai.enableTextGeneration,
      autoGenerateImages: settings.ai.autoGenerateImages,
      imageGenerationTriggers: settings.ai.imageGenerationTriggers
    });
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
  }

  async testComfyUIConnection(): Promise<void> {
    if (this.comfyUIForm.invalid) {
      this.notificationService.showError('Please fix form errors before testing connection');
      return;
    }

    this.testingComfyUI = true;
    this.comfyUITestResult = null;

    try {
      const settings = this.comfyUIForm.value as ComfyUISettings;
      this.comfyUITestResult = await this.settingsService.testComfyUIConnection(settings);

      if (this.comfyUITestResult.success) {
        this.notificationService.showSuccess('ComfyUI connection successful');
        await this.loadComfyUIModels();
      } else {
        this.notificationService.showError(`ComfyUI connection failed: ${this.comfyUITestResult.message}`);
      }
    } catch (error) {
      this.comfyUITestResult = {
        success: false,
        message: 'Connection test failed'
      };
      this.notificationService.showError('ComfyUI connection test failed');
    } finally {
      this.testingComfyUI = false;
    }
  }

  async testOllamaConnection(): Promise<void> {
    if (this.ollamaForm.invalid) {
      this.notificationService.showError('Please fix form errors before testing connection');
      return;
    }

    this.testingOllama = true;
    this.ollamaTestResult = null;

    try {
      const settings = this.ollamaForm.value as OllamaSettings;
      this.ollamaTestResult = await this.settingsService.testOllamaConnection(settings);

      if (this.ollamaTestResult.success) {
        this.notificationService.showSuccess('Ollama connection successful');
        await this.loadOllamaModels();
      } else {
        this.notificationService.showError(`Ollama connection failed: ${this.ollamaTestResult.message}`);
      }
    } catch (error) {
      this.ollamaTestResult = {
        success: false,
        message: 'Connection test failed'
      };
      this.notificationService.showError('Ollama connection test failed');
    } finally {
      this.testingOllama = false;
    }
  }

  async loadComfyUIModels(): Promise<void> {
    if (this.comfyUIForm.invalid) return;

    this.loadingModels = true;
    try {
      const settings = this.comfyUIForm.value as ComfyUISettings;
      this.availableComfyUIModels = await this.settingsService.getComfyUIModels(settings);
    } catch (error) {
      console.error('Error loading ComfyUI models:', error);
    } finally {
      this.loadingModels = false;
    }
  }

  async loadOllamaModels(): Promise<void> {
    if (this.ollamaForm.invalid) return;

    this.loadingModels = true;
    try {
      const settings = this.ollamaForm.value as OllamaSettings;
      this.availableOllamaModels = await this.settingsService.getOllamaModels(settings);
    } catch (error) {
      console.error('Error loading Ollama models:', error);
    } finally {
      this.loadingModels = false;
    }
  }

  async saveComfyUISettings(): Promise<void> {
    if (this.comfyUIForm.invalid) {
      this.notificationService.showError('Please fix form errors before saving');
      return;
    }

    const settings = this.comfyUIForm.value as ComfyUISettings;
    await this.settingsService.saveComfyUISettings(settings);
  }

  async saveOllamaSettings(): Promise<void> {
    if (this.ollamaForm.invalid) {
      this.notificationService.showError('Please fix form errors before saving');
      return;
    }

    const settings = this.ollamaForm.value as OllamaSettings;
    await this.settingsService.saveOllamaSettings(settings);
  }

  async saveGeneralSettings(): Promise<void> {
    if (this.generalForm.invalid) {
      this.notificationService.showError('Please fix form errors before saving');
      return;
    }

    const settings = this.generalForm.value;
    await this.settingsService.saveAIGeneralSettings(settings);
  }

  async resetToDefaults(): Promise<void> {
    if (confirm('Are you sure you want to reset all settings to defaults? This cannot be undone.')) {
      await this.settingsService.resetToDefaults();
    }
  }

  exportSettings(): void {
    const settingsJson = this.settingsService.exportSettings();
    const blob = new Blob([settingsJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-game-master-settings.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    this.notificationService.showSuccess('Settings exported successfully');
  }

  onImportSettings(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const settingsJson = e.target?.result as string;
        await this.settingsService.importSettings(settingsJson);
      } catch (error) {
        this.notificationService.showError('Failed to import settings: Invalid file format');
      }
    };
    reader.readAsText(file);
  }

  // Helper methods for form validation
  getFieldError(form: FormGroup, fieldName: string): string | null {
    const field = form.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) return `${fieldName} is required`;
      if (field.errors['pattern']) return `${fieldName} format is invalid`;
      if (field.errors['min']) return `${fieldName} is too small`;
      if (field.errors['max']) return `${fieldName} is too large`;
    }
    return null;
  }

  isFieldInvalid(form: FormGroup, fieldName: string): boolean {
    const field = form.get(fieldName);
    return !!(field?.errors && field.touched);
  }
}