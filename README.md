# 📄 PDF Merger Tool

A fully browser-based PDF merging application — no backend, no uploads, no server. Everything runs locally on your device.

**Built by:** G Bhavana  
**Email:** g.bhavana.1206@gmail.com  
**Built for:** [Digital Heroes](https://digitalheroesco.com)

---

## ✨ Features

| Feature | Details |
|---|---|
| 📂 File Upload | Click to browse or drag & drop PDF files |
| 🔀 Drag to Reorder | Rearrange files before merging by dragging list rows |
| 🌙 Dark / Light Mode | One-click theme toggle — preference saved across sessions |
| ❌ Remove Files | Remove individual files or clear all at once |
| 📊 Live Stats | Shows file count, total size, and merged page count |
| 🔗 PDF Merging | Powered by [PDF-Lib](https://pdf-lib.js.org/) — runs 100% in the browser |
| 📥 Download | Download the merged PDF with a timestamped filename |
| 🔔 Toast Alerts | Success / error / info notifications |
| 📱 Responsive | Works on desktop, tablet, and mobile |
| 🔒 Private | Files never leave your device |

---

## 🗂️ Project Structure

```
PDF merger tool/
├── index.html   — App structure and layout
├── style.css    — Dark & light mode UI, glassmorphism design
├── script.js    — Merge logic, drag-and-drop, reorder, theme toggle
└── README.md    — This file
```

---

## 🚀 Getting Started

No installation or build step required.

1. Download or clone this folder.
2. Open **`index.html`** in any modern browser (Chrome, Edge, Firefox, Safari).
3. That's it — the app works immediately.

> **Note:** Because PDF-Lib is loaded via CDN, an internet connection is needed on first load to fetch the library. After that, your files are processed entirely offline.

---

## 🛠️ How to Use

### 1. Choose Your Theme (Optional)
- Click the **🌙 Light** button in the top-right of the header to switch to **Light mode**.
- Click **☀️ Dark** to switch back. Your preference is **saved automatically** and restored on next visit.

### 2. Add PDF Files
- **Drag & drop** one or more PDF files onto the upload zone, or
- **Click** the upload zone to open the file picker.

### 3. Reorder (Optional)
- Hover over any file row to reveal the **⠿ grip handle** on the left.
- **Drag the row up or down** to change the merge order.
- The numbered badges update automatically.

### 4. Remove Files (Optional)
- Click the **✕** button on any row to remove that file.
- Click **Clear All** to remove every file at once.

### 5. Merge
- Click the **Merge PDFs** button.
- A progress bar shows per-file status.

### 6. Download
- When complete, a download card appears.
- Click **Download** to save `merged_YYYY-MM-DD.pdf` to your device.

---

## 🧰 Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | App structure & semantics |
| CSS3 | Dark & light glassmorphism design, animations, CSS custom properties |
| Vanilla JavaScript (ES6+) | All logic — no frameworks |
| `localStorage` | Persists theme preference across sessions |
| [PDF-Lib v1.17.1](https://pdf-lib.js.org/) | In-browser PDF merging (CDN) |
| [Inter (Google Fonts)](https://fonts.google.com/specimen/Inter) | Typography |

---

## 🌐 Browser Compatibility

Works in all modern browsers:

- ✅ Google Chrome 90+
- ✅ Microsoft Edge 90+
- ✅ Mozilla Firefox 88+
- ✅ Safari 14+

---



## 📜 License

This project is for personal and educational use.  
© 2024 **G Bhavana** · [g.bhavana.1206@gmail.com](mailto:g.bhavana.1206@gmail.com)
