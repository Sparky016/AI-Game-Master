import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthTestService {

  constructor(private supabaseService: SupabaseService) {}

  /**
   * Test Supabase connection
   */
  async testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
    try {
      // Test basic connection
      const { data, error } = await this.supabaseService.client
        .from('profiles')
        .select('count')
        .limit(1);

      if (error) {
        return {
          success: false,
          message: `Supabase connection failed: ${error.message}`
        };
      }

      return {
        success: true,
        message: 'Supabase connection successful'
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Supabase connection error: ${error.message || error}`
      };
    }
  }

  /**
   * Test authentication endpoints
   */
  async testAuthEndpoints(): Promise<{ success: boolean; message: string }> {
    try {
      // Test getting current session (should not throw error even if no session)
      const { data: session, error } = await this.supabaseService.client.auth.getSession();
      
      if (error) {
        return {
          success: false,
          message: `Auth endpoint test failed: ${error.message}`
        };
      }

      return {
        success: true,
        message: `Auth endpoints accessible. Current session: ${session.session ? 'Active' : 'None'}`
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Auth endpoint error: ${error.message || error}`
      };
    }
  }

  /**
   * Test signup endpoint (without actually creating a user)
   */
  async testSignupEndpoint(): Promise<{ success: boolean; message: string }> {
    try {
      // Test with invalid data to check if endpoint is accessible
      // This should return a validation error, not a network error
      const { error } = await this.supabaseService.client.auth.signUp({
        email: '', // Invalid email to trigger validation error
        password: ''
      });

      if (error) {
        // If we get a validation error, it means the endpoint is accessible
        if (error.message.includes('email') || error.message.includes('password')) {
          return {
            success: true,
            message: 'Signup endpoint accessible (validation error as expected)'
          };
        }
        
        return {
          success: false,
          message: `Signup endpoint error: ${error.message}`
        };
      }

      return {
        success: true,
        message: 'Signup endpoint accessible'
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Signup endpoint network error: ${error.message || error}`
      };
    }
  }

  /**
   * Run all authentication tests
   */
  async runAllTests(): Promise<void> {
    if (!environment.logging.enableConsole) return;

    console.group('🧪 Authentication Tests');

    // Test Supabase connection
    const connectionTest = await this.testSupabaseConnection();
    console.log(connectionTest.success ? '✅' : '❌', 'Connection:', connectionTest.message);

    // Test auth endpoints
    const authTest = await this.testAuthEndpoints();
    console.log(authTest.success ? '✅' : '❌', 'Auth Endpoints:', authTest.message);

    // Test signup endpoint
    const signupTest = await this.testSignupEndpoint();
    console.log(signupTest.success ? '✅' : '❌', 'Signup Endpoint:', signupTest.message);

    console.groupEnd();

    // Show recommendations if tests fail
    if (!connectionTest.success || !authTest.success || !signupTest.success) {
      console.group('💡 Troubleshooting Recommendations');
      
      if (!connectionTest.success) {
        console.log('• Check Supabase URL and API key in environment configuration');
        console.log('• Ensure Supabase service is running (if using local instance)');
      }
      
      if (!authTest.success || !signupTest.success) {
        console.log('• Check Content Security Policy allows Supabase URLs');
        console.log('• Verify network connectivity to Supabase');
        console.log('• Check browser console for CSP violations');
      }
      
      console.groupEnd();
    }
  }
}