# 🏗️ Implementation Plan - MDViewer Pro

## Tech Stack
- **Framework:** Next.js 14+ (App Router) cho hiệu năng và SEO tốt.
- **Styling:** Tailwind CSS + @tailwindcss/typography (Essential for MD).
- **Markdown Engine:** Unified.js Ecosystem (remark-parse, rehype-highlight, rehype-react).
- **Local Database:** Dexie.js (IndexedDB wrapper) - Lưu trữ Highlight & Comment mà không làm bẩn file gốc.
- **Export Engine:** - Word: html-to-docx.
  - Print/PDF: Browser Native Print với CSS @media print tùy chỉnh.
- **File System:** File System Access API (window.showDirectoryPicker).

## Core Logic
1. **Local First:** Đọc trực tiếp file từ folder E:/mdviewer.
2. **Annotation Layer:** Ánh xạ Highlight/Comment dựa trên vị trí ký tự hoặc ID của node để giữ file MD nguyên bản.
3. **1-Click PS:** Script khởi động môi trường dev ngay lập tức.
