import type { CSSProperties } from "react";

const COLORS: Record<string, string> = {
  "0": "#000", "1": "#00a", "2": "#0a0", "3": "#0aa", "4": "#a00", "5": "#a0a", "6": "#fa0", "7": "#aaa",
  "8": "#555", "9": "#55f", a: "#5f5", b: "#5ff", c: "#f55", d: "#f5f", e: "#ff5", f: "#fff",
};

export function line(text: string) {
  let style: CSSProperties = { color: "#aaa" };
  return text.split(/(§.)/g).map((part, i) => {
    if (part.startsWith("§")) {
      const c = part[1].toLowerCase();
      if (COLORS[c]) style = { color: COLORS[c] };
      else if (c === "l") style = { ...style, fontWeight: 700 };
      else if (c === "o") style = { ...style, fontStyle: "italic" };
      else if (c === "r") style = { color: "#aaa" };
      return null;
    }
    return <span key={i} style={style}>{part}</span>;
  });
}

export function MotdPreview({ name, motd }: { name: string; motd: string }) {
  return (
    <div className="font-mc overflow-x-auto rounded-md border-2 border-zinc-700 bg-[#1b1410] p-3 text-xl leading-6 whitespace-pre">
      <div className="text-white">{name}</div>
      {motd.split("\n").map((l, i) => <div key={i}>{line(l)}</div>)}
    </div>
  );
}
