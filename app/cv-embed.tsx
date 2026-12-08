"use client";

import { useState } from "react";

export function CvEmbed({ url }: { url: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-2 w-full max-w-[80%] overflow-hidden rounded-xl border border-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 bg-surface px-3 py-2 text-left text-sm font-medium text-foreground hover:bg-border/40"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
        </svg>
        <span className="flex-1">CV de Franco Marsico</span>
        <span className="text-xs text-foreground/50">{open ? "Ocultar" : "Ver"}</span>
      </button>
      {open && (
        <iframe
          src={url}
          title="CV de Franco Marsico"
          className="h-[70vh] w-full border-t border-border"
        />
      )}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="block border-t border-border px-3 py-1.5 text-center text-xs text-foreground/60 hover:text-foreground"
      >
        Abrir en una pestaña nueva
      </a>
    </div>
  );
}
