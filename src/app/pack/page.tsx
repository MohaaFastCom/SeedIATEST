"use client";
import { useEffect, useState } from "react";
import { PackResult } from "@/components/PackResult";
import { SiteHeader } from "@/components/SiteHeader";
import type { SeedPack } from "@/lib/types";
import { SiteFooter } from "@/components/SiteFooter";

export default function PackPage() {
  const [pack, setPack] = useState<SeedPack | null | undefined>();
  useEffect(() => {
    try { setPack(JSON.parse(sessionStorage.getItem("seedai-pack") ?? "null")); } catch { setPack(null); }
  }, []);
  return (
    <>
      <SiteHeader active="pack" />
      <main className="mx-auto min-h-screen max-w-6xl px-3 py-8">
        {pack && <PackResult pack={pack} />}
        {pack === null && <div className="py-24 text-center">
          <h1 className="font-pixel text-4xl">Aucun pack pour l'instant.</h1>
          <a href="/#creer" className="mt-6 inline-block text-grass-400 underline">Décrire mon serveur</a>
        </div>}
      </main>
      <SiteFooter />
    </>
  );
}
