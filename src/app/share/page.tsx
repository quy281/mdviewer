"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ShareViewer from "./ShareViewer";

function ShareContent() {
  const params = useSearchParams();
  const slug = params.get("p");

  if (!slug) {
    return (
      <div className="empty-state">
        <div className="empty-state-content">
          <h2>MDViewer Pro</h2>
          <p>No project specified</p>
        </div>
      </div>
    );
  }

  return <ShareViewer slug={slug} />;
}

export default function SharePage() {
  return (
    <Suspense fallback={<div className="empty-state"><div className="empty-state-content"><p>Loading...</p></div></div>}>
      <ShareContent />
    </Suspense>
  );
}
