"use client";
// Adapté du composant 21st.dev « ContainerScroll »
import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

export function ContainerScroll({ titleComponent, children }: { titleComponent: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const calm = useReducedMotion();
  // Le cadre est à plat quand la section arrive en haut de l'écran, avant qu'on clique
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [20, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1.03, 1]);

  return (
    <div ref={ref} className="px-3 py-20 sm:px-8 sm:py-28">
      <div className="mx-auto max-w-3xl text-center">{titleComponent}</div>
      <div className="mt-10" style={{ perspective: 1000 }}>
        <motion.div style={calm ? undefined : { rotateX, scale }} className="mx-auto h-[34rem] w-full max-w-5xl overflow-hidden rounded-[24px] border-4 border-[#6c6c6c] bg-[#222] p-1.5 shadow-[0_37px_60px_-15px_rgb(0_0_0/.45)] md:h-[40rem] md:p-3">
          {children}
        </motion.div>
      </div>
    </div>
  );
}
