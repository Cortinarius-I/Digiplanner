// Google Photos Sync - Import photos from Google Photos albums

const GooglePhotos = {
    isSignedIn: false,
    accessToken: null,
    tokenClient: null,
    gapiInited: false,
    gisInited: false,

    // Google API credentials (reuse same CLIENT_ID as calendar, different scope)
    CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    API_KEY: 'YOUR_API_KEY',
    SCOPES: 'https://www.googleapis.com/auth/photoslibrary.readonly',

    // Initialize Google Photos sync
    init() {
        this.setupEventListeners();
        this.loadGoogleAPIs();
        console.log('Google Photos initialized');
    },

    // Load Google API scripts (reuse from calendar if already loaded)
    loadGoogleAPIs() {
        // Check if scripts already loaded by CalendarSync
        if (window.google && window.gapi) {
            this.gapiLoaded();
            this.gisLoaded();
            return;
        }

        // Load GAPI (Google API Client Library)
        const gapiScript = document.createElement('script');
        gapiScript.src = 'https://apis.google.com/js/api.js';
        gapiScript.onload = () => this.gapiLoaded();
        gapiScript.async = true;
        gapiScript.defer = true;
        document.head.appendChild(gapiScript);

        // Load GIS (Google Identity Services)
        const gisScript = document.createElement('script');
        gisScript.src = 'https://accounts.google.com/gsi/client';
        gisScript.onload = () => this.gisLoaded();
        gisScript.async = true;
        gisScript.defer = true;
        document.head.appendChild(gisScript);
    },

    // Callback after GAPI loads
    gapiLoaded() {
        gapi.load('client', async () => {
            await gapi.client.init({
                apiKey: this.API_KEY,
            });
            this.gapiInited = true;
            this.maybeEnableButtons();
        });
    },

    // Callback after GIS loads
    gisLoaded() {
        this.tokenClient = google.accounts.oauth2.initTokenClient({
            client_id: this.CLIENT_ID,
            scope: this.SCOPES,
            callback: '', // defined later
        });
        this.gisInited = true;
        this.maybeEnableButtons();
    },

    // Enable UI once both APIs loaded
    maybeEnableButtons() {
        if (this.gapiInited && this.gisInited) {
            console.log('Google Photos APIs ready');
        }
    },

    setupEventListeners() {
        // Google Photos button
        const photosBtn = document.getElementById('google-photos-btn');
        if (photosBtn) {
            photosBtn.addEventListener('click', () => {
                this.showPhotosDialog();
            });
        }
    },

    // Show Google Photos picker dialog
    showPhotosDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'google-photos-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 700px; max-height: 80vh;">
                <div class="modal-header">
                    <h2>📷 Import from Google Photos</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    ${this.isSignedIn ?
                        `<div id="photos-content">
                            <p>Select an album to view photos:</p>
                            <div id="albums-list" style="margin-top: 15px;">
                                <p style="color: #666;">Loading albums...</p>
                            </div>
                            <div id="photos-grid" style="display: none; margin-top: 20px;">
                                <!-- Photos will be displayed here -->
                            </div>
                        </div>
                        <div class="modal-buttons" style="margin-top: 20px;">
                            <button class="btn-secondary" onclick="GooglePhotos.signOut(); this.closest('.modal').remove();">Sign Out</button>
                        </div>` :
                        `<p>Connect your Google Photos to import photos into your planner</p>
                        <div class="modal-buttons" style="margin-top: 20px;">
                            <button class="btn-primary" onclick="GooglePhotos.signIn()">Sign In with Google</button>
                        </div>`
                    }
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });

        // If signed in, load albums
        if (this.isSignedIn) {
            this.loadAlbums();
        }
    },

    // Sign in to Google Photos
    async signIn() {
        if (!this.gapiInited || !this.gisInited) {
            this.showToast('Google APIs still loading...', 'info');
            return;
        }

        // Check if credentials are set
        if (this.CLIENT_ID.includes('YOUR_CLIENT_ID')) {
            this.showInstructionsDialog();
            return;
        }

        // Request access token
        this.tokenClient.callback = async (resp) => {
            if (resp.error !== undefined) {
                this.showToast('Sign-in failed: ' + resp.error, 'error');
                return;
            }

            this.isSignedIn = true;
            this.accessToken = resp.access_token;
            this.showToast('Signed in to Google Photos!', 'success');

            // Close and reopen dialog to show signed-in state
            document.querySelector('#google-photos-modal')?.remove();
            this.showPhotosDialog();
        };

        this.tokenClient.requestAccessToken({ prompt: 'consent' });
    },

    // Show setup instructions
    showInstructionsDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2>Google Photos Setup Required</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>To use Google Photos integration, you need to set up Google API credentials:</p>
                    <ol style="text-align: left; margin: 20px;">
                        <li>Go to <a href="https://console.cloud.google.com/" target="_blank">Google Cloud Console</a></li>
                        <li>Create a new project or select existing one</li>
                        <li>Enable "Photos Library API"</li>
                        <li>Go to "Credentials" and create:
                            <ul>
                                <li><strong>API Key</strong> (restrict to Photos Library API)</li>
                                <li><strong>OAuth 2.0 Client ID</strong> (Web application)</li>
                                <li>Add <code>${window.location.origin}</code> to Authorized JavaScript origins</li>
                            </ul>
                        </li>
                        <li>Copy your credentials and update them in <code>js/google-photos.js</code>:
                            <pre style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 10px;">
CLIENT_ID: 'your-client-id.apps.googleusercontent.com',
API_KEY: 'your-api-key',</pre>
                        </li>
                    </ol>
                    <p><em>Note: You can use the same CLIENT_ID from Google Calendar if already set up.</em></p>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Sign out
    signOut() {
        this.isSignedIn = false;
        this.accessToken = null;
        this.showToast('Signed out from Google Photos');
    },

    // Load albums from Google Photos
    async loadAlbums() {
        if (!this.isSignedIn) {
            this.showToast('Please sign in first', 'error');
            return;
        }

        const albumsList = document.getElementById('albums-list');
        if (!albumsList) return;

        albumsList.innerHTML = '<p style="color: #666;">Loading albums...</p>';

        try {
            // Fetch albums using Google Photos Library API
            const response = await fetch('https://photoslibrary.googleapis.com/v1/albums', {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch albums');
            }

            const data = await response.json();
            const albums = data.albums || [];

            if (albums.length === 0) {
                albumsList.innerHTML = '<p style="color: #666;">No albums found</p>';
                return;
            }

            // Display albums
            albumsList.innerHTML = '';
            albums.forEach(album => {
                const albumEl = document.createElement('div');
                albumEl.className = 'album-item';
                albumEl.style.cssText = `
                    padding: 15px;
                    margin-bottom: 10px;
                    background: #f5f5f5;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: background 0.2s;
                    display: flex;
                    align-items: center;
                    gap: 15px;
                `;

                albumEl.innerHTML = `
                    <img src="${album.coverPhotoBaseUrl}=w100-h100-c"
                         style="width: 60px; height: 60px; border-radius: 4px; object-fit: cover;"
                         alt="${album.title}">
                    <div style="flex: 1;">
                        <div style="font-weight: bold; color: #1C1D1E;">${album.title}</div>
                        <div style="font-size: 12px; color: #666;">${album.mediaItemsCount || 0} photos</div>
                    </div>
                    <div style="color: var(--accent-color);">→</div>
                `;

                albumEl.addEventListener('mouseenter', () => {
                    albumEl.style.background = '#e7e1d3';
                });

                albumEl.addEventListener('mouseleave', () => {
                    albumEl.style.background = '#f5f5f5';
                });

                albumEl.addEventListener('click', () => {
                    this.loadPhotosFromAlbum(album);
                });

                albumsList.appendChild(albumEl);
            });

        } catch (error) {
            console.error('Load albums error:', error);
            albumsList.innerHTML = '<p style="color: #d32f2f;">Failed to load albums</p>';
            this.showToast('Failed to load albums', 'error');
        }
    },

    // Load photos from a specific album
    async loadPhotosFromAlbum(album) {
        const albumsList = document.getElementById('albums-list');
        const photosGrid = document.getElementById('photos-grid');

        if (!albumsList || !photosGrid) return;

        // Hide albums, show photos grid
        albumsList.style.display = 'none';
        photosGrid.style.display = 'block';

        // Add back button
        photosGrid.innerHTML = `
            <button class="btn-secondary" onclick="GooglePhotos.backToAlbums()" style="margin-bottom: 15px;">
                ← Back to Albums
            </button>
            <h3 style="margin-bottom: 15px;">${album.title}</h3>
            <div id="photos-container" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 10px; max-height: 400px; overflow-y: auto;">
                <p style="color: #666;">Loading photos...</p>
            </div>
        `;

        try {
            // Fetch photos from album using search
            const response = await fetch('https://photoslibrary.googleapis.com/v1/mediaItems:search', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    albumId: album.id,
                    pageSize: 100 // Max allowed
                })
            });

            if (!response.ok) {
                throw new Error('Failed to fetch photos');
            }

            const data = await response.json();
            const mediaItems = data.mediaItems || [];

            const photosContainer = document.getElementById('photos-container');
            if (!photosContainer) return;

            if (mediaItems.length === 0) {
                photosContainer.innerHTML = '<p style="color: #666;">No photos in this album</p>';
                return;
            }

            // Display photos
            photosContainer.innerHTML = '';
            mediaItems.forEach(item => {
                // Only show images (not videos)
                if (!item.mimeType.startsWith('image/')) return;

                const photoEl = document.createElement('div');
                photoEl.style.cssText = `
                    position: relative;
                    cursor: pointer;
                    border-radius: 8px;
                    overflow: hidden;
                    aspect-ratio: 1;
                    background: #f5f5f5;
                `;

                photoEl.innerHTML = `
                    <img src="${item.baseUrl}=w200-h200-c"
                         style="width: 100%; height: 100%; object-fit: cover;"
                         alt="${item.filename}">
                    <div class="photo-overlay" style="
                        position: absolute;
                        top: 0; left: 0; right: 0; bottom: 0;
                        background: rgba(0,0,0,0.5);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        opacity: 0;
                        transition: opacity 0.2s;
                    ">
                        <span style="color: white; font-weight: bold;">Import</span>
                    </div>
                `;

                photoEl.addEventListener('mouseenter', () => {
                    photoEl.querySelector('.photo-overlay').style.opacity = '1';
                });

                photoEl.addEventListener('mouseleave', () => {
                    photoEl.querySelector('.photo-overlay').style.opacity = '0';
                });

                photoEl.addEventListener('click', async () => {
                    await this.importPhoto(item);
                });

                photosContainer.appendChild(photoEl);
            });

        } catch (error) {
            console.error('Load photos error:', error);
            const photosContainer = document.getElementById('photos-container');
            if (photosContainer) {
                photosContainer.innerHTML = '<p style="color: #d32f2f;">Failed to load photos</p>';
            }
            this.showToast('Failed to load photos', 'error');
        }
    },

    // Back to albums list
    backToAlbums() {
        const albumsList = document.getElementById('albums-list');
        const photosGrid = document.getElementById('photos-grid');

        if (albumsList && photosGrid) {
            albumsList.style.display = 'block';
            photosGrid.style.display = 'none';
        }
    },

    // Import photo to current page
    async importPhoto(mediaItem) {
        if (!window.PDFViewer) {
            this.showToast('PDF viewer not ready', 'error');
            return;
        }

        this.showToast('Importing photo...', 'info');

        try {
            // Get high-resolution photo URL (max dimension 4000px)
            const photoUrl = `${mediaItem.baseUrl}=w4000-h4000`;

            // Download photo as blob
            const response = await fetch(photoUrl);
            if (!response.ok) {
                throw new Error('Failed to download photo');
            }

            const blob = await response.blob();

            // Convert to base64
            const reader = new FileReader();
            reader.onloadend = async () => {
                const base64 = reader.result;

                // Use PhotoManager to add photo to current page
                if (window.PhotoManager) {
                    await PhotoManager.addPhotoFromData(base64, {
                        caption: mediaItem.description || '',
                        filename: mediaItem.filename
                    });

                    this.showToast('Photo imported successfully!', 'success');

                    // Close modal
                    document.querySelector('#google-photos-modal')?.remove();
                } else {
                    this.showToast('Photo manager not available', 'error');
                }
            };

            reader.onerror = () => {
                this.showToast('Failed to read photo data', 'error');
            };

            reader.readAsDataURL(blob);

        } catch (error) {
            console.error('Import photo error:', error);
            this.showToast('Failed to import photo', 'error');
        }
    },

    // Show toast
    showToast(message, type = 'info') {
        if (window.PDFViewer) {
            PDFViewer.showToast(message, type);
        }
    }
};

// Make globally available
window.GooglePhotos = GooglePhotos;
