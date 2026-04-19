/**
 * Storage Debug Utility
 * Run this in browser console to diagnose data persistence issues
 */

export const StorageDebugger = {
    /**
     * Get all stored data across both business modules
     */
    getAllData: () => {
        const flyash = localStorage.getItem('flyash_erp_state_v1');
        const paver = localStorage.getItem('paver_erp_state_v1');
        const vendors = localStorage.getItem('global_vendors_v1');
        
        console.log('=== FLYASH DATA ===');
        if (flyash) {
            const data = JSON.parse(flyash);
            console.log('Purchases count:', data.purchases?.length || 0);
            console.log('Sales count:', data.sales?.length || 0);
            console.log('Last 3 purchases:', data.purchases?.slice(-3));
        } else {
            console.log('No FlyAsh data found');
        }
        
        console.log('\n=== PAVER DATA ===');
        if (paver) {
            const data = JSON.parse(paver);
            console.log('Purchases count:', data.purchases?.length || 0);
            console.log('Sales count:', data.sales?.length || 0);
            console.log('Last 3 purchases:', data.purchases?.slice(-3));
        } else {
            console.log('No Paver data found');
        }
        
        console.log('\n=== VENDORS ===');
        if (vendors) {
            const data = JSON.parse(vendors);
            console.log('Vendors count:', data.length);
            console.log('Vendors:', data);
        } else {
            console.log('No vendors found');
        }
    },

    /**
     * Clear all stored data
     */
    clearAll: () => {
        localStorage.removeItem('flyash_erp_state_v1');
        localStorage.removeItem('paver_erp_state_v1');
        localStorage.removeItem('global_vendors_v1');
        console.log('All data cleared from localStorage');
    },

    /**
     * Get storage size info
     */
    getStorageSize: () => {
        let total = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                const size = localStorage[key].length;
                total += size;
                console.log(`${key}: ${(size / 1024).toFixed(2)}KB`);
            }
        }
        console.log(`Total: ${(total / 1024).toFixed(2)}KB`);
    },

    /**
     * Test localStorage write/read
     */
    testStorage: () => {
        try {
            localStorage.setItem('__test_key__', 'test_value');
            const retrieved = localStorage.getItem('__test_key__');
            localStorage.removeItem('__test_key__');
            
            if (retrieved === 'test_value') {
                console.log('✅ localStorage is working correctly');
                return true;
            } else {
                console.error('❌ localStorage test failed - data mismatch');
                return false;
            }
        } catch (e) {
            console.error('❌ localStorage is not available:', e);
            return false;
        }
    },

    /**
     * Export all data as JSON
     */
    exportData: () => {
        const export_data = {
            flyash: JSON.parse(localStorage.getItem('flyash_erp_state_v1') || 'null'),
            paver: JSON.parse(localStorage.getItem('paver_erp_state_v1') || 'null'),
            vendors: JSON.parse(localStorage.getItem('global_vendors_v1') || 'null'),
            timestamp: new Date().toISOString()
        };
        console.log(JSON.stringify(export_data, null, 2));
        return export_data;
    },

    /**
     * Monitor state changes in real-time
     */
    watchStorage: (interval = 2000) => {
        console.log('🔍 Watching localStorage for changes (polling every ' + interval + 'ms)...');
        let lastState = {
            flyash: localStorage.getItem('flyash_erp_state_v1')?.length || 0,
            paver: localStorage.getItem('paver_erp_state_v1')?.length || 0,
            vendors: localStorage.getItem('global_vendors_v1')?.length || 0
        };

        const watcher = setInterval(() => {
            const currentState = {
                flyash: localStorage.getItem('flyash_erp_state_v1')?.length || 0,
                paver: localStorage.getItem('paver_erp_state_v1')?.length || 0,
                vendors: localStorage.getItem('global_vendors_v1')?.length || 0
            };

            if (lastState.flyash !== currentState.flyash) {
                console.log(`[${new Date().toLocaleTimeString()}] ✅ FlyAsh data changed: ${lastState.flyash} → ${currentState.flyash} bytes`);
                lastState.flyash = currentState.flyash;
            }
            if (lastState.paver !== currentState.paver) {
                console.log(`[${new Date().toLocaleTimeString()}] ✅ Paver data changed: ${lastState.paver} → ${currentState.paver} bytes`);
                lastState.paver = currentState.paver;
            }
            if (lastState.vendors !== currentState.vendors) {
                console.log(`[${new Date().toLocaleTimeString()}] ✅ Vendors changed: ${lastState.vendors} → ${currentState.vendors} bytes`);
                lastState.vendors = currentState.vendors;
            }
        }, interval);

        console.log('Watcher started. Run StorageDebugger.stopWatch(watcher) to stop.');
        return watcher;
    },

    stopWatch: (watcherId) => {
        clearInterval(watcherId);
        console.log('Watcher stopped');
    }
};

// Make it globally available
(window as any).StorageDebugger = StorageDebugger;
