#!/usr/bin/env node

/**
 * CSP Fix Script
 * Helps diagnose and fix Content Security Policy issues
 */

const fs = require('fs');
const path = require('path');

class CSPFixer {
  constructor() {
    this.issues = [];
    this.fixes = [];
  }

  /**
   * Run CSP diagnostics and fixes
   */
  async run() {
    console.log('🔒 CSP Diagnostic and Fix Tool\n');

    try {
      this.checkEnvironmentFiles();
      this.checkSecurityService();
      this.suggestFixes();
      this.printResults();
    } catch (error) {
      console.error('❌ CSP fix failed:', error.message);
    }
  }

  /**
   * Check environment configuration files
   */
  checkEnvironmentFiles() {
    console.log('📄 Checking environment files...');

    const envFiles = [
      'src/environments/environment.ts',
      'src/environments/environment.prod.ts',
      'src/environments/environment.staging.ts'
    ];

    envFiles.forEach(file => {
      const filePath = path.join(process.cwd(), file);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        
        // Check for localhost URLs in production files
        if (file.includes('prod') && content.includes('localhost')) {
          this.issues.push(`Production environment file contains localhost URLs: ${file}`);
          this.fixes.push(`Update ${file} to use production URLs`);
        }
        
        // Check for missing URLs
        if (!content.includes('supabase')) {
          this.issues.push(`Missing Supabase configuration in ${file}`);
        }
        
        console.log(`✅ ${file} exists`);
      } else {
        this.issues.push(`Missing environment file: ${file}`);
        this.fixes.push(`Create ${file} with proper configuration`);
      }
    });
  }

  /**
   * Check security headers service
   */
  checkSecurityService() {
    console.log('🔒 Checking security headers service...');

    const securityServicePath = path.join(process.cwd(), 'src/app/core/services/security-headers.service.ts');
    
    if (!fs.existsSync(securityServicePath)) {
      this.issues.push('Security headers service not found');
      return;
    }

    const content = fs.readFileSync(securityServicePath, 'utf8');
    
    // Check if service imports environment
    if (!content.includes("import { environment }")) {
      this.issues.push('Security headers service does not import environment');
      this.fixes.push('Update security-headers.service.ts to import environment configuration');
    }
    
    // Check if CSP is environment-aware
    if (!content.includes('buildConnectSources') && !content.includes('environment.supabase')) {
      this.issues.push('CSP is not environment-aware');
      this.fixes.push('Update CSP configuration to use environment variables');
    }
    
    // Check for localhost support in development
    if (!content.includes('localhost')) {
      this.issues.push('CSP does not allow localhost connections');
      this.fixes.push('Add localhost support for development environment');
    }

    console.log('✅ Security headers service checked');
  }

  /**
   * Suggest fixes for common issues
   */
  suggestFixes() {
    console.log('💡 Analyzing common CSP issues...');

    // Check for .env.local file
    const envLocalPath = path.join(process.cwd(), '.env.local');
    if (!fs.existsSync(envLocalPath)) {
      this.issues.push('No .env.local file found');
      this.fixes.push('Create .env.local file with: cp .env.example .env.local');
    }

    // Check for common CSP violations
    this.fixes.push('Clear browser cache and hard refresh (Ctrl+Shift+R)');
    this.fixes.push('Check browser console for CSP violation errors');
    this.fixes.push('Ensure Supabase is running if using local instance');
  }

  /**
   * Print diagnostic results
   */
  printResults() {
    console.log('\n📊 CSP Diagnostic Results:');
    console.log('='.repeat(50));

    if (this.issues.length === 0) {
      console.log('✅ No CSP configuration issues found!');
      console.log('\nIf you\'re still experiencing CSP errors:');
      console.log('1. Check browser console for specific CSP violations');
      console.log('2. Ensure all services are running');
      console.log('3. Clear browser cache and try again');
    } else {
      console.log('\n❌ Issues Found:');
      this.issues.forEach((issue, index) => {
        console.log(`  ${index + 1}. ${issue}`);
      });

      console.log('\n🔧 Suggested Fixes:');
      this.fixes.forEach((fix, index) => {
        console.log(`  ${index + 1}. ${fix}`);
      });

      console.log('\n📚 Additional Resources:');
      console.log('  • Configuration Guide: CONFIGURATION.md');
      console.log('  • Run setup wizard: npm run setup');
      console.log('  • Validate config: npm run validate:config');
    }

    console.log('\n🚀 Quick Commands:');
    console.log('  npm run setup           # Run configuration wizard');
    console.log('  npm run validate:config # Validate all services');
    console.log('  npm start               # Start development server');
  }

  /**
   * Apply automatic fixes where possible
   */
  async applyFixes() {
    console.log('\n🔧 Applying automatic fixes...');

    // Create .env.local if missing
    const envLocalPath = path.join(process.cwd(), '.env.local');
    const envExamplePath = path.join(process.cwd(), '.env.example');
    
    if (!fs.existsSync(envLocalPath) && fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envLocalPath);
      console.log('✅ Created .env.local from .env.example');
    }

    console.log('✅ Automatic fixes applied');
    console.log('\n⚠️  Manual fixes may still be required - see suggestions above');
  }
}

// Run CSP fixer if called directly
if (require.main === module) {
  const fixer = new CSPFixer();
  
  const shouldApplyFixes = process.argv.includes('--fix');
  
  fixer.run().then(async () => {
    if (shouldApplyFixes) {
      await fixer.applyFixes();
    }
  }).catch(error => {
    console.error('CSP fix failed:', error);
    process.exit(1);
  });
}

module.exports = CSPFixer;