import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const pixel = localFont({ src: "./fonts/monocraft.woff2", variable: "--font-pixel" });
export const metadata = { title: "SeedAI | Créez votre serveur Minecraft", description: "Décrivez votre serveur, SeedAI prépare les plugins, les grades et les réglages." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={`${inter.variable} ${pixel.variable}`}><body className="font-sans antialiased">{children}</body></html>;
}
