import { PLUGIN } from "@/lib/download";

export function PluginTrust({ className = "" }: { className?: string }) {
  const link = "underline underline-offset-2";
  return <div className={`text-xs opacity-80 ${className}`}>
    <p>SeedBridge {PLUGIN.version} · <a className={link} href={PLUGIN.release} target="_blank" rel="noreferrer">Release GitHub</a> · <a className={link} href={PLUGIN.build} target="_blank" rel="noreferrer">Build GitHub Actions</a></p>
    <p className="mt-1 break-all">SHA-256 : <code>{PLUGIN.sha256}</code></p>
  </div>;
}
