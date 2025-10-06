#!/usr/bin/env node

/**
 * Deployment Validation Script
 * Validates that the deployed application is working correctly
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class DeploymentValidator {
  constructor(buildDir = 'dist/ai-game-master/browser') {
    this.buildDir = buildDir;
    this.errors = [];
    this.warnings = [];
  }

  /**
   * Run all validation checks
   */
  async validate() {
    console.log('🔍 Starting deployment validation...\n');

    try {
      this.validateBuildOutput();
      this.validateAssets();
      this.validateConfiguration();
      this.validateSecurity();
      this.validatePerformance();
      await this.validateFunctionality();

      this.printResults();
      return this.errors.length === 0;
    } catch (error) {
      console.error('❌ Validation failed with error:', error.message);
      return false;
    }
  }

  /**
   * Validate build output structure
   */
  validateBuildOutput() {
    console.log('📁 Validating build output...');

    const requiredFiles = [
      'index.html'
    ];

    const requiredDirs = [
      'assets'
    ];

    // Check required files
    for (const file of requiredFiles) {
      const filePath = path.join(this.buildDir, file);
      if (!fs.existsSync(filePath)) {
        this.errors.push(`Missing required file: ${file}`);
      } else {
        const stats = fs.statSync(filePath);
        if (stats.size === 0) {
          this.errors.push(`Empty file detected: ${file}`);
        }
      }
    }

    // Check required directories
    for (const dir of requiredDirs) {
      const dirPath = path.join(this.buildDir, dir);
      if (!fs.existsSync(dirPath)) {
        this.warnings.push(`Missing directory: ${dir}`);
      }
    }

    console.log('✅ Build output validation completed');
  }

  /**
   * Validate static assets
   */
  validateAssets() {
    console.log('🖼️  Validating assets...');

    const indexPath = path.join(this.buildDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      this.errors.push('index.html not found');
      return;
    }

    const indexContent = fs.readFileSync(indexPath, 'utf8');

    // Check for essential meta tags
    const requiredMeta = [
      '<meta charset="utf-8">',
      '<meta name="viewport"',
      '<title>'
    ];

    for (const meta of requiredMeta) {
      if (!indexContent.includes(meta)) {
        this.warnings.push(`Missing meta tag: ${meta}`);
      }
    }

    // Check for script and style references (with hashed names)
    if (!indexContent.includes('main-') || !indexContent.includes('.js')) {
      this.errors.push('main.js not referenced in index.html');
    }

    if (!indexContent.includes('styles-') || !indexContent.includes('.css')) {
      this.warnings.push('styles.css not referenced in index.html');
    }

    console.log('✅ Assets validation completed');
  }

  /**
   * Validate configuration files
   */
  validateConfiguration() {
    console.log('⚙️  Validating configuration...');

    // Check for service worker configuration
    const ngsw = path.join(this.buildDir, 'ngsw.json');
    if (fs.existsSync(ngsw)) {
      try {
        const ngswContent = JSON.parse(fs.readFileSync(ngsw, 'utf8'));
        if (!ngswContent.index || !ngswContent.assetGroups) {
          this.warnings.push('Invalid service worker configuration');
        }
      } catch (error) {
        this.warnings.push('Malformed service worker configuration');
      }
    }

    // Check for version info
    const versionPath = path.join(this.buildDir, 'version.json');
    if (fs.existsSync(versionPath)) {
      try {
        const version = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
        if (!version.version || !version.environment) {
          this.warnings.push('Incomplete version information');
        }
      } catch (error) {
        this.warnings.push('Malformed version.json');
      }
    }

    console.log('✅ Configuration validation completed');
  }

  /**
   * Validate security headers and CSP
   */
  validateSecurity() {
    console.log('🔒 Validating security configuration...');

    const indexPath = path.join(this.buildDir, 'index.html');
    if (!fs.existsSync(indexPath)) {
      return;
    }

    const indexContent = fs.readFileSync(indexPath, 'utf8');

    // Check for security-related meta tags
    const securityChecks = [
      { tag: 'Content-Security-Policy', required: false },
      { tag: 'X-Frame-Options', required: false },
      { tag: 'X-Content-Type-Options', required: false }
    ];

    for (const check of securityChecks) {
      if (!indexContent.includes(check.tag)) {
        if (check.required) {
          this.errors.push(`Missing security header: ${check.tag}`);
        } else {
          this.warnings.push(`Consider adding security header: ${check.tag}`);
        }
      }
    }

    console.log('✅ Security validation completed');
  }

  /**
   * Validate performance optimizations
   */
  validatePerformance() {
    console.log('⚡ Validating performance optimizations...');

    // Check file sizes
    const mainJsPath = path.join(this.buildDir, 'main.js');
    if (fs.existsSync(mainJsPath)) {
      const stats = fs.statSync(mainJsPath);
      const sizeInMB = stats.size / (1024 * 1024);
      
      if (sizeInMB > 2) {
        this.warnings.push(`Large main.js file: ${sizeInMB.toFixed(2)}MB`);
      }
    }

    // Check for gzip files (if pre-compressed)
    const gzipFiles = fs.readdirSync(this.buildDir)
      .filter(file => file.endsWith('.gz'));
    
    if (gzipFiles.length === 0) {
      this.warnings.push('No pre-compressed files found (consider enabling gzip)');
    }

    // Check for source maps in production
    const sourceMapFiles = fs.readdirSync(this.buildDir)
      .filter(file => file.endsWith('.map'));
    
    if (sourceMapFiles.length > 0) {
      this.warnings.push('Source maps found in build (consider removing for production)');
    }

    console.log('✅ Performance validation completed');
  }

  /**
   * Validate application functionality
   */
  async validateFunctionality() {
    console.log('🧪 Validating application functionality...');

    // Check if we can parse the main application files
    try {
      const mainJsPath = path.join(this.buildDir, 'main.js');
      if (fs.existsSync(mainJsPath)) {
        const mainContent = fs.readFileSync(mainJsPath, 'utf8');
        
        // Check for essential Angular components
        const requiredComponents = [
          'AppComponent',
          'RouterOutlet',
          'NgModule'
        ];

        for (const component of requiredComponents) {
          if (!mainContent.includes(component)) {
            this.warnings.push(`Component not found in bundle: ${component}`);
          }
        }
      }
    } catch (error) {
      this.warnings.push('Could not validate application bundle');
    }

    console.log('✅ Functionality validation completed');
  }

  /**
   * Print validation results
   */
  printResults() {
    console.log('\n📊 Validation Results:');
    console.log('='.repeat(50));

    if (this.errors.length === 0 && this.warnings.length === 0) {
      console.log('🎉 All validations passed! Deployment is ready.');
    } else {
      if (this.errors.length > 0) {
        console.log('\n❌ Errors:');
        this.errors.forEach(error => console.log(`  • ${error}`));
      }

      if (this.warnings.length > 0) {
        console.log('\n⚠️  Warnings:');
        this.warnings.forEach(warning => console.log(`  • ${warning}`));
      }

      console.log(`\nSummary: ${this.errors.length} errors, ${this.warnings.length} warnings`);
      
      if (this.errors.length === 0) {
        console.log('✅ Deployment can proceed (warnings should be addressed)');
      } else {
        console.log('❌ Deployment should not proceed (fix errors first)');
      }
    }
  }
}

// Run validation if called directly
if (require.main === module) {
  const buildDir = process.argv[2] || 'dist/ai-game-master';
  const validator = new DeploymentValidator(buildDir);
  
  validator.validate().then(success => {
    process.exit(success ? 0 : 1);
  }).catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

module.exports = DeploymentValidator;