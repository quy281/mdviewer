"use client";

import { Highlight, deleteHighlight } from "@/lib/pb";
import { useState } from "react";

interface Props {
  highlights: Highlight[];
  onDelete: (id: string) => void;
}

const COLOR_MAP: Record<string, string> = {
  amber: "#fef3c7",
  blue: "#dbeafe",
  green: "#dcfce7",
  pink: "#fce7f3",
};

export default function HighlightPanel({ highlights, onDelete }: Props) {
  const [deleting, setDeleting] = useState<string | null>(null);

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      await deleteHighlight(id);
      onDelete(id);
    } catch (e) {
      console.error(e);
    }
    setDeleting(null);
  };

  if (highlights.length === 0) return null;

  return (
    <div className="highlight-panel">
      <h4 className="hp-title">Highlights & Notes</h4>
      <ul className="hp-list">
        {highlights.map((h) => (
          <li
            key={h.id}
            className="hp-item"
            style={{ borderLeftColor: COLOR_MAP[h.color] || "#fef3c7" }}
          >
            <p className="hp-text">&ldquo;{h.text}&rdquo;</p>
            {h.note && <p className="hp-note">{h.note}</p>}
            <button
              className="hp-delete"
              onClick={() => handleDelete(h.id)}
              disabled={deleting === h.id}
            >
              {deleting === h.id ? "..." : "×"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
