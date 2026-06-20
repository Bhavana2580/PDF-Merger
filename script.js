/**
 * PDF Merger — script.js
 * Uses PDF-Lib (loaded via CDN) to merge PDFs entirely in the browser.
 */

/* ══════════════════════════════════════════
   State
══════════════════════════════════════════ */
let pdfFiles = [];   // Array of { file: File, name: string, size: number }

/* ══════════════════════════════════════════
   Drag-to-Reorder State
══════════════════════════════════════════ */
let dragSrcIndex = null;   // index of item being dragged
let isDraggingItem = false; // true while a list-item drag is in progress

/* ══════════════════════════════════════════
   DOM References
══════════════════════════════════════════ */
const dropzone        = document.getElementById('dropzone');
const fileInput       = document.getElementById('file-input');
const fileList        = document.getElementById('file-list');
const fileListSection = document.getElementById('file-list-section');
const btnMerge        = document.getElementById('btn-merge');
const btnClearAll     = document.getElementById('btn-clear-all');
const mergeBadge      = document.getElementById('merge-badge');
const progressWrap    = document.getElementById('progress-wrap');
const progressBar     = document.getElementById('progress-bar');
const progressLabel   = document.getElementById('progress-label');
const downloadCard    = document.getElementById('download-card');
const btnDownload     = document.getElementById('btn-download');
const downloadMeta    = document.getElementById('download-meta');
const btnThemeToggle  = document.getElementById('btn-theme-toggle');
const themeLabel      = document.getElementById('theme-label');

// Stats
const statFiles       = document.getElementById('stat-files');
const statPages       = document.getElementById('stat-pages');
const statSize        = document.getElementById('stat-size');

/* ══════════════════════════════════════════
   Toast Notification System
══════════════════════════════════════════ */
const toastContainer = createToastContainer();

function createToastContainer() {
  const el = document.createElement('div');
  el.className = 'toast-container';
  el.id = 'toast-container';
  document.body.appendChild(el);
  return el;
}

function showToast(message, type = 'info', duration = 3500) {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(40px)';
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

/* ══════════════════════════════════════════
   Format Helpers
══════════════════════════════════════════ */
function formatBytes(bytes) {
  if (bytes < 1024)        return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

/* ══════════════════════════════════════════
   UI Update — Stats Bar
══════════════════════════════════════════ */
function updateStats() {
  const count = pdfFiles.length;
  const totalBytes = pdfFiles.reduce((acc, f) => acc + f.size, 0);

  statFiles.textContent = count;
  statSize.textContent  = count > 0 ? formatBytes(totalBytes) : '0 KB';

  // Pages stat is set async after merge; here we just show em-dash when not known
  if (count === 0) statPages.textContent = '—';
}

/* ══════════════════════════════════════════
   UI Update — File List
══════════════════════════════════════════ */
function renderFileList() {
  fileList.innerHTML = '';

  pdfFiles.forEach((item, index) => {
    const li = document.createElement('li');
    li.className = 'file-item';
    li.dataset.index = index;
    li.draggable = true;

    li.innerHTML = `
      <div class="drag-handle" title="Drag to reorder" aria-label="Drag to reorder">
        <svg viewBox="0 0 20 20" fill="currentColor" width="18" height="18">
          <circle cx="7" cy="5"  r="1.5"/><circle cx="13" cy="5"  r="1.5"/>
          <circle cx="7" cy="10" r="1.5"/><circle cx="13" cy="10" r="1.5"/>
          <circle cx="7" cy="15" r="1.5"/><circle cx="13" cy="15" r="1.5"/>
        </svg>
      </div>
      <div class="file-order">${index + 1}</div>
      <div class="file-icon">PDF</div>
      <div class="file-details">
        <span class="file-name" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</span>
        <span class="file-size">${formatBytes(item.size)}</span>
      </div>
      <button class="btn-remove" data-index="${index}" title="Remove ${escapeHtml(item.name)}" aria-label="Remove ${escapeHtml(item.name)}">
        ✕
      </button>
    `;

    // ── Drag-to-Reorder events ──
    li.addEventListener('dragstart', onDragStart);
    li.addEventListener('dragenter', onDragEnter);
    li.addEventListener('dragover',  onDragOver);
    li.addEventListener('dragleave', onDragLeave);
    li.addEventListener('drop',      onDrop);
    li.addEventListener('dragend',   onDragEnd);

    fileList.appendChild(li);
  });

  // Show/hide section
  if (pdfFiles.length > 0) {
    fileListSection.classList.add('visible');
  } else {
    fileListSection.classList.remove('visible');
  }

  // Merge button state
  const hasFiles = pdfFiles.length >= 1;
  btnMerge.disabled = !hasFiles;
  mergeBadge.textContent = pdfFiles.length;

  updateStats();
}

/* ══════════════════════════════════════════
   Drag-to-Reorder Handlers
══════════════════════════════════════════ */
function onDragStart(e) {
  isDraggingItem = true;
  dragSrcIndex   = parseInt(this.dataset.index, 10);
  this.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  // Store index so drop knows the source
  e.dataTransfer.setData('text/plain', dragSrcIndex);
}

function onDragEnter(e) {
  e.preventDefault();
  if (this.dataset.index !== String(dragSrcIndex)) {
    this.classList.add('drag-over-item');
  }
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function onDragLeave(e) {
  // Only remove highlight when truly leaving the item
  if (!this.contains(e.relatedTarget)) {
    this.classList.remove('drag-over-item');
  }
}

function onDrop(e) {
  e.preventDefault();
  e.stopPropagation(); // prevent page-level drop handler
  const destIndex = parseInt(this.dataset.index, 10);
  this.classList.remove('drag-over-item');

  if (dragSrcIndex === null || dragSrcIndex === destIndex) return;

  // Reorder pdfFiles array
  const moved = pdfFiles.splice(dragSrcIndex, 1)[0];
  pdfFiles.splice(destIndex, 0, moved);

  dragSrcIndex = null;
  renderFileList();
  hideDownload();
  showToast('✦ Order updated', 'info', 1800);
}

function onDragEnd() {
  isDraggingItem = false;
  dragSrcIndex   = null;
  // Clean up any lingering state classes
  document.querySelectorAll('.file-item').forEach(el => {
    el.classList.remove('dragging', 'drag-over-item');
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ══════════════════════════════════════════
   Add Files
══════════════════════════════════════════ */
function addFiles(filesList) {
  const incoming = Array.from(filesList);
  let added = 0;
  let skipped = 0;

  incoming.forEach(file => {
    // Only PDFs
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      skipped++;
      return;
    }
    // Avoid duplicates by name+size
    const isDupe = pdfFiles.some(f => f.name === file.name && f.size === file.size);
    if (isDupe) {
      skipped++;
      return;
    }
    pdfFiles.push({ file, name: file.name, size: file.size });
    added++;
  });

  if (added > 0) {
    renderFileList();
    // Hide previous download card when new files are added
    hideDownload();
    showToast(`✔ ${added} file${added > 1 ? 's' : ''} added`, 'success');
  }
  if (skipped > 0) {
    showToast(`⚠ ${skipped} file${skipped > 1 ? 's' : ''} skipped (duplicate or not a PDF)`, 'error');
  }
}

/* ══════════════════════════════════════════
   Remove File
══════════════════════════════════════════ */
function removeFile(index) {
  const name = pdfFiles[index]?.name || 'file';
  pdfFiles.splice(index, 1);
  renderFileList();
  hideDownload();
  showToast(`Removed "${name}"`, 'info', 2500);
}

/* ══════════════════════════════════════════
   Clear All
══════════════════════════════════════════ */
function clearAll() {
  if (pdfFiles.length === 0) return;
  pdfFiles = [];
  renderFileList();
  hideDownload();
  showToast('All files cleared', 'info', 2000);
}

/* ══════════════════════════════════════════
   Download Card Helpers
══════════════════════════════════════════ */
function showDownload(url, filename, pages, sizeBytes) {
  btnDownload.href = url;
  btnDownload.download = filename;
  downloadMeta.textContent = `${pages} pages · ${formatBytes(sizeBytes)}`;
  statPages.textContent = pages;
  downloadCard.classList.add('visible');
}

function hideDownload() {
  downloadCard.classList.remove('visible');
  if (btnDownload.href && btnDownload.href !== '#') {
    URL.revokeObjectURL(btnDownload.href);
  }
  btnDownload.href = '#';
}

/* ══════════════════════════════════════════
   Progress Helpers
══════════════════════════════════════════ */
function showProgress(pct, label) {
  progressWrap.classList.add('visible');
  progressBar.style.width = pct + '%';
  progressLabel.textContent = label;
}

function hideProgress() {
  progressWrap.classList.remove('visible');
  progressBar.style.width = '0%';
}

/* ══════════════════════════════════════════
   Merge PDFs — Core Logic
══════════════════════════════════════════ */
async function mergePDFs() {
  if (pdfFiles.length === 0) return;

  // UI: disable button, show progress
  btnMerge.disabled = true;
  hideDownload();
  showProgress(5, 'Initialising…');

  try {
    const { PDFDocument } = PDFLib;
    const mergedPdf = await PDFDocument.create();
    let totalPages = 0;
    const total = pdfFiles.length;

    for (let i = 0; i < total; i++) {
      const item = pdfFiles[i];
      const pct  = 5 + Math.round(((i) / total) * 85);
      showProgress(pct, `Reading "${item.name}" (${i + 1}/${total})…`);

      // Read file as ArrayBuffer
      const arrayBuffer = await readFileAsArrayBuffer(item.file);

      // Load PDF with PDFLib
      let srcDoc;
      try {
        srcDoc = await PDFDocument.load(arrayBuffer, { ignoreEncryption: true });
      } catch (e) {
        showToast(`⚠ Skipping "${item.name}": ${e.message}`, 'error', 5000);
        continue;
      }

      // Copy all pages
      const pages = await mergedPdf.copyPages(srcDoc, srcDoc.getPageIndices());
      pages.forEach(page => mergedPdf.addPage(page));
      totalPages += pages.length;

      showProgress(5 + Math.round(((i + 1) / total) * 85), `Merged "${item.name}"`);
    }

    if (totalPages === 0) {
      throw new Error('No pages were merged. Files may be encrypted or corrupted.');
    }

    showProgress(95, 'Finalising PDF…');

    // Save
    const mergedBytes = await mergedPdf.save();
    const blob = new Blob([mergedBytes], { type: 'application/pdf' });
    const url  = URL.createObjectURL(blob);

    const timestamp = new Date().toISOString().slice(0, 10);
    const filename  = `merged_${timestamp}.pdf`;

    showProgress(100, 'Done! 🎉');

    setTimeout(() => {
      hideProgress();
      showDownload(url, filename, totalPages, blob.size);
      showToast(`✔ Merged ${total} files into ${totalPages} pages!`, 'success', 4000);
      btnMerge.disabled = false;
    }, 600);

  } catch (err) {
    hideProgress();
    btnMerge.disabled = false;
    console.error('Merge error:', err);
    showToast(`Error: ${err.message}`, 'error', 6000);
  }
}

/* ══════════════════════════════════════════
   File Reader Helper (Promise-based)
══════════════════════════════════════════ */
function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = e => resolve(e.target.result);
    reader.onerror = () => reject(new Error(`Failed to read "${file.name}"`));
    reader.readAsArrayBuffer(file);
  });
}

/* ══════════════════════════════════════════
   Event Listeners — Drop Zone
══════════════════════════════════════════ */

// Click to open file dialog
dropzone.addEventListener('click', () => fileInput.click());
dropzone.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    fileInput.click();
  }
});

// File input change
fileInput.addEventListener('change', e => {
  if (e.target.files && e.target.files.length > 0) {
    addFiles(e.target.files);
  }
  // Reset input so the same file can be re-added after removal
  fileInput.value = '';
});

// Drag events
dropzone.addEventListener('dragover', e => {
  e.preventDefault();
  e.stopPropagation();
  dropzone.classList.add('drag-over');
});
dropzone.addEventListener('dragleave', e => {
  e.preventDefault();
  e.stopPropagation();
  if (!dropzone.contains(e.relatedTarget)) {
    dropzone.classList.remove('drag-over');
  }
});
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  e.stopPropagation();
  dropzone.classList.remove('drag-over');
  if (e.dataTransfer?.files?.length > 0) {
    addFiles(e.dataTransfer.files);
  }
});

// Also support dragging files over the whole page body (but not when reordering list items)
document.addEventListener('dragover', e => { e.preventDefault(); });
document.addEventListener('drop', e => {
  e.preventDefault();
  // Ignore drops that are list-item reorder drags
  if (isDraggingItem) return;
  if (e.dataTransfer?.files?.length > 0) {
    addFiles(e.dataTransfer.files);
  }
});

/* ══════════════════════════════════════════
   Event Listeners — Buttons
══════════════════════════════════════════ */

// Remove individual file (event delegation)
fileList.addEventListener('click', e => {
  const btn = e.target.closest('.btn-remove');
  if (btn) {
    const index = parseInt(btn.dataset.index, 10);
    if (!isNaN(index)) removeFile(index);
  }
});

// Clear all
btnClearAll.addEventListener('click', clearAll);

// Merge
btnMerge.addEventListener('click', mergePDFs);

// Theme toggle
btnThemeToggle.addEventListener('click', toggleTheme);

/* ══════════════════════════════════════════
   Theme Toggle
══════════════════════════════════════════ */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  // Toggle button label shows what clicking WILL switch TO
  themeLabel.textContent = theme === 'dark' ? 'Light' : 'Dark';
  localStorage.setItem('pdf-merger-theme', theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next    = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  showToast(next === 'light' ? '☀️ Switched to Light mode' : '🌙 Switched to Dark mode', 'info', 2000);
}

/* ══════════════════════════════════════════
   Initialise
══════════════════════════════════════════ */
// Restore saved theme preference (defaults to dark)
const savedTheme = localStorage.getItem('pdf-merger-theme') || 'dark';
applyTheme(savedTheme);

renderFileList();  // Set initial state
