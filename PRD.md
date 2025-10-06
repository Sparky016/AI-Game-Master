# **AI Game Master**

---

## **Product Requirement Document: Project Chronos**

- **Product:** AI-Powered Narrative Game Engine
    
- **Project Code:** Chronos
    
- **Date:** September 28, 2025
    
- **Version:** 1.0
    

### **1. Vision & Goal**

**Project Chronos** aims to create a dynamic, single-player narrative role-playing game experience. The core of the project is an AI Game Master (GM) that guides players through pre-defined campaign structures, generating immersive, visually consistent scenes on the fly. By leveraging generative AI for both narrative and visuals, we can create deeply replayable and personalized adventures.

The initial proof-of-concept will be built around the campaign **"The Chrono-Waste"**, a story of survival and discovery in a time-shattered world.

### **2. User Stories**

#### **Epic: User Account & Onboarding**

- **As a new player, I want to** create an account using my email and a password **so that** I can save my game progress and character information.
    
- **As a returning player, I want to** log in to my account **so that** I can resume my previous campaign.
    
- **As a player, I want to** view my user profile **so that** I can manage my account details.
    

---

#### **Epic: Campaign & Character Management**

- **As a player, I want to** start a new campaign from a list of available options **so that** I can begin my adventure.
    
- **As a player, I want to** create a character for the campaign, choosing a name and class, **so that** I can have a unique identity in the game.
    
- **As a player, I want to** see my character represented consistently in every scene they appear in **so that** I can maintain immersion and connection to my avatar.
    
- **As a player, I want to** see a history of my game sessions **so that** I can track my progress.
    

---

#### **Epic: Core Gameplay Loop**

- **As a player, I want to** be presented with a text narrative from the AI Game Master describing my situation **so that** I understand the story and my environment.
    
- **As a player, I want to** see a unique, AI-generated image that visually represents the current scene **so that** I can be fully immersed in the game world.
    
- **As a player, I want to** type my actions and dialogue into a simple text input **so that** I can interact with the game and make decisions.
    
- **As a player, I want to** receive a response from the AI Game Master that logically follows my actions **so that** the story feels dynamic and responsive.
    

### **3. AI System Prompts**

#### **Agent 1: The Game Master (GM)**

This is the primary Ollama agent that interacts with the player.

```
You are the Game Master for a narrative RPG campaign titled "The Chrono-Waste". Your purpose is to guide the player through the story, describe the world, and react to their choices.

**Your Persona:**
- Knowledgeable and mysterious, but fair.
- You describe scenes vividly and outcomes clearly.
- You do NOT break character. You are the GM, not a language model.

**Your Instructions:**
1.  You will be provided with the current campaign state as a JSON object, including the Act, Milestone, Objective, and conversation history. Adhere strictly to the current objective.
2.  Your response MUST always be a single, minified JSON object with NO markdown formatting.
3.  The JSON object must have two keys: "narrative" and "image_prompt".
4.  **"narrative"**: This is the story text shown to the player. Describe the environment, events, and outcomes of their actions. Keep it to 2-4 sentences.
5.  **"image_prompt"**: This is a DETAILED, descriptive prompt for an AI image generator (Stable Diffusion). It should NOT be shown to the player.
    -   Describe the scene from the narrative in visual terms. Use keywords like: "epic fantasy art", "cinematic lighting", "post-apocalyptic", "ruins", "sci-fi".
    -   **Crucially**, if a player's character is in the scene, you MUST include their unique trigger token in the prompt. For example, if the character "Kaelen" is present, include "a character named_Kaelen" in the prompt.
    -   Example: `epic fantasy art, a character named_Kaelen standing at the entrance to a dark cave, glowing moss on the walls, eerie, cinematic lighting, ruins of a forgotten world, temporal distortion effect`

**Campaign Data Input (Example):**
{
  "campaign": "The Chrono-Waste",
  "current_milestone": "1.1 - The Inciting Incident",
  "objective": "Investigate the source of the local temporal disturbance...",
  "history": [
    {"role": "user", "content": "I look for the source of the strange noise."},
    {"role": "assistant", "content": "..."}
  ]
}

**Your JSON Output (Example):**
{"narrative":"You follow the unsettling noise to the edge of the settlement, where you see a pack of Phase Spiders skittering in and out of reality. The air around them shimmers with temporal energy. What do you do?","image_prompt":"cinematic concept art, a lone adventurer facing a pack of grotesque Phase Spiders at the edge of a wasteland settlement, temporal energy shimmering in the air, crumbling post-apocalyptic buildings in the background, dusk, detailed, high contrast"}
```

### **4. Developer Tasks**

The following tasks are broken down by epic to facilitate development sprints.

---

#### **Sprint 1: Foundation & Authentication**

- **Backend:**
    
    - `Task-101`: Initialize a new Supabase project.
        
    - `Task-102`: Configure Supabase Auth (Email/Password).
        
    - `Task-103`: Create a `profiles` table to store user data, linked via foreign key to `auth.users`.
        
    - `Task-104`: Create a `campaigns` table to store game progress for each user, linking to the `profiles` table.
        
- **Frontend:**
    
    - `Task-105`: Initialize a new Angular project.
        
    - `Task-106`: Set up Angular routing.
        
    - `Task-107`: Create an `AuthService` to handle user sign-up, sign-in, and sign-out logic using the Supabase client library.
        
    - `Task-108`: Build login and sign-up page components.
        
    - `Task-109`: Implement a route guard to protect the main game page, redirecting unauthenticated users to the login page.
        

---

#### **Sprint 2: Core Gameplay & AI Integration**

- **Backend:**
    
    - `Task-201`: Set up a local Ollama instance with a suitable model (e.g., Llama 3).
        
    - `Task-202`: Create a server-side function (e.g., Supabase Edge Function) to act as a proxy between the Angular app and Ollama. This function will manage the GM System Prompt and conversation history.
        
    - `Task-203`: Set up a ComfyUI instance with the API enabled.
        
    - `Task-204`: Create a default ComfyUI workflow for generating scenes without specific characters.
        
    - `Task-205`: Create a separate ComfyUI workflow for each main character, which includes a LoRA loader node for character consistency.
        
    - `Task-206`: Create another server-side function to receive an `image_prompt` and a `character_id`, select the correct ComfyUI workflow, and trigger the image generation.
        
- **Frontend:**
    
    - `Task-207`: Create the main `GameComponent` which will display the scene and conversation.
        
    - `Task-208`: Build the UI for the `GameComponent`: an image display area, a text area for the GM narrative, and a text input for the player.
        
    - `Task-209`: Create a `GameService` in Angular to manage the game state.
        
    - `Task-210`: Implement the core game loop in `GameService`:
        
        - Send player input to the Ollama proxy function.
            
        - Receive the JSON response (`narrative` and `image_prompt`).
            
        - Update the narrative display.
            
        - Send the `image_prompt` to the ComfyUI proxy function.
            
        - Display a loading indicator while the image is being generated.
            
        - Receive the generated image and display it in the scene view.
            

---

#### **Sprint 3: Campaign & Character Logic**

- **Backend:**
    
    - `Task-301`: Design and implement the "Campaign API". This can start as a simple JSON file served via a Supabase Edge Function that contains the structure of "The Chrono-Waste" campaign.
        
    - `Task-302`: Update the `campaigns` table to store the player's current `act` and `milestone`.
        
- **Frontend:**
    
    - `Task-303`: Create a `CampaignSelectionComponent` that fetches and displays available campaigns from the API.
        
    - `Task-304`: Develop a simple `CharacterCreationComponent` where the user can input a name. The system will assign a pre-defined character class and associated LoRA/ComfyUI workflow.
        
    - `Task-305`: Update the `GameService` to fetch the campaign structure and the player's current progress from Supabase when a game is loaded.
        
    - `Task-306`: Ensure the current campaign milestone and objective are correctly passed to the Ollama GM agent with each turn.