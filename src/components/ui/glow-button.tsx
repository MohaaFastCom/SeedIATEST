"use client";
import type { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { duration?: number; colors?: [string, string] };
const css = `@property --ga{syntax:"<angle>";inherits:false;initial-value:0deg}
@layer components{.glow{position:relative;display:inline-flex;justify-content:center;padding:.95em 2em;border-radius:99px;background:#000;color:#fff;font-weight:600;line-height:1;white-space:nowrap;cursor:pointer}}
.glow:disabled{opacity:.5;cursor:not-allowed}
.glow i{position:absolute;inset:0;border-radius:inherit;padding:2px;pointer-events:none;background:conic-gradient(from var(--ga),#fff,var(--c1) 12%,transparent 28% 55%,var(--c2) 75%,transparent 88%,#fff);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);animation:ga var(--gd) linear infinite}
.glow i+i{filter:blur(6px);padding:4px}
.glow:disabled i{animation:none}
@keyframes ga{to{--ga:360deg}}
@media(prefers-reduced-motion:reduce){.glow i{animation:none}}`;

export function GlowButton({ duration = 4, colors = ["#3ddc2a", "#c8ff7a"], className = "", children, style, ...props }: Props) {
  return (
    <button type="button" className={`glow ${className}`} {...props}
      style={{ "--c1": colors[0], "--c2": colors[1], "--gd": `${duration}s`, ...style } as React.CSSProperties}>
      <style>{css}</style><i aria-hidden /><i aria-hidden />{children}
    </button>
  );
}
export default GlowButton;
