// Storage Manager - IndexedDB wrapper for offline-first storage
// Uses Dexie.js for easier IndexedDB management

const db = new Dexie('NoteNotePlanner');

// Define database schema - Version 2 adds fileData and lastPage support
db.version(2).stores({
    // Annotations: drawings, text, shapes per page
    annotations: '++id, pageNumber, type, timestamp',

    // Photos with metadata
    photos: '++id, pageNumber, date, timestamp',

    // Calendar events (synced from Google Calendar)
    calendar_events: '++id, date, calendarId, timestamp',

    // Tracker data (mood, water, sleep, etc.)
    trackers: 'date, type, value, timestamp',

    // App settings and preferences
    settings: 'key, value',

    // PDF metadata (stores filename, fileData blob, lastPage, etc.)
    // Note: fileData is stored but not indexed for performance
    pdf_metadata: 'id, filename, totalPages, lastPage, uploadDate'
}).upgrade(() => {
    // Migration for existing data - no changes needed, just version bump
    console.log('Upgrading database to version 2 (PDF auto-load support)');
});

const StorageManager = {
    db: db,

    // Initialize storage
    async init() {
        try {
            await db.open();
            console.log('IndexedDB initialized successfully');
            return true;
        } catch (error) {
            console.error('Failed to initialize storage:', error);
            return false;
        }
    },

    // ===== ANNOTATIONS =====

    // Save annotation (drawing, text, etc.)
    async saveAnnotation(annotation) {
        try {
            const id = await db.annotations.add({
                pageNumber: annotation.pageNumber,
                type: annotation.type, // 'drawing', 'text', 'shape'
                data: annotation.data,
                timestamp: new Date().toISOString()
            });
            console.log('Annotation saved:', id);
            return id;
        } catch (error) {
            console.error('Failed to save annotation:', error);
            throw error;
        }
    },

    // Get all annotations for a specific page
    async getAnnotationsForPage(pageNumber) {
        try {
            const annotations = await db.annotations
                .where('pageNumber')
                .equals(pageNumber)
                .toArray();
            return annotations;
        } catch (error) {
            console.error('Failed to load annotations:', error);
            return [];
        }
    },

    // Update annotation
    async updateAnnotation(id, data) {
        try {
            await db.annotations.update(id, {
                data: data,
                timestamp: new Date().toISOString()
            });
            return true;
        } catch (error) {
            console.error('Failed to update annotation:', error);
            return false;
        }
    },

    // Delete annotation
    async deleteAnnotation(id) {
        try {
            await db.annotations.delete(id);
            return true;
        } catch (error) {
            console.error('Failed to delete annotation:', error);
            return false;
        }
    },

    // Delete all annotations for a page
    async clearPageAnnotations(pageNumber) {
        try {
            await db.annotations
                .where('pageNumber')
                .equals(pageNumber)
                .delete();
            return true;
        } catch (error) {
            console.error('Failed to clear page annotations:', error);
            return false;
        }
    },

    // ===== PHOTOS =====

    // Save photo with metadata
    async savePhoto(photo) {
        try {
            const id = await db.photos.add({
                pageNumber: photo.pageNumber,
                imageData: photo.imageData, // base64 or blob
                position: photo.position, // {x, y, width, height}
                caption: photo.caption || '',
                date: photo.date || new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString()
            });
            console.log('Photo saved:', id);
            return id;
        } catch (error) {
            console.error('Failed to save photo:', error);
            throw error;
        }
    },

    // Get all photos for a specific page
    async getPhotosForPage(pageNumber) {
        try {
            const photos = await db.photos
                .where('pageNumber')
                .equals(pageNumber)
                .toArray();
            return photos;
        } catch (error) {
            console.error('Failed to load photos:', error);
            return [];
        }
    },

    // Get all photos (for gallery view)
    async getAllPhotos() {
        try {
            const photos = await db.photos.toArray();
            return photos.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        } catch (error) {
            console.error('Failed to load all photos:', error);
            return [];
        }
    },

    // Get photos by date
    async getPhotosByDate(date) {
        try {
            const photos = await db.photos
                .where('date')
                .equals(date)
                .toArray();
            return photos;
        } catch (error) {
            console.error('Failed to load photos by date:', error);
            return [];
        }
    },

    // Update photo
    async updatePhoto(id, updates) {
        try {
            await db.photos.update(id, {
                ...updates,
                timestamp: new Date().toISOString()
            });
            return true;
        } catch (error) {
            console.error('Failed to update photo:', error);
            return false;
        }
    },

    // Delete photo
    async deletePhoto(id) {
        try {
            await db.photos.delete(id);
            return true;
        } catch (error) {
            console.error('Failed to delete photo:', error);
            return false;
        }
    },

    // ===== CALENDAR EVENTS =====

    // Save calendar event
    async saveCalendarEvent(event) {
        try {
            const id = await db.calendar_events.add({
                date: event.date,
                title: event.title,
                description: event.description || '',
                calendarId: event.calendarId || 'primary',
                startTime: event.startTime,
                endTime: event.endTime,
                timestamp: new Date().toISOString()
            });
            return id;
        } catch (error) {
            console.error('Failed to save calendar event:', error);
            throw error;
        }
    },

    // Get events for a specific date
    async getEventsForDate(date) {
        try {
            const events = await db.calendar_events
                .where('date')
                .equals(date)
                .toArray();
            return events;
        } catch (error) {
            console.error('Failed to load events:', error);
            return [];
        }
    },

    // Delete calendar event
    async deleteCalendarEvent(id) {
        try {
            await db.calendar_events.delete(id);
            return true;
        } catch (error) {
            console.error('Failed to delete event:', error);
            return false;
        }
    },

    // Clear all calendar events (for re-sync)
    async clearAllCalendarEvents() {
        try {
            await db.calendar_events.clear();
            return true;
        } catch (error) {
            console.error('Failed to clear calendar events:', error);
            return false;
        }
    },

    // ===== TRACKERS =====

    // Save tracker data (mood, water, sleep, etc.)
    async saveTracker(tracker) {
        try {
            await db.trackers.put({
                date: tracker.date,
                type: tracker.type, // 'mood', 'water', 'sleep'
                value: tracker.value,
                timestamp: new Date().toISOString()
            });
            return true;
        } catch (error) {
            console.error('Failed to save tracker:', error);
            throw error;
        }
    },

    // Get tracker data for a specific date
    async getTrackersForDate(date) {
        try {
            const trackers = await db.trackers
                .where('date')
                .equals(date)
                .toArray();
            return trackers;
        } catch (error) {
            console.error('Failed to load trackers:', error);
            return [];
        }
    },

    // Get all tracker data for analytics
    async getAllTrackers() {
        try {
            const trackers = await db.trackers.toArray();
            return trackers;
        } catch (error) {
            console.error('Failed to load all trackers:', error);
            return [];
        }
    },

    // ===== SETTINGS =====

    // Save setting
    async saveSetting(key, value) {
        try {
            await db.settings.put({key, value});
            return true;
        } catch (error) {
            console.error('Failed to save setting:', error);
            return false;
        }
    },

    // Get setting
    async getSetting(key, defaultValue = null) {
        try {
            const setting = await db.settings.get(key);
            return setting ? setting.value : defaultValue;
        } catch (error) {
            console.error('Failed to load setting:', error);
            return defaultValue;
        }
    },

    // ===== PDF METADATA =====

    // Save PDF metadata
    async savePDFMetadata(metadata) {
        try {
            const dataToSave = {
                id: 1, // Only one PDF loaded at a time
                filename: metadata.filename,
                filePath: metadata.filePath || null,
                fileData: metadata.fileData || null, // Store file as blob for auto-load
                totalPages: metadata.totalPages,
                lastPage: metadata.lastPage || 1,
                uploadDate: new Date().toISOString()
            };

            console.log('💾 Saving PDF metadata:', {
                filename: dataToSave.filename,
                totalPages: dataToSave.totalPages,
                lastPage: dataToSave.lastPage,
                hasFileData: !!dataToSave.fileData,
                fileDataSize: dataToSave.fileData ? dataToSave.fileData.byteLength : 0
            });

            await db.pdf_metadata.put(dataToSave);
            console.log('✅ PDF metadata saved successfully');
            return true;
        } catch (error) {
            console.error('❌ Failed to save PDF metadata:', error);
            return false;
        }
    },

    // Get PDF metadata
    async getPDFMetadata() {
        try {
            const metadata = await db.pdf_metadata.get(1);
            return metadata || null;
        } catch (error) {
            console.error('Failed to load PDF metadata:', error);
            return null;
        }
    },

    // ===== UTILITY =====

    // Get storage usage stats
    async getStorageStats() {
        try {
            const stats = {
                annotations: await db.annotations.count(),
                photos: await db.photos.count(),
                calendar_events: await db.calendar_events.count(),
                trackers: await db.trackers.count()
            };
            return stats;
        } catch (error) {
            console.error('Failed to get storage stats:', error);
            return null;
        }
    },

    // Clear all data (for reset)
    async clearAllData() {
        try {
            await db.annotations.clear();
            await db.photos.clear();
            await db.calendar_events.clear();
            await db.trackers.clear();
            await db.settings.clear();
            await db.pdf_metadata.clear();
            console.log('All data cleared');
            return true;
        } catch (error) {
            console.error('Failed to clear data:', error);
            return false;
        }
    },

    // Export all data as JSON
    async exportData() {
        try {
            const data = {
                annotations: await db.annotations.toArray(),
                photos: await db.photos.toArray(),
                calendar_events: await db.calendar_events.toArray(),
                trackers: await db.trackers.toArray(),
                settings: await db.settings.toArray(),
                pdf_metadata: await db.pdf_metadata.toArray(),
                exportDate: new Date().toISOString()
            };
            return data;
        } catch (error) {
            console.error('Failed to export data:', error);
            throw error;
        }
    },

    // Import data from JSON
    async importData(data) {
        try {
            if (data.annotations) await db.annotations.bulkAdd(data.annotations);
            if (data.photos) await db.photos.bulkAdd(data.photos);
            if (data.calendar_events) await db.calendar_events.bulkAdd(data.calendar_events);
            if (data.trackers) await db.trackers.bulkAdd(data.trackers);
            if (data.settings) await db.settings.bulkAdd(data.settings);
            if (data.pdf_metadata) await db.pdf_metadata.bulkAdd(data.pdf_metadata);
            console.log('Data imported successfully');
            return true;
        } catch (error) {
            console.error('Failed to import data:', error);
            throw error;
        }
    }
};

// Initialize storage on load
StorageManager.init();

// Make globally available
window.StorageManager = StorageManager;
