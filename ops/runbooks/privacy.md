# T19 · Demandes du pilote privé

Le propriétaire ouvre **Mon entreprise** et demande un export ou un effacement. Les demandes restent consultables en lecture seule. La demande d’effacement ne détruit aucune donnée.

## Traitement par le support

1. Chaque jour, un opérateur habilité avec MFA relève les demandes ouvertes dans la vue de travail suivante, avec un accès limité à ces colonnes. Consigner dans le registre d’exploitation son identité, la référence du ticket, le motif, le périmètre et l’échéance de l’autorisation. Ne copier aucune donnée métier dans ce registre.

   ```sql
   SELECT tenant_id, id, kind, created_at FROM data_requests
   WHERE closed_at IS NULL ORDER BY created_at;
   ```

2. Confirmer l’identité du demandeur sur le canal vérifié et son mandat actuel. Refuser toute divergence de tenant ou propriétaire. Pour un compte expiré, suspendre la remise directe, traiter la demande légitime dans le délai de conservation avec contrôle juridique séparé.
3. Pour un export, vérifier l’espace disponible et la présence de zip. Dans un environnement dédié, définir TMPDIR sur un volume chiffré, privé, hors sauvegardes et hors racine web. Suspendre les modifications de cet espace durant la copie. Exécuter `node ace privacy:export TENANT_UUID DEMANDE_UUID`. L’archive contient trois CSV séparés par des points-virgules, les métadonnées JSON, les PDF publiés et les photos associées. Contrôler son intégrité avec `unzip -t`. Refuser une archive partielle ou incohérente.
4. Juste avant remise, exécuter `node ace privacy:export TENANT_UUID DEMANDE_UUID --check` et vérifier de nouveau le destinataire. Une erreur interdit la remise. Utiliser une session de transfert chiffrée, authentifiée, à usage unique et à expiration de 15 minutes. Aucune URL publique, pièce jointe ou clé S3. Détruire le répertoire temporaire après remise, échec ou retrait des droits. Vérifier les résidus après interruption. Ne pas ouvrir le pilote sans canal de transfert et nettoyage opérationnels.
5. Pour clôturer, tracer l’issue dans le registre et renseigner closed_at seulement pour la demande ouverte correspondant aux deux UUID. En cas d’incident, suspendre les remises, révoquer les accès concernés, préserver les traces minimales, informer le responsable et évaluer les obligations de notification.

## Effacement et restauration

Reconfirmer le périmètre, la demande et les obligations de conservation avec un second opérateur. Suspendre en cas de réactivation, litige, échéance non atteinte ou doute. Les délais proposés de lecture seule (30 jours), de purge (60 jours) et d’expiration des sauvegardes après purge (30 jours) restent à valider avant vente.

Avant toute suppression autorisée, inscrire une référence de suppression dans un registre indépendant des sauvegardes, vérifier le tenant et l’inventaire, suspendre ses traitements, révoquer liens et sessions, puis traiter les objets privés et leurs versions, les données relationnelles et les copies temporaires. Préserver les comptes partagés avec d’autres organisations et les seules traces légalement requises. Contrôler les totaux du tenant voisin avant et après. Une interruption laisse la demande ouverte pour reprendre après rapprochement des objets et de la base.

Après restauration isolée, réappliquer le registre de suppression, invalider sessions et liens et vérifier l’absence des objets supprimés avant toute réouverture. Toute divergence bloque la reprise. Aucune purge automatique par webhook.

## Logos privés

Le propriétaire peut retirer le logo courant dans Mon entreprise. Une version de rapport conserve la référence au logo sélectionné lors de sa création. Pour un effacement autorisé, recenser aussi les fichiers référencés par `tenants.logo_file_id` et `report_versions.logo_file_id` dans le périmètre de l’organisation. Inclure les versions en échec. Vérifier les obligations de conservation avant toute suppression. Le retrait dans le formulaire ne constitue pas un effacement des versions historiques.
