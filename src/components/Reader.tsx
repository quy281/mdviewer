"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { renderMarkdown, extractToc, TocItem } from "@/lib/markdown";
import { saveDirectoryHandle, loadDirectoryHandle } from "@/lib/session";
import {
  MdFile,
  Highlight,
  getHighlights,
  saveHighlight,
} from "@/lib/pb";
import Sidebar, { FileEntry } from "./Sidebar";
import HighlightToolbar from "./HighlightToolbar";
import HighlightPanel from "./HighlightPanel";

async function scanDirectory(
  dirHandle: FileSystemDirectoryHandle
): Promise<FileEntry[]> {
  const mdFiles: FileEntry[] = [];
  for await (const entry of dirHandle.values()) {
    if (
      entry.kind === "file" &&
      (entry.name.endsWith(".md") || entry.name.endsWith(".mdx"))
    ) {
      mdFiles.push({
        name: entry.name,
        handle: entry as FileSystemFileHandle,
      });
    }
  }
  mdFiles.sort((a, b) => a.name.localeCompare(b.name));
  return mdFiles;
}

export default function Reader() {
  const [markdown, setMarkdown] = useState("");
  const [html, setHtml] = useState("");
  const [toc, setToc] = useState<TocItem[]>([]);
  const [fileName, setFileName] = useState("");
  const [activeId, setActiveId] = useState("");
  const [isPrintMode, setIsPrintMode] = useState(false);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  // Online mode
  const [onlineFileId, setOnlineFileId] = useState("");

  // Highlights
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [showHlToolbar, setShowHlToolbar] = useState(false);
  const [hlPosition, setHlPosition] = useState({ x: 0, y: 0 });
  const [selectedText, setSelectedText] = useState("");
  const [selectionOffsets, setSelectionOffsets] = useState({ start: 0, end: 0 });

  // Restore session on mount
  useEffect(() => {
    (async () => {
      const handle = await loadDirectoryHandle();
      if (!handle) return;
      try {
        const perm = await (handle as any).requestPermission({ mode: "read" });
        if (perm !== "granted") return;
        const mdFiles = await scanDirectory(handle);
        setFiles(mdFiles);
        const lastFile = localStorage.getItem("mdviewer-last-file");
        const target = mdFiles.find((f) => f.name === lastFile) || mdFiles[0];
        if (target) {
          const file = await target.handle.getFile();
          setFileName(target.name);
          setMarkdown(await file.text());
        }
      } catch {
        // Permission denied or handle invalid
      }
    })();
  }, []);

  // Process markdown
  useEffect(() => {
    if (!markdown) return;
    renderMarkdown(markdown).then((result) => {
      setHtml(result);
      setToc(extractToc(result));
    });
  }, [markdown]);

  // Load highlights when online file changes
  useEffect(() => {
    if (onlineFileId) {
      getHighlights(onlineFileId).then(setHighlights).catch(console.error);
    } else {
      setHighlights([]);
    }
  }, [onlineFileId]);

  // Active heading tracking
  useEffect(() => {
    if (!contentRef.current || toc.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" }
    );
    const headings = contentRef.current.querySelectorAll("h1, h2, h3");
    headings.forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [html, toc]);

  // Text selection for highlights
  useEffect(() => {
    const handler = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || !contentRef.current) {
        return;
      }
      const text = selection.toString().trim();
      if (!text || text.length < 3) return;

      // Check selection is within manuscript
      const range = selection.getRangeAt(0);
      if (!contentRef.current.contains(range.commonAncestorContainer)) return;

      const rect = range.getBoundingClientRect();
      const manuscript = contentRef.current.getBoundingClientRect();

      setSelectedText(text);
      setSelectionOffsets({
        start: getTextOffset(contentRef.current, range.startContainer, range.startOffset),
        end: getTextOffset(contentRef.current, range.endContainer, range.endOffset),
      });
      setHlPosition({
        x: rect.left - manuscript.left + rect.width / 2,
        y: rect.top - manuscript.top - 10,
      });
      setShowHlToolbar(true);
    };

    document.addEventListener("mouseup", handler);
    return () => document.removeEventListener("mouseup", handler);
  }, []);

  // Open folder
  const handleOpenFolder = useCallback(async () => {
    try {
      const dirHandle = await window.showDirectoryPicker();
      const mdFiles = await scanDirectory(dirHandle);
      setFiles(mdFiles);
      setSidebarOpen(true);
      await saveDirectoryHandle(dirHandle);
      if (mdFiles.length > 0) await loadLocalFile(mdFiles[0]);
    } catch { /* cancelled */ }
  }, []);

  const loadLocalFile = useCallback(async (entry: FileEntry) => {
    const file = await entry.handle.getFile();
    setFileName(entry.name);
    setMarkdown(await file.text());
    setOnlineFileId("");
    localStorage.setItem("mdviewer-last-file", entry.name);
  }, []);

  const handleOpenFile = useCallback(async () => {
    try {
      const [fileHandle] = await window.showOpenFilePicker({
        types: [{
          description: "Markdown files",
          accept: { "text/markdown": [".md", ".mdx", ".markdown"] },
        }],
      });
      const file = await fileHandle.getFile();
      setFileName(file.name);
      setMarkdown(await file.text());
      setOnlineFileId("");
    } catch { /* cancelled */ }
  }, []);

  // Load online file
  const handleSelectOnlineFile = useCallback(async (file: MdFile) => {
    setFileName(file.name);
    setMarkdown(file.content);
    setOnlineFileId(file.id);
  }, []);

  // Back
  const handleBack = useCallback(() => {
    setMarkdown("");
    setHtml("");
    setToc([]);
    setFileName("");
    setActiveId("");
    setOnlineFileId("");
    setHighlights([]);
    if (isPrintMode) {
      setIsPrintMode(false);
      document.documentElement.classList.remove("print-preview");
    }
  }, [isPrintMode]);

  // Print
  const togglePrintMode = useCallback(() => {
    setIsPrintMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("print-preview", next);
      return next;
    });
  }, []);

  const handlePrint = useCallback(() => window.print(), []);

  // Drop
  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith(".md") || file.name.endsWith(".mdx"))) {
      setFileName(file.name);
      setMarkdown(await file.text());
    }
  }, []);

  // Save highlight
  const handleSaveHighlight = useCallback(
    async (color: string, note: string) => {
      if (!onlineFileId) {
        alert("Highlights only work with online projects. Upload files to a project first.");
        setShowHlToolbar(false);
        return;
      }
      try {
        const hl = await saveHighlight({
          file: onlineFileId,
          text: selectedText,
          note,
          color,
          startOffset: selectionOffsets.start,
          endOffset: selectionOffsets.end,
        });
        setHighlights((prev) => [...prev, hl]);
      } catch (e) {
        console.error(e);
      }
      setShowHlToolbar(false);
      window.getSelection()?.removeAllRanges();
    },
    [onlineFileId, selectedText, selectionOffsets]
  );

  const handleDeleteHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  }, []);

  // ─── Empty state ───
  if (!html) {
    return (
      <div className="app-shell">
        {sidebarOpen && (
          <Sidebar
            files={files}
            activeFile={fileName}
            toc={toc}
            activeTocId={activeId}
            onOpenFolder={handleOpenFolder}
            onSelectFile={loadLocalFile}
            onSelectOnlineFile={handleSelectOnlineFile}
            activeOnlineFileId={onlineFileId}
            localFiles={files}
          />
        )}
        <div
          className="empty-state"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <div className="empty-state-content">
            <div className="empty-icon">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <line x1="10" y1="9" x2="8" y2="9" />
              </svg>
            </div>
            <h2>MDViewer Pro</h2>
            <p>Open a folder or file to begin reading</p>
            <div className="empty-actions">
              <button className="btn-primary" onClick={handleOpenFolder}>
                Open Folder
              </button>
              <button className="btn-secondary" onClick={handleOpenFile}>
                Open File
              </button>
            </div>
            <span className="hint">or drag & drop a .md file here</span>
          </div>
        </div>
      </div>
    );
  }

  // ─── Reader view ───
  return (
    <div className={`app-shell ${isPrintMode ? "print-mode" : ""}`}>
      {sidebarOpen && !isPrintMode && (
        <Sidebar
          files={files}
          activeFile={fileName}
          toc={toc}
          activeTocId={activeId}
          onOpenFolder={handleOpenFolder}
          onSelectFile={loadLocalFile}
          onSelectOnlineFile={handleSelectOnlineFile}
          activeOnlineFileId={onlineFileId}
          localFiles={files}
        />
      )}

      <div className="reader-main">
        {/* Toolbar */}
        <header className="reader-toolbar no-print">
          <div className="toolbar-left">
            <button className="btn-icon" onClick={() => setSidebarOpen((s) => !s)} title="Toggle sidebar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="3" x2="9" y2="21" />
              </svg>
            </button>
            <button className="btn-icon" onClick={handleBack} title="Back">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
            </button>
            <span className="toolbar-divider" />
            <span className="file-name">
              {onlineFileId && <span className="online-badge">●</span>}
              {fileName}
            </span>
          </div>
          <div className="toolbar-right">
            <button
              className={`btn-ghost ${isPrintMode ? "btn-active" : ""}`}
              onClick={togglePrintMode}
              title="Print Preview"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>Preview</span>
            </button>
            <button className="btn-ghost" onClick={handlePrint} title="Print">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Print</span>
            </button>
          </div>
        </header>

        {/* Manuscript */}
        <div className="manuscript-wrapper">
          <article
            className="manuscript"
            ref={contentRef}
            dangerouslySetInnerHTML={{ __html: html }}
          />

          {/* Highlight toolbar */}
          {showHlToolbar && (
            <HighlightToolbar
              position={hlPosition}
              onSave={handleSaveHighlight}
              onClose={() => setShowHlToolbar(false)}
            />
          )}
        </div>

        {/* Highlight panel */}
        {highlights.length > 0 && !isPrintMode && (
          <HighlightPanel
            highlights={highlights}
            onDelete={handleDeleteHighlight}
          />
        )}
      </div>
    </div>
  );
}

// Helper: calculate text offset within a container
function getTextOffset(root: Node, node: Node, offset: number): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let total = 0;
  let current = walker.nextNode();
  while (current) {
    if (current === node) return total + offset;
    total += (current.textContent?.length || 0);
    current = walker.nextNode();
  }
  return total;
}
