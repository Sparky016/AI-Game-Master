# AI Service Integration - Supabase Edge Functions

This directory contains Supabase Edge Functions that provide AI service integration for the AI Game Master application.

## Functions

### GM Proxy (`gm-proxy`)

Handles communication with the Ollama AI service to generate narrative responses from the Game Master.

**Endpoint**: `/functions/v1/gm-proxy`

**Request Format**:
```json
{
  "action": "Player action text",
  "gameState": {
    "campaignId": "campaign-uuid",
    "currentAct": "act-uuid", 
    "currentMilestone": "milestone-uuid",
    "characterId": "character-uuid"
  },
  "conversationHistory": [
    {
      "role": "user|assistant",
      "content": "Message content",
      "timestamp": "ISO timestamp"
    }
  ]
}
```

**Response Format**:
```json
{
  "narrative": "AI-generated narrative response",
  "imagePrompt": "Detailed prompt for image generation"
}
```

**Features**:
- Fetches campaign and character context from database
- Builds dynamic system prompts with campaign information
- Manages conversation history for context continuity
- Validates and parses JSON responses from Ollama
- Implements proper error handling and authentication

### Image Proxy (`image-proxy`)

Handles communication with ComfyUI to generate scene images based on narrative prompts.

**Endpoint**: `/functions/v1/image-proxy`

**Request Format**:
```json
{
  "imagePrompt": "Detailed scene description",
  "characterId": "character-uuid" // Optional
}
```

**Response Format**:
```json
{
  "imageUrl": "http://comfyui-server/view?filename=generated-image.png"
}
```

**Features**:
- Supports both character-specific and default workflows
- Automatically loads character LoRA models when character is specified
- Implements polling mechanism for ComfyUI completion
- Handles workflow customization based on prompts
- Provides timeout and error handling

## Environment Variables

The following environment variables must be configured:

- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `OLLAMA_URL`: URL of your Ollama server (default: http://localhost:11434)
- `COMFYUI_URL`: URL of your ComfyUI server (default: http://localhost:8188)

## Deployment

Deploy the functions using the Supabase CLI:

```bash
# Deploy GM Proxy
supabase functions deploy gm-proxy

# Deploy Image Proxy  
supabase functions deploy image-proxy

# Deploy both functions
supabase functions deploy
```

## Testing

### Manual Testing

Test the GM Proxy function:
```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/gm-proxy' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "action": "I look around",
    "gameState": {
      "campaignId": "test-campaign",
      "currentAct": "test-act",
      "currentMilestone": "test-milestone", 
      "characterId": "test-character"
    },
    "conversationHistory": []
  }'
```

Test the Image Proxy function:
```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/image-proxy' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "imagePrompt": "A mysterious forest scene with ancient ruins"
  }'
```

### Automated Testing

Run the test suite (requires Deno):
```bash
# Run all tests
deno run --allow-net --allow-env --allow-read supabase/functions/_tests/run-tests.ts

# Run individual test files
deno test supabase/functions/_tests/gm-proxy.test.ts --allow-net --allow-env --allow-read
deno test supabase/functions/_tests/image-proxy.test.ts --allow-net --allow-env --allow-read
```

## Architecture

### GM Proxy Flow
1. Receives player action and game state
2. Validates authentication via Supabase
3. Fetches campaign and character data from database
4. Builds system prompt with campaign context
5. Sends request to Ollama with conversation history
6. Parses and validates JSON response
7. Returns narrative and image prompt

### Image Proxy Flow
1. Receives image prompt and optional character ID
2. Validates authentication via Supabase
3. Selects appropriate ComfyUI workflow (character-specific or default)
4. Fetches character data if character ID provided
5. Updates workflow with prompt and character information
6. Queues generation request with ComfyUI
7. Polls for completion and returns image URL

## Error Handling

Both functions implement comprehensive error handling:

- **Authentication Errors**: Returns 401 for missing/invalid auth
- **Database Errors**: Returns 404 for missing campaigns/characters
- **AI Service Errors**: Returns 500 with error details
- **Timeout Handling**: Implements appropriate timeouts for AI operations
- **CORS Support**: Handles preflight requests properly

## Security

- All requests require valid Supabase authentication
- Input validation and sanitization
- Proper error message handling (no sensitive data exposure)
- Rate limiting should be implemented at the Supabase level
- AI service endpoints should be secured and not publicly accessible

## Performance Considerations

- **GM Proxy**: Typically responds within 5-15 seconds
- **Image Proxy**: Can take 30-60 seconds depending on complexity
- **Caching**: Consider implementing response caching for repeated requests
- **Connection Pooling**: Supabase handles database connection pooling
- **Resource Limits**: Monitor function execution time and memory usage

## Troubleshooting

### Common Issues

1. **Ollama Connection Failed**
   - Verify OLLAMA_URL environment variable
   - Ensure Ollama server is running and accessible
   - Check model availability (llama3.1:8b)

2. **ComfyUI Generation Timeout**
   - Verify COMFYUI_URL environment variable
   - Check ComfyUI server status and queue
   - Ensure required models and workflows are loaded

3. **Database Connection Issues**
   - Verify Supabase credentials
   - Check database schema and table existence
   - Ensure RLS policies allow function access

4. **Authentication Failures**
   - Verify client is sending proper Authorization header
   - Check Supabase project configuration
   - Ensure user has proper permissions

### Debugging

Enable detailed logging by checking the Supabase function logs:
```bash
supabase functions logs gm-proxy
supabase functions logs image-proxy
```

Monitor function performance and errors in the Supabase dashboard under Functions > Logs.