-- Enable Row Level Security on all tables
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