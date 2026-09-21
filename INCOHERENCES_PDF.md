# Incohérences du mémoire (PDF) à corriger

Liste des écarts entre le mémoire (parties II & III), le code et les diagrammes `diagrams_fix/`.
Références ligne : `/tmp/opencode/partie23.txt`.

## 1. Seuil de confiance RAG : `0,35` → `0,5`

Le seuil opérationnel de confiance (`MIN_CONTEXT_SIMILARITY`) est désormais **0,5**
(source : `backend/rag_service/.env.example`, `backend/rag_service/.env`, `docker-compose.yml`, `config.py`).
Le PDF mentionne encore `0,35` partout :

- l.258 (besoin fonctionnel)
- l.567 (RG-10)
- l.1192, l.1196 (séquence RAG)
- l.1345, l.1347, l.1353 (séquence RAG / lacunes)
- l.1422 (activité RAG)
- l.1453, l.1492, l.1494 (activité lacunes)
- l.2181 (score composite)

Les diagrammes `diagrams_fix/` ont déjà été mis à jour à 0,5.

## 2. Jeton d'accès : 15 minutes ✓

BNF-05 (l.411) et §5.2.2 (l.1869, l.1954) indiquent 15 minutes — correct.
Le code `auth.service.ts` a été corrigé (`'7d'` → `'15m'`). Rien à changer côté PDF.

## 3. Notification temps réel des lacunes : ≥ 10

Seuil « lacunes / 1 h » : ≥ 10 (cohérent entre PDF §4.3.3 l.1365-1368 et §4.3.4 l.1478).
Les diagrammes ont été alignés sur **≥ 10**.
À préciser dans le mémoire : la notification temps réel (in-app + email) n'est **pas implémentée**
dans le code (seuls `detect_gap` + sync batch nocturne + dashboard existent) → présenter comme architecture cible.

## 4. Découpage des chunks : « jetons » → « caractères »

Le découpage est **caractère**-based (code `utils/__init__.py`), taille 1024 / chevauchement 128.

- §4.3.3 l.1233-1234 : « 1 024 jetons / overlap 128 jetons » → **caractères**
- §4.3.4 : « 1024 tokens » → **caractères**
- BF-20 (l.~226) : « 1024 caractères » ✓ — déjà correct

## 5. Chemin d'upload : uniformiser `/tmp/rag-uploads`

- §4.3.3 (séquence) et §4.3.4 (activité) : « /tmp/uploads/ » → **`/tmp/rag-uploads`**
- §4.3.5 (état) et code (`documents.py:34`) : déjà `rag-uploads` ✓

## 6. Vestiges de l'auto-inscription (contradiction RG-01 l.515)

RG-01 (l.513-515) : « aucun formulaire d'auto-inscription publique n'est exposé » — le Ch4/Ch5 gardent l'ancien modèle :

- §4.3.1 l.857 : « 22 cas d'utilisation » → le diagramme global en compte 24 (Visiteur 1, Utilisateur 11, Manager 4, Admin 8)
- §4.3.1 l.860 : « Authentification (6 cas) : inscription, connexion, vérification email… » → connexion, authentification, 2FA, renouvellement de jeton, gestion profil, réinitialisation MDP (+ provisionnement Admin)
- §4.3.1 l.891 : Visiteur « s'inscrire, se connecter, vérifier son email » → « se connecter »
- §4.3.3 l.1097-1100 : séquence auth « couvre l'inscription » → sans inscription
- §5.2.1 l.1889 : figure login « lien vers l'inscription » → supprimer
- §4.4.3 l.1660 : événements audités « inscription » → remplacer (création de compte Admin, reset MDP…)

## 7. `email_verifications` → réinitialisation de mot de passe

- §4.2.1 MCD (l.663) : entité « VerificationEmail » → « JetonReinitialisationMdp » (fait dans `01-mcd-auth.puml`)
- §4.2.3 MLD (l.833) : table `email_verifications` encore sémantisée « vérification email » → « réinitialisation de mot de passe » (cf. `02-mld-auth-02`, `03-dictionnaire-auth-02`)
- Annexe : figure « Dictionnaire de données: Vérification email » → renommer

## 8. Noms de classes §4.3.2 ≠ diagrammes

Harmoniser le texte avec `diagrams_fix/class/*` :

- Auth : « AnotherFactor, UserSession, AuditLogging » → `LoginAttempt`, `AuthAuditLog`, `RefreshToken`…
- Social : « DirectConversation, Citation » → `Conversation`, `UserConversation`, `Message`, `GapNotification`
- RAG : « KnowledgeGap » → `UserQuery`, `RAGSession`, `KnowledgeGap` (admin)

## 9. Variable morte `GAP_CONFIDENCE_THRESHOLD`

`GAP_CONFIDENCE_THRESHOLD=0.7` (`.env` racine l.66 et `docker-compose.yml`) n'est **jamais lue** par le code.
→ La supprimer (ou l'implémenter si un seuil « lacunes » distinct est voulu).
Le seuil réel utilisé côté admin est `GAP_ANALYSIS_THRESHOLD` (défaut 0,5).
