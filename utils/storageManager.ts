/**
 * Storage Manager - Handles reliable localStorage persistence
 * with error handling, validation, and debugging capabilities
 */

interface StorageConfig {
    key: string;
    version?: string;
    debug?: boolean;
}

export class StorageManager {
    private config: Required<StorageConfig>;

    constructor(config: StorageConfig) {
        this.config = {
            ...config,
            version: config.version || 'v1',
            debug: config.debug || false,
        };
    }

    /**
     * Save data to localStorage with validation
     */
    save(data: any): boolean {
        try {
            // Validate data is serializable
            const serialized = JSON.stringify(data);
            
            // Check storage limits (most browsers have ~5-10MB limit)
            const estimatedSize = new Blob([serialized]).size;
            const maxSize = 5 * 1024 * 1024; // 5MB
            
            if (estimatedSize > maxSize) {
                console.warn(`[StorageManager] Data for key "${this.config.key}" exceeds safe storage limit (${estimatedSize} bytes)`);
            }

            // Save with metadata
            const storageData = {
                __version: this.config.version,
                __timestamp: new Date().toISOString(),
                __size: estimatedSize,
                data
            };

            localStorage.setItem(this.config.key, JSON.stringify(storageData));
            
            if (this.config.debug) {
                console.log(`[StorageManager] Saved "${this.config.key}" (${estimatedSize} bytes)`);
            }
            
            return true;
        } catch (error) {
            console.error(`[StorageManager] Failed to save to localStorage:`, error);
            
            // Handle quota exceeded error
            if (error instanceof Error && error.name === 'QuotaExceededError') {
                console.error(`[StorageManager] Storage quota exceeded for key "${this.config.key}"`);
            }
            
            return false;
        }
    }

    /**
     * Load data from localStorage with validation
     */
    load(fallback?: any): any {
        try {
            const stored = localStorage.getItem(this.config.key);
            
            if (!stored) {
                if (this.config.debug) {
                    console.log(`[StorageManager] No data found for key "${this.config.key}"`);
                }
                return fallback ?? null;
            }

            const parsed = JSON.parse(stored);
            
            // Handle both old format (direct data) and new format (with metadata)
            const data = parsed.__version ? parsed.data : parsed;

            if (this.config.debug) {
                console.log(`[StorageManager] Loaded "${this.config.key}"`, data);
            }

            return data;
        } catch (error) {
            console.error(`[StorageManager] Failed to load from localStorage:`, error);
            return fallback ?? null;
        }
    }

    /**
     * Clear stored data
     */
    clear(): boolean {
        try {
            localStorage.removeItem(this.config.key);
            if (this.config.debug) {
                console.log(`[StorageManager] Cleared "${this.config.key}"`);
            }
            return true;
        } catch (error) {
            console.error(`[StorageManager] Failed to clear localStorage:`, error);
            return false;
        }
    }

    /**
     * Check if data exists in localStorage
     */
    exists(): boolean {
        return localStorage.getItem(this.config.key) !== null;
    }

    /**
     * Get storage info (size, timestamp, etc.)
     */
    getInfo(): {
        exists: boolean;
        size: number;
        timestamp?: string;
        version?: string;
    } {
        try {
            const stored = localStorage.getItem(this.config.key);
            if (!stored) {
                return { exists: false, size: 0 };
            }

            const parsed = JSON.parse(stored);
            return {
                exists: true,
                size: parsed.__size || new Blob([stored]).size,
                timestamp: parsed.__timestamp,
                version: parsed.__version,
            };
        } catch (error) {
            return { exists: false, size: 0 };
        }
    }

    /**
     * Validate data integrity
     */
    validate(validator: (data: any) => boolean): boolean {
        try {
            const data = this.load();
            if (!data) return false;
            return validator(data);
        } catch (error) {
            console.error(`[StorageManager] Validation failed:`, error);
            return false;
        }
    }
}

/**
 * Create a debounced save function to avoid excessive localStorage writes
 */
export function createDebouncedStorage(
    storageManager: StorageManager,
    debounceMs: number = 500
) {
    let timeoutId: NodeJS.Timeout | undefined;

    return {
        save: (data: any) => {
            if (timeoutId) clearTimeout(timeoutId);
            
            timeoutId = setTimeout(() => {
                storageManager.save(data);
            }, debounceMs);
        },
        flush: () => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        }
    };
}

/**
 * Utility to diagnose storage issues
 */
export function diagnoseStorage() {
    try {
        const testKey = '__storage_test__';
        const testValue = 'test';
        
        localStorage.setItem(testKey, testValue);
        const retrieved = localStorage.getItem(testKey);
        const isWorking = retrieved === testValue;
        
        localStorage.removeItem(testKey);
        
        return {
            available: true,
            working: isWorking,
            quota: 'Unknown (browser-dependent)',
            message: isWorking ? 'localStorage is working correctly' : 'localStorage appears to have issues'
        };
    } catch (error) {
        return {
            available: false,
            working: false,
            quota: 'Unable to determine',
            message: `localStorage is not available: ${error}`
        };
    }
}
