# NoteNote 2026 Digital Planner

A GoodNotes-style Progressive Web App (PWA) for annotating the NoteNote 2026 Composition Planner PDF. Optimized for iPad with Apple Pencil support, featuring handwriting, drawings, photos, stickers, and cloud integration.

## ✨ Features

### Drawing & Annotation
- ✅ Pen, highlighter, and eraser tools
- ✅ **Apple Pencil pressure sensitivity**
- ✅ 8-color palette + custom color picker
- ✅ Undo/Redo (50-step history)
- ✅ Text boxes with font customization
- ✅ 37 stickers from NoteNote collection
- ✅ Photo upload with decorative frames

### Google Integration
- ✅ **Google Calendar sync** (read/write events)
- ✅ **Google Photos import** (album download)
- ✅ **Google Drive auto-backup** (PDF + data)

### Navigation & Search
- ✅ PDF hyperlinks (clickable in select mode)
- ✅ Page number jump
- ✅ Thumbnail view
- ✅ **Full-text search** (PDF, annotations, captions)

### Offline Support
- ✅ Progressive Web App (install to home screen)
- ✅ Auto-load last PDF
- ✅ IndexedDB storage (persistent annotations)
- ✅ Service Worker caching

## 🚀 Quick Start

### Option 1: Use Hosted Version
Visit [your-github-pages-url.github.io](https://your-github-pages-url.github.io) on your iPad and add to home screen.

### Option 2: Run Locally
```bash
# Clone repository
git clone https://github.com/your-username/notenote-planner.git
cd notenote-planner/digiplanner-lite

# Start local server
python3 -m http.server 8000

# Open browser
open http://localhost:8000
```

### Option 3: Deploy to GitHub Pages
See [deploy_howto.md](deploy_howto.md) for full deployment instructions.

## 📱 iPad Installation

1. Open Safari on iPad
2. Navigate to app URL
3. Tap Share button
4. Select "Add to Home Screen"
5. Name it "NoteNote Planner"
6. Tap "Add"

The app will now appear as a full-screen app on your home screen!

## 🎨 Usage

### Drawing Mode
1. Click tool toggle (bottom-right) or press `Tab` to enter **Draw mode**
2. Select tool: Pen, Highlighter, or Eraser
3. Choose color and stroke width
4. Draw with Apple Pencil or finger
5. Use Undo/Redo as needed

### Select Mode
1. Press `Tab` to enter **Select mode**
2. Click PDF hyperlinks to navigate
3. Add text boxes, stickers, or photos
4. Drag to reposition elements
5. Alt+Drag to move text boxes

### Navigation
- **Next/Previous**: Arrow buttons or keyboard arrows
- **Jump to page**: Type page number in left panel + Enter
- **Thumbnails**: Click thumbnail button in left panel
- **Hyperlinks**: Click tabs/links in PDF (select mode only)

### Keyboard Shortcuts
- `Tab`: Toggle Draw/Select mode
- `Escape`: Close all panels
- `[` / `]`: Open left/right panels
- `/`: Open search
- `Ctrl+Z` / `Ctrl+Y`: Undo/Redo
- `P` / `H` / `E`: Pen/Highlighter/Eraser (draw mode)

## 🔧 Configuration

### Google API Setup (Required for Calendar/Photos/Drive)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create new project: "NoteNote Planner"
3. Enable APIs:
   - Google Calendar API
   - Google Drive API
   - Google Photos Library API
4. Create OAuth 2.0 credentials:
   - Application type: Web application
   - Authorized JavaScript origins: `https://your-github-pages-url.github.io`
   - Authorized redirect URIs: `https://your-github-pages-url.github.io`
5. Copy Client ID and API Key
6. Update in code files:
   - `js/calendar-sync.js`
   - `js/google-photos.js`
   - `js/google-drive-backup.js`

See [setup_howto.md](setup_howto.md) for detailed configuration steps.

## 📚 Documentation

- **[detailed_consolidated_documentation.md](detailed_consolidated_documentation.md)**: Complete technical documentation
- **[setup_howto.md](setup_howto.md)**: Setup and configuration guide
- **[deploy_howto.md](deploy_howto.md)**: Deployment instructions
- **[changelog.md](changelog.md)**: Version history and updates

## 🛠️ Technology Stack

- **HTML5** / **CSS3** / **Vanilla JavaScript (ES6+)**
- **PDF.js** (3.11.174) - PDF rendering
- **pdf-lib** (1.17.1) - PDF manipulation
- **Dexie.js** (3.2.4) - IndexedDB wrapper
- **Google APIs** - Calendar, Photos, Drive integration

## 📁 Project Structure

```
digiplanner-lite/
├── index.html              # Main app
├── manifest.json           # PWA configuration
├── service-worker.js       # Offline support
├── css/
│   └── styles.css          # Styles
├── js/
│   ├── app.js              # Main controller
│   ├── ui-manager.js       # UI management
│   ├── pdf-viewer.js       # PDF rendering
│   ├── drawing-layer.js    # Canvas drawing
│   ├── text-layer.js       # Text annotations
│   ├── sticker-manager.js  # Stickers
│   ├── photo-manager.js    # Photos
│   ├── storage-manager.js  # IndexedDB
│   ├── calendar-sync.js    # Google Calendar
│   ├── google-photos.js    # Google Photos
│   ├── google-drive-backup.js # Google Drive
│   ├── search-manager.js   # Search
│   ├── export-manager.js   # PDF export
│   └── hyperlink-layer.js  # Link detection
└── NoteNote_2025_Stickers/ # 37 sticker images
```

## 🎯 Browser Support

| Platform | Browser | Support | Notes |
|----------|---------|---------|-------|
| **iPad** | Safari | ✅ Full | **Recommended** |
| **iPad** | Chrome | ✅ Full | Good performance |
| **Desktop** | Chrome | ✅ Full | Desktop use |
| **Desktop** | Safari | ✅ Full | Desktop use |
| **Desktop** | Edge | ✅ Full | Desktop use |
| **Desktop** | Firefox | ⚠️ Partial | Canvas performance issues |

## 📝 License

This project is for personal use with the NoteNote 2026 Composition Planner PDF. Stickers and planner assets © NoteNote.

## 🤝 Contributing

This is a personal project, but suggestions and bug reports are welcome! Please open an issue on GitHub.

## 📧 Support

For questions or issues, please open an issue on GitHub or consult the [detailed documentation](detailed_consolidated_documentation.md).

---

**Status**: Production Ready ✅
**Version**: 1.0
**Last Updated**: 2026-01-11

Made with ❤️ for digital planning enthusiasts
