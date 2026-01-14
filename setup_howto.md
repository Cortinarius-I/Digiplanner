# Setup Guide - NoteNote 2026 Digital Planner

Complete setup instructions for configuring and running the NoteNote Digital Planner.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Google API Configuration](#google-api-configuration)
3. [Local Development Setup](#local-development-setup)
4. [Configuration Files](#configuration-files)
5. [Testing](#testing)
6. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- **Web Browser**: Chrome, Safari, or Edge (latest version)
- **Text Editor**: VS Code, Sublime Text, or similar
- **Local Server**: One of the following:
  - Python 3 (recommended)
  - Node.js
  - PHP
  - VS Code Live Server extension

### Required Files
- **NoteNote 2026 Composition Planner PDF** (470 pages)
  - Download from NoteNote official website
  - File size: ~50MB
  - Place in `digiplanner-lite/` folder

### Google Account
- Gmail account for Google API access
- Access to [Google Cloud Console](https://console.cloud.google.com)

---

## Google API Configuration

### Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click "Select a project" → "New Project"
3. Project name: `NoteNote Planner`
4. Organization: (leave as is)
5. Click "Create"
6. Wait for project creation (~30 seconds)

### Step 2: Enable Required APIs

1. In Google Cloud Console, select your project
2. Go to "APIs & Services" → "Library"
3. Search and enable the following APIs:
   - ✅ **Google Calendar API**
   - ✅ **Google Drive API**
   - ✅ **Google Photos Library API**

For each API:
1. Click the API name
2. Click "Enable"
3. Wait for confirmation

### Step 3: Create OAuth 2.0 Credentials

#### Create OAuth Consent Screen
1. Go to "APIs & Services" → "OAuth consent screen"
2. User Type: **External**
3. Click "Create"
4. Fill in required fields:
   - App name: `NoteNote Digital Planner`
   - User support email: (your email)
   - Developer contact: (your email)
5. Click "Save and Continue"
6. Scopes: Click "Add or Remove Scopes"
   - Search for: `calendar`, `drive.file`, `photoslibrary.readonly`
   - Select:
     - `https://www.googleapis.com/auth/calendar`
     - `https://www.googleapis.com/auth/drive.file`
     - `https://www.googleapis.com/auth/photoslibrary.readonly`
   - Click "Update"
7. Click "Save and Continue"
8. Test users: Add your Gmail address
9. Click "Save and Continue"
10. Review and click "Back to Dashboard"

#### Create OAuth 2.0 Client ID
1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "OAuth client ID"
3. Application type: **Web application**
4. Name: `NoteNote Planner Web Client`
5. Authorized JavaScript origins:
   - Add `http://localhost:8000` (for local testing)
   - Add `http://localhost:8765` (alternative port)
   - Add `https://YOUR_USERNAME.github.io` (for GitHub Pages)
6. Authorized redirect URIs:
   - Add `http://localhost:8000`
   - Add `https://YOUR_USERNAME.github.io`
7. Click "Create"
8. **IMPORTANT**: Copy the Client ID and Client Secret
   - Client ID format: `XXXXXXXXXXXX-YYYYYYYYYYYYYYYYYYYY.apps.googleusercontent.com`
   - Save these securely!

### Step 4: Create API Key

1. Go to "APIs & Services" → "Credentials"
2. Click "Create Credentials" → "API key"
3. Copy the API key
4. Click "Restrict Key" (recommended):
   - Application restrictions: HTTP referrers
   - Website restrictions:
     - `http://localhost:8000/*`
     - `https://YOUR_USERNAME.github.io/*`
   - API restrictions: Restrict key
     - Select: Calendar API, Drive API, Photos Library API
5. Click "Save"

---

## Local Development Setup

### Option 1: Python 3 (Recommended)

```bash
# Navigate to project folder
cd /path/to/Digiplanner/digiplanner-lite

# Start server on port 8000
python3 -m http.server 8000

# Server will start at http://localhost:8000
```

### Option 2: Node.js (http-server)

```bash
# Install http-server globally (one-time)
npm install -g http-server

# Navigate to project folder
cd /path/to/Digiplanner/digiplanner-lite

# Start server
http-server -p 8000

# Server will start at http://localhost:8000
```

### Option 3: VS Code Live Server

1. Install "Live Server" extension in VS Code
2. Open `digiplanner-lite` folder in VS Code
3. Right-click `index.html`
4. Select "Open with Live Server"
5. Server will start (usually on port 5500)

### Option 4: PHP Built-in Server

```bash
cd /path/to/Digiplanner/digiplanner-lite
php -S localhost:8000
```

---

## Configuration Files

### Update Google API Credentials

You need to update **3 JavaScript files** with your Google API credentials:

#### File 1: js/calendar-sync.js

**Lines 9-10**:
```javascript
const CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const API_KEY = 'YOUR_API_KEY';
```

Replace with your actual credentials:
```javascript
const CLIENT_ID = '123456789-abcdefghijklmnop.apps.googleusercontent.com';
const API_KEY = 'AIzaSyAaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPp';
```

#### File 2: js/google-photos.js

**Lines 9-10**:
```javascript
const CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const API_KEY = 'YOUR_API_KEY';
```

Update same as above (use same credentials).

#### File 3: js/google-drive-backup.js

**Lines 9-10**:
```javascript
const CLIENT_ID = 'YOUR_CLIENT_ID.apps.googleusercontent.com';
const API_KEY = 'YOUR_API_KEY';
```

Update same as above (use same credentials).

### Important Notes:
- ⚠️ **Use the same CLIENT_ID and API_KEY in all three files**
- ⚠️ **Never commit credentials to public GitHub repositories**
- ⚠️ **Create a `.env.example` file with placeholder values**
- ⚠️ **Add actual credentials to `.env` (gitignored)**

### Environment Variables (Optional - Advanced)

Create a separate `config.js` file:

```javascript
// config.js (gitignored)
const GOOGLE_CONFIG = {
    CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    API_KEY: 'YOUR_API_KEY'
};
```

Then reference in other files:
```javascript
const CLIENT_ID = GOOGLE_CONFIG.CLIENT_ID;
const API_KEY = GOOGLE_CONFIG.API_KEY;
```

Add to `.gitignore`:
```
config.js
.env
```

---

## Testing

### Local Testing Checklist

#### 1. Basic PDF Loading
- [ ] Start local server
- [ ] Open `http://localhost:8000` in browser
- [ ] Click "Load Your Planner PDF"
- [ ] Select NoteNote 2026 PDF
- [ ] Verify PDF renders correctly
- [ ] Navigate to page 2, 10, 50 (test navigation)

#### 2. Drawing Tools
- [ ] Press `Tab` to enter Draw mode
- [ ] Select Pen tool, draw a line
- [ ] Select Highlighter, draw over line
- [ ] Select Eraser, erase part of line
- [ ] Press `Ctrl+Z` to undo
- [ ] Press `Ctrl+Y` to redo
- [ ] Navigate to different page and back
- [ ] Verify drawing persists

#### 3. Google Calendar (OAuth Test)
- [ ] Click right panel → "Calendar" button
- [ ] Click "Sign In with Google"
- [ ] Verify OAuth consent screen appears
- [ ] Grant permissions
- [ ] Verify no errors in browser console
- [ ] Click "Fetch Events"
- [ ] Verify events appear (if you have any)

#### 4. Google Photos (OAuth Test)
- [ ] Click "Google Photos" button
- [ ] Click "Sign In"
- [ ] Grant permissions
- [ ] Click "List Albums"
- [ ] Verify albums appear (if you have any)

#### 5. Google Drive Backup (OAuth Test)
- [ ] Click "Backup" button
- [ ] Click "Sign In"
- [ ] Grant permissions
- [ ] Click "Backup to Drive"
- [ ] Wait for completion
- [ ] Open Google Drive in browser
- [ ] Verify "NoteNote Backups" folder exists
- [ ] Verify PDF and JSON files are present

### Browser Console Debugging

Open browser Developer Tools (F12):

**Check for errors**:
```javascript
// Console should show:
✅ "NoteNote 2026 Digital Planner - Initializing..."
✅ "IndexedDB initialized successfully"
✅ "UI Manager initialized"
✅ "PDF Viewer initialized"
✅ "Drawing Layer initialized"
✅ "App initialized successfully"
```

**Common errors and fixes**:
```javascript
// Error: "CLIENT_ID not found"
→ Update CLIENT_ID in js/calendar-sync.js

// Error: "redirect_uri_mismatch"
→ Add localhost:8000 to OAuth authorized origins

// Error: "API key not valid"
→ Check API key restrictions in Google Cloud Console

// Error: "Access blocked: Authorization Error"
→ Add your email to test users in OAuth consent screen
```

### Network Tab Debugging

1. Open Developer Tools → Network tab
2. Click "Calendar" → "Sign In"
3. Check for requests to:
   - `accounts.google.com` (OAuth)
   - `www.googleapis.com/calendar` (Calendar API)
4. Verify HTTP 200 responses
5. Check request headers include `Authorization: Bearer ...`

---

## Troubleshooting

### OAuth Not Working

**Symptom**: "Error: CLIENT_ID not found" or blank OAuth popup

**Solution**:
1. Verify CLIENT_ID is correctly pasted in all 3 files
2. Check for extra spaces or quotes
3. Verify CLIENT_ID ends with `.apps.googleusercontent.com`
4. Clear browser cache and reload

---

### "redirect_uri_mismatch" Error

**Symptom**: OAuth popup shows error about redirect URI

**Solution**:
1. Go to Google Cloud Console → Credentials
2. Edit OAuth 2.0 Client ID
3. Add exact URL to "Authorized JavaScript origins":
   - `http://localhost:8000` (NO trailing slash)
4. Add to "Authorized redirect URIs":
   - `http://localhost:8000` (NO trailing slash)
5. Save and wait 5 minutes for changes to propagate
6. Try again

---

### API Key Not Working

**Symptom**: "API key not valid" or "API key has been restricted"

**Solution**:
1. Go to Google Cloud Console → Credentials
2. Click on API Key
3. Check "Application restrictions":
   - Select "HTTP referrers"
   - Add `http://localhost:8000/*` (WITH trailing /*)
4. Check "API restrictions":
   - Select "Restrict key"
   - Ensure Calendar API, Drive API, Photos API are checked
5. Save and retry

---

### PDF Not Loading

**Symptom**: Upload screen doesn't accept PDF or PDF doesn't render

**Solution**:
1. Verify PDF file is valid (open in Adobe Reader)
2. Check file size (should be ~50MB)
3. Check browser console for errors
4. Try different browser (Safari if using Chrome, vice versa)
5. Clear IndexedDB:
   ```javascript
   // In browser console:
   indexedDB.deleteDatabase('NoteNotePlanner');
   location.reload();
   ```

---

### Drawing Not Working

**Symptom**: Can't draw on PDF

**Solution**:
1. Verify you're in **Draw mode** (press Tab)
2. Check cursor is crosshair (not pointer)
3. Check browser console for errors
4. Verify canvas element exists:
   ```javascript
   // In console:
   document.getElementById('drawing-canvas')
   // Should return: <canvas id="drawing-canvas">
   ```
5. Try different tool (Pen, Highlighter, Eraser)

---

### Google API Quota Exceeded

**Symptom**: "Error: Quota exceeded for quota metric 'Queries' and limit 'Queries per day'"

**Solution**:
1. Wait 24 hours for quota reset
2. Check quota usage in Google Cloud Console → APIs & Services → Dashboard
3. For production, request quota increase
4. Optimize API calls (reduce frequency)

---

### IndexedDB Full

**Symptom**: "QuotaExceededError: Failed to execute 'put' on 'IDBObjectStore'"

**Solution**:
1. Check storage usage:
   ```javascript
   // In console:
   App.getStorageStats();
   ```
2. Clear old data via Settings → Clear All Data
3. Delete photos (largest storage users)
4. Backup to Google Drive before clearing
5. Request more storage:
   ```javascript
   navigator.storage.persist();
   ```

---

### Service Worker Not Updating

**Symptom**: Changes to code not reflecting in browser

**Solution**:
1. Hard refresh: `Ctrl+Shift+R` (Windows) or `Cmd+Shift+R` (Mac)
2. Clear cache:
   - Chrome: DevTools → Application → Clear storage
   - Safari: Develop → Empty Caches
3. Unregister service worker:
   ```javascript
   // In console:
   navigator.serviceWorker.getRegistrations().then(registrations => {
       registrations.forEach(r => r.unregister());
   });
   location.reload();
   ```

---

### Apple Pencil Not Working

**Symptom**: No pressure sensitivity or drawing doesn't work with Apple Pencil

**Solution**:
1. Verify you're on iPad with Safari
2. Check Apple Pencil is paired (Settings → Bluetooth)
3. Verify you're in Draw mode (Tab key)
4. Try different app to test Pencil (Notes app)
5. Restart iPad if needed
6. Check browser supports Pointer Events API:
   ```javascript
   // In console:
   'PointerEvent' in window  // Should be true
   ```

---

## Advanced Configuration

### Custom PDF Path

To load a different PDF by default, modify `js/pdf-viewer.js`:

```javascript
// Find the autoLoadPDF function and add:
const DEFAULT_PDF_PATH = '/path/to/your/custom.pdf';
```

### Adjust Storage Limits

To increase photo storage, modify `js/photo-manager.js`:

```javascript
// Line ~150 (compression settings)
const MAX_WIDTH = 1500;   // Increase from 1000
const MAX_HEIGHT = 1500;  // Increase from 1000
```

⚠️ Warning: Larger photos = more storage usage

### Disable Google Features

To disable Google APIs entirely (offline-only mode):

1. Comment out in `index.html`:
```html
<!-- <script src="js/calendar-sync.js"></script> -->
<!-- <script src="js/google-photos.js"></script> -->
<!-- <script src="js/google-drive-backup.js"></script> -->
```

2. Hide buttons in `index.html`:
```html
<!-- <button id="calendar-btn">Calendar</button> -->
<!-- <button id="google-photos-btn">Photos</button> -->
<!-- <button id="backup-btn">Backup</button> -->
```

---

## Next Steps

After completing setup and testing locally:
1. See [deploy_howto.md](deploy_howto.md) for GitHub Pages deployment
2. See [detailed_consolidated_documentation.md](detailed_consolidated_documentation.md) for full technical docs
3. See [changelog.md](changelog.md) for version history

---

**Setup Version**: 1.0
**Last Updated**: 2026-01-11
