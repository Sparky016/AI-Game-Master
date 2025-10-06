#!/usr/bin/env node

/**
 * Configuration Validation Script
 * Validates that all required services and API keys are properly configured
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

class ConfigValidator {
  constructor() {
    this.errors = [];
    this.warnings = [];
    this.config = this.loadConfiguration();
  }

  /**
   * Load configuration from environment and files
   */
  loadConfiguration() {
    // Load from .env.local if it exists
    const envLocalPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envLocalPath)) {
      const envContent = fs.readFileSync(envLocalPath, 'utf8');
      envContent.split('\n').forEach(line => {
        const [key, value] = line.split('=');
        if (key && value && !key.startsWith('#')) {
          process.env[key.trim()] = value.trim();
        }
      });
    }

    return {
      supabase: {
        url: process.env.SUPABASE_URL || 'http://localhost:54321',
        anonKey: process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
      },
      ai: {
        ollamaUrl: process.env.OLLAMA_URL || 'http://localhost:11434',
        comfyuiUrl: process.env.COMFYUI_URL || 'http://localhost:8188'
      }
    };
  }

  /**
   * Run all validation checks
   */
  async validate() {
    console.log('🔍 Validating AI Game Master configuration...\n');

    try {
      await this.validateSupabase();
      await this.validateOllama();
      await this.validateComfyUI();
      this.validateEnvironmentFiles();

      this.printResults();
      return this.errors.length === 0;
    } catch (error) {
      console.error('❌ Validation failed with error:', error.message);
      return false;
    }
  }

  /**
   * Validate Supabase configuration and connectivity
   */
  async validateSupabase() {
    console.log('🗄️  Validating Supabase configuration...');

    // Check configuration
    if (!this.config.supabase.url) {
      this.errors.push('Supabase URL is not configured');
      return;
    }

    if (!this.config.supabase.anonKey) {
      this.errors.push('Supabase anonymous key is not configured');
      return;
    }

    // Test connectivity
    try {
      const isReachable = await this.testHttpEndpoint(
        `${this.config.supabase.url}/rest/v1/`,
        {
          'apikey': this.config.supabase.anonKey,
          'Authorization': `Bearer ${this.config.supabase.anonKey}`
        }
      );

      if (isReachable) {
        console.log('✅ Supabase is accessible and configured correctly');
      } else {
        this.errors.push('Supabase is not accessible - check URL and API key');
      }
    } catch (error) {
      this.warnings.push(`Supabase connectivity test failed: ${error.message}`);
    }
  }

  /**
   * Validate Ollama configuration and connectivity
   */
  async validateOllama() {
    console.log('🤖 Validating Ollama configuration...');

    if (!this.config.ai.ollamaUrl) {
      this.warnings.push('Ollama URL is not configured - users can configure this in Settings');
      console.log('⚠️  Ollama not configured - users can set this up in the Settings page');
      return;
    }

    try {
      const isReachable = await this.testHttpEndpoint(`${this.config.ai.ollamaUrl}/api/tags`);

      if (isReachable) {
        console.log('✅ Ollama is accessible');
        
        // Test if models are available
        try {
          const response = await this.makeHttpRequest(`${this.config.ai.ollamaUrl}/api/tags`);
          const data = JSON.parse(response);
          
          if (data.models && data.models.length > 0) {
            console.log(`✅ Ollama has ${data.models.length} model(s) available`);
            data.models.forEach(model => {
              console.log(`   - ${model.name}`);
            });
          } else {
            this.warnings.push('Ollama is running but no models are installed');
            console.log('💡 Install models with: ollama pull llama2');
          }
        } catch (error) {
          this.warnings.push('Could not retrieve Ollama model list');
        }
      } else {
        this.warnings.push('Ollama is not accessible - users can configure this in Settings');
        console.log('💡 Users can configure Ollama in the Settings page when ready');
      }
    } catch (error) {
      this.warnings.push(`Ollama connectivity test failed: ${error.message} - users can configure this in Settings`);
    }
  }

  /**
   * Validate ComfyUI configuration and connectivity
   */
  async validateComfyUI() {
    console.log('🎨 Validating ComfyUI configuration...');

    if (!this.config.ai.comfyuiUrl) {
      this.warnings.push('ComfyUI URL is not configured - users can configure this in Settings');
      console.log('⚠️  ComfyUI not configured - users can set this up in the Settings page');
      return;
    }

    try {
      const isReachable = await this.testHttpEndpoint(`${this.config.ai.comfyuiUrl}/system_stats`);

      if (isReachable) {
        console.log('✅ ComfyUI is accessible');
        
        // Test if models are available
        try {
          const response = await this.makeHttpRequest(`${this.config.ai.comfyuiUrl}/object_info`);
          const data = JSON.parse(response);
          
          if (data && Object.keys(data).length > 0) {
            console.log('✅ ComfyUI has models and nodes available');
          } else {
            this.warnings.push('ComfyUI is running but may not have models installed');
          }
        } catch (error) {
          this.warnings.push('Could not retrieve ComfyUI model information');
        }
      } else {
        this.warnings.push('ComfyUI is not accessible - users can configure this in Settings');
        console.log('💡 Users can configure ComfyUI in the Settings page when ready');
      }
    } catch (error) {
      this.warnings.push(`ComfyUI connectivity test failed: ${error.message} - users can configure this in Settings`);
    }
  }

  /**
   * Validate environment files
   */
  validateEnvironmentFiles() {
    console.log('📄 Validating environment files...');

    const envExamplePath = path.join(process.cwd(), '.env.example');
    const envLocalPath = path.join(process.cwd(), '.env.local');

    if (!fs.existsSync(envExamplePath)) {
      this.warnings.push('.env.example file not found');
    } else {
      console.log('✅ .env.example file exists');
    }

    if (!fs.existsSync(envLocalPath)) {
      this.warnings.push('.env.local file not found - copy from .env.example for local development');
      console.log('💡 Create .env.local with: cp .env.example .env.local');
    } else {
      console.log('✅ .env.local file exists');
    }

    // Check Angular environment files
    const envTsPath = path.join(process.cwd(), 'src/environments/environment.ts');
    const envProdTsPath = path.join(process.cwd(), 'src/environments/environment.prod.ts');

    if (fs.existsSync(envTsPath)) {
      console.log('✅ Angular development environment file exists');
    } else {
      this.errors.push('Angular development environment file missing');
    }

    if (fs.existsSync(envProdTsPath)) {
      console.log('✅ Angular production environment file exists');
    } else {
      this.errors.push('Angular production environment file missing');
    }
  }

  /**
   * Test HTTP endpoint accessibility
   */
  async testHttpEndpoint(url, headers = {}) {
    return new Promise((resolve) => {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        headers: headers,
        timeout: 5000
      };

      const req = client.request(options, (res) => {
        resolve(res.statusCode >= 200 && res.statusCode < 400);
      });

      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });

      req.end();
    });
  }

  /**
   * Make HTTP request and return response body
   */
  async makeHttpRequest(url, headers = {}) {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        headers: headers,
        timeout: 5000
      };

      const req = client.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 400) {
            resolve(data);
          } else {
            reject(new Error(`HTTP ${res.statusCode}`));
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      req.end();
    });
  }

  /**
   * Print validation results
   */
  printResults() {
    console.log('\n📊 Configuration Validation Results:');
    console.log('='.repeat(50));

    if (this.errors.length === 0 && this.warnings.length === 0) {
      console.log('🎉 All configurations are valid! You\'re ready to run the application.');
      console.log('\n🚀 Start the application with:');
      console.log('   npm start');
    } else {
      if (this.errors.length > 0) {
        console.log('\n❌ Errors (must be fixed):');
        this.errors.forEach(error => console.log(`  • ${error}`));
      }

      if (this.warnings.length > 0) {
        console.log('\n⚠️  Warnings (recommended to address):');
        this.warnings.forEach(warning => console.log(`  • ${warning}`));
      }

      console.log(`\nSummary: ${this.errors.length} errors, ${this.warnings.length} warnings`);
      
      if (this.errors.length === 0) {
        console.log('✅ Application can run (address warnings for optimal experience)');
      } else {
        console.log('❌ Fix errors before running the application');
      }
    }

    console.log('\n📚 For detailed setup instructions, see: CONFIGURATION.md');
  }
}

// Run validation if called directly
if (require.main === module) {
  const validator = new ConfigValidator();
  
  validator.validate().then(success => {
    process.exit(success ? 0 : 1);
  }).catch(error => {
    console.error('Validation failed:', error);
    process.exit(1);
  });
}

module.exports = ConfigValidator;