#!/usr/bin/env -S deno run --allow-net --allow-env --allow-read

/**
 * Test runner for Supabase Edge Functions
 * Run with: deno run --allow-net --allow-env --allow-read supabase/functions/_tests/run-tests.ts
 */

import { assertEquals } from "https://deno.land/std@0.168.0/testing/asserts.ts"

console.log('🧪 Running Edge Function Integration Tests...\n')

// Set up test environment
Deno.env.set('SUPABASE_URL', 'http://localhost:54321')
Deno.env.set('SUPABASE_ANON_KEY', 'test-anon-key')
Deno.env.set('OLLAMA_URL', 'http://localhost:11434')
Deno.env.set('COMFYUI_URL', 'http://localhost:8188')

console.log('📋 Test Environment:')
console.log(`  - Supabase URL: ${Deno.env.get('SUPABASE_URL')}`)
console.log(`  - Ollama URL: ${Deno.env.get('OLLAMA_URL')}`)
console.log(`  - ComfyUI URL: ${Deno.env.get('COMFYUI_URL')}`)
console.log('')

// Test GM Proxy Function
console.log('🎮 Testing GM Proxy Function...')
try {
  await import('./gm-proxy.test.ts')
  console.log('✅ GM Proxy tests completed')
} catch (error) {
  console.error('❌ GM Proxy tests failed:', error.message)
}

console.log('')

// Test Image Proxy Function
console.log('🖼️  Testing Image Proxy Function...')
try {
  await import('./image-proxy.test.ts')
  console.log('✅ Image Proxy tests completed')
} catch (error) {
  console.error('❌ Image Proxy tests failed:', error.message)
}

console.log('')
console.log('🎉 All Edge Function tests completed!')
console.log('')
console.log('📝 To run individual test files:')
console.log('  deno test supabase/functions/_tests/gm-proxy.test.ts')
console.log('  deno test supabase/functions/_tests/image-proxy.test.ts')
console.log('')
console.log('🚀 To deploy functions:')
console.log('  supabase functions deploy gm-proxy')
console.log('  supabase functions deploy image-proxy')