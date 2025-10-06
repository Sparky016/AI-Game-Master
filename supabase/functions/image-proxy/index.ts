import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-csrf-token',
}

// Security configuration
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 5; // Stricter limit for image generation
const MAX_PROMPT_LENGTH = 500;

// Rate limiting storage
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

// Inappropriate content patterns for image prompts
const INAPPROPRIATE_IMAGE_PATTERNS = [
  /\b(nude|naked|sex|sexual|porn|adult|explicit|intimate)\b/gi,
  /\b(violence|blood|gore|death|kill|murder|weapon|gun|knife)\b/gi,
  /\b(hate|racist|discrimination|bigot|slur)\b/gi,
];

interface ImageGenerationRequest {
  imagePrompt: string;
  characterId?: string;
}

interface ImageGenerationResponse {
  imageUrl: string;
}

interface ComfyUIWorkflow {
  [key: string]: any;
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

    // CSRF token validation
    const csrfToken = req.headers.get('X-CSRF-Token');
    if (!csrfToken) {
      console.warn('Missing CSRF token in image generation request');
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
    const rateLimitKey = `image-proxy:${user.id}`;
    const now = Date.now();
    const userRateLimit = rateLimitStore.get(rateLimitKey);

    if (userRateLimit) {
      if (now < userRateLimit.resetTime) {
        if (userRateLimit.count >= MAX_REQUESTS_PER_WINDOW) {
          return new Response(
            JSON.stringify({ error: 'Rate limit exceeded for image generation. Please try again later.' }),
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
    const { imagePrompt, characterId }: ImageGenerationRequest = requestBody;

    // Input validation and sanitization
    if (!imagePrompt || typeof imagePrompt !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Invalid image prompt parameter' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (imagePrompt.length > MAX_PROMPT_LENGTH) {
      return new Response(
        JSON.stringify({ error: 'Image prompt too long' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Check for dangerous patterns in prompt
    for (const pattern of DANGEROUS_PATTERNS) {
      if (pattern.test(imagePrompt)) {
        return new Response(
          JSON.stringify({ error: 'Image prompt contains potentially dangerous content' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

    // Check for inappropriate content in image prompt
    for (const pattern of INAPPROPRIATE_IMAGE_PATTERNS) {
      if (pattern.test(imagePrompt)) {
        return new Response(
          JSON.stringify({ error: 'Image prompt contains inappropriate content' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

    // Sanitize image prompt
    const sanitizedPrompt = imagePrompt
      .replace(/[<>{}[\]\\]/g, '') // Remove special characters that could break workflows
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .trim()
      .substring(0, MAX_PROMPT_LENGTH);

    // Validate character ID if provided
    if (characterId) {
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidPattern.test(characterId)) {
        return new Response(
          JSON.stringify({ error: 'Invalid character ID format' }),
          { 
            status: 400, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }
    }

    let workflow: ComfyUIWorkflow
    let character = null

    // If characterId is provided, fetch character data and use character-specific workflow
    if (characterId) {
      const { data: characterData, error: characterError } = await supabaseClient
        .from('characters')
        .select('*, character_classes(*)')
        .eq('id', characterId)
        .single()

      if (characterError) {
        console.warn('Character not found, using default workflow:', characterError)
        workflow = getDefaultWorkflow()
      } else {
        character = characterData
        workflow = getCharacterWorkflow(character)
      }
    } else {
      workflow = getDefaultWorkflow()
    }

    // Update workflow with the sanitized image prompt
    updateWorkflowPrompt(workflow, sanitizedPrompt, character)

    // Call ComfyUI API
    const comfyUIUrl = Deno.env.get('COMFYUI_URL') || 'http://localhost:8188'
    
    // Queue the prompt
    const queueResponse = await fetch(`${comfyUIUrl}/prompt`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: workflow,
        client_id: `supabase-${Date.now()}`
      }),
    })

    if (!queueResponse.ok) {
      throw new Error(`ComfyUI queue error: ${queueResponse.status}`)
    }

    const queueResult = await queueResponse.json()
    const promptId = queueResult.prompt_id

    // Poll for completion
    const imageUrl = await pollForCompletion(comfyUIUrl, promptId)

    // Validate the generated image URL
    if (!imageUrl || typeof imageUrl !== 'string') {
      throw new Error('Invalid image URL generated');
    }

    // Ensure the image URL is from the expected ComfyUI server
    const comfyUIUrl = Deno.env.get('COMFYUI_URL') || 'http://localhost:8188';
    if (!imageUrl.startsWith(comfyUIUrl)) {
      throw new Error('Invalid image URL source');
    }

    const response: ImageGenerationResponse = {
      imageUrl: imageUrl
    }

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
      JSON.stringify(response),
      { 
        headers: securityHeaders
      }
    )

  } catch (error) {
    console.error('Image Proxy Error:', error)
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

function getDefaultWorkflow(): ComfyUIWorkflow {
  return {
    "1": {
      "inputs": {
        "text": "A detailed scene in the chrono-waste, post-apocalyptic landscape with time distortions",
        "clip": ["4", 1]
      },
      "class_type": "CLIPTextEncode"
    },
    "2": {
      "inputs": {
        "text": "blurry, low quality, distorted, ugly, bad anatomy",
        "clip": ["4", 1]
      },
      "class_type": "CLIPTextEncode"
    },
    "3": {
      "inputs": {
        "seed": Math.floor(Math.random() * 1000000),
        "steps": 20,
        "cfg": 7.0,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0,
        "model": ["4", 0],
        "positive": ["1", 0],
        "negative": ["2", 0],
        "latent_image": ["5", 0]
      },
      "class_type": "KSampler"
    },
    "4": {
      "inputs": {
        "ckpt_name": "sd_xl_base_1.0.safetensors"
      },
      "class_type": "CheckpointLoaderSimple"
    },
    "5": {
      "inputs": {
        "width": 1024,
        "height": 1024,
        "batch_size": 1
      },
      "class_type": "EmptyLatentImage"
    },
    "6": {
      "inputs": {
        "samples": ["3", 0],
        "vae": ["4", 2]
      },
      "class_type": "VAEDecode"
    },
    "7": {
      "inputs": {
        "filename_prefix": "chrono_scene",
        "images": ["6", 0]
      },
      "class_type": "SaveImage"
    }
  }
}

function getCharacterWorkflow(character: any): ComfyUIWorkflow {
  return {
    "1": {
      "inputs": {
        "text": `A detailed scene featuring ${character.trigger_token}, ${character.character_classes?.name || 'adventurer'} in the chrono-waste`,
        "clip": ["4", 1]
      },
      "class_type": "CLIPTextEncode"
    },
    "2": {
      "inputs": {
        "text": "blurry, low quality, distorted, ugly, bad anatomy",
        "clip": ["4", 1]
      },
      "class_type": "CLIPTextEncode"
    },
    "3": {
      "inputs": {
        "seed": Math.floor(Math.random() * 1000000),
        "steps": 25,
        "cfg": 7.5,
        "sampler_name": "euler",
        "scheduler": "normal",
        "denoise": 1.0,
        "model": ["8", 0],
        "positive": ["1", 0],
        "negative": ["2", 0],
        "latent_image": ["5", 0]
      },
      "class_type": "KSampler"
    },
    "4": {
      "inputs": {
        "ckpt_name": "sd_xl_base_1.0.safetensors"
      },
      "class_type": "CheckpointLoaderSimple"
    },
    "5": {
      "inputs": {
        "width": 1024,
        "height": 1024,
        "batch_size": 1
      },
      "class_type": "EmptyLatentImage"
    },
    "6": {
      "inputs": {
        "samples": ["3", 0],
        "vae": ["4", 2]
      },
      "class_type": "VAEDecode"
    },
    "7": {
      "inputs": {
        "filename_prefix": `character_${character.name}`,
        "images": ["6", 0]
      },
      "class_type": "SaveImage"
    },
    "8": {
      "inputs": {
        "model": ["4", 0],
        "lora_name": character.lora_model_path || "default_character.safetensors",
        "strength_model": 0.8,
        "strength_clip": 0.8
      },
      "class_type": "LoraLoader"
    }
  }
}

function updateWorkflowPrompt(workflow: ComfyUIWorkflow, prompt: string, character: any) {
  // Update the positive prompt with the provided image prompt
  if (character) {
    workflow["1"].inputs.text = `${prompt}, featuring ${character.trigger_token}, detailed, high quality, cinematic lighting`
  } else {
    workflow["1"].inputs.text = `${prompt}, detailed, high quality, cinematic lighting`
  }
}

async function pollForCompletion(comfyUIUrl: string, promptId: string): Promise<string> {
  const maxAttempts = 60 // 5 minutes with 5-second intervals
  let attempts = 0

  while (attempts < maxAttempts) {
    try {
      const historyResponse = await fetch(`${comfyUIUrl}/history/${promptId}`)
      
      if (historyResponse.ok) {
        const history = await historyResponse.json()
        
        if (history[promptId] && history[promptId].status?.completed) {
          // Find the SaveImage node output
          const outputs = history[promptId].outputs
          for (const nodeId in outputs) {
            if (outputs[nodeId].images && outputs[nodeId].images.length > 0) {
              const image = outputs[nodeId].images[0]
              return `${comfyUIUrl}/view?filename=${image.filename}&subfolder=${image.subfolder || ''}&type=${image.type || 'output'}`
            }
          }
        }
      }
      
      // Wait 5 seconds before next poll
      await new Promise(resolve => setTimeout(resolve, 5000))
      attempts++
      
    } catch (error) {
      console.error('Polling error:', error)
      attempts++
      await new Promise(resolve => setTimeout(resolve, 5000))
    }
  }
  
  throw new Error('Image generation timeout')
}