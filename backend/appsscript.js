/**
 * Google Apps Script Backend for NoteNote Digital Planner
 *
 * Deploy this as a web app to enable backend functionality
 *
 * Instructions:
 * 1. Create a new Google Apps Script project
 * 2. Copy this code into Code.gs
 * 3. Deploy as Web App (Anyone can access)
 * 4. Copy the deployment URL to CONFIG.appsScript.baseUrl
 */

// Spreadsheet ID - Replace with your Google Sheets ID
const SPREADSHEET_ID = 'YOUR_SPREADSHEET_ID_HERE';

/**
 * Handle GET requests
 */
function doGet(e) {
    const action = e.parameter.action;

    try {
        switch(action) {
            case 'getWidgets':
                return getWidgets(e.parameter.date);
            case 'getPhotos':
                return getPhotos(e.parameter.date);
            case 'getQuote':
                return getRandomQuote();
            default:
                return ContentService.createTextOutput(
                    JSON.stringify({ error: 'Unknown action' })
                ).setMimeType(ContentService.MimeType.JSON);
        }
    } catch (error) {
        return ContentService.createTextOutput(
            JSON.stringify({ error: error.toString() })
        ).setMimeType(ContentService.MimeType.JSON);
    }
}

/**
 * Handle POST requests
 */
function doPost(e) {
    const action = e.parameter.action;
    const data = JSON.parse(e.postData.contents);

    try {
        switch(action) {
            case 'saveWidgets':
                return saveWidgets(data);
            case 'saveDrawing':
                return saveDrawing(data);
            case 'savePhoto':
                return savePhoto(data);
            case 'saveEvent':
                return saveEvent(data);
            default:
                return ContentService.createTextOutput(
                    JSON.stringify({ error: 'Unknown action' })
                ).setMimeType(ContentService.MimeType.JSON);
        }
    } catch (error) {
        return ContentService.createTextOutput(
            JSON.stringify({ error: error.toString() })
        ).setMimeType(ContentService.MimeType.JSON);
    }
}

/**
 * Get widgets for a specific date
 */
function getWidgets(date) {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Planner');

    if (!sheet) {
        throw new Error('Planner sheet not found');
    }

    const data = sheet.getDataRange().getValues();

    // Find row for this date
    for (let i = 1; i < data.length; i++) {
        if (data[i][0] === date) {
            return ContentService.createTextOutput(
                JSON.stringify({
                    success: true,
                    data: JSON.parse(data[i][1] || '[]')
                })
            ).setMimeType(ContentService.MimeType.JSON);
        }
    }

    return ContentService.createTextOutput(
        JSON.stringify({ success: true, data: [] })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Save widgets for a specific date
 */
function saveWidgets(data) {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Planner');

    if (!sheet) {
        throw new Error('Planner sheet not found');
    }

    const sheetData = sheet.getDataRange().getValues();
    let rowIndex = -1;

    // Find existing row
    for (let i = 1; i < sheetData.length; i++) {
        if (sheetData[i][0] === data.date) {
            rowIndex = i + 1;
            break;
        }
    }

    // Update or append
    if (rowIndex > 0) {
        sheet.getRange(rowIndex, 2).setValue(JSON.stringify(data.widgets));
    } else {
        sheet.appendRow([data.date, JSON.stringify(data.widgets)]);
    }

    return ContentService.createTextOutput(
        JSON.stringify({ success: true })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Save drawing to Google Drive
 */
function saveDrawing(data) {
    const folder = getDriveFolder('Drawings');

    // Decode base64 image
    const base64Data = data.imageData.split(',')[1];
    const blob = Utilities.newBlob(
        Utilities.base64Decode(base64Data),
        'image/png',
        data.filename
    );

    // Check if file exists
    const files = folder.getFilesByName(data.filename);

    if (files.hasNext()) {
        // Update existing file
        const file = files.next();
        file.setContent(blob);
    } else {
        // Create new file
        folder.createFile(blob);
    }

    return ContentService.createTextOutput(
        JSON.stringify({ success: true })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Save photo to Google Drive
 */
function savePhoto(data) {
    const folder = getDriveFolder('Photos');

    const base64Data = data.imageData.split(',')[1];
    const blob = Utilities.newBlob(
        Utilities.base64Decode(base64Data),
        data.mimeType,
        data.filename
    );

    const file = folder.createFile(blob);

    // Also save metadata to Sheets
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Photos');

    if (sheet) {
        sheet.appendRow([
            data.date,
            data.filename,
            file.getId(),
            file.getUrl(),
            new Date()
        ]);
    }

    return ContentService.createTextOutput(
        JSON.stringify({
            success: true,
            fileId: file.getId(),
            url: file.getUrl()
        })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Save calendar event
 */
function saveEvent(data) {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Events');

    if (!sheet) {
        throw new Error('Events sheet not found');
    }

    sheet.appendRow([
        data.date,
        data.title,
        data.description || '',
        data.startTime,
        data.endTime,
        new Date()
    ]);

    return ContentService.createTextOutput(
        JSON.stringify({ success: true })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Get random quote
 */
function getRandomQuote() {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName('Quotes');

    if (!sheet) {
        return ContentService.createTextOutput(
            JSON.stringify({
                success: true,
                quote: 'The secret of getting ahead is getting started.',
                author: 'Mark Twain'
            })
        ).setMimeType(ContentService.MimeType.JSON);
    }

    const quotes = sheet.getDataRange().getValues();
    const randomIndex = Math.floor(Math.random() * (quotes.length - 1)) + 1;

    return ContentService.createTextOutput(
        JSON.stringify({
            success: true,
            quote: quotes[randomIndex][0],
            author: quotes[randomIndex][1]
        })
    ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Get or create Drive folder
 */
function getDriveFolder(folderName) {
    const folders = DriveApp.getFoldersByName('NoteNote Planner');
    let parentFolder;

    if (folders.hasNext()) {
        parentFolder = folders.next();
    } else {
        parentFolder = DriveApp.createFolder('NoteNote Planner');
    }

    const subFolders = parentFolder.getFoldersByName(folderName);

    if (subFolders.hasNext()) {
        return subFolders.next();
    } else {
        return parentFolder.createFolder(folderName);
    }
}

/**
 * Initialize spreadsheet with required sheets
 */
function initializeSpreadsheet() {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    // Create sheets if they don't exist
    const sheetNames = ['Planner', 'Trackers', 'Goals', 'Habits', 'Expenses', 'Meals', 'Photos', 'Events', 'Quotes'];

    sheetNames.forEach(name => {
        let sheet = ss.getSheetByName(name);

        if (!sheet) {
            sheet = ss.insertSheet(name);

            // Add headers based on sheet type
            switch(name) {
                case 'Planner':
                    sheet.appendRow(['Date', 'Widget Data']);
                    break;
                case 'Photos':
                    sheet.appendRow(['Date', 'Filename', 'File ID', 'URL', 'Uploaded']);
                    break;
                case 'Events':
                    sheet.appendRow(['Date', 'Title', 'Description', 'Start Time', 'End Time', 'Created']);
                    break;
                case 'Quotes':
                    sheet.appendRow(['Quote', 'Author']);
                    // Add some default quotes
                    sheet.appendRow(['The secret of getting ahead is getting started.', 'Mark Twain']);
                    sheet.appendRow(['Believe you can and you\'re halfway there.', 'Theodore Roosevelt']);
                    sheet.appendRow(['The only way to do great work is to love what you do.', 'Steve Jobs']);
                    break;
                default:
                    sheet.appendRow(['Date', 'Data']);
            }
        }
    });

    return 'Spreadsheet initialized successfully!';
}
