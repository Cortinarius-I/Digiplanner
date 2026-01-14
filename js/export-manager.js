// Export Manager - Export annotated PDF using pdf-lib

const ExportManager = {
    // Initialize export manager
    init() {
        this.setupEventListeners();
        console.log('Export Manager initialized');
    },

    setupEventListeners() {
        // Export menu (from old UI - may not exist)
        const exportMenu = document.getElementById('export-menu');
        if (exportMenu) {
            exportMenu.addEventListener('click', () => {
                this.showExportDialog();
                if (this.closeSidebar) this.closeSidebar();
            });
        }

        // Export button (if it exists in new UI)
        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.showExportDialog();
            });
        }
    },

    // Show export dialog
    showExportDialog() {
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <h2>Export Annotated PDF</h2>
                <p>Export your planner with all drawings, photos, and annotations merged into the PDF.</p>

                <div style="margin: 20px 0;">
                    <label style="display: block; margin-bottom: 10px;">
                        <input type="radio" name="export-range" value="all" checked> Export entire planner
                    </label>
                    <label style="display: block; margin-bottom: 10px;">
                        <input type="radio" name="export-range" value="current"> Export current page only
                    </label>
                    <label style="display: block;">
                        <input type="radio" name="export-range" value="range"> Export page range
                    </label>
                    <div id="page-range-inputs" style="margin-left: 30px; display: none;">
                        <input type="number" id="start-page" min="1" placeholder="From" style="width: 80px; margin-right: 10px;">
                        <input type="number" id="end-page" min="1" placeholder="To" style="width: 80px;">
                    </div>
                </div>

                <div class="modal-buttons">
                    <button class="btn-primary" onclick="ExportManager.exportPDF()">Export PDF</button>
                    <button class="btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Show/hide range inputs
        const rangeRadio = modal.querySelector('input[value="range"]');
        const rangeInputs = modal.querySelector('#page-range-inputs');

        modal.querySelectorAll('input[name="export-range"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                rangeInputs.style.display = e.target.value === 'range' ? 'block' : 'none';
            });
        });

        // Close on background click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
    },

    // Export PDF
    async exportPDF() {
        if (!window.PDFViewer || !PDFViewer.pdfDoc) {
            this.showToast('No PDF loaded', 'error');
            return;
        }

        const modal = document.querySelector('.modal');
        const exportRange = document.querySelector('input[name="export-range"]:checked').value;

        let startPage, endPage;

        if (exportRange === 'all') {
            startPage = 1;
            endPage = PDFViewer.totalPages;
        } else if (exportRange === 'current') {
            startPage = PDFViewer.currentPage;
            endPage = PDFViewer.currentPage;
        } else {
            startPage = parseInt(document.getElementById('start-page').value) || 1;
            endPage = parseInt(document.getElementById('end-page').value) || PDFViewer.totalPages;
        }

        modal.remove();
        this.showToast('Generating PDF...', 'info');

        try {
            // Get original PDF as array buffer
            const pdfBytes = await PDFViewer.pdfDoc.getData();

            // Load with pdf-lib
            const pdfDoc = await PDFLib.PDFDocument.load(pdfBytes);

            // Process each page
            for (let pageNum = startPage; pageNum <= endPage; pageNum++) {
                await this.mergePage(pdfDoc, pageNum);
            }

            // Save modified PDF
            const modifiedPdfBytes = await pdfDoc.save();

            // Download
            const blob = new Blob([modifiedPdfBytes], {type: 'application/pdf'});
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `notenote-annotated-${new Date().toISOString().split('T')[0]}.pdf`;
            a.click();

            URL.revokeObjectURL(url);

            this.showToast('PDF exported successfully!', 'success');
        } catch (error) {
            console.error('Export error:', error);
            this.showToast('Export failed', 'error');
        }
    },

    // Merge annotations and photos for a single page
    async mergePage(pdfDoc, pageNum) {
        const page = pdfDoc.getPages()[pageNum - 1];
        const {width, height} = page.getSize();

        console.log(`\n📄 ===== EXPORTING PAGE ${pageNum} =====`);
        console.log(`  PDF size: ${width}x${height}`);

        // Render page with annotations to canvas
        await PDFViewer.renderPage(pageNum);

        // Wait a moment for all layers to fully render
        await new Promise(resolve => setTimeout(resolve, 100));

        console.log(`  Canvas size: ${PDFViewer.pdfCanvas.width}x${PDFViewer.pdfCanvas.height}`);

        // Get combined canvas (PDF + drawings)
        const imageData = await DrawingLayer.exportPageAsImage();

        // Embed image in PDF
        const image = await pdfDoc.embedPng(await this.blobToArrayBuffer(imageData));

        // Draw image on page
        page.drawImage(image, {
            x: 0,
            y: 0,
            width: width,
            height: height
        });

        // Get photos for this page
        const photos = await StorageManager.getPhotosForPage(pageNum);
        console.log(`  📸 Found ${photos.length} photos`);

        if (photos.length === 0) {
            console.log(`  ⚠️ No photos found in storage for page ${pageNum}`);
        }

        // Embed each photo
        for (const photo of photos) {
            try {
                if (!photo.imageData) {
                    console.error(`  ❌ Photo missing imageData:`, photo);
                    continue;
                }

                const photoArrayBuffer = await this.dataURLToArrayBuffer(photo.imageData);

                // Detect image format from data URL
                const isPng = photo.imageData.startsWith('data:image/png');
                const isJpeg = photo.imageData.startsWith('data:image/jpeg') || photo.imageData.startsWith('data:image/jpg');

                // Embed with correct format
                let photoImage;
                if (isPng) {
                    photoImage = await pdfDoc.embedPng(photoArrayBuffer);
                } else if (isJpeg) {
                    photoImage = await pdfDoc.embedJpg(photoArrayBuffer);
                } else {
                    console.warn('Unsupported image format for photo:', photo.imageData.substring(0, 30));
                    continue;
                }

                const scale = width / PDFViewer.pdfCanvas.width;

                const exportPos = {
                    x: photo.position.x * scale,
                    y: height - (photo.position.y + photo.position.height) * scale,
                    width: photo.position.width * scale,
                    height: photo.position.height * scale
                };

                console.log(`    → Canvas (${photo.position.x}, ${photo.position.y}) → PDF (${exportPos.x.toFixed(1)}, ${exportPos.y.toFixed(1)}), scale: ${scale.toFixed(3)}`);

                page.drawImage(photoImage, exportPos);
                console.log(`    ✅ Photo embedded successfully`);
            } catch (error) {
                console.error(`  ❌ Error embedding photo:`, error);
                console.error(`    Photo data:`, photo);
            }
        }

        // Get all annotations for this page (text boxes and stickers)
        const annotations = await StorageManager.getAnnotationsForPage(pageNum);
        const textBoxes = annotations.filter(ann => ann.type === 'text');
        const stickerAnnotations = annotations.filter(ann => ann.type === 'sticker');

        console.log(`  📝 Found ${textBoxes.length} text boxes, ${stickerAnnotations.length} stickers`);

        if (textBoxes.length === 0 && stickerAnnotations.length === 0) {
            console.log(`  ⚠️ No text/stickers found in storage for page ${pageNum}`);
        }

        // Embed each text box
        for (const textBox of textBoxes) {
            try {
                if (!textBox.data) {
                    console.error(`  ❌ Text box missing data:`, textBox);
                    continue;
                }

                const scale = width / PDFViewer.pdfCanvas.width;
                const textData = textBox.data;

                if (!textData.relativePosition || !textData.content) {
                    console.error(`  ❌ Text box missing required fields:`, textData);
                    continue;
                }

                // Calculate absolute position (text boxes are stored in relative coordinates)
                const absX = textData.relativePosition.x * scale;
                const absY = height - (textData.relativePosition.y * scale); // Flip Y coordinate

                // Embed font (using Helvetica as default, same as text-layer.js)
                const font = await pdfDoc.embedFont('Helvetica');

                // Calculate font size based on scale
                const fontSize = (textData.fontSize || 16) * scale;

                console.log(`    → Text "${textData.content.substring(0, 20)}..." at PDF (${absX.toFixed(1)}, ${absY.toFixed(1)}), size: ${fontSize.toFixed(1)}`);

                // Draw text on page
                page.drawText(textData.content, {
                    x: absX,
                    y: absY,
                    size: fontSize,
                    font: font,
                    color: this.hexToRgb(textData.color || '#000000')
                });
                console.log(`    ✅ Text embedded successfully`);
            } catch (error) {
                console.error(`  ❌ Error embedding text box:`, error);
                console.error(`    Text box data:`, textBox);
            }
        }

        // Embed each sticker
        for (const sticker of stickerAnnotations) {
            try {
                if (!sticker.data) {
                    console.error(`  ❌ Sticker missing data:`, sticker);
                    continue;
                }

                const stickerData = sticker.data;
                const scale = width / PDFViewer.pdfCanvas.width;

                if (!stickerData.file || !stickerData.position) {
                    console.error(`  ❌ Sticker missing required fields:`, stickerData);
                    continue;
                }

                // Load sticker image from file
                const stickerPath = stickerData.file;
                console.log(`    → Loading sticker from: ${stickerPath}`);

                const response = await fetch(stickerPath);
                if (!response.ok) {
                    console.error(`  ❌ Failed to load sticker: ${response.status} ${response.statusText}`);
                    continue;
                }

                const stickerBlob = await response.blob();
                const stickerArrayBuffer = await this.blobToArrayBuffer(stickerBlob);

                // Stickers are always PNG
                const stickerImage = await pdfDoc.embedPng(stickerArrayBuffer);

                // Calculate height (stickers store width but not height, use image aspect ratio)
                const stickerHeight = stickerData.position.width * (stickerImage.height / stickerImage.width);

                const exportPos = {
                    x: stickerData.position.x * scale,
                    y: height - (stickerData.position.y + stickerHeight) * scale,
                    width: stickerData.position.width * scale,
                    height: stickerHeight * scale
                };

                console.log(`    → Canvas (${stickerData.position.x}, ${stickerData.position.y}) → PDF (${exportPos.x.toFixed(1)}, ${exportPos.y.toFixed(1)})`);

                page.drawImage(stickerImage, exportPos);
                console.log(`    ✅ Sticker embedded successfully`);
            } catch (error) {
                console.error(`  ❌ Error embedding sticker:`, error);
                console.error(`    Sticker data:`, sticker);
            }
        }

        console.log(`✅ Page ${pageNum} export complete\n`);
    },

    // Convert blob to array buffer
    blobToArrayBuffer(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsArrayBuffer(blob);
        });
    },

    // Convert data URL to array buffer
    async dataURLToArrayBuffer(dataURL) {
        const response = await fetch(dataURL);
        return await response.arrayBuffer();
    },

    // Convert hex color to RGB object for pdf-lib
    hexToRgb(hex) {
        // Remove # if present
        hex = hex.replace('#', '');

        // Parse hex values
        const r = parseInt(hex.substring(0, 2), 16) / 255;
        const g = parseInt(hex.substring(2, 4), 16) / 255;
        const b = parseInt(hex.substring(4, 6), 16) / 255;

        return { r, g, b };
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
window.ExportManager = ExportManager;
