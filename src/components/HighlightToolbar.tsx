"use client";

import { useState, useEffect, useCallback, useRef } from "react";

interface Props {
  onSave: (color: string, note: string) => void;
  onClose: () => void;
  position: { x: number; y: number };
}

const COLORS = [
  { name: "amber", bg: "#fef3c7", border: "#f59e0b" },
  { name: "blue", bg: "#dbeafe", border: "#3b82f6" },
  { name: "green", bg: "#dcfce7", border: "#22c55e" },
  { name: "pink", bg: "#fce7f3", border: "#ec4899" },
];

export default function HighlightToolbar({ onSave, onClose, position }: Props) {
  const [color, setColor] = useState("amber");
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    setTimeout(() => document.addEventListener("mousedown", handler), 100);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  // Focus textarea when shown
  useEffect(() => {
    if (showNote && inputRef.current) inputRef.current.focus();
  }, [showNote]);

  const handleSave = useCallback(() => {
    onSave(color, note);
  }, [color, note, onSave]);

  return (
    <div
      ref={ref}
      className="highlight-toolbar"
      style={{
        left: position.x,
        top: position.y,
      }}
    >
      <div className="ht-colors">
        {COLORS.map((c) => (
          <button
            key={c.name}
            className={`ht-color ${color === c.name ? "ht-color-active" : ""}`}
            style={{ background: c.bg, borderColor: c.border }}
            onClick={() => setColor(c.name)}
            title={c.name}
          />
        ))}

        <span className="ht-divider" />

        <button
          className="ht-action"
          onClick={() => setShowNote(!showNote)}
          title="Add note"
        >
          💬
        </button>

        <button className="ht-action ht-save" onClick={handleSave} title="Save">
          ✓
        </button>
      </div>

      {showNote && (
        <textarea
          ref={inputRef}
          className="ht-note"
          placeholder="Add a note..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.ctrlKey) handleSave();
          }}
          rows={3}
        />
      )}
    </div>
  );
}
