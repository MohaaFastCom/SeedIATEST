"use client";
import { useEffect, useState } from "react";
import { GrainGradient, grainGradientPresets } from "@paper-design/shaders-react";

// Ton fond, avec seulement les couleurs changées : violet et bleu → verts.
const GREENS = ["#1f8a12", "#c8ff9a", "#3ddc2a", "#0b5d1e"];

export function HeroBackground() {
  const [still, setStill] = useState(false);
  useEffect(() => setStill(matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <GrainGradient {...grainGradientPresets[0].params} colors={GREENS} speed={still ? 0 : 1}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050a06]" />
    </div>
  );
}
