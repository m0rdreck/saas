# Starter AdonisJS

Utiliser Node 24, PostgreSQL 17 et une base vierge dédiée au produit. Installer avec `npm ci`, copier .env.example vers .env, configurer la connexion puis lancer `node ace generate:key`, `node ace codegen`, `node ace migration:run` et `npm run dev`. Configurer la marque dans config/saas.ts et les offres dans config/product.ts. Utiliser une base de test distincte et jetable pour `npm test`. Installer Chromium avec `npx playwright install --only-shell chromium`.

Créer des clés et comptes propres à cette instance pour la messagerie, le stockage privé et la facturation. Aucune clé de paiement réelle. Les routes du produit sont dans start/routes/product.ts et les traitements dans app/product. L’exemple app/modules/example montre comment filtrer les invitations par organisation.

Pour une mise à niveau, générer un nouveau modèle dans un répertoire vierge, comparer les migrations et le socle avec la version de départ, reporter les changements sur une branche dédiée et exécuter la CI complète avant intégration.
