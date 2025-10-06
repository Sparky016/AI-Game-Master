#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Comprehensive Test Runner for AI Game Master
 * 
 * This script runs all test suites and generates a comprehensive report
 */

class TestRunner {
  constructor() {
    this.results = {
      unit: null,
      integration: null,
      e2e: null,
      performance: null,
      crossBrowser: null,
      coverage: null
    };
    this.startTime = Date.now();
  }

  log(message, type = 'info') {
    const timestamp = new Date().toISOString();
    const prefix = {
      info: '📋',
      success: '✅',
      error: '❌',
      warning: '⚠️',
      performance: '⚡'
    }[type] || '📋';
    
    console.log(`${prefix} [${timestamp}] ${message}`);
  }

  async runCommand(command, description) {
    this.log(`Starting: ${description}`, 'info');
    
    try {
      const startTime = Date.now();
      const output = execSync(command, { 
        encoding: 'utf8',
        stdio: 'pipe',
        cwd: process.cwd()
      });
      
      const duration = Date.now() - startTime;
      this.log(`Completed: ${description} (${duration}ms)`, 'success');
      
      return {
        success: true,
        output,
        duration,
        error: null
      };
    } catch (error) {
      this.log(`Failed: ${description} - ${error.message}`, 'error');
      
      return {
        success: false,
        output: error.stdout || '',
        duration: 0,
        error: error.message
      };
    }
  }

  async runUnitTests() {
    this.log('Running Unit Tests...', 'info');
    
    const result = await this.runCommand(
      'npm run test -- --watch=false --browsers=ChromeHeadless --code-coverage',
      'Unit Tests'
    );
    
    this.results.unit = result;
    return result;
  }

  async runIntegrationTests() {
    this.log('Running Integration Tests...', 'info');
    
    const result = await this.runCommand(
      'npm run test:integration',
      'Integration Tests'
    );
    
    this.results.integration = result;
    return result;
  }

  async runE2ETests() {
    this.log('Running End-to-End Tests...', 'info');
    
    const result = await this.runCommand(
      'npm run test:e2e -- --reporter=json',
      'End-to-End Tests'
    );
    
    this.results.e2e = result;
    return result;
  }

  async runPerformanceTests() {
    this.log('Running Performance Tests...', 'performance');
    
    const result = await this.runCommand(
      'npm run test:performance -- --reporter=json',
      'Performance Tests'
    );
    
    this.results.performance = result;
    return result;
  }

  async runCrossBrowserTests() {
    this.log('Running Cross-Browser Tests...', 'info');
    
    const result = await this.runCommand(
      'npm run test:cross-browser -- --reporter=json',
      'Cross-Browser Tests'
    );
    
    this.results.crossBrowser = result;
    return result;
  }

  async generateCoverageReport() {
    this.log('Generating Coverage Report...', 'info');
    
    const coverageDir = path.join(process.cwd(), 'coverage');
    
    if (fs.existsSync(coverageDir)) {
      const lcovPath = path.join(coverageDir, 'ai-game-master', 'lcov.info');
      
      if (fs.existsSync(lcovPath)) {
        const result = await this.runCommand(
          `npx lcov-result-merger '${lcovPath}' | npx lcov-summary`,
          'Coverage Analysis'
        );
        
        this.results.coverage = result;
        return result;
      }
    }
    
    this.log('Coverage data not found', 'warning');
    return { success: false, error: 'Coverage data not found' };
  }

  generateReport() {
    const totalDuration = Date.now() - this.startTime;
    
    const report = {
      timestamp: new Date().toISOString(),
      totalDuration,
      results: this.results,
      summary: {
        total: 0,
        passed: 0,
        failed: 0,
        skipped: 0
      }
    };

    // Calculate summary
    Object.values(this.results).forEach(result => {
      if (result && result.success !== null) {
        report.summary.total++;
        if (result.success) {
          report.summary.passed++;
        } else {
          report.summary.failed++;
        }
      }
    });

    // Write report to file
    const reportPath = path.join(process.cwd(), 'test-results', 'comprehensive-report.json');
    const reportDir = path.dirname(reportPath);
    
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }
    
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    
    return report;
  }

  printSummary(report) {
    this.log('='.repeat(60), 'info');
    this.log('COMPREHENSIVE TEST RESULTS SUMMARY', 'info');
    this.log('='.repeat(60), 'info');
    
    this.log(`Total Duration: ${report.totalDuration}ms`, 'performance');
    this.log(`Tests Passed: ${report.summary.passed}/${report.summary.total}`, 
      report.summary.failed === 0 ? 'success' : 'warning');
    
    if (report.summary.failed > 0) {
      this.log(`Tests Failed: ${report.summary.failed}`, 'error');
    }
    
    this.log('', 'info');
    this.log('Individual Test Suite Results:', 'info');
    
    Object.entries(this.results).forEach(([suite, result]) => {
      if (result) {
        const status = result.success ? '✅ PASS' : '❌ FAIL';
        const duration = result.duration ? ` (${result.duration}ms)` : '';
        this.log(`  ${suite.toUpperCase()}: ${status}${duration}`, 
          result.success ? 'success' : 'error');
        
        if (!result.success && result.error) {
          this.log(`    Error: ${result.error}`, 'error');
        }
      }
    });
    
    this.log('', 'info');
    this.log(`Full report saved to: test-results/comprehensive-report.json`, 'info');
    this.log('='.repeat(60), 'info');
  }

  async run() {
    this.log('Starting Comprehensive Test Suite...', 'info');
    this.log(`Working Directory: ${process.cwd()}`, 'info');
    
    try {
      // Run all test suites
      await this.runUnitTests();
      await this.runIntegrationTests();
      await this.runE2ETests();
      await this.runPerformanceTests();
      await this.runCrossBrowserTests();
      await this.generateCoverageReport();
      
      // Generate and display report
      const report = this.generateReport();
      this.printSummary(report);
      
      // Exit with appropriate code
      process.exit(report.summary.failed === 0 ? 0 : 1);
      
    } catch (error) {
      this.log(`Test runner failed: ${error.message}`, 'error');
      process.exit(1);
    }
  }
}

// CLI handling
if (require.main === module) {
  const args = process.argv.slice(2);
  const runner = new TestRunner();
  
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
AI Game Master Comprehensive Test Runner

Usage: node scripts/run-comprehensive-tests.js [options]

Options:
  --help, -h     Show this help message
  --unit         Run only unit tests
  --integration  Run only integration tests
  --e2e          Run only E2E tests
  --performance  Run only performance tests
  --cross-browser Run only cross-browser tests
  --coverage     Generate only coverage report

Examples:
  node scripts/run-comprehensive-tests.js
  node scripts/run-comprehensive-tests.js --unit --integration
  npm run test:comprehensive
    `);
    process.exit(0);
  }
  
  // Handle selective test running
  if (args.length > 0) {
    const selectiveRunner = async () => {
      if (args.includes('--unit')) await runner.runUnitTests();
      if (args.includes('--integration')) await runner.runIntegrationTests();
      if (args.includes('--e2e')) await runner.runE2ETests();
      if (args.includes('--performance')) await runner.runPerformanceTests();
      if (args.includes('--cross-browser')) await runner.runCrossBrowserTests();
      if (args.includes('--coverage')) await runner.generateCoverageReport();
      
      const report = runner.generateReport();
      runner.printSummary(report);
      process.exit(report.summary.failed === 0 ? 0 : 1);
    };
    
    selectiveRunner().catch(error => {
      console.error('Selective test runner failed:', error);
      process.exit(1);
    });
  } else {
    // Run all tests
    runner.run().catch(error => {
      console.error('Test runner failed:', error);
      process.exit(1);
    });
  }
}

module.exports = TestRunner;