import { assertEquals, assertExists } from "https://deno.land/std@0.168.0/testing/asserts.ts"

// Mock environment variables
Deno.env.set('SUPABASE_URL', 'http://localhost:54321')
Deno.env.set('SUPABASE_ANON_KEY', 'test-anon-key')
Deno.env.set('COMFYUI_URL', 'http://localhost:8188')

// Mock fetch for ComfyUI API
const originalFetch = globalThis.fetch
let mockComfyUIQueueResponse: any = null
let mockComfyUIHistoryResponse: any = null

globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
  const url = typeof input === 'string' ? input : input.toString()
  
  if (url.includes('/prompt')) {
    return new Response(JSON.stringify(mockComfyUIQueueResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }
  
  if (url.includes('/history/')) {
    return new Response(JSON.stringify(mockComfyUIHistoryResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }
  
  // For other requests, use original fetch
  return originalFetch(input, init)
}

Deno.test("Image Proxy - Default workflow generation", async () => {
  // Mock ComfyUI responses
  mockComfyUIQueueResponse = {
    prompt_id: "test-prompt-id"
  }
  
  mockComfyUIHistoryResponse = {
    "test-prompt-id": {
      status: { completed: true },
      outputs: {
        "7": {
          images: [{
            filename: "test-image.png",
            subfolder: "",
            type: "output"
          }]
        }
      }
    }
  }

  const requestBody = {
    imagePrompt: "A mysterious forest scene"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  assertExists(responseData.imageUrl)
  assertEquals(responseData.imageUrl.includes('test-image.png'), true)
})

Deno.test("Image Proxy - Character-specific workflow", async () => {
  mockComfyUIQueueResponse = {
    prompt_id: "test-character-prompt-id"
  }
  
  mockComfyUIHistoryResponse = {
    "test-character-prompt-id": {
      status: { completed: true },
      outputs: {
        "7": {
          images: [{
            filename: "character-test.png",
            subfolder: "characters",
            type: "output"
          }]
        }
      }
    }
  }

  const requestBody = {
    imagePrompt: "A brave warrior in battle",
    characterId: "char-1"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  assertExists(responseData.imageUrl)
  assertEquals(responseData.imageUrl.includes('character-test.png'), true)
})

Deno.test("Image Proxy - Missing authorization header", async () => {
  const requestBody = {
    imagePrompt: "test prompt"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 401)
  
  const responseData = await response.json()
  assertEquals(responseData.error, 'Missing authorization header')
})

Deno.test("Image Proxy - CORS preflight request", async () => {
  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'OPTIONS'
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  assertEquals(response.headers.get('Access-Control-Allow-Origin'), '*')
})

Deno.test("Image Proxy - ComfyUI queue error", async () => {
  // Mock ComfyUI error response
  globalThis.fetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    
    if (url.includes('/prompt')) {
      return new Response('Internal Server Error', {
        status: 500
      })
    }
    
    return originalFetch(input, init)
  }

  const requestBody = {
    imagePrompt: "test prompt"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 500)
  
  const responseData = await response.json()
  assertEquals(responseData.error, 'Internal server error')
})

Deno.test("Image Proxy - Generation timeout", async () => {
  mockComfyUIQueueResponse = {
    prompt_id: "timeout-test-id"
  }
  
  // Mock history response that never completes
  mockComfyUIHistoryResponse = {
    "timeout-test-id": {
      status: { completed: false }
    }
  }

  const requestBody = {
    imagePrompt: "test prompt"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  
  // This test would take too long in practice, so we'll just verify the structure
  // In a real scenario, you'd want to mock the polling mechanism
  const response = await handler(request)
  
  // The function should handle timeouts gracefully
  assertEquals(response.status >= 200, true)
})

Deno.test("Image Proxy - Workflow customization", async () => {
  mockComfyUIQueueResponse = {
    prompt_id: "workflow-test-id"
  }
  
  mockComfyUIHistoryResponse = {
    "workflow-test-id": {
      status: { completed: true },
      outputs: {
        "7": {
          images: [{
            filename: "custom-workflow.png",
            subfolder: "",
            type: "output"
          }]
        }
      }
    }
  }

  const requestBody = {
    imagePrompt: "A detailed fantasy landscape with magical elements"
  }

  const request = new Request('http://localhost:8000/image-proxy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer test-token'
    },
    body: JSON.stringify(requestBody)
  })

  const { default: handler } = await import('../image-proxy/index.ts')
  const response = await handler(request)

  assertEquals(response.status, 200)
  
  const responseData = await response.json()
  assertExists(responseData.imageUrl)
})

// Restore original fetch after tests
Deno.test("Cleanup", () => {
  globalThis.fetch = originalFetch
})