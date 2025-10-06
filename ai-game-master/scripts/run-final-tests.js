#!/usr/bin/env node

/**
 * Final Integration Test Runner
 * Runs comprehensive tests before deployment
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class FinalTestRunner {
  constructor() {
    this.testResults = {
      unit: false,
      integration: false,
      e2e: false,
      final: false,
      security: false,
      performance: false
    };
  }

  /**
   * Run all final tests
   */
  async runAllTests() {
    console.log('🚀 Starting final integration tests...\n');

    try {
      // Run unit tests
      await this.runUnitTests();
      
      // Run integration tests
      await this.runIntegrationTests();
      
      // Run final integration test
      await this.runFinalIntegrationTest();
      
      // Run security tests
      await this.runSecurityTests();
      
      // Run performance tests
      await this.runPerformanceTests();
      
      // Run E2E tests
      await this.runE2ETests();

      this.printSummary();
      return this.allTestsPassed();
    } catch (error) {
      console.error('❌ Test execution failed:', error.message);
      return false;
    }
  }

  /**
   * Run unit tests
   */
  async runUnitTests() {
    console.log('🧪 Running unit tests...');
    try {
      execSync('npm run test', { stdio: 'inherit' });
      this.testResults.unit = true;
      console.log('✅ Unit tests passed\n');
    } catch (error) {
      console.log('❌ Unit tests failed\n');
      this.testResults.unit = false;
    }
  }

  /**
   * Run integration tests
   */
  async runIntegrationTests() {
    console.log('🔗 Running integration tests...');
    try {
      execSync('npm run test:integration', { stdio: 'inherit' });
      this.testResults.integration = true;
      console.log('✅ Integration tests passed\n');
    } catch (error) {
      console.log('❌ Integration tests failed\n');
      this.testResults.integration = false;
    }
  }

  /**
   * Run final integration test
   */
  async runFinalIntegrationTest() {
    console.log('🎯 Running final integration test...');
    try {
      execSync('npm run test:final', { stdio: 'inherit' });
      this.testResults.final = true;
      console.log('✅ Final integration test passed\n');
    } catch (error) {
      console.log('❌ Final integration test failed\n');
      this.testResults.final = false;
    }
  }

  /**
   * Run security tests
   */
  async runSecurityTests() {
    console.log('🔒 Running security tests...');
    try {
      // Run security audit
      execSync('npm audit --audit-level=moderate', { stdio: 'inherit' });
      
      // Run security-specific tests
      execSync('ng test --watch=false --browsers=ChromeHeadless --include="**/security*.spec.ts"', { stdio: 'inherit' });
      
      this.testResults.security = true;
      console.log('✅ Security tests passed\n');
    } catch (error) {
      console.log('❌ Security tests failed\n');
      this.testResults.security = false;
    }
  }

  /**
   * Run performance tests
   */
  async runPerformanceTests() {
    console.log('⚡ Running performance tests...');
    try {
      // Run performance-specific tests
      execSync('ng test --watch=false --browsers=ChromeHeadless --include="**/performance*.spec.ts"', { stdio: 'inherit' });
      
      this.testResults.performance = true;
      console.log('✅ Performance tests passed\n');
    } catch (error) {
      console.log('❌ Performance tests failed\n');
      this.testResults.performance = false;
    }
  }

  /**
   * Run E2E tests
   */
  async runE2ETests() {
    console.log('🌐 Running E2E tests...');
    try {
      // Build the application first
      execSync('npm run build', { stdio: 'inherit' });
      
      // Run E2E tests
      execSync('npm run test:e2e', { stdio: 'inherit' });
      
      this.testResults.e2e = true;
      console.log('✅ E2E tests passed\n');
    } catch (error) {
      console.log('❌ E2E tests failed\n');
      this.testResults.e2e = false;
    }
  }

  /**
   * Check if all tests passed
   */
  allTestsPassed() {
    return Object.values(this.testResults).every(result => result === true);
  }

  /**
   * Print test summary
   */
  printSummary() {
    console.log('\n📊 Final Test Results:');
    console.log('='.repeat(50));

    const testTypes = [
      { name: 'Unit Tests', key: 'unit' },
      { name: 'Integration Tests', key: 'integration' },
      { name: 'Final Integration', key: 'final' },
      { name: 'Security Tests', key: 'security' },
      { name: 'Performance Tests', key: 'performance' },
      { name: 'E2E Tests', key: 'e2e' }
    ];

    testTypes.forEach(test => {
      const status = this.testResults[test.key] ? '✅ PASS' : '❌ FAIL';
      console.log(`${test.name.padEnd(20)} ${status}`);
    });

    console.log('='.repeat(50));

    const passedCount = Object.values(this.testResults).filter(result => result === true).length;
    const totalCount = Object.keys(this.testResults).length;

    if (this.allTestsPassed()) {
      console.log('🎉 All tests passed! Ready for deployment.');
    } else {
      console.log(`❌ ${totalCount - passedCount} test suite(s) failed. Fix issues before deployment.`);
    }

    console.log(`\nSummary: ${passedCount}/${totalCount} test suites passed`);
  }

  /**
   * Generate test report
   */
  generateReport() {
    const report = {
      timestamp: new Date().toISOString(),
      results: this.testResults,
      summary: {
        total: Object.keys(this.testResults).length,
        passed: Object.values(this.testResults).filter(result => result === true).length,
        failed: Object.values(this.testResults).filter(result => result === false).length,
        allPassed: this.allTestsPassed()
      }
    };

    const reportPath = path.join('test-results', 'final-test-report.json');
    
    // Ensure directory exists
    if (!fs.existsSync('test-results')) {
      fs.mkdirSync('test-results', { recursive: true });
    }

    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n📄 Test report saved to: ${reportPath}`);
  }
}

// Run tests if called directly
if (require.main === module) {
  const runner = new FinalTestRunner();
  
  runner.runAllTests().then(success => {
    runner.generateReport();
    process.exit(success ? 0 : 1);
  }).catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}

module.exports = FinalTestRunner;