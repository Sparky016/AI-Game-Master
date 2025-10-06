-- Insert default character classes
INSERT INTO public.character_classes (id, name, description, default_lora_model) VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Warrior', 'A brave fighter skilled in combat and protection', 'warrior_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440002', 'Mage', 'A wielder of arcane magic and ancient knowledge', 'mage_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440003', 'Rogue', 'A stealthy scout skilled in stealth and cunning', 'rogue_lora_v1.safetensors'),
    ('550e8400-e29b-41d4-a716-446655440004', 'Cleric', 'A divine healer blessed with holy powers', 'cleric_lora_v1.safetensors');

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
    );