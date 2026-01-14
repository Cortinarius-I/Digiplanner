// Photo Manager - Handle photo insertion with metadata and doodling

const PhotoManager = {
    photos: [], // Photos on current page
    selectedPhoto: null,
    dragOffset: {x: 0, y: 0},

    // Initialize photo manager
    init() {
        this.setupEventListeners();
        console.log('Photo Manager initialized');
    },

    setupEventListeners() {
        // Photo upload button
        const photoBtn = document.getElementById('photo-btn');
        const photoUpload = document.getElementById('photo-upload');

        if (photoBtn && photoUpload) {
            photoBtn.addEventListener('click', () => {
                photoUpload.click();
            });

            photoUpload.addEventListener('change', (e) => {
                this.handlePhotoUpload(e);
            });
        }

        // Camera capture button (Phase 2)
        const cameraBtn = document.getElementById('camera-btn');
        const cameraCapture = document.getElementById('camera-capture');

        if (cameraBtn && cameraCapture) {
            cameraBtn.addEventListener('click', () => {
                cameraCapture.click();
            });

            cameraCapture.addEventListener('change', (e) => {
                this.handlePhotoUpload(e);
            });
        }

        // Photos menu (from old UI - may not exist)
        const photosMenu = document.getElementById('photos-menu');
        if (photosMenu) {
            photosMenu.addEventListener('click', () => {
                this.showPhotoGallery();
                if (this.closeSidebar) this.closeSidebar();
            });
        }
    },

    // Handle photo upload
    async handlePhotoUpload(e) {
        const files = Array.from(e.target.files);

        for (const file of files) {
            if (file.type.startsWith('image/')) {
                await this.addPhoto(file);
            }
        }

        // Reset input
        e.target.value = '';
    },

    // Add photo to current page
    async addPhoto(file) {
        try {
            // Read file as data URL
            const imageData = await this.readFileAsDataURL(file);

            // Get current page
            const pageNumber = window.PDFViewer ? PDFViewer.currentPage : 1;

            // Get current date
            const date = new Date().toISOString().split('T')[0];

            // Prompt for caption
            const caption = prompt('Add a caption for this photo (optional):') || '';

            // Create photo object
            const photo = {
                pageNumber: pageNumber,
                imageData: imageData,
                position: {
                    x: 100, // Default position
                    y: 100,
                    width: 200,
                    height: 200
                },
                caption: caption,
                date: date
            };

            // Save to database
            const id = await StorageManager.savePhoto(photo);

            // Add to current photos
            photo.id = id;
            this.photos.push(photo);

            // Render photo on page
            this.renderPhoto(photo);

            console.log('Photo added:', id);
            this.showToast('Photo added to page');
        } catch (error) {
            console.error('Error adding photo:', error);
            this.showToast('Failed to add photo', 'error');
        }
    },

    // Add photo from base64 data (used by Google Photos import)
    async addPhotoFromData(imageData, options = {}) {
        try {
            // Get current page
            const pageNumber = window.PDFViewer ? PDFViewer.currentPage : 1;

            // Get current date
            const date = new Date().toISOString().split('T')[0];

            // Create photo object
            const photo = {
                pageNumber: pageNumber,
                imageData: imageData,
                position: {
                    x: 100, // Default position
                    y: 100,
                    width: 200,
                    height: 200
                },
                caption: options.caption || '',
                date: date
            };

            // Save to database
            const id = await StorageManager.savePhoto(photo);

            // Add to current photos
            photo.id = id;
            this.photos.push(photo);

            // Render photo on page
            this.renderPhoto(photo);

            console.log('Photo added from data:', id);
            return photo;
        } catch (error) {
            console.error('Error adding photo from data:', error);
            throw error;
        }
    },

    // Read file as Data URL
    readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    // Render photo on page
    renderPhoto(photo) {
        const layer = document.getElementById('annotation-layer');

        // Create photo element
        const photoDiv = document.createElement('div');
        photoDiv.className = 'annotation-item photo';
        photoDiv.dataset.photoId = photo.id;
        photoDiv.style.left = photo.position.x + 'px';
        photoDiv.style.top = photo.position.y + 'px';
        photoDiv.style.width = photo.position.width + 'px';
        photoDiv.style.height = photo.position.height + 'px';

        // Apply rotation if exists
        if (photo.rotation) {
            photoDiv.dataset.rotation = photo.rotation;
            photoDiv.style.transform = `rotate(${photo.rotation}deg)`;
        }

        // Image
        const img = document.createElement('img');
        img.src = photo.imageData;
        img.alt = photo.caption || 'Photo';
        photoDiv.appendChild(img);

        // Frame overlay (if selected)
        if (photo.frame) {
            const frameImg = document.createElement('img');
            frameImg.className = 'photo-frame';
            frameImg.src = `../NoteNote_2025_Stickers/${photo.frame}.png`;
            frameImg.alt = 'Frame';
            photoDiv.appendChild(frameImg);
        }

        // Control buttons
        const controls = document.createElement('div');
        controls.className = 'photo-controls';
        controls.innerHTML = `
            <button class="photo-control resize-handle" title="Resize">↔️</button>
            <button class="photo-control rotate-handle" title="Rotate">↻</button>
            <button class="photo-control frame-handle" title="Frame">🖼️</button>
            <button class="photo-control delete-handle" title="Delete">×</button>
        `;
        photoDiv.appendChild(controls);

        // Make interactive
        this.makePhotoInteractive(photoDiv, photo);

        layer.appendChild(photoDiv);
    },

    // Make photo draggable and resizable
    makePhotoInteractive(photoDiv, photo) {
        let isDragging = false;
        let isResizing = false;
        let isRotating = false;
        let startX, startY, startWidth, startHeight;
        let centerX, centerY, initialAngle, currentRotation;

        const controls = photoDiv.querySelector('.photo-controls');

        // Get control buttons
        const resizeHandle = controls.querySelector('.resize-handle');
        const rotateHandle = controls.querySelector('.rotate-handle');
        const frameHandle = controls.querySelector('.frame-handle');
        const deleteHandle = controls.querySelector('.delete-handle');

        // Resize
        if (resizeHandle) {
            resizeHandle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                isResizing = true;
                startX = e.clientX;
                startY = e.clientY;
                startWidth = photoDiv.offsetWidth;
                startHeight = photoDiv.offsetHeight;
            });
        }

        // Rotate (drag-style)
        if (rotateHandle) {
            rotateHandle.addEventListener('mousedown', (e) => {
                e.stopPropagation();
                isRotating = true;

                // Get center of photo
                const rect = photoDiv.getBoundingClientRect();
                centerX = rect.left + rect.width / 2;
                centerY = rect.top + rect.height / 2;

                // Get current rotation
                currentRotation = parseInt(photoDiv.dataset.rotation || 0);

                // Calculate initial angle from center to mouse
                const dx = e.clientX - centerX;
                const dy = e.clientY - centerY;
                initialAngle = Math.atan2(dy, dx) * (180 / Math.PI);
            });
        }

        // Frame selection
        if (frameHandle) {
            frameHandle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.showFramePicker(photo, photoDiv);
            });
        }

        // Delete
        if (deleteHandle) {
            deleteHandle.addEventListener('click', async (e) => {
                e.stopPropagation();
                await this.deletePhoto(photo.id);
            });
        }

        // Drag functionality
        photoDiv.addEventListener('mousedown', (e) => {
            if (e.target.classList.contains('photo-control')) return;

            isDragging = true;
            const rect = photoDiv.getBoundingClientRect();
            this.dragOffset.x = e.clientX - rect.left;
            this.dragOffset.y = e.clientY - rect.top;

            e.stopPropagation();
        });

        // Mouse move (global)
        const onMouseMove = (e) => {
            if (isDragging) {
                const layerRect = document.getElementById('annotation-layer').getBoundingClientRect();
                const x = e.clientX - layerRect.left - this.dragOffset.x;
                const y = e.clientY - layerRect.top - this.dragOffset.y;

                photoDiv.style.left = x + 'px';
                photoDiv.style.top = y + 'px';

                // Update photo position
                photo.position.x = x;
                photo.position.y = y;
            } else if (isResizing) {
                const deltaX = e.clientX - startX;
                const deltaY = e.clientY - startY;

                const newWidth = Math.max(100, startWidth + deltaX);
                const newHeight = Math.max(100, startHeight + deltaY);

                photoDiv.style.width = newWidth + 'px';
                photoDiv.style.height = newHeight + 'px';

                // Update photo size
                photo.position.width = newWidth;
                photo.position.height = newHeight;
            } else if (isRotating) {
                // Calculate angle from center to current mouse position
                const dx = e.clientX - centerX;
                const dy = e.clientY - centerY;
                const currentAngle = Math.atan2(dy, dx) * (180 / Math.PI);

                // Calculate rotation delta and add to initial rotation
                const angleDelta = currentAngle - initialAngle;
                const newRotation = currentRotation + angleDelta;

                photoDiv.dataset.rotation = Math.round(newRotation);
                photoDiv.style.transform = `rotate(${newRotation}deg)`;
                photo.rotation = Math.round(newRotation);
            }
        };
        document.addEventListener('mousemove', onMouseMove);

        // Mouse up (global)
        const onMouseUp = async () => {
            if (isDragging || isResizing || isRotating) {
                // Save updated position/size/rotation
                await StorageManager.updatePhoto(photo.id, {
                    position: photo.position,
                    rotation: photo.rotation
                });
            }

            isDragging = false;
            isResizing = false;
            isRotating = false;
        };
        document.addEventListener('mouseup', onMouseUp);
    },

    // Show frame picker modal
    showFramePicker(photo, photoDiv) {
        const frames = [
            { name: 'None', value: null },
            { name: 'Polaroid', value: 'pola' },
            { name: 'Photo Card 1', value: 'photocard_01' },
            { name: 'Photo Card 2', value: 'photocard_02' },
            { name: 'Photo Card 3', value: 'photocard_03' }
        ];

        // Create modal
        const modal = document.createElement('div');
        modal.className = 'modal frame-picker-modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>Choose a Frame</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <div class="frame-grid">
                        ${frames.map(frame => `
                            <div class="frame-item ${photo.frame === frame.value ? 'selected' : ''}"
                                 data-frame="${frame.value}">
                                <div class="frame-preview">
                                    ${frame.value ? `<img src="../NoteNote_2025_Stickers/${frame.value}.png" alt="${frame.name}">` : '<div class="no-frame">No Frame</div>'}
                                </div>
                                <span class="frame-name">${frame.name}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Handle frame selection
        modal.querySelectorAll('.frame-item').forEach(item => {
            item.addEventListener('click', async () => {
                const frameValue = item.dataset.frame === 'null' ? null : item.dataset.frame;

                // Update photo object
                photo.frame = frameValue;

                // Update DOM
                const existingFrame = photoDiv.querySelector('.photo-frame');
                if (existingFrame) {
                    existingFrame.remove();
                }

                if (frameValue) {
                    const frameImg = document.createElement('img');
                    frameImg.className = 'photo-frame';
                    frameImg.src = `../NoteNote_2025_Stickers/${frameValue}.png`;
                    frameImg.alt = 'Frame';

                    // Insert frame before controls
                    const controls = photoDiv.querySelector('.photo-controls');
                    photoDiv.insertBefore(frameImg, controls);
                }

                // Save to database
                await StorageManager.updatePhoto(photo.id, {
                    frame: frameValue
                });

                // Close modal
                modal.remove();

                this.showToast('Frame updated');
            });
        });

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Delete photo
    async deletePhoto(photoId) {
        if (!confirm('Delete this photo?')) return;

        try {
            // Remove from database
            await StorageManager.deletePhoto(photoId);

            // Remove from DOM
            const photoDiv = document.querySelector(`[data-photo-id="${photoId}"]`);
            if (photoDiv) {
                photoDiv.remove();
            }

            // Remove from photos array
            this.photos = this.photos.filter(p => p.id !== photoId);

            this.showToast('Photo deleted');
            console.log('Photo deleted:', photoId);
        } catch (error) {
            console.error('Error deleting photo:', error);
            this.showToast('Failed to delete photo', 'error');
        }
    },

    // Load photos for specific page
    async loadPhotosForPage(pageNumber) {
        // Clear current photos
        const layer = document.getElementById('annotation-layer');
        layer.innerHTML = '';
        this.photos = [];

        // Load from database
        const photos = await StorageManager.getPhotosForPage(pageNumber);

        // Render each photo
        photos.forEach(photo => {
            this.photos.push(photo);
            this.renderPhoto(photo);
        });

        console.log(`Loaded ${photos.length} photos for page ${pageNumber}`);
    },

    // Show photo gallery (all photos)
    async showPhotoGallery() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 800px;">
                <h2>Photo Gallery</h2>
                <div class="photo-grid" id="photo-gallery-grid"></div>
                <div class="modal-buttons">
                    <button class="btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Load all photos
        const photos = await StorageManager.getAllPhotos();

        const grid = document.getElementById('photo-gallery-grid');

        if (photos.length === 0) {
            grid.innerHTML = '<p>No photos yet. Add some using the photo button!</p>';
            return;
        }

        photos.forEach(photo => {
            const item = document.createElement('div');
            item.className = 'photo-grid-item';

            const img = document.createElement('img');
            img.src = photo.imageData;
            img.alt = photo.caption || 'Photo';
            item.appendChild(img);

            if (photo.caption || photo.date) {
                const caption = document.createElement('div');
                caption.className = 'photo-caption';
                caption.textContent = `${photo.date || ''} ${photo.caption || ''}`.trim();
                item.appendChild(caption);
            }

            // Click to go to page
            item.addEventListener('click', async () => {
                if (window.PDFViewer) {
                    await PDFViewer.goToPage(photo.pageNumber);
                    modal.remove();
                }
            });

            grid.appendChild(item);
        });

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Close sidebar
    closeSidebar() {
        document.getElementById('sidebar-menu').classList.remove('open');
    },

    // Show toast
    showToast(message, type = 'info') {
        if (window.PDFViewer) {
            PDFViewer.showToast(message, type);
        }
    }
};

// Make globally available
window.PhotoManager = PhotoManager;
