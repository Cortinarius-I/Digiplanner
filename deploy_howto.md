# Deployment Guide - NoteNote 2026 Digital Planner

Complete instructions for deploying the NoteNote Digital Planner to GitHub Pages.

## Table of Contents
1. [Pre-Deployment Checklist](#pre-deployment-checklist)
2. [GitHub Repository Setup](#github-repository-setup)
3. [GitHub Pages Deployment](#github-pages-deployment)
4. [Google API Configuration Update](#google-api-configuration-update)
5. [iPad Installation](#ipad-installation)
6. [Post-Deployment Testing](#post-deployment-testing)
7. [Maintenance & Updates](#maintenance--updates)

---

## Pre-Deployment Checklist

### ✅ Before You Deploy

- [ ] Local testing complete (all features working)
- [ ] Google API credentials configured
- [ ] PDF file included in project folder
- [ ] Git installed on your computer
- [ ] GitHub account created
- [ ] Test browser: Chrome, Safari, or Edge
- [ ] Code reviewed for any hardcoded sensitive data
- [ ] `.gitignore` file includes sensitive files

### Create .gitignore File

Create `.gitignore` in project root:

```gitignore
# Environment & Config
.env
config.js
.DS_Store

# IDE
.vscode/
.idea/
*.swp
*.swo

# Logs
*.log
npm-debug.log*

# OS
Thumbs.db
```

### Remove Sensitive Data

**CRITICAL**: Never commit Google API credentials to public repositories!

**Option 1**: Use placeholder values (recommended)
```javascript
// In js/calendar-sync.js, js/google-photos.js, js/google-drive-backup.js
const CLIENT_ID = 'YOUR_CLIENT_ID_HERE.apps.googleusercontent.com';
const API_KEY = 'YOUR_API_KEY_HERE';
```

Users will need to add their own credentials after forking.

**Option 2**: Use environment config file
```javascript
// Create config.example.js (committed to repo)
const GOOGLE_CONFIG = {
    CLIENT_ID: 'YOUR_CLIENT_ID_HERE',
    API_KEY: 'YOUR_API_KEY_HERE'
};

// Create config.js (gitignored, user creates locally)
const GOOGLE_CONFIG = {
    CLIENT_ID: 'actual-client-id',
    API_KEY: 'actual-api-key'
};
```

---

## GitHub Repository Setup

### Step 1: Create GitHub Repository

1. Go to [github.com](https://github.com)
2. Sign in to your account
3. Click "+" (top right) → "New repository"
4. Repository settings:
   - **Name**: `notenote-planner` (or your preferred name)
   - **Description**: "Digital planner PWA for NoteNote 2026 Composition Planner"
   - **Visibility**: Public (for GitHub Pages)
   - **Initialize**: Do NOT check "Add README" (we already have one)
5. Click "Create repository"

### Step 2: Initialize Git Locally

```bash
# Navigate to project directory
cd /path/to/Digiplanner/digiplanner-lite

# Initialize git (if not already)
git init

# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: NoteNote 2026 Digital Planner

- Complete PDF annotation system
- Drawing tools with Apple Pencil support
- Google Calendar, Photos, Drive integration
- Search functionality
- Offline PWA support
- Phase 4 complete"

# Add GitHub remote (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/notenote-planner.git

# Verify remote
git remote -v

# Push to GitHub
git branch -M main
git push -u origin main
```

### Step 3: Verify Upload

1. Go to `https://github.com/YOUR_USERNAME/notenote-planner`
2. Verify all files are present:
   - ✅ index.html
   - ✅ manifest.json
   - ✅ service-worker.js
   - ✅ css/styles.css
   - ✅ js/*.js (14 files)
   - ✅ NoteNote_2025_Stickers/ (37 images)
   - ✅ README.md
   - ✅ Other documentation

---

## GitHub Pages Deployment

### Step 1: Enable GitHub Pages

1. Go to repository on GitHub
2. Click "Settings" tab
3. Scroll to "Pages" section (left sidebar)
4. Source:
   - **Branch**: main
   - **Folder**: / (root)
5. Click "Save"
6. Wait ~1 minute for deployment
7. GitHub will show: "Your site is published at https://YOUR_USERNAME.github.io/notenote-planner/"

### Step 2: Configure Custom Domain (Optional)

If you want a custom domain (e.g., `planner.yourdomain.com`):

1. In GitHub Pages settings, enter custom domain
2. Check "Enforce HTTPS"
3. In your domain provider (GoDaddy, Namecheap, etc.):
   - Add CNAME record: `planner` → `YOUR_USERNAME.github.io`
4. Wait for DNS propagation (5-60 minutes)
5. Verify at custom domain

### Step 3: Test Deployment

1. Open browser (Safari on iPad recommended)
2. Navigate to: `https://YOUR_USERNAME.github.io/notenote-planner/`
3. Wait for page load
4. Verify:
   - [ ] Page loads without errors
   - [ ] PDF upload screen appears
   - [ ] Upload PDF works
   - [ ] Drawing tools work
   - [ ] No console errors (F12 → Console)

---

## Google API Configuration Update

### Update OAuth Authorized Origins

After deployment, you MUST update Google Cloud Console:

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Select project: "NoteNote Planner"
3. Go to "APIs & Services" → "Credentials"
4. Click on OAuth 2.0 Client ID
5. Add to **Authorized JavaScript origins**:
   ```
   https://YOUR_USERNAME.github.io
   ```
6. Add to **Authorized redirect URIs**:
   ```
   https://YOUR_USERNAME.github.io/notenote-planner/
   ```
7. Click "Save"
8. **Wait 5-10 minutes** for changes to propagate

### Update API Key Restrictions

1. In Google Cloud Console → Credentials
2. Click on API Key
3. Under "Website restrictions", add:
   ```
   https://YOUR_USERNAME.github.io/*
   ```
4. Save

### Test OAuth After Update

1. Open deployed app: `https://YOUR_USERNAME.github.io/notenote-planner/`
2. Click "Calendar" button
3. Click "Sign In with Google"
4. Verify OAuth popup appears (not error)
5. Grant permissions
6. Verify success (no redirect errors)

---

## iPad Installation

### Install to Home Screen

1. Open **Safari** on iPad (NOT Chrome)
2. Navigate to: `https://YOUR_USERNAME.github.io/notenote-planner/`
3. Wait for full page load
4. Tap **Share** button (square with arrow)
5. Scroll and tap **"Add to Home Screen"**
6. Settings:
   - **Name**: "NoteNote Planner" (or customize)
   - **Icon**: Auto-generated from manifest.json
7. Tap **"Add"** (top right)
8. App icon appears on home screen

### Verify PWA Installation

1. Tap app icon on home screen
2. App should open **fullscreen** (no Safari UI)
3. Status bar color should match app theme
4. Verify:
   - [ ] Fullscreen mode
   - [ ] No browser address bar
   - [ ] Smooth navigation
   - [ ] Drawing works
   - [ ] Offline functionality (airplane mode test)

### Configure iPad Settings (Optional)

**Prevent accidental touches**:
1. Settings → Accessibility → Touch → AssistiveTouch → On
2. Settings → Notes → Only Note App Draws

**Apple Pencil settings**:
1. Settings → Apple Pencil → Double Tap → Switch between tools

---

## Post-Deployment Testing

### Full Feature Test (on iPad)

#### 1. PDF & Navigation
- [ ] Upload NoteNote 2026 PDF
- [ ] Navigate to page 10
- [ ] Close app (home button)
- [ ] Reopen app
- [ ] Verify PDF auto-loads to page 10
- [ ] Test page navigation (prev/next)
- [ ] Test page number jump
- [ ] Test PDF hyperlinks (select mode)
- [ ] Test thumbnail view

#### 2. Drawing System
- [ ] Enter draw mode (Tab)
- [ ] Draw with Pen tool
- [ ] Draw with Highlighter tool
- [ ] Erase with Eraser tool
- [ ] Test Apple Pencil pressure
- [ ] Undo drawing (Ctrl+Z)
- [ ] Redo drawing (Ctrl+Y)
- [ ] Navigate to different page and back
- [ ] Verify drawing persists
- [ ] Close app and reopen
- [ ] Verify drawing still there

#### 3. Annotations
- [ ] Enter select mode
- [ ] Add text box
- [ ] Change font, size, color
- [ ] Reposition text (Alt+Drag)
- [ ] Delete text box
- [ ] Add sticker
- [ ] Rotate and resize sticker
- [ ] Delete sticker
- [ ] Upload photo
- [ ] Change photo frame
- [ ] Add photo caption
- [ ] Delete photo

#### 4. Google Integration
- [ ] Sign in to Google Calendar
- [ ] Fetch calendar events
- [ ] Verify events display on pages
- [ ] Create new event
- [ ] Sign in to Google Photos
- [ ] List albums
- [ ] Insert photo from album
- [ ] Sign in to Google Drive
- [ ] Backup annotated PDF
- [ ] Verify backup in Drive
- [ ] Restore from backup

#### 5. Search & Export
- [ ] Open search (/ key)
- [ ] Search for text in PDF
- [ ] Search for annotation text
- [ ] Navigate to search result
- [ ] Export annotated PDF
- [ ] Verify exported PDF includes drawings

#### 6. Offline Functionality
- [ ] Enable airplane mode
- [ ] Open app from home screen
- [ ] Verify PDF loads
- [ ] Verify drawings work
- [ ] Add text, stickers, photos
- [ ] Navigate pages
- [ ] Verify Google features show error (expected)
- [ ] Disable airplane mode
- [ ] Verify sync resumes

### Performance Testing

**Lighthouse Audit**:
1. Open deployed app in Chrome Desktop
2. Press F12 → Lighthouse tab
3. Run audit (Mobile, All categories)
4. Target scores:
   - Performance: > 85
   - Accessibility: > 90
   - Best Practices: > 90
   - SEO: > 85
   - PWA: Pass all

**Load Time**:
- First load: < 3 seconds
- Cached load: < 1 second
- Page navigation: < 500ms
- Drawing responsiveness: 60fps

---

## Maintenance & Updates

### Making Updates

#### Code Changes

```bash
# Make changes to files locally
# Test changes locally first!

# Stage changes
git add .

# Commit with descriptive message
git commit -m "Fix: Correct hyperlink coordinate transformation

- Use viewport.convertToViewportPoint() for accurate conversion
- Fix top/right panel hyperlinks not working
- Add debug logging for click detection"

# Push to GitHub
git push origin main

# GitHub Pages will auto-deploy in ~1 minute
```

#### Force Users to Update (Clear Cache)

If you make critical changes and users have old cached version:

**Option 1**: Update Service Worker version
```javascript
// In service-worker.js
const CACHE_VERSION = 'v2'; // Increment version number
```

**Option 2**: Clear cache programmatically
```javascript
// Add to app.js init
if ('serviceWorker' in navigator) {
    caches.keys().then(keys => {
        keys.forEach(key => caches.delete(key));
    });
}
```

**Option 3**: Instruct users to hard refresh
- Safari: Long-press Reload button → "Reload Without Content Blockers"
- Chrome: Ctrl+Shift+R / Cmd+Shift+R

### Monitor Usage (Analytics)

**Google Analytics** (optional):

1. Create GA4 property
2. Add tracking code to `index.html`:
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>
```

Track:
- Page views
- PDF uploads
- Drawing tool usage
- Google API usage
- Error rates

### Monitor Google API Quotas

1. Go to Google Cloud Console
2. APIs & Services → Dashboard
3. Monitor usage:
   - Calendar API: 1M requests/day
   - Drive API: 1B requests/day
   - Photos API: 10K requests/day
4. Request quota increase if needed

### Backup Strategy

**Weekly backups**:
1. Clone repository locally
2. Export all user data (JSON)
3. Store on external drive
4. Keep versioned backups

**Disaster recovery**:
1. Users have Google Drive backups (automated)
2. Repository history on GitHub (code versioned)
3. Local git clone (full history)

---

## Troubleshooting Deployment

### "404 Page Not Found" After Deploy

**Cause**: GitHub Pages not enabled or wrong branch

**Solution**:
1. Check Settings → Pages → Branch is "main"
2. Verify index.html is in root (not in subfolder)
3. Wait 5 minutes and retry
4. Check repository is public

### HTTPS Certificate Issues

**Cause**: Custom domain DNS not configured

**Solution**:
1. Wait 24-48 hours for DNS propagation
2. Verify CNAME record points to YOUR_USERNAME.github.io
3. Re-enable "Enforce HTTPS" in GitHub Pages settings

### OAuth Redirect Errors

**Cause**: Authorized origins not updated

**Solution**:
1. Double-check origins in Google Cloud Console
2. Ensure HTTPS (not HTTP)
3. Ensure no trailing slash in origins
4. Wait 10 minutes for propagation
5. Clear browser cache

### Service Worker Not Caching

**Cause**: HTTPS required for service workers

**Solution**:
1. Verify site is HTTPS (lock icon in address bar)
2. Check service worker registration in DevTools → Application
3. Manually register:
   ```javascript
   navigator.serviceWorker.register('/service-worker.js');
   ```

### Large Files Not Loading

**Cause**: GitHub Pages has 100MB file size limit

**Solution**:
1. Check PDF file size (should be ~50MB)
2. Compress images in stickers folder
3. Use Git LFS for large files:
   ```bash
   git lfs install
   git lfs track "*.pdf"
   git add .gitattributes
   ```

---

## Security Best Practices

### HTTPS Only
- ✅ Always use HTTPS (enforced by GitHub Pages)
- ❌ Never allow HTTP access (mixed content issues)

### API Key Protection
- ✅ Restrict API keys to specific domains
- ✅ Use OAuth for sensitive operations
- ❌ Never commit credentials to repository

### Content Security Policy

Add to `index.html`:
```html
<meta http-equiv="Content-Security-Policy" content="
    default-src 'self';
    script-src 'self' https://apis.google.com https://accounts.google.com https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com 'unsafe-eval';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data: https:;
    connect-src 'self' https://www.googleapis.com https://photoslibrary.googleapis.com;
    frame-src https://accounts.google.com;
">
```

### Regular Updates
- Update dependencies (PDF.js, pdf-lib, Dexie) quarterly
- Monitor security advisories
- Test updates in development first

---

## Next Steps After Deployment

1. ✅ Share app URL with users/testers
2. ✅ Create user documentation/tutorials
3. ✅ Set up bug tracking (GitHub Issues)
4. ✅ Monitor analytics and usage
5. ✅ Plan feature updates (see changelog.md)

---

**Deployment Version**: 1.0
**Last Updated**: 2026-01-11
**Status**: Production Ready ✅
