# Security Implementation Guide

## Overview

This document outlines the comprehensive security measures implemented in the AI Game Master application to protect against common web vulnerabilities and ensure safe AI interactions.

## Security Services

### 1. Input Sanitization Service (`InputSanitizationService`)

**Purpose**: Sanitizes and validates all user inputs to prevent injection attacks.

**Key Features**:
- HTML tag removal and dangerous pattern detection
- AI prompt injection prevention
- Character name, email, and ID validation
- Input length limiting
- HTML entity escaping

**Usage**:
```typescript
// Sanitize user input
const cleanInput = inputSanitizationService.sanitizeUserInput(userInput);

// Sanitize AI prompts
const cleanPrompt = inputSanitizationService.sanitizeAIPrompt(prompt);

// Validate character names
const cleanName = inputSanitizationService.sanitizeCharacterName(name);
```

### 2. Rate Limiting Service (`RateLimitingService`)

**Purpose**: Prevents abuse and DoS attacks by limiting request frequency.

**Configuration**:
- AI Narrative: 10 requests per minute
- AI Image: 5 requests per minute  
- Authentication: 5 requests per 5 minutes
- Character Creation: 3 requests per minute
- Game Save: 20 requests per minute

**Usage**:
```typescript
// Check rate limit before processing
rateLimitingService.checkRateLimit('ai-narrative', userId).subscribe({
  next: () => {
    // Process request
  },
  error: (error) => {
    // Handle rate limit exceeded
  }
});
```

### 3. Content Validation Service (`ContentValidationService`)

**Purpose**: Validates AI-generated content for safety and appropriateness.

**Validation Types**:
- Narrative content validation
- Image prompt validation
- AI response structure validation
- Personal information detection
- Content safety scoring

**Usage**:
```typescript
// Validate AI narrative
const validation = contentValidationService.validateNarrative(content);
if (validation.isValid) {
  // Use sanitized content
  const safeContent = validation.sanitizedContent;
}
```

### 4. Security Headers Service (`SecurityHeadersService`)

**Purpose**: Implements security headers and CSRF protection.

**Features**:
- Content Security Policy (CSP) configuration
- CSRF token generation and validation
- Origin validation
- Redirect URL sanitization
- Security meta tag management

**Usage**:
```typescript
// Initialize security headers
securityHeadersService.initializeSecurityHeaders();

// Generate CSRF token
const token = securityHeadersService.generateCSRFToken();

// Validate origin
const isValid = securityHeadersService.validateOrigin(origin);
```

## Backend Security (Supabase Edge Functions)

### GM Proxy Security Features

1. **Authentication Verification**: All requests require valid Supabase authentication
2. **Rate Limiting**: 10 requests per minute per user
3. **Input Validation**: Comprehensive input sanitization and validation
4. **Content Filtering**: Dangerous pattern detection and prompt injection prevention
5. **Response Validation**: AI response content validation and sanitization

### Image Proxy Security Features

1. **Authentication Verification**: Valid user authentication required
2. **Rate Limiting**: 5 requests per minute per user (stricter for resource-intensive operations)
3. **Content Filtering**: Inappropriate image prompt detection
4. **URL Validation**: Generated image URL source validation
5. **Input Sanitization**: Image prompt cleaning and validation

## Security Headers

The application implements comprehensive security headers:

```
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https://api.supabase.co wss://api.supabase.co; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

## Vulnerability Protection

### Cross-Site Scripting (XSS)
- Input sanitization removes HTML tags and dangerous patterns
- Content Security Policy prevents script injection
- Output encoding for all user-generated content

### SQL Injection
- Parameterized queries through Supabase client
- Input validation and sanitization
- ID format validation (UUID pattern matching)

### Cross-Site Request Forgery (CSRF)
- CSRF token generation and validation
- Origin header validation
- Same-origin policy enforcement

### Prompt Injection
- AI prompt sanitization and validation
- Dangerous instruction pattern detection
- System prompt leakage prevention
- Response content validation

### Rate Limiting & DoS Protection
- Service-specific rate limiting
- User-based request tracking
- Automatic cleanup of old rate limit data
- Distributed rate limiting support

## Testing

### Security Test Coverage

1. **Input Sanitization Tests**: XSS prevention, HTML sanitization, dangerous pattern detection
2. **Rate Limiting Tests**: Request frequency limits, distributed limiting, cleanup
3. **Content Validation Tests**: AI response validation, inappropriate content detection
4. **Vulnerability Assessment Tests**: Comprehensive security testing including:
   - XSS attack vectors
   - SQL injection attempts
   - Prompt injection patterns
   - CSRF protection
   - Input validation bypass attempts

### Running Security Tests

```bash
# Run basic security tests
ng test --include="**/security-basic.spec.ts"

# Run comprehensive vulnerability assessment
ng test --include="**/vulnerability-assessment.spec.ts"
```

## Configuration

### Environment Variables

```typescript
// Required for backend security
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
ALLOWED_ORIGIN=https://yourdomain.com
OLLAMA_URL=http://localhost:11434
COMFYUI_URL=http://localhost:8188
```

### Rate Limit Configuration

Rate limits can be adjusted in `RateLimitingService`:

```typescript
private readonly rateLimits: Record<string, RateLimitConfig> = {
  'ai-narrative': {
    maxRequests: 10,
    windowMs: 60000, // 1 minute
    blockDurationMs: 300000 // 5 minutes
  },
  // ... other configurations
};
```

## Best Practices

### For Developers

1. **Always sanitize user inputs** before processing
2. **Validate AI responses** before displaying to users
3. **Check rate limits** before making AI service calls
4. **Use CSRF tokens** for state-changing operations
5. **Validate origins** for cross-origin requests
6. **Implement proper error handling** for security failures

### For Deployment

1. **Use HTTPS** in production
2. **Configure proper CORS** headers
3. **Set secure environment variables**
4. **Monitor rate limiting** metrics
5. **Regular security audits** and updates
6. **Implement logging** for security events

## Monitoring and Alerting

### Security Metrics to Monitor

1. **Rate limit violations** per user/service
2. **Failed authentication attempts**
3. **Blocked dangerous inputs**
4. **AI content validation failures**
5. **CSRF token validation failures**

### Recommended Alerts

- High rate limit violation frequency
- Repeated dangerous input attempts
- AI service abuse patterns
- Authentication anomalies

## Incident Response

### Security Incident Checklist

1. **Identify** the type of security incident
2. **Isolate** affected systems if necessary
3. **Assess** the scope and impact
4. **Contain** the incident to prevent further damage
5. **Investigate** root cause and attack vectors
6. **Recover** systems and data if needed
7. **Document** lessons learned and improve security

### Emergency Contacts

- Security Team: [security@yourcompany.com]
- DevOps Team: [devops@yourcompany.com]
- Management: [management@yourcompany.com]

## Compliance

This security implementation addresses requirements for:

- **OWASP Top 10** web application security risks
- **Data protection** regulations (GDPR considerations)
- **AI safety** guidelines and best practices
- **Industry standards** for web application security

## Updates and Maintenance

### Regular Security Tasks

1. **Weekly**: Review security logs and metrics
2. **Monthly**: Update dependencies and security patches
3. **Quarterly**: Security audit and penetration testing
4. **Annually**: Comprehensive security review and policy updates

### Security Dependencies

Keep these packages updated regularly:
- `isomorphic-dompurify`: HTML sanitization
- `@supabase/supabase-js`: Database security
- Angular security packages

## Support

For security-related questions or to report vulnerabilities:

- Email: security@yourcompany.com
- Security Portal: [Internal security reporting system]
- Emergency Hotline: [Emergency contact number]

---

**Last Updated**: January 3, 2025
**Version**: 1.0
**Next Review**: April 3, 2025