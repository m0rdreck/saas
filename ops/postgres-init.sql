-- Base de test dédiée, séparée de la base de développement.
-- Exécuté une seule fois à l'initialisation du volume Postgres.
CREATE DATABASE sav_test OWNER app;
