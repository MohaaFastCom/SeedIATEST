import type { ReactNode } from "react";
import { Inter, Sofia_Sans_Extra_Condensed } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const pixel = localFont({ src: "./fonts/monocraft.woff2", variable: "--font-pixel" });
const display = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], weight: "900", variable: "--font-display" });
export const metadata = { title: "SeedAI | L’IA en direct sur votre serveur Minecraft", description: "Installez SeedBridge, décrivez ce que vous voulez, SeedAI l’applique en direct sur votre serveur Paper." };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={`${inter.variable} ${pixel.variable} ${display.variable}`}><head><script dangerouslySetInnerHTML={{ __html: `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","1029a8fpmfr");` }} /></head><body className="font-sans antialiased">{children}</body></html>;
}
