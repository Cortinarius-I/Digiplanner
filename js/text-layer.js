// text-layer.js - Text Annotation System for NoteNote 2026 Digital Planner

const TextLayer = {
    // State
    currentTextBox: null,
    textBoxes: [],
    isEditing: false,
    selectedFont: 'Arial',
    selectedSize: 16,
    selectedColor: '#000000',

    // Initialize
    init() {
        console.log('Text Layer initializing...');
        this.setupEventListeners();
        this.loadTextBoxes();
        console.log('Text Layer initialized');
    },

    // Setup event listeners
    setupEventListeners() {
        // Click on PDF to add text box (only in select mode)
        const pdfContainer = document.getElementById('pdf-container');
        if (pdfContainer) {
            pdfContainer.addEventListener('click', (e) => {
                this.handleCanvasClick(e);
            });
        }

        // Font selector
        const fontSelect = document.getElementById('text-font');
        if (fontSelect) {
            fontSelect.addEventListener('change', (e) => {
                this.selectedFont = e.target.value;
                if (this.currentTextBox) {
                    this.updateTextBoxStyle(this.currentTextBox);
                }
            });
        }

        // Font size
        const sizeInput = document.getElementById('text-size');
        if (sizeInput) {
            sizeInput.addEventListener('input', (e) => {
                this.selectedSize = parseInt(e.target.value);
                if (this.currentTextBox) {
                    this.updateTextBoxStyle(this.currentTextBox);
                }
            });
        }

        // Text color
        const colorInput = document.getElementById('text-color');
        if (colorInput) {
            colorInput.addEventListener('input', (e) => {
                this.selectedColor = e.target.value;
                if (this.currentTextBox) {
                    this.updateTextBoxStyle(this.currentTextBox);
                }
            });
        }

        // Delete text box button
        const deleteBtn = document.getElementById('delete-text-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                if (this.currentTextBox) {
                    this.deleteTextBox(this.currentTextBox);
                }
            });
        }
    },

    // Handle canvas click to add text
    handleCanvasClick(e) {
        // Only add text in select mode
        if (window.UIManager && UIManager.mode !== 'select') {
            return;
        }

        // Don't create text box if clicking on existing one
        if (e.target.classList.contains('text-box')) {
            return;
        }

        // Check if text tool is active
        const textBtn = document.querySelector('.tool-btn[data-tool="text"]');
        if (!textBtn || !textBtn.classList.contains('active')) {
            return;
        }

        // Get click position relative to PDF CANVAS (not container)
        const pdfCanvas = document.getElementById('pdf-canvas');
        if (!pdfCanvas) return;

        const canvasRect = pdfCanvas.getBoundingClientRect();
        const x = e.clientX - canvasRect.left;
        const y = e.clientY - canvasRect.top;

        this.createTextBox(x, y);
    },

    // Create new text box
    createTextBox(x, y) {
        const pageNum = window.PDFViewer ? PDFViewer.currentPage : 1;

        // Get PDF canvas - we'll position directly on it
        const pdfCanvas = document.getElementById('pdf-canvas');
        if (!pdfCanvas) return;

        const canvasRect = pdfCanvas.getBoundingClientRect();
        const containerRect = document.getElementById('pdf-container').getBoundingClientRect();

        // x and y are already relative to PDF canvas from handleCanvasClick
        // Store these as the relative positions
        const relativeX = x;
        const relativeY = y;

        // Calculate absolute position (canvas position + relative position)
        const absoluteX = (canvasRect.left - containerRect.left) + relativeX;
        const absoluteY = (canvasRect.top - containerRect.top) + relativeY;

        const textBox = document.createElement('div');
        textBox.className = 'text-box';
        textBox.contentEditable = true;
        textBox.style.cssText = `
            position: absolute;
            left: ${absoluteX}px;
            top: ${absoluteY}px;
            min-width: 20px;
            min-height: 20px;
            padding: 2px;
            font-family: ${this.selectedFont};
            font-size: ${this.selectedSize}px;
            color: ${this.selectedColor};
            background: transparent;
            border: none;
            outline: none;
            cursor: text;
            z-index: 1000;
            white-space: pre-wrap;
            word-wrap: break-word;
        `;

        textBox.dataset.page = pageNum;
        textBox.dataset.relativeX = relativeX;
        textBox.dataset.relativeY = relativeY;

        // Add to container
        const pdfContainer = document.getElementById('pdf-container');
        if (pdfContainer) {
            pdfContainer.appendChild(textBox);
        }

        // Focus and select
        textBox.focus();
        this.currentTextBox = textBox;

        // Add event listeners
        textBox.addEventListener('blur', () => {
            // Delete if empty
            if (textBox.textContent.trim() === '') {
                this.deleteTextBox(textBox);
            } else {
                this.saveTextBox(textBox);
            }
        });

        textBox.addEventListener('input', () => {
            this.saveTextBox(textBox);
        });

        textBox.addEventListener('focus', () => {
            // Show subtle border when editing
            textBox.style.outline = '1px dashed rgba(61, 51, 40, 0.3)';
        });

        textBox.addEventListener('blur', () => {
            // Remove border when done editing
            textBox.style.outline = 'none';
        });

        // Prevent arrow keys from navigating pages when editing text
        textBox.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.stopPropagation();
            }
        });

        // Make draggable
        this.makeTextBoxDraggable(textBox);

        // Add to array
        this.textBoxes.push(textBox);

        return textBox;
    },

    // Make text box draggable
    makeTextBoxDraggable(textBox) {
        let isDragging = false;
        let startX, startY, initialLeft, initialTop;

        textBox.addEventListener('mousedown', (e) => {
            // Only drag if Alt key is held (to prevent interfering with text selection)
            if (!e.altKey) return;

            e.preventDefault();
            e.stopPropagation();

            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = textBox.offsetLeft;
            initialTop = textBox.offsetTop;

            textBox.style.cursor = 'move';
            textBox.contentEditable = false; // Disable editing during drag
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;

            e.preventDefault();

            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;

            const newLeft = initialLeft + deltaX;
            const newTop = initialTop + deltaY;

            textBox.style.left = newLeft + 'px';
            textBox.style.top = newTop + 'px';

            // Update relative position
            const pdfCanvas = document.getElementById('pdf-canvas');
            const pdfContainer = document.getElementById('pdf-container');
            if (pdfCanvas && pdfContainer) {
                const canvasRect = pdfCanvas.getBoundingClientRect();
                const containerRect = pdfContainer.getBoundingClientRect();
                textBox.dataset.relativeX = newLeft - (canvasRect.left - containerRect.left);
                textBox.dataset.relativeY = newTop - (canvasRect.top - containerRect.top);
            }
        });

        document.addEventListener('mouseup', () => {
            if (isDragging) {
                isDragging = false;
                textBox.style.cursor = 'text';
                textBox.contentEditable = true; // Re-enable editing
                this.saveTextBox(textBox);
            }
        });
    },

    // Update text box style
    updateTextBoxStyle(textBox) {
        if (!textBox) return;

        textBox.style.fontFamily = this.selectedFont;
        textBox.style.fontSize = this.selectedSize + 'px';
        textBox.style.color = this.selectedColor;

        this.saveTextBox(textBox);
    },

    // Save text box to storage
    async saveTextBox(textBox) {
        if (!textBox || !window.StorageManager) return;

        const pageNum = parseInt(textBox.dataset.page) || 1;

        // Don't save empty text boxes
        if (textBox.textContent.trim() === '') {
            return;
        }

        const annotationData = {
            content: textBox.textContent,
            position: {
                relativeX: parseFloat(textBox.dataset.relativeX),
                relativeY: parseFloat(textBox.dataset.relativeY),
                width: textBox.offsetWidth,
                height: textBox.offsetHeight
            },
            font: {
                family: textBox.style.fontFamily.replace(/['"]/g, '') || this.selectedFont,
                size: parseInt(textBox.style.fontSize) || this.selectedSize,
                color: textBox.style.color || this.selectedColor
            }
        };

        // Update existing annotation or create new one
        if (textBox.dataset.annotationId) {
            await StorageManager.updateAnnotation(parseInt(textBox.dataset.annotationId), annotationData);
        } else {
            const id = await StorageManager.saveAnnotation({
                pageNumber: pageNum,
                type: 'text',
                data: annotationData
            });
            textBox.dataset.annotationId = id;
        }
    },

    // Delete text box
    async deleteTextBox(textBox) {
        if (!textBox) return;

        // Remove from DOM
        textBox.remove();

        // Remove from array
        const index = this.textBoxes.indexOf(textBox);
        if (index > -1) {
            this.textBoxes.splice(index, 1);
        }

        // Remove from storage using annotation ID
        if (window.StorageManager && textBox.dataset.annotationId) {
            await StorageManager.deleteAnnotation(parseInt(textBox.dataset.annotationId));
        }

        this.currentTextBox = null;
    },

    // Load saved text boxes for current page
    async loadTextBoxes() {
        if (!window.PDFViewer || !window.StorageManager) return;

        const pageNum = PDFViewer.currentPage || 1;
        console.log(`[TextLayer] Loading text boxes for page ${pageNum}`);

        const annotations = await StorageManager.getAnnotationsForPage(pageNum);

        // Clear existing text boxes
        this.clearTextBoxes();

        // Filter text annotations from the flat array
        const textAnnotations = annotations.filter(ann => ann.type === 'text');

        console.log(`[TextLayer] Found ${textAnnotations.length} text boxes for page ${pageNum}`);

        // Recreate text boxes from saved data
        textAnnotations.forEach(annotation => {
            this.recreateTextBox(annotation, pageNum);
        });
    },

    // Recreate text box from saved data
    recreateTextBox(annotation, pageNum) {
        const { content, position, font } = annotation.data;

        // Get PDF canvas position
        const pdfCanvas = document.getElementById('pdf-canvas');
        const pdfContainer = document.getElementById('pdf-container');
        if (!pdfCanvas || !pdfContainer) {
            console.warn('[TextLayer] Cannot recreate text box - PDF canvas or container not found');
            return;
        }

        const canvasRect = pdfCanvas.getBoundingClientRect();
        const containerRect = pdfContainer.getBoundingClientRect();

        // Calculate absolute position from relative position
        const absoluteX = (canvasRect.left - containerRect.left) + position.relativeX;
        const absoluteY = (canvasRect.top - containerRect.top) + position.relativeY;

        console.log(`[TextLayer] Recreating text "${content.substring(0, 20)}..." at relative (${position.relativeX}, ${position.relativeY}) → absolute (${absoluteX}, ${absoluteY})`);

        const textBox = document.createElement('div');
        textBox.className = 'text-box';
        textBox.contentEditable = true;
        textBox.textContent = content;
        textBox.style.cssText = `
            position: absolute;
            left: ${absoluteX}px;
            top: ${absoluteY}px;
            min-width: 20px;
            min-height: 20px;
            padding: 2px;
            font-family: ${font.family};
            font-size: ${font.size}px;
            color: ${font.color};
            background: transparent;
            border: none;
            outline: none;
            cursor: text;
            z-index: 1000;
            white-space: pre-wrap;
            word-wrap: break-word;
        `;

        textBox.dataset.page = pageNum;
        textBox.dataset.relativeX = position.relativeX;
        textBox.dataset.relativeY = position.relativeY;
        textBox.dataset.annotationId = annotation.id;

        pdfContainer.appendChild(textBox);

        // Add event listeners
        textBox.addEventListener('blur', () => {
            // Delete if empty
            if (textBox.textContent.trim() === '') {
                this.deleteTextBox(textBox);
            } else {
                this.saveTextBox(textBox);
            }
        });

        textBox.addEventListener('input', () => {
            this.saveTextBox(textBox);
        });

        textBox.addEventListener('focus', () => {
            // Show subtle border when editing
            textBox.style.outline = '1px dashed rgba(61, 51, 40, 0.3)';
            this.currentTextBox = textBox;
        });

        textBox.addEventListener('blur', () => {
            // Remove border when done editing
            textBox.style.outline = 'none';
        });

        textBox.addEventListener('click', () => {
            this.currentTextBox = textBox;
            this.selectedFont = font.family;
            this.selectedSize = font.size;
            this.selectedColor = font.color;
        });

        // Prevent arrow keys from navigating pages when editing text
        textBox.addEventListener('keydown', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.stopPropagation();
            }
        });

        this.makeTextBoxDraggable(textBox);
        this.textBoxes.push(textBox);
    },

    // Clear all text boxes from view
    clearTextBoxes() {
        this.textBoxes.forEach(textBox => textBox.remove());
        this.textBoxes = [];
        this.currentTextBox = null;
    },

    // Clear all text boxes on current page
    async clearPage() {
        if (!window.PDFViewer) return;

        // Delete each text box individually (which removes from storage)
        const textBoxesCopy = [...this.textBoxes];
        for (const textBox of textBoxesCopy) {
            await this.deleteTextBox(textBox);
        }
    }
};

// Export to window
window.TextLayer = TextLayer;
