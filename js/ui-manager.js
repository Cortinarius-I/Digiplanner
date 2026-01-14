// UI Manager - Handle immersive interface, panels, and tool toggle

const UIManager = {
    mode: 'draw', // 'draw' or 'select'
    panels: {
        left: false,
        right: false,
        top: false
    },

    init() {
        console.log('UI Manager initializing...');
        this.setupToggle();
        this.setupPanels();
        this.setupTriggers();
        this.setupKeyboard();
        this.setupSwipeGestures();
        this.setupColorPresets();
        this.setupStrokeSlider();

        // Set initial UI state
        this.updateToggleUI();
        this.updateCursor();

        console.log('UI Manager initialized');
    },

    // ========== TOOL TOGGLE ==========

    setupToggle() {
        const toggle = document.getElementById('tool-toggle');
        if (!toggle) return;

        toggle.addEventListener('click', () => {
            this.toggleMode();
        });
    },

    toggleMode() {
        this.mode = this.mode === 'draw' ? 'select' : 'draw';
        this.updateToggleUI();
        this.updateDrawingLayer();
        this.updateCursor();

        console.log('Mode switched to:', this.mode);
    },

    updateToggleUI() {
        const penIcon = document.querySelector('.icon-pen');
        const pointerIcon = document.querySelector('.icon-pointer');
        const label = document.querySelector('.toggle-label');

        if (!penIcon || !pointerIcon || !label) return;

        // Show the NEXT mode (what clicking will switch TO), not current mode
        if (this.mode === 'draw') {
            // Currently in draw mode, so show select icon (clicking switches to select)
            penIcon.classList.remove('active');
            pointerIcon.classList.add('active');
            label.textContent = 'Select';
        } else {
            // Currently in select mode, so show pen icon (clicking switches to draw)
            penIcon.classList.add('active');
            pointerIcon.classList.remove('active');
            label.textContent = 'Draw';
        }
    },

    updateDrawingLayer() {
        if (window.DrawingLayer) {
            DrawingLayer.setMode(this.mode);
        }
    },

    updateCursor() {
        const pdfContainer = document.getElementById('pdf-container');
        if (!pdfContainer) return;

        if (this.mode === 'draw') {
            pdfContainer.style.cursor = 'crosshair';
        } else {
            pdfContainer.style.cursor = 'default';
        }
    },

    // ========== PANEL MANAGEMENT ==========

    openPanel(panel) {
        const panelEl = document.getElementById(`${panel}-panel`);
        if (!panelEl) {
            console.warn(`Panel element not found: ${panel}-panel`);
            return;
        }

        console.log(`Opening ${panel} panel`);

        // Close other panels
        if (panel === 'left' || panel === 'right') {
            if (panel === 'left') this.closePanel('right');
            if (panel === 'right') this.closePanel('left');
        }

        panelEl.classList.add('open');
        this.panels[panel] = true;
    },

    closePanel(panel) {
        const panelEl = document.getElementById(`${panel}-panel`);
        if (!panelEl) return;

        panelEl.classList.remove('open');
        this.panels[panel] = false;
    },

    togglePanel(panel) {
        if (this.panels[panel]) {
            this.closePanel(panel);
        } else {
            this.openPanel(panel);
        }
    },

    closeAllPanels() {
        this.closePanel('left');
        this.closePanel('right');
        this.closePanel('top');
    },

    setupPanels() {
        // Close buttons
        document.querySelectorAll('.close-panel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const panel = e.target.dataset.panel;
                this.closePanel(panel);
            });
        });

        // Click outside to close (but not on PDF)
        document.addEventListener('click', (e) => {
            const clickedInPanel = e.target.closest('.side-panel') || e.target.closest('.top-panel');
            const clickedTrigger = e.target.closest('.panel-trigger');
            const clickedToggle = e.target.closest('.tool-toggle');
            const clickedInPDF = e.target.closest('.pdf-container');

            if (!clickedInPanel && !clickedTrigger && !clickedToggle && !clickedInPDF) {
                this.closeAllPanels();
            }
        });
    },

    // ========== EDGE TRIGGERS ==========

    setupTriggers() {
        const leftTrigger = document.querySelector('.left-trigger');
        const rightTrigger = document.querySelector('.right-trigger');

        if (leftTrigger) {
            leftTrigger.addEventListener('click', () => this.togglePanel('left'));
        }

        if (rightTrigger) {
            rightTrigger.addEventListener('click', () => this.togglePanel('right'));
        }
    },

    // ========== KEYBOARD SHORTCUTS ==========

    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            // Tab: Toggle mode
            if (e.key === 'Tab') {
                e.preventDefault();
                this.toggleMode();
            }

            // Escape: Close panels
            if (e.key === 'Escape') {
                this.closeAllPanels();
            }

            // [: Left panel
            if (e.key === '[') {
                this.togglePanel('left');
            }

            // ]: Right panel
            if (e.key === ']') {
                this.togglePanel('right');
            }

            // /: Search
            if (e.key === '/' && !e.target.matches('input, textarea')) {
                e.preventDefault();
                this.togglePanel('top');
                setTimeout(() => {
                    document.getElementById('search-input')?.focus();
                }, 300);
            }
        });
    },

    // ========== SWIPE GESTURES ==========

    setupSwipeGestures() {
        let touchStartX = 0;
        let touchStartY = 0;

        document.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        }, { passive: true });

        document.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;

            const deltaX = touchEndX - touchStartX;
            const deltaY = touchEndY - touchStartY;

            const threshold = 100;

            // Swipe right from left edge
            if (touchStartX < 50 && deltaX > threshold && Math.abs(deltaY) < 50) {
                this.openPanel('left');
            }

            // Swipe left from right edge
            if (touchStartX > window.innerWidth - 50 && deltaX < -threshold && Math.abs(deltaY) < 50) {
                this.openPanel('right');
            }

            // Swipe down from top
            if (touchStartY < 50 && deltaY > threshold && Math.abs(deltaX) < 50) {
                this.openPanel('top');
            }

            // Swipe up from bottom (close panels)
            if (touchStartY > window.innerHeight - 50 && deltaY < -threshold) {
                this.closeAllPanels();
            }
        }, { passive: true });
    },

    // ========== COLOR PRESETS ==========

    setupColorPresets() {
        document.querySelectorAll('.color-preset').forEach(btn => {
            btn.addEventListener('click', () => {
                const color = btn.dataset.color;
                const colorPicker = document.getElementById('color-picker');

                if (colorPicker) {
                    colorPicker.value = color;
                    // Trigger change event
                    colorPicker.dispatchEvent(new Event('change'));
                }

                if (window.DrawingLayer) {
                    DrawingLayer.currentColor = color;
                }
            });
        });
    },

    // ========== STROKE SLIDER ==========

    setupStrokeSlider() {
        const slider = document.getElementById('stroke-width');
        const valueDisplay = document.getElementById('stroke-value');

        if (!slider || !valueDisplay) return;

        slider.addEventListener('input', (e) => {
            const value = e.target.value;
            valueDisplay.textContent = value + 'px';

            if (window.DrawingLayer) {
                DrawingLayer.strokeWidth = parseInt(value);
            }
        });
    },

    // ========== UTILITY ==========

    showToast(message, duration = 3000) {
        const toast = document.createElement('div');
        toast.className = 'toast show';
        toast.textContent = message;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }
};

// Make globally available
window.UIManager = UIManager;
