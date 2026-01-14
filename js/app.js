// Main Application - NoteNote 2026 Digital Planner Lite

const App = {
    // Initialize application
    async init() {
        console.log('NoteNote 2026 Digital Planner - Initializing...');

        // Initialize all modules
        await this.initModules();

        // Setup UI
        this.setupUI();

        // Update date display
        this.updateDateDisplay();

        // Check for previously loaded PDF
        await this.checkForPreviousPDF();

        console.log('App initialized successfully');
    },

    // Initialize all modules
    async initModules() {
        // Storage must be initialized first
        await StorageManager.init();

        // Initialize UI Manager FIRST (controls the new immersive interface)
        if (window.UIManager) {
            UIManager.init();
        }

        // Initialize PDF Viewer
        PDFViewer.init();

        // Initialize Drawing Layer
        DrawingLayer.init();

        // Sync UI Manager with Drawing Layer after both are initialized
        if (window.UIManager && window.DrawingLayer) {
            UIManager.updateDrawingLayer();
        }

        // Initialize Text Layer
        if (window.TextLayer) {
            TextLayer.init();
        }

        // Initialize Sticker Manager
        if (window.StickerManager) {
            StickerManager.init();
        }

        // Initialize Photo Manager
        PhotoManager.init();

        // Initialize Calendar Sync
        CalendarSync.init();

        // Initialize Google Photos
        if (window.GooglePhotos) {
            GooglePhotos.init();
        }

        // Initialize Search Manager
        if (window.SearchManager) {
            SearchManager.init();
        }

        // Initialize Export Manager
        ExportManager.init();

        // Initialize Google Drive Backup
        if (window.GoogleDriveBackup) {
            GoogleDriveBackup.init();
        }

        // Initialize Hyperlink Layer
        if (window.HyperlinkLayer) {
            HyperlinkLayer.init();
        }
    },

    // Setup UI
    setupUI() {
        // ========== NAVIGATION BUTTONS (Left Panel) ==========

        // Today button (optional - only if exists in HTML)
        const todayBtn = document.getElementById('go-to-today');
        if (todayBtn) {
            todayBtn.addEventListener('click', () => {
                if (PDFViewer.pdfDoc) {
                    PDFViewer.goToToday();
                    if (window.UIManager) UIManager.closePanel('left');
                }
            });
        }

        // Cover button (optional - only if exists in HTML)
        const coverBtn = document.getElementById('go-to-cover');
        if (coverBtn) {
            coverBtn.addEventListener('click', () => {
                if (PDFViewer.pdfDoc) {
                    PDFViewer.goToPage(window.PAGE_MAP ? PAGE_MAP.COVER : 1);
                    if (window.UIManager) UIManager.closePanel('left');
                }
            });
        }

        // Year calendar button (optional - only if exists in HTML)
        const yearBtn = document.getElementById('go-to-year');
        if (yearBtn) {
            yearBtn.addEventListener('click', () => {
                if (PDFViewer.pdfDoc) {
                    PDFViewer.goToPage(window.PAGE_MAP ? PAGE_MAP.YEAR_CALENDAR : 4);
                    if (window.UIManager) UIManager.closePanel('left');
                }
            });
        }

        // Thumbnails button
        const thumbnailsBtn = document.getElementById('show-thumbnails');
        if (thumbnailsBtn) {
            thumbnailsBtn.addEventListener('click', () => {
                if (PDFViewer.pdfDoc) {
                    PDFViewer.showThumbnails();
                    if (window.UIManager) UIManager.closePanel('left');
                } else {
                    if (window.UIManager) {
                        UIManager.showToast('Please load a PDF first');
                    }
                }
            });
        }

        // Month tab buttons
        document.querySelectorAll('.month-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const month = parseInt(btn.dataset.month);
                if (PDFViewer.pdfDoc) {
                    PDFViewer.goToMonth(month);
                    if (window.UIManager) UIManager.closePanel('left');
                } else {
                    if (window.UIManager) {
                        UIManager.showToast('Please load a PDF first');
                    }
                }
            });
        });

        // Page number input (go to page)
        const pageInput = document.getElementById('page-input');
        if (pageInput) {
            pageInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const pageNum = parseInt(pageInput.value);
                    if (PDFViewer.pdfDoc && pageNum >= 1 && pageNum <= PDFViewer.totalPages) {
                        PDFViewer.goToPage(pageNum);
                        pageInput.value = '';
                        if (window.UIManager) UIManager.closePanel('left');
                    } else {
                        if (window.UIManager) {
                            UIManager.showToast('Invalid page number');
                        }
                    }
                }
            });
        }

        // ========== DRAWING TOOLS (Right Panel) ==========

        // Tool buttons (pen, highlighter, eraser, text)
        document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tool = e.currentTarget.dataset.tool;

                // Handle drawing tools
                if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
                    // Switch to draw mode if not already
                    if (window.UIManager && UIManager.mode !== 'draw') {
                        UIManager.toggleMode();
                    }
                    if (window.DrawingLayer) {
                        DrawingLayer.setTool(tool);
                    }
                    // Hide text formatting section
                    const textSection = document.getElementById('text-formatting-section');
                    if (textSection) {
                        textSection.style.display = 'none';
                    }
                }

                // Handle text tool
                if (tool === 'text') {
                    // Switch to select mode for text annotation
                    if (window.UIManager && UIManager.mode !== 'select') {
                        UIManager.toggleMode();
                    }
                    // Show text formatting section
                    const textSection = document.getElementById('text-formatting-section');
                    if (textSection) {
                        textSection.style.display = 'block';
                    }
                }

                // Update active state
                document.querySelectorAll('.tool-btn[data-tool]').forEach(b => {
                    b.classList.remove('active');
                });
                e.currentTarget.classList.add('active');
            });
        });

        // Clear page button
        const clearPageBtn = document.getElementById('clear-page-btn');
        if (clearPageBtn) {
            console.log('Clear page button found, adding listener');
            clearPageBtn.addEventListener('click', () => {
                console.log('Clear page button clicked');
                if (window.DrawingLayer) {
                    DrawingLayer.clearPage();
                }
            });
        } else {
            console.warn('Clear page button not found');
        }

        // ========== SEARCH (Top Panel) ==========
        // Note: Search functionality is now handled by SearchManager

        // Search close button
        const searchClose = document.getElementById('search-close');
        if (searchClose) {
            searchClose.addEventListener('click', () => {
                if (window.UIManager) {
                    UIManager.closePanel('top');
                }
            });
        }

        // ========== SETTINGS BUTTON ==========
        const settingsBtn = document.getElementById('settings-btn');
        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                this.showSettings();
                if (window.UIManager) UIManager.closePanel('right');
            });
        }

        // ========== LEGACY UI (for old modals) ==========

        // Prevent default drag/drop on document
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => e.preventDefault());
    },

    // Update date display
    updateDateDisplay() {
        const dateEl = document.getElementById('current-date');

        // Element doesn't exist in new UI - skip update
        if (!dateEl) {
            return;
        }

        const now = new Date();

        const options = {weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'};
        dateEl.textContent = now.toLocaleDateString('en-US', options);

        // Update at midnight
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const msUntilMidnight = tomorrow - now;

        setTimeout(() => {
            this.updateDateDisplay();
        }, msUntilMidnight);
    },

    // Check for previously loaded PDF and auto-load if available
    async checkForPreviousPDF() {
        const loaded = await PDFViewer.autoLoadPDF();

        if (!loaded) {
            console.log('No previous PDF found - showing upload screen');
            // Upload screen is already visible by default
        }
    },

    // Show settings dialog
    showSettings() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>Settings</h2>

                <div style="margin: 20px 0;">
                    <h3 style="margin-bottom: 10px;">PDF File</h3>
                    <button class="btn-secondary" onclick="App.changePDF()">📄 Change PDF File</button>
                    <p style="font-size: 12px; color: #666; margin-top: 5px;">
                        Load a different planner PDF
                    </p>
                </div>

                <div style="margin: 20px 0;">
                    <h3 style="margin-bottom: 10px;">Tools</h3>
                    <label style="display: block; margin-bottom: 10px;">
                        Default tool:
                        <select id="default-tool" style="margin-left: 10px; padding: 5px;">
                            <option value="pen">Pen</option>
                            <option value="highlighter">Highlighter</option>
                            <option value="eraser">Eraser</option>
                        </select>
                    </label>

                    <label style="display: block; margin-bottom: 10px;">
                        Default stroke width:
                        <input type="range" id="default-stroke" min="1" max="20" value="${DrawingLayer.strokeWidth}" style="margin-left: 10px;">
                        <span id="stroke-value">${DrawingLayer.strokeWidth}</span>
                    </label>
                </div>

                <div style="margin: 20px 0;">
                    <h3 style="margin-bottom: 10px;">Data</h3>
                    <button class="btn-secondary" onclick="App.exportAllData()">Export All Data (JSON)</button>
                    <button class="btn-secondary" onclick="App.importAllData()" style="margin-left: 10px;">Import Data</button>
                    <br><br>
                    <button class="btn-secondary" onclick="App.clearAllData()" style="color: #e74c3c; border-color: #e74c3c;">Clear All Data</button>
                </div>

                <div style="margin: 20px 0;">
                    <h3 style="margin-bottom: 10px;">About</h3>
                    <p>NoteNote 2026 Digital Planner Lite</p>
                    <p>iPad-optimized PDF annotation system</p>
                    <p>Built with PDF.js, pdf-lib, and Dexie</p>
                </div>

                <div class="modal-buttons">
                    <button class="btn-primary" onclick="App.saveSettings(); this.closest('.modal').remove();">Save & Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Stroke width slider
        const strokeSlider = modal.querySelector('#default-stroke');
        const strokeValue = modal.querySelector('#stroke-value');

        strokeSlider.addEventListener('input', (e) => {
            strokeValue.textContent = e.target.value;
        });

        // Load saved settings
        this.loadSettings();

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Change PDF file
    changePDF() {
        const pdfUpload = document.getElementById('pdf-upload');
        if (pdfUpload) {
            pdfUpload.click();
        }
    },

    // Save settings
    async saveSettings() {
        const defaultTool = document.getElementById('default-tool').value;
        const defaultStroke = parseInt(document.getElementById('default-stroke').value);

        await StorageManager.saveSetting('defaultTool', defaultTool);
        await StorageManager.saveSetting('defaultStroke', defaultStroke);

        // Apply settings
        DrawingLayer.setTool(defaultTool);
        DrawingLayer.strokeWidth = defaultStroke;
        document.getElementById('stroke-width').value = defaultStroke;

        PDFViewer.showToast('Settings saved', 'success');
    },

    // Load settings
    async loadSettings() {
        const defaultTool = await StorageManager.getSetting('defaultTool', 'pen');
        const defaultStroke = await StorageManager.getSetting('defaultStroke', 2);

        const toolSelect = document.getElementById('default-tool');
        const strokeInput = document.getElementById('default-stroke');

        if (toolSelect) toolSelect.value = defaultTool;
        if (strokeInput) strokeInput.value = defaultStroke;
    },

    // Show search dialog
    showSearchDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>Search PDF</h2>
                <input type="text" id="search-input" placeholder="Search for text..." style="width: 100%; padding: 10px; margin-bottom: 20px; font-size: 16px;">
                <div id="search-results" style="max-height: 300px; overflow-y: auto;"></div>
                <div class="modal-buttons">
                    <button class="btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Search functionality
        const searchInput = modal.querySelector('#search-input');
        searchInput.addEventListener('input', (e) => {
            // TODO: Implement search
            console.log('Search:', e.target.value);
        });

        searchInput.focus();

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Export all data as JSON
    async exportAllData() {
        try {
            const data = await StorageManager.exportData();

            const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `notenote-data-${new Date().toISOString().split('T')[0]}.json`;
            a.click();

            URL.revokeObjectURL(url);

            PDFViewer.showToast('Data exported', 'success');
        } catch (error) {
            console.error('Export error:', error);
            PDFViewer.showToast('Export failed', 'error');
        }
    },

    // Import data from JSON
    async importAllData() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';

        input.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            try {
                const text = await file.text();
                const data = JSON.parse(text);

                if (confirm('Import data? This will merge with existing data.')) {
                    await StorageManager.importData(data);
                    PDFViewer.showToast('Data imported successfully', 'success');

                    // Reload current page
                    if (PDFViewer.pdfDoc) {
                        await PDFViewer.renderPage(PDFViewer.currentPage);
                    }
                }
            } catch (error) {
                console.error('Import error:', error);
                PDFViewer.showToast('Import failed. Invalid file.', 'error');
            }
        });

        input.click();
    },

    // Clear all data
    async clearAllData() {
        if (!confirm('Are you sure you want to clear ALL data? This cannot be undone!')) return;
        if (!confirm('Really delete everything? All drawings, photos, and annotations will be lost!')) return;

        try {
            await StorageManager.clearAllData();
            PDFViewer.showToast('All data cleared', 'success');

            // Refresh page
            setTimeout(() => {
                window.location.reload();
            }, 2000);
        } catch (error) {
            console.error('Clear error:', error);
            PDFViewer.showToast('Failed to clear data', 'error');
        }
    },

    // Get storage statistics
    async getStorageStats() {
        const stats = await StorageManager.getStorageStats();
        console.log('Storage stats:', stats);
        return stats;
    },

    // Close sidebar
    closeSidebar() {
        document.getElementById('sidebar-menu').classList.remove('open');
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        App.init();
    });
} else {
    App.init();
}

// Make App globally available
window.App = App;

// Service Worker registration (for PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.log('Service Worker registration failed:', err));
    });
}
