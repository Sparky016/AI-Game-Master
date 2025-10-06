#!/usr/bin/env node

/**
 * Setup Git hooks to prevent committing sensitive files
 */

const fs = require('fs');
const path = require('path');

const preCommitHook = `#!/bin/sh
# Pre-commit hook to prevent committing sensitive files

echo "🔍 Checking for sensitive files..."

# Files that should never be committed
SENSITIVE_FILES=(
  ".env"
  ".env.local"
  ".env.production"
  ".env.staging"
  "src/environments/environment.prod.ts"
  "src/environments/environment.production.ts"
  "src/environments/environment.staging.ts"
)

# Patterns that should never be committed
SENSITIVE_PATTERNS=(
  "SUPABASE_URL=https://"
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"
  "sk-"
  "API_KEY="
  "SECRET_KEY="
  "PRIVATE_KEY="
)

# Check for sensitive files
for file in "\${SENSITIVE_FILES[@]}"; do
  if git diff --cached --name-only | grep -q "^$file$"; then
    echo "❌ ERROR: Attempting to commit sensitive file: $file"
    echo "   This file contains secrets and should not be committed."
    echo "   Add it to .gitignore or use environment variables instead."
    exit 1
  fi
done

# Check for sensitive patterns in staged files
for pattern in "\${SENSITIVE_PATTERNS[@]}"; do
  if git diff --cached | grep -q "$pattern"; then
    echo "❌ ERROR: Found sensitive pattern in staged files: $pattern"
    echo "   Remove sensitive data before committing."
    echo "   Use environment variables or template files instead."
    exit 1
  fi
done

echo "✅ No sensitive files detected. Proceeding with commit."
exit 0
`;

const hookPath = path.join(process.cwd(), '.git', 'hooks', 'pre-commit');

try {
  // Create the hook file
  fs.writeFileSync(hookPath, preCommitHook);
  
  // Make it executable (Unix systems)
  if (process.platform !== 'win32') {
    fs.chmodSync(hookPath, '755');
  }
  
  console.log('✅ Git pre-commit hook installed successfully!');
  console.log('   This hook will prevent committing sensitive files.');
  console.log('   Location:', hookPath);
} catch (error) {
  console.error('❌ Failed to install git hook:', error.message);
  console.log('   You may need to run this script from the project root.');
  console.log('   Or manually create the hook at:', hookPath);
}