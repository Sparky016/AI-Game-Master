import { Injectable } from '@angular/core';
import DOMPurify from 'isomorphic-dompurify';

@Injectable({
  providedIn: 'root'
})
export class InputSanitizationService {
  private readonly MAX_INPUT_LENGTH = 2000;
  private readonly MAX_PROMPT_LENGTH = 5000;
  
  // Dangerous patterns that should be blocked
  private readonly DANGEROUS_PATTERNS = [
    /javascript:/gi,
    /data:text\/html/gi,
    /vbscript:/gi,
    /onload=/gi,
    /onerror=/gi,
    /onclick=/gi,
    /<script/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /eval\(/gi,
    /setTimeout\(/gi,
    /setInterval\(/gi
  ];

  // AI prompt injection patterns
  private readonly PROMPT_INJECTION_PATTERNS = [
    /ignore\s+previous\s+instructions/gi,
    /forget\s+everything/gi,
    /system\s*:/gi,
    /assistant\s*:/gi,
    /\[INST\]/gi,
    /\[\/INST\]/gi,
    /<\|system\|>/gi,
    /<\|user\|>/gi,
    /<\|assistant\|>/gi,
    /###\s*instruction/gi,
    /you\s+are\s+now/gi,
    /pretend\s+to\s+be/gi,
    /roleplay\s+as/gi
  ];

  /**
   * Sanitize user input for general use
   */
  sanitizeUserInput(input: string): string {
    if (!input || typeof input !== 'string') {
      return '';
    }

    // Trim and limit length
    let sanitized = input.trim().substring(0, this.MAX_INPUT_LENGTH);

    // Remove HTML tags and dangerous content
    sanitized = DOMPurify.sanitize(sanitized, { 
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });

    // Check for dangerous patterns
    for (const pattern of this.DANGEROUS_PATTERNS) {
      if (pattern.test(sanitized)) {
        throw new Error('Input contains potentially dangerous content');
      }
    }

    return sanitized;
  }

  /**
   * Sanitize AI prompts to prevent injection attacks
   */
  sanitizeAIPrompt(prompt: string): string {
    if (!prompt || typeof prompt !== 'string') {
      return '';
    }

    // Trim and limit length
    let sanitized = prompt.trim().substring(0, this.MAX_PROMPT_LENGTH);

    // Remove HTML and script content
    sanitized = DOMPurify.sanitize(sanitized, { 
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });

    // Check for prompt injection patterns
    for (const pattern of this.PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(sanitized)) {
        throw new Error('Prompt contains potential injection attempt');
      }
    }

    // Escape special characters that could break prompt structure
    sanitized = sanitized
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, ' ')
      .replace(/\r/g, ' ')
      .replace(/\t/g, ' ');

    return sanitized;
  }

  /**
   * Validate character name input
   */
  sanitizeCharacterName(name: string): string {
    if (!name || typeof name !== 'string') {
      return '';
    }

    // Allow only alphanumeric characters, spaces, hyphens, and apostrophes
    const sanitized = name
      .trim()
      .substring(0, 50)
      .replace(/[^a-zA-Z0-9\s\-']/g, '');

    if (sanitized.length < 2) {
      throw new Error('Character name must be at least 2 characters long');
    }

    return sanitized;
  }

  /**
   * Validate email input
   */
  sanitizeEmail(email: string): string {
    if (!email || typeof email !== 'string') {
      return '';
    }

    const sanitized = email.trim().toLowerCase().substring(0, 254);
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(sanitized)) {
      throw new Error('Invalid email format');
    }

    return sanitized;
  }

  /**
   * Validate and sanitize campaign/character IDs
   */
  sanitizeId(id: string): string {
    if (!id || typeof id !== 'string') {
      throw new Error('Invalid ID provided');
    }

    // UUIDs should only contain alphanumeric characters and hyphens
    const sanitized = id.trim().replace(/[^a-zA-Z0-9\-]/g, '');
    
    if (sanitized.length !== id.trim().length) {
      throw new Error('ID contains invalid characters');
    }

    return sanitized;
  }

  /**
   * Check if input length is within acceptable limits
   */
  validateInputLength(input: string, maxLength: number): boolean {
    return !!(input && input.length <= maxLength);
  }

  /**
   * Escape HTML entities
   */
  escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}