# App Icons

This folder should contain PWA icons in the following sizes:

- icon-72.png (72x72)
- icon-96.png (96x96)
- icon-128.png (128x128)
- icon-144.png (144x144)
- icon-152.png (152x152)
- icon-192.png (192x192)
- icon-384.png (384x384)
- icon-512.png (512x512)

## How to Create Icons

### Option 1: Online Generator
1. Visit https://favicon.io/favicon-generator/
2. Create your icon design
3. Download and extract
4. Rename files to match the names above

### Option 2: Image Editor
1. Create a 512x512 PNG image in Photoshop/GIMP/Figma
2. Export at different sizes
3. Name files as shown above

### Option 3: PWA Asset Generator
```bash
npm install -g pwa-asset-generator
pwa-asset-generator logo.png icons/ --icon-only --padding "10%"
```

## Temporary Placeholder

Until you create proper icons, the app will work fine - the icons are only needed for:
- Home screen icon on iPad
- Task switcher
- Splash screen

You can use this simple placeholder for now:
- Create a 512x512 colored square with "NN" text
- Resize to all required sizes
