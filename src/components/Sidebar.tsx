"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { TocItem } from "@/lib/markdown";
import {
  Project,
  MdFile,
  getProjects,
  createProject,
  getFiles,
  uploadFile,
  deleteProject,
} from "@/lib/pb";

// Re-export for Reader
export interface FileEntry {
  name: string;
  handle: FileSystemFileHandle;
}

interface Props {
  // Local mode
  files: FileEntry[];
  activeFile: string;
  toc: TocItem[];
  activeTocId: string;
  onOpenFolder: () => void;
  onSelectFile: (entry: FileEntry) => void;
  // Online mode
  onSelectOnlineFile: (file: MdFile) => void;
  activeOnlineFileId: string;
  // Upload
  localFiles: FileEntry[];
}

export default function Sidebar({
  files,
  activeFile,
  toc,
  activeTocId,
  onOpenFolder,
  onSelectFile,
  onSelectOnlineFile,
  activeOnlineFileId,
  localFiles,
}: Props) {
  const [tab, setTab] = useState<"files" | "projects" | "toc">("files");
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [onlineFiles, setOnlineFiles] = useState<MdFile[]>([]);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load projects
  useEffect(() => {
    if (tab === "projects") {
      getProjects().then(setProjects).catch(console.error);
    }
  }, [tab]);

  // Load files when project selected
  useEffect(() => {
    if (activeProject) {
      getFiles(activeProject.id).then(setOnlineFiles).catch(console.error);
    }
  }, [activeProject]);

  // Create project
  const handleCreateProject = useCallback(async () => {
    if (!newProjectName.trim()) return;
    try {
      const p = await createProject(newProjectName.trim());
      setProjects((prev) => [p, ...prev]);
      setActiveProject(p);
      setShowNewProject(false);
      setNewProjectName("");
    } catch (e) {
      console.error(e);
    }
  }, [newProjectName]);

  // Upload local files to project
  const handleUploadFiles = useCallback(async () => {
    if (!activeProject || localFiles.length === 0) return;
    setUploading(true);
    try {
      const uploaded: MdFile[] = [];
      for (let i = 0; i < localFiles.length; i++) {
        const f = localFiles[i];
        const file = await f.handle.getFile();
        const content = await file.text();
        const mdFile = await uploadFile(
          activeProject.id,
          f.name,
          content,
          i
        );
        uploaded.push(mdFile);
      }
      setOnlineFiles(uploaded);
    } catch (e) {
      console.error(e);
    }
    setUploading(false);
  }, [activeProject, localFiles]);

  // Delete project
  const handleDeleteProject = useCallback(
    async (p: Project) => {
      if (!confirm(`Delete project "${p.name}"?`)) return;
      try {
        await deleteProject(p.id);
        setProjects((prev) => prev.filter((x) => x.id !== p.id));
        if (activeProject?.id === p.id) {
          setActiveProject(null);
          setOnlineFiles([]);
        }
      } catch (e) {
        console.error(e);
      }
    },
    [activeProject]
  );

  // Copy share link
  const handleCopyLink = useCallback(
    (slug: string) => {
      const url = `${window.location.origin}/share?p=${slug}`;
      navigator.clipboard.writeText(url);
      alert(`Link copied!\n${url}`);
    },
    []
  );

  return (
    <aside className="sidebar">
      {/* Tab switcher */}
      <div className="sidebar-tabs">
        <button
          className={`sidebar-tab ${tab === "files" ? "active" : ""}`}
          onClick={() => setTab("files")}
          title="Local Files"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
          </svg>
        </button>
        <button
          className={`sidebar-tab ${tab === "projects" ? "active" : ""}`}
          onClick={() => setTab("projects")}
          title="Online Projects"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
        </button>
        <button
          className={`sidebar-tab ${tab === "toc" ? "active" : ""}`}
          onClick={() => setTab("toc")}
          title="Table of Contents"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
        </button>
      </div>

      {/* Files panel */}
      {tab === "files" && (
        <div className="sidebar-panel">
          <div className="sidebar-header">
            <span className="sidebar-label">Local Files</span>
            <button className="btn-icon" onClick={onOpenFolder} title="Open folder">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>

          {files.length === 0 ? (
            <div className="sidebar-empty">
              <p>No folder opened</p>
              <button className="btn-text" onClick={onOpenFolder}>
                Open a folder
              </button>
            </div>
          ) : (
            <ul className="file-list">
              {files.map((f) => (
                <li key={f.name}>
                  <button
                    className={`file-item ${f.name === activeFile ? "file-active" : ""}`}
                    onClick={() => onSelectFile(f)}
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
          )}
        </div>
      )}

      {/* Projects panel */}
      {tab === "projects" && (
        <div className="sidebar-panel">
          <div className="sidebar-header">
            <span className="sidebar-label">Projects</span>
            <button
              className="btn-icon"
              onClick={() => {
                setShowNewProject(true);
                setTimeout(() => inputRef.current?.focus(), 50);
              }}
              title="New project"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>

          {/* New project form */}
          {showNewProject && (
            <div className="new-project-form">
              <input
                ref={inputRef}
                type="text"
                placeholder="Project name..."
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreateProject()}
                className="sidebar-input"
              />
              <div className="form-actions">
                <button className="btn-text" onClick={handleCreateProject}>
                  Create
                </button>
                <button
                  className="btn-text"
                  onClick={() => setShowNewProject(false)}
                  style={{ color: "var(--text-muted)" }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Project list */}
          {!activeProject ? (
            <ul className="file-list">
              {projects.map((p) => (
                <li key={p.id}>
                  <button
                    className="file-item"
                    onClick={() => setActiveProject(p)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{p.name}</span>
                  </button>
                </li>
              ))}
              {projects.length === 0 && !showNewProject && (
                <div className="sidebar-empty">
                  <p>No projects yet</p>
                </div>
              )}
            </ul>
          ) : (
            <>
              {/* Active project header */}
              <div className="project-header">
                <button
                  className="btn-text"
                  onClick={() => {
                    setActiveProject(null);
                    setOnlineFiles([]);
                  }}
                >
                  ← Back
                </button>
                <strong className="project-name">{activeProject.name}</strong>
                <div className="project-actions">
                  <button
                    className="btn-text"
                    onClick={() => handleCopyLink(activeProject.slug)}
                    title="Copy share link"
                  >
                    🔗 Share
                  </button>
                  <button
                    className="btn-text"
                    onClick={() => handleDeleteProject(activeProject)}
                    style={{ color: "#e11d48" }}
                    title="Delete project"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Upload button */}
              {localFiles.length > 0 && (
                <button
                  className="upload-btn"
                  onClick={handleUploadFiles}
                  disabled={uploading}
                >
                  {uploading
                    ? "Uploading..."
                    : `Upload ${localFiles.length} files`}
                </button>
              )}

              {/* Online files */}
              <ul className="file-list">
                {onlineFiles.map((f) => (
                  <li key={f.id}>
                    <button
                      className={`file-item ${f.id === activeOnlineFileId ? "file-active" : ""}`}
                      onClick={() => onSelectOnlineFile(f)}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <span>{f.name}</span>
                    </button>
                  </li>
                ))}
                {onlineFiles.length === 0 && (
                  <div className="sidebar-empty">
                    <p>No files yet</p>
                    <p style={{ fontSize: "0.75rem" }}>
                      Open a local folder then upload
                    </p>
                  </div>
                )}
              </ul>
            </>
          )}
        </div>
      )}

      {/* ToC panel */}
      {tab === "toc" && (
        <div className="sidebar-panel">
          <div className="sidebar-header">
            <span className="sidebar-label">Contents</span>
          </div>

          {toc.length === 0 ? (
            <div className="sidebar-empty">
              <p>Open a file to see contents</p>
            </div>
          ) : (
            <ul className="toc-list">
              {toc.map((item) => (
                <li
                  key={item.id}
                  className={`toc-item toc-level-${item.level} ${
                    activeTocId === item.id ? "toc-active" : ""
                  }`}
                >
                  <a href={`#${item.id}`}>{item.text}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </aside>
  );
}
