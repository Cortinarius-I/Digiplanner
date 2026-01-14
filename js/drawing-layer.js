// Drawing Layer - iPad-optimized drawing with Apple Pencil support

const DrawingLayer = {
    canvas: null,
    ctx: null,
    isDrawing: false,
    currentTool: 'pen',
    currentColor: '#1C1D1E',
    strokeWidth: 2,
    mode: 'draw', // 'draw' or 'select'

    // Drawing state
    paths: [], // All paths for current page
    currentPath: null, // Path being drawn
    undoStack: [],
    redoStack: [],

    // Touch/Pencil tracking
    lastPoint: null,
    lastTimestamp: 0,

    // Initialize drawing layer
    init() {
        this.canvas = document.getElementById('drawing-canvas');
        this.ctx = this.canvas.getContext('2d', {
            // REMOVED desynchronized - it was preventing canvas from rendering!
            willReadFrequently: true,
            alpha: true // Ensure alpha channel is enabled
        });

        // Enable high-DPI canvas
        this.setupHighDPICanvas();

        // Setup event listeners
        this.setupEventListeners();

        // Setup tool buttons
        this.setupToolButtons();

        // Set initial mode (enable drawing by default)
        this.canvas.style.pointerEvents = 'auto';
        this.canvas.style.cursor = 'crosshair';

        console.log('Drawing Layer initialized with iPad/Apple Pencil support');
    },

    // Setup high-DPI canvas for Retina displays
    setupHighDPICanvas() {
        const dpr = window.devicePixelRatio || 1;

        // This will be called after PDF renders with proper dimensions
        this.devicePixelRatio = dpr;
    },

    // Update canvas size to match PDF
    updateCanvasSize(width, height) {
        if (!this.canvas || !this.ctx) {
            console.warn('Drawing canvas not initialized yet');
            return;
        }

        const dpr = this.devicePixelRatio || window.devicePixelRatio || 1;

        // Set display size
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';

        // Set actual size in memory (scaled for DPR)
        // NOTE: Setting canvas.width/height automatically clears the canvas AND resets the context
        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;

        // After resizing, the context is reset, so we need to reapply the scale
        this.ctx.scale(dpr, dpr);

        console.log(`Drawing canvas resized to ${width}x${height} (DPR: ${dpr}, actual: ${this.canvas.width}x${this.canvas.height})`);

        // Redraw all paths (canvas was cleared when we set width/height)
        this.redrawCanvas();
    },

    // Setup event listeners for drawing
    setupEventListeners() {
        // Pointer Events (supports mouse, touch, and Apple Pencil)
        this.canvas.addEventListener('pointerdown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('pointermove', (e) => this.draw(e));
        this.canvas.addEventListener('pointerup', (e) => this.stopDrawing(e));
        this.canvas.addEventListener('pointercancel', (e) => this.stopDrawing(e));

        // Prevent default touch behaviors
        this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), {passive: false});
        this.canvas.addEventListener('touchmove', (e) => e.preventDefault(), {passive: false});

        // Prevent context menu on long press
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

        // Undo/Redo keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                this.undo();
            } else if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                this.redo();
            }
        });

        // Tool shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'p' || e.key === 'P') {
                this.setTool('pen');
            } else if (e.key === 'h' || e.key === 'H') {
                this.setTool('highlighter');
            } else if (e.key === 'e' || e.key === 'E') {
                this.setTool('eraser');
            }
        });

        // Undo/Redo buttons
        document.getElementById('undo-btn').addEventListener('click', () => this.undo());
        document.getElementById('redo-btn').addEventListener('click', () => this.redo());

        // Color picker
        const colorPicker = document.getElementById('color-picker');
        colorPicker.addEventListener('change', (e) => {
            this.currentColor = e.target.value;
        });

        // Stroke width slider
        const strokeSlider = document.getElementById('stroke-width');
        strokeSlider.addEventListener('input', (e) => {
            this.strokeWidth = parseInt(e.target.value);
        });
    },

    // Setup tool buttons
    setupToolButtons() {
        const toolButtons = document.querySelectorAll('.tool-btn');
        toolButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tool = e.currentTarget.dataset.tool;
                this.setTool(tool);
            });
        });
    },

    // Set drawing tool
    setTool(tool) {
        this.currentTool = tool;

        // Update button states
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tool === tool);
        });

        // Update cursor
        this.canvas.className = 'drawing-canvas tool-' + tool;

        console.log('Tool changed to:', tool);
    },

    // Set drawing mode (called by UIManager)
    setMode(mode) {
        this.mode = mode;

        // Only update canvas if it exists
        if (this.canvas) {
            if (mode === 'draw') {
                // Enable drawing
                this.canvas.style.pointerEvents = 'auto';
                this.canvas.style.cursor = 'crosshair';
            } else {
                // Disable drawing (for link clicking in select mode)
                this.canvas.style.pointerEvents = 'none';
                this.canvas.style.cursor = 'default';
            }
        }

        console.log('Drawing mode set to:', mode);
    },

    // Start drawing
    startDrawing(e) {
        // Don't draw in select mode
        if (this.mode !== 'draw') return;

        this.isDrawing = true;

        const point = this.getPoint(e);
        this.lastPoint = point;
        this.lastTimestamp = e.timeStamp;

        // Start new path
        this.currentPath = {
            tool: this.currentTool,
            color: this.currentColor,
            width: this.strokeWidth,
            points: [point],
            pressure: e.pressure || 0.5 // Apple Pencil pressure
        };

        // Clear redo stack when starting new drawing
        this.redoStack = [];
    },

    // Draw
    draw(e) {
        if (!this.isDrawing) return;

        const point = this.getPoint(e);
        const pressure = e.pressure || 0.5; // Apple Pencil pressure

        // Add point to current path
        this.currentPath.points.push({
            x: point.x,
            y: point.y,
            pressure: pressure,
            timestamp: e.timeStamp
        });

        // Draw line segment
        this.drawLineSegment(this.lastPoint, point, pressure);

        this.lastPoint = point;
        this.lastTimestamp = e.timeStamp;
    },

    // Stop drawing
    async stopDrawing(e) {
        if (!this.isDrawing) return;

        this.isDrawing = false;

        // Add completed path to paths array
        if (this.currentPath && this.currentPath.points.length > 0) {
            this.paths.push(this.currentPath);
            this.undoStack.push(this.currentPath);

            // Save only the new path to IndexedDB
            await this.savePath(this.currentPath);
        }

        this.currentPath = null;
        this.lastPoint = null;
    },

    // Get point coordinates from event
    getPoint(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    },

    // Draw line segment (with pressure sensitivity for Apple Pencil)
    drawLineSegment(from, to, pressure) {
        this.ctx.save();

        // Configure drawing style based on tool
        if (this.currentTool === 'pen') {
            this.ctx.globalCompositeOperation = 'source-over';
            this.ctx.strokeStyle = this.currentColor;
            this.ctx.lineWidth = this.strokeWidth * pressure;
            this.ctx.globalAlpha = 1;
        } else if (this.currentTool === 'highlighter') {
            this.ctx.globalCompositeOperation = 'multiply';
            this.ctx.strokeStyle = this.currentColor;
            this.ctx.lineWidth = this.strokeWidth * 3; // Wider for highlighter
            this.ctx.globalAlpha = 0.3; // Semi-transparent
        } else if (this.currentTool === 'eraser') {
            this.ctx.globalCompositeOperation = 'destination-out';
            this.ctx.lineWidth = this.strokeWidth * 2; // Wider for eraser
        }

        // Smooth line with quadratic curve
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        this.ctx.beginPath();
        this.ctx.moveTo(from.x, from.y);
        this.ctx.lineTo(to.x, to.y);
        this.ctx.stroke();

        this.ctx.restore();
    },

    // Redraw entire canvas from paths
    redrawCanvas() {
        // Clear canvas using CSS dimensions (not physical pixel dimensions)
        // Since ctx is scaled by DPR, we need to use the logical dimensions
        const dpr = this.devicePixelRatio || window.devicePixelRatio || 1;
        const width = this.canvas.width / dpr;
        const height = this.canvas.height / dpr;

        this.ctx.clearRect(0, 0, width, height);

        // Redraw all paths
        this.paths.forEach(path => {
            this.drawPath(path);
        });
    },

    // Draw a complete path
    drawPath(path) {
        if (!path || !path.points || path.points.length === 0) return;

        // Temporarily set tool to path's tool
        const originalTool = this.currentTool;
        const originalColor = this.currentColor;
        const originalWidth = this.strokeWidth;

        this.currentTool = path.tool;
        this.currentColor = path.color;
        this.strokeWidth = path.width;

        // Draw all segments in the path
        for (let i = 1; i < path.points.length; i++) {
            const from = path.points[i - 1];
            const to = path.points[i];
            const pressure = to.pressure || 0.5;

            this.drawLineSegment(from, to, pressure);
        }

        // Restore original tool settings
        this.currentTool = originalTool;
        this.currentColor = originalColor;
        this.strokeWidth = originalWidth;
    },

    // Undo last action
    undo() {
        if (this.undoStack.length === 0) return;

        const path = this.undoStack.pop();
        this.redoStack.push(path);

        // Remove path from paths array
        const index = this.paths.indexOf(path);
        if (index > -1) {
            this.paths.splice(index, 1);
        }

        this.redrawCanvas();
        this.saveCurrentPage();

        console.log('Undo - paths remaining:', this.paths.length);
    },

    // Redo last undone action
    redo() {
        if (this.redoStack.length === 0) return;

        const path = this.redoStack.pop();
        this.undoStack.push(path);
        this.paths.push(path);

        this.redrawCanvas();
        this.saveCurrentPage();

        console.log('Redo - paths total:', this.paths.length);
    },

    // Clear current page
    async clearPage() {
        if (!confirm('Clear all drawings on this page?')) return;

        this.paths = [];
        this.undoStack = [];
        this.redoStack = [];

        this.redrawCanvas();

        // Clear from database
        if (window.PDFViewer) {
            await StorageManager.clearPageAnnotations(PDFViewer.currentPage);
        }

        console.log('Page cleared');
    },

    // Save a single path to IndexedDB
    async savePath(path) {
        if (!window.PDFViewer || !path) return;

        const pageNumber = PDFViewer.currentPage;

        const id = await StorageManager.saveAnnotation({
            pageNumber: pageNumber,
            type: 'drawing',
            data: {
                tool: path.tool,
                color: path.color,
                width: path.width,
                points: path.points
            }
        });

        // Store annotation ID on the path for future updates/deletes
        path.annotationId = id;
    },

    // Save current page annotations to IndexedDB (used for undo/redo)
    async saveCurrentPage() {
        if (!window.PDFViewer) return;

        const pageNumber = PDFViewer.currentPage;

        // Clear existing drawing annotations for this page
        // (Filter to only delete 'drawing' type to avoid deleting stickers/text/photos)
        const existingAnnotations = await StorageManager.getAnnotationsForPage(pageNumber);
        const drawingAnnotations = existingAnnotations.filter(ann => ann.type === 'drawing');

        for (const ann of drawingAnnotations) {
            await StorageManager.deleteAnnotation(ann.id);
        }

        // Save all paths
        for (const path of this.paths) {
            const id = await StorageManager.saveAnnotation({
                pageNumber: pageNumber,
                type: 'drawing',
                data: {
                    tool: path.tool,
                    color: path.color,
                    width: path.width,
                    points: path.points
                }
            });
            path.annotationId = id;
        }

        console.log(`Saved ${this.paths.length} paths for page ${pageNumber}`);
    },

    // Load annotations for specific page
    async loadAnnotationsForPage(pageNumber) {
        // Clear current paths
        this.paths = [];
        this.undoStack = [];
        this.redoStack = [];

        // Load from database
        const annotations = await StorageManager.getAnnotationsForPage(pageNumber);

        // Reconstruct paths
        annotations.forEach(annotation => {
            if (annotation.type === 'drawing') {
                this.paths.push(annotation.data);
            }
        });

        // Redraw
        this.redrawCanvas();

        console.log(`Loaded ${this.paths.length} paths for page ${pageNumber}`);
    },

    // Export current page as image
    async exportPageAsImage() {
        // Create temporary canvas combining PDF + drawings
        const tempCanvas = document.createElement('canvas');
        const pdfCanvas = document.getElementById('pdf-canvas');

        tempCanvas.width = pdfCanvas.width;
        tempCanvas.height = pdfCanvas.height;

        const tempCtx = tempCanvas.getContext('2d');

        // Draw PDF
        tempCtx.drawImage(pdfCanvas, 0, 0);

        // Draw annotations
        tempCtx.drawImage(this.canvas, 0, 0);

        // Convert to blob
        return new Promise((resolve) => {
            tempCanvas.toBlob((blob) => {
                resolve(blob);
            }, 'image/png');
        });
    }
};

// Make globally available
window.DrawingLayer = DrawingLayer;
