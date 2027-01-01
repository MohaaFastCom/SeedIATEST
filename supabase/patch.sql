-- Retouches ciblées : état du serveur renvoyé par SeedBridge (relançable).
-- À exécuter une fois dans Supabase AVANT de déployer le site.
alter table public.live_sessions add column if not exists state jsonb;
notify pgrst, 'reload schema';
