"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateUserProfile = validateUserProfile;
exports.validateAuthCredentials = validateAuthCredentials;
exports.validateCharacterClass = validateCharacterClass;
exports.validateCharacter = validateCharacter;
exports.validateMilestone = validateMilestone;
exports.validateAct = validateAct;
exports.validateCampaign = validateCampaign;
exports.validateCampaignProgress = validateCampaignProgress;
exports.validateMessage = validateMessage;
exports.validateGameState = validateGameState;
// Email validation regex
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Helper functions
function isValidEmail(email) {
    return EMAIL_REGEX.test(email);
}
function isValidUUID(uuid) {
    return UUID_REGEX.test(uuid);
}
function isValidDate(date) {
    return date instanceof Date && !isNaN(date.getTime());
}
function isNonEmptyString(value) {
    return typeof value === 'string' && value.trim().length > 0;
}
// User validation functions
function validateUserProfile(user) {
    const errors = [];
    if (!isValidUUID(user.id)) {
        errors.push('User ID must be a valid UUID');
    }
    if (!isValidEmail(user.email)) {
        errors.push('Email must be a valid email address');
    }
    if (!isValidDate(user.createdAt)) {
        errors.push('Created date must be a valid date');
    }
    if (!isValidDate(user.updatedAt)) {
        errors.push('Updated date must be a valid date');
    }
    if (user.updatedAt < user.createdAt) {
        errors.push('Updated date cannot be before created date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateAuthCredentials(credentials) {
    const errors = [];
    if (!isValidEmail(credentials.email)) {
        errors.push('Email must be a valid email address');
    }
    if (!isNonEmptyString(credentials.password)) {
        errors.push('Password is required');
    }
    if (credentials.password.length < 6) {
        errors.push('Password must be at least 6 characters long');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
// Character validation functions
function validateCharacterClass(characterClass) {
    const errors = [];
    if (!isValidUUID(characterClass.id)) {
        errors.push('Character class ID must be a valid UUID');
    }
    if (!isNonEmptyString(characterClass.name)) {
        errors.push('Character class name is required');
    }
    if (!isNonEmptyString(characterClass.description)) {
        errors.push('Character class description is required');
    }
    if (!isNonEmptyString(characterClass.defaultLoraModel)) {
        errors.push('Default LoRA model path is required');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateCharacter(character) {
    const errors = [];
    if (!isValidUUID(character.id)) {
        errors.push('Character ID must be a valid UUID');
    }
    if (!isValidUUID(character.userId)) {
        errors.push('User ID must be a valid UUID');
    }
    if (!isNonEmptyString(character.name)) {
        errors.push('Character name is required');
    }
    if (character.name.length > 50) {
        errors.push('Character name must be 50 characters or less');
    }
    const classValidation = validateCharacterClass(character.class);
    if (!classValidation.isValid) {
        errors.push(...classValidation.errors.map(error => `Character class: ${error}`));
    }
    if (!isNonEmptyString(character.triggerToken)) {
        errors.push('Trigger token is required');
    }
    if (!isNonEmptyString(character.loraModelPath)) {
        errors.push('LoRA model path is required');
    }
    if (!isValidDate(character.createdAt)) {
        errors.push('Created date must be a valid date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
// Campaign validation functions
function validateMilestone(milestone) {
    const errors = [];
    if (!isValidUUID(milestone.id)) {
        errors.push('Milestone ID must be a valid UUID');
    }
    if (!isNonEmptyString(milestone.title)) {
        errors.push('Milestone title is required');
    }
    if (!isNonEmptyString(milestone.objective)) {
        errors.push('Milestone objective is required');
    }
    if (!isNonEmptyString(milestone.description)) {
        errors.push('Milestone description is required');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateAct(act) {
    const errors = [];
    if (!isValidUUID(act.id)) {
        errors.push('Act ID must be a valid UUID');
    }
    if (!isNonEmptyString(act.title)) {
        errors.push('Act title is required');
    }
    if (!Array.isArray(act.milestones)) {
        errors.push('Act milestones must be an array');
    }
    else {
        if (act.milestones.length === 0) {
            errors.push('Act must have at least one milestone');
        }
        act.milestones.forEach((milestone, index) => {
            const milestoneValidation = validateMilestone(milestone);
            if (!milestoneValidation.isValid) {
                errors.push(...milestoneValidation.errors.map(error => `Milestone ${index + 1}: ${error}`));
            }
        });
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateCampaign(campaign) {
    const errors = [];
    if (!isValidUUID(campaign.id)) {
        errors.push('Campaign ID must be a valid UUID');
    }
    if (!isNonEmptyString(campaign.title)) {
        errors.push('Campaign title is required');
    }
    if (!isNonEmptyString(campaign.description)) {
        errors.push('Campaign description is required');
    }
    if (!Array.isArray(campaign.acts)) {
        errors.push('Campaign acts must be an array');
    }
    else {
        if (campaign.acts.length === 0) {
            errors.push('Campaign must have at least one act');
        }
        campaign.acts.forEach((act, index) => {
            const actValidation = validateAct(act);
            if (!actValidation.isValid) {
                errors.push(...actValidation.errors.map(error => `Act ${index + 1}: ${error}`));
            }
        });
    }
    if (!isValidDate(campaign.createdAt)) {
        errors.push('Created date must be a valid date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateCampaignProgress(progress) {
    const errors = [];
    if (!isValidUUID(progress.id)) {
        errors.push('Campaign progress ID must be a valid UUID');
    }
    if (!isValidUUID(progress.userId)) {
        errors.push('User ID must be a valid UUID');
    }
    if (!isValidUUID(progress.campaignId)) {
        errors.push('Campaign ID must be a valid UUID');
    }
    if (!isNonEmptyString(progress.currentAct)) {
        errors.push('Current act is required');
    }
    if (!isNonEmptyString(progress.currentMilestone)) {
        errors.push('Current milestone is required');
    }
    if (!Array.isArray(progress.completedMilestones)) {
        errors.push('Completed milestones must be an array');
    }
    else {
        progress.completedMilestones.forEach((milestoneId, index) => {
            if (!isValidUUID(milestoneId)) {
                errors.push(`Completed milestone ${index + 1} must be a valid UUID`);
            }
        });
    }
    if (!isValidDate(progress.startedAt)) {
        errors.push('Started date must be a valid date');
    }
    if (!isValidDate(progress.lastPlayedAt)) {
        errors.push('Last played date must be a valid date');
    }
    if (progress.lastPlayedAt < progress.startedAt) {
        errors.push('Last played date cannot be before started date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
// Game state validation functions
function validateMessage(message) {
    const errors = [];
    if (message.role !== 'user' && message.role !== 'assistant') {
        errors.push('Message role must be either "user" or "assistant"');
    }
    if (!isNonEmptyString(message.content)) {
        errors.push('Message content is required');
    }
    if (!isValidDate(message.timestamp)) {
        errors.push('Message timestamp must be a valid date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
function validateGameState(gameState) {
    const errors = [];
    if (!isValidUUID(gameState.id)) {
        errors.push('Game state ID must be a valid UUID');
    }
    if (!isValidUUID(gameState.userId)) {
        errors.push('User ID must be a valid UUID');
    }
    if (!isValidUUID(gameState.campaignId)) {
        errors.push('Campaign ID must be a valid UUID');
    }
    if (!isValidUUID(gameState.characterId)) {
        errors.push('Character ID must be a valid UUID');
    }
    if (!isNonEmptyString(gameState.currentAct)) {
        errors.push('Current act is required');
    }
    if (!isNonEmptyString(gameState.currentMilestone)) {
        errors.push('Current milestone is required');
    }
    if (!Array.isArray(gameState.conversationHistory)) {
        errors.push('Conversation history must be an array');
    }
    else {
        gameState.conversationHistory.forEach((message, index) => {
            const messageValidation = validateMessage(message);
            if (!messageValidation.isValid) {
                errors.push(...messageValidation.errors.map(error => `Message ${index + 1}: ${error}`));
            }
        });
    }
    if (!isValidDate(gameState.lastSaved)) {
        errors.push('Last saved date must be a valid date');
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
