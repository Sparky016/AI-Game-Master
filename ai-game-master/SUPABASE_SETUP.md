# Supabase Database Setup

Your application is trying to connect to a hosted Supabase instance, but the database schema hasn't been set up yet. Follow these steps to resolve the issues:

## Issues Found:
1. ❌ Missing `profiles` table in Supabase
2. ❌ Anonymous sign-ins are disabled
3. ❌ Database schema not applied

## Quick Fix Steps:

### 1. Apply Database Schema

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Navigate to your project: `cimpdrkcytkizsvnlkok`
3. Go to **SQL Editor** in the left sidebar
4. Copy and paste the entire contents of `scripts/setup-supabase.sql`
5. Click **Run** to execute the script

### 2. Enable Anonymous Sign-ins (Optional)

If you want to allow anonymous sign-ins for testing:

1. In your Supabase Dashboard, go to **Authentication** → **Settings**
2. Scroll down to **User Signups**
3. Toggle **Enable anonymous sign-ins** to ON

### 3. Verify Setup

After running the SQL script, you should see these tables in your database:
- `profiles`
- `character_classes`
- `campaigns`
- `characters`
- `campaign_progress`
- `game_states`

### 4. Test the Application

1. Restart your Angular development server
2. Try to register a new user
3. The console errors should be resolved

## Alternative: Use Local Supabase

If you prefer to use a local Supabase instance:

1. Install Supabase CLI: `npm install -g supabase`
2. Run `supabase start` in the project root
3. Update `src/environments/environment.ts` with local URLs:
   ```typescript
   supabase: {
     url: 'http://localhost:54321',
     anonKey: 'your-local-anon-key'
   }
   ```

## Troubleshooting

If you still see errors after setup:

1. Check that all tables exist in your Supabase dashboard
2. Verify RLS policies are enabled
3. Ensure your API keys are correct
4. Check browser console for specific error messages

## Need Help?

If you encounter issues:
1. Check the Supabase logs in your dashboard
2. Verify your environment configuration
3. Ensure your Supabase project is active and not paused