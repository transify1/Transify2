# Configuration Supabase pour Transify

Pour que votre application Transify fonctionne correctement avec votre propre instance Supabase, suivez ces étapes :

## 1. Créer un projet Supabase
Rendez-vous sur [supabase.com](https://supabase.com) et créez un nouveau projet.

## 2. Configurer la base de données
Copiez et exécutez le contenu du fichier `supabase_schema.sql` (situé à la racine de ce projet) dans l'**Éditeur SQL** (SQL Editor) de votre tableau de bord Supabase. Cela va :
- Créer toutes les tables nécessaires (`profiles`, `companies`, `orders`, `messages`, `notifications`, `reviews`, `shipments`, `tickets`).
- Configurer les types ENUM.
- Mettre en place les politiques de sécurité (RLS - Row Level Security) pour protéger vos données.
- Activer les index pour la performance.

## 3. Configurer l'Authentification Google (Optionnel)
Si vous souhaitez utiliser la connexion Google :
1. Allez dans **Authentication** > **Providers**.
2. Activez **Google**.
3. Suivez les instructions pour configurer les identifiants OAuth sur la console Google Cloud.

## 4. Variables d'Environnement
Dans votre projet AI Studio, allez dans **Settings** et ajoutez les variables suivantes :
- `VITE_SUPABASE_URL` : L'URL de votre projet (trouvée dans Settings > API).
- `VITE_SUPABASE_ANON_KEY` : Votre clé API anonyme (trouvée dans Settings > API).

## 5. Temps Réel (Realtime)
Le script SQL active déjà le temps réel pour les tables importantes. Si vous avez des messages ou des mises à jour de colis qui ne s'affichent pas instantanément, vérifiez que le "Realtime" est bien activé pour ces tables dans le menu **Database** > **Replication** de Supabase.

---
**Note :** L'application dispose de clés de secours par défaut pour vous permettre de tester l'interface même sans configuration, mais pour un usage réel, vos propres clés sont indispensables.
