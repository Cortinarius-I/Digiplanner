// PDF Viewer - Handles PDF rendering using PDF.js

// Page mapping for NoteNote 2026 Composition Planner
const PAGE_MAP = {
    COVER: 1,
    PALETTE: 2,
    ABOUT_ME: 3,
    YEAR_CALENDAR: 4,
    YEARLY_SCHEDULER: 5,
    // Month pages (approximate - these are monthly overview pages)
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
    // Daily pages start after year overview
    DAILY_PAGE_START: 6  // First daily page (Jan 1, 2026)
};

const PDFViewer = {
    pdfDoc: null,
    currentPage: 1,
    totalPages: 0,
    scale: 1.5,
    rendering: false,

    // Canvas elements
    pdfCanvas: null,
    pdfContext: null,

    // Initialize PDF.js
    init() {
        // Set PDF.js worker
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

        this.pdfCanvas = document.getElementById('pdf-canvas');
        this.pdfContext = this.pdfCanvas.getContext('2d', { willReadFrequently: true });

        // Setup event listeners
        this.setupEventListeners();

        console.log('PDF Viewer initialized');
    },

    setupEventListeners() {
        // File upload
        const uploadBtn = document.getElementById('upload-pdf-btn');
        const pdfUpload = document.getElementById('pdf-upload');

        if (uploadBtn && pdfUpload) {
            uploadBtn.addEventListener('click', () => {
                pdfUpload.click();
            });

            pdfUpload.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file && file.type === 'application/pdf') {
                    this.loadPDF(file);
                }
            });
        }

        // Navigation buttons (from old UI - may not exist)
        const prevBtn = document.getElementById('prev-page-btn');
        const nextBtn = document.getElementById('next-page-btn');

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                this.previousPage();
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                this.nextPage();
            });
        }

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                this.previousPage();
            } else if (e.key === 'ArrowRight') {
                this.nextPage();
            }
        });

        // Menu items (from old UI - may not exist)
        const loadPdfMenu = document.getElementById('load-pdf-menu');
        if (loadPdfMenu && pdfUpload) {
            loadPdfMenu.addEventListener('click', () => {
                pdfUpload.click();
                if (this.closeSidebar) this.closeSidebar();
            });
        }
    },

    // Load PDF from file
    async loadPDF(file, startPage = null) {
        try {
            const arrayBuffer = await file.arrayBuffer();

            // Clone the ArrayBuffer BEFORE PDF.js processes it (PDF.js detaches the buffer)
            // Create a TRUE deep copy by allocating new buffer and copying bytes
            // Use the CLONE for PDF.js, keep the ORIGINAL for storage
            const arrayBufferForPdfJs = new ArrayBuffer(arrayBuffer.byteLength);
            new Uint8Array(arrayBufferForPdfJs).set(new Uint8Array(arrayBuffer));

            const loadingTask = pdfjsLib.getDocument({data: arrayBufferForPdfJs});

            this.pdfDoc = await loadingTask.promise;
            this.totalPages = this.pdfDoc.numPages;
            this.currentPage = 1;

            // Update UI
            document.getElementById('total-pages').textContent = this.totalPages;

            // Hide loading screen
            document.getElementById('loading-screen').classList.remove('active');

            // Save PDF file data and metadata for auto-load
            // Use the original ArrayBuffer (the clone was given to PDF.js and is now detached)
            await StorageManager.savePDFMetadata({
                filename: file.name,
                fileData: arrayBuffer, // Use original buffer (clone was detached by PDF.js)
                totalPages: this.totalPages,
                lastPage: startPage || 1
            });

            // Mark as launched
            localStorage.setItem('notenote_launched', 'true');

            // Start at last viewed page or specified page
            const pageToLoad = startPage || 1;
            await this.renderPage(pageToLoad);

            // Show success toast
            if (window.UIManager) {
                UIManager.showToast(`Loaded: ${file.name}` + (startPage ? ` (page ${startPage})` : ''));
            }

            console.log(`PDF loaded: ${this.totalPages} pages, starting at page ${pageToLoad}`);
        } catch (error) {
            console.error('Error loading PDF:', error);
            if (window.UIManager) {
                UIManager.showToast('Failed to load PDF');
            }
        }
    },

    // Auto-load last used PDF
    async autoLoadPDF() {
        try {
            console.log('🔍 Checking for previously loaded PDF...');
            const metadata = await StorageManager.getPDFMetadata();

            if (!metadata) {
                console.log('❌ No PDF metadata found in database');
                return false;
            }

            console.log('✓ PDF metadata found:', {
                filename: metadata.filename,
                totalPages: metadata.totalPages,
                lastPage: metadata.lastPage,
                hasFileData: !!metadata.fileData,
                fileDataSize: metadata.fileData ? metadata.fileData.byteLength : 0
            });

            if (metadata && metadata.fileData) {
                console.log(`📄 Auto-loading PDF: ${metadata.filename}`);

                const loadingTask = pdfjsLib.getDocument({data: metadata.fileData});
                this.pdfDoc = await loadingTask.promise;
                this.totalPages = this.pdfDoc.numPages;

                // Update UI
                document.getElementById('total-pages').textContent = this.totalPages;
                document.getElementById('loading-screen').classList.remove('active');

                // Load last viewed page
                const lastPage = metadata.lastPage || 1;
                await this.renderPage(lastPage);

                if (window.UIManager) {
                    UIManager.showToast(`Reopened: ${metadata.filename}`);
                }

                console.log(`✅ Auto-loaded ${metadata.filename} at page ${lastPage}`);
                return true;
            } else {
                console.log('❌ PDF metadata exists but no fileData found');
                return false;
            }
        } catch (error) {
            console.error('❌ Auto-load failed:', error);
            return false;
        }
    },

    // Render specific page
    async renderPage(pageNum) {
        if (this.rendering || !this.pdfDoc) return;

        this.rendering = true;

        try {
            const page = await this.pdfDoc.getPage(pageNum);
            const viewport = page.getViewport({scale: this.scale});

            // Set canvas dimensions
            this.pdfCanvas.width = viewport.width;
            this.pdfCanvas.height = viewport.height;

            // Render PDF page to canvas
            const renderContext = {
                canvasContext: this.pdfContext,
                viewport: viewport
            };

            await page.render(renderContext).promise;

            // Update current page
            this.currentPage = pageNum;
            document.getElementById('current-page').textContent = this.currentPage;

            // Update drawing canvas size to match
            if (window.DrawingLayer) {
                DrawingLayer.updateCanvasSize(viewport.width, viewport.height);
                await DrawingLayer.loadAnnotationsForPage(this.currentPage);
            }

            // Load text boxes for this page
            if (window.TextLayer) {
                await TextLayer.loadTextBoxes();
            }

            // Load stickers for this page
            if (window.StickerManager) {
                await StickerManager.loadStickersForPage(this.currentPage);
            }

            // Load photos for this page
            if (window.PhotoManager) {
                await PhotoManager.loadPhotosForPage(this.currentPage);
            }

            // Load hyperlinks for this page
            if (window.HyperlinkLayer) {
                await HyperlinkLayer.loadLinksForPage(this.currentPage);
            }

            // Update navigation buttons
            this.updateNavigationButtons();

            // Save last viewed page
            const metadata = await StorageManager.getPDFMetadata();
            if (metadata) {
                await StorageManager.savePDFMetadata({
                    ...metadata,
                    lastPage: this.currentPage
                });
            }

            this.rendering = false;

            console.log(`Rendered page ${pageNum}`);
        } catch (error) {
            console.error('Error rendering page:', error);
            this.rendering = false;
        }
    },

    // Go to next page
    async nextPage() {
        if (this.currentPage < this.totalPages) {
            await this.renderPage(this.currentPage + 1);
        }
    },

    // Go to previous page
    async previousPage() {
        if (this.currentPage > 1) {
            await this.renderPage(this.currentPage - 1);
        }
    },

    // Jump to specific page
    async goToPage(pageNum) {
        if (pageNum >= 1 && pageNum <= this.totalPages) {
            await this.renderPage(pageNum);
        }
    },

    // Update navigation button states
    updateNavigationButtons() {
        const prevBtn = document.getElementById('prev-page-btn');
        const nextBtn = document.getElementById('next-page-btn');

        prevBtn.disabled = this.currentPage === 1;
        nextBtn.disabled = this.currentPage === this.totalPages;

        prevBtn.style.opacity = prevBtn.disabled ? '0.3' : '1';
        nextBtn.style.opacity = nextBtn.disabled ? '0.3' : '1';
    },

    // Zoom in
    zoomIn() {
        this.scale = Math.min(this.scale + 0.25, 3);
        this.renderPage(this.currentPage);
        if (window.HyperlinkLayer) {
            HyperlinkLayer.updateLinksForZoom();
        }
    },

    // Zoom out
    zoomOut() {
        this.scale = Math.max(this.scale - 0.25, 0.5);
        this.renderPage(this.currentPage);
        if (window.HyperlinkLayer) {
            HyperlinkLayer.updateLinksForZoom();
        }
    },

    // Reset zoom
    resetZoom() {
        this.scale = 1.5;
        this.renderPage(this.currentPage);
        if (window.HyperlinkLayer) {
            HyperlinkLayer.updateLinksForZoom();
        }
    },

    // Generate thumbnail for page
    async generateThumbnail(pageNum, maxWidth = 120) {
        try {
            const page = await this.pdfDoc.getPage(pageNum);
            const viewport = page.getViewport({scale: 1});

            // Calculate scale to fit maxWidth
            const scale = maxWidth / viewport.width;
            const scaledViewport = page.getViewport({scale});

            // Create temporary canvas for thumbnail
            const canvas = document.createElement('canvas');
            canvas.width = scaledViewport.width;
            canvas.height = scaledViewport.height;

            const context = canvas.getContext('2d');
            await page.render({
                canvasContext: context,
                viewport: scaledViewport
            }).promise;

            return canvas;
        } catch (error) {
            console.error('Error generating thumbnail:', error);
            return null;
        }
    },

    // Show thumbnails sidebar
    async showThumbnails() {
        // Create modal for thumbnails
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <h2>Page Thumbnails</h2>
                <div class="thumbnails-grid" id="thumbnails-container"></div>
                <div class="modal-buttons">
                    <button class="btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Generate thumbnails
        const container = document.getElementById('thumbnails-container');
        for (let i = 1; i <= this.totalPages; i++) {
            const thumbDiv = document.createElement('div');
            thumbDiv.className = 'thumbnail';
            if (i === this.currentPage) thumbDiv.classList.add('active');

            const canvas = await this.generateThumbnail(i);
            if (canvas) {
                thumbDiv.appendChild(canvas);
                thumbDiv.addEventListener('click', async () => {
                    await this.goToPage(i);
                    modal.remove();
                });
            }

            container.appendChild(thumbDiv);
        }

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Search PDF text
    async searchText(query) {
        // TODO: Implement text search using PDF.js text layer
        console.log('Search:', query);
    },

    // Close sidebar
    closeSidebar() {
        document.getElementById('sidebar-menu').classList.remove('open');
    },

    // Show toast notification
    showToast(message, type = 'info') {
        if (window.UIManager) {
            UIManager.showToast(message);
        }
    },

    // Go to today's page
    async goToToday() {
        const today = new Date();
        const jan1_2026 = new Date(2026, 0, 1); // Jan 1, 2026

        // Calculate days since Jan 1, 2026
        const daysDiff = Math.floor((today - jan1_2026) / (1000 * 60 * 60 * 24));

        // Calculate page number (each day has ~1 page)
        const todayPage = PAGE_MAP.DAILY_PAGE_START + daysDiff;

        // Navigate if valid
        if (todayPage >= 1 && todayPage <= this.totalPages) {
            await this.renderPage(todayPage);
            if (window.UIManager) {
                UIManager.showToast(`Jumped to today: ${today.toLocaleDateString()}`);
            }
            console.log(`Navigated to today: page ${todayPage}`);
        } else if (todayPage > this.totalPages) {
            // Today is past the planner's date range
            await this.renderPage(this.totalPages);
            if (window.UIManager) {
                UIManager.showToast('Today is past planner range - showing last page');
            }
        } else {
            // Today is before the planner's start
            await this.renderPage(PAGE_MAP.YEAR_CALENDAR);
            if (window.UIManager) {
                UIManager.showToast('Today is before planner range - showing year calendar');
            }
        }
    },

    // Go to specific month page
    async goToMonth(monthNum) {
        const monthPages = [
            PAGE_MAP.JANUARY, PAGE_MAP.FEBRUARY, PAGE_MAP.MARCH,
            PAGE_MAP.APRIL, PAGE_MAP.MAY, PAGE_MAP.JUNE,
            PAGE_MAP.JULY, PAGE_MAP.AUGUST, PAGE_MAP.SEPTEMBER,
            PAGE_MAP.OCTOBER, PAGE_MAP.NOVEMBER, PAGE_MAP.DECEMBER
        ];

        if (monthNum >= 1 && monthNum <= 12) {
            const monthPage = monthPages[monthNum - 1];
            await this.renderPage(monthPage);

            const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                               'July', 'August', 'September', 'October', 'November', 'December'];

            if (window.UIManager) {
                UIManager.showToast(`Jumped to ${monthNames[monthNum - 1]}`);
            }
        }
    }
};

// Make globally available
window.PDFViewer = PDFViewer;
