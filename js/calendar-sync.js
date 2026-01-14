// Calendar Sync - Google Calendar integration

const CalendarSync = {
    isSignedIn: false,
    accessToken: null,
    tokenClient: null,
    gapiInited: false,
    gisInited: false,

    // Google API credentials (will need to be replaced with real credentials)
    CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
    API_KEY: 'YOUR_API_KEY',
    DISCOVERY_DOC: 'https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest',
    SCOPES: 'https://www.googleapis.com/auth/calendar',

    // Initialize calendar sync
    init() {
        this.setupEventListeners();
        this.loadGoogleAPIs();
        console.log('Calendar Sync initialized');
    },

    // Load Google API scripts
    loadGoogleAPIs() {
        // Check if scripts already loaded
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
            console.log('Google APIs ready');
        }
    },

    setupEventListeners() {
        // Calendar button (may not exist in new UI)
        const calendarBtn = document.getElementById('calendar-btn');
        if (calendarBtn) {
            calendarBtn.addEventListener('click', () => {
                this.showCalendarDialog();
            });
        }

        // Calendar menu (from old UI - may not exist)
        const calendarMenu = document.getElementById('calendar-menu');
        if (calendarMenu) {
            calendarMenu.addEventListener('click', () => {
                this.showCalendarDialog();
                if (this.closeSidebar) this.closeSidebar();
            });
        }
    },

    // Show calendar dialog
    showCalendarDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>Google Calendar Sync</h2>
                ${this.isSignedIn ?
                    `<p>Connected to Google Calendar</p>
                    <button class="btn-primary" onclick="CalendarSync.syncNow()">Sync Now</button>
                    <button class="btn-secondary" onclick="CalendarSync.signOut()">Sign Out</button>` :
                    `<p>Connect your Google Calendar to sync events with your planner</p>
                    <button class="btn-primary" onclick="CalendarSync.signIn()">Sign In with Google</button>`
                }
                <div class="modal-buttons" style="margin-top: 20px;">
                    <button class="btn-secondary" onclick="this.closest('.modal').remove()">Close</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Sign in to Google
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
            this.showToast('Signed in successfully!', 'success');

            // Auto-sync after sign-in
            await this.syncNow();

            // Close and reopen dialog to show signed-in state
            document.querySelector('.modal')?.remove();
            this.showCalendarDialog();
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
                    <h2>Google Calendar Setup Required</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body">
                    <p>To use Google Calendar integration, you need to set up Google API credentials:</p>
                    <ol style="text-align: left; margin: 20px;">
                        <li>Go to <a href="https://console.cloud.google.com/" target="_blank">Google Cloud Console</a></li>
                        <li>Create a new project or select existing one</li>
                        <li>Enable "Google Calendar API"</li>
                        <li>Go to "Credentials" and create:
                            <ul>
                                <li><strong>API Key</strong> (restrict to Calendar API)</li>
                                <li><strong>OAuth 2.0 Client ID</strong> (Web application)</li>
                                <li>Add <code>${window.location.origin}</code> to Authorized JavaScript origins</li>
                            </ul>
                        </li>
                        <li>Copy your credentials and update them in <code>js/calendar-sync.js</code>:
                            <pre style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 10px;">
CLIENT_ID: 'your-client-id.apps.googleusercontent.com',
API_KEY: 'your-api-key',</pre>
                        </li>
                    </ol>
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
        this.showToast('Signed out from Google Calendar');
    },

    // Sync calendar events
    async syncNow() {
        if (!this.isSignedIn) {
            this.showToast('Please sign in first', 'error');
            return;
        }

        this.showToast('Syncing calendar...', 'info');

        try {
            // Get date range for 2026 planner
            const timeMin = new Date('2026-01-01T00:00:00Z').toISOString();
            const timeMax = new Date('2026-12-31T23:59:59Z').toISOString();

            // Get events from Google Calendar
            const response = await gapi.client.calendar.events.list({
                'calendarId': 'primary',
                'timeMin': timeMin,
                'timeMax': timeMax,
                'showDeleted': false,
                'singleEvents': true,
                'maxResults': 2500,
                'orderBy': 'startTime'
            });

            const events = response.result.items;

            if (!events || events.length === 0) {
                this.showToast('No events found in 2026', 'info');
                return;
            }

            // Save events to IndexedDB
            for (const event of events) {
                const startDate = new Date(event.start.dateTime || event.start.date);

                await StorageManager.saveCalendarEvent({
                    googleId: event.id,
                    date: startDate.toISOString().split('T')[0],
                    title: event.summary || 'Untitled Event',
                    description: event.description || '',
                    startTime: event.start.dateTime || event.start.date,
                    endTime: event.end.dateTime || event.end.date,
                    location: event.location || '',
                    calendarId: event.organizer?.email || 'primary',
                    isAllDay: !event.start.dateTime
                });
            }

            this.showToast(`Synced ${events.length} events from Google Calendar`, 'success');

            // Refresh current page if viewing a date
            if (window.PDFViewer) {
                const currentPage = PDFViewer.currentPage;
                // Reload events for current page
                await this.displayEventsOnPage(currentPage);
            }

        } catch (error) {
            console.error('Sync error:', error);
            this.showToast('Sync failed: ' + (error.message || 'Unknown error'), 'error');
        }
    },

    // Display events on a specific page
    async displayEventsOnPage(pageNumber) {
        // Calculate date from page number
        const date = this.getDateFromPage(pageNumber);
        if (!date) return;

        // Get events for this date
        const events = await StorageManager.getEventsForDate(date);

        if (!events || events.length === 0) return;

        // Get or create event layer
        let eventLayer = document.getElementById('event-layer');
        if (!eventLayer) {
            eventLayer = document.createElement('div');
            eventLayer.id = 'event-layer';
            eventLayer.className = 'event-layer';
            document.getElementById('pdf-container').appendChild(eventLayer);
        }

        // Clear existing events
        eventLayer.innerHTML = '';

        // Display each event
        events.forEach((event, index) => {
            const eventEl = this.createEventElement(event, index);
            eventLayer.appendChild(eventEl);
        });
    },

    // Create event display element
    createEventElement(event, index) {
        const eventEl = document.createElement('div');
        eventEl.className = 'calendar-event';
        eventEl.style.cssText = `
            position: absolute;
            top: ${100 + (index * 60)}px;
            left: 50px;
            right: 50px;
            padding: 10px;
            background: rgba(66, 133, 244, 0.1);
            border-left: 4px solid #4285f4;
            border-radius: 4px;
            font-size: 12px;
            cursor: pointer;
        `;

        const time = event.isAllDay ? 'All Day' : new Date(event.startTime).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

        eventEl.innerHTML = `
            <div style="font-weight: bold; color: #1C1D1E;">${event.title}</div>
            <div style="color: #666; font-size: 11px; margin-top: 2px;">${time}</div>
            ${event.location ? `<div style="color: #666; font-size: 11px;">📍 ${event.location}</div>` : ''}
        `;

        // Click to view details
        eventEl.addEventListener('click', () => {
            this.showEventDetails(event);
        });

        return eventEl;
    },

    // Show event details modal
    showEventDetails(event) {
        const startDate = new Date(event.startTime);
        const endDate = new Date(event.endTime);

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h2>${event.title}</h2>
                    <button class="close-modal" onclick="this.closest('.modal').remove()">×</button>
                </div>
                <div class="modal-body" style="text-align: left;">
                    <p><strong>Date:</strong> ${startDate.toLocaleDateString()}</p>
                    ${!event.isAllDay ? `<p><strong>Time:</strong> ${startDate.toLocaleTimeString()} - ${endDate.toLocaleTimeString()}</p>` : '<p><strong>All Day Event</strong></p>'}
                    ${event.location ? `<p><strong>Location:</strong> ${event.location}</p>` : ''}
                    ${event.description ? `<p><strong>Description:</strong><br>${event.description}</p>` : ''}
                    <p style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #eee; font-size: 12px; color: #666;">
                        Synced from Google Calendar
                    </p>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Calculate date from page number (based on planner structure)
    getDateFromPage(pageNumber) {
        // According to roadmap: Page 18 (estimated) = Jan 1, 2026
        const DAILY_PAGE_START = 18;

        if (pageNumber < DAILY_PAGE_START) return null;

        const dayOffset = pageNumber - DAILY_PAGE_START;
        const jan1_2026 = new Date('2026-01-01');
        const targetDate = new Date(jan1_2026);
        targetDate.setDate(targetDate.getDate() + dayOffset);

        return targetDate.toISOString().split('T')[0];
    },

    // Create event in Google Calendar
    async createEvent(eventData) {
        if (!this.isSignedIn) {
            this.showToast('Please sign in to Google Calendar first', 'error');
            return;
        }

        try {
            const event = {
                summary: eventData.title,
                description: eventData.description || '',
                location: eventData.location || '',
                start: {
                    dateTime: eventData.startTime,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                },
                end: {
                    dateTime: eventData.endTime,
                    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
                }
            };

            const response = await gapi.client.calendar.events.insert({
                calendarId: 'primary',
                resource: event
            });

            this.showToast('Event created in Google Calendar', 'success');

            // Save to local storage
            await StorageManager.saveCalendarEvent({
                googleId: response.result.id,
                date: eventData.date,
                title: eventData.title,
                description: eventData.description || '',
                startTime: eventData.startTime,
                endTime: eventData.endTime,
                location: eventData.location || '',
                calendarId: 'primary',
                isAllDay: false
            });

            return response.result;

        } catch (error) {
            console.error('Create event error:', error);
            this.showToast('Failed to create event', 'error');
        }
    },

    // Get events for a specific date
    async getEventsForDate(date) {
        return await StorageManager.getEventsForDate(date);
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
window.CalendarSync = CalendarSync;
