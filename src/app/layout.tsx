import type { ReactNode } from "react";
import { Geist, VT323 } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const vt = VT323({ subsets: ["latin"], weight: "400", variable: "--font-vt" });
export const metadata = { title: "SeedAI", description: "Packs de serveurs Minecraft générés par IA" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={`${geist.variable} ${vt.variable}`}><body className="font-sans antialiased">{children}</body></html>;
}
