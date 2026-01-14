// sticker-manager.js - Sticker System for NoteNote 2026 Digital Planner

const StickerManager = {
    // State
    stickers: [],
    placedStickers: [],
    currentSticker: null,
    stickerFolder: '../NoteNote_2025_Stickers/',

    // Available sticker files (in alphabetical order)
    stickerFiles: [
        'arrow01.png', 'arrow02.png', 'arrow03.png', 'arrow04.png', 'arrow05.png', 'arrow06.png',
        'arrow_in_circle_blk.png', 'arrow_in_circle_wht.png',
        'clock_blk.png', 'clock_wht.png',
        'current_music_blk.png', 'current_music_wht.png',
        'fourfour_blk.png', 'fourfour_wht.png',
        'healthjournal_backsticker.png', 'healthjournal_frontsticker.png',
        'important_blk.png', 'important_wht.png',
        'journeymap_worldmap.png',
        'notenote_blk.png', 'notenote_wht.png',
        'perpetual_no_dates.png', 'perpetual_with_days.png',
        'photocard_01.png', 'photocard_02.png', 'photocard_03.png',
        'pola.png',
        'shape_beehive.png', 'shape_circle.png', 'shape_oval.png', 'shape_ring.png',
        'washi_01.png', 'washi_02.png', 'washi_03.png'
    ],

    // Initialize
    init() {
        console.log('Sticker Manager initializing...');
        this.loadStickers();
        this.setupEventListeners();
        console.log('Sticker Manager initialized');
    },

    // Load stickers
    loadStickers() {
        this.stickers = this.stickerFiles.map(file => ({
            name: file.replace('.png', '').replace(/_/g, ' '),
            // Don't encode - browser handles spaces in src attributes
            path: this.stickerFolder + file,
            file: file
        }));
    },

    // Setup event listeners
    setupEventListeners() {
        // Stickers button
        const stickersBtn = document.getElementById('stickers-btn');
        if (stickersBtn) {
            stickersBtn.addEventListener('click', () => {
                this.showStickerPicker();
            });
        }
    },

    // Show sticker picker modal
    showStickerPicker() {
        // Create modal if doesn't exist
        let modal = document.getElementById('sticker-picker-modal');
        if (!modal) {
            modal = this.createStickerPickerModal();
        }

        // Show modal
        modal.classList.add('active');

        // Close right panel
        if (window.UIManager) {
            UIManager.closePanel('right');
        }
    },

    // Create sticker picker modal
    createStickerPickerModal() {
        const modal = document.createElement('div');
        modal.id = 'sticker-picker-modal';
        modal.className = 'modal sticker-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Choose a Sticker</h2>
                    <button class="close-modal" onclick="StickerManager.closeStickerPicker()">×</button>
                </div>
                <div class="modal-body">
                    <div class="sticker-grid" id="sticker-grid">
                        ${this.stickers.map((sticker, index) => `
                            <div class="sticker-item" data-index="${index}" onclick="StickerManager.selectSticker(${index})">
                                <img src="${sticker.path}" alt="${sticker.name}" loading="lazy">
                                <span class="sticker-name">${sticker.name}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Click outside to close
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeStickerPicker();
            }
        });

        return modal;
    },

    // Close sticker picker
    closeStickerPicker() {
        const modal = document.getElementById('sticker-picker-modal');
        if (modal) {
            modal.classList.remove('active');
        }
    },

    // Select sticker from picker
    selectSticker(index) {
        const sticker = this.stickers[index];
        if (!sticker) return;

        // Close modal
        this.closeStickerPicker();

        // Add sticker to center of current page
        this.addStickerToPage(sticker);
    },

    // Add sticker to page
    addStickerToPage(sticker, position = null, skipSave = false) {
        const pageNum = window.PDFViewer ? PDFViewer.currentPage : 1;

        // Default position (center of viewport)
        const pdfContainer = document.getElementById('pdf-container');
        if (!pdfContainer) return;

        const rect = pdfContainer.getBoundingClientRect();
        const defaultX = position ? position.x : (rect.width / 2) - 50;
        const defaultY = position ? position.y : (rect.height / 2) - 50;

        const stickerEl = document.createElement('div');
        stickerEl.className = 'placed-sticker';
        stickerEl.dataset.page = pageNum;
        stickerEl.dataset.stickerFile = sticker.file;

        const img = document.createElement('img');
        img.src = sticker.path;
        img.alt = sticker.name;
        img.draggable = false;

        stickerEl.appendChild(img);

        stickerEl.style.cssText = `
            position: absolute;
            left: ${defaultX}px;
            top: ${defaultY}px;
            width: 100px;
            height: auto;
            cursor: move;
            z-index: 900;
            user-select: none;
        `;

        pdfContainer.appendChild(stickerEl);

        // Make draggable and resizable
        this.makeStickerInteractive(stickerEl);

        // Save to array
        this.placedStickers.push(stickerEl);

        // Only save to storage if this is a new sticker (not recreated from storage)
        if (!skipSave) {
            this.saveStickerToStorage(stickerEl);
        }

        // Show toast only for new stickers
        if (!skipSave && window.UIManager) {
            UIManager.showToast(`Added ${sticker.name}`);
        }

        return stickerEl;
    },

    // Make sticker interactive (drag, resize, rotate, delete)
    makeStickerInteractive(stickerEl) {
        let isDragging = false;
        let isResizing = false;
        let isRotating = false;
        let startX, startY, initialLeft, initialTop, initialWidth, initialHeight;
        let centerX, centerY, initialAngle, currentRotation;

        // Add control buttons
        const controls = document.createElement('div');
        controls.className = 'sticker-controls';
        controls.innerHTML = `
            <button class="sticker-control resize-handle" title="Resize">↔️</button>
            <button class="sticker-control rotate-handle" title="Rotate">↻</button>
            <button class="sticker-control delete-handle" title="Delete">×</button>
        `;
        stickerEl.appendChild(controls);

        // Dragging
        const onMouseDown = (e) => {
            if (e.target.classList.contains('sticker-control')) return;

            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            initialLeft = stickerEl.offsetLeft;
            initialTop = stickerEl.offsetTop;

            stickerEl.style.cursor = 'move';
            this.currentSticker = stickerEl;
        };
        stickerEl.addEventListener('mousedown', onMouseDown);

        // Resizing
        const resizeHandle = controls.querySelector('.resize-handle');
        if (resizeHandle) {
            resizeHandle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                isResizing = true;
                startX = e.clientX;
                initialWidth = stickerEl.offsetWidth;
                this.currentSticker = stickerEl;
            });
        }

        // Delete
        const deleteHandle = controls.querySelector('.delete-handle');
        if (deleteHandle) {
            deleteHandle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteSticker(stickerEl);
            });
        }

        // Rotate (drag-style)
        const rotateHandle = controls.querySelector('.rotate-handle');
        if (rotateHandle) {
            rotateHandle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                isRotating = true;

                // Get center of sticker
                const rect = stickerEl.getBoundingClientRect();
                centerX = rect.left + rect.width / 2;
                centerY = rect.top + rect.height / 2;

                // Get current rotation
                currentRotation = parseInt(stickerEl.dataset.rotation || 0);

                // Calculate initial angle from center to mouse
                const dx = e.clientX - centerX;
                const dy = e.clientY - centerY;
                initialAngle = Math.atan2(dy, dx) * (180 / Math.PI);

                this.currentSticker = stickerEl;
            });
        }

        // Mouse move (global)
        const onMouseMove = (e) => {
            if (isDragging) {
                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;
                stickerEl.style.left = (initialLeft + deltaX) + 'px';
                stickerEl.style.top = (initialTop + deltaY) + 'px';
            }

            if (isResizing) {
                const deltaX = e.clientX - startX;
                const newWidth = Math.max(50, initialWidth + deltaX);
                stickerEl.style.width = newWidth + 'px';
            }

            if (isRotating) {
                // Calculate angle from center to current mouse position
                const dx = e.clientX - centerX;
                const dy = e.clientY - centerY;
                const currentAngle = Math.atan2(dy, dx) * (180 / Math.PI);

                // Calculate rotation delta and add to initial rotation
                const angleDelta = currentAngle - initialAngle;
                const newRotation = currentRotation + angleDelta;

                stickerEl.dataset.rotation = Math.round(newRotation);
                stickerEl.style.transform = `rotate(${newRotation}deg)`;
            }
        };
        document.addEventListener('mousemove', onMouseMove);

        // Mouse up (global)
        const onMouseUp = () => {
            if (isDragging || isResizing || isRotating) {
                isDragging = false;
                isResizing = false;
                isRotating = false;
                stickerEl.style.cursor = 'move';
                this.saveStickerToStorage(stickerEl);
            }
        };
        document.addEventListener('mouseup', onMouseUp);
    },

    // Delete sticker
    async deleteSticker(stickerEl) {
        // Remove from DOM
        stickerEl.remove();

        // Remove from array
        const index = this.placedStickers.indexOf(stickerEl);
        if (index > -1) {
            this.placedStickers.splice(index, 1);
        }

        // Remove from storage using annotation ID
        if (window.StorageManager && stickerEl.dataset.annotationId) {
            await StorageManager.deleteAnnotation(parseInt(stickerEl.dataset.annotationId));
        }

        this.currentSticker = null;
    },

    // Save sticker to storage
    async saveStickerToStorage(stickerEl) {
        if (!stickerEl || !window.StorageManager) return;

        const pageNum = parseInt(stickerEl.dataset.page) || 1;

        const annotationData = {
            file: stickerEl.dataset.stickerFile,
            position: {
                x: stickerEl.offsetLeft,
                y: stickerEl.offsetTop,
                width: stickerEl.offsetWidth,
                rotation: parseInt(stickerEl.dataset.rotation || 0)
            }
        };

        // Update existing annotation or create new one
        if (stickerEl.dataset.annotationId) {
            await StorageManager.updateAnnotation(parseInt(stickerEl.dataset.annotationId), annotationData);
        } else {
            const id = await StorageManager.saveAnnotation({
                pageNumber: pageNum,
                type: 'sticker',
                data: annotationData
            });
            stickerEl.dataset.annotationId = id;
        }
    },

    // Load stickers for current page
    async loadStickersForPage(pageNum) {
        if (!window.StorageManager) return;

        // Clear existing stickers from view
        this.clearStickers();

        // Load from storage
        const annotations = await StorageManager.getAnnotationsForPage(pageNum);

        // Filter sticker annotations from the flat array
        const stickerAnnotations = annotations.filter(ann => ann.type === 'sticker');

        stickerAnnotations.forEach(annotation => {
            this.recreateSticker(annotation);
        });
    },

    // Recreate sticker from saved data
    recreateSticker(annotation) {
        const { file, position } = annotation.data;

        // Find sticker info
        const stickerInfo = this.stickers.find(s => s.file === file);
        if (!stickerInfo) return;

        // Add sticker without saving (skipSave = true)
        const stickerEl = this.addStickerToPage(stickerInfo, { x: position.x, y: position.y }, true);

        if (stickerEl) {
            // Apply saved size, rotation, and annotation ID
            stickerEl.style.width = position.width + 'px';
            if (position.rotation) {
                stickerEl.dataset.rotation = position.rotation;
                stickerEl.style.transform = `rotate(${position.rotation}deg)`;
            }
            stickerEl.dataset.annotationId = annotation.id;
        }
    },

    // Clear all stickers from view
    clearStickers() {
        this.placedStickers.forEach(sticker => sticker.remove());
        this.placedStickers = [];
        this.currentSticker = null;
    },

    // Clear all stickers on current page
    async clearPage() {
        if (!window.PDFViewer) return;

        // Delete each sticker individually (which removes from storage)
        const stickersCopy = [...this.placedStickers];
        for (const sticker of stickersCopy) {
            await this.deleteSticker(sticker);
        }
    }
};

// Export to window
window.StickerManager = StickerManager;
