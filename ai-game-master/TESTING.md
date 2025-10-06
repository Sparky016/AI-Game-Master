# Testing Guide

This document provides comprehensive information about the testing strategy and implementation for the AI Game Master application.

## Test Structure

### Test Types

1. **Unit Tests** - Test individual components, services, and functions in isolation
2. **Integration Tests** - Test interactions between multiple components/services
3. **End-to-End Tests** - Test complete user workflows from UI to backend
4. **Performance Tests** - Test application performance and resource usage
5. **Cross-Browser Tests** - Ensure compatibility across different browsers and devices

### Test Organization

```
ai-game-master/
├── src/
│   ├── app/
│   │   ├── **/*.spec.ts              # Unit tests
│   │   ├── **/*.integration.spec.ts  # Integration tests
│   │   └── testing/                  # Test utilities and mocks
│   ├── integration/                  # Cross-service integration tests
│   └── test-setup.ts                # Global test configuration
├── e2e/
│   ├── tests/
│   │   ├── user-workflows.spec.ts    # End-to-end user journey tests
│   │   ├── cross-browser.spec.ts     # Cross-browser compatibility tests
│   │   └── performance.spec.ts       # Performance benchmarking tests
│   └── playwright.config.ts          # E2E test configuration
└── karma.conf.js                     # Unit test configuration
```

## Running Tests

### Unit Tests

```bash
# Run all unit tests once
npm run test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

### Integration Tests

```bash
# Run integration tests only
npm run test:integration
```

### End-to-End Tests

```bash
# Run all E2E tests
npm run test:e2e

# Run E2E tests with UI
npm run test:e2e:ui

# Run specific test suites
npm run test:performance
npm run test:cross-browser
```

### All Tests

```bash
# Run complete test suite
npm run test:all
```

## Test Utilities

### TestUtilities Class

Located in `src/app/testing/test-utilities.ts`, provides helper methods for:

- Finding elements by test ID
- Simulating user interactions
- Creating mock data
- Waiting for async operations

Example usage:
```typescript
import { TestUtilities } from '../testing/test-utilities';

// Find element by test ID
const element = TestUtilities.findByTestId(fixture, 'submit-button');

// Create mock user
const mockUser = TestUtilities.createMockUser({ email: 'test@example.com' });

// Simulate click
TestUtilities.clickByTestId(fixture, 'login-button');
```

### Mock AI Service

Located in `src/app/testing/mock-ai.service.ts`, provides:

- Consistent AI responses for testing
- Error simulation capabilities
- Performance testing utilities
- Configurable response delays

Example usage:
```typescript
import { MockAiService } from '../testing/mock-ai.service';

// Configure mock service
mockAiService.setResponseDelay(1000);
mockAiService.setErrorRate(0.1); // 10% error rate

// Generate mock response
const response = await mockAiService.generateGameMasterResponse('test action', gameState);
```

### Mock AI Responses

Located in `src/app/testing/mock-ai-responses.ts`, provides:

- Predefined responses for common actions
- Consistent test data
- Custom response management

## Test Data Management

### Test IDs

All interactive elements should have `data-testid` attributes:

```html
<button data-testid="submit-action-button" (click)="submitAction()">
  Submit Action
</button>

<input data-testid="action-input" [(ngModel)]="actionText">

<div data-testid="game-narrative">{{ narrative }}</div>
```

### Mock Data

Use the provided utilities to create consistent mock data:

```typescript
// Create mock objects
const mockUser = TestUtilities.createMockUser();
const mockCharacter = TestUtilities.createMockCharacter();
const mockCampaign = TestUtilities.createMockCampaign();
const mockGameState = TestUtilities.createMockGameState();
```

## Testing Patterns

### Component Testing

```typescript
describe('GameComponent', () => {
  let component: GameComponent;
  let fixture: ComponentFixture<GameComponent>;
  let mockGameService: jasmine.SpyObj<GameService>;

  beforeEach(() => {
    const spy = TestUtilities.createSpyObj('GameService', ['processPlayerAction']);
    
    TestBed.configureTestingModule({
      declarations: [GameComponent],
      providers: [{ provide: GameService, useValue: spy }]
    });

    fixture = TestBed.createComponent(GameComponent);
    component = fixture.componentInstance;
    mockGameService = TestBed.inject(GameService) as jasmine.SpyObj<GameService>;
  });

  it('should submit action when button clicked', () => {
    TestUtilities.setInputValue(fixture, 'action-input', 'test action');
    TestUtilities.clickByTestId(fixture, 'submit-button');
    
    expect(mockGameService.processPlayerAction).toHaveBeenCalledWith('test action');
  });
});
```

### Service Testing

```typescript
describe('GameService', () => {
  let service: GameService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [GameService]
    });

    service = TestBed.inject(GameService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  it('should process player action', async () => {
    const mockResponse = TestUtilities.createMockAIResponse();
    
    const promise = service.processPlayerAction('test action');
    
    const req = httpMock.expectOne('/api/gm-proxy');
    req.flush(mockResponse);
    
    const result = await promise;
    expect(result).toEqual(mockResponse);
  });
});
```

### Integration Testing

```typescript
describe('Complete Workflow Integration', () => {
  it('should complete user registration to gameplay', async () => {
    // Test complete user journey
    // 1. Registration
    // 2. Character creation
    // 3. Campaign selection
    // 4. Game start
    // 5. First action
  });
});
```

## Performance Testing

### Metrics Tracked

- Page load times
- AI response times
- Memory usage
- Network performance
- Rendering performance

### Performance Thresholds

- Home page load: < 3 seconds
- Game page load: < 5 seconds
- GM response: < 10 seconds
- Image generation: < 30 seconds
- Memory increase per action: < 50MB

### Running Performance Tests

```bash
# Run performance benchmarks
npm run test:performance

# Run with specific browser
npx playwright test e2e/tests/performance.spec.ts --project=chromium
```

## Cross-Browser Testing

### Supported Browsers

- Chrome (Desktop & Mobile)
- Firefox (Desktop)
- Safari (Desktop & Mobile)
- Edge (Desktop)

### Mobile Devices

- iPhone 12
- Pixel 5
- iPad Pro

### Running Cross-Browser Tests

```bash
# Run on all browsers
npm run test:cross-browser

# Run on specific browser
npx playwright test e2e/tests/cross-browser.spec.ts --project=firefox
```

## Continuous Integration

### Test Pipeline

1. **Lint Check** - Code quality and style
2. **Unit Tests** - Component and service tests
3. **Integration Tests** - Cross-service functionality
4. **Build Test** - Ensure application builds successfully
5. **E2E Tests** - Critical user workflows
6. **Performance Tests** - Performance regression detection

### Coverage Requirements

- Statements: 80%
- Branches: 75%
- Functions: 80%
- Lines: 80%

### CI Configuration

Tests run automatically on:
- Pull requests
- Commits to main branch
- Scheduled nightly runs

## Debugging Tests

### Common Issues

1. **Timing Issues**
   - Use `waitForAsync()` for async operations
   - Use `fixture.detectChanges()` after DOM changes
   - Use `waitForElement()` for dynamic content

2. **Mock Service Issues**
   - Reset mock services in `afterEach()`
   - Verify mock expectations with `httpMock.verify()`
   - Use consistent mock data

3. **Browser Issues**
   - Check browser console for errors
   - Verify test IDs are present
   - Use browser developer tools

### Debug Commands

```bash
# Run tests with browser open
npm run test:e2e:ui

# Run specific test file
npx playwright test e2e/tests/user-workflows.spec.ts --debug

# Run with verbose output
npm run test -- --verbose
```

## Best Practices

### Writing Tests

1. **Use descriptive test names** that explain what is being tested
2. **Follow AAA pattern** - Arrange, Act, Assert
3. **Test one thing at a time** - Keep tests focused
4. **Use test IDs** instead of CSS selectors
5. **Mock external dependencies** for unit tests
6. **Clean up after tests** - Reset state in `afterEach()`

### Test Data

1. **Use factory functions** for creating test data
2. **Make tests independent** - Don't rely on test order
3. **Use realistic data** that matches production scenarios
4. **Avoid hardcoded values** - Use constants or generators

### Performance

1. **Keep tests fast** - Aim for < 1 second per unit test
2. **Use mocks appropriately** - Don't test external services
3. **Parallel execution** - Run tests concurrently when possible
4. **Selective testing** - Run only affected tests during development

## Comprehensive Test Suite

### Test Coverage Overview

The comprehensive test suite includes:

1. **Unit Tests** - Individual component and service testing
2. **Integration Tests** - Cross-service communication testing
3. **End-to-End Tests** - Complete user workflow testing
4. **Performance Tests** - Response time and resource usage testing
5. **Cross-Browser Tests** - Compatibility across different browsers and devices
6. **AI Service Integration Tests** - Mock AI service communication testing
7. **Complete Workflow Integration Tests** - Full user journey testing

### Running the Comprehensive Test Suite

```bash
# Run all tests with comprehensive reporting
npm run test:comprehensive

# Run specific test categories
npm run test:ai-integration
npm run test:workflow-integration
npm run test:user-workflows

# Run tests with specific options
node scripts/run-comprehensive-tests.js --unit --integration
node scripts/run-comprehensive-tests.js --performance --cross-browser
```

### Test Configuration

Test configuration is managed through `test.config.json`:

- **Environment-specific settings** for development, CI, and production
- **Performance thresholds** for response times and memory usage
- **Mock data configuration** for consistent testing
- **AI service mocking** with configurable delays and error rates
- **Accessibility and security testing** configuration

### AI Service Testing

The test suite includes comprehensive AI service testing:

#### Mock AI Service Features
- Configurable response delays
- Error rate simulation
- Timeout simulation
- Consistent mock responses
- Batch response testing

#### AI Integration Tests
- Game Master workflow testing
- Image generation testing
- Error handling and recovery
- Performance benchmarking
- Concurrent request handling

### Performance Testing

Performance tests cover:

#### Response Time Testing
- Page load performance (< 5 seconds)
- AI response times (< 10 seconds for GM, < 30 seconds for images)
- Memory usage monitoring
- Network performance analysis

#### Stress Testing
- Rapid user actions (20 actions in < 10 seconds)
- Long gaming sessions (50+ actions)
- Concurrent user simulation
- Memory leak detection
- Network instability handling

#### Real-world Scenarios
- Peak usage simulation
- Network instability testing
- Mobile device performance
- Offline capability testing

### Cross-Browser Testing

Comprehensive browser and device coverage:

#### Desktop Browsers
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

#### Mobile Devices
- iPhone 12 (Safari)
- Pixel 5 (Chrome)
- iPad Pro (Safari)

#### Feature Detection
- Local Storage support
- WebGL capability
- Service Worker support
- Fetch API availability

### Test Reporting

The test suite generates comprehensive reports:

#### Report Formats
- HTML reports with screenshots
- JSON reports for CI integration
- JUnit XML for build systems
- Coverage reports with thresholds

#### Report Contents
- Test execution summary
- Performance metrics
- Error details and stack traces
- Screenshots and videos for failures
- Coverage analysis

### Continuous Integration

The test suite is designed for CI/CD integration:

#### CI Configuration
- Headless browser execution
- Parallel test execution
- Retry logic for flaky tests
- Artifact collection
- Performance regression detection

#### Quality Gates
- Minimum 80% code coverage
- All critical user workflows must pass
- Performance thresholds must be met
- Cross-browser compatibility required
- Accessibility standards compliance

### Test Data Management

#### Mock Data Strategy
- Consistent test data across all test types
- Realistic data that matches production scenarios
- Configurable data for different test scenarios
- Automatic cleanup between tests

#### AI Response Mocking
- Predefined responses for common actions
- Configurable delays and error rates
- Consistent image generation mocking
- Conversation history simulation

### Accessibility Testing

Automated accessibility testing includes:

#### Standards Compliance
- WCAG 2.1 AA compliance
- Keyboard navigation testing
- Screen reader compatibility
- Color contrast validation
- Focus management testing

#### Test Coverage
- Form accessibility
- Navigation accessibility
- Game interface accessibility
- Error message accessibility
- Loading state accessibility

### Security Testing

Automated security testing covers:

#### Vulnerability Detection
- XSS prevention testing
- CSRF protection validation
- Input sanitization testing
- Authentication security
- Data encryption verification

### Troubleshooting

### Common Error Messages

- **"Element not found"** - Check test ID spelling and timing
- **"HTTP request not expected"** - Verify mock setup and expectations
- **"Timeout waiting for element"** - Increase timeout or check element visibility
- **"Memory leak detected"** - Check for proper cleanup in tests
- **"AI service timeout"** - Check mock service configuration
- **"Performance threshold exceeded"** - Review performance optimizations

### Debug Commands

```bash
# Run tests with debug output
npm run test:e2e:debug

# Run specific test with verbose logging
npx playwright test e2e/tests/user-workflows.spec.ts --debug

# Run performance tests with detailed metrics
npm run test:performance -- --reporter=json

# Generate coverage report only
node scripts/run-comprehensive-tests.js --coverage
```

### Getting Help

1. Check the test output for specific error messages
2. Review the test utilities documentation
3. Look at existing test examples
4. Check browser developer tools for runtime errors
5. Consult the Angular testing guide for framework-specific issues
6. Review the comprehensive test configuration in `test.config.json`
7. Check the AI mock service configuration for service-related issues