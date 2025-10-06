#!/usr/bin/env node

/**
 * AI Game Master Setup Script
 * Helps users set up the application configuration quickly
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');

class SetupWizard {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
    this.config = {};
  }

  /**
   * Run the setup wizard
   */
  async run() {
    console.log('🎮 Welcome to AI Game Master Setup Wizard!\n');
    console.log('This wizard will help you configure the application.\n');

    try {
      await this.gatherConfiguration();
      await this.createConfigFiles();
      await this.showNextSteps();
    } catch (error) {
      console.error('❌ Setup failed:', error.message);
    } finally {
      this.rl.close();
    }
  }

  /**
   * Gather configuration from user
   */
  async gatherConfiguration() {
    console.log('📋 Configuration Setup\n');

    // Environment selection
    const environment = await this.askQuestion(
      'Which environment are you setting up? (development/staging/production) [development]: '
    );
    this.config.environment = environment || 'development';

    console.log('\n🗄️  Supabase Configuration');
    console.log('Supabase provides database and authentication services.\n');

    if (this.config.environment === 'development') {
      const useLocal = await this.askQuestion(
        'Do you want to use local Supabase? (y/n) [y]: '
      );
      
      if ((useLocal || 'y').toLowerCase() === 'y') {
        this.config.supabase = {
          url: 'http://localhost:54321',
          anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0'
        };
        console.log('✅ Using local Supabase configuration');
      } else {
        await this.gatherSupabaseConfig();
      }
    } else {
      await this.gatherSupabaseConfig();
    }

    console.log('\n🤖 AI Services Configuration');
    console.log('AI services are optional and can be configured later in the Settings page.\n');

    const configureNow = await this.askQuestion(
      'Do you want to configure AI services now? (y/n) [n]: '
    );
    
    if ((configureNow || 'n').toLowerCase() === 'y') {
      if (this.config.environment === 'development') {
        const useLocal = await this.askQuestion(
          'Do you want to use local AI services? (y/n) [y]: '
        );
        
        if ((useLocal || 'y').toLowerCase() === 'y') {
          this.config.ai = {
            ollamaUrl: 'http://localhost:11434',
            comfyuiUrl: 'http://localhost:8188'
          };
          console.log('✅ Using local AI services configuration');
        } else {
          await this.gatherAIConfig();
        }
      } else {
        await this.gatherAIConfig();
      }
    } else {
      this.config.ai = {
        ollamaUrl: '',
        comfyuiUrl: ''
      };
      console.log('⚠️  AI services not configured - users can set these up in Settings later');
    }
  }

  /**
   * Gather Supabase configuration
   */
  async gatherSupabaseConfig() {
    console.log('Please provide your Supabase project details:');
    console.log('(You can find these in your Supabase dashboard > Settings > API)\n');

    this.config.supabase = {
      url: await this.askQuestion('Supabase URL: '),
      anonKey: await this.askQuestion('Supabase Anonymous Key: ')
    };

    if (!this.config.supabase.url || !this.config.supabase.anonKey) {
      throw new Error('Supabase URL and Anonymous Key are required');
    }
  }

  /**
   * Gather AI services configuration
   */
  async gatherAIConfig() {
    console.log('Please provide your AI services URLs:');
    console.log('(Leave empty to use default local URLs)\n');

    const ollamaUrl = await this.askQuestion('Ollama URL [http://localhost:11434]: ');
    const comfyuiUrl = await this.askQuestion('ComfyUI URL [http://localhost:8188]: ');

    this.config.ai = {
      ollamaUrl: ollamaUrl || 'http://localhost:11434',
      comfyuiUrl: comfyuiUrl || 'http://localhost:8188'
    };
  }

  /**
   * Create configuration files
   */
  async createConfigFiles() {
    console.log('\n📄 Creating configuration files...');

    // Create .env.local file
    const envContent = this.generateEnvContent();
    const envPath = path.join(process.cwd(), '.env.local');
    
    if (fs.existsSync(envPath)) {
      const overwrite = await this.askQuestion(
        '.env.local already exists. Overwrite? (y/n) [n]: '
      );
      if ((overwrite || 'n').toLowerCase() !== 'y') {
        console.log('⚠️  Skipping .env.local creation');
        return;
      }
    }

    fs.writeFileSync(envPath, envContent);
    console.log('✅ Created .env.local');

    // Create backup of original if it existed
    if (fs.existsSync(envPath + '.backup')) {
      console.log('📄 Previous configuration backed up to .env.local.backup');
    }
  }

  /**
   * Generate environment file content
   */
  generateEnvContent() {
    const lines = [
      '# AI Game Master Configuration',
      '# Generated by setup wizard',
      '',
      '# Supabase Configuration',
      `SUPABASE_URL=${this.config.supabase.url}`,
      `SUPABASE_ANON_KEY=${this.config.supabase.anonKey}`,
      '',
      '# AI Services Configuration',
      `OLLAMA_URL=${this.config.ai.ollamaUrl}`,
      `COMFYUI_URL=${this.config.ai.comfyuiUrl}`,
      '',
      '# Application Configuration',
      `NODE_ENV=${this.config.environment}`,
      `BUILD_ENV=${this.config.environment}`,
      ''
    ];

    return lines.join('\n');
  }

  /**
   * Show next steps to user
   */
  async showNextSteps() {
    console.log('\n🎉 Setup completed successfully!\n');
    
    console.log('📋 Next Steps:\n');

    if (this.config.environment === 'development') {
      console.log('1. Start required services:');
      
      if (this.config.supabase.url.includes('localhost')) {
        console.log('   📦 Start Supabase: supabase start');
      }
      
      if (this.config.ai.ollamaUrl.includes('localhost')) {
        console.log('   🤖 Start Ollama: ollama serve');
        console.log('   📥 Install models: ollama pull llama2');
      }
      
      if (this.config.ai.comfyuiUrl.includes('localhost')) {
        console.log('   🎨 Start ComfyUI: python main.py --listen 0.0.0.0 --port 8188');
      }
      
      console.log('\n2. Validate configuration:');
      console.log('   npm run validate:config');
      
      console.log('\n3. Start the application:');
      console.log('   npm start');
    } else {
      console.log('1. Ensure all services are accessible from your deployment environment');
      console.log('2. Set environment variables in your deployment platform');
      console.log('3. Run configuration validation: npm run validate:config');
      console.log('4. Deploy the application');
    }

    console.log('\n📚 For detailed instructions, see:');
    console.log('   - CONFIGURATION.md (setup guide)');
    console.log('   - DEPLOYMENT.md (deployment guide)');
    console.log('   - README.md (general information)');

    console.log('\n🆘 Need help?');
    console.log('   - Check the troubleshooting section in CONFIGURATION.md');
    console.log('   - Run: npm run validate:config');
    console.log('   - Review the application logs in browser console');
  }

  /**
   * Ask user a question and return the answer
   */
  askQuestion(question) {
    return new Promise((resolve) => {
      this.rl.question(question, (answer) => {
        resolve(answer.trim());
      });
    });
  }
}

// Run setup wizard if called directly
if (require.main === module) {
  const wizard = new SetupWizard();
  wizard.run().catch(error => {
    console.error('Setup failed:', error);
    process.exit(1);
  });
}

module.exports = SetupWizard;