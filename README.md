# Téo Villet — site freelance

Site de [teovillet.fr](https://www.teovillet.fr) : présentation, tarifs, projets, avis clients, prise de rendez-vous et formulaire de contact, avec un back-office (`/admin`) pour gérer tout le contenu.

## Stack

- **Front** (`/`) : React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, i18next (FR / EN)
- **API** (`/server`) : Express, MongoDB (Mongoose), JWT pour l'admin, Multer + sharp pour les images
- **Prod** : Docker Compose déployé avec Dokploy. Le conteneur `portfolio` (nginx) sert le front et relaie `/api` vers le conteneur `api`.

## Lancer en local

Prérequis : Node 20, pnpm 10 et une base MongoDB.

```bash
# API
cd server
cp .env.example .env   # renseigner MONGODB_URI et JWT_SECRET
pnpm install
pnpm seed:user         # crée le compte admin (interactif)
pnpm seed:content      # optionnel : contenu de départ
pnpm seed:projects     # optionnel : projets de départ
pnpm dev               # http://localhost:4000

# Front, dans un autre terminal
cp .env.example .env   # VITE_API_URL=http://localhost:4000/api
pnpm install
pnpm dev               # http://localhost:5173
```

## Scripts du front

| Script           | Rôle                                         |
| ---------------- | -------------------------------------------- |
| `pnpm dev`       | serveur de développement                     |
| `pnpm build`     | type-check (`tsc`) puis build dans `dist/`   |
| `pnpm typecheck` | type-check seul                              |
| `pnpm format`    | Prettier sur tout le projet                  |

## Structure

```
src/
├── components/   # composants partagés, ui/ (shadcn), admin/, customs/
├── hooks/        # accès à l'API (contenu public, collections admin)
├── locales/      # traductions fr.json / en.json
├── pages/        # sections de l'accueil, pages, admin/
├── providers/    # thème, auth admin, forfait choisi
└── routes/       # routeur (garder nginx.conf en phase avec ses routes)
server/src/
├── models/       # schémas Mongoose
├── routes/       # endpoints, dont un CRUD générique (utils/crudRouter.ts)
└── seed/         # scripts d'initialisation
```

## Déploiement

`docker-compose.yml` lit `MONGODB_URI`, `JWT_SECRET` et, en option, `FRONTEND_URL`. Les images envoyées depuis l'admin sont stockées dans le volume `uploads`.

Emails (via Resend) : `RESEND_API_KEY`, `EMAIL_FROM` (adresse d'un domaine vérifié dans Resend), `CONTACT_EMAIL` (reçoit les messages, rendez-vous et avis ; par défaut l'email des Coordonnées) et `BACKUP_EMAIL` (reçoit les sauvegardes ; par défaut `CONTACT_EMAIL`).

Sauvegardes (admin > Sauvegardes) : la base est exportée, chiffrée en AES-256-GCM avec `BACKUP_ENCRYPTION_KEY` (`openssl rand -hex 32`, à garder aussi hors du serveur) et envoyée chaque nuit à `BACKUP_HOUR` (2 h par défaut, heure de Paris) une fois activée. Restauration dans une base vide : `pnpm backup:restore <fichier.tvbk>` dans `server/` (ou `node dist/scripts/restoreBackup.js <fichier>` dans le conteneur), avec `MONGODB_URI` et `BACKUP_ENCRYPTION_KEY`. Les images du volume `uploads` ne sont pas incluses.
