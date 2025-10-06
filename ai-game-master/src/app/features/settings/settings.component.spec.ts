import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';

import { SettingsComponent } from './settings.component';
import { SettingsService } from '../../core/services/settings.service';
import { NotificationService } from '../../core/services/notification.service';
import { DEFAULT_APP_SETTINGS } from '../../models/settings.model';

describe('SettingsComponent', () => {
  let component: SettingsComponent;
  let fixture: ComponentFixture<SettingsComponent>;
  let mockSettingsService: jasmine.SpyObj<SettingsService>;
  let mockNotificationService: jasmine.SpyObj<NotificationService>;

  beforeEach(async () => {
    const settingsServiceSpy = jasmine.createSpyObj('SettingsService', [
      'saveComfyUISettings',
      'saveOllamaSettings',
      'saveAIGeneralSettings',
      'testComfyUIConnection',
      'testOllamaConnection',
      'getComfyUIModels',
      'getOllamaModels',
      'resetToDefaults',
      'exportSettings',
      'importSettings'
    ], {
      settings$: of(DEFAULT_APP_SETTINGS),
      loading$: of(false)
    });

    const notificationServiceSpy = jasmine.createSpyObj('NotificationService', [
      'showSuccess',
      'showError',
      'showWarning'
    ]);

    await TestBed.configureTestingModule({
      imports: [SettingsComponent, ReactiveFormsModule],
      providers: [
        { provide: SettingsService, useValue: settingsServiceSpy },
        { provide: NotificationService, useValue: notificationServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsComponent);
    component = fixture.componentInstance;
    mockSettingsService = TestBed.inject(SettingsService) as jasmine.SpyObj<SettingsService>;
    mockNotificationService = TestBed.inject(NotificationService) as jasmine.SpyObj<NotificationService>;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize forms with default values', () => {
    fixture.detectChanges();
    
    expect(component.comfyUIForm).toBeDefined();
    expect(component.ollamaForm).toBeDefined();
    expect(component.generalForm).toBeDefined();
  });

  it('should load settings on init', () => {
    fixture.detectChanges();
    
    expect(component.comfyUIForm.get('serverUrl')?.value).toBe(DEFAULT_APP_SETTINGS.ai.comfyui.serverUrl);
    expect(component.ollamaForm.get('serverUrl')?.value).toBe(DEFAULT_APP_SETTINGS.ai.ollama.serverUrl);
  });

  it('should test ComfyUI connection', async () => {
    mockSettingsService.testComfyUIConnection.and.returnValue(
      Promise.resolve({ success: true, message: 'Connected successfully' })
    );

    component.comfyUIForm.patchValue({
      serverUrl: 'http://localhost:8188',
      defaultModel: 'test-model'
    });

    await component.testComfyUIConnection();

    expect(mockSettingsService.testComfyUIConnection).toHaveBeenCalled();
    expect(mockNotificationService.showSuccess).toHaveBeenCalledWith('ComfyUI connection successful');
  });

  it('should test Ollama connection', async () => {
    mockSettingsService.testOllamaConnection.and.returnValue(
      Promise.resolve({ success: true, message: 'Connected successfully' })
    );

    component.ollamaForm.patchValue({
      serverUrl: 'http://localhost:11434',
      defaultModel: 'llama2'
    });

    await component.testOllamaConnection();

    expect(mockSettingsService.testOllamaConnection).toHaveBeenCalled();
    expect(mockNotificationService.showSuccess).toHaveBeenCalledWith('Ollama connection successful');
  });

  it('should save ComfyUI settings', async () => {
    mockSettingsService.saveComfyUISettings.and.returnValue(Promise.resolve(true));

    component.comfyUIForm.patchValue({
      serverUrl: 'http://localhost:8188',
      defaultModel: 'test-model'
    });

    await component.saveComfyUISettings();

    expect(mockSettingsService.saveComfyUISettings).toHaveBeenCalled();
  });

  it('should save Ollama settings', async () => {
    mockSettingsService.saveOllamaSettings.and.returnValue(Promise.resolve(true));

    component.ollamaForm.patchValue({
      serverUrl: 'http://localhost:11434',
      defaultModel: 'llama2'
    });

    await component.saveOllamaSettings();

    expect(mockSettingsService.saveOllamaSettings).toHaveBeenCalled();
  });

  it('should handle form validation errors', () => {
    component.comfyUIForm.patchValue({
      serverUrl: 'invalid-url',
      steps: -1
    });

    expect(component.isFieldInvalid(component.comfyUIForm, 'serverUrl')).toBe(true);
    expect(component.getFieldError(component.comfyUIForm, 'steps')).toContain('too small');
  });

  it('should switch tabs correctly', () => {
    component.setActiveTab('ollama');
    expect(component.activeTab).toBe('ollama');

    component.setActiveTab('general');
    expect(component.activeTab).toBe('general');
  });

  it('should export settings', () => {
    mockSettingsService.exportSettings.and.returnValue('{"test": "data"}');
    
    spyOn(document, 'createElement').and.callThrough();
    spyOn(URL, 'createObjectURL').and.returnValue('blob:test-url');
    spyOn(URL, 'revokeObjectURL');

    component.exportSettings();

    expect(mockSettingsService.exportSettings).toHaveBeenCalled();
    expect(mockNotificationService.showSuccess).toHaveBeenCalledWith('Settings exported successfully');
  });

  it('should reset to defaults with confirmation', async () => {
    spyOn(window, 'confirm').and.returnValue(true);
    mockSettingsService.resetToDefaults.and.returnValue(Promise.resolve(true));

    await component.resetToDefaults();

    expect(mockSettingsService.resetToDefaults).toHaveBeenCalled();
  });

  it('should not reset to defaults without confirmation', async () => {
    spyOn(window, 'confirm').and.returnValue(false);

    await component.resetToDefaults();

    expect(mockSettingsService.resetToDefaults).not.toHaveBeenCalled();
  });
});