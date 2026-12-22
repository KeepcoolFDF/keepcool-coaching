# Appli adhérent Keepcool : mise en place

- `index.html` : l'appli des adhérents
- `coach.html` : l'espace coach (exercices, vidéos, séances faites, accès, équipe)
- `supabase/schema.sql` : la base
- `config.js` : le seul fichier à modifier

## 1. Supabase
1. Ouvre ton projet Supabase (celui de Paris convient : toutes les tables créées ici commencent par `app_`, les autres ne sont pas touchées).
2. **SQL Editor > New query** : colle tout le contenu de `supabase/schema.sql`, puis **Run**.
3. **Authentication > Sign In / Providers** : désactive « Allow new users to sign up ».
4. **Authentication > Users > Add user** : crée ton compte (e-mail et mot de passe), avec « Auto Confirm User ».
5. **SQL Editor** : donne-toi l'accès admin, avec ton e-mail :

```sql
insert into app_coachs select id, 'Flo', 'Fort-de-France', 'admin' from auth.users where email = 'TON-EMAIL';
```

Résultat attendu : une ligne ajoutée. Si zéro ligne, l'e-mail ne correspond pas au compte créé.

## 2. config.js
**Project Settings > API Keys** : copie l'adresse du projet et la clé **publishable** (ou « anon »).
Ne mets jamais la clé « secret » ou « service_role » : elle donne accès à tout.

## 3. GitHub
1. Crée un dépôt et dépose tous les fichiers à la racine.
2. **Settings > Pages** : « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. Après une à deux minutes, l'appli est à `https://TON-COMPTE.github.io/TON-DEPOT/` et l'espace coach à `.../coach.html`.

Avec un compte GitHub gratuit, le dépôt doit être public. Le code est alors visible, mais il ne contient aucune donnée d'adhérent. N'y mets jamais d'export, de bilan ou de vidéo.

## 4. Premier essai
1. Ouvre `coach.html` et connecte-toi.
2. **Adhérents > Créer un accès d'essai**, puis scanne le QR code avec ton téléphone.
3. Choisis un code, fais une séance, note un mot pour le coach.
4. Dans `coach.html` : le mot apparaît dans **Séances faites**.
5. **Exercices** : ajoute une vidéo filmée au téléphone, puis rouvre l'appli d'essai.

## Ajouter un coach
Crée son compte dans Supabase (étape 1.4), puis donne-lui accès dans **Équipe**.

## Mettre à jour (depuis la 1.0 ou la 1.1)
1. Supabase > **SQL Editor** : colle le nouveau `supabase/schema.sql` et **Run**. Rien n'est effacé : accès, codes, séances et vidéos restent.
2. GitHub > **Add file > Upload files** : dépose les fichiers de la mise à jour (sans `config.js`).
3. Espace coach > **Exercices** > **Ajouter la liste de base**, puis touche les machines absentes du club.

## Règles d'accès
- Le lien contient une clé au hasard, jamais le numéro Kléo.
- Un lien jamais ouvert expire après 14 jours. Cliquer sur « Lien et QR code » le relance.
- 5 codes faux : pause de 15 minutes. 15 codes faux : le coach doit réinitialiser le code.
- Le code est redemandé après 30 jours, ou si l'adhérent verrouille l'appli.
- Un coach ne voit que les adhérents de son club. Un admin voit tous les clubs.
- La bibliothèque d'exercices est commune aux coachs d'un même club.
- Les vidéos et images d'exercices sont lisibles par toute personne qui a leur adresse : n'y montre aucun adhérent.
