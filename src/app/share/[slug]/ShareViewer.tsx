"use client";

import { useState, useEffect, useRef } from "react";
import {
  getProjectBySlug,
  getFiles,
  getHighlights,
  Project,
  MdFile,
  Highlight,
} from "@/lib/pb";
import { renderMarkdown, extractToc, TocItem } from "@/lib/markdown";

interface Props {
  slug: string;
}

export default function ShareViewer({ slug }: Props) {
  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<MdFile[]>([]);
  const [activeFile, setActiveFile] = useState<MdFile | null>(null);
  const [html, setHtml] = useState("");
  const [toc, setToc] = useState<TocItem[]>([]);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [activeId, setActiveId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const contentRef = useRef<HTMLDivElement>(null);

  // Load project
  useEffect(() => {
    (async () => {
      try {
        const p = await getProjectBySlug(slug);
        setProject(p);
        const f = await getFiles(p.id);
        setFiles(f);
        if (f.length > 0) {
          setActiveFile(f[0]);
        }
      } catch {
        setError("Project not found");
      }
      setLoading(false);
    })();
  }, [slug]);

  // Render markdown when file changes
  useEffect(() => {
    if (!activeFile) return;
    renderMarkdown(activeFile.content).then((result) => {
      setHtml(result);
      setToc(extractToc(result));
    });
    getHighlights(activeFile.id).then(setHighlights).catch(console.error);
  }, [activeFile]);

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

  if (loading) {
    return (
      <div className="empty-state">
        <div className="empty-state-content">
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="empty-state">
        <div className="empty-state-content">
          <h2>404</h2>
          <p>{error || "Project not found"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-tabs">
          <div className="sidebar-tab active" style={{ cursor: "default" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </div>
        </div>

        <div className="sidebar-panel">
          <div className="sidebar-header">
            <span className="sidebar-label">{project.name}</span>
          </div>

          {/* File list */}
          <ul className="file-list">
            {files.map((f) => (
              <li key={f.id}>
                <button
                  className={`file-item ${f.id === activeFile?.id ? "file-active" : ""}`}
                  onClick={() => setActiveFile(f)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span>{f.name}</span>
                </button>
              </li>
            ))}
          </ul>

          {/* ToC */}
          {toc.length > 0 && (
            <>
              <div className="sidebar-header" style={{ marginTop: "1rem" }}>
                <span className="sidebar-label">Contents</span>
              </div>
              <ul className="toc-list">
                {toc.map((item) => (
                  <li
                    key={item.id}
                    className={`toc-item toc-level-${item.level} ${
                      activeId === item.id ? "toc-active" : ""
                    }`}
                  >
                    <a href={`#${item.id}`}>{item.text}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className="reader-main">
        <header className="reader-toolbar">
          <div className="toolbar-left">
            <span className="file-name">
              <span className="online-badge">●</span>
              {activeFile?.name || project.name}
            </span>
          </div>
          <div className="toolbar-right">
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Shared · Read-only
            </span>
          </div>
        </header>

        <div className="manuscript-wrapper">
          <article
            className="manuscript"
            ref={contentRef}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>

        {/* Highlight panel */}
        {highlights.length > 0 && (
          <div className="highlight-panel">
            <h4 className="hp-title">Highlights & Notes</h4>
            <ul className="hp-list">
              {highlights.map((h) => (
                <li
                  key={h.id}
                  className="hp-item"
                  style={{
                    borderLeftColor:
                      { amber: "#fef3c7", blue: "#dbeafe", green: "#dcfce7", pink: "#fce7f3" }[h.color] || "#fef3c7",
                  }}
                >
                  <p className="hp-text">&ldquo;{h.text}&rdquo;</p>
                  {h.note && <p className="hp-note">{h.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
