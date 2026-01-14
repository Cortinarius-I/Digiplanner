// Search Manager - Search PDF text, annotations, and photo captions

const SearchManager = {
    searchResults: [],
    currentResultIndex: -1,
    isSearching: false,

    // Initialize search manager
    init() {
        this.setupEventListeners();
        console.log('Search Manager initialized');
    },

    setupEventListeners() {
        // Search input
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            // Debounced search on input
            let searchTimeout;
            searchInput.addEventListener('input', (e) => {
                clearTimeout(searchTimeout);
                const query = e.target.value.trim();

                if (query.length >= 2) {
                    searchTimeout = setTimeout(() => {
                        this.performSearch(query);
                    }, 300); // Debounce 300ms
                } else {
                    this.clearResults();
                }
            });

            // Search on Enter key
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const query = searchInput.value.trim();
                    if (query.length >= 2) {
                        this.performSearch(query);
                    }
                }

                // Navigate results with arrow keys
                if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    this.nextResult();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    this.previousResult();
                }
            });
        }

        // Search button in right panel
        const searchBtn = document.getElementById('search-btn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.openSearchPanel();
            });
        }
    },

    // Open search panel
    openSearchPanel() {
        if (window.UIManager) {
            UIManager.openPanel('top');
            UIManager.closePanel('right');
            setTimeout(() => {
                const searchInput = document.getElementById('search-input');
                if (searchInput) {
                    searchInput.focus();
                    searchInput.select();
                }
            }, 300);
        }
    },

    // Perform search across all sources
    async performSearch(query) {
        if (this.isSearching) return;
        if (!query || query.length < 2) return;

        this.isSearching = true;
        this.searchResults = [];
        this.currentResultIndex = -1;

        // Show loading state
        this.showLoadingState();

        try {
            // Search in parallel
            const [pdfResults, annotationResults, photoResults] = await Promise.all([
                this.searchPDFText(query),
                this.searchAnnotations(query),
                this.searchPhotosCaptions(query)
            ]);

            // Combine and sort results by page number
            this.searchResults = [...pdfResults, ...annotationResults, ...photoResults]
                .sort((a, b) => a.pageNumber - b.pageNumber);

            // Display results
            this.displayResults(query);

        } catch (error) {
            console.error('Search error:', error);
            this.showError('Search failed. Please try again.');
        } finally {
            this.isSearching = false;
        }
    },

    // Search PDF text content using PDF.js
    async searchPDFText(query) {
        if (!window.PDFViewer || !PDFViewer.pdfDoc) return [];

        const results = [];
        const queryLower = query.toLowerCase();
        const totalPages = PDFViewer.pdfDoc.numPages;

        // Search through all pages
        for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
            try {
                const page = await PDFViewer.pdfDoc.getPage(pageNum);
                const textContent = await page.getTextContent();

                // Combine all text items into searchable string
                const pageText = textContent.items
                    .map(item => item.str)
                    .join(' ');

                // Search for query (case-insensitive)
                if (pageText.toLowerCase().includes(queryLower)) {
                    // Find context around match
                    const index = pageText.toLowerCase().indexOf(queryLower);
                    const start = Math.max(0, index - 40);
                    const end = Math.min(pageText.length, index + query.length + 40);
                    const context = pageText.substring(start, end);

                    results.push({
                        type: 'pdf-text',
                        pageNumber: pageNum,
                        title: `Page ${pageNum}`,
                        snippet: (start > 0 ? '...' : '') + context + (end < pageText.length ? '...' : ''),
                        query: query
                    });
                }
            } catch (error) {
                console.error(`Error searching page ${pageNum}:`, error);
            }
        }

        return results;
    },

    // Search text annotations
    async searchAnnotations(query) {
        const results = [];
        const queryLower = query.toLowerCase();

        try {
            // Get all annotations from database
            const allAnnotations = await StorageManager.db.annotations.toArray();

            // Filter text annotations that match query
            const textAnnotations = allAnnotations.filter(annotation => {
                if (annotation.type !== 'text') return false;

                const content = annotation.data?.content || '';
                return content.toLowerCase().includes(queryLower);
            });

            // Create result entries
            textAnnotations.forEach(annotation => {
                const content = annotation.data?.content || '';
                const index = content.toLowerCase().indexOf(queryLower);
                const start = Math.max(0, index - 40);
                const end = Math.min(content.length, index + query.length + 40);
                const snippet = (start > 0 ? '...' : '') +
                              content.substring(start, end) +
                              (end < content.length ? '...' : '');

                results.push({
                    type: 'text-annotation',
                    pageNumber: annotation.pageNumber,
                    title: `Text Annotation - Page ${annotation.pageNumber}`,
                    snippet: snippet,
                    annotationId: annotation.id
                });
            });

        } catch (error) {
            console.error('Error searching annotations:', error);
        }

        return results;
    },

    // Search photo captions
    async searchPhotosCaptions(query) {
        const results = [];
        const queryLower = query.toLowerCase();

        try {
            // Get all photos from database
            const allPhotos = await StorageManager.db.photos.toArray();

            // Filter photos with captions that match query
            const matchingPhotos = allPhotos.filter(photo => {
                const caption = photo.caption || '';
                return caption.toLowerCase().includes(queryLower);
            });

            // Create result entries
            matchingPhotos.forEach(photo => {
                const caption = photo.caption || '';
                const index = caption.toLowerCase().indexOf(queryLower);
                const start = Math.max(0, index - 40);
                const end = Math.min(caption.length, index + query.length + 40);
                const snippet = (start > 0 ? '...' : '') +
                              caption.substring(start, end) +
                              (end < caption.length ? '...' : '');

                results.push({
                    type: 'photo-caption',
                    pageNumber: photo.pageNumber,
                    title: `Photo Caption - Page ${photo.pageNumber}`,
                    snippet: snippet,
                    photoId: photo.id,
                    date: photo.date
                });
            });

        } catch (error) {
            console.error('Error searching photo captions:', error);
        }

        return results;
    },

    // Display search results
    displayResults(query) {
        const resultsContainer = document.getElementById('search-results');
        if (!resultsContainer) return;

        resultsContainer.innerHTML = '';

        if (this.searchResults.length === 0) {
            resultsContainer.innerHTML = `
                <div class="search-no-results">
                    <p>No results found for "${query}"</p>
                </div>
            `;
            return;
        }

        // Results header
        const header = document.createElement('div');
        header.className = 'search-results-header';
        header.innerHTML = `
            <h3>Found ${this.searchResults.length} result${this.searchResults.length !== 1 ? 's' : ''}</h3>
            <div class="search-results-nav">
                <button class="btn-icon" onclick="SearchManager.previousResult()" title="Previous (↑)">↑</button>
                <span id="result-counter">-</span>
                <button class="btn-icon" onclick="SearchManager.nextResult()" title="Next (↓)">↓</button>
            </div>
        `;
        resultsContainer.appendChild(header);

        // Results list
        const resultsList = document.createElement('div');
        resultsList.className = 'search-results-list';

        this.searchResults.forEach((result, index) => {
            const resultEl = document.createElement('div');
            resultEl.className = 'search-result-item';
            resultEl.dataset.resultIndex = index;

            // Icon based on type
            let icon = '📄';
            if (result.type === 'text-annotation') icon = '📝';
            if (result.type === 'photo-caption') icon = '📷';

            resultEl.innerHTML = `
                <div class="search-result-icon">${icon}</div>
                <div class="search-result-content">
                    <div class="search-result-title">${result.title}</div>
                    <div class="search-result-snippet">${this.highlightQuery(result.snippet, query)}</div>
                    ${result.date ? `<div class="search-result-date">${new Date(result.date).toLocaleDateString()}</div>` : ''}
                </div>
            `;

            resultEl.addEventListener('click', () => {
                this.goToResult(index);
            });

            resultsList.appendChild(resultEl);
        });

        resultsContainer.appendChild(resultsList);

        // Auto-select first result
        if (this.searchResults.length > 0) {
            this.currentResultIndex = 0;
            this.updateResultSelection();
        }
    },

    // Highlight query in snippet
    highlightQuery(text, query) {
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    },

    // Go to specific result
    async goToResult(index) {
        if (index < 0 || index >= this.searchResults.length) return;

        this.currentResultIndex = index;
        const result = this.searchResults[index];

        // Navigate to page
        if (window.PDFViewer) {
            await PDFViewer.goToPage(result.pageNumber);
        }

        // Update selection
        this.updateResultSelection();

        // Close search panel (optional - you can remove this if you want search to stay open)
        // if (window.UIManager) {
        //     UIManager.closePanel('top');
        // }
    },

    // Navigate to next result
    nextResult() {
        if (this.searchResults.length === 0) return;

        this.currentResultIndex = (this.currentResultIndex + 1) % this.searchResults.length;
        this.goToResult(this.currentResultIndex);
    },

    // Navigate to previous result
    previousResult() {
        if (this.searchResults.length === 0) return;

        this.currentResultIndex = (this.currentResultIndex - 1 + this.searchResults.length) % this.searchResults.length;
        this.goToResult(this.currentResultIndex);
    },

    // Update result selection UI
    updateResultSelection() {
        // Update counter
        const counter = document.getElementById('result-counter');
        if (counter) {
            counter.textContent = `${this.currentResultIndex + 1} / ${this.searchResults.length}`;
        }

        // Update selected item
        document.querySelectorAll('.search-result-item').forEach((el, index) => {
            if (index === this.currentResultIndex) {
                el.classList.add('active');
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } else {
                el.classList.remove('active');
            }
        });
    },

    // Show loading state
    showLoadingState() {
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="search-loading">
                    <p>Searching...</p>
                </div>
            `;
        }
    },

    // Show error
    showError(message) {
        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = `
                <div class="search-error">
                    <p>${message}</p>
                </div>
            `;
        }
    },

    // Clear results
    clearResults() {
        this.searchResults = [];
        this.currentResultIndex = -1;

        const resultsContainer = document.getElementById('search-results');
        if (resultsContainer) {
            resultsContainer.innerHTML = '';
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
window.SearchManager = SearchManager;
