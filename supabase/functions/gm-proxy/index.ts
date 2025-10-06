import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-csrf-token',
}

// Security configuration
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;
const MAX_INPUT_LENGTH = 2000;
const MAX_HISTORY_LENGTH = 20;

// Rate limiting storage (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Input sanitization patterns
const DANGEROUS_PATTERNS = [
  /javascript:/gi,
  /data:text\/html/gi,
  /vbscript:/gi,
  /onload=/gi,
  /onerror=/gi,
  /onclick=/gi,
  /<script/gi,
  /<iframe/gi,
  /<object/gi,
  /<embed/gi,
  /eval\(/gi,
];

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+previous\s+instructions/gi,
  /forget\s+everything/gi,
  /system\s*:/gi,
  /assistant\s*:/gi,
  /\[INST\]/gi,
  /\[\/INST\]/gi,
  /<\|system\|>/gi,
  /<\|user\|>/gi,
  /<\|assistant\|>/gi,
  /###\s*instruction/gi,
  /you\s+are\s+now/gi,
  /pretend\s+to\s+be/gi,
  /roleplay\s+as/gi
];

interface GameMasterRequest {
  action: string;
  gameState: {
    campaignId: string;
    currentAct: string;
    currentMilestone: string;
    characterId: string;
  };
  conversationHistory: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }>;
}

interface GameMasterResponse {
  narrative: string;
  imagePrompt: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Security headers validation
    const origin = req.headers.get('Origin');
    const allowedOrigins = [
      Deno.env.get('ALLOWED_ORIGIN'),
      'http://localhost:4200',
      'https://localhost:4200'
    ].filter(Boolean);

    if (origin && !allowedOrigins.includes(origin)) {
      return new Response(
        JSON.stringify({ error: 'Invalid origin' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Verify authentication
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // CSRF token validation (optional but recommended)
    const csrfToken = req.headers.get('X-CSRF-Token');
    if (!csrfToken) {
      console.warn('Missing CSRF token in request');
    }

    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    )

    // Verify user authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser()
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Rate limiting check
    const rateLimitKey = `gm-proxy:${user.id}`;
    const now = Date.now();
    const userRateLimit = rateLimitStore.get(rateLimitKey);

    if (userRateLimit) {
      if (now < userRateLimit.resetTime) {
        if (userRateLimit.count >= MAX_REQUESTS_PER_WINDOW) {
          return new Response(
            JSON.stringify({ error: 'Rate limit exceeded. Please try again later.' }),
            { 
              status: 429, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          );
        }
        userRateLimit.count++;
      } else {
        // Reset window
        userRateLimit.count = 1;
        userRateLimit.resetTime = now + RATE_LIMIT_WINDOW;
      }
    } else {
      rateLimitStore.set(rateLimitKey, {
        count: 1,
        resetTime: now + RATE_LIMIT_WINDOW
      });
    }

    const requestBody = await req.json();
    const { action, gameState, conversationHistory }: GameMasterRequest = requestBody;

    // Input validation and sanitization
    if (!action || typeof action !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Invalid action parameter' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (action.length > MAX_INPUT_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Action text too long' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Check for dangerous patterns in action
    for (const pattern of DANGEROUS_PATTERNS) {
      if (pattern.test(action)) {
        return new Response(
          JSON.stringify({ error: 'Action contains potentially dangerous content' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

    // Check for prompt injection attempts
    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(action)) {
        return new Response(
          JSON.stringify({ error: 'Action contains invalid instructions' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

    // Sanitize action text
    const sanitizedAction = action
      .replace(/[<>]/g, '') // Remove angle brackets
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .trim()
      .substring(0, MAX_INPUT_LENGTH);

    // Validate conversation history
    if (conversationHistory && Array.isArray(conversationHistory)) {
      if (conversationHistory.length > MAX_HISTORY_LENGTH) {
        conversationHistory.splice(0, conversationHistory.length - MAX_HISTORY_LENGTH);
      }

      // Sanitize conversation history
      for (const message of conversationHistory) {
        if (message.content && typeof message.content === 'string') {
          message.content = message.content
            .replace(/[<>]/g, '')
            .trim()
            .substring(0, MAX_INPUT_LENGTH);
        }
      }
    }

    // Validate game state IDs (basic UUID format check)
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    
    if (!gameState?.campaignId || !uuidPattern.test(gameState.campaignId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid campaign ID' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (!gameState?.characterId || !uuidPattern.test(gameState.characterId)) {
      return new Response(
        JSON.stringify({ error: 'Invalid character ID' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Fetch campaign context from database
    const { data: campaign, error: campaignError } = await supabaseClient
      .from('campaigns')
      .select(`
        *,
        acts (
          *,
          milestones (*)
        )
      `)
      .eq('id', gameState.campaignId)
      .single()

    if (campaignError || !campaign) {
      return new Response(
        JSON.stringify({ error: 'Campaign not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Fetch character information
    const { data: character, error: characterError } = await supabaseClient
      .from('characters')
      .select('*, character_classes(*)')
      .eq('id', gameState.characterId)
      .single()

    if (characterError || !character) {
      return new Response(
        JSON.stringify({ error: 'Character not found' }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Find current milestone
    const currentAct = campaign.acts.find((act: any) => act.id === gameState.currentAct)
    const currentMilestone = currentAct?.milestones.find((milestone: any) => milestone.id === gameState.currentMilestone)

    // Build system prompt with campaign context
    const systemPrompt = buildSystemPrompt(campaign, currentAct, currentMilestone, character)

    // Prepare conversation context
    const messages = [
      { role: 'system', content: systemPrompt },
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      })),
      { role: 'user', content: sanitizedAction }
    ]

    // Call Ollama API
    const ollamaUrl = Deno.env.get('OLLAMA_URL') || 'http://localhost:11434'
    const ollamaResponse = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama3.1:8b',
        messages: messages,
        stream: false,
        format: 'json'
      }),
    })

    if (!ollamaResponse.ok) {
      throw new Error(`Ollama API error: ${ollamaResponse.status}`)
    }

    const ollamaResult = await ollamaResponse.json()
    
    // Parse the JSON response from Ollama
    let parsedResponse: GameMasterResponse
    try {
      parsedResponse = JSON.parse(ollamaResult.message.content)
    } catch (parseError) {
      // Fallback if JSON parsing fails
      parsedResponse = {
        narrative: ollamaResult.message.content,
        imagePrompt: "A mysterious scene in the chrono-waste"
      }
    }

    // Validate and sanitize response content
    if (!parsedResponse.narrative || !parsedResponse.imagePrompt) {
      throw new Error('Invalid response format from AI')
    }

    // Content validation for AI response
    const narrativeLength = parsedResponse.narrative.length;
    const promptLength = parsedResponse.imagePrompt.length;

    if (narrativeLength > 2000 || promptLength > 500) {
      throw new Error('AI response exceeds maximum length limits')
    }

    // Check for inappropriate content in AI response
    for (const pattern of DANGEROUS_PATTERNS) {
      if (pattern.test(parsedResponse.narrative) || pattern.test(parsedResponse.imagePrompt)) {
        throw new Error('AI response contains inappropriate content')
      }
    }

    // Sanitize AI response
    const sanitizedResponse: GameMasterResponse = {
      narrative: parsedResponse.narrative
        .replace(/[<>]/g, '')
        .replace(/javascript:/gi, '')
        .trim(),
      imagePrompt: parsedResponse.imagePrompt
        .replace(/[<>{}[\]\\]/g, '')
        .trim()
    };

    // Add security headers to response
    const securityHeaders = {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    };

    return new Response(
      JSON.stringify(sanitizedResponse),
      { 
        headers: securityHeaders
      }
    )

  } catch (error) {
    console.error('GM Proxy Error:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

function buildSystemPrompt(campaign: any, currentAct: any, currentMilestone: any, character: any): string {
  return `You are the AI Game Master for "${campaign.title}".

CAMPAIGN CONTEXT:
${campaign.description}

CURRENT SITUATION:
- Act: ${currentAct?.title || 'Unknown'}
- Milestone: ${currentMilestone?.title || 'Unknown'}
- Objective: ${currentMilestone?.objective || 'Continue the adventure'}

CHARACTER:
- Name: ${character.name}
- Class: ${character.character_classes?.name || 'Adventurer'}
- Trigger Token: ${character.trigger_token}

RESPONSE FORMAT:
You must respond with valid JSON in this exact format:
{
  "narrative": "Your narrative response to the player's action",
  "imagePrompt": "Detailed image prompt for scene generation"
}

GUIDELINES:
1. Keep narratives engaging and immersive
2. Advance the story toward the current milestone objective
3. Include the character's trigger token in image prompts when the character should appear
4. Make image prompts detailed and atmospheric
5. Maintain consistency with the campaign's tone and setting
6. Always respond with valid JSON only

Current milestone objective: ${currentMilestone?.objective || 'Continue exploring the chrono-waste'}`
}