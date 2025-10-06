-- Setup script for hosted Supabase instance
-- Run this in your Supabase SQL Editor

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create character_classes table
CREATE TABLE IF NOT EXISTS public.character_classes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    default_lora_model TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create campaigns table
CREATE TABLE IF NOT EXISTS public.campaigns (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    acts JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create characters table
CREATE TABLE IF NOT EXISTS public.characters (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    class_id UUID REFERENCES public.character_classes(id) ON DELETE RESTRICT NOT NULL,
    trigger_token TEXT NOT NULL,
    lora_model_path TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create campaign_progress table
CREATE TABLE IF NOT EXISTS public.campaign_progress (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE NOT NULL,
    current_act TEXT NOT NULL,
    current_milestone TEXT NOT NULL,
    completed_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_played_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, campaign_id)
);

-- Create game_states table
CREATE TABLE IF NOT EXISTS public.game_states (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    campaign_id UUID REFERENCES public.campaigns(id) ON DELETE CASCADE NOT NULL,
    character_id UUID REFERENCES public.characters(id) ON DELETE CASCADE NOT NULL,
    current_act TEXT NOT NULL,
    current_milestone TEXT NOT NULL,
    conversation_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    last_saved TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, campaign_id, character_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_characters_user_id ON public.characters(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_progress_user_id ON public.campaign_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_progress_campaign_id ON public.campaign_progress(campaign_id);
CREATE INDEX IF NOT EXISTS idx_game_states_user_id ON public.game_states(user_id);
CREATE INDEX IF NOT EXISTS idx_game_states_campaign_id ON public.game_states(campaign_id);
CREATE INDEX IF NOT EXISTS idx_game_states_character_id ON public.game_states(character_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at trigger to profiles
DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email)
    VALUES (NEW.id, NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();
-
- Enable Row Level Security on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.character_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_states ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Character classes policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view character classes" ON public.character_classes
    FOR SELECT USING (auth.role() = 'authenticated');

-- Campaigns policies (read-only for all authenticated users)
CREATE POLICY "Authenticated users can view campaigns" ON public.campaigns
    FOR SELECT USING (auth.role() = 'authenticated');

-- Characters policies
CREATE POLICY "Users can view own characters" ON public.characters
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own characters" ON public.characters
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own characters" ON public.characters
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own characters" ON public.characters
    FOR DELETE USING (auth.uid() = user_id);

-- Campaign progress policies
CREATE POLICY "Users can view own campaign progress" ON public.campaign_progress
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own campaign progress" ON public.campaign_progress
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own campaign progress" ON public.campaign_progress
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own campaign progress" ON public.campaign_progress
    FOR DELETE USING (auth.uid() = user_id);

-- Game states policies
CREATE POLICY "Users can view own game states" ON public.game_states
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own game states" ON public.game_states
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own game states" ON public.game_states
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own game states" ON public.game_states
    FOR DELETE USING (auth.uid() = user_id);
-- 
Insert default character classes
INSERT INTO public.character_classes (id, name, description, default_lora_model) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Warrior', 'A brave fighter skilled in combat and protection', 'warrior_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440002', 'Mage', 'A wielder of arcane magic and ancient knowledge', 'mage_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440003', 'Rogue', 'A stealthy scout skilled in stealth and cunning', 'rogue_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440004', 'Cleric', 'A divine healer blessed with holy powers', 'cleric_lora_v1.safetensors')
ON CONFLICT (id) DO NOTHING;

-- Insert The Chrono-Waste campaign
INSERT INTO public.campaigns (id, title, description, acts) VALUES
    ('550e8400-e29b-41d4-a716-446655440010', 
     'The Chrono-Waste', 
     'A survival and discovery story set in a time-shattered world where fragments of different eras collide.',
     '[
        {
            "id": "act1",
            "title": "Awakening in the Waste",
            "milestones": [
                {
                    "id": "milestone1_1",
                    "title": "First Consciousness",
                    "objective": "Regain awareness and assess immediate surroundings",
                    "description": "The character awakens in a strange landscape where time itself seems broken."
                },
                {
                    "id": "milestone1_2", 
                    "title": "Initial Exploration",
                    "objective": "Explore the immediate area and find basic resources",
                    "description": "Discover the nature of the time-shattered world and find shelter."
                },
                {
                    "id": "milestone1_3",
                    "title": "First Contact",
                    "objective": "Encounter other survivors or entities in the waste",
                    "description": "Make contact with others who might explain the situation."
                }
            ]
        },
        {
            "id": "act2", 
            "title": "Understanding the Fracture",
            "milestones": [
                {
                    "id": "milestone2_1",
                    "title": "Temporal Anomalies",
                    "objective": "Investigate the time distortions affecting the world",
                    "description": "Learn about the catastrophic event that shattered time."
                },
                {
                    "id": "milestone2_2",
                    "title": "Gathering Allies",
                    "objective": "Form alliances with other survivors",
                    "description": "Build relationships and gather a group of companions."
                },
                {
                    "id": "milestone2_3",
                    "title": "The Source",
                    "objective": "Discover the origin of the temporal catastrophe",
                    "description": "Uncover clues about what caused the time fracture."
                }
            ]
        },
        {
            "id": "act3",
            "title": "Restoration or Acceptance", 
            "milestones": [
                {
                    "id": "milestone3_1",
                    "title": "The Choice",
                    "objective": "Decide whether to attempt restoration or adapt to the new reality",
                    "description": "Face the ultimate decision about the fate of the fractured world."
                },
                {
                    "id": "milestone3_2",
                    "title": "Final Confrontation",
                    "objective": "Face the final challenge based on your choice",
                    "description": "Confront the consequences of your decision."
                },
                {
                    "id": "milestone3_3",
                    "title": "New Beginning",
                    "objective": "Establish the new order of the world",
                    "description": "Create a new future based on your actions and choices."
                }
            ]
        }
     ]'::jsonb
    )
ON CONFLICT (id) DO NOTHING;