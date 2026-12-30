# SeedAI

L'IA en direct sur un serveur Minecraft Paper, via le plugin gratuit SeedBridge.jar.

## En local (Node 20.9+)
    npm install
    cp .env.example .env.local   # remplissez les valeurs
    npm run dev                  # http://localhost:3000

## Mise en ligne, dans cet ordre
1. Supabase > SQL Editor : exécuter `supabase/tokens.sql` (idempotent).
2. Vercel : vérifier les variables de `.env.example`.
3. Pousser sur la branche principale. GitHub Actions compile le plugin, ajoute `public/SeedBridge.jar`
   au dépôt, et Vercel redéploie. Tant que ce fichier manque, le bouton de téléchargement renvoie une 404.
   Si l'action ne peut pas pousser (branche protégée), téléchargez l'artifact `SeedBridge` et placez le .jar dans `public/`.

## Tokens
| Offre | Tokens | Prix |
|---|---|---|
| Inscription | 100 | gratuit |
| Pack | 500 | 7,90 € une fois |
| Abonnement | 1 500 par mois | 18,90 € / mois |

Une demande coûte 10 tokens (`TOKEN_COST`, `src/lib/tokens.ts`). Undo gratuit. Les tokens sont rendus si l'IA
refuse le plan ou si la première action échoue en jeu. Ils n'expirent pas. Historique : table `token_ledger`.

## Stripe
1. Facultatif : créer deux produits (un prix unique 7,90 €, un prix mensuel récurrent 18,90 €) et renseigner
   `STRIPE_PRICE_PACK` et `STRIPE_PRICE_SUB` (identifiants `price_...`, pas `prod_...`).
2. Webhook `https://iaseed.vercel.app/api/stripe/webhook`, évènements : `checkout.session.completed`,
   `checkout.session.async_payment_succeeded`, `invoice.paid`, `customer.subscription.deleted`.
   Copier son secret dans `STRIPE_WEBHOOK_SECRET`.
3. Activer le portail client (Billing > Customer portal) : sans lui, « Gérer mon abonnement » échoue.
