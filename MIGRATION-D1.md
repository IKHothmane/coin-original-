# Mise en ligne avec Cloudflare D1

## Comment ca marche

- Le site reste un export statique Next (`out/`).
- Le Worker (`worker/`) sert ces pages et l'API `/api/*`, qui lit et ecrit dans D1 (schema : `migrations/`).
- Connexion : comptes dans D1 (mot de passe ou Google), session par cookie.
- Notifications : Web Push vers le navigateur de l'administrateur (bouton cloche dans `/admin`).

## Travailler en local

    npm install
    npm run db:migrate:local
    npm run preview        # http://localhost:8787

`npm run dev` affiche seulement les pages : l'API n'y repond pas.

## Mise en ligne, dans l'ordre

Prevoir le plan **Workers Paid** (5 USD/mois minimum) : le plan gratuit limite chaque requete
a 10 ms de calcul, et le hachage des mots de passe risque de depasser cette limite.

0. **Variables du build.** Elles sont inscrites dans le site au moment de `npm run build`, et ce
   dossier ne contient aucun fichier `.env`. Creer `.env.local` avec les valeurs de l'hebergeur actuel
   (ou de votre ancien `.env.local`), sinon l'envoi d'images Cloudinary et les statistiques cessent :

       NEXT_PUBLIC_SITE_URL=https://coinoriginal.shop
       NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
       NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=
       NEXT_PUBLIC_CLOUDINARY_FOLDER=
       NEXT_PUBLIC_GA_ID=
       NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
       NEXT_PUBLIC_SUPPORT_PHONE=
       NEXT_PUBLIC_INSTAGRAM_URL=
       NEXT_PUBLIC_FACEBOOK_URL=
       NEXT_PUBLIC_TIKTOK_URL=

1. **Base de donnees**

       npx wrangler login
       npx wrangler d1 info coin-original

   Le compte client et la base existent déjà dans `wrangler.jsonc`.
   Vérifier que l’identifiant affiché correspond au `database_id` configuré.
   Après accord pour créer les tables en ligne, appliquer les migrations.

       npx wrangler d1 migrations apply coin-original --remote

2. **Recuperer les donnees Firebase** (lecture seule)
   - Console Firebase > Parametres du projet > Comptes de service > Generer une cle : `service-account.json`.
   - Comptes : `npx firebase-tools auth:export users.json --format=json --project chrono-e0636`
   - Conversion : `npm run firebase:export -- --key service-account.json --auth users.json --admin VOTRE_EMAIL_ADMIN`
   - Import : `npx wrangler d1 execute coin-original --remote --file data-export/import.sql`

   L'import ajoute les lignes manquantes et ne modifie pas les lignes deja presentes.
   `service-account.json`, `users.json` et `data-export/` contiennent des acces et des donnees
   clients : les supprimer une fois l'import verifie.

3. **Anciens mots de passe** : Console Firebase > Authentication > Utilisateurs > menu > Parametres
   de hachage des mots de passe. Enregistrer les quatre valeurs :

       npx wrangler secret put FIREBASE_SCRYPT_SIGNER_KEY
       npx wrangler secret put FIREBASE_SCRYPT_SALT_SEPARATOR
       npx wrangler secret put FIREBASE_SCRYPT_ROUNDS
       npx wrangler secret put FIREBASE_SCRYPT_MEM_COST

4. **Notifications** : `npm run vapid:keys`, puis

       npx wrangler secret put VAPID_PUBLIC_KEY
       npx wrangler secret put VAPID_PRIVATE_JWK

5. **Connexion Google** (obligatoire si `users.json` contient des comptes `google.com` : ils n'ont
   pas de mot de passe et ne pourraient plus se connecter) : Google Cloud Console > Identifiants > ID client OAuth "Web",
   origine autorisee `https://coinoriginal.shop`, puis `npx wrangler secret put GOOGLE_CLIENT_ID`.
   Sans cette valeur, le bouton Google est masque.

6. **Deployer** : `npm run build`, puis `npx wrangler deploy`. Tester sur l'adresse `workers.dev`,
   puis rattacher `coinoriginal.shop` au Worker dans le tableau de bord.
   Relancer ensuite un build et un deploiement pour que le sitemap inclue les produits de la base.

   **Juste apres la bascule**, relancer l'export et l'import de l'etape 2 pour recuperer les commandes
   passees entre-temps. Ce second import ajoute les nouvelles lignes mais ne reprend pas les
   modifications : ne changez ni produits ni statuts sur l'ancien site entre les deux imports.

7. **Compte administrateur**, s'il n'a pas ete importe : s'inscrire sur `/register`, puis

       npx wrangler d1 execute coin-original --remote --command "UPDATE users SET role='admin' WHERE email='VOTRE_EMAIL_ADMIN'"

8. **Fermer Firestore.** Retirer Firebase du code ne ferme pas la base en ligne. Une fois l'import
   verifie, et si aucune application mobile ne l'utilise, publier dans la console Firebase
   (Firestore > Regles) :

       rules_version = '2';
       service cloud.firestore {
         match /databases/{database}/documents {
           match /{document=**} { allow read, write: if false; }
         }
       }

## Ce qui n'existe pas

- Reinitialisation de mot de passe oublie (aucun service d'envoi d'e-mails n'est branche).
- Notifications pour une application mobile : elle ne recoit plus rien et ne voit pas les donnees D1.
