// Hyperlink Layer - Handle PDF hyperlinks and make them clickable

const HyperlinkLayer = {
    currentPage: null,
    links: [],
    linkLayer: null,

    init() {
        this.createLinkLayer();
        console.log('Hyperlink Layer initialized');
    },

    createLinkLayer() {
        // No visual layer needed - we'll detect clicks on the canvas directly
        console.log('Hyperlink layer initialized (invisible click detection)');
    },

    // Load and render hyperlinks for current page
    async loadLinksForPage(pageNum) {
        if (!window.PDFViewer || !PDFViewer.pdfDoc) return;

        this.currentPage = pageNum;
        this.clearLinks();

        try {
            const page = await PDFViewer.pdfDoc.getPage(pageNum);
            const annotations = await page.getAnnotations();

            // Filter for link annotations
            const linkAnnotations = annotations.filter(annot =>
                annot.subtype === 'Link' && (annot.dest || annot.url)
            );

            if (linkAnnotations.length > 0) {
                console.log(`Found ${linkAnnotations.length} links on page ${pageNum}`);
                await this.renderLinks(linkAnnotations, page);
            }
        } catch (error) {
            console.error('Error loading links:', error);
        }
    },

    // Render clickable link areas (invisible - just for click detection)
    async renderLinks(annotations, page) {
        const viewport = page.getViewport({ scale: PDFViewer.scale });
        const canvas = document.getElementById('pdf-canvas');
        if (!canvas) return;

        // Store annotations for click detection
        this.links = annotations.map(annotation => {
            const rect = annotation.rect;
            if (!rect || rect.length !== 4) return null;

            const [x1, y1, x2, y2] = rect;

            // Convert PDF coordinates to canvas coordinates using viewport transformation
            // PDF.js viewport.convertToViewportPoint handles rotation and scaling properly
            const [canvasX1, canvasY1] = viewport.convertToViewportPoint(x1, y1);
            const [canvasX2, canvasY2] = viewport.convertToViewportPoint(x2, y2);

            // Ensure coordinates are in correct order (min, max)
            const minX = Math.min(canvasX1, canvasX2);
            const maxX = Math.max(canvasX1, canvasX2);
            const minY = Math.min(canvasY1, canvasY2);
            const maxY = Math.max(canvasY1, canvasY2);

            return {
                rect: [minX, minY, maxX, maxY],
                annotation: annotation
            };
        }).filter(link => link !== null);

        // Add click handler to canvas
        this.setupCanvasClickHandler(canvas);
    },

    // DEBUG: Draw rectangles showing hyperlink bounds
    drawDebugOverlay(canvas) {
        // Create or get overlay canvas
        let overlay = document.getElementById('hyperlink-debug-overlay');
        if (!overlay) {
            overlay = document.createElement('canvas');
            overlay.id = 'hyperlink-debug-overlay';
            overlay.style.position = 'absolute';
            overlay.style.pointerEvents = 'none'; // Don't block clicks
            overlay.style.zIndex = '1000';
            canvas.parentElement.appendChild(overlay);
        }

        // Match canvas position exactly using getBoundingClientRect
        const rect = canvas.getBoundingClientRect();
        const parentRect = canvas.parentElement.getBoundingClientRect();
        overlay.style.top = (rect.top - parentRect.top) + 'px';
        overlay.style.left = (rect.left - parentRect.left) + 'px';

        overlay.width = canvas.width;
        overlay.height = canvas.height;
        overlay.style.width = canvas.style.width;
        overlay.style.height = canvas.style.height;

        const ctx = overlay.getContext('2d');
        ctx.clearRect(0, 0, overlay.width, overlay.height);

        // Draw each hyperlink as a semi-transparent rectangle
        this.links.forEach((link, index) => {
            const [x1, y1, x2, y2] = link.rect;

            // Different colors for different regions
            if (x1 < 100) {
                ctx.strokeStyle = 'rgba(0, 255, 0, 0.8)'; // Green for left panel
            } else if (x1 > 1150) {
                ctx.strokeStyle = 'rgba(0, 0, 255, 0.8)'; // Blue for right panel
            } else if (y1 < 50) {
                ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)'; // Red for top panel
            } else {
                ctx.strokeStyle = 'rgba(255, 255, 0, 0.8)'; // Yellow for other links
            }

            ctx.lineWidth = 2;
            ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

            // Fill with semi-transparent color
            ctx.fillStyle = ctx.strokeStyle.replace('0.8', '0.2');
            ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

            // Label with number
            ctx.fillStyle = 'white';
            ctx.font = '12px monospace';
            ctx.fillText(`#${index + 1}`, x1 + 5, y1 + 15);
        });

        console.log(`📍 Debug overlay drawn with ${this.links.length} link bounds (Green=Left, Blue=Right, Red=Top, Yellow=Other)`);
    },

    // Clear debug overlay
    clearDebugOverlay() {
        const overlay = document.getElementById('hyperlink-debug-overlay');
        if (overlay) {
            overlay.remove();
        }
    },

    // Setup click handler on PDF canvas
    setupCanvasClickHandler(canvas) {
        // Remove old handler if exists
        if (this.canvasClickHandler) {
            canvas.removeEventListener('click', this.canvasClickHandler);
        }

        this.canvasClickHandler = async (e) => {
            // Only handle clicks when in select mode (not drawing)
            if (window.UIManager && UIManager.mode === 'draw') return;

            const rect = canvas.getBoundingClientRect();

            // Get click position in CLIENT space (CSS pixels)
            const clientX = e.clientX - rect.left;
            const clientY = e.clientY - rect.top;

            // Scale from CLIENT space to CANVAS space
            // Canvas is rendered at higher resolution then scaled down by CSS
            const scaleX = canvas.width / canvas.clientWidth;
            const scaleY = canvas.height / canvas.clientHeight;
            const x = clientX * scaleX;
            const y = clientY * scaleY;

            // Check if click is within any link bounds
            for (const link of this.links) {
                const [x1, y1, x2, y2] = link.rect;

                if (x >= x1 && x <= x2 && y >= y1 && y <= y2) {
                    e.preventDefault();
                    e.stopPropagation();
                    await this.handleLinkClick(link.annotation);
                    break;
                }
            }
        };

        canvas.addEventListener('click', this.canvasClickHandler);
    },

    // Handle link click - navigate to destination
    async handleLinkClick(annotation) {
        try {
            // Handle internal PDF links (dest)
            if (annotation.dest) {
                const destPage = await this.resolveDestination(annotation.dest);
                if (destPage) {
                    console.log(`Navigating to page ${destPage} via hyperlink`);
                    await PDFViewer.goToPage(destPage);

                    if (window.UIManager) {
                        UIManager.showToast(`Jumped to page ${destPage}`);
                    }
                }
            }
            // Handle external URLs
            else if (annotation.url) {
                window.open(annotation.url, '_blank');
            }
        } catch (error) {
            console.error('Error handling link click:', error);
        }
    },

    // Resolve PDF destination to page number
    async resolveDestination(dest) {
        if (!PDFViewer.pdfDoc) return null;

        try {
            // If dest is a string (named destination), resolve it
            if (typeof dest === 'string') {
                const namedDest = await PDFViewer.pdfDoc.getDestination(dest);
                if (namedDest) {
                    dest = namedDest;
                }
            }

            // dest is an array: [pageRef, /XYZ, left, top, zoom]
            if (Array.isArray(dest) && dest.length > 0) {
                const pageRef = dest[0];

                // Get page index from reference
                const pageIndex = await PDFViewer.pdfDoc.getPageIndex(pageRef);
                return pageIndex + 1; // Convert to 1-based page number
            }
        } catch (error) {
            console.error('Error resolving destination:', error);
        }

        return null;
    },

    // Clear all links
    clearLinks() {
        this.links = [];
        this.clearDebugOverlay();
    },

    // Update link positions when zoom changes
    async updateLinksForZoom() {
        if (this.currentPage) {
            await this.loadLinksForPage(this.currentPage);
        }
    }
};

// Make globally available
window.HyperlinkLayer = HyperlinkLayer;
