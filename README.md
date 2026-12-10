# Démo O'Barber (données fictives)

PWA React (Vite). Trois profils reliés : Caisse, Coiffeur, Patron. Les téléphones se synchronisent en direct par Supabase (table `demo_events`, voir `supabase/demo_events.sql`) : chaque action est enregistrée puis rejouée par tous. Sans réseau, les actions attendent dans le téléphone et partent au retour du réseau. Sans les variables de `.env.production`, la démo tourne seule dans le navigateur.

- `npm install` puis `npm run dev` (ou `npx vite`) pour lancer, `npx vite build` pour produire `dist/`.
- `src/data.js` : prestations, prix, coiffeurs, scénario de démo (mercredi 15 h 20 ou ouverture 8 h 30), calcul des heures estimées.
- `src/store.jsx` : règles de la journée (ajouter, prendre, terminer, encaisser, clôturer).
- `src/sync.js` : envoi, réception en direct, file hors ligne, téléphones connectés.
- Publication : GitHub Pages via `.github/workflows/pages.yml` à chaque push sur `main`.
- La démo repart de zéro après 4 h, ou avec « Recommencer » sur l'écran d'accueil.

Prix et durées : hypothèses à confirmer avec le salon. Salon 2 est fictif.
