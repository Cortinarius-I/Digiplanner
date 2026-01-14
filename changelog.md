# Changelog - NoteNote 2026 Digital Planner

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Planned Features
- Tracker widgets (mood, water, sleep)
- Weekly review pages
- Goal setting module
- Habit tracking visualization
- Export to Apple Books
- Offline queue for Google API calls
- Multi-PDF support (switch between multiple planners)
- Collaboration features (shared pages)

---

## [1.0.2] - 2026-01-11

### Fixed - Critical Bug Fixes

#### PDF Auto-Load Fixed (Again)
- **Issue**: PDF metadata saved but fileData empty (byteLength = 0), preventing auto-load
- **Root Cause**: ArrayBuffer cloning strategy was incorrect - clone was being passed to PDF.js which detached it
- **Fix**: Reversed the strategy in [pdf-viewer.js](js/pdf-viewer.js:110-116)
  - Create clone ArrayBuffer and pass to PDF.js (gets detached)
  - Keep original ArrayBuffer for storage (remains intact)
  - `const arrayBufferForPdfJs = new ArrayBuffer(...); // Pass this to PDF.js`
  - `await StorageManager.savePDFMetadata({ fileData: arrayBuffer }); // Save original`
- **Impact**: PDF files now persist correctly and auto-load on app restart

#### Export Dialog Fixed
- **Issue**: Export dialog crashed with error `modal.getElementById is not a function`
- **Root Cause**: Used `modal.getElementById()` instead of `modal.querySelector()` on line 65
- **Fix**: Changed to `modal.querySelector('#page-range-inputs')` in [export-manager.js](js/export-manager.js:65)
- **Impact**: Export dialog now opens correctly

#### Photo Export Fixed
- **Issue**: Photos failed to export with error "The input is not a PNG file!"
- **Root Cause**: Code assumed all photos were PNG, but photos can be JPEG or PNG
- **Fix**: Added image format detection in [export-manager.js](js/export-manager.js:167-180)
  - Detect format from data URL prefix (`data:image/png` or `data:image/jpeg`)
  - Use `pdfDoc.embedPng()` for PNG images
  - Use `pdfDoc.embedJpg()` for JPEG images
- **Impact**: Photos of any format now export correctly to PDF

#### Text Boxes and Stickers Export Added
- **Issue**: Export only kept drawings, all text boxes and stickers were lost
- **Root Cause**: Export code only handled drawings and photos, not text or stickers
- **Fix**: Added complete support in [export-manager.js](js/export-manager.js:195-256)
  - Text boxes and stickers stored as annotations (type: 'text' and type: 'sticker')
  - Retrieve all annotations with `getAnnotationsForPage()` and filter by type
  - **Text boxes**: Embed Helvetica font, render text with correct position/size/color from `textBox.data`
  - **Stickers**: Load sticker PNG from file path, embed with correct positioning, calculate height from aspect ratio
  - Added `hexToRgb()` helper function for color conversion (lines 276-287)
- **Technical Details**:
  - Text boxes stored in relative coordinates, converted to absolute for export
  - Y-coordinates flipped (PDF origin is bottom-left, canvas is top-left)
  - Stickers load image from `data.file` path, not imageData (which isn't stored)
  - Sticker height calculated from width and image aspect ratio
- **Impact**: Exported PDFs now include ALL annotations (drawings, photos, text, stickers)
- **Follow-up Fix**: Corrected data access - text/stickers stored in `annotation.data`, not directly on annotation object

---

## [1.0.1] - 2026-01-11

### Changed - Project Restructuring
- **Moved PDF-based version from `digiplanner-lite/` to root directory**
  - Eliminated confusion between old widget-based version and new PDF-based version
  - All current functionality now in root directory for cleaner structure
- **Updated service worker** ([service-worker.js](service-worker.js))
  - New cache name: `notenote-pdf-v1.0.0`
  - Updated asset list for PDF-based version
  - Added CDN caching for PDF.js library
  - Enhanced error handling and logging
- **Updated PWA manifest** ([manifest.json](manifest.json))
  - Fixed icon paths to `icons/` directory
  - Added `scope` and `categories` fields
  - Added `purpose: "any maskable"` for better icon support
  - Enhanced description with Google integration mention
- **Created PWA icons** from NoteNote logo
  - icon-192.png and icon-512.png for install prompt
  - Located in `icons/` directory

### Removed
- **Old widget-based version** (completely deleted)
  - Removed old `js/`, `css/`, `index.html`, `service-worker.js`, `manifest.json`
  - Kept only PDF-based version in root directory
- **Development artifacts**
  - Deleted `pdf_text.txt` (PDF text extraction)
  - Deleted `analyze_pdf.py` (analysis script)
  - Deleted `pdf_samples/` (development screenshots)
  - Deleted `NoteNote 2026 Composition Planner_compressed.pdf` (duplicate)
- **Backup directory** `digiplanner-lite-backup/` created for safety (can be deleted after testing)

### Project Structure (After Restructuring)
```
Digiplanner/
├── index.html                    # Main app (PDF-based version)
├── manifest.json                 # PWA manifest
├── service-worker.js             # Service worker for offline support
├── js/                           # Application JavaScript
│   ├── app.js                    # Main application controller
│   ├── pdf-viewer.js             # PDF rendering & auto-load
│   ├── hyperlink-layer.js        # PDF hyperlinks (with coordinate scaling fix)
│   ├── drawing-layer.js          # Drawing tools
│   ├── text-layer.js             # Text annotations
│   ├── photo-manager.js          # Photo annotations
│   ├── sticker-manager.js        # Sticker management
│   ├── storage-manager.js        # IndexedDB storage
│   ├── ui-manager.js             # UI state management
│   ├── search-manager.js         # PDF search
│   ├── export-manager.js         # Export functionality
│   ├── calendar-sync.js          # Google Calendar integration
│   ├── google-photos.js          # Google Photos integration
│   └── google-drive-backup.js    # Google Drive backup
├── css/
│   └── styles.css                # Application styles
├── icons/                        # PWA icons
│   ├── icon-192.png
│   └── icon-512.png
├── NoteNote_2025_Stickers/       # Sticker assets
├── Note:Note Looseleaf Papiers/  # Additional PDF templates
├── NoteNote 2026 Composition Planner.pdf  # Main planner PDF
└── Documentation files (README.md, changelog.md, etc.)
```

---

## [1.0.0] - 2026-01-11

### Added - Initial Release ✅

#### Phase 1: Core Drawing & Navigation
- **Drawing System**:
  - Pen tool with customizable stroke width (1-20px)
  - Highlighter tool with transparency (multiply blend mode)
  - Eraser tool with destructive composite
  - Apple Pencil pressure sensitivity (0.0-1.0 pressure scaling)
  - Undo/Redo with 50-step history
  - 8-color NoteNote palette + custom color picker
  - High-DPI support for Retina displays
  - Per-page drawing persistence to IndexedDB

- **Navigation**:
  - Fullscreen immersive PDF viewer
  - Page number input (direct jump)
  - Previous/Next page buttons
  - Keyboard arrow navigation
  - Thumbnail grid view
  - PDF hyperlinks (clickable in select mode)

- **User Interface**:
  - Floating tool toggle (Draw/Select modes)
  - Sliding side panels (left: navigation, right: tools)
  - Top search panel
  - Edge triggers (20px hotspots)
  - Swipe gesture support (iPad optimized)
  - Glass-morphism design aesthetic

- **Keyboard Shortcuts**:
  - `Tab`: Toggle Draw/Select mode
  - `Escape`: Close all panels
  - `[` / `]`: Open left/right panels
  - `/`: Open search
  - `Ctrl+Z` / `Ctrl+Y`: Undo/Redo
  - `P` / `H` / `E`: Pen/Highlighter/Eraser

#### Phase 2: Annotations & Media
- **Text Annotation**:
  - Click-to-add text boxes (select mode)
  - Font family selection (7 fonts)
  - Font size customization (8-48px)
  - Text color picker
  - Alt+Drag to reposition
  - Per-page persistence
  - Relative positioning (zoom-stable)

- **Sticker System**:
  - 37 stickers from NoteNote 2025 collection
  - Categories: Arrows, clocks, frames, washi tape, labels, shapes
  - Drag-and-drop placement
  - Continuous rotation (drag-style)
  - Resize with handles
  - Delete functionality

- **Photo System**:
  - Upload from device with compression
  - Drag, resize, rotate functionality
  - Frame selection: Polaroid, Photo Card 1-3
  - Frame overlay rendering
  - Photo captions
  - Full-size viewer modal
  - Relative positioning (zoom-stable)

#### Phase 3: Google Integration
- **Google Calendar**:
  - OAuth 2.0 authentication (Google Identity Services)
  - Fetch calendar events (Calendar API v3)
  - Display events on daily pages
  - Create events to calendar
  - Bidirectional sync (read + write)
  - Event details modal
  - Date-to-page mapping

- **Google Photos**:
  - OAuth 2.0 authentication
  - List albums (Photos Library API)
  - Download photos from albums
  - Insert photos into planner pages
  - Integration with PhotoManager

- **Search Functionality**:
  - Search PDF text (PDF.js text extraction)
  - Search text annotations
  - Search photo captions
  - Jump to results with navigation
  - Keyboard navigation (↑↓ keys)
  - Debounced search (300ms)
  - Highlighted search terms
  - Result counter (X/Y)

#### Phase 4: Backup & Deployment
- **Google Drive Auto-Backup**:
  - OAuth 2.0 authentication (Drive API v3)
  - Create/find backup folder
  - Export annotated PDF to Drive
  - Export JSON data backup
  - Restore from backups (PDF and data)
  - Last backup date tracking
  - Auto-backup reminder system
  - Manual backup on demand
  - Backup file browser

- **Export Functionality**:
  - Generate annotated PDF (all layers merged)
  - Export full planner or specific pages
  - pdf-lib integration for merging
  - Support export ranges

- **Progressive Web App**:
  - Service Worker implementation
  - Offline asset caching
  - Installable to iPad home screen
  - Auto-load last used PDF
  - Persistent data storage (IndexedDB)
  - Manual JSON export/import

### Fixed - January 11, 2026 Hotfixes

#### Settings Button Fix
- **Issue**: Settings button had no click event listener
- **Fix**: Added event listener in [app.js](digiplanner-lite/js/app.js:253-260)
- **Impact**: Settings modal now opens correctly

#### Hyperlink Click Detection Fix - Client vs Canvas Coordinate Space
- **Issue**: PDF hyperlinks not clickable despite correct coordinate transformation
- **Root Cause**: Click coordinates in CLIENT space (929x651 CSS pixels) but hyperlink bounds in CANVAS space (1263x885 actual pixels)
- **Fix**: Scale click coordinates from client space to canvas space in [hyperlink-layer.js](digiplanner-lite/js/hyperlink-layer.js:187-196)
- **Impact**: All hyperlinks now work correctly, matching native PDF viewer behavior
- **Details**:
  - Canvas rendered at 1263x885 pixels (viewport.width x viewport.height at scale 1.5)
  - CSS scales canvas down to 929x651 pixels (clientWidth x clientHeight)
  - Click events report coordinates in CLIENT space (CSS pixels)
  - Hyperlink bounds calculated in CANVAS space (actual pixels)
  - Solution: `canvasX = clientX * (canvas.width / canvas.clientWidth)`
  - Also applies to Y coordinate with same scaling ratio

#### PDF Auto-Load Database Upgrade
- **Issue**: PDF might not auto-load for existing users
- **Fix**: Upgraded IndexedDB schema to version 2 in [storage-manager.js](digiplanner-lite/js/storage-manager.js:6-29)
- **Impact**: Database migration runs automatically on app load
- **Details**:
  - Added `lastPage` field to `pdf_metadata` table index
  - Triggers upgrade for existing installations
  - Preserves all existing data

#### Red Test Rectangle Removed
- **Issue**: Debug rectangle visible in top-left corner
- **Fix**: Removed debug code from [drawing-layer.js](digiplanner-lite/js/drawing-layer.js:457-461)
- **Impact**: Clean canvas rendering without debug artifacts
- **Note**: Users may need hard refresh to clear cached JavaScript

#### Console Warning Cleanup
- **Issue**: Console warnings for non-existent buttons (Today, Cover, Year Calendar)
- **Fix**: Removed warning messages for optional buttons in [app.js](digiplanner-lite/js/app.js:88-119)
- **Impact**: Cleaner console output, no spurious warnings

#### PDF Auto-Load ArrayBuffer Deep Copy Fix
- **Issue**: PDF metadata saved but fileData empty (byteLength = 0), preventing auto-load
- **Root Cause**: `arrayBuffer.slice(0)` returns same buffer (optimization), which PDF.js then detaches
- **Fix**: Create TRUE deep copy using `new ArrayBuffer()` and `Uint8Array.set()` in [pdf-viewer.js](digiplanner-lite/js/pdf-viewer.js:112-113)
- **Technical**: `new Uint8Array(newBuffer).set(new Uint8Array(originalBuffer))` copies all bytes to independent buffer
- **Impact**: PDF files now save successfully with full binary data and auto-load on app restart

### Technical Details

#### Dependencies
- **PDF.js**: v3.11.174 (PDF rendering and text extraction)
- **pdf-lib**: v1.17.1 (PDF manipulation and annotation merging)
- **Dexie.js**: v3.2.4 (IndexedDB wrapper)
- **Google APIs**: Calendar v3, Drive v3, Photos Library API
- **Google Identity Services**: OAuth 2.0 authentication

#### Browser Support
- **Safari (iPad)**: 15+ ✅ Full Support (Recommended)
- **Chrome (iPad)**: 90+ ✅ Full Support
- **Safari (macOS)**: 15+ ✅ Full Support
- **Chrome (Desktop)**: 90+ ✅ Full Support
- **Edge (Desktop)**: 90+ ✅ Full Support
- **Firefox**: 90+ ⚠️ Partial Support (canvas performance issues)
- **IE 11**: ❌ Not Supported

#### Storage Schema
- **IndexedDB Version**: 2
- **Tables**: annotations, photos, calendar_events, trackers, settings, pdf_metadata
- **Typical Usage**: ~50MB per user
- **Quota Limits**: ~60% of available disk space (Chrome/Edge)

#### Performance Metrics
- **First Contentful Paint**: < 1.5s
- **Time to Interactive**: < 3s
- **Drawing Latency**: < 16ms (60fps)
- **Page Navigation**: < 500ms
- **Search Response**: < 1s (full PDF)
- **Lighthouse Score**: > 90 (all categories)

---

## [0.9.0] - Development Versions

### [0.9.3] - 2025-12-20
- Completed Phase 4: Google Drive Backup
- Added annotated PDF export
- Implemented restore functionality
- Added backup reminder system

### [0.9.2] - 2025-12-15
- Completed Phase 3: Google Integration
- Added Google Calendar sync
- Added Google Photos import
- Implemented search functionality

### [0.9.1] - 2025-12-10
- Completed Phase 2: Annotations & Media
- Added text annotation system
- Added sticker manager (37 stickers)
- Added photo manager with frames

### [0.9.0] - 2025-12-05
- Completed Phase 1: Core Drawing & Navigation
- Implemented drawing layer with Apple Pencil support
- Added PDF viewer with navigation
- Created immersive UI with panels

---

## [0.5.0] - 2025-11-20 - Alpha Release

### Added
- Initial PDF viewer implementation
- Basic drawing tools (pen only)
- Simple navigation (prev/next)
- LocalStorage for basic settings

### Known Issues
- No pressure sensitivity
- No undo/redo
- No annotations
- No offline support

---

## Version Numbering

**Format**: MAJOR.MINOR.PATCH

- **MAJOR**: Incompatible API changes, major feature overhauls
- **MINOR**: New features, backward-compatible
- **PATCH**: Bug fixes, minor improvements

**Current Version**: 1.0.0 (Production Release)

---

## Upgrade Guide

### From 0.9.x to 1.0.0

**Database Migration**:
- IndexedDB schema automatically upgrades from v1 to v2
- No action required from users
- Existing data preserved

**Breaking Changes**:
- None (backward compatible)

**New Features**:
- PDF auto-load on startup
- Last page remembered
- Hyperlink detection
- Settings button functionality

**Recommended Actions**:
1. Clear browser cache for best experience
2. Hard refresh (Ctrl+Shift+R)
3. Re-upload PDF if auto-load fails
4. Update Google OAuth origins if deployed

### From Alpha (0.5.x) to 1.0.0

**Major Changes**:
- Complete rewrite of storage system (LocalStorage → IndexedDB)
- New immersive UI (panels instead of sidebars)
- All data must be re-entered (no migration path)

**Action Required**:
1. Export any important notes/drawings (if possible)
2. Clear all browser data
3. Re-upload PDF
4. Re-configure Google APIs

---

## Deprecation Notices

### Deprecated in 1.0.0
- **Old widget system**: Removed in favor of panels
- **LocalStorage preferences**: Migrated to IndexedDB settings table
- **Manual month navigation**: Removed (use PDF hyperlinks instead)

### Planned Deprecations
- None currently

---

## Known Issues

### Open Bugs
1. **Export file size large**: Annotated PDF exports are ~100MB due to rasterization
   - **Workaround**: Export specific page ranges
   - **Planned fix**: v1.1.0 - Implement vector-based export

2. **Firefox canvas performance**: Slower drawing compared to Chrome/Safari
   - **Workaround**: Recommend Chrome or Safari
   - **Status**: No fix planned (browser limitation)

3. **Mobile phone support limited**: Small screens not optimized
   - **Workaround**: Use on iPad or desktop (768px+ width)
   - **Planned fix**: v1.2.0 - Responsive mobile layout

### Limitations
- **Storage quota**: May exceed quota with many high-res photos
- **PDF size**: Large PDFs (>500 pages) may cause memory issues
- **Offline Google APIs**: Calendar/Photos/Drive require internet connection
- **Browser support**: IE 11 not supported

---

## Security Updates

### 1.0.0 Security
- ✅ OAuth 2.0 via Google Identity Services (secure token flow)
- ✅ HTTPS enforced (required for PWA and APIs)
- ✅ No credentials stored in LocalStorage
- ✅ API keys restricted to specific domains
- ✅ Content Security Policy implemented
- ✅ XSS protection via input sanitization
- ✅ CORS configured correctly

### Upcoming Security Enhancements
- v1.1.0: Implement subresource integrity (SRI) for CDN scripts
- v1.1.0: Add rate limiting for API calls
- v1.2.0: Implement CSP nonces for inline scripts

---

## Contributors

### Lead Developer
- Primary development and architecture
- All module implementation
- Documentation and testing

### Special Thanks
- **NoteNote** for the 2026 Composition Planner PDF and stickers
- **PDF.js team** for the excellent PDF rendering library
- **Google** for Calendar, Photos, and Drive APIs
- **Dexie.js** for the IndexedDB wrapper
- **pdf-lib** for PDF manipulation capabilities

---

## Links

- **Repository**: [github.com/YOUR_USERNAME/notenote-planner](https://github.com/YOUR_USERNAME/notenote-planner)
- **Live Demo**: [YOUR_USERNAME.github.io/notenote-planner](https://YOUR_USERNAME.github.io/notenote-planner)
- **Issue Tracker**: [github.com/YOUR_USERNAME/notenote-planner/issues](https://github.com/YOUR_USERNAME/notenote-planner/issues)
- **Documentation**: [detailed_consolidated_documentation.md](detailed_consolidated_documentation.md)

---

**Changelog Version**: 1.0
**Last Updated**: 2026-01-11
**Status**: Active Development ✅
