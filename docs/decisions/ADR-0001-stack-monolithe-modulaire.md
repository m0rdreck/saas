# ADR-0001 — Stack & monolithe modulaire

- Date : 2026-12-31
- Statut : accepté
- Réf. : cahier §6 ; architecture D01/D02

## Contexte
MVP PWA en 4 semaines, un développeur, cible TPE/indépendants. Besoin de transactions, isolation multi-tenant et génération PDF serveur, sans sur-ingénierie.

## Décision
Monolithe modulaire TypeScript : **AdonisJS v7**, **Node.js 24 LTS**, **React + Inertia + Vite**, **PostgreSQL + Lucid**, VineJS, Bouncer, Shield, Auth session, Drive (S3 privé), Mail, PDFKit, Sharp. Un process applicatif + un worker + une base + un bucket + SMTP + Stripe.

Pas de microservices, GraphQL/Hasura, Redis ni SSE au MVP. Pages publiques en Edge (SSR serveur) ; application Inertia **sans SSR** (derrière auth, pas de besoin SEO) sur le même domaine.

On part du starter React officiel (`npm create adonisjs -- --kit=react`) sans reconstruire le framework. Lockfile verrouillé.

## Conséquences
- Une seule application à livrer et déployer.
- Le worker partage l'image de l'application.
- Séparation `app/core/` (réutilisable) ↔ `app/modules/field_service/` (produit) imposée en code ; `core` ne dépend jamais du produit.
- Une API REST `/api/v1` pourra être exposée plus tard sans la doubler au MVP.
