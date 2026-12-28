import { z } from "zod";

export const PLATFORMS = ["PaperMC", "Fabric", "Velocity"] as const;
export const TONES = ["Épique", "Chill", "Fun", "Sobre"] as const;

export const requestSchema = z.object({
  prompt: z.string().trim().min(15, "Décrivez votre serveur en 15 caractères minimum.").max(2000, "2000 caractères maximum."),
  version: z.string().regex(/^\d{1,2}\.\d{1,2}(\.\d{1,2})?$/, "Version invalide (ex. : 1.21.4)."),
  platform: z.enum(PLATFORMS),
  tone: z.enum(TONES),
  pseudo: z.string().regex(/^([A-Za-z0-9_]{3,16})?$/, "Pseudo Minecraft invalide."),
  acceptEula: z.boolean(),
});
export type GenerateRequest = z.infer<typeof requestSchema>;

/** Ce que Gemini doit renvoyer. Les fichiers sont des champs nommés : aucun ne peut manquer. */
export const aiSchema = z.object({
  projectName: z.string(),
  summary: z.string(),
  motd: z.string(),
  plugins: z.array(z.object({
    name: z.string(), category: z.string(), purpose: z.string(), officialUrl: z.string(), configNotes: z.string(),
  })),
  serverProperties: z.string(),
  bukkitYml: z.string(),
  permissionsYml: z.string(),
  discordGuide: z.string(),
  velocityToml: z.string(),
  ranks: z.array(z.object({ id: z.string(), label: z.string(), color: z.string() })),
  warnings: z.array(z.string()),
});

export type Plugin = z.infer<typeof aiSchema>["plugins"][number];
export interface ServerFile { path: string; content: string }
export interface SeedPack {
  projectName: string;
  minecraftVersion: string;
  platform: GenerateRequest["platform"];
  summary: string;
  motd: { plain: string; formatted: string };
  plugins: Plugin[];
  autoPlugins: string[];
  files: ServerFile[];
  warnings: string[];
}
