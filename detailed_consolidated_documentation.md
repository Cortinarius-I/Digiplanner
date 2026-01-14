# NoteNote 2026 Digital Planner - Complete Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Features & Capabilities](#features--capabilities)
4. [Technology Stack](#technology-stack)
5. [Module Documentation](#module-documentation)
6. [Data Models & Storage](#data-models--storage)
7. [API Integration](#api-integration)
8. [User Interface](#user-interface)
9. [Development Notes](#development-notes)
10. [Testing & Quality Assurance](#testing--quality-assurance)

---

## Project Overview

### Purpose
Create a GoodNotes-style PDF annotation Progressive Web App (PWA) optimized for iPad with Apple Pencil support, enabling users to annotate the NoteNote 2026 Composition Planner PDF with handwriting, drawings, photos, stickers, and cloud integration.

### Status
**Phase 4 COMPLETE** ✅ - Production-ready application

### Key Characteristics
- **Framework**: 100% vanilla JavaScript (no dependencies except libraries for PDF, storage, and Google APIs)
- **Target Platform**: iPad with Apple Pencil (primary), desktop browsers (secondary)
- **Architecture**: Immersive fullscreen PDF viewer with overlay controls
- **Total Implementation**: ~3000+ lines of custom JavaScript across 14+ modules

### Project Versions
1. **Original Digiplanner** - Split-screen layout with widgets system (archived)
2. **Digiplanner-lite** - Current production version with PDF annotation focus

---

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Browser)                        │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         PDF.js Rendering Engine (PDF Display)          │ │
│  ├─────────┬──────────────┬──────────────┬────────────────┤ │
│  │ Drawing │ Text Layer   │ Sticker Mgr  │ Photo Manager  │ │
│  │ Layer   │ (Annotations)│ (Decorations)│ (Photo frame)  │ │
│  └────┬────┴──────┬───────┴──────┬───────┴─────┬──────────┘ │
│       │           │              │              │            │
│  ┌────▼───────────▼──────────────▼──────────────▼──────────┐ │
│  │         UI Manager (Panels, Controls, Modes)            │ │
│  │  • Tool Toggle (Draw/Select)  • Panel Management        │ │
│  │  • Keyboard Shortcuts          • Swipe Gestures         │ │
│  └────┬──────────────────────────────────────────────────┬─┘ │
│       │                                                  │    │
│  ┌────▼──────────────────────────────────────────────────▼──┐│
│  │       Storage Manager (IndexedDB via Dexie.js)          ││
│  │  • Annotations  • Photos  • Settings  • PDF Metadata    ││
│  └───────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
         │
         ├─► Google Calendar API ─► Event Sync & Creation
         ├─► Google Photos API  ─► Album Import
         ├─► Google Drive API   ─► Auto-Backup & Restore
         └─► Service Worker    ─► Offline Support & PWA
```

### Core Modules (digiplanner-lite/js/)

| Module | Lines | Purpose | Dependencies |
|--------|-------|---------|--------------|
| **app.js** | 539 | Main controller, initialization, settings | All modules |
| **ui-manager.js** | 301 | Panel management, mode toggle, gestures | Drawing Layer |
| **pdf-viewer.js** | 391 | PDF.js wrapper, rendering, navigation | PDF.js |
| **drawing-layer.js** | 488 | Canvas drawing, Apple Pencil support | Storage Manager |
| **text-layer.js** | 310 | Text annotation system | Storage Manager |
| **sticker-manager.js** | 425 | Sticker placement & management | Storage Manager |
| **photo-manager.js** | 498 | Photo upload, frames, management | Storage Manager |
| **storage-manager.js** | 355 | IndexedDB wrapper (Dexie.js) | Dexie.js |
| **calendar-sync.js** | 289 | Google Calendar integration | Google Calendar API |
| **google-photos.js** | 251 | Google Photos album import | Google Photos API |
| **google-drive-backup.js** | 394 | Auto-backup to Drive | Google Drive API |
| **search-manager.js** | 416 | Full-text search | PDF.js, Storage |
| **export-manager.js** | 198 | PDF export with annotations | pdf-lib |
| **hyperlink-layer.js** | 175 | PDF link interaction | PDF.js |

**Total**: ~4,630 lines of JavaScript

---

## Features & Capabilities

### Phase 1: Core Drawing & Navigation ✅

#### Drawing System
- **Tools**:
  - ✅ Pen tool (customizable stroke width 1-20px)
  - ✅ Highlighter tool (transparent, multiply blend mode)
  - ✅ Eraser tool (destination-out composite)
- **Color Customization**:
  - ✅ 8 preset colors (NoteNote palette)
  - ✅ Custom color picker (full spectrum)
- **Advanced Features**:
  - ✅ **Apple Pencil pressure sensitivity** (0.0-1.0 pressure scaling)
  - ✅ Undo/Redo (50-step history)
  - ✅ Per-page drawing persistence
  - ✅ High-DPI support (Retina displays)
  - ✅ Smooth path interpolation

#### Navigation & UI
- **PDF Navigation**:
  - ✅ Page number input (direct jump)
  - ✅ Previous/Next buttons
  - ✅ Keyboard arrow keys
  - ✅ Thumbnail view
  - ✅ **PDF Hyperlinks** (clickable in select mode)
- **Interface**:
  - ✅ Fullscreen immersive viewer
  - ✅ Floating tool toggle (Draw/Select modes)
  - ✅ Sliding side panels (glass-morphism design)
  - ✅ Top search panel
  - ✅ Edge triggers (20px hotspots)
- **Gestures & Shortcuts**:
  - ✅ Swipe gestures (iPad optimized)
  - ✅ Keyboard shortcuts:
    - `Tab`: Toggle Draw/Select mode
    - `Escape`: Close all panels
    - `[` / `]`: Open left/right panels
    - `/`: Open search
    - `Ctrl+Z` / `Ctrl+Y`: Undo/Redo
    - `P` / `H` / `E`: Pen/Highlighter/Eraser

### Phase 2: Annotations & Media ✅

#### Text Annotation
- ✅ Click-to-add text boxes (select mode)
- ✅ Font family selection (7 fonts)
- ✅ Font size customization (8-48px)
- ✅ Text color picker
- ✅ Alt+Drag to reposition
- ✅ Per-page persistence
- ✅ Relative positioning (zoom-stable)

#### Sticker System
- ✅ 37 stickers from NoteNote 2025 collection
- ✅ Categories: Arrows, clocks, frames, washi tape, labels, shapes
- ✅ Drag-and-drop placement
- ✅ Continuous rotation (drag-style)
- ✅ Resize with handles
- ✅ Delete functionality
- ✅ Per-page persistence

#### Photo System
- ✅ Upload from device
- ✅ Photo compression & optimization
- ✅ Drag, resize, rotate
- ✅ **Frame selection**: Polaroid, Photo Card 1-3
- ✅ Frame overlay rendering
- ✅ Photo captions
- ✅ Full-size viewer modal
- ✅ Relative positioning (zoom-stable)

### Phase 3: Google Integration ✅

#### Calendar Integration
- ✅ OAuth 2.0 authentication
- ✅ Fetch calendar events (Google Calendar API v3)
- ✅ Display events on daily pages
- ✅ Create events to calendar
- ✅ Bidirectional sync (read + write)
- ✅ Event details modal
- ✅ Date-to-page mapping

#### Google Photos Sync
- ✅ OAuth 2.0 authentication
- ✅ List albums (Google Photos Library API)
- ✅ Download photos from albums
- ✅ Insert photos into planner
- ✅ Integration with PhotoManager

#### Search Functionality
- ✅ Search PDF text (PDF.js text extraction)
- ✅ Search text annotations
- ✅ Search photo captions
- ✅ Jump to results with navigation
- ✅ Keyboard navigation (↑↓ keys)
- ✅ Debounced search (300ms)
- ✅ Highlighted search terms
- ✅ Result counter (X/Y)

### Phase 4: Backup & Deployment ✅

#### Google Drive Auto-Backup
- ✅ OAuth 2.0 authentication
- ✅ Create/find backup folder
- ✅ Export annotated PDF to Drive
- ✅ Export JSON data backup
- ✅ Restore from backups
- ✅ Last backup date tracking
- ✅ Auto-backup reminder
- ✅ Manual backup on demand
- ✅ Backup file browser

#### Export Functionality
- ✅ Generate annotated PDF (all layers merged)
- ✅ Export full planner or specific pages
- ✅ pdf-lib integration for merging
- ✅ Support export ranges

#### Progressive Web App
- ✅ Service Worker implementation
- ✅ Offline asset caching
- ✅ Installable to home screen (iPad)
- ✅ Auto-load last used PDF
- ✅ Persistent data (IndexedDB)
- ✅ Manual JSON export/import

---

## Technology Stack

### Frontend Technologies
- **HTML5**: Semantic structure, Canvas API
- **CSS3**: Flexbox, Grid, Backdrop-filter (glass-morphism), Animations
- **JavaScript (ES6+)**: Pure vanilla, no frameworks
  - Modules pattern
  - Async/await for API calls
  - Promise-based architecture

### Third-Party Libraries
| Library | Version | Purpose | CDN |
|---------|---------|---------|-----|
| **PDF.js** | 3.11.174 | PDF rendering & text extraction | cdnjs.cloudflare.com |
| **pdf-lib** | 1.17.1 | PDF manipulation & annotation merging | unpkg.com |
| **Dexie.js** | 3.2.4 | IndexedDB wrapper | unpkg.com |

### APIs & Services
- **Google Calendar API v3**: Event management
- **Google Drive API v3**: File storage and backup
- **Google Photos Library API**: Album import
- **Google Identity Services**: OAuth 2.0 authentication

### Storage Technologies
- **IndexedDB** (via Dexie.js): Primary local storage
  - Annotations, photos, settings
  - PDF metadata and file data
  - ~50MB typical usage per user
- **LocalStorage**: Quick preference access
- **Google Drive**: Cloud backup (PDF + JSON)
- **Browser Cache**: Service Worker asset caching

### Deployment Stack
- **GitHub Pages**: Static hosting (HTTPS required)
- **Service Workers**: Offline-first PWA
- **Custom Domain**: Optional (CNAME configuration)

---

## Module Documentation

### app.js - Main Application Controller

**Purpose**: Initialize all modules, coordinate UI setup, manage settings

**Key Functions**:
```javascript
async init()                    // Initialize app on DOM ready
async initModules()             // Load all modules in order
setupUI()                       // Attach event listeners
updateDateDisplay()             // Real-time date/time
async checkForPreviousPDF()     // Auto-load last PDF
showSettings()                  // Settings modal
async exportAllData()           // JSON data export
async importAllData()           // JSON data import
async clearAllData()            // Reset all data
```

**Initialization Order**:
1. StorageManager (IndexedDB)
2. UIManager (interface controls)
3. PDFViewer (PDF.js)
4. DrawingLayer (canvas)
5. TextLayer, StickerManager, PhotoManager
6. CalendarSync, GooglePhotos
7. SearchManager, ExportManager, GoogleDriveBackup
8. HyperlinkLayer

**Event Handlers**:
- Tool buttons (pen, highlighter, eraser, text)
- Clear page button
- Page navigation (prev/next, page input)
- Settings button
- Search close button

---

### ui-manager.js - Immersive Interface Management

**Purpose**: Control panel visibility, tool mode switching, keyboard/gesture handling

**Key Features**:
- **Mode Management**: Draw mode (crosshair cursor) ↔ Select mode (pointer cursor)
- **Panel System**: Left (navigation), Right (tools), Top (search)
- **Edge Triggers**: 20px invisible hotspots at screen edges
- **Gesture Detection**: Swipe right/left/down/up for panel control
- **Keyboard Shortcuts**: Tab, Escape, brackets, slash

**API**:
```javascript
toggleMode()                    // Switch Draw/Select
openPanel(panel)                // 'left', 'right', 'top'
closePanel(panel)
togglePanel(panel)
closeAllPanels()
showToast(message, duration)    // Notification system
updateDrawingLayer()            // Sync mode to drawing
updateCursor()                  // Update cursor style
```

**Panel Behavior**:
- Only one side panel open at a time (left OR right)
- Click outside panel to close
- Escape key closes all panels
- Swipe gestures trigger panels from edges

---

### pdf-viewer.js - PDF.js Rendering Wrapper

**Purpose**: Load, render, and navigate PDF pages using PDF.js

**Key Constants**:
```javascript
PAGE_MAP = {
    COVER: 1,
    PALETTE: 2,
    ABOUT_ME: 3,
    YEAR_CALENDAR: 4,
    YEARLY_SCHEDULER: 5,
    JANUARY: 6,
    FEBRUARY: 43,
    MARCH: 77,
    APRIL: 114,
    MAY: 148,
    JUNE: 185,
    JULY: 219,
    AUGUST: 256,
    SEPTEMBER: 293,
    OCTOBER: 327,
    NOVEMBER: 364,
    DECEMBER: 398,
    DAILY_PAGE_START: 6
}
```

**API**:
```javascript
async loadPDF(file, startPage)       // Load PDF from File object
async autoLoadPDF()                  // Load from IndexedDB
async renderPage(pageNum)            // Render specific page
async goToPage(pageNum)              // Navigate to page
nextPage() / prevPage()              // Navigation
zoomIn() / zoomOut() / resetZoom()   // Zoom controls
async showThumbnails()               // Thumbnail grid
async goToMonth(monthNum)            // Navigate to month
```

**Auto-Load Behavior**:
1. Check IndexedDB for saved PDF metadata
2. If found, load ArrayBuffer and render
3. Navigate to lastPage from metadata
4. Show toast notification
5. If not found, show upload screen

**Page Lifecycle**:
1. Clear canvas
2. Render PDF page via PDF.js
3. Load drawing layer for page
4. Load text annotations
5. Load stickers
6. Load photos
7. Load hyperlinks
8. Save current page to metadata

---

### drawing-layer.js - Canvas Drawing System

**Purpose**: Implement pen, highlighter, eraser tools with Apple Pencil support

**Technical Details**:
- **High-DPI Canvas**: `width/height = logical × devicePixelRatio`, context scaled
- **Pressure Sensitivity**: `strokeWidth = baseWidth × event.pressure`
- **Tool Modes**:
  - Pen: `globalCompositeOperation = 'source-over'`
  - Highlighter: `source-over + alpha 0.3 + multiply blend`
  - Eraser: `destination-out`

**Data Structure**:
```javascript
{
    tool: 'pen' | 'highlighter' | 'eraser',
    color: '#RRGGBB',
    width: number (1-20),
    points: [
        {x: number, y: number, pressure: number, timestamp: number}
    ]
}
```

**API**:
```javascript
setMode(mode)                        // 'draw' or 'select'
setTool(tool)                        // 'pen', 'highlighter', 'eraser'
setColor(color)
setStrokeWidth(width)
undo()
redo()
clearPage()                          // Delete all drawings on page
async loadPageData(pageNum)          // Load from IndexedDB
async savePageData()                 // Save to IndexedDB
```

**Performance Optimizations**:
- Path simplification (reduce point count)
- RequestAnimationFrame for smooth rendering
- Separate undo/redo stacks
- Per-page data isolation

---

### text-layer.js - Text Annotation System

**Purpose**: Add, edit, format, and position text boxes on PDF pages

**Features**:
- Click-to-add text box (in select mode)
- Font family, size, color customization
- Alt+Drag to reposition
- Relative positioning (x%, y% of page dimensions)
- Delete with button or keyboard

**Data Structure**:
```javascript
{
    type: 'text',
    pageNumber: number,
    data: {
        content: string,
        x: number (percent 0-100),
        y: number (percent 0-100),
        font: string,
        size: number,
        color: string
    },
    timestamp: ISO8601
}
```

**API**:
```javascript
async createTextBox(x, y)            // Create at position
async deleteSelectedText()
async updateTextFormatting(options)  // {font, size, color}
async loadTextForPage(pageNum)
async saveText(textData)
```

---

### sticker-manager.js - Sticker Management

**Purpose**: Manage 37 stickers with placement, rotation, resize

**Sticker Categories**:
- Arrows (4 styles)
- Clocks (3 types)
- Frames (5 designs)
- Washi Tape (6 patterns)
- Labels (8 shapes)
- Other (11 decorative)

**Data Structure**:
```javascript
{
    type: 'sticker',
    pageNumber: number,
    data: {
        stickerPath: string,           // e.g., 'stickers/arrow-01.png'
        x: number (percent),
        y: number (percent),
        width: number,
        height: number,
        rotation: number (degrees 0-360)
    },
    timestamp: ISO8601
}
```

**API**:
```javascript
async loadStickersForPage(pageNum)
async addSticker(stickerPath, x, y)
async deleteSticker(stickerId)
showStickerPicker()                  // Modal with sticker grid
```

**Interaction**:
- Drag to place
- Drag corner to rotate (continuous 360°)
- Resize handles on corners
- Delete button when selected

---

### photo-manager.js - Photo Upload & Management

**Purpose**: Upload, frame, position, and manage photos on planner pages

**Frame Types**:
1. **Polaroid**: Classic instant camera frame (white border, shadow)
2. **Photo Card 1-3**: Modern card designs with colored borders

**Data Structure**:
```javascript
{
    type: 'photo',
    pageNumber: number,
    data: {
        imageData: base64,             // Compressed JPEG
        x: number (percent),
        y: number (percent),
        width: number,
        height: number,
        rotation: number,
        frame: 'polaroid' | 'photocard1' | 'photocard2' | 'photocard3',
        caption: string
    },
    timestamp: ISO8601,
    date: ISO8601
}
```

**API**:
```javascript
async uploadPhoto()                  // File picker
async uploadPhotoToPage(file, pageNum)
async loadPhotosForPage(pageNum)
async deletePhoto(photoId)
async updatePhotoFrame(photoId, frame)
async addPhotoCaption(photoId, caption)
showPhotoViewer(photo)               // Full-size modal
```

**Photo Processing**:
1. User uploads image
2. Compress to max 1000px width/height
3. Convert to JPEG base64
4. Store in IndexedDB
5. Render with selected frame overlay

---

### storage-manager.js - IndexedDB Wrapper

**Purpose**: Abstraction layer for all local storage operations

**Database Schema (v2)**:
```javascript
db.version(2).stores({
    annotations: '++id, pageNumber, type, timestamp',
    photos: '++id, pageNumber, date, timestamp',
    calendar_events: '++id, date, calendarId, timestamp',
    trackers: 'date, type, value, timestamp',
    settings: 'key, value',
    pdf_metadata: 'id, filename, totalPages, lastPage, uploadDate'
});
```

**API**:
```javascript
// Annotations
async saveAnnotation(annotation)
async getAnnotationsByPage(pageNum)
async deleteAnnotation(id)

// Photos
async savePhoto(photo)
async getPhotosByPage(pageNum)
async deletePhoto(id)

// Settings
async saveSetting(key, value)
async getSetting(key, defaultValue)

// PDF Metadata
async savePDFMetadata(metadata)      // {filename, fileData, totalPages, lastPage}
async getPDFMetadata()

// Data Management
async exportData()                   // Full JSON export
async importData(data)               // Merge import
async clearAllData()                 // Reset database
async getStorageStats()              // Usage statistics
```

**Storage Strategy**:
- **Annotations**: Indexed by pageNumber for fast page-based queries
- **Photos**: Indexed by pageNumber and date for calendar view
- **PDF Metadata**: Single record (id=1), stores ArrayBuffer for auto-load
- **Settings**: Key-value pairs for preferences

---

### calendar-sync.js - Google Calendar Integration

**Purpose**: OAuth 2.0 authentication and bidirectional event sync

**OAuth Setup**:
```javascript
CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com'
API_KEY: 'YOUR_API_KEY'
SCOPES: 'https://www.googleapis.com/auth/calendar'
```

**API**:
```javascript
async init()                         // Initialize Google API client
async authorize()                    // Trigger OAuth flow
async getAccessToken()               // Get current token
async signOut()                      // Revoke token
async fetchCalendarEvents(dateRange) // Get events for date range
async createCalendarEvent(event)     // Add event to calendar
async displayEventsOnPage(pageNum)   // Show events for page's date
```

**Event Sync Flow**:
1. User clicks "Sign In"
2. OAuth consent screen (Google Identity Services)
3. Store accessToken in memory
4. Fetch events from Calendar API
5. Store events in IndexedDB
6. Display events on daily pages with date-to-page mapping

**Data Structure**:
```javascript
{
    id: string,                      // Google Calendar event ID
    calendarId: string,
    summary: string,
    description: string,
    start: {dateTime: ISO8601},
    end: {dateTime: ISO8601},
    date: string (YYYY-MM-DD)
}
```

---

### google-photos.js - Google Photos Album Import

**Purpose**: Import photos from Google Photos albums

**OAuth Setup**:
```javascript
CLIENT_ID: 'SAME_AS_CALENDAR'
API_KEY: 'SAME_AS_CALENDAR'
SCOPES: 'https://www.googleapis.com/auth/photoslibrary.readonly'
```

**API**:
```javascript
async authorize()
async listAlbums()                   // Get all albums
async getPhotosFromAlbum(albumId)    // Get photos in album
async downloadAndInsertPhoto(photo, pageNum)
showAlbumPicker()                    // Modal with album grid
```

**Import Flow**:
1. User clicks "Google Photos"
2. OAuth authorization
3. Fetch albums via Photos Library API
4. User selects album
5. Display photos in modal
6. User clicks photo to insert
7. Download photo as base64
8. Insert via PhotoManager

---

### google-drive-backup.js - Auto-Backup System

**Purpose**: Automated backup of annotated PDFs and data to Google Drive

**OAuth Setup**:
```javascript
CLIENT_ID: 'SAME_AS_CALENDAR'
API_KEY: 'SAME_AS_CALENDAR'
SCOPES: 'https://www.googleapis.com/auth/drive.file'
```

**API**:
```javascript
async authorize()
async createBackupFolder()           // Find or create 'NoteNote Backups' folder
async backupAnnotatedPDF()           // Export PDF + upload to Drive
async backupJSONData()               // Export JSON + upload to Drive
async listBackups()                  // Get all backup files
async restoreFromBackup(fileId)      // Download and restore
async getLastBackupDate()
async checkBackupReminder()          // Remind if >7 days since backup
```

**Backup Strategy**:
1. Export annotated PDF via ExportManager
2. Generate JSON data export via StorageManager
3. Upload both to Drive folder
4. Track last backup timestamp
5. Remind user weekly if no backup

**File Naming**:
- PDF: `notenote-annotated-2026-01-11.pdf`
- JSON: `notenote-data-2026-01-11.json`

---

### search-manager.js - Full-Text Search

**Purpose**: Search PDF text, annotations, and photo captions

**Search Sources**:
1. **PDF Text**: Extracted via PDF.js text layer
2. **Text Annotations**: From IndexedDB annotations table
3. **Photo Captions**: From IndexedDB photos table

**API**:
```javascript
async performSearch(query)           // Search all sources
async searchPDFText(query)           // Extract & search PDF
async searchAnnotations(query)       // Query annotations DB
async searchPhotosCaptions(query)    // Query photos DB
displayResults(query)                // Show results with highlighting
goToResult(index)                    // Navigate to result
nextResult() / previousResult()      // Keyboard navigation
clearResults()
```

**Search Flow**:
1. User types in search input (debounced 300ms)
2. Search all three sources in parallel
3. Combine results, sort by page number
4. Display with snippet highlighting
5. Click result to navigate to page

**Result Format**:
```javascript
{
    type: 'pdf-text' | 'text-annotation' | 'photo-caption',
    pageNumber: number,
    title: string,                   // e.g., 'Page 42'
    snippet: string,                 // Context with query highlighted
    query: string                    // Original search term
}
```

---

### export-manager.js - PDF Export

**Purpose**: Generate annotated PDF with all layers merged using pdf-lib

**Export Process**:
1. Load original PDF via pdf-lib
2. For each page:
   - Render PDF page to canvas
   - Overlay drawing layer
   - Overlay text annotations
   - Overlay stickers
   - Overlay photos with frames
3. Capture composite as image
4. Embed image into new PDF page
5. Download result

**API**:
```javascript
async exportAnnotatedPDF(pageRange)  // 'all' or {start, end}
async exportCurrentPage()
async mergeAnnotations(page)         // Merge all layers for page
```

**Limitations**:
- Exports as rasterized images (not vector)
- Large file sizes for full planner (~100MB)
- Recommended: Export specific pages or date ranges

---

### hyperlink-layer.js - PDF Link Interaction

**Purpose**: Detect and handle PDF hyperlinks for navigation

**Implementation**:
- Extract link annotations via PDF.js `getAnnotations()`
- Convert PDF coordinates to canvas coordinates using `viewport.convertToViewportPoint()`
- Detect clicks on canvas and check if within link bounds
- Navigate to destination page or open external URL

**API**:
```javascript
async loadLinksForPage(pageNum)      // Extract links for page
async renderLinks(annotations, page) // Set up click detection
async handleLinkClick(annotation)    // Navigate or open URL
async resolveDestination(dest)       // Convert dest to page number
async updateLinksForZoom()           // Recalculate on zoom
```

**Click Detection**:
```javascript
canvas.addEventListener('click', (e) => {
    if (UIManager.mode === 'draw') return; // Only in select mode

    const x = e.clientX - canvas.offsetLeft;
    const y = e.clientY - canvas.offsetTop;

    // Check if click within any link bounds
    for (const link of links) {
        if (isWithinBounds(x, y, link.rect)) {
            navigateToDestination(link.dest);
            break;
        }
    }
});
```

**Coordinate Transformation**:
```javascript
// Convert PDF coords (origin bottom-left) to canvas (origin top-left)
const [canvasX, canvasY] = viewport.convertToViewportPoint(pdfX, pdfY);
```

---

## Data Models & Storage

### Annotation Object Model

**Base Structure**:
```javascript
{
    id: number,                      // Auto-increment primary key
    pageNumber: number,              // Page this annotation belongs to
    type: string,                    // 'drawing' | 'text' | 'sticker' | 'photo'
    data: object,                    // Type-specific data
    timestamp: ISO8601               // Creation timestamp
}
```

**Drawing Annotation**:
```javascript
{
    type: 'drawing',
    data: {
        tool: 'pen' | 'highlighter' | 'eraser',
        color: '#RRGGBB',
        width: number,
        points: [
            {x: number, y: number, pressure: number, timestamp: number}
        ]
    }
}
```

**Text Annotation**:
```javascript
{
    type: 'text',
    data: {
        content: string,
        x: number (percent 0-100),
        y: number (percent 0-100),
        font: string,
        size: number,
        color: string
    }
}
```

**Sticker Annotation**:
```javascript
{
    type: 'sticker',
    data: {
        stickerPath: string,
        x: number (percent),
        y: number (percent),
        width: number,
        height: number,
        rotation: number
    }
}
```

### Photo Object Model

```javascript
{
    id: number,
    pageNumber: number,
    imageData: string (base64),      // Compressed JPEG
    x: number (percent),
    y: number (percent),
    width: number,
    height: number,
    rotation: number,
    frame: 'polaroid' | 'photocard1' | 'photocard2' | 'photocard3',
    caption: string,
    date: ISO8601,
    timestamp: ISO8601
}
```

### PDF Metadata Object

```javascript
{
    id: 1,                           // Single record
    filename: string,
    fileData: ArrayBuffer,           // PDF file for auto-load
    totalPages: number,
    lastPage: number,
    uploadDate: ISO8601
}
```

### IndexedDB Tables

| Table | Primary Key | Indexes | Purpose |
|-------|-------------|---------|---------|
| **annotations** | ++id | pageNumber, type, timestamp | Store all drawing/text/sticker data |
| **photos** | ++id | pageNumber, date, timestamp | Store photo metadata and base64 |
| **calendar_events** | ++id | date, calendarId, timestamp | Cache Google Calendar events |
| **trackers** | date | type, value, timestamp | Habit/mood/sleep tracking data |
| **settings** | key | value | User preferences (key-value) |
| **pdf_metadata** | id | filename, totalPages, lastPage | PDF file and metadata |

---

## API Integration

### Google Calendar API v3

**Endpoint**: `https://www.googleapis.com/calendar/v3/`

**Authentication**: OAuth 2.0 (Google Identity Services)

**Key Operations**:
1. **List Events**:
```javascript
gapi.client.calendar.events.list({
    calendarId: 'primary',
    timeMin: startDate,
    timeMax: endDate,
    maxResults: 100,
    singleEvents: true,
    orderBy: 'startTime'
})
```

2. **Create Event**:
```javascript
gapi.client.calendar.events.insert({
    calendarId: 'primary',
    resource: {
        summary: 'Event Title',
        start: {dateTime: '2026-01-15T10:00:00'},
        end: {dateTime: '2026-01-15T11:00:00'}
    }
})
```

**Rate Limits**: 1,000,000 queries/day (free tier)

---

### Google Drive API v3

**Endpoint**: `https://www.googleapis.com/drive/v3/`

**Key Operations**:
1. **Create Folder**:
```javascript
gapi.client.drive.files.create({
    resource: {
        name: 'NoteNote Backups',
        mimeType: 'application/vnd.google-apps.folder'
    }
})
```

2. **Upload File**:
```javascript
const metadata = {
    name: 'notenote-annotated-2026-01-11.pdf',
    parents: [folderId]
};
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify(metadata)], {type: 'application/json'}));
form.append('file', pdfBlob);

fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + accessToken},
    body: form
})
```

3. **Download File**:
```javascript
gapi.client.drive.files.get({
    fileId: fileId,
    alt: 'media'
})
```

**Storage**: 15GB free (shared with Gmail, Photos)

---

### Google Photos Library API

**Endpoint**: `https://photoslibrary.googleapis.com/v1/`

**Key Operations**:
1. **List Albums**:
```javascript
fetch('https://photoslibrary.googleapis.com/v1/albums', {
    headers: {Authorization: 'Bearer ' + accessToken}
})
```

2. **Get Photos from Album**:
```javascript
fetch('https://photoslibrary.googleapis.com/v1/mediaItems:search', {
    method: 'POST',
    headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        albumId: albumId,
        pageSize: 100
    })
})
```

**Limitations**: Read-only access (can't upload to Photos)

---

## User Interface

### Layout Structure

```
┌─────────────────────────────────────────────────────────────┐
│  [Tool Toggle]                              (Floating)       │  Top Edge
├─────────────────────────────────────────────────────────────┤
│ [Left Panel]     PDF Canvas Area      [Right Panel]         │
│  • Navigation    (Fullscreen)          • Drawing Tools      │
│  • Thumbnails                           • Content Tools     │
│                                          • Settings          │
│                    [Search Panel]                           │  Slides from top
├─────────────────────────────────────────────────────────────┤
│  [Page Counter]                         [Zoom Controls]     │  Bottom (optional)
└─────────────────────────────────────────────────────────────┘
```

### Panel System

#### Left Panel (Navigation)
- **Quick Jump**:
  - Thumbnails button
- **Page Navigation**:
  - Previous/Next buttons
  - Page counter (X / Y)
  - Page number input (type + Enter)
- **Trigger**: Swipe right from left edge or press `[` key

#### Right Panel (Tools)
- **Drawing Section** (visible in Draw mode):
  - Tool buttons (Pen, Highlighter, Eraser)
  - Color picker + 8 presets
  - Stroke width slider
  - Undo/Redo buttons
  - Clear page button
- **Content Tools**:
  - Text button
  - Stickers button
  - Photo button
  - Camera button
- **More Section**:
  - Calendar button
  - Google Photos button
  - Search button
  - Export button
  - Backup button
  - Settings button
- **Trigger**: Swipe left from right edge or press `]` key

#### Top Panel (Search)
- **Search input**: Debounced 300ms
- **Results list**: Paginated with highlighting
- **Navigation**: Previous/Next result buttons
- **Trigger**: Press `/` key or click Search button

### Tool Toggle (Floating Button)

**Position**: Bottom-right corner (always visible)

**Appearance**:
- Draw mode: Shows pen icon (✏️), label "Draw"
- Select mode: Shows pointer icon (👆), label "Select"

**Behavior**:
- Click to toggle between modes
- Keyboard: `Tab` key
- Animates icon swap

### Modal System

**Settings Modal**:
- PDF File section (Change PDF button)
- Tools section (default tool, stroke width)
- Data section (Export, Import, Clear buttons)
- About section

**Sticker Picker Modal**:
- Grid of 37 stickers
- Category tabs (Arrows, Clocks, Frames, etc.)
- Click to add to current page

**Photo Viewer Modal**:
- Full-size photo display
- Frame selection buttons
- Caption input
- Delete button

**Album Picker Modal**:
- Grid of Google Photos albums
- Click album to view photos
- Click photo to insert

### Color Palette

**NoteNote Official Colors**:
- `#1C1D1E` - Black
- `#B3A588` - NoteNote Brown
- `#C2BCAB` - NoteNote Tan
- `#E7E1D3` - NoteNote Cream
- `#FF6B6B` - Red
- `#4ECDC4` - Teal
- `#FFD93D` - Yellow
- `#95E1D3` - Mint

### Responsive Design

**Breakpoints**:
- Desktop: ≥1024px (full features)
- Tablet: 768-1023px (iPad optimized)
- Mobile: <768px (limited support)

**iPad Optimizations**:
- Touch-friendly button sizes (minimum 44×44px)
- Swipe gesture detection
- Apple Pencil pressure sensitivity
- Prevent accidental touch scrolling
- Fullscreen immersive mode

---

## Development Notes

### Drawing Performance

**Optimization Techniques**:
1. **Path Simplification**: Reduce point count using Douglas-Peucker algorithm
2. **RequestAnimationFrame**: Smooth 60fps rendering
3. **Canvas Layering**: Separate PDF canvas from drawing canvas
4. **Debouncing**: Save to IndexedDB after 500ms idle
5. **High-DPI Scaling**: Pre-scale canvas dimensions by devicePixelRatio

**Apple Pencil Pressure**:
```javascript
canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'pen') {
        const pressure = e.pressure || 0.5;
        const width = baseWidth * pressure;
        // Draw with variable width
    }
});
```

### Coordinate System Handling

**PDF Coordinates**: Origin at bottom-left, Y increases upward

**Canvas Coordinates**: Origin at top-left, Y increases downward

**Conversion**:
```javascript
// PDF → Canvas
const [canvasX, canvasY] = viewport.convertToViewportPoint(pdfX, pdfY);

// Relative positioning (zoom-stable)
const percentX = (absoluteX / canvasWidth) * 100;
const percentY = (absoluteY / canvasHeight) * 100;
```

### Storage Quota Management

**IndexedDB Limits**:
- Chrome/Edge: ~60% of available disk space
- Safari: 1GB default, can request more
- Firefox: 2GB default

**Monitoring Usage**:
```javascript
if (navigator.storage && navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    const usage = estimate.usage;
    const quota = estimate.quota;
    const percentUsed = (usage / quota) * 100;
}
```

**Cleanup Strategies**:
- Compress photos to max 1000px
- Limit undo history to 50 steps
- Clear old calendar events (>1 year)
- Manual "Clear All Data" option

### OAuth Token Management

**Token Lifecycle**:
1. User clicks "Sign In"
2. OAuth consent screen (Google Identity Services)
3. Token stored in memory (not localStorage for security)
4. Token expires after 1 hour
5. Automatic refresh via GIS
6. Manual sign-out clears token

**Security Best Practices**:
- Never store tokens in localStorage
- Use HTTPS for all API calls
- Limit scope to minimum required
- Implement CSRF protection (automatic in GIS)

### Service Worker Strategy

**Caching Strategy**:
- **Cache First**: Static assets (JS, CSS, images, stickers)
- **Network First**: API calls (Google Calendar, Drive, Photos)
- **Network Only**: PDF uploads, backups

**Cache Invalidation**:
- Version-based cache names
- Delete old caches on activation
- Manual cache clear via Settings

**Offline Behavior**:
- PDF continues to work
- Drawing, text, stickers, photos work
- Google APIs fail gracefully with error messages
- Queue API calls for when online (future enhancement)

---

## Testing & Quality Assurance

### Browser Compatibility

| Browser | Version | Support | Notes |
|---------|---------|---------|-------|
| Safari (iPad) | 15+ | ✅ Full | **Recommended** - Best Apple Pencil support |
| Chrome (iPad) | 90+ | ✅ Full | Good performance |
| Safari (macOS) | 15+ | ✅ Full | Desktop use |
| Chrome (Desktop) | 90+ | ✅ Full | Desktop use |
| Firefox | 90+ | ⚠️ Partial | Canvas performance issues |
| Edge | 90+ | ✅ Full | Desktop use |
| IE 11 | - | ❌ None | Not supported |

### Feature Testing Checklist

#### Drawing System
- [ ] Pen tool draws smooth lines
- [ ] Highlighter has transparency
- [ ] Eraser removes strokes
- [ ] Pressure sensitivity works with Apple Pencil
- [ ] Undo/Redo functions correctly
- [ ] Drawings persist across page navigation
- [ ] Drawings persist after app restart
- [ ] Clear page removes all drawings

#### Text Annotations
- [ ] Click creates text box
- [ ] Text can be edited
- [ ] Font family changes
- [ ] Font size changes
- [ ] Text color changes
- [ ] Alt+Drag repositions text
- [ ] Text persists across pages
- [ ] Delete removes text box

#### Stickers
- [ ] Sticker picker opens
- [ ] Click sticker adds to page
- [ ] Drag repositions sticker
- [ ] Drag rotates sticker
- [ ] Resize handles work
- [ ] Delete removes sticker
- [ ] Stickers persist

#### Photos
- [ ] Upload photo from device
- [ ] Photo displays on page
- [ ] Drag repositions photo
- [ ] Rotate handle works
- [ ] Resize handles work
- [ ] Frame selection works
- [ ] Caption can be added
- [ ] Full-size viewer opens
- [ ] Delete removes photo

#### Google Integration
- [ ] Calendar sign-in works
- [ ] Calendar events fetch
- [ ] Events display on pages
- [ ] Create event to calendar
- [ ] Photos sign-in works
- [ ] Albums list displays
- [ ] Photos download and insert
- [ ] Drive sign-in works
- [ ] Backup to Drive works
- [ ] Restore from Drive works

#### Search
- [ ] Search input accepts text
- [ ] PDF text search works
- [ ] Annotation search works
- [ ] Photo caption search works
- [ ] Results display correctly
- [ ] Click result navigates to page
- [ ] Arrow keys navigate results
- [ ] Search highlights terms

#### Export & Backup
- [ ] Export PDF generates file
- [ ] Exported PDF includes all annotations
- [ ] Backup to Drive succeeds
- [ ] JSON export downloads
- [ ] JSON import works
- [ ] Restore from backup works

#### Navigation
- [ ] Page navigation buttons work
- [ ] Page number input works
- [ ] Keyboard arrows work
- [ ] Thumbnails display
- [ ] PDF hyperlinks work (in select mode)
- [ ] Swipe gestures work (iPad)

#### UI & UX
- [ ] Tool toggle switches modes
- [ ] Panels open/close correctly
- [ ] Keyboard shortcuts work
- [ ] Touch gestures work (iPad)
- [ ] Cursor changes by mode
- [ ] Toasts display notifications
- [ ] Loading states show

#### Offline & PWA
- [ ] Service Worker installs
- [ ] App works offline
- [ ] PDF auto-loads on restart
- [ ] Last page remembered
- [ ] Install to home screen works (iPad)

### Performance Benchmarks

**Target Metrics**:
- First Contentful Paint: < 1.5s
- Time to Interactive: < 3s
- Drawing latency: < 16ms (60fps)
- Page navigation: < 500ms
- Search response: < 1s (for full PDF)
- Thumbnail generation: < 3s (for 470 pages)

**Lighthouse Targets**:
- Performance: > 90
- Accessibility: > 90
- Best Practices: > 90
- SEO: > 90
- PWA: Pass all audits

### Known Issues & Limitations

1. **Export File Size**: Annotated PDF exports are large (~100MB for full planner) due to rasterization
   - Workaround: Export specific page ranges

2. **Firefox Canvas Performance**: Slower drawing performance compared to Chrome/Safari
   - Workaround: Recommend Chrome or Safari

3. **Mobile Support**: Limited support on phones due to small screen size
   - Design optimized for iPad (768px+ width)

4. **Storage Quota**: May exceed quota with many photos
   - Workaround: Photo compression, manual cleanup, Google Drive backup

5. **PDF.js Memory**: Large PDFs (>500 pages) can cause memory issues
   - NoteNote 2026 PDF (470 pages) is near limit
   - Workaround: Page-based rendering (only render visible page)

6. **Offline Google APIs**: Calendar/Photos/Drive don't work offline
   - Expected behavior, graceful fallback with error messages

---

## Conclusion

The NoteNote 2026 Digital Planner is a production-ready Progressive Web App with comprehensive PDF annotation capabilities, Google API integration, and offline support. All four development phases are complete, with ~4,600 lines of vanilla JavaScript implementing a feature-rich digital planner experience optimized for iPad with Apple Pencil.

**Ready for deployment to GitHub Pages** with minimal configuration (Google API credentials).

---

**Document Version**: 1.0
**Last Updated**: 2026-01-11
**Status**: Production Ready ✅
