"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transformProfileFromDatabase = transformProfileFromDatabase;
exports.transformProfileToDatabase = transformProfileToDatabase;
exports.transformCharacterClassFromDatabase = transformCharacterClassFromDatabase;
exports.transformCharacterClassToDatabase = transformCharacterClassToDatabase;
exports.transformCharacterFromDatabase = transformCharacterFromDatabase;
exports.transformCharacterToDatabase = transformCharacterToDatabase;
exports.transformCampaignFromDatabase = transformCampaignFromDatabase;
exports.transformCampaignToDatabase = transformCampaignToDatabase;
exports.transformCampaignProgressFromDatabase = transformCampaignProgressFromDatabase;
exports.transformCampaignProgressToDatabase = transformCampaignProgressToDatabase;
exports.transformGameStateFromDatabase = transformGameStateFromDatabase;
exports.transformGameStateToDatabase = transformGameStateToDatabase;
exports.serializeGameState = serializeGameState;
exports.deserializeGameState = deserializeGameState;
exports.serializeCampaignProgress = serializeCampaignProgress;
exports.deserializeCampaignProgress = deserializeCampaignProgress;
exports.createEmptyGameState = createEmptyGameState;
exports.addMessageToGameState = addMessageToGameState;
exports.updateGameStateProgress = updateGameStateProgress;
exports.createMessage = createMessage;
// User transformers
function transformProfileFromDatabase(row) {
    return {
        id: row.id,
        email: row.email,
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at)
    };
}
function transformProfileToDatabase(profile) {
    return {
        id: profile.id,
        email: profile.email,
        created_at: profile.createdAt.toISOString(),
        updated_at: profile.updatedAt.toISOString()
    };
}
// Character transformers
function transformCharacterClassFromDatabase(row) {
    return {
        id: row.id,
        name: row.name,
        description: row.description,
        defaultLoraModel: row.default_lora_model
    };
}
function transformCharacterClassToDatabase(characterClass) {
    return {
        id: characterClass.id,
        name: characterClass.name,
        description: characterClass.description,
        default_lora_model: characterClass.defaultLoraModel
    };
}
function transformCharacterFromDatabase(characterRow, characterClass) {
    return {
        id: characterRow.id,
        userId: characterRow.user_id,
        name: characterRow.name,
        class: characterClass,
        triggerToken: characterRow.trigger_token,
        loraModelPath: characterRow.lora_model_path,
        createdAt: new Date(characterRow.created_at)
    };
}
function transformCharacterToDatabase(character) {
    return {
        id: character.id,
        user_id: character.userId,
        name: character.name,
        class_id: character.class.id,
        trigger_token: character.triggerToken,
        lora_model_path: character.loraModelPath,
        created_at: character.createdAt.toISOString()
    };
}
// Campaign transformers
function transformCampaignFromDatabase(row) {
    return {
        id: row.id,
        title: row.title,
        description: row.description,
        acts: row.acts, // JSONB field
        createdAt: new Date(row.created_at)
    };
}
function transformCampaignToDatabase(campaign) {
    return {
        id: campaign.id,
        title: campaign.title,
        description: campaign.description,
        acts: campaign.acts,
        created_at: campaign.createdAt.toISOString()
    };
}
function transformCampaignProgressFromDatabase(row) {
    return {
        id: row.id,
        userId: row.user_id,
        campaignId: row.campaign_id,
        currentAct: row.current_act,
        currentMilestone: row.current_milestone,
        completedMilestones: row.completed_milestones, // JSONB field
        startedAt: new Date(row.started_at),
        lastPlayedAt: new Date(row.last_played_at)
    };
}
function transformCampaignProgressToDatabase(progress) {
    return {
        id: progress.id,
        user_id: progress.userId,
        campaign_id: progress.campaignId,
        current_act: progress.currentAct,
        current_milestone: progress.currentMilestone,
        completed_milestones: progress.completedMilestones,
        started_at: progress.startedAt.toISOString(),
        last_played_at: progress.lastPlayedAt.toISOString()
    };
}
// Game state transformers
function transformGameStateFromDatabase(row) {
    const conversationHistory = row.conversation_history.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.timestamp)
    }));
    return {
        id: row.id,
        userId: row.user_id,
        campaignId: row.campaign_id,
        characterId: row.character_id,
        currentAct: row.current_act,
        currentMilestone: row.current_milestone,
        conversationHistory,
        lastSaved: new Date(row.last_saved)
    };
}
function transformGameStateToDatabase(gameState) {
    const conversationHistory = gameState.conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content,
        timestamp: msg.timestamp.toISOString()
    }));
    return {
        id: gameState.id,
        user_id: gameState.userId,
        campaign_id: gameState.campaignId,
        character_id: gameState.characterId,
        current_act: gameState.currentAct,
        current_milestone: gameState.currentMilestone,
        conversation_history: conversationHistory,
        last_saved: gameState.lastSaved.toISOString()
    };
}
// Serialization utilities
function serializeGameState(gameState) {
    return JSON.stringify({
        ...gameState,
        conversationHistory: gameState.conversationHistory.map(msg => ({
            ...msg,
            timestamp: msg.timestamp.toISOString()
        })),
        lastSaved: gameState.lastSaved.toISOString()
    });
}
function deserializeGameState(serialized) {
    const parsed = JSON.parse(serialized);
    return {
        ...parsed,
        conversationHistory: parsed.conversationHistory.map((msg) => ({
            ...msg,
            timestamp: new Date(msg.timestamp)
        })),
        lastSaved: new Date(parsed.lastSaved)
    };
}
function serializeCampaignProgress(progress) {
    return JSON.stringify({
        ...progress,
        startedAt: progress.startedAt.toISOString(),
        lastPlayedAt: progress.lastPlayedAt.toISOString()
    });
}
function deserializeCampaignProgress(serialized) {
    const parsed = JSON.parse(serialized);
    return {
        ...parsed,
        startedAt: new Date(parsed.startedAt),
        lastPlayedAt: new Date(parsed.lastPlayedAt)
    };
}
// Utility functions for data manipulation
function createEmptyGameState(userId, campaignId, characterId, initialAct, initialMilestone) {
    return {
        id: crypto.randomUUID(),
        userId,
        campaignId,
        characterId,
        currentAct: initialAct,
        currentMilestone: initialMilestone,
        conversationHistory: [],
        lastSaved: new Date()
    };
}
function addMessageToGameState(gameState, message) {
    return {
        ...gameState,
        conversationHistory: [...gameState.conversationHistory, message],
        lastSaved: new Date()
    };
}
function updateGameStateProgress(gameState, newAct, newMilestone) {
    return {
        ...gameState,
        currentAct: newAct,
        currentMilestone: newMilestone,
        lastSaved: new Date()
    };
}
function createMessage(role, content) {
    return {
        role,
        content,
        timestamp: new Date()
    };
}
