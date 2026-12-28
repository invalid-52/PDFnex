# PDFnex

A private, browser-based PDF studio by **RHLIVERSE**. The landing page opens first. Choose Merge PDFs or Split PDF, or select **Try a sample** to load the six-page design collection.

## Setup and preview

Use Node.js 24.x with npm. From a fresh clone, open the directory containing `package.json` and run these commands. The first install needs access to the npm registry.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1
```

Open the printed URL and keep the terminal open. Press Ctrl+C to stop. After the build, you can also double-click **Launch-PDFnex.cmd** on Windows or run `node scripts/preview.mjs` on any platform. Opening the HTML file directly can block JavaScript modules and workers.

For development, use `npm run dev`. Use `npm run format` for consistent formatting. Rebuild after source changes before previewing. Vite copies PDF.js support files into `public/pdfjs/` and generates the static site in `dist/`. Serve only the complete `dist/` directory over HTTP with JavaScript module, WebAssembly and font MIME support. No environment variables or backend are needed.

## Try these workflows

- Merge the three sample files. Use file arrows to reorder complete documents, or drag page tiles to interleave them. Moving a whole file regroups that source's pages.
- Click Split PDF in the same workspace. In the selection bar switch Range to Text, type **curve** and press Enter. The second page of the original six-page sample should be selected. Extract that page.
- Choose Custom groups. Try **1-3,4-5,6** to get three files in one ZIP. Each comma creates a new PDF. Every N pages with N set to 1 gives one PDF per page.
- In Organize, select pages to rotate, duplicate or remove. The arrows on each tile work with touch and keyboard. Use the magnifier for a closer look. Outside Split, selection is for editing, and every remaining page exports.
- In Watermark, enter your words and adjust typeface, size, color, opacity and angle. The watermark applies to output pages. Turn it off for a clean copy. Optional page numbers restart in each output. The switches persist between tools in the same project.
- Home keeps your active work within this tab. Clearing the workspace or reloading discards it. Keep your originals and download your results before refreshing.

### Browser regression checks

- Open Watermark with an empty workspace, switch to Merge or Split, and try a sample. Confirm both export switches start off.
- With pages loaded and focus outside a text field, press Escape once. The clear confirmation should stay open. Press Escape again to dismiss it and verify that all pages remain.
- On a narrow phone, enlarge a page from a PDF with a very long name. The name should truncate between the two navigation buttons, leaving both controls visible.

## Keyboard

| Key | Action |
| --- | --- |
| Shift + click | Extend page selection |
| Ctrl or Command + A | Toggle all pages when selection is available |
| Ctrl or Command + Z | Undo a page edit |
| Ctrl or Command + Shift + Z | Redo a page edit |
| Space | Export a valid project when focus is outside interactive controls |
| Escape | Close a dialog or request confirmation to clear |
| ? | Show shortcuts |

Undo keeps the last 30 page changes. Importing or removing a source resets page edit history. Export setting changes are separate from page history.

## Project map

| Location | Purpose |
| --- | --- |
| src/main.jsx, src/Landing.jsx | Navigation, session, themes, brand and landing page |
| src/Studio.jsx, src/Controls.jsx | Editor, import, selection, progress and export settings |
| src/preview.jsx | PDF.js rendering, sample loading and custom text overlay |
| src/plan.js, src/export.js, src/export.worker.js | Ranges, validation, layout, direct page copying and ZIP creation |
| src/styles.css, src/studio.css, src/usePageMotion.js | Responsive layout, motion and reduced-motion support |
| public/mark.svg, public/images/forma.webp | Production brand symbol and transparent hero art |
| public/fonts | Local DM Sans, Instrument Serif and IBM Plex Mono with licenses |
| public/samples, scripts/samples.js | Sample PDFs and the source to regenerate them |
| tests | Automated Node tests for the processing engine |
| dist | Generated static site for preview and deployment |

## Practical limits

- Merge and Organize accept up to 15 source files totaling 150 MB. A direct Split import accepts one unlocked PDF up to 100 MB. Memory use also depends on page count, images, duplicates, ZIP size and device capacity.
- Use a recent desktop or mobile browser with PDF.js support. A native Share button is available only where the browser supports sharing files. Sharing sends the chosen result to another app through the device's own share sheet.
- Files, previews and search terms are handled in the current tab. Only the theme is written to local storage. PDF.js resources are copied locally by the Vite configuration. No third-party PDF service or analytics is configured.
- Search uses existing text, with no OCR. Some embedded font encodings and scans may not be searchable. Watermark lettering is a transparent image drawn using the browser's available glyphs. Check how your words render before exporting.
- Ordinary PDF pages are copied directly. Complex forms, links, bookmarks, signatures, layers and accessibility tags may change. Export is not a way to redact sensitive data, sanitize a document or preserve digital signatures. Use unlocked documents and review your output.

## Origin and notices

The PDF Merger and PDF Splitter projects by @berkindev informed the feature set. PDFnex uses React and Vite, PDF.js for preview and pdf-lib for output, with fflate for multi-file downloads. Dependency licenses are supplied in public/THIRD-PARTY.txt and the font and PDF.js support directories.
