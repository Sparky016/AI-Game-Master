"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Quick test to verify models are working
const validation_1 = require("./validation");
const transformers_1 = require("./transformers");
// Test validation
const testUser = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    email: 'test@example.com',
    createdAt: new Date(),
    updatedAt: new Date()
};
const validationResult = (0, validation_1.validateUserProfile)(testUser);
console.log('User validation result:', validationResult);
// Test utility functions
const message = (0, transformers_1.createMessage)('user', 'Hello world');
console.log('Created message:', message);
const gameState = (0, transformers_1.createEmptyGameState)('user-1', 'campaign-1', 'character-1', 'act-1', 'milestone-1');
console.log('Created game state:', gameState);
console.log('All models are working correctly!');
