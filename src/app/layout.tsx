import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const pixel = localFont({ src: "./fonts/monocraft.woff2", variable: "--font-pixel" });
export const metadata = { title: "SeedAI | L’IA en direct sur votre serveur Minecraft", description: "Installez SeedBridge, décrivez ce que vous voulez, SeedAI l’applique en direct sur votre serveur Paper." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={`${inter.variable} ${pixel.variable}`}><body className="font-sans antialiased">{children}</body></html>;
}
