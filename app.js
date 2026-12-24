const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const DB_NAME = "js-ai-pdf-reader";
const DB_STORE = "documents";
const RECENT_KEY = "js-ai-pdf-recent";
const BOOKMARK_KEY = "js-ai-pdf-bookmarks";
const OCR_CONTEXT_PREFIX = "[OCR result]\n";
const MAX_AI_CONTEXT_CHARS = 5000;
const MAX_PDF_BATCH_BYTES = 50 * 1024 * 1024;
const MAX_MERGE_FILES = 20;

const elements = {
  sidebar: $("#sidebar"),
  fileInput: $("#pdfFileInput"),
  readerFileName: $("#readerFileName"),
  pdfEmpty: $("#pdfEmpty"),
  pdfPages: $("#pdfPages"),
  pdfStage: $("#pdfStage"),
  pageNumber: $("#pageNumber"),
  pageCount: $("#pageCount"),
  zoomLabel: $("#zoomLabel"),
  thumbnails: $("#thumbnails"),
  outlineList: $("#outlineList"),
  bookmarkList: $("#bookmarkList"),
  recentFiles: $("#recentFiles"),
  toast: $("#toast"),
  aiPanel: $("#aiPanel"),
  chatThread: $("#chatThread"),
};

const featureInfo = {
  editor: ["PDF Editor", "Add text, mark up, highlight, and sign your documents."],
  converter: ["File Converter", "Convert PowerPoint to PDF and create layout-preserving or editable Word files."],
  create: ["Create PDF", "Create a PDF from images, text, or multiple documents."],
  pages: ["Page Organizer", "Reorder, rotate, or remove PDF pages and edit basic metadata."],
  merge: ["Merge & Split", "Combine PDFs or extract selected page ranges."],
  tools: ["PDF Tools", "Compress, protect, number, stamp, or watermark a PDF."],
  scanner: ["Document Scanner", "Capture pages with a camera, then crop and enhance them."],
  ocr: ["OCR & Extract", "Recognize Bangla and English text and extract document content."],
  organizer: ["My Documents", "Browse recent files, favorites, tags, and document search."],
  challan: ["Delivery Challan", "Prepare a delivery challan from a reusable template."],
  ai: ["AI Assistant", "Ask about documents, summarize, translate, compare, or extract details."],
  settings: ["Settings", "Manage appearance, local storage, privacy, and AI provider settings."],
};

let dbPromise;
let pdfJsPromise;
let pdfDoc = null;
let currentDocument = null;
let currentPage = 1;
let zoom = 1;
let rotation = 0;
let pageObserver = null;
let renderGeneration = 0;
let currentView = "dashboard";
let continuousScrolling = true;
let organizerSource = null;
let organizerOrder = [];
let organizerRotations = {};
let pendingOpenView = null;
let pdfTextCache = { documentId: null, pages: null };
let activeAiContext = null;
let pdfLibPromise = null;
let docxPromise = null;
let mergePdfFiles = [];
let mergeInProgress = false;
let splitPdfFile = null;
let splitPdfPageCount = 0;
let splitInProgress = false;
let splitLoadGeneration = 0;

function openDatabase() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DB_STORE)) {
        request.result.createObjectStore(DB_STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Unable to open local document storage."));
  });
  return dbPromise;
}

async function saveDocument(file) {
  const id = `${file.name}:${file.size}:${file.lastModified}`;
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(DB_STORE, "readwrite");
    transaction.objectStore(DB_STORE).put({
      id,
      name: file.name,
      size: file.size,
      lastOpened: Date.now(),
      blob: file,
    });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error || new Error("Unable to save document locally."));
    transaction.onabort = () => reject(transaction.error || new Error("Local document save was canceled."));
  });
  return id;
}

async function getDocument(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(DB_STORE, "readonly").objectStore(DB_STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error || new Error("Unable to open the saved document."));
  });
}

async function loadPdfJs() {
  if (!pdfJsPromise) {
    pdfJsPromise = import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs")
      .then((module) => {
        module.GlobalWorkerOptions.workerSrc =
          "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
        return module;
      })
      .catch((error) => {
        pdfJsPromise = null;
        throw new Error(`PDF reader library could not be loaded. Check your internet connection. ${error.message}`);
      });
  }
  return pdfJsPromise;
}

function setView(view) {
  if (currentView === "merge" && view !== "merge") splitLoadGeneration += 1;
  currentView = view;
  $$(".nav-item[data-view]").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  $$(".view").forEach((section) => section.classList.remove("active"));

  if (view === "dashboard") {
    $("#dashboardView").classList.add("active");
    $("#pageTitle").textContent = "Dashboard";
  } else if (view === "reader") {
    $("#readerView").classList.add("active");
    $("#pageTitle").textContent = "PDF Reader";
    if (pdfDoc) requestAnimationFrame(() => scrollToPage(currentPage, false));
  } else {
    const [title, description] = featureInfo[view] || featureInfo.ai;
    $("#featureTitle").textContent = title;
    $("#featureDescription").textContent = description;
    $("#featureContent").innerHTML = createFeatureContent(view);
    $("#featureView").classList.add("active");
    $("#pageTitle").textContent = title;
    bindFeatureActions(view);
  }

  elements.sidebar.classList.remove("open");
}

function createFeatureContent(view) {
  if (view === "settings") {
    return `<article class="feature-card settings-card">
      <h2>Privacy & AI</h2>
      <p>Each person runs their own copy on their own device. There are no shared accounts or cloud document library: PDFs and recent-file lists stay in that person's browser. The local assistant uses Ollama on that device; relevant document text is sent only to its local backend when a question is asked.</p>
      <div class="setting-row"><div><strong>Local AI model</strong><small>Ollama · qwen2.5:0.5b · small model for low-memory devices.</small></div><span id="localAiStatus" class="status-pill">Checking…</span></div>
      <div class="local-ai-setup"><strong>Optional: enable local AI on this device</strong><ol><li>Install Node.js 18+ and Ollama.</li><li>In a terminal, run <code>ollama pull qwen2.5:0.5b</code>.</li><li>From this app's folder, run <code>node server.js</code>, then open <code>http://127.0.0.1:4173</code>.</li></ol><small>Each friend needs to do this on their own device to use local AI. 4 GB RAM may make replies slow. Nothing is downloaded or shared automatically.</small></div>
      <div class="setting-row"><div><strong>Local document storage</strong><small>Recent PDFs use this browser's IndexedDB storage.</small></div><span class="status-pill ready">On this device</span></div>
      <button id="refreshLocalAiStatus" class="secondary-button" type="button">Check local AI</button>
      <button class="secondary-button" type="button" data-action="clear-recent">Clear recent file list</button>
    </article>`;
  }
  if (view === "converter") {
    return `<div class="converter-grid">
      <article class="feature-card converter-workspace">
        <h2>PowerPoint to PDF</h2>
        <p>Convert a <code>.pptx</code> presentation to PDF with LibreOffice on this device. The file is not sent to GitHub or an online conversion service.</p>
        <label class="converter-file-button" for="pptxFileInput">＋ Choose PowerPoint file<input id="pptxFileInput" type="file" accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation" /></label>
        <p id="converterFileName" class="converter-file-name">No file selected · maximum 50 MB</p>
        <button id="convertPptxButton" class="primary-button" type="button" disabled>Convert and download PDF</button>
        <p id="converterStatus" class="converter-status" role="status" aria-live="polite">Requires Node.js 18+ and LibreOffice installed on this device. Run <code>node server.js</code> from the app folder. GitHub Pages alone cannot run this local converter.</p>
      </article>
      <article class="feature-card converter-workspace">
        <h2>PDF to Word</h2>
        <p>Choose layout-preserving pages or editable text. The layout-preserving file keeps tables and checkboxes looking like the PDF, but each page is an image. Editable text may reflow and complex tables may need adjustment.</p>
        <fieldset class="pdf-to-word-modes">
          <legend>Word conversion style</legend>
          <label><input id="pdfToWordModeLayout" type="radio" name="pdfToWordMode" value="layout" /><span><strong>Keep PDF layout</strong><small>Tables stay visually intact; page content is not editable.</small></span></label>
          <label><input type="radio" name="pdfToWordMode" value="editable" checked /><span><strong>Editable text</strong><small>Text and simple tables can be edited; layout may change.</small></span></label>
        </fieldset>
        <label class="converter-file-button" for="pdfToWordInput">＋ Choose PDF file<input id="pdfToWordInput" type="file" accept="application/pdf,.pdf" /></label>
        <p id="pdfToWordFileName" class="converter-file-name">No PDF selected · maximum 50 MB</p>
        <button id="convertPdfToWordButton" class="primary-button" type="button" disabled>Convert and download Word file</button>
        <p id="pdfToWordStatus" class="converter-status" role="status" aria-live="polite">Choose a style and PDF to begin. Files stay in this browser.</p>
      </article>
    </div>`;
  }
  if (view === "merge") {
    return `<div class="merge-split-workspace">
      <article class="feature-card merge-card">
        <h2>Merge PDFs</h2>
        <p>Choose two or more PDFs, arrange their order, and download a new combined copy. Files are processed in this browser.</p>
        <label class="merge-file-button" for="mergePdfInput">＋ Choose PDF files<input id="mergePdfInput" type="file" accept="application/pdf,.pdf" multiple /></label>
        <div id="mergeFileList" class="merge-file-list"><p class="muted-message">No PDFs selected · up to 20 files, 50 MB total.</p></div>
        <button id="mergePdfsButton" class="primary-button" type="button" disabled>Merge and download PDF</button>
        <p id="mergeStatus" class="merge-status" role="status" aria-live="polite">Select at least two PDFs. Originals are not changed.</p>
      </article>
      <article class="feature-card split-card">
        <h2>Extract selected pages</h2>
        <p>Create a new PDF from chosen pages of one file. Use page numbers like <code>1-3, 5, 8-10</code>.</p>
        <label class="merge-file-button" for="splitPdfInput">＋ Choose one PDF<input id="splitPdfInput" type="file" accept="application/pdf,.pdf" /></label>
        <p id="splitFileName" class="converter-file-name">No PDF selected · maximum 50 MB</p>
        <label class="split-range-label" for="splitPageRanges">Page numbers or ranges<input id="splitPageRanges" type="text" placeholder="Example: 1-3, 5" autocomplete="off" disabled /></label>
        <button id="extractPdfPagesButton" class="primary-button" type="button" disabled>Extract and download PDF</button>
        <p id="splitStatus" class="merge-status" role="status" aria-live="polite">Choose a PDF to see its page count.</p>
      </article>
    </div>`;
  }
  if (view === "pages") {
    return `<article class="feature-card organizer-workspace">
      <div class="organizer-toolbar">
        <div><h2>Manage PDF pages</h2><p>Reorder, rotate, or remove pages. Export creates a new copy; your original stays unchanged.</p></div>
        <div class="organizer-actions"><button class="secondary-button" type="button" data-action="use-current">Use opened PDF</button><button class="secondary-button" type="button" data-action="open-pdf">Open PDF</button><button class="primary-button" id="exportOrganizedPdf" type="button" disabled>↓ Export new PDF</button></div>
      </div>
      <div class="metadata-fields">
        <label>Title<input id="metadataTitle" type="text" placeholder="Document title" /></label>
        <label>Author<input id="metadataAuthor" type="text" placeholder="Author" /></label>
        <label>Subject<input id="metadataSubject" type="text" placeholder="Subject" /></label>
      </div>
      <p id="organizerStatus" class="muted-message">Open a PDF or use the PDF currently open in Reader.</p>
      <div id="organizerGrid" class="organizer-grid"></div>
    </article>`;
  }
  if (view === "ocr") {
    return `<article class="feature-card ocr-workspace">
      <div class="organizer-toolbar"><div><h2>Recognize text from an image</h2><p>OCR runs in your browser and the image stays on this device. Recognized text is sent to local AI only after you select “Ask AI about text” and send a question.</p></div><button class="top-ai-button ai-trigger" type="button">✦ AI Support</button></div>
      <div class="ocr-controls">
        <label class="ocr-file-button" for="ocrImageInput">＋ Choose image or use camera<input id="ocrImageInput" type="file" accept="image/*" capture="environment" /></label>
        <label class="ocr-language">Language<select id="ocrLanguage"><option value="eng">English</option><option value="ben+eng">Bangla + English</option></select></label>
        <label class="ocr-enhance"><input id="ocrEnhance" type="checkbox" checked />Improve contrast</label>
        <label class="ocr-rotation">Straighten <input id="ocrRotation" type="range" min="-8" max="8" value="0" step="1" /><output id="ocrRotationValue">0°</output></label>
        <button id="runOcr" class="primary-button" type="button" disabled>Start OCR</button>
      </div>
      <div id="ocrStatus" class="ocr-status" aria-live="polite">Choose a photo or scanned image to begin.</div>
      <div id="ocrPreviewWrap" class="ocr-preview-wrap" hidden><img id="ocrPreview" alt="Selected image preview" /></div>
      <section id="ocrResultWrap" class="ocr-result-wrap" hidden><div class="ocr-result-heading"><strong>Recognized text</strong><div><button id="askOcrAi" class="secondary-button" type="button">Ask AI about text</button><button id="copyOcrText" class="secondary-button" type="button">Copy text</button></div></div><textarea id="ocrResult" readonly aria-label="Recognized text"></textarea></section>
    </article>`;
  }
  if (view === "organizer") {
    return `<article class="feature-card organizer-card"><label for="librarySearch">Search your recent PDFs</label><input id="librarySearch" type="search" placeholder="Search document names" /><div id="libraryResults" class="library-results"></div></article>`;
  }
  return `<article class="feature-card planned-card">
    <span class="planned-icon">${featureIcon(view)}</span>
    <h2>${featureInfo[view]?.[0] || "AI Assistant"}</h2>
    <p>This workspace is on the development roadmap. It is not yet available; this screen does not claim to process files until the feature is implemented.</p>
    <button class="primary-button" type="button" data-action="open-pdf">Open a PDF</button>
    <button class="secondary-button feature-ai-button ai-trigger" type="button">✦ Ask AI Support</button>
  </article>`;
}

function featureIcon(view) {
  return ({ editor: "✎", converter: "⇄", create: "＋", pages: "▦", merge: "◫", tools: "⚙", scanner: "▣", ocr: "T", challan: "▧", ai: "✦" })[view] || "▤";
}

async function convertPptxFile(file, button, status) {
  if (!file || !/\.pptx$/i.test(file.name)) {
    status.textContent = "Choose a PowerPoint .pptx file.";
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    status.textContent = "This file is over the 50 MB limit. Choose a smaller presentation.";
    return;
  }

  button.disabled = true;
  status.textContent = "Converting on this device… Larger presentations may take a little while.";
  try {
    const response = await fetch("/api/convert/pptx-to-pdf", {
      method: "POST",
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
      body: file,
    });
    const contentType = response.headers.get("content-type") || "";
    if (!response.ok) {
      const result = contentType.includes("application/json") ? await response.json() : null;
      throw new Error(result?.error || `Conversion failed (${response.status}).`);
    }
    if (!contentType.includes("application/pdf")) {
      throw new Error("The local server did not return a PDF file.");
    }
    const pdf = await response.blob();
    if (!pdf.size) throw new Error("The converter returned an empty PDF.");
    const downloadUrl = URL.createObjectURL(pdf);
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `${file.name.replace(/\.pptx$/i, "") || "presentation"}.pdf`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    status.textContent = "Conversion complete. The new PDF was downloaded; the original PPTX is unchanged.";
  } catch (error) {
    console.error(error);
    status.textContent = error.message.includes("Failed to fetch")
      ? "Local converter server is unavailable. Open this app at http://127.0.0.1:4173 after running node server.js."
      : error.message;
  } finally {
    const localHost = window.location.protocol === "http:" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
    button.disabled = !localHost || !file;
  }
}

function bindPdfToWordActions() {
  const fileInput = $("#pdfToWordInput");
  const fileName = $("#pdfToWordFileName");
  const button = $("#convertPdfToWordButton");
  const status = $("#pdfToWordStatus");
  const modeInputs = $$('input[name="pdfToWordMode"]');
  const updateStatus = () => {
    if (!fileInput.files?.[0]) {
      status.textContent = "Choose a style and PDF to begin. Files stay in this browser.";
      return;
    }
    status.textContent = $("#pdfToWordModeLayout").checked
      ? "Ready. PDF pages will be preserved as images in Word."
      : "Ready. Selectable text will be converted to editable paragraphs and tables detected from PDF borders.";
  };
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    fileName.textContent = file ? `${file.name} · ${formatSize(file.size)}` : "No PDF selected · maximum 50 MB";
    button.disabled = !file;
    updateStatus();
  });
  modeInputs.forEach((input) => input.addEventListener("change", updateStatus));
  button.addEventListener("click", () => convertPdfToWord(fileInput.files?.[0], button, status));
}

async function loadDocx() {
  if (!docxPromise) {
    docxPromise = import("https://cdn.jsdelivr.net/npm/docx@8.5.0/+esm")
      .then((module) => {
        if (!module.Document || !module.Paragraph || !module.TextRun || !module.PageBreak
          || !module.Table || !module.TableRow || !module.TableCell || !module.WidthType
          || !module.BorderStyle || !module.ImageRun || !module.Packer) {
          throw new Error("Word document library did not initialize.");
        }
        return module;
      })
      .catch((error) => {
        docxPromise = null;
        throw new Error(`Word document library could not be loaded. Check your internet connection. ${error.message}`);
      });
  }
  return docxPromise;
}

function scanPdfTableRegions(canvas) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  const { width, height } = canvas;
  const pixels = context.getImageData(0, 0, width, height).data;
  const isInk = (x, y) => {
    const offset = (y * width + x) * 4;
    return pixels[offset] < 165 && pixels[offset + 1] < 165 && pixels[offset + 2] < 165;
  };

  const horizontalLines = [];
  const minimumHorizontalRun = Math.max(80, Math.floor(width * 0.2));
  for (let y = 0; y < height; y += 1) {
    let runStart = -1;
    let bestStart = -1;
    let bestEnd = -1;
    for (let x = 0; x <= width; x += 1) {
      if (x < width && isInk(x, y)) {
        if (runStart < 0) runStart = x;
      } else if (runStart >= 0) {
        if (x - runStart > bestEnd - bestStart) {
          bestStart = runStart;
          bestEnd = x;
        }
        runStart = -1;
      }
    }
    if (bestEnd - bestStart < minimumHorizontalRun) continue;
    const line = { y, left: bestStart, right: bestEnd };
    const previous = horizontalLines[horizontalLines.length - 1];
    if (previous && y - previous.y <= 2) {
      previous.y = Math.round((previous.y + y) / 2);
      previous.left = Math.min(previous.left, line.left);
      previous.right = Math.max(previous.right, line.right);
    } else {
      horizontalLines.push(line);
    }
  }

  const verticalCandidates = [];
  const minimumVerticalRun = Math.max(18, Math.floor(height * 0.018));
  for (let x = 0; x < width; x += 1) {
    const segments = [];
    let runStart = -1;
    for (let y = 0; y <= height; y += 1) {
      if (y < height && isInk(x, y)) {
        if (runStart < 0) runStart = y;
      } else if (runStart >= 0) {
        if (y - runStart >= minimumVerticalRun) segments.push({ start: runStart, end: y });
        runStart = -1;
      }
    }
    if (segments.length) verticalCandidates.push({ x, segments });
  }

  const verticalTracks = [];
  verticalCandidates.forEach((candidate) => {
    const previous = verticalTracks[verticalTracks.length - 1];
    if (previous && candidate.x - previous.lastX <= 2) {
      previous.x = (previous.x * previous.count + candidate.x) / (previous.count + 1);
      previous.count += 1;
      previous.lastX = candidate.x;
      previous.segments.push(...candidate.segments);
    } else {
      verticalTracks.push({
        x: candidate.x,
        lastX: candidate.x,
        count: 1,
        segments: candidate.segments,
      });
    }
  });
  verticalTracks.forEach((track) => {
    const merged = [];
    track.segments.sort((left, right) => left.start - right.start);
    track.segments.forEach((segment) => {
      const previous = merged[merged.length - 1];
      if (previous && segment.start <= previous.end + 4) {
        previous.end = Math.max(previous.end, segment.end);
      } else {
        merged.push({ ...segment });
      }
    });
    track.segments = merged;
  });

  const rowIntervals = [];
  for (let index = 0; index < horizontalLines.length - 1; index += 1) {
    const top = horizontalLines[index];
    const bottom = horizontalLines[index + 1];
    if (bottom.y - top.y < 6 || bottom.y - top.y > height * 0.45) continue;
    const left = Math.max(top.left, bottom.left);
    const right = Math.min(top.right, bottom.right);
    if (right - left < width * 0.2) continue;

    const boundaries = verticalTracks
      .filter((track) => track.x >= left - 12 && track.x <= right + 12
        && track.segments.some((segment) => segment.start <= top.y + 4 && segment.end >= bottom.y - 4))
      .map((track) => track.x);
    if (boundaries.length < 2) continue;
    boundaries.sort((a, b) => a - b);
    const edgeTolerance = Math.max(12, (right - left) * 0.05);
    if (Math.abs(boundaries[0] - left) > edgeTolerance
      || Math.abs(boundaries[boundaries.length - 1] - right) > edgeTolerance) continue;
    rowIntervals.push({ top: top.y, bottom: bottom.y, left, right, boundaries });
  }

  const regions = [];
  rowIntervals.forEach((row) => {
    const current = regions[regions.length - 1];
    if (current && Math.abs(current.bottom - row.top) <= 4
      && Math.abs(current.left - row.left) <= 18
      && Math.abs(current.right - row.right) <= 18) {
      current.rows.push(row);
      current.bottom = row.bottom;
    } else {
      regions.push({ top: row.top, bottom: row.bottom, left: row.left, right: row.right, rows: [row] });
    }
  });
  return regions.filter((region) => region.rows.length >= 2).map((region) => {
    const anchors = region.rows.flatMap((row) => row.boundaries).sort((a, b) => a - b);
    const mergedAnchors = [];
    anchors.forEach((anchor) => {
      const previous = mergedAnchors[mergedAnchors.length - 1];
      if (previous && anchor - previous.max <= 7) {
        previous.value = (previous.value * previous.count + anchor) / (previous.count + 1);
        previous.count += 1;
        previous.max = anchor;
      } else {
        mergedAnchors.push({ value: anchor, max: anchor, count: 1 });
      }
    });
    return { ...region, anchors: mergedAnchors.map((anchor) => anchor.value) };
  });
}

function positionPdfTextItems(items, viewport) {
  return items
    .filter((item) => typeof item.str === "string" && item.str.trim() && Array.isArray(item.transform))
    .map((item) => {
      const [x, y] = viewport.convertToViewportPoint(item.transform[4], item.transform[5]);
      return {
        text: item.str.replace(/\s+/g, " ").trim(),
        x,
        y,
        width: Math.max(0, Number(item.width) || 0) * viewport.scale,
        fontSize: Math.abs(item.transform[3]) * viewport.scale || 10,
      };
    })
    .filter((item) => Number.isFinite(item.x) && Number.isFinite(item.y))
    .sort((left, right) => left.y - right.y || left.x - right.x);
}

function groupPdfItemsByLine(items) {
  const lines = [];
  items.forEach((item) => {
    const lastLine = lines[lines.length - 1];
    const tolerance = Math.max(2, Math.min(5, item.fontSize * 0.3));
    if (!lastLine || Math.abs(lastLine.y - item.y) > tolerance) {
      lines.push({ y: item.y, fontSize: item.fontSize, items: [item] });
    } else {
      lastLine.items.push(item);
      lastLine.y = (lastLine.y * (lastLine.items.length - 1) + item.y) / lastLine.items.length;
      lastLine.fontSize = Math.max(lastLine.fontSize, item.fontSize);
    }
  });
  return lines;
}

function createDetectedWordTable(region, textItems, consumedItems, { Table, TableRow, TableCell, Paragraph, TextRun, WidthType, BorderStyle }) {
  const border = { style: BorderStyle.SINGLE, size: 4, color: "A6A6A6" };
  const borders = {
    top: border,
    bottom: border,
    left: border,
    right: border,
    insideHorizontal: border,
    insideVertical: border,
  };
  const nearestAnchorIndex = (value) => region.anchors.reduce((bestIndex, anchor, index) => (
    Math.abs(anchor - value) < Math.abs(region.anchors[bestIndex] - value) ? index : bestIndex
  ), 0);

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: region.rows.map((row) => {
      const rowCells = [];
      const boundaries = [...row.boundaries].sort((a, b) => a - b);
      for (let index = 0; index < boundaries.length - 1; index += 1) {
        const left = boundaries[index];
        const right = boundaries[index + 1];
        if (right - left < 2) continue;
        const startColumn = nearestAnchorIndex(left);
        const endColumn = nearestAnchorIndex(right);
        const columnSpan = Math.max(1, endColumn - startColumn);
        const cellItems = textItems.filter((item) => {
          const centerX = item.x + item.width / 2;
          return item.y >= row.top - 3 && item.y <= row.bottom + 3
            && centerX >= left - 2 && centerX <= right + 2;
        });
        cellItems.forEach((item) => consumedItems.add(item));
        const cellLines = groupPdfItemsByLine(cellItems);
        const cellParagraphs = cellLines.map((line) => new Paragraph({
          children: [new TextRun(line.items
            .sort((a, b) => a.x - b.x)
            .map((item) => item.text)
            .join(" "))],
        }));
        rowCells.push(new TableCell({
          ...(columnSpan > 1 ? { columnSpan } : {}),
          children: cellParagraphs.length
            ? cellParagraphs
            : [new Paragraph({ children: [new TextRun("")] })],
        }));
      }
      return new TableRow({ children: rowCells });
    }),
  });
}

async function buildEditablePdfPageBlocks(page, docxTypes) {
  const viewport = page.getViewport({ scale: 1.5 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  try {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Could not create a canvas to inspect PDF table borders.");
    await page.render({ canvasContext: context, viewport }).promise;
    const regions = scanPdfTableRegions(canvas);
    const content = await page.getTextContent();
    const textItems = positionPdfTextItems(content.items, viewport);
    const consumedItems = new Set();
    const blocks = regions.map((region) => ({
      y: region.top,
      element: createDetectedWordTable(region, textItems, consumedItems, docxTypes),
    }));

    groupPdfItemsByLine(textItems.filter((item) => !consumedItems.has(item))).forEach((line) => {
      const orderedItems = line.items.sort((a, b) => a.x - b.x);
      const text = orderedItems.reduce((result, item, index) => (
        `${result}${index ? " " : ""}${item.text}`
      ), "");
      if (text.trim()) {
        blocks.push({
          y: line.y,
          element: new docxTypes.Paragraph({ children: [new docxTypes.TextRun(text)] }),
        });
      }
    });
    return {
      blocks: blocks.sort((left, right) => left.y - right.y),
      hasSelectableText: textItems.length > 0,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function renderPdfPageImage(page) {
  const pageViewport = page.getViewport({ scale: 1 });
  const imageViewport = page.getViewport({ scale: 2 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(imageViewport.width);
  canvas.height = Math.ceil(imageViewport.height);
  try {
    await page.render({ canvasContext: canvas.getContext("2d"), viewport: imageViewport }).promise;
    const imageBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not render a PDF page image.")), "image/png");
    });
    return {
      data: new Uint8Array(await imageBlob.arrayBuffer()),
      pageWidth: Math.round(pageViewport.width * 20),
      pageHeight: Math.round(pageViewport.height * 20),
      displayWidth: Math.max(1, Math.floor(pageViewport.width * (96 / 72) - 1)),
      displayHeight: Math.max(1, Math.floor(pageViewport.height * (96 / 72) - 1)),
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function convertPdfToWord(file, button, status) {
  if (!file || (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf")) {
    status.textContent = "Choose a valid PDF file.";
    return;
  }
  if (file.size > MAX_PDF_BATCH_BYTES) {
    status.textContent = "This PDF exceeds the 50 MB limit. Choose a smaller file.";
    return;
  }

  button.disabled = true;
  let pdf = null;
  try {
    const pdfjs = await loadPdfJs();
    pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const mode = $('input[name="pdfToWordMode"]:checked')?.value || "layout";
    const {
      Document, Paragraph, TextRun, PageBreak, Table, TableRow, TableCell,
      WidthType, BorderStyle, ImageRun, Packer,
    } = await loadDocx();
    const children = [];
    let firstPageSize = null;
    if (mode === "layout") {
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        status.textContent = `Keeping the layout of page ${pageNumber} of ${pdf.numPages}…`;
        const pageImage = await renderPdfPageImage(await pdf.getPage(pageNumber));
        if (pageNumber === 1) firstPageSize = { width: pageImage.pageWidth, height: pageImage.pageHeight };
        children.push(new Paragraph({
          pageBreakBefore: pageNumber > 1,
          spacing: { before: 0, after: 0 },
          children: [new ImageRun({
            data: pageImage.data,
            transformation: { width: pageImage.displayWidth, height: pageImage.displayHeight },
          })],
        }));
      }
    } else {
      const pages = [];
      let hasSelectableText = false;
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        status.textContent = `Extracting text from page ${pageNumber} of ${pdf.numPages} locally…`;
        const page = await pdf.getPage(pageNumber);
        if (pageNumber === 1) {
          const pageViewport = page.getViewport({ scale: 1 });
          firstPageSize = {
            width: Math.round(pageViewport.width * 20),
            height: Math.round(pageViewport.height * 20),
          };
        }
        const pageResult = await buildEditablePdfPageBlocks(page, {
          Table, TableRow, TableCell, Paragraph, TextRun, WidthType, BorderStyle,
        });
        pages.push(pageResult.blocks);
        if (pageResult.hasSelectableText) hasSelectableText = true;
      }
      if (!hasSelectableText) {
        throw new Error("No selectable text found. Choose “Keep PDF layout” for scanned pages.");
      }

      for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
        if (pageIndex > 0) children.push(new Paragraph({ children: [new PageBreak()] }));
        pages[pageIndex].forEach((block) => children.push(block.element));
      }
    }

    status.textContent = "Building the Word document…";
    const section = { children };
    if (firstPageSize) {
      section.properties = {
        page: {
          size: firstPageSize,
          margin: mode === "layout"
            ? { top: 0, right: 0, bottom: 0, left: 0 }
            : { top: 720, right: 720, bottom: 720, left: 720 },
        },
      };
    }
    const document = new Document({
      title: file.name.replace(/\.pdf$/i, ""),
      sections: [section],
    });
    const wordFile = await Packer.toBlob(document);
    downloadFileBlob(wordFile, `${file.name.replace(/\.pdf$/i, "") || "document"}.docx`);
    status.textContent = mode === "layout"
      ? "Layout-preserving Word document downloaded. Each PDF page is an image, so its tables look the same but text is not editable."
      : "Editable Word document downloaded. Detected PDF border grids were rebuilt as Word tables; merged cells and spacing may still differ.";
  } catch (error) {
    console.error(error);
    status.textContent = error.message || "Could not convert this PDF to Word.";
  } finally {
    if (pdf) {
      try {
        await pdf.destroy();
      } catch (error) {
        console.error("Could not release the PDF reader worker.", error);
      }
    }
    button.disabled = !file;
  }
}

function bindFeatureActions(view) {
  const openButton = $('[data-action="open-pdf"]');
  if (openButton) openButton.addEventListener("click", () => {
    pendingOpenView = view === "pages" ? "pages" : null;
    elements.fileInput.click();
  });
  const useCurrentButton = $('[data-action="use-current"]');
  if (useCurrentButton) useCurrentButton.addEventListener("click", preparePageOrganizer);
  const clearButton = $('[data-action="clear-recent"]');
  if (clearButton) clearButton.addEventListener("click", clearRecentFiles);
  if (view === "settings") {
    $("#refreshLocalAiStatus").addEventListener("click", refreshLocalAiStatus);
    refreshLocalAiStatus();
  }
  if (view === "converter") {
    const fileInput = $("#pptxFileInput");
    const convertButton = $("#convertPptxButton");
    const status = $("#converterStatus");
    const fileName = $("#converterFileName");
    const localHost = window.location.protocol === "http:" && ["localhost", "127.0.0.1"].includes(window.location.hostname);
    if (!localHost) {
      fileInput.disabled = true;
      status.textContent = "This converter needs the app opened from its local Node.js server. GitHub Pages and file:// pages cannot run the local converter.";
    }
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      fileName.textContent = file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB` : "No file selected · maximum 50 MB";
      convertButton.disabled = !localHost || !file;
      if (file) status.textContent = "Ready to convert locally. Your original presentation will not be changed.";
    });
    convertButton.addEventListener("click", () => convertPptxFile(fileInput.files?.[0], convertButton, status));
    bindPdfToWordActions();
  }
  if (view === "organizer") {
    renderLibraryResults("");
    $("#librarySearch").addEventListener("input", (event) => renderLibraryResults(event.target.value));
  }
  if (view === "pages") {
    $("#exportOrganizedPdf").addEventListener("click", exportOrganizedPdf);
    $("#organizerGrid").addEventListener("click", handleOrganizerAction);
    if (pdfDoc) preparePageOrganizer();
  }
  if (view === "ocr") bindOcrActions();
  if (view === "merge") bindMergeSplitActions();
  $$(".feature-ai-button").forEach((button) => button.addEventListener("click", () => openAiPanel()));
}

function bindMergeSplitActions() {
  const mergeInput = $("#mergePdfInput");
  mergeInput.addEventListener("change", () => {
    mergePdfFiles = Array.from(mergeInput.files || []);
    renderMergeFileList();
    updateMergeControls();
  });
  $("#mergeFileList").addEventListener("click", handleMergeFileAction);
  $("#mergePdfsButton").addEventListener("click", mergeSelectedPdfs);

  $("#splitPdfInput").addEventListener("change", (event) => loadSplitPdf(event.target.files?.[0]));
  $("#splitPageRanges").addEventListener("input", updateSplitControls);
  $("#extractPdfPagesButton").addEventListener("click", extractSelectedPages);
  renderMergeFileList();
  updateMergeControls();
  if (splitPdfFile && splitPdfPageCount) {
    $("#splitFileName").textContent = `${splitPdfFile.name} · ${(splitPdfFile.size / (1024 * 1024)).toFixed(1)} MB`;
    $("#splitPageRanges").disabled = false;
    $("#splitStatus").textContent = `${splitPdfPageCount} pages found. Enter the pages to include in the new PDF.`;
    updateSplitControls();
  }
}

function renderMergeFileList() {
  const list = $("#mergeFileList");
  if (!list) return;
  list.replaceChildren();
  if (!mergePdfFiles.length) {
    const empty = document.createElement("p");
    empty.className = "muted-message";
    empty.textContent = "No PDFs selected · up to 20 files, 50 MB total.";
    list.append(empty);
    return;
  }

  mergePdfFiles.forEach((file, index) => {
    const row = document.createElement("div");
    row.className = "merge-file-row";
    const name = document.createElement("span");
    name.textContent = `${index + 1}. ${file.name} · ${formatSize(file.size)}`;
    row.append(name);

    const actions = document.createElement("div");
    actions.className = "merge-file-actions";
    [
      { operation: "up", label: `Move ${file.name} up`, text: "↑", disabled: index === 0 },
      { operation: "down", label: `Move ${file.name} down`, text: "↓", disabled: index === mergePdfFiles.length - 1 },
      { operation: "remove", label: `Remove ${file.name}`, text: "×", disabled: false },
    ].forEach((action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.operation = action.operation;
      button.setAttribute("aria-label", action.label);
      button.textContent = action.text;
      button.disabled = action.disabled || mergeInProgress;
      actions.append(button);
    });
    row.append(actions);
    list.append(row);
  });
}

function updateMergeControls(updateMessage = true) {
  const button = $("#mergePdfsButton");
  const input = $("#mergePdfInput");
  const status = $("#mergeStatus");
  if (!button || !input || !status) return;
  const totalBytes = mergePdfFiles.reduce((sum, file) => sum + file.size, 0);
  const valid = mergePdfFiles.length >= 2
    && mergePdfFiles.length <= MAX_MERGE_FILES
    && totalBytes <= MAX_PDF_BATCH_BYTES;
  button.disabled = !valid || mergeInProgress;
  input.disabled = mergeInProgress;
  if (mergeInProgress || !updateMessage) return;
  if (!mergePdfFiles.length) status.textContent = "Select at least two PDFs. Originals are not changed.";
  else if (mergePdfFiles.length < 2) status.textContent = "Select at least one more PDF.";
  else if (mergePdfFiles.length > MAX_MERGE_FILES) status.textContent = `Choose no more than ${MAX_MERGE_FILES} PDFs.`;
  else if (totalBytes > MAX_PDF_BATCH_BYTES) status.textContent = "The selected files exceed the 50 MB total limit.";
  else status.textContent = `${mergePdfFiles.length} PDFs · ${formatSize(totalBytes)} total · use the arrows to arrange before merging.`;
}

function handleMergeFileAction(event) {
  const button = event.target.closest("button[data-operation]");
  if (!button || button.disabled || mergeInProgress) return;
  const rowIndex = Array.from($("#mergeFileList").children).indexOf(button.closest(".merge-file-row"));
  if (rowIndex < 0 || rowIndex >= mergePdfFiles.length) return;
  const operation = button.dataset.operation;
  if (operation === "up" && rowIndex > 0) {
    [mergePdfFiles[rowIndex - 1], mergePdfFiles[rowIndex]] = [mergePdfFiles[rowIndex], mergePdfFiles[rowIndex - 1]];
  } else if (operation === "down" && rowIndex < mergePdfFiles.length - 1) {
    [mergePdfFiles[rowIndex + 1], mergePdfFiles[rowIndex]] = [mergePdfFiles[rowIndex], mergePdfFiles[rowIndex + 1]];
  } else if (operation === "remove") {
    mergePdfFiles.splice(rowIndex, 1);
  } else {
    return;
  }
  renderMergeFileList();
  updateMergeControls();
}

async function mergeSelectedPdfs() {
  if (mergeInProgress || mergePdfFiles.length < 2) return;
  const files = [...mergePdfFiles];
  const button = $("#mergePdfsButton");
  mergeInProgress = true;
  button.disabled = true;
  $("#mergePdfInput").disabled = true;
  renderMergeFileList();
  const status = $("#mergeStatus");
  try {
    const { PDFDocument } = await loadPdfLib();
    const merged = await PDFDocument.create();
    for (let index = 0; index < files.length; index += 1) {
      status.textContent = `Adding PDF ${index + 1} of ${files.length}: ${files[index].name}`;
      const source = await PDFDocument.load(await files[index].arrayBuffer());
      const copiedPages = await merged.copyPages(source, source.getPageIndices());
      copiedPages.forEach((page) => merged.addPage(page));
    }
    const bytes = await merged.save();
    downloadPdfBytes(bytes, "merged-documents.pdf");
    status.textContent = `Merged ${files.length} PDFs. The new copy was downloaded; originals were not changed.`;
  } catch (error) {
    console.error(error);
    status.textContent = `Could not merge PDFs: ${error.message}`;
  } finally {
    const resultMessage = status.textContent;
    mergeInProgress = false;
    if (!status.isConnected) {
      const currentStatus = $("#mergeStatus");
      if (currentStatus) currentStatus.textContent = resultMessage;
    }
    renderMergeFileList();
    updateMergeControls(false);
  }
}

async function loadSplitPdf(file) {
  const generation = ++splitLoadGeneration;
  const input = $("#splitPdfInput");
  const pageRanges = $("#splitPageRanges");
  const extractButton = $("#extractPdfPagesButton");
  const fileName = $("#splitFileName");
  const status = $("#splitStatus");
  if (!input || !pageRanges || !extractButton || !fileName || !status) return;
  splitPdfFile = null;
  splitPdfPageCount = 0;
  pageRanges.value = "";
  pageRanges.disabled = true;
  extractButton.disabled = true;
  fileName.textContent = file ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(1)} MB` : "No PDF selected · maximum 50 MB";
  if (!file) {
    status.textContent = "Choose a PDF to see its page count.";
    return;
  }
  if (!/\.pdf$/i.test(file.name) || file.type && file.type !== "application/pdf") {
    input.value = "";
    fileName.textContent = "No valid PDF selected.";
    status.textContent = "Choose a valid PDF file.";
    return;
  }
  if (file.size > MAX_PDF_BATCH_BYTES) {
    status.textContent = "This PDF exceeds the 50 MB limit.";
    return;
  }

  status.textContent = "Reading PDF page count locally…";
  try {
    const { PDFDocument } = await loadPdfLib();
    const document = await PDFDocument.load(await file.arrayBuffer());
    if (generation !== splitLoadGeneration) return;
    splitPdfFile = file;
    splitPdfPageCount = document.getPageCount();
    pageRanges.disabled = false;
    status.textContent = `${splitPdfPageCount} pages found. Enter the pages to include in the new PDF.`;
    updateSplitControls();
  } catch (error) {
    if (generation !== splitLoadGeneration) return;
    console.error(error);
    status.textContent = `Could not read this PDF: ${error.message}`;
  }
}

function parsePageRanges(value, pageCount) {
  if (!value.trim()) throw new Error("Enter at least one page number or range.");
  const pages = [];
  const seen = new Set();
  for (const part of value.split(",")) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) throw new Error("Use page numbers or ranges like 1-3, 5.");
    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > pageCount) {
      throw new Error(`Page numbers must be between 1 and ${pageCount}; range starts must be before ends.`);
    }
    for (let pageNumber = start; pageNumber <= end; pageNumber += 1) {
      if (seen.has(pageNumber)) throw new Error(`Page ${pageNumber} is listed more than once.`);
      seen.add(pageNumber);
      pages.push(pageNumber - 1);
    }
  }
  return pages;
}

function updateSplitControls(updateMessage = true) {
  const input = $("#splitPageRanges");
  const button = $("#extractPdfPagesButton");
  const status = $("#splitStatus");
  if (!input || !button || !status) return;
  if (!splitPdfFile || !splitPdfPageCount || splitInProgress) {
    button.disabled = true;
    return;
  }
  try {
    const pages = parsePageRanges(input.value, splitPdfPageCount);
    button.disabled = false;
    if (updateMessage) status.textContent = `${pages.length} page${pages.length === 1 ? "" : "s"} selected. The original PDF will stay unchanged.`;
  } catch (error) {
    button.disabled = true;
    if (updateMessage) status.textContent = error.message;
  }
}

async function extractSelectedPages() {
  if (splitInProgress || !splitPdfFile) return;
  const file = splitPdfFile;
  const fileInput = $("#splitPdfInput");
  const rangeInput = $("#splitPageRanges");
  const button = $("#extractPdfPagesButton");
  const status = $("#splitStatus");
  if (!fileInput || !rangeInput || !button || !status) return;
  let pageIndices;
  try {
    pageIndices = parsePageRanges(rangeInput.value, splitPdfPageCount);
  } catch (error) {
    status.textContent = error.message;
    return;
  }

  splitInProgress = true;
  fileInput.disabled = true;
  rangeInput.disabled = true;
  button.disabled = true;
  status.textContent = "Creating a new PDF from the selected pages…";
  try {
    const { PDFDocument } = await loadPdfLib();
    const source = await PDFDocument.load(await file.arrayBuffer());
    const output = await PDFDocument.create();
    const pages = await output.copyPages(source, pageIndices);
    pages.forEach((page) => output.addPage(page));
    const bytes = await output.save();
    downloadPdfBytes(bytes, "extracted-pages.pdf");
    status.textContent = `Downloaded a new PDF with ${pageIndices.length} selected page${pageIndices.length === 1 ? "" : "s"}. Original unchanged.`;
  } catch (error) {
    console.error(error);
    status.textContent = `Could not extract pages: ${error.message}`;
  } finally {
    const resultMessage = status.textContent;
    splitInProgress = false;
    fileInput.disabled = false;
    rangeInput.disabled = !splitPdfPageCount;
    if (!status.isConnected) {
      const currentStatus = $("#splitStatus");
      if (currentStatus) currentStatus.textContent = resultMessage;
    }
    updateSplitControls(false);
  }
}

let tesseractPromise = null;
let ocrPreviewUrl = null;

function bindOcrActions() {
  const imageInput = $("#ocrImageInput");
  imageInput.addEventListener("change", () => {
    const file = imageInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Choose an image file.");
      imageInput.value = "";
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      showToast("Image is too large. Choose an image under 15 MB.");
      imageInput.value = "";
      return;
    }
    if (ocrPreviewUrl) URL.revokeObjectURL(ocrPreviewUrl);
    if (activeAiContext?.type === "ocr") {
      activeAiContext = null;
      updateAiContextUi();
    }
    ocrPreviewUrl = URL.createObjectURL(file);
    $("#ocrPreview").src = ocrPreviewUrl;
    $("#ocrPreviewWrap").hidden = false;
    $("#ocrResultWrap").hidden = true;
    $("#runOcr").disabled = false;
    $("#ocrStatus").textContent = `${file.name} · ${(file.size / 1024).toFixed(0)} KB · processed in this browser`;
  });
  $("#ocrRotation").addEventListener("input", (event) => {
    $("#ocrRotationValue").value = `${event.target.value}°`;
  });
  $("#runOcr").addEventListener("click", runOcr);
  $("#askOcrAi").addEventListener("click", selectOcrTextForAi);
  $("#copyOcrText").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("#ocrResult").value);
      showToast("Recognized text copied.");
    } catch (error) {
      console.error(error);
      showToast("Clipboard access is unavailable in this browser.");
    }
  });
}

async function preprocessOcrImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const radians = (Number($("#ocrRotation").value) * Math.PI) / 180;
  const rotatedWidth = Math.ceil(Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians)));
  const rotatedHeight = Math.ceil(Math.abs(height * Math.cos(radians)) + Math.abs(width * Math.sin(radians)));
  const canvas = document.createElement("canvas");
  canvas.width = rotatedWidth;
  canvas.height = rotatedHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, rotatedWidth, rotatedHeight);
  context.translate(rotatedWidth / 2, rotatedHeight / 2);
  context.rotate(radians);
  context.drawImage(bitmap, -width / 2, -height / 2, width, height);
  bitmap.close();

  if ($("#ocrEnhance").checked) {
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    for (let index = 0; index < image.data.length; index += 4) {
      const luminance = image.data[index] * 0.299 + image.data[index + 1] * 0.587 + image.data[index + 2] * 0.114;
      const contrast = Math.max(0, Math.min(255, (luminance - 128) * 1.45 + 128));
      image.data[index] = contrast;
      image.data[index + 1] = contrast;
      image.data[index + 2] = contrast;
    }
    context.putImageData(image, 0, 0);
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not prepare image for OCR.")), "image/png");
  });
}

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractPromise) return tesseractPromise;
  tesseractPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js";
    script.onload = () => window.Tesseract ? resolve(window.Tesseract) : reject(new Error("OCR library did not initialize."));
    script.onerror = () => {
      tesseractPromise = null;
      reject(new Error("OCR library could not be downloaded. Check your internet connection."));
    };
    document.head.append(script);
  });
  return tesseractPromise;
}

async function runOcr() {
  const file = $("#ocrImageInput").files?.[0];
  if (!file) {
    showToast("Choose an image first.");
    return;
  }
  const button = $("#runOcr");
  if (activeAiContext?.type === "ocr") {
    activeAiContext = null;
    updateAiContextUi();
  }
  button.disabled = true;
  $("#ocrResultWrap").hidden = true;
  $("#ocrStatus").textContent = "Loading OCR engine…";
  let worker = null;
  try {
    const tesseract = await loadTesseract();
    const language = $("#ocrLanguage").value;
    worker = await tesseract.createWorker(language, 1, {
      logger: (progress) => {
        if (progress.status) {
          const percent = typeof progress.progress === "number" ? ` ${Math.round(progress.progress * 100)}%` : "";
          $("#ocrStatus").textContent = `${progress.status}${percent}`;
        }
      },
    });
    await worker.setParameters({ tessedit_pageseg_mode: "6", preserve_interword_spaces: "1" });
    const processedImage = await preprocessOcrImage(file);
    const result = await worker.recognize(processedImage);
    $("#ocrResult").value = result.data.text || "";
    $("#ocrResultWrap").hidden = false;
    $("#ocrStatus").textContent = result.data.text?.trim() ? "OCR complete. Review the result; recognition can be imperfect." : "No text was recognized. Try a clearer, straighter image.";
  } catch (error) {
    console.error(error);
    $("#ocrStatus").textContent = error.message || "OCR could not be completed.";
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch (error) {
        console.error("Could not stop OCR worker cleanly.", error);
      }
    }
    button.disabled = false;
  }
}

async function preparePageOrganizer() {
  if (!pdfDoc || !currentDocument?.file) {
    $("#organizerStatus").textContent = "Choose a PDF to arrange its pages.";
    pendingOpenView = "pages";
    elements.fileInput.click();
    return;
  }
  try {
    organizerSource = currentDocument.file;
    organizerOrder = Array.from({ length: pdfDoc.numPages }, (_, index) => index);
    organizerRotations = {};
    const metadata = await pdfDoc.getMetadata();
    $("#metadataTitle").value = metadata.info.Title || "";
    $("#metadataAuthor").value = metadata.info.Author || "";
    $("#metadataSubject").value = metadata.info.Subject || "";
    $("#organizerStatus").textContent = `${pdfDoc.numPages} page${pdfDoc.numPages === 1 ? "" : "s"} · ${currentDocument.name}`;
    $("#exportOrganizedPdf").disabled = false;
    await renderOrganizerGrid();
  } catch (error) {
    console.error(error);
    showToast("Could not prepare this PDF for page management.");
  }
}

async function renderOrganizerGrid() {
  const grid = $("#organizerGrid");
  if (!grid || !pdfDoc) return;
  grid.replaceChildren();
  for (let position = 0; position < organizerOrder.length; position += 1) {
    const sourceIndex = organizerOrder[position];
    const page = await pdfDoc.getPage(sourceIndex + 1);
    const viewport = page.getViewport({ scale: Math.min(0.2, 120 / page.getViewport({ scale: 1 }).width) });
    const card = document.createElement("article");
    card.className = "organizer-page";
    card.dataset.position = String(position);
    card.dataset.sourcePage = String(sourceIndex);

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;

    const label = document.createElement("strong");
    label.textContent = `Page ${position + 1} · Original ${sourceIndex + 1}`;
    const controls = document.createElement("div");
    controls.className = "organizer-page-controls";
    controls.innerHTML = `<button type="button" data-op="up" aria-label="Move page up" ${position === 0 ? "disabled" : ""}>↑</button><button type="button" data-op="down" aria-label="Move page down" ${position === organizerOrder.length - 1 ? "disabled" : ""}>↓</button><button type="button" data-op="rotate" aria-label="Rotate page">↻</button><button type="button" data-op="delete" aria-label="Delete page" ${organizerOrder.length === 1 ? "disabled" : ""}>×</button>`;
    card.append(canvas, label, controls);
    grid.append(card);
  }
}

async function handleOrganizerAction(event) {
  const button = event.target.closest("button[data-op]");
  if (!button || button.disabled) return;
  const card = button.closest(".organizer-page");
  const position = Number(card.dataset.position);
  const sourceIndex = Number(card.dataset.sourcePage);
  const operation = button.dataset.op;

  if (operation === "up" && position > 0) {
    [organizerOrder[position - 1], organizerOrder[position]] = [organizerOrder[position], organizerOrder[position - 1]];
  } else if (operation === "down" && position < organizerOrder.length - 1) {
    [organizerOrder[position + 1], organizerOrder[position]] = [organizerOrder[position], organizerOrder[position + 1]];
  } else if (operation === "rotate") {
    organizerRotations[sourceIndex] = ((organizerRotations[sourceIndex] || 0) + 90) % 360;
  } else if (operation === "delete") {
    if (!confirm(`Remove original page ${sourceIndex + 1} from the exported copy?`)) return;
    organizerOrder.splice(position, 1);
  }
  await renderOrganizerGrid();
  $("#organizerStatus").textContent = `${organizerOrder.length} page${organizerOrder.length === 1 ? "" : "s"} · changes are not applied until you export.`;
}

async function loadPdfLib() {
  if (!pdfLibPromise) {
    pdfLibPromise = import("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm")
      .catch((error) => {
        pdfLibPromise = null;
        throw new Error(`PDF editing library could not be loaded. Check your internet connection. ${error.message}`);
      });
  }
  return pdfLibPromise;
}

function downloadFileBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadPdfBytes(bytes, filename) {
  downloadFileBlob(new Blob([bytes], { type: "application/pdf" }), filename);
}

async function exportOrganizedPdf() {
  if (!organizerSource || !organizerOrder.length) {
    showToast("Open a PDF with at least one page first.");
    return;
  }
  const button = $("#exportOrganizedPdf");
  button.disabled = true;
  button.textContent = "Preparing…";
  try {
    const { PDFDocument, degrees } = await loadPdfLib();
    const source = await PDFDocument.load(await organizerSource.arrayBuffer());
    const output = await PDFDocument.create();
    const copiedPages = await output.copyPages(source, organizerOrder);
    copiedPages.forEach((page, index) => {
      const sourceIndex = organizerOrder[index];
      const originalRotation = source.getPage(sourceIndex).getRotation().angle;
      page.setRotation(degrees((originalRotation + (organizerRotations[sourceIndex] || 0)) % 360));
      output.addPage(page);
    });

    const title = $("#metadataTitle").value.trim();
    const author = $("#metadataAuthor").value.trim();
    const subject = $("#metadataSubject").value.trim();
    if (title) output.setTitle(title);
    if (author) output.setAuthor(author);
    if (subject) output.setSubject(subject);
    const bytes = await output.save();
    downloadPdfBytes(bytes, `${organizerSource.name.replace(/\.pdf$/i, "")}-organized.pdf`);
    showToast("New organized PDF downloaded. Original file was not changed.");
  } catch (error) {
    console.error(error);
    showToast(`Could not export PDF: ${error.message}`);
  } finally {
    button.disabled = false;
    button.textContent = "↓ Export new PDF";
  }
}

async function renderLibraryResults(query) {
  const entries = readRecent();
  const normalized = query.trim().toLocaleLowerCase();
  const matches = entries.filter((entry) => entry.name.toLocaleLowerCase().includes(normalized));
  const target = $("#libraryResults");
  if (!matches.length) {
    target.innerHTML = `<p class="muted-message">${entries.length ? "No matching recent PDFs." : "No recent PDFs yet. Open a PDF to add it here."}</p>`;
    return;
  }
  target.innerHTML = matches.map((entry) => `<button class="library-result" type="button" data-id="${escapeHtml(entry.id)}"><span class="pdf-badge">PDF</span><span><strong>${escapeHtml(entry.name)}</strong><small>${formatSize(entry.size)}</small></span><b>Open →</b></button>`).join("");
  $$(".library-result").forEach((button) => button.addEventListener("click", () => reopenDocument(button.dataset.id)));
}

async function openPdf(file, existingId = null) {
  if (!file || (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf")) {
    pendingOpenView = null;
    showToast("Choose a valid PDF file.");
    return;
  }

  const targetView = pendingOpenView;
  pendingOpenView = null;
  showToast("Opening PDF…");
  try {
    const pdf = await loadPdfJs();
    const bytes = await file.arrayBuffer();
    const loadedPdf = await pdf.getDocument({ data: bytes }).promise;
    let id = existingId;
    if (!id) {
      try {
        id = await saveDocument(file);
      } catch (error) {
        console.error(error);
        showToast("PDF opened, but could not be saved to recent files.");
      }
    }

    pdfDoc = loadedPdf;
    pdfTextCache = { documentId: null, pages: null };
    currentDocument = { id, name: file.name, size: file.size, file };
    currentPage = 1;
    zoom = 1;
    rotation = 0;
    $("#readerFileName").textContent = file.name;
    $("#pageCount").textContent = `of ${pdfDoc.numPages}`;
    $("#pageNumber").value = "1";
    $("#zoomLabel").textContent = "100%";
    $("#pdfEmpty").hidden = true;
    $("#pdfPages").hidden = false;
    await renderDocumentPages();
    await renderOutline();
    renderBookmarks();
    addRecent({ id, name: file.name, size: file.size });
    renderRecentFiles();
    setView("reader");
    if (targetView === "pages") {
      setView("pages");
      await preparePageOrganizer();
    }
    showToast("PDF ready.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "Could not read this PDF.");
  }
}

async function reopenDocument(id) {
  try {
    const saved = await getDocument(id);
    if (!saved?.blob) {
      showToast("The saved PDF is unavailable. Please open it again from your device.");
      return;
    }
    await openPdf(new File([saved.blob], saved.name, { type: "application/pdf", lastModified: saved.lastOpened }), id);
  } catch (error) {
    console.error(error);
    showToast(error.message || "Could not reopen the saved PDF.");
  }
}

async function renderDocumentPages() {
  const generation = ++renderGeneration;
  if (pageObserver) pageObserver.disconnect();
  $("#pdfPages").replaceChildren();
  $("#thumbnails").replaceChildren();
  const pageTotal = pdfDoc.numPages;

  pageObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const wrapper = entry.target;
      const page = Number(wrapper.dataset.page);
      renderPageCanvas(wrapper, page, generation);
      if (entry.intersectionRatio > 0.15) {
        currentPage = page;
        $("#pageNumber").value = String(page);
        $$(".pdf-page").forEach((item) => item.classList.toggle("is-current", Number(item.dataset.page) === page));
        updateSelectedThumbnail();
      }
    });
  }, { root: $("#pdfStage"), rootMargin: "700px 0px", threshold: [0, 0.15] });

  for (let number = 1; number <= pageTotal; number += 1) {
    if (generation !== renderGeneration) return;
    const page = await pdfDoc.getPage(number);
    const viewport = page.getViewport({ scale: zoom, rotation });
    const wrapper = document.createElement("article");
    wrapper.className = "pdf-page";
    wrapper.dataset.page = String(number);
    wrapper.classList.toggle("is-current", number === currentPage);
    wrapper.style.width = `${Math.ceil(viewport.width)}px`;
    wrapper.style.height = `${Math.ceil(viewport.height)}px`;
    const canvas = document.createElement("canvas");
    canvas.className = "page-canvas";
    wrapper.append(canvas);
    $("#pdfPages").append(wrapper);
    pageObserver.observe(wrapper);
    createThumbnail(page, number);
  }
  updateSelectedThumbnail();
  await renderPageCanvas($("#pdfPages .pdf-page"), currentPage, generation);
}

async function renderPageCanvas(wrapper, pageNumber, generation) {
  if (!wrapper || generation !== renderGeneration || wrapper.dataset.rendered === "true" || wrapper._rendering) return;
  wrapper._rendering = true;
  try {
    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: zoom, rotation });
    const canvas = wrapper.querySelector("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    const outputScale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.ceil(viewport.width * outputScale);
    canvas.height = Math.ceil(viewport.height * outputScale);
    canvas.style.width = `${Math.ceil(viewport.width)}px`;
    canvas.style.height = `${Math.ceil(viewport.height)}px`;
    await page.render({
      canvasContext: context,
      viewport,
      transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null,
    }).promise;
    if (generation === renderGeneration) wrapper.dataset.rendered = "true";
  } catch (error) {
    if (error?.name !== "RenderingCancelledException") {
      console.error(error);
      showToast("A PDF page could not be rendered.");
    }
  } finally {
    wrapper._rendering = false;
  }
}

function createThumbnail(page, number) {
  const viewport = page.getViewport({ scale: Math.min(0.16, 86 / page.getViewport({ scale: 1 }).width) });
  const button = document.createElement("button");
  button.type = "button";
  button.className = "thumbnail-button";
  button.dataset.page = String(number);
  button.setAttribute("aria-label", `Go to page ${number}`);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  button.append(canvas);
  const label = document.createElement("span");
  label.textContent = String(number);
  button.append(label);
  button.addEventListener("click", () => scrollToPage(number));
  $("#thumbnails").append(button);
  page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise.catch((error) => console.error("Thumbnail render failed", error));
}

function updateSelectedThumbnail() {
  $$(".thumbnail-button").forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.page) === currentPage);
  });
}

function scrollToPage(number, smooth = true) {
  if (!pdfDoc) return;
  currentPage = Math.min(pdfDoc.numPages, Math.max(1, Number(number) || 1));
  $("#pageNumber").value = String(currentPage);
  const target = $(`#pdfPages .pdf-page[data-page="${currentPage}"]`);
  $$(".pdf-page").forEach((item) => item.classList.toggle("is-current", Number(item.dataset.page) === currentPage));
  target?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  renderPageCanvas(target, currentPage, renderGeneration);
  updateSelectedThumbnail();
}

function adjustZoom(amount) {
  if (!pdfDoc) return;
  zoom = Math.min(3, Math.max(0.5, Math.round((zoom + amount) * 100) / 100));
  $("#zoomLabel").textContent = `${Math.round(zoom * 100)}%`;
  renderDocumentPages();
}

async function searchPdf(query) {
  const value = query.trim().toLocaleLowerCase();
  const count = $("#findCount");
  if (!pdfDoc || !value) {
    count.textContent = "";
    return;
  }
  count.textContent = "…";
  const matches = [];
  for (let number = 1; number <= pdfDoc.numPages; number += 1) {
    const page = await pdfDoc.getPage(number);
    const text = (await page.getTextContent()).items.map((item) => item.str || "").join(" ").toLocaleLowerCase();
    if (text.includes(value)) matches.push(number);
  }
  count.textContent = matches.length ? `${matches.length} page${matches.length === 1 ? "" : "s"}` : "No matches";
  if (matches.length) scrollToPage(matches[0]);
}

async function renderOutline() {
  const list = $("#outlineList");
  list.replaceChildren();
  const outline = await pdfDoc.getOutline();
  if (!outline?.length) {
    list.innerHTML = `<p class="muted-message">This PDF has no outline.</p>`;
    return;
  }
  const addItems = (items, parent) => {
    items.forEach((item) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "outline-item";
      button.textContent = item.title || "Untitled section";
      button.addEventListener("click", async () => {
        try {
          const destination = typeof item.dest === "string" ? await pdfDoc.getDestination(item.dest) : item.dest;
          if (!destination) return;
          const pageIndex = await pdfDoc.getPageIndex(destination[0]);
          scrollToPage(pageIndex + 1);
        } catch (error) {
          console.error(error);
          showToast("Could not open that outline destination.");
        }
      });
      parent.append(button);
      if (item.items?.length) {
        const nested = document.createElement("div");
        nested.className = "outline-nested";
        addItems(item.items, nested);
        parent.append(nested);
      }
    });
  };
  addItems(outline, list);
}

function getBookmarks() {
  try {
    return JSON.parse(localStorage.getItem(BOOKMARK_KEY) || "{}");
  } catch (error) {
    console.error(error);
    return {};
  }
}

function toggleBookmark() {
  if (!currentDocument?.id) {
    showToast("Open a PDF saved in this browser before bookmarking.");
    return;
  }
  const all = getBookmarks();
  const pages = all[currentDocument.id] || [];
  all[currentDocument.id] = pages.includes(currentPage) ? pages.filter((page) => page !== currentPage) : [...pages, currentPage].sort((a, b) => a - b);
  localStorage.setItem(BOOKMARK_KEY, JSON.stringify(all));
  renderBookmarks();
  updateBookmarkButton();
}

function renderBookmarks() {
  const pages = currentDocument?.id ? getBookmarks()[currentDocument.id] || [] : [];
  const list = $("#bookmarkList");
  if (!pages.length) {
    list.innerHTML = `<p class="muted-message">No saved pages in this PDF yet.</p>`;
    updateBookmarkButton();
    return;
  }
  list.innerHTML = pages.map((page) => `<button class="outline-item" type="button" data-page="${page}">☆ Page ${page}</button>`).join("");
  $$("#bookmarkList [data-page]").forEach((button) => button.addEventListener("click", () => scrollToPage(button.dataset.page)));
  updateBookmarkButton();
}

function updateBookmarkButton() {
  const pages = currentDocument?.id ? getBookmarks()[currentDocument.id] || [] : [];
  const saved = pages.includes(currentPage);
  $("#bookmarkButton").textContent = saved ? "★ Saved" : "☆ Bookmark";
  $("#bookmarkButton").classList.toggle("selected", saved);
}

async function readPageAloud() {
  if (!pdfDoc || !window.speechSynthesis) {
    showToast("Text-to-speech is not available in this browser.");
    return;
  }
  try {
    const page = await pdfDoc.getPage(currentPage);
    const text = (await page.getTextContent()).items.map((item) => item.str || "").join(" ");
    if (!text.trim()) {
      showToast("No selectable text found on this page. OCR is a planned feature.");
      return;
    }
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  } catch (error) {
    console.error(error);
    showToast("Could not read text from this page.");
  }
}

function addRecent(entry) {
  if (!entry.id) return;
  const entries = readRecent().filter((item) => item.id !== entry.id);
  entries.unshift({ ...entry, lastOpened: Date.now() });
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(entries.slice(0, 20)));
  } catch (error) {
    console.error(error);
    showToast("Could not update the recent files list.");
  }
}

function readRecent() {
  try {
    const entries = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(entries) ? entries : [];
  } catch (error) {
    console.error(error);
    return [];
  }
}

function renderRecentFiles() {
  const entries = readRecent().slice(0, 6);
  if (!entries.length) return;
  elements.recentFiles.innerHTML = entries.map((entry) => `<button class="recent-file" type="button" data-id="${escapeHtml(entry.id)}"><span class="pdf-badge">PDF</span><span class="recent-file-info"><strong>${escapeHtml(entry.name)}</strong><small>${formatSize(entry.size)} · ${formatDate(entry.lastOpened)}</small></span><b>Open →</b></button>`).join("");
  $$(".recent-file").forEach((button) => button.addEventListener("click", () => reopenDocument(button.dataset.id)));
}

async function clearRecentFiles() {
  if (!confirm("Clear the recent list and locally saved PDF copies from this browser? Original files on your device will not be deleted.")) return;
  try {
    localStorage.removeItem(RECENT_KEY);
    localStorage.removeItem(BOOKMARK_KEY);
    elements.recentFiles.innerHTML = `<div class="empty-library"><span class="empty-file-icon">▤</span><strong>Your documents will appear here</strong><p>Open a PDF to start reading. Recent files are saved in this browser.</p></div>`;
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const request = db.transaction(DB_STORE, "readwrite").objectStore(DB_STORE).clear();
      request.onsuccess = resolve;
      request.onerror = () => reject(request.error || new Error("Could not clear local documents."));
    });
    showToast("Recent documents cleared from this browser.");
    setView("dashboard");
  } catch (error) {
    console.error(error);
    showToast("Could not clear recent documents.");
  }
}

function formatSize(bytes) {
  if (!bytes) return "0 KB";
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(timestamp) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(timestamp));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  }[char]));
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("show"), 2800);
}

function openAiPanel(prompt = "") {
  elements.aiPanel.classList.add("open");
  elements.aiPanel.setAttribute("aria-hidden", "false");
  updateAiContextUi();
  if (prompt) {
    $("#sideAiInput").value = prompt;
    $("#sideAiInput").focus();
  }
}

function updateAiContextUi() {
  const label = $("#aiContext");
  const clearButton = $("#clearAiContext");
  if (!label || !clearButton) return;
  if (activeAiContext) {
    const truncated = activeAiContext.type === "ocr"
      && activeAiContext.text.length > MAX_AI_CONTEXT_CHARS - OCR_CONTEXT_PREFIX.length;
    label.textContent = `${activeAiContext.label}${truncated ? " · first 4,987 characters" : ""}`;
    clearButton.hidden = false;
  } else {
    label.textContent = currentDocument ? `Current PDF: ${currentDocument.name}` : "Document support";
    clearButton.hidden = true;
  }
}

function selectOcrTextForAi() {
  const text = $("#ocrResult").value.trim();
  if (!text) {
    showToast("Run OCR first to get text for the assistant.");
    return;
  }
  activeAiContext = { type: "ocr", label: "OCR text selected", text };
  updateAiContextUi();
  openAiPanel();
  $("#sideAiInput").focus();
}

function closeAiPanel() {
  elements.aiPanel.classList.remove("open");
  elements.aiPanel.setAttribute("aria-hidden", "true");
}

async function extractPdfPagesText() {
  const documentId = currentDocument?.id || currentDocument?.name;
  if (!pdfDoc || !documentId) return [];
  if (pdfTextCache.documentId === documentId && pdfTextCache.pages) return pdfTextCache.pages;

  const pages = [];
  for (let number = 1; number <= pdfDoc.numPages; number += 1) {
    const page = await pdfDoc.getPage(number);
    const content = await page.getTextContent();
    pages.push({
      number,
      text: content.items.map((item) => item.str || "").join(" ").replace(/\s+/g, " ").trim(),
    });
  }
  pdfTextCache = { documentId, pages };
  return pages;
}

function retrieveRelevantPages(question, pages) {
  const terms = question.toLocaleLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [];
  const uniqueTerms = [...new Set(terms)];
  const ranked = pages.map((page) => {
    const text = page.text.toLocaleLowerCase();
    const score = uniqueTerms.reduce((total, term) => total + (text.includes(term) ? 1 : 0), 0);
    return { ...page, score };
  }).filter((page) => page.score > 0);
  const selected = (ranked.length ? ranked.sort((a, b) => b.score - a.score) : pages)
    .slice(0, 5)
    .sort((a, b) => a.number - b.number);
  let remaining = 5000;
  return selected.map((page) => {
    const text = page.text.slice(0, Math.min(1800, remaining));
    remaining -= text.length;
    return text ? `[Page ${page.number}]\n${text}` : "";
  }).filter(Boolean).join("\n\n");
}

function appendChatMessage(role, text) {
  const message = document.createElement("div");
  message.className = `chat-message ${role}`;
  message.textContent = text;
  elements.chatThread.append(message);
  elements.chatThread.scrollTop = elements.chatThread.scrollHeight;
  return message;
}

async function refreshLocalAiStatus() {
  const status = $("#localAiStatus");
  if (!status) return;
  status.textContent = "Checking…";
  status.classList.remove("ready");
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    const state = await response.json();
    if (state.installed) {
      status.textContent = `${state.model} · ready`;
      status.classList.add("ready");
    } else if (state.running) {
      status.textContent = "Model not installed";
    } else {
      status.textContent = "Local server or Ollama is offline";
    }
  } catch (error) {
    console.error(error);
    status.textContent = "Start app with node server.js";
  }
}

async function submitAi(prompt) {
  const question = prompt.trim();
  if (!question) return;
  appendChatMessage("user", question);
  $("#sideAiInput").value = "";
  $("#dashboardAiInput").value = "";
  const answer = appendChatMessage("assistant", "Checking the local AI and reading relevant PDF text on this device…");
  const sendButtons = [$("#sideAiForm button"), $("#dashboardAiForm button")];
  sendButtons.forEach((button) => { button.disabled = true; });
  try {
    let context = "";
    if (activeAiContext?.type === "ocr") {
      answer.textContent = "Using the selected OCR text on this device…";
      context = `${OCR_CONTEXT_PREFIX}${activeAiContext.text.slice(0, MAX_AI_CONTEXT_CHARS - OCR_CONTEXT_PREFIX.length)}`;
    } else if (pdfDoc) {
      answer.textContent = "Finding relevant pages locally…";
      const pages = await extractPdfPagesText();
      if (!pages.some((page) => page.text)) {
        throw new Error("This PDF has no selectable text. Run OCR first, then ask about its contents.");
      }
      context = retrieveRelevantPages(question, pages);
    }
    answer.textContent = "Waiting for the local model…";
    const response = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, context }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || `Local AI request failed (${response.status}).`);
    answer.textContent = result.answer;
  } catch (error) {
    console.error(error);
    answer.textContent = error.message.includes("Failed to fetch")
      ? "Local AI server is unavailable. Open the app with `node server.js` and make sure Ollama is running."
      : error.message;
  } finally {
    sendButtons.forEach((button) => { button.disabled = false; });
    elements.chatThread.scrollTop = elements.chatThread.scrollHeight;
  }
}

$$("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
$$(".ai-trigger").forEach((button) => button.addEventListener("click", () => openAiPanel()));
$("#closeAi").addEventListener("click", closeAiPanel);
$("#clearAiContext").addEventListener("click", () => {
  activeAiContext = null;
  updateAiContextUi();
});
$("#openPdfButton").addEventListener("click", () => { pendingOpenView = null; elements.fileInput.click(); });
$("#quickOpen").addEventListener("click", () => { pendingOpenView = null; elements.fileInput.click(); });
$("#browseFiles").addEventListener("click", () => { pendingOpenView = null; elements.fileInput.click(); });
$("#readerOpen").addEventListener("click", () => { pendingOpenView = null; elements.fileInput.click(); });
elements.fileInput.addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (file) openPdf(file);
  event.target.value = "";
});
elements.fileInput.addEventListener("cancel", () => { pendingOpenView = null; });
$("#menuButton").addEventListener("click", () => elements.sidebar.classList.toggle("open"));
$("#prevPage").addEventListener("click", () => scrollToPage(currentPage - 1));
$("#nextPage").addEventListener("click", () => scrollToPage(currentPage + 1));
$("#pageNumber").addEventListener("change", () => scrollToPage($("#pageNumber").value));
$("#zoomOut").addEventListener("click", () => adjustZoom(-0.15));
$("#zoomIn").addEventListener("click", () => adjustZoom(0.15));
$("#fitWidth").addEventListener("click", async () => {
  if (!pdfDoc) return;
  const page = await pdfDoc.getPage(currentPage);
  const baseWidth = page.getViewport({ scale: 1, rotation }).width;
  zoom = Math.min(3, Math.max(0.5, ($("#pdfStage").clientWidth - 80) / baseWidth));
  $("#zoomLabel").textContent = `${Math.round(zoom * 100)}%`;
  renderDocumentPages();
});
$("#rotatePage").addEventListener("click", () => {
  if (!pdfDoc) return;
  rotation = (rotation + 90) % 360;
  renderDocumentPages();
});
$("#nightMode").addEventListener("click", () => {
  const enabled = elements.pdfStage.classList.toggle("night-mode");
  $("#nightMode").classList.toggle("active", enabled);
});
$("#scrollMode").addEventListener("click", () => {
  continuousScrolling = !continuousScrolling;
  $("#scrollMode").classList.toggle("active", continuousScrolling);
  $("#scrollMode").setAttribute("aria-pressed", String(continuousScrolling));
  $("#pdfPages").classList.toggle("single-page-mode", !continuousScrolling);
  $$(".pdf-page").forEach((item) => item.classList.toggle("is-current", Number(item.dataset.page) === currentPage));
  if (continuousScrolling) scrollToPage(currentPage, false);
  showToast(continuousScrolling ? "Continuous scroll is on." : "Single-page view is on.");
});
$("#readAloud").addEventListener("click", readPageAloud);
$("#bookmarkButton").addEventListener("click", toggleBookmark);
$("#downloadPdf").addEventListener("click", () => {
  if (!currentDocument?.file) {
    showToast("Open the PDF from your device to download it.");
    return;
  }
  const url = URL.createObjectURL(currentDocument.file);
  const link = document.createElement("a");
  link.href = url;
  link.download = currentDocument.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("#findForm").addEventListener("submit", (event) => {
  event.preventDefault();
  searchPdf($("#findInput").value);
});
$("#outlineToggle").addEventListener("click", () => {
  $(".side-tab[data-panel='outline']").click();
});
$$(".side-tab").forEach((button) => {
  button.addEventListener("click", () => {
    $$(".side-tab").forEach((tab) => tab.classList.toggle("active", tab === button));
    $("#thumbnails").hidden = button.dataset.panel !== "thumbnails";
    $("#outlineList").hidden = button.dataset.panel !== "outline";
    $("#bookmarkList").hidden = button.dataset.panel !== "bookmarks";
  });
});
$("#sideAiForm").addEventListener("submit", (event) => {
  event.preventDefault();
  submitAi($("#sideAiInput").value);
});
$("#dashboardAiForm").addEventListener("submit", (event) => {
  event.preventDefault();
  openAiPanel($("#dashboardAiInput").value);
  submitAi($("#dashboardAiInput").value);
});
$$("[data-prompt]").forEach((button) => button.addEventListener("click", () => openAiPanel(button.dataset.prompt)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeAiPanel();
    elements.sidebar.classList.remove("open");
  }
  if (currentView === "reader" && pdfDoc && !event.target.matches("input, textarea")) {
    if (event.key === "ArrowRight") scrollToPage(currentPage + 1);
    if (event.key === "ArrowLeft") scrollToPage(currentPage - 1);
  }
});

renderRecentFiles();
