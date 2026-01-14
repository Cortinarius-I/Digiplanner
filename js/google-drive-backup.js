// Google Drive Auto-Backup - Automatic PDF and data backup to Google Drive

const GoogleDriveBackup = {
    isSignedIn: false,
    accessToken: null,
    tokenClient: null,
    gapiInited: false,
    gisInited: false,

    // Google API credentials (reuse same CLIENT_ID as calendar)
    CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    API_KEY: 'YOUR_API_KEY',
    DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest',
    SCOPES: 'https://www.googleapis.com/auth/drive.file',

    // Backup settings
    BACKUP_FOLDER_NAME: 'NoteNote Planner Backups',
    AUTO_BACKUP_INTERVAL_DAYS: 7, // Auto-backup every 7 days

    // Initialize Google Drive backup
    init() {
        this.setupEventListeners();
        this.loadGoogleAPIs();
        this.checkAutoBackup();
        console.log('Google Drive Backup initialized');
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
                discoveryDocs: [this.DISCOVERY_DOC],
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
            console.log('Google Drive APIs ready');
        }
    },

    setupEventListeners() {
        // Backup button
        const backupBtn = document.getElementById('backup-btn');
        if (backupBtn) {
            backupBtn.addEventListener('click', () => {
                this.showBackupDialog();
            });
        }
    },

    // Check if auto-backup is needed
    async checkAutoBackup() {
        const lastBackup = await StorageManager.getSetting('lastBackupDate');

        if (!lastBackup) {
            console.log('No previous backup found');
            return;
        }

        const daysSinceBackup = Math.floor((Date.now() - new Date(lastBackup)) / (1000 * 60 * 60 * 24));

        if (daysSinceBackup >= this.AUTO_BACKUP_INTERVAL_DAYS) {
            console.log(`Auto-backup needed (${daysSinceBackup} days since last backup)`);
            // Show notification
            if (window.UIManager) {
                this.showToast(`Auto-backup recommended (last backup: ${daysSinceBackup} days ago)`, 'info');
            }
        }
    },

    // Show backup dialog
    showBackupDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.id = 'backup-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px;">
                <div class="modal-header">
                    <h2>☁️ Google Drive Backup</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    ${this.isSignedIn ?
                        `<div id="backup-content">
                            <p>Back up your planner to Google Drive:</p>

                            <div style="margin: 20px 0;">
                                <h3>Backup Options</h3>
                                <label style="display: block; margin: 10px 0;">
                                    <input type="checkbox" id="backup-pdf" checked>
                                    Annotated PDF (includes all drawings and annotations)
                                </label>
                                <label style="display: block; margin: 10px 0;">
                                    <input type="checkbox" id="backup-data" checked>
                                    Data backup (JSON with all annotations, photos, settings)
                                </label>
                            </div>

                            <div id="last-backup-info" style="margin: 20px 0; padding: 15px; background: var(--accent-light); border-radius: 8px; font-size: 14px;">
                                <strong>Last backup:</strong> <span id="last-backup-date">Loading...</span>
                            </div>

                            <div class="modal-buttons" style="margin-top: 20px;">
                                <button class="btn-primary" onclick="GoogleDriveBackup.performBackup()">Backup Now</button>
                                <button class="btn-secondary" onclick="GoogleDriveBackup.restoreFromBackup()">Restore from Backup</button>
                                <button class="btn-secondary" onclick="GoogleDriveBackup.signOut(); this.closest('.modal').remove();">Sign Out</button>
                            </div>
                        </div>` :
                        `<p>Sign in to Google Drive to automatically backup your planner</p>
                        <div class="modal-buttons" style="margin-top: 20px;">
                            <button class="btn-primary" onclick="GoogleDriveBackup.signIn()">Sign In with Google</button>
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

        // Load last backup date if signed in
        if (this.isSignedIn) {
            this.displayLastBackupDate();
        }
    },

    // Display last backup date
    async displayLastBackupDate() {
        const lastBackupDate = await StorageManager.getSetting('lastBackupDate');
        const dateEl = document.getElementById('last-backup-date');

        if (dateEl) {
            if (lastBackupDate) {
                const date = new Date(lastBackupDate);
                dateEl.textContent = date.toLocaleString();
            } else {
                dateEl.textContent = 'Never';
            }
        }
    },

    // Sign in to Google Drive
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
            this.showToast('Signed in to Google Drive!', 'success');

            // Close and reopen dialog to show signed-in state
            document.querySelector('#backup-modal')?.remove();
            this.showBackupDialog();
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
                    <h2>Google Drive Setup Required</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>To use Google Drive backup, you need to set up Google API credentials:</p>
                    <ol style="text-align: left; margin: 20px;">
                        <li>Go to <a href="https://console.cloud.google.com/" target="_blank">Google Cloud Console</a></li>
                        <li>Use the same project from Google Calendar setup (or create new)</li>
                        <li>Enable "Google Drive API"</li>
                        <li>Use the same OAuth 2.0 Client ID from Calendar</li>
                        <li>Update credentials in <code>js/google-drive-backup.js</code> if different:
                            <pre style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 10px;">
CLIENT_ID: 'your-client-id.apps.googleusercontent.com',
API_KEY: 'your-api-key',</pre>
                        </li>
                    </ol>
                    <p><em>Note: You can use the same CLIENT_ID from Google Calendar.</em></p>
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
        this.showToast('Signed out from Google Drive');
    },

    // Perform backup
    async performBackup() {
        if (!this.isSignedIn) {
            this.showToast('Please sign in first', 'error');
            return;
        }

        const backupPDF = document.getElementById('backup-pdf')?.checked;
        const backupData = document.getElementById('backup-data')?.checked;

        if (!backupPDF && !backupData) {
            this.showToast('Please select at least one backup option', 'error');
            return;
        }

        this.showToast('Starting backup...', 'info');

        try {
            // Get or create backup folder
            const folderId = await this.getOrCreateBackupFolder();

            // Backup PDF if selected
            if (backupPDF) {
                await this.backupPDF(folderId);
            }

            // Backup data if selected
            if (backupData) {
                await this.backupData(folderId);
            }

            // Update last backup date
            await StorageManager.saveSetting('lastBackupDate', new Date().toISOString());

            this.showToast('Backup completed successfully!', 'success');
            this.displayLastBackupDate();

        } catch (error) {
            console.error('Backup error:', error);
            this.showToast('Backup failed: ' + error.message, 'error');
        }
    },

    // Get or create backup folder in Google Drive
    async getOrCreateBackupFolder() {
        try {
            // Search for existing folder
            const response = await gapi.client.drive.files.list({
                q: `name='${this.BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
                spaces: 'drive',
                fields: 'files(id, name)'
            });

            if (response.result.files && response.result.files.length > 0) {
                // Folder exists
                return response.result.files[0].id;
            }

            // Create new folder
            const folderMetadata = {
                name: this.BACKUP_FOLDER_NAME,
                mimeType: 'application/vnd.google-apps.folder'
            };

            const folder = await gapi.client.drive.files.create({
                resource: folderMetadata,
                fields: 'id'
            });

            return folder.result.id;

        } catch (error) {
            console.error('Error creating backup folder:', error);
            throw error;
        }
    },

    // Backup annotated PDF to Google Drive
    async backupPDF(folderId) {
        this.showToast('Generating annotated PDF...', 'info');

        try {
            // Generate annotated PDF using ExportManager
            if (!window.PDFViewer || !PDFViewer.pdfDoc) {
                throw new Error('No PDF loaded');
            }

            // Get original PDF as array buffer
            const pdfBytes = await PDFViewer.pdfDoc.getData();

            // Load with pdf-lib
            const pdfDoc = await PDFLib.PDFDocument.load(pdfBytes);

            // Process all pages with annotations
            const totalPages = PDFViewer.totalPages;
            for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
                // Only process pages with annotations
                const hasAnnotations = await this.pageHasAnnotations(pageNum);
                if (hasAnnotations) {
                    await ExportManager.mergePage(pdfDoc, pageNum);
                }
            }

            // Save modified PDF
            const modifiedPdfBytes = await pdfDoc.save();

            // Upload to Google Drive
            const blob = new Blob([modifiedPdfBytes], { type: 'application/pdf' });
            const filename = `notenote-backup-${new Date().toISOString().split('T')[0]}.pdf`;

            await this.uploadFile(blob, filename, 'application/pdf', folderId);

            this.showToast('PDF backup completed', 'success');

        } catch (error) {
            console.error('PDF backup error:', error);
            throw new Error('PDF backup failed: ' + error.message);
        }
    },

    // Check if page has any annotations
    async pageHasAnnotations(pageNum) {
        const annotations = await StorageManager.getAnnotationsForPage(pageNum);
        const photos = await StorageManager.getPhotosForPage(pageNum);
        return (annotations && annotations.length > 0) || (photos && photos.length > 0);
    },

    // Backup data (JSON) to Google Drive
    async backupData(folderId) {
        this.showToast('Backing up data...', 'info');

        try {
            // Export all data
            const data = await StorageManager.exportData();

            // Create JSON blob
            const jsonString = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonString], { type: 'application/json' });
            const filename = `notenote-data-${new Date().toISOString().split('T')[0]}.json`;

            await this.uploadFile(blob, filename, 'application/json', folderId);

            this.showToast('Data backup completed', 'success');

        } catch (error) {
            console.error('Data backup error:', error);
            throw new Error('Data backup failed: ' + error.message);
        }
    },

    // Upload file to Google Drive
    async uploadFile(blob, filename, mimeType, folderId) {
        const metadata = {
            name: filename,
            mimeType: mimeType,
            parents: [folderId]
        };

        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', blob);

        const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${this.accessToken}`
            },
            body: form
        });

        if (!response.ok) {
            throw new Error('Upload failed: ' + response.statusText);
        }

        return await response.json();
    },

    // Restore from backup
    async restoreFromBackup() {
        if (!this.isSignedIn) {
            this.showToast('Please sign in first', 'error');
            return;
        }

        this.showToast('Loading backups...', 'info');

        try {
            // Get backup folder
            const folderId = await this.getOrCreateBackupFolder();

            // List backup files
            const response = await gapi.client.drive.files.list({
                q: `'${folderId}' in parents and trashed=false`,
                spaces: 'drive',
                fields: 'files(id, name, modifiedTime, mimeType)',
                orderBy: 'modifiedTime desc'
            });

            const files = response.result.files || [];

            if (files.length === 0) {
                this.showToast('No backups found', 'info');
                return;
            }

            // Show file selection dialog
            this.showRestoreDialog(files);

        } catch (error) {
            console.error('Restore error:', error);
            this.showToast('Failed to load backups', 'error');
        }
    },

    // Show restore dialog with file list
    showRestoreDialog(files) {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 600px; max-height: 80vh;">
                <div class="modal-header">
                    <h2>Restore from Backup</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>Select a backup to restore:</p>
                    <div id="backup-files-list" style="margin-top: 15px; max-height: 400px; overflow-y: auto;">
                        ${files.map(file => {
                            const date = new Date(file.modifiedTime);
                            const icon = file.mimeType === 'application/pdf' ? '📄' : '📊';
                            return `
                                <div class="backup-file-item" style="
                                    padding: 15px;
                                    margin-bottom: 10px;
                                    background: #f5f5f5;
                                    border-radius: 8px;
                                    cursor: pointer;
                                    transition: background 0.2s;
                                " data-file-id="${file.id}" data-file-type="${file.mimeType}">
                                    <div style="display: flex; align-items: center; gap: 15px;">
                                        <div style="font-size: 24px;">${icon}</div>
                                        <div style="flex: 1;">
                                            <div style="font-weight: bold; color: #1C1D1E;">${file.name}</div>
                                            <div style="font-size: 12px; color: #666;">${date.toLocaleString()}</div>
                                        </div>
                                        <div style="color: var(--accent-color);">→</div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Add click handlers
        modal.querySelectorAll('.backup-file-item').forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.style.background = '#e7e1d3';
            });
            item.addEventListener('mouseleave', () => {
                item.style.background = '#f5f5f5';
            });
            item.addEventListener('click', () => {
                const fileId = item.dataset.fileId;
                const fileType = item.dataset.fileType;
                this.performRestore(fileId, fileType);
                modal.remove();
            });
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Perform restore from selected backup
    async performRestore(fileId, fileType) {
        this.showToast('Restoring backup...', 'info');

        try {
            // Download file
            const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`
                }
            });

            if (!response.ok) {
                throw new Error('Download failed');
            }

            if (fileType === 'application/json') {
                // Restore data
                const text = await response.text();
                const data = JSON.parse(text);

                if (confirm('Restore data? This will merge with existing data.')) {
                    await StorageManager.importData(data);
                    this.showToast('Data restored successfully!', 'success');

                    // Reload current page
                    if (window.PDFViewer && PDFViewer.pdfDoc) {
                        await PDFViewer.renderPage(PDFViewer.currentPage);
                    }
                }
            } else if (fileType === 'application/pdf') {
                // Download PDF
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `notenote-restored-${new Date().toISOString().split('T')[0]}.pdf`;
                a.click();
                URL.revokeObjectURL(url);

                this.showToast('PDF downloaded successfully!', 'success');
            }

        } catch (error) {
            console.error('Restore error:', error);
            this.showToast('Restore failed: ' + error.message, 'error');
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
window.GoogleDriveBackup = GoogleDriveBackup;
