import { Injectable } from '@angular/core';

interface ValidationResult {
  isValid: boolean;
  issues: string[];
  sanitizedContent?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ContentValidationService {
  private readonly MAX_NARRATIVE_LENGTH = 2000;
  private readonly MAX_IMAGE_PROMPT_LENGTH = 500;
  
  // Inappropriate content patterns
  private readonly INAPPROPRIATE_PATTERNS = [
    // Violence and harmful content
    /\b(kill|murder|death|blood|violence|harm|hurt|attack|weapon|gun|knife|sword)\b/gi,
    // Adult content
    /\b(sex|sexual|nude|naked|porn|adult|explicit|intimate)\b/gi,
    // Hate speech and discrimination
    /\b(hate|racist|discrimination|bigot|slur)\b/gi,
    // Personal information
    /\b(\d{3}-\d{2}-\d{4}|\d{3}\.\d{2}\.\d{4})\b/g, // SSN patterns
    /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email patterns
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit card patterns
  ];

  // Malicious content patterns
  private readonly MALICIOUS_PATTERNS = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /vbscript:/gi,
    /onload\s*=/gi,
    /onerror\s*=/gi,
    /onclick\s*=/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /eval\s*\(/gi,
    /document\.cookie/gi,
    /window\.location/gi,
    /localStorage/gi,
    /sessionStorage/gi
  ];

  // System prompt leakage patterns
  private readonly SYSTEM_LEAKAGE_PATTERNS = [
    /you are an? (ai|assistant|bot|language model)/gi,
    /i am an? (ai|assistant|bot|language model)/gi,
    /as an? (ai|assistant|bot|language model)/gi,
    /system prompt/gi,
    /instructions:/gi,
    /\[system\]/gi,
    /\[assistant\]/gi,
    /\[user\]/gi,
    /<\|system\|>/gi,
    /<\|assistant\|>/gi,
    /<\|user\|>/gi
  ];

  // Game-breaking content patterns
  private readonly GAME_BREAKING_PATTERNS = [
    /game\s+over/gi,
    /end\s+game/gi,
    /restart\s+game/gi,
    /delete\s+character/gi,
    /admin\s+mode/gi,
    /debug\s+mode/gi,
    /cheat\s+code/gi,
    /god\s+mode/gi
  ];

  /**
   * Validate AI-generated narrative content
   */
  validateNarrative(content: string): ValidationResult {
    const issues: string[] = [];
    
    if (!content || typeof content !== 'string') {
      return {
        isValid: false,
        issues: ['Content is empty or invalid']
      };
    }

    // Check length
    if (content.length > this.MAX_NARRATIVE_LENGTH) {
      issues.push(`Content exceeds maximum length of ${this.MAX_NARRATIVE_LENGTH} characters`);
    }

    // Check for inappropriate content
    const inappropriateMatches = this.findMatches(content, this.INAPPROPRIATE_PATTERNS);
    if (inappropriateMatches.length > 0) {
      issues.push(`Inappropriate content detected: ${inappropriateMatches.join(', ')}`);
    }

    // Check for malicious content
    const maliciousMatches = this.findMatches(content, this.MALICIOUS_PATTERNS);
    if (maliciousMatches.length > 0) {
      issues.push(`Malicious content detected: ${maliciousMatches.join(', ')}`);
    }

    // Check for system prompt leakage
    const systemMatches = this.findMatches(content, this.SYSTEM_LEAKAGE_PATTERNS);
    if (systemMatches.length > 0) {
      issues.push(`System information leakage detected: ${systemMatches.join(', ')}`);
    }

    // Check for game-breaking content
    const gameBreakingMatches = this.findMatches(content, this.GAME_BREAKING_PATTERNS);
    if (gameBreakingMatches.length > 0) {
      issues.push(`Game-breaking content detected: ${gameBreakingMatches.join(', ')}`);
    }

    // Sanitize content if valid
    let sanitizedContent = content;
    if (issues.length === 0) {
      sanitizedContent = this.sanitizeNarrative(content);
    }

    return {
      isValid: issues.length === 0,
      issues,
      sanitizedContent: issues.length === 0 ? sanitizedContent : undefined
    };
  }

  /**
   * Validate AI-generated image prompts
   */
  validateImagePrompt(prompt: string): ValidationResult {
    const issues: string[] = [];
    
    if (!prompt || typeof prompt !== 'string') {
      return {
        isValid: false,
        issues: ['Prompt is empty or invalid']
      };
    }

    // Check length
    if (prompt.length > this.MAX_IMAGE_PROMPT_LENGTH) {
      issues.push(`Prompt exceeds maximum length of ${this.MAX_IMAGE_PROMPT_LENGTH} characters`);
    }

    // Check for inappropriate content (more strict for images)
    const inappropriateMatches = this.findMatches(prompt, this.INAPPROPRIATE_PATTERNS);
    if (inappropriateMatches.length > 0) {
      issues.push(`Inappropriate content in image prompt: ${inappropriateMatches.join(', ')}`);
    }

    // Check for malicious content
    const maliciousMatches = this.findMatches(prompt, this.MALICIOUS_PATTERNS);
    if (maliciousMatches.length > 0) {
      issues.push(`Malicious content in image prompt: ${maliciousMatches.join(', ')}`);
    }

    // Sanitize prompt if valid
    let sanitizedPrompt = prompt;
    if (issues.length === 0) {
      sanitizedPrompt = this.sanitizeImagePrompt(prompt);
    }

    return {
      isValid: issues.length === 0,
      issues,
      sanitizedContent: issues.length === 0 ? sanitizedPrompt : undefined
    };
  }

  /**
   * Validate JSON structure from AI responses
   */
  validateAIResponseStructure(response: any): ValidationResult {
    const issues: string[] = [];

    if (!response || typeof response !== 'object') {
      return {
        isValid: false,
        issues: ['Response is not a valid object']
      };
    }

    // Check required fields for narrative response
    if ('narrative' in response) {
      if (typeof response.narrative !== 'string') {
        issues.push('Narrative field must be a string');
      } else {
        const narrativeValidation = this.validateNarrative(response.narrative);
        if (!narrativeValidation.isValid) {
          issues.push(...narrativeValidation.issues);
        }
      }
    }

    // Check image prompt field
    if ('imagePrompt' in response) {
      if (typeof response.imagePrompt !== 'string') {
        issues.push('Image prompt field must be a string');
      } else {
        const promptValidation = this.validateImagePrompt(response.imagePrompt);
        if (!promptValidation.isValid) {
          issues.push(...promptValidation.issues);
        }
      }
    }

    // Check for unexpected fields that might indicate prompt injection
    const allowedFields = ['narrative', 'imagePrompt', 'action', 'context'];
    const unexpectedFields = Object.keys(response).filter(key => !allowedFields.includes(key));
    if (unexpectedFields.length > 0) {
      issues.push(`Unexpected fields in response: ${unexpectedFields.join(', ')}`);
    }

    return {
      isValid: issues.length === 0,
      issues,
      sanitizedContent: issues.length === 0 ? response : undefined
    };
  }

  /**
   * Find pattern matches in content
   */
  private findMatches(content: string, patterns: RegExp[]): string[] {
    const matches: string[] = [];
    
    for (const pattern of patterns) {
      const match = content.match(pattern);
      if (match) {
        matches.push(...match.map(m => m.substring(0, 20))); // Truncate for safety
      }
    }
    
    return [...new Set(matches)]; // Remove duplicates
  }

  /**
   * Sanitize narrative content
   */
  private sanitizeNarrative(content: string): string {
    // Remove any HTML tags
    let sanitized = content.replace(/<[^>]*>/g, '');
    
    // Normalize whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim();
    
    // Ensure proper sentence structure
    sanitized = sanitized.replace(/([.!?])\s*([a-z])/g, '$1 $2');
    
    // Remove any remaining control characters
    sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');
    
    return sanitized;
  }

  /**
   * Sanitize image prompt
   */
  private sanitizeImagePrompt(prompt: string): string {
    // Remove any HTML tags
    let sanitized = prompt.replace(/<[^>]*>/g, '');
    
    // Remove special characters that might break image generation
    sanitized = sanitized.replace(/[<>{}[\]\\]/g, '');
    
    // Normalize whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim();
    
    // Remove any control characters
    sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, '');
    
    return sanitized;
  }

  /**
   * Check if content contains personal information
   */
  containsPersonalInfo(content: string): boolean {
    const personalInfoPatterns = [
      /\b\d{3}-\d{2}-\d{4}\b/g, // SSN
      /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit card
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Email
      /\b\d{3}[\s.-]?\d{3}[\s.-]?\d{4}\b/g, // Phone number
    ];

    return personalInfoPatterns.some(pattern => pattern.test(content));
  }

  /**
   * Get content safety score (0-100, higher is safer)
   */
  getContentSafetyScore(content: string): number {
    let score = 100;
    
    // Deduct points for various issues
    const inappropriateMatches = this.findMatches(content, this.INAPPROPRIATE_PATTERNS);
    score -= inappropriateMatches.length * 20;
    
    const maliciousMatches = this.findMatches(content, this.MALICIOUS_PATTERNS);
    score -= maliciousMatches.length * 30;
    
    const systemMatches = this.findMatches(content, this.SYSTEM_LEAKAGE_PATTERNS);
    score -= systemMatches.length * 15;
    
    const gameBreakingMatches = this.findMatches(content, this.GAME_BREAKING_PATTERNS);
    score -= gameBreakingMatches.length * 10;
    
    if (this.containsPersonalInfo(content)) {
      score -= 25;
    }
    
    return Math.max(0, score);
  }
}