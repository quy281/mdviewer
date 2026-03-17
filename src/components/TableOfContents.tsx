"use client";

import { TocItem } from "@/lib/markdown";

interface Props {
  items: TocItem[];
  activeId: string;
}

export default function TableOfContents({ items, activeId }: Props) {
  if (items.length === 0) return null;

  return (
    <nav className="toc" aria-label="Table of Contents">
      <h3 className="toc-title">Contents</h3>
      <ul className="toc-list">
        {items.map((item) => (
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
    </nav>
  );
}
