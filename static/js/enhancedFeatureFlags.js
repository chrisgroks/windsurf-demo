/**
 * Enhanced Feature Flag Provider with advanced capabilities
 * Features: A/B testing, rollout percentages, conditions, analytics, and more
 */

/**
 * Feature flag configuration schema
 */
class FeatureFlagConfig {
    constructor(options = {}) {
        this.key = options.key;
        this.name = options.name || options.key;
        this.description = options.description || '';
        this.type = options.type || 'boolean'; // boolean, number, string, json
        this.defaultValue = options.defaultValue;
        this.enabled = options.enabled !== undefined ? options.enabled : true;
        
        // Advanced features
        this.rolloutPercentage = options.rolloutPercentage || 100; // 0-100
        this.conditions = options.conditions || []; // Array of condition functions
        this.variants = options.variants || []; // For A/B testing
        this.tags = options.tags || [];
        this.category = options.category || 'general';
        
        // Metadata
        this.createdAt = options.createdAt || new Date().toISOString();
        this.updatedAt = options.updatedAt || new Date().toISOString();
        this.owner = options.owner || 'system';
        
        // Analytics
        this.evaluationCount = 0;
        this.lastEvaluated = null;
    }
}

/**
 * Enhanced Feature Flag Provider
 */
class EnhancedFeatureFlagProvider {
    constructor(options = {}) {
        this.flags = new Map();
        this.context = options.context || {};
        this.storageKey = options.storageKey || 'enhancedFeatureFlags';
        this.analyticsEnabled = options.analyticsEnabled !== false;
        this.listeners = new Map(); // Event listeners
        
        // User segmentation
        this.userId = options.userId || this.generateUserId();
        this.userSegments = options.userSegments || [];
        
        // Remote config support
        this.remoteConfigUrl = options.remoteConfigUrl;
        this.syncInterval = options.syncInterval || 300000; // 5 minutes
        
        this.initializeDefaults();
        this.loadFromStorage();
        
        if (this.remoteConfigUrl) {
            this.startRemoteSync();
        }
    }
    
    /**
     * Initialize default feature flags
     */
    initializeDefaults() {
        const defaults = [
            // Powerup System
            {
                key: 'POWERUPS_ENABLED',
                name: 'Powerups System',
                description: 'Enable the powerup collection system',
                type: 'boolean',
                defaultValue: true,
                category: 'powerups',
                rolloutPercentage: 100
            },
            {
                key: 'POWERUP_SPAWN_RATE',
                name: 'Powerup Spawn Rate',
                description: 'Rate at which powerups spawn (0-1)',
                type: 'number',
                defaultValue: 0.3,
                category: 'powerups',
                variants: [
                    { name: 'low', value: 0.1, weight: 25 },
                    { name: 'medium', value: 0.3, weight: 50 },
                    { name: 'high', value: 0.5, weight: 25 }
                ]
            },
            
            // AI System
            {
                key: 'AI_SMART_MOVEMENT',
                name: 'Smart AI Movement',
                description: 'Enable intelligent AI pathfinding',
                type: 'boolean',
                defaultValue: true,
                category: 'ai',
                conditions: [
                    (context) => context.gameMode !== 'tutorial'
                ]
            },
            {
                key: 'AI_DIFFICULTY_MULTIPLIER',
                name: 'AI Difficulty',
                description: 'AI speed and intelligence multiplier',
                type: 'number',
                defaultValue: 1.0,
                category: 'ai',
                variants: [
                    { name: 'easy', value: 0.7, weight: 30 },
                    { name: 'normal', value: 1.0, weight: 40 },
                    { name: 'hard', value: 1.5, weight: 30 }
                ]
            },
            
            // Visual Effects
            {
                key: 'ENHANCED_GRAPHICS',
                name: 'Enhanced Graphics',
                description: 'Enable enhanced visual effects',
                type: 'boolean',
                defaultValue: true,
                category: 'graphics',
                conditions: [
                    (context) => !context.lowPerformanceMode
                ]
            },
            
            // Experimental Features
            {
                key: 'EXPERIMENTAL_PHYSICS',
                name: 'Experimental Physics',
                description: 'New physics engine (experimental)',
                type: 'boolean',
                defaultValue: false,
                category: 'experimental',
                rolloutPercentage: 10, // Only 10% of users
                tags: ['beta', 'experimental']
            }
        ];
        
        defaults.forEach(config => {
            this.flags.set(config.key, new FeatureFlagConfig(config));
        });
    }
    
    /**
     * Evaluate a feature flag
     */
    isEnabled(key, context = {}) {
        const flag = this.flags.get(key);
        if (!flag) {
            console.warn(`Feature flag '${key}' not found`);
            return false;
        }
        
        // Update analytics
        if (this.analyticsEnabled) {
            flag.evaluationCount++;
            flag.lastEvaluated = new Date().toISOString();
        }
        
        // Check if flag is globally disabled
        if (!flag.enabled) {
            return this.getDefaultValue(flag);
        }
        
        // Merge context
        const mergedContext = { ...this.context, ...context };
        
        // Check conditions
        if (!this.evaluateConditions(flag, mergedContext)) {
            return this.getDefaultValue(flag);
        }
        
        // Check rollout percentage
        if (!this.isInRollout(flag)) {
            return this.getDefaultValue(flag);
        }
        
        // Handle variants (A/B testing)
        if (flag.variants && flag.variants.length > 0) {
            return this.getVariantValue(flag);
        }
        
        // Return stored value or default
        return this.getStoredValue(key) !== undefined ? 
               this.getStoredValue(key) : 
               flag.defaultValue;
    }
    
    /**
     * Get feature flag value (supports all types)
     */
    getValue(key, context = {}) {
        const flag = this.flags.get(key);
        if (!flag) {
            console.warn(`Feature flag '${key}' not found`);
            return null;
        }
        
        if (flag.type === 'boolean') {
            return this.isEnabled(key, context);
        }
        
        // For non-boolean types, use similar evaluation logic
        if (!flag.enabled || !this.evaluateConditions(flag, { ...this.context, ...context })) {
            return flag.defaultValue;
        }
        
        if (flag.variants && flag.variants.length > 0) {
            return this.getVariantValue(flag);
        }
        
        return this.getStoredValue(key) !== undefined ? 
               this.getStoredValue(key) : 
               flag.defaultValue;
    }
    
    /**
     * Set feature flag value
     */
    setValue(key, value, options = {}) {
        const flag = this.flags.get(key);
        if (!flag) {
            console.warn(`Feature flag '${key}' not found`);
            return false;
        }
        
        // Validate type
        if (!this.validateType(value, flag.type)) {
            console.error(`Invalid type for flag '${key}'. Expected ${flag.type}`);
            return false;
        }
        
        // Store value
        this.setStoredValue(key, value);
        
        // Update metadata
        flag.updatedAt = new Date().toISOString();
        
        // Trigger listeners
        this.notifyListeners(key, value, options);
        
        // Save to storage
        this.saveToStorage();
        
        return true;
    }
    
    /**
     * Create a new feature flag
     */
    createFlag(config) {
        const flag = new FeatureFlagConfig(config);
        this.flags.set(flag.key, flag);
        this.saveToStorage();
        return flag;
    }
    
    /**
     * Delete a feature flag
     */
    deleteFlag(key) {
        const deleted = this.flags.delete(key);
        if (deleted) {
            this.removeStoredValue(key);
            this.saveToStorage();
        }
        return deleted;
    }
    
    /**
     * Get all flags with optional filtering
     */
    getAllFlags(filter = {}) {
        let flags = Array.from(this.flags.values());
        
        if (filter.category) {
            flags = flags.filter(flag => flag.category === filter.category);
        }
        
        if (filter.tags) {
            flags = flags.filter(flag => 
                filter.tags.some(tag => flag.tags.includes(tag))
            );
        }
        
        if (filter.enabled !== undefined) {
            flags = flags.filter(flag => flag.enabled === filter.enabled);
        }
        
        return flags;
    }
    
    /**
     * Get analytics data
     */
    getAnalytics() {
        const flags = Array.from(this.flags.values());
        
        return {
            totalFlags: flags.length,
            enabledFlags: flags.filter(f => f.enabled).length,
            flagsByCategory: this.groupBy(flags, 'category'),
            mostEvaluated: flags
                .sort((a, b) => b.evaluationCount - a.evaluationCount)
                .slice(0, 10),
            recentlyUpdated: flags
                .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
                .slice(0, 10)
        };
    }
    
    /**
     * Add event listener
     */
    addEventListener(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }
    
    /**
     * Remove event listener
     */
    removeEventListener(event, callback) {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }
    
    /**
     * Export configuration
     */
    exportConfig() {
        const config = {
            flags: {},
            metadata: {
                exportedAt: new Date().toISOString(),
                version: '2.0',
                userId: this.userId
            }
        };
        
        this.flags.forEach((flag, key) => {
            config.flags[key] = {
                ...flag,
                currentValue: this.getStoredValue(key)
            };
        });
        
        return config;
    }
    
    /**
     * Import configuration
     */
    importConfig(config) {
        if (!config.flags) {
            throw new Error('Invalid configuration format');
        }
        
        Object.entries(config.flags).forEach(([key, flagData]) => {
            const flag = new FeatureFlagConfig(flagData);
            this.flags.set(key, flag);
            
            if (flagData.currentValue !== undefined) {
                this.setStoredValue(key, flagData.currentValue);
            }
        });
        
        this.saveToStorage();
    }
    
    // Private methods
    
    evaluateConditions(flag, context) {
        return flag.conditions.every(condition => {
            try {
                return condition(context);
            } catch (error) {
                console.error(`Error evaluating condition for flag '${flag.key}':`, error);
                return false;
            }
        });
    }
    
    isInRollout(flag) {
        if (flag.rolloutPercentage >= 100) return true;
        if (flag.rolloutPercentage <= 0) return false;
        
        // Use consistent hash based on user ID and flag key
        const hash = this.hashString(`${this.userId}:${flag.key}`);
        return (hash % 100) < flag.rolloutPercentage;
    }
    
    getVariantValue(flag) {
        const hash = this.hashString(`${this.userId}:${flag.key}:variant`);
        const totalWeight = flag.variants.reduce((sum, v) => sum + (v.weight || 1), 0);
        const target = hash % totalWeight;
        
        let current = 0;
        for (const variant of flag.variants) {
            current += variant.weight || 1;
            if (target < current) {
                return variant.value;
            }
        }
        
        return flag.defaultValue;
    }
    
    getDefaultValue(flag) {
        return flag.defaultValue;
    }
    
    validateType(value, type) {
        switch (type) {
            case 'boolean': return typeof value === 'boolean';
            case 'number': return typeof value === 'number';
            case 'string': return typeof value === 'string';
            case 'json': return true; // Any value is valid for JSON
            default: return true;
        }
    }
    
    generateUserId() {
        return 'user_' + Math.random().toString(36).substr(2, 9);
    }
    
    hashString(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }
    
    groupBy(array, property) {
        return array.reduce((groups, item) => {
            const key = item[property];
            groups[key] = groups[key] || [];
            groups[key].push(item);
            return groups;
        }, {});
    }
    
    notifyListeners(key, value, options) {
        const callbacks = this.listeners.get('flagChanged') || [];
        callbacks.forEach(callback => {
            try {
                callback({ key, value, options });
            } catch (error) {
                console.error('Error in flag change listener:', error);
            }
        });
    }
    
    // Storage methods
    
    getStoredValue(key) {
        try {
            const stored = localStorage.getItem(`${this.storageKey}:${key}`);
            return stored ? JSON.parse(stored) : undefined;
        } catch (error) {
            console.warn(`Error reading stored value for '${key}':`, error);
            return undefined;
        }
    }
    
    setStoredValue(key, value) {
        try {
            localStorage.setItem(`${this.storageKey}:${key}`, JSON.stringify(value));
        } catch (error) {
            console.warn(`Error storing value for '${key}':`, error);
        }
    }
    
    removeStoredValue(key) {
        try {
            localStorage.removeItem(`${this.storageKey}:${key}`);
        } catch (error) {
            console.warn(`Error removing stored value for '${key}':`, error);
        }
    }
    
    saveToStorage() {
        try {
            const data = {
                flags: Object.fromEntries(this.flags),
                metadata: {
                    userId: this.userId,
                    lastSaved: new Date().toISOString()
                }
            };
            localStorage.setItem(this.storageKey, JSON.stringify(data));
        } catch (error) {
            console.warn('Error saving to storage:', error);
        }
    }
    
    loadFromStorage() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            if (stored) {
                const data = JSON.parse(stored);
                if (data.flags) {
                    Object.entries(data.flags).forEach(([key, flagData]) => {
                        if (!this.flags.has(key)) {
                            this.flags.set(key, new FeatureFlagConfig(flagData));
                        }
                    });
                }
                if (data.metadata && data.metadata.userId) {
                    this.userId = data.metadata.userId;
                }
            }
        } catch (error) {
            console.warn('Error loading from storage:', error);
        }
    }
    
    // Remote sync methods
    
    async startRemoteSync() {
        if (!this.remoteConfigUrl) return;
        
        try {
            await this.syncWithRemote();
            setInterval(() => this.syncWithRemote(), this.syncInterval);
        } catch (error) {
            console.error('Error starting remote sync:', error);
        }
    }
    
    async syncWithRemote() {
        try {
            const response = await fetch(this.remoteConfigUrl);
            const remoteConfig = await response.json();
            
            // Merge remote config with local config
            this.mergeRemoteConfig(remoteConfig);
            
        } catch (error) {
            console.error('Error syncing with remote:', error);
        }
    }
    
    mergeRemoteConfig(remoteConfig) {
        // Implementation for merging remote configuration
        // This would handle conflicts, versioning, etc.
        console.log('Remote config received:', remoteConfig);
    }
}

// Create enhanced feature flag instance
export const enhancedFeatureFlags = new EnhancedFeatureFlagProvider({
    analyticsEnabled: true,
    context: {
        gameMode: 'normal',
        lowPerformanceMode: false
    }
});

// Expose to window for debugging
if (typeof window !== 'undefined') {
    window.enhancedFeatureFlags = enhancedFeatureFlags;
}
