"use client";
import { useState } from "react";
import type { ServerFile } from "@/lib/types";

export function FileExplorer({ files }: { files: ServerFile[] }) {
  const [active, setActive] = useState(0);
  const [status, setStatus] = useState("Copier");
  const file = files[active] ?? files[0];
  const copy = async () => {
    try { await navigator.clipboard.writeText(file.content); setStatus("Copié"); }
    catch { setStatus("Copie impossible"); }
  };
  return (
    <div className="grid overflow-hidden rounded-xl border border-zinc-800 bg-[#111114] md:grid-cols-[15rem_1fr]">
      <nav className="flex overflow-x-auto border-zinc-800 p-2 max-md:border-b md:flex-col md:border-r">
        {files.map((f, i) => (
          <button key={f.path} onClick={() => { setActive(i); setStatus("Copier"); }} aria-current={i === active}
            className={`shrink-0 rounded-md px-3 py-2 text-left font-mono text-xs ${i === active ? "bg-zinc-800 text-orange-400" : "text-zinc-400 hover:text-white"}`}>
            {f.path}
          </button>
        ))}
      </nav>
      <div className="min-w-0">
        <div className="flex justify-between gap-3 border-b border-zinc-800 px-4 py-2 text-sm">
          <span className="truncate text-zinc-400">{file.path}</span>
          <button onClick={copy} className="text-orange-400">{status}</button>
        </div>
        <pre className="h-96 overflow-auto p-4 font-mono text-xs leading-5">{file.content}</pre>
      </div>
    </div>
  );
}
