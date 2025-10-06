import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock environment variables
Deno.env.set('SUPABASE_URL', 'http://localhost:54321')
Deno.env.set('SUPABASE_ANON_KEY', 'test-anon-key')
Deno.env.set('OLLAMA_URL', 'http://localhost:11434')

// Mock fetch for Ollama API
const originalFetch = globalThis.fetch
let mockOllamaResponse: any = null

globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  
  if (url.includes('/api/chat')) {
    return new Response(JSON.stringify(mockOllamaResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }
  
  // For other requests, use original fetch
  return originalFetch(input, init)
}

Deno.test("GM Proxy - Valid request processing", async () => {
  // Mock Ollama response
  mockOllamaResponse = {
    message: {
      content: JSON.stringify({
        narrative: "You find yourself in a desolate wasteland.",
        imagePrompt: "A post-apocalyptic landscape with time distortions"
      })
    }
  }

  const requestBody = {
    action: "I look around",
    gameState: {
      campaignId: "chrono-waste",
      currentAct: "act-1",
      currentMilestone: "milestone-1",
      characterId: "char-1"
    },
    conversationHistory: []
  }

  const request = new Request('http://localhost:8000/gm-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  // Import and test the function
  const { default: handler } = await import('../gm-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  assertExists(responseData.narrative)
  assertExists(responseData.imagePrompt)
  assertEquals(responseData.narrative, "You find yourself in a desolate wasteland.")
})

Deno.test("GM Proxy - Missing authorization header", async () => {
  const requestBody = {
    action: "test",
    gameState: {
      campaignId: "test",
      currentAct: "test",
      currentMilestone: "test",
      characterId: "test"
    },
    conversationHistory: []
  }

  const request = new Request('http://localhost:8000/gm-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../gm-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 401)
  
  const responseData = await response.json()
  assertEquals(responseData.error, 'Missing authorization header')
})

Deno.test("GM Proxy - CORS preflight request", async () => {
  const request = new Request('http://localhost:8000/gm-proxy', {
    method: 'OPTIONS'
  })

  const { default: handler } = await import('../gm-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
})

Deno.test("GM Proxy - Invalid JSON response from Ollama", async () => {
  // Mock invalid Ollama response
  mockOllamaResponse = {
    message: {
      content: "Invalid JSON response"
    }
  }

  const requestBody = {
    action: "test action",
    gameState: {
      campaignId: "test",
      currentAct: "test",
      currentMilestone: "test",
      characterId: "test"
    },
    conversationHistory: []
  }

  const request = new Request('http://localhost:8000/gm-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../gm-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  // Should fallback to using the raw content
  assertEquals(responseData.narrative, "Invalid JSON response")
  assertEquals(responseData.imagePrompt, "A mysterious scene in the chrono-waste")
})

Deno.test("GM Proxy - Conversation history handling", async () => {
  mockOllamaResponse = {
    message: {
      content: JSON.stringify({
        narrative: "Continuing the story based on history.",
        imagePrompt: "A scene that builds on previous events"
      })
    }
  }

  const requestBody = {
    action: "I continue exploring",
    gameState: {
      campaignId: "chrono-waste",
      currentAct: "act-1",
      currentMilestone: "milestone-1",
      characterId: "char-1"
    },
    conversationHistory: [
      {
        role: "user" as const,
        content: "I look around",
        timestamp: "2024-01-01T00:00:00Z"
      },
      {
        role: "assistant" as const,
        content: "You see ruins",
        timestamp: "2024-01-01T00:01:00Z"
      }
    ]
  }

  const request = new Request('http://localhost:8000/gm-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../gm-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  assertExists(responseData.narrative)
  assertExists(responseData.imagePrompt)
})

// Restore original fetch after tests
Deno.test("Cleanup", () => {
  globalThis.fetch = originalFetch
})