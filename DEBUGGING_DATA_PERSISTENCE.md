# Data Persistence Debugging Guide

## Quick Diagnosis Steps

### Step 1: Check Browser Console for Logs
1. **Open DevTools**: Press `F12` (Windows/Linux) or `Cmd+Option+I` (Mac)
2. **Go to Console tab**
3. **Add a new entry** (Purchase, Sale, Vendor, etc.)
4. **Watch for these log messages:**

```
[useAppState] Adding purchase: {...}
[useAppState] Purchase added successfully
[useAppState] State saved to localStorage successfully
```

OR for Paver:
```
[usePaverAppState] Adding purchase: {...}
[usePaverAppState] Purchase added successfully
[usePaverAppState] State saved to localStorage successfully
```

**If you see these logs** ✅ → Data WAS added to state and saved

**If you DON'T see these logs** ❌ → The form wasn't submitted properly

---

### Step 2: Use the StorageDebugger Tool
In the browser console, run these commands:

```javascript
// Check all stored data
StorageDebugger.getAllData()

// Test if localStorage is working
StorageDebugger.testStorage()

// Watch localStorage in real-time
const watcher = StorageDebugger.watchStorage()
// Add some data...
StorageDebugger.stopWatch(watcher)

// Check storage size
StorageDebugger.getStorageSize()

// Clear all data (for testing)
StorageDebugger.clearAll()
```

---

### Step 3: Manually Check localStorage
1. **Go to**: DevTools → **Application** tab (or **Storage** in Firefox)
2. **Click**: Local Storage → Your website
3. **Look for these keys:**
   - `flyash_erp_state_v1` - FlyAsh purchases, sales, etc.
   - `paver_erp_state_v1` - Paver purchases, sales, etc.
   - `global_vendors_v1` - Vendors list

4. **Click each key** and look at the JSON data
5. **Check if your recent entry is there**

---

## Common Issues & Solutions

### Issue 1: "Form Submitted But No Logs"
**Problem**: You click Save but no console messages appear

**Solution**:
1. Check if the Submit button is actually doing anything
2. Open DevTools first BEFORE adding data
3. Look for any JavaScript errors in red in the console
4. Try refreshing the page and adding data again

**Possible Causes**:
- Form validation is blocking submission (check for error toasts)
- JavaScript error preventing execution
- Modal not properly connected to appState

---

### Issue 2: "Logs Show Success But Data Still Gone After Refresh"
**Problem**: Console shows "saved successfully" but data disappears after page refresh

**Solution**:
1. Run: `StorageDebugger.getAllData()` in console
2. Check if data is actually in localStorage
3. Run: `StorageDebugger.testStorage()` - should show "✅ localStorage is working"

**If testStorage fails**:
- Check if localStorage is enabled in your browser:
  - Chrome: Settings → Privacy → Cookies and Site Data → Check "Allow local data"
  - Firefox: No action needed (usually enabled)
  - Safari: Preferences → Privacy → "Manage Website Data" → Allow local storage
- Check if you're in Incognito/Private mode (localStorage doesn't persist there)

---

### Issue 3: "Getting QuotaExceededError"
**Problem**: Console shows error about storage quota exceeded

**Solution**:
1. Clear old data: Run `StorageDebugger.clearAll()` in console
2. Try adding data again
3. Check storage size: Run `StorageDebugger.getStorageSize()`

---

## Real-Time Monitoring Setup

**To watch localStorage changes in real-time:**

```javascript
// Start watching
const watcher = StorageDebugger.watchStorage(2000)

// Now add/edit data in the app
// Watch the console for messages like:
// [14:23:45] ✅ FlyAsh data changed: 45KB → 48KB

// When done, stop watching:
StorageDebugger.stopWatch(watcher)
```

---

## Detailed Form Submission Flow

When you submit a form, here's what should happen:

```
1. Form Submit Button Clicked
   ↓
2. Console: [Modal] Form submitted
   ↓
3. Console: [Modal] XXX data to save: {...}
   ↓
4. Console: [Modal] Calling addPurchase
   ↓
5. Console: [useAppState] Adding purchase: {...}
   ↓
6. Console: [useAppState] Purchase added successfully
   ↓
7. Console: [useAppState] State saved to localStorage successfully
   ↓
8. Modal Closes
   ↓
9. Data Shows in List
```

**If it stops at any step, something is wrong at that point.**

---

## What Each Log Message Means

| Log Message | Meaning |
|---|---|
| `[PurchaseModal] Form submitted` | Form validation passed, submission began |
| `[PurchaseModal] XXX data to save` | Data is ready to be saved |
| `[PurchaseModal] Calling addPurchase` | Sending data to state management |
| `[useAppState] Adding purchase` | State hook received the data |
| `[useAppState] Purchase added successfully` | State was updated with new data |
| `[useAppState] State saved to localStorage successfully` | Data was written to browser storage ✅ |

---

## Export Your Data

To see exactly what's stored:

```javascript
// Export and inspect all data
const allData = StorageDebugger.exportData()
console.log(allData)

// Or just FlyAsh purchases:
const flyashData = JSON.parse(localStorage.getItem('flyash_erp_state_v1'))
console.log(flyashData.purchases)
```

---

## Test Data Persistence

**Test if localStorage is truly persisting:**

1. Add a purchase and note the exact details
2. Open console and run: `StorageDebugger.getAllData()`
3. **Refresh the page** (Cmd+R or Ctrl+R)
4. Run again: `StorageDebugger.getAllData()`
5. **Your purchase should still be there** ✅

---

## Reporting Issues

When asking for help, include:

1. **Console logs** when you tried to add data
2. **Output of** `StorageDebugger.getAllData()`
3. **Output of** `StorageDebugger.testStorage()`
4. **Browser type and version**
5. **Whether you're in Incognito/Private mode**

---

## Next Investigation Steps

If data is still not persisting after checking all of the above:

1. **Check browser compatibility** - Try a different browser (Chrome, Firefox)
2. **Check for browser extensions** - Disable ad blockers, privacy extensions
3. **Check localStorage availability** in DevTools → Application → Storage → Local Storage
4. **Check for JavaScript errors** in Console tab (look for red error messages)
5. **Try in Incognito mode** to rule out extensions

---

**Last Updated**: 2025-03-28  
**Status**: ✅ Enhanced with detailed logging and debugging tools
