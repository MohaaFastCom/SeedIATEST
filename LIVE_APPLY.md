# Live Apply

## Versions
Next 16.5.1, React 19.3.1, Zod 4.6.7, Supabase, Gemini. Paper 1.21.4, Java 21, Gradle 8.x, LuckPerms 5.4 (optionnel).

## Fichiers ajoutés ou modifiés
    src/lib/live/contract.ts          contrat Zod
    src/app/api/live/route.ts         site : code, prompt, état, undo
    src/app/api/bridge/[op]/route.ts  plugin : pair, poll, ack
    src/components/LiveApply.tsx      onglet + Ad Replay
    src/components/Dashboard.tsx      vue par défaut : Live Apply
    supabase/tokens.sql               tables, tokens, ledger
    plugin/                           SeedBridge (Paper)

## Test sur 1 PC
1. Supabase > SQL Editor : exécuter `supabase/tokens.sql` (idempotent).
2. `.env.local` à la racine :

        NEXT_PUBLIC_SUPABASE_URL=...valeur de Vercel
        NEXT_PUBLIC_SUPABASE_ANON_KEY=...valeur de Vercel
        SUPABASE_SERVICE_ROLE_KEY=...valeur de Vercel
        GEMINI_API_KEY=...valeur de Vercel
        LIVE_DAILY_QUOTA=200

   (reprendre aussi les autres variables de Vercel ; vérifier le nom exact de la clé anon dans src/lib/supabase.ts)
3. Site : `npm install` puis `npm run typecheck` puis `npm run dev`
4. Plugin, sans rien installer : GitHub > Actions > Build plugin > Run workflow, puis télécharger l'artifact `SeedBridge` (zip contenant le .jar). Ou en local (JDK 21 + Gradle installés) : `cd plugin` puis `gradle build` → `plugin/build/libs/SeedBridge.jar`
5. Serveur : télécharger Paper 1.21.4 (papermc.io), le renommer paper.jar, `java -Xmx2G -jar paper.jar nogui`, mettre `eula=true` dans eula.txt, relancer. Copier SeedBridge.jar (et LuckPerms) dans `plugins/`, redémarrer, puis en local mettre `url: "http://localhost:3000"` dans `plugins/SeedBridge/config.yml` et redémarrer encore.
6. Console : `op TonPseudo`. Rejoindre `localhost`.
7. http://localhost:3000/dashboard > Live Apply > Générer un code > en jeu `/seed pair CODE`.

## Vérifications
| Test | Attendu |
|---|---|
| « arène en pierre 20x5x20 » | construite à +3 X / +3 Z, timeline ✅ |
| Undo (site) puis refaire et `/seed undo` | terrain identique à l'origine |
| « active keepInventory et affiche un titre » | gamerule + titre ; undo restaure la gamerule |
| « crée un grade vip » | grade créé ; undo le supprime |
| « bloc de 64x64x64 » | refusé ou réduit sous 50 000 |
| 2 prompts en moins de 10 s | erreur 429 |
| coffre dans la zone | refus, rien n'est modifié |

## Production
Rien à configurer : le plugin pointe par défaut sur `https://iaseed.vercel.app`. Pour un autre domaine, changer `url` dans `plugins/SeedBridge/config.yml`. Une ancienne installation garde son `config.yml` : vérifier cette ligne.
