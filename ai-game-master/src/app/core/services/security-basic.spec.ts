import { TestBed } from '@angular/core/testing';
import { InputSanitizationService } from './input-sanitization.service';
import { RateLimitingService } from './rate-limiting.service';
import { ContentValidationService } from './content-validation.service';
import { SecurityHeadersService } from './security-headers.service';

describe('Basic Security Services Tests', () => {
  let inputSanitizationService: InputSanitizationService;
  let rateLimitingService: RateLimitingService;
  let contentValidationService: ContentValidationService;
  let securityHeadersService: SecurityHeadersService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        InputSanitizationService,
        RateLimitingService,
        ContentValidationService,
        SecurityHeadersService
      ]
    });

    inputSanitizationService = TestBed.inject(InputSanitizationService);
    rateLimitingService = TestBed.inject(RateLimitingService);
    contentValidationService = TestBed.inject(ContentValidationService);
    securityHeadersService = TestBed.inject(SecurityHeadersService);
  });

  describe('InputSanitizationService', () => {
    it('should be created', () => {
      expect(inputSanitizationService).toBeTruthy();
    });

    it('should sanitize basic user input', () => {
      const input = '  Hello World!  ';
      const result = inputSanitizationService.sanitizeUserInput(input);
      expect(result).toBe('Hello World!');
    });

    it('should remove HTML tags from user input', () => {
      const input = '<script>alert("xss")</script>Hello';
      const result = inputSanitizationService.sanitizeUserInput(input);
      expect(result).toBe('Hello');
    });

    it('should throw error for dangerous patterns', () => {
      const input = 'javascript:alert("xss")';
      expect(() => inputSanitizationService.sanitizeUserInput(input))
        .toThrow();
    });

    it('should sanitize character names', () => {
      const name = '  John@Doe123  ';
      const result = inputSanitizationService.sanitizeCharacterName(name);
      expect(result).toBe('JohnDoe123');
    });

    it('should sanitize email addresses', () => {
      const email = '  TEST@EXAMPLE.COM  ';
      const result = inputSanitizationService.sanitizeEmail(email);
      expect(result).toBe('test@example.com');
    });
  });

  describe('RateLimitingService', () => {
    it('should be created', () => {
      expect(rateLimitingService).toBeTruthy();
    });

    it('should allow requests within rate limit', (done) => {
      rateLimitingService.checkRateLimit('test-service', 'user1').subscribe({
        next: (allowed) => {
          expect(allowed).toBe(true);
          done();
        },
        error: done.fail
      });
    });

    it('should track remaining requests', () => {
      const remaining = rateLimitingService.getRemainingRequests('test-service', 'user3');
      expect(remaining).toBeGreaterThan(0);
    });
  });

  describe('ContentValidationService', () => {
    it('should be created', () => {
      expect(contentValidationService).toBeTruthy();
    });

    it('should validate safe narrative content', () => {
      const content = 'You enter a mysterious forest filled with ancient trees.';
      const result = contentValidationService.validateNarrative(content);
      expect(result.isValid).toBe(true);
      expect(result.sanitizedContent).toBeDefined();
    });

    it('should validate safe image prompts', () => {
      const prompt = 'A beautiful landscape with mountains and rivers';
      const result = contentValidationService.validateImagePrompt(prompt);
      expect(result.isValid).toBe(true);
      expect(result.sanitizedContent).toBeDefined();
    });

    it('should validate AI response structure', () => {
      const response = {
        narrative: 'A valid narrative response',
        imagePrompt: 'A valid image prompt'
      };
      const result = contentValidationService.validateAIResponseStructure(response);
      expect(result.isValid).toBe(true);
    });
  });

  describe('SecurityHeadersService', () => {
    it('should be created', () => {
      expect(securityHeadersService).toBeTruthy();
    });

    it('should generate CSRF tokens', () => {
      const token1 = securityHeadersService.generateCSRFToken();
      const token2 = securityHeadersService.generateCSRFToken();
      expect(token1).toBeDefined();
      expect(token2).toBeDefined();
      expect(token1).not.toBe(token2);
      expect(token1.length).toBeGreaterThan(0);
    });

    it('should validate origins', () => {
      const validOrigin = window.location.origin;
      const isValid = securityHeadersService.validateOrigin(validOrigin);
      expect(isValid).toBe(true);
    });

    it('should sanitize redirect URLs', () => {
      const maliciousUrl = 'https://malicious-site.com/steal-data';
      const sanitized = securityHeadersService.sanitizeRedirectURL(maliciousUrl);
      expect(sanitized).toBe('/');
    });
  });
});