# Supabase Backend Setup

This directory contains the Supabase configuration and database schema for the AI Game Master application.

## Prerequisites

1. Install Supabase CLI:
   ```bash
   npm install -g @supabase/cli
   ```

2. Install Docker Desktop (required for local development)

## Local Development Setup

1. Initialize Supabase in the project root:
   ```bash
   supabase init
   ```

2. Start the local Supabase instance:
   ```bash
   supabase start
   ```

3. The local Supabase instance will be available at:
   - API URL: http://localhost:54321
   - Database URL: postgresql://postgres:postgres@localhost:54322/postgres
   - Studio URL: http://localhost:54323

## Database Schema

The database schema includes the following tables:

### Core Tables
- `profiles` - User profile information (extends auth.users)
- `character_classes` - Available character classes with LoRA model assignments
- `campaigns` - Campaign definitions with acts and milestones
- `characters` - User-created characters
- `campaign_progress` - User progress tracking for campaigns
- `game_states` - Current game state and conversation history

### Relationships
- `characters` → `profiles` (user_id)
- `characters` → `character_classes` (class_id)
- `campaign_progress` → `profiles` (user_id)
- `campaign_progress` → `campaigns` (campaign_id)
- `game_states` → `profiles` (user_id)
- `game_states` → `campaigns` (campaign_id)
- `game_states` → `characters` (character_id)

## Security

Row Level Security (RLS) is enabled on all tables with the following policies:

- Users can only access their own data (profiles, characters, campaign_progress, game_states)
- Character classes and campaigns are read-only for all authenticated users
- All operations require authentication

## Migrations

Database migrations are located in the `migrations/` directory:

1. `001_initial_schema.sql` - Creates all tables and indexes
2. `002_rls_policies.sql` - Sets up Row Level Security policies
3. `003_seed_data.sql` - Inserts default character classes and campaigns

## Edge Functions

- `auth-trigger` - Automatically creates user profiles when new users sign up

## Production Deployment

1. Create a new Supabase project at https://supabase.com
2. Link your local project:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
3. Push migrations to production:
   ```bash
   supabase db push
   ```
4. Deploy edge functions:
   ```bash
   supabase functions deploy
   ```

## Environment Variables

For production deployment, set the following environment variables in your Angular application:

- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_ANON_KEY` - Your Supabase anonymous key

## Database Webhooks

Configure the auth trigger webhook in your Supabase dashboard:
- Event: `auth.users` INSERT
- Function: `auth-trigger`