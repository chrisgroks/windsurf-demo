/**
 * Feature flag system for controlling game features
 */
class FeatureFlags {
    constructor() {
        this.flags = {
            // Powerup feature flags
            POWERUPS_ENABLED: true,
            SPEED_POWERUP: true,
            SHIELD_POWERUP: true,
            SPLIT_POWERUP: false, // Disabled by default since split already exists as core feature
            POWERUP_SPAWN_RATE: 0.3, // Probability of spawning powerups (0-1)
            POWERUP_DURATION: 5000, // Default powerup duration in ms
            POWERUP_VISUAL_EFFECTS: true,
            POWERUP_SOUND_EFFECTS: false, // Disabled until sound system is implemented
            POWERUP_NOTIFICATIONS: true,
            
            // AI Behavior flags
            AI_ENABLED: true,
            AI_SMART_MOVEMENT: true, // Enable intelligent pathfinding
            AI_AGGRESSIVE_MODE: false, // More aggressive AI behavior
            AI_DIFFICULTY_MULTIPLIER: 1.0, // AI speed/intelligence multiplier
            AI_COLLISION_AVOIDANCE: true, // AI avoids other players
            AI_FOOD_PRIORITY: true, // AI prioritizes food over combat
            
            // Visual Effects flags
            ENHANCED_GRAPHICS: true,
            PARTICLE_EFFECTS: true, // Death particles, trail effects
            SMOOTH_CAMERA: true, // Camera smoothing
            MINIMAP_ENHANCED: true, // Enhanced minimap with more details
            CELL_GLOW_EFFECTS: false, // Glow effects on cells
            BACKGROUND_ANIMATION: false, // Animated background
            
            // Game Mechanics flags
            DEBUG_MODE: false, // Show debug information
            COLLISION_DEBUGGING: false, // Visual collision boundaries
            PERFORMANCE_MONITORING: false, // Show FPS and performance stats
            LEADERBOARD_EXTENDED: true, // Show more players in leaderboard
            SCORE_ANIMATIONS: true, // Animated score changes
            CAMERA_SHAKE: false, // Screen shake on collisions
        };
        
        // Load flags from localStorage if available
        this.loadFromStorage();
    }
    
    /**
     * Check if a feature flag is enabled
     * @param {string} flagName - The name of the feature flag
     * @returns {boolean|number} - The flag value
     */
    isEnabled(flagName) {
        return this.flags[flagName] !== undefined ? this.flags[flagName] : false;
    }
    
    /**
     * Enable a feature flag
     * @param {string} flagName - The name of the feature flag
     * @param {boolean|number} value - The value to set (default: true)
     */
    enable(flagName, value = true) {
        this.flags[flagName] = value;
        this.saveToStorage();
    }
    
    /**
     * Disable a feature flag
     * @param {string} flagName - The name of the feature flag
     */
    disable(flagName) {
        this.flags[flagName] = false;
        this.saveToStorage();
    }
    
    /**
     * Get all feature flags
     * @returns {Object} - All feature flags
     */
    getAllFlags() {
        return { ...this.flags };
    }
    
    /**
     * Save flags to localStorage
     */
    saveToStorage() {
        try {
            localStorage.setItem('gameFeatureFlags', JSON.stringify(this.flags));
        } catch (e) {
            console.warn('Could not save feature flags to localStorage:', e);
        }
    }
    
    /**
     * Load flags from localStorage
     */
    loadFromStorage() {
        try {
            const stored = localStorage.getItem('gameFeatureFlags');
            if (stored) {
                const parsedFlags = JSON.parse(stored);
                this.flags = { ...this.flags, ...parsedFlags };
            }
        } catch (e) {
            console.warn('Could not load feature flags from localStorage:', e);
        }
    }
    
    /**
     * Reset all flags to default values
     */
    resetToDefaults() {
        this.flags = {
            // Powerup feature flags
            POWERUPS_ENABLED: true,
            SPEED_POWERUP: true,
            SHIELD_POWERUP: true,
            SPLIT_POWERUP: false,
            POWERUP_SPAWN_RATE: 0.3,
            POWERUP_DURATION: 5000,
            POWERUP_VISUAL_EFFECTS: true,
            POWERUP_SOUND_EFFECTS: false,
            POWERUP_NOTIFICATIONS: true,
            
            // AI Behavior flags
            AI_ENABLED: true,
            AI_SMART_MOVEMENT: true,
            AI_AGGRESSIVE_MODE: false,
            AI_DIFFICULTY_MULTIPLIER: 1.0,
            AI_COLLISION_AVOIDANCE: true,
            AI_FOOD_PRIORITY: true,
            
            // Visual Effects flags
            ENHANCED_GRAPHICS: true,
            PARTICLE_EFFECTS: true,
            SMOOTH_CAMERA: true,
            MINIMAP_ENHANCED: true,
            CELL_GLOW_EFFECTS: false,
            BACKGROUND_ANIMATION: false,
            
            // Game Mechanics flags
            DEBUG_MODE: false,
            COLLISION_DEBUGGING: false,
            PERFORMANCE_MONITORING: false,
            LEADERBOARD_EXTENDED: true,
            SCORE_ANIMATIONS: true,
            CAMERA_SHAKE: false,
        };
        this.saveToStorage();
    }
}

// Create global feature flags instance
export const featureFlags = new FeatureFlags();

// Expose to window for debugging
if (typeof window !== 'undefined') {
    window.featureFlags = featureFlags;
}
