# SeedAI

## En local (Node 20.9+)
    npm install
    cp .env.example .env.local   # ajoutez votre clé (aistudio.google.com)
    npm run dev                  # http://localhost:3000

## Sur Vercel
1. Poussez le dossier sur GitHub.
2. Vercel > Add New > Project > importez le dépôt (Next.js est détecté).
3. Ajoutez la variable GEMINI_API_KEY, puis Deploy.

L'offre Hobby de Vercel est réservée à un usage non commercial.
Avant d'ouvrir au public, ajoutez une limite de requêtes : /api/generate consomme votre quota.
