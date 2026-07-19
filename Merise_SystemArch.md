# SICS — Spécification Merise Complète

> **Secure Intelligence Collaborative System (SICS)**
> Documentation technique selon la méthode Merise : Dictionnaire de Données, MCD, MLD/MPD, Architecture Système, et Logique de Gestion.

---

## 1. Dictionnaire de Données

### 1.1 Base de Données Auth Service (`sics_auth`)

#### Table : `users`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de l'utilisateur | UUID | 36 | PK, Not Null |
| username | Nom d'utilisateur | VARCHAR | — | Not Null, Unique, Unique Index |
| email | Adresse e-mail de l'utilisateur | VARCHAR | — | Not Null, Unique, Unique Index |
| password_hash | Hash du mot de passe (bcrypt, 10 salt rounds) | VARCHAR | — | Not Null |
| role | Rôle de l'utilisateur dans le système | ENUM('ADMIN','MANAGER','USER') | — | Not Null, Default 'USER' |
| clearance_level | Niveau d'habilitation (1=Public, 2=Interne, 3=Confidentiel, 4=Secret) | INTEGER | — | Not Null, Default 1, Range [1,4] |
| status | Statut de présence en ligne | ENUM('ONLINE','OFFLINE') | — | Not Null, Default 'OFFLINE' |
| is_active | Compte activé ou désactivé par un administrateur | BOOLEAN | — | Not Null, Default true |
| email_verified | Vérification de l'adresse e-mail complétée | BOOLEAN | — | Not Null, Default false |
| avatar_url | Chemin relatif vers le fichier avatar (/avatars/...) | VARCHAR | — | Nullable |
| is_2fa_enabled | Authentification à deux facteurs activée | BOOLEAN | — | Not Null, Default false |
| totp_secret | Secret TOTP Base32 pour génération de codes | VARCHAR | — | Nullable |
| backup_codes_hash | Hash bcrypt des codes de secours TOTP (concaténés par virgule) | VARCHAR | — | Nullable |
| created_at | Horodatage de création du compte | TIMESTAMP | — | Not Null, Default now() |
| updated_at | Horodatage de dernière modification | TIMESTAMP | — | Not Null, Default now(), auto-update |

#### Table : `employee_profiles`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du profil | UUID | 36 | PK, Not Null |
| user_id | Référence vers l'utilisateur propriétaire | UUID | 36 | FK → users.id, Not Null, Unique |
| employee_id | Matricule de l'employé (normalisé uppercase) | VARCHAR | — | Not Null |
| first_name | Prénom de l'employé | VARCHAR | — | Not Null |
| last_name | Nom de famille de l'employé | VARCHAR | — | Not Null |
| display_name | Nom d'affichage personnalisé | VARCHAR | — | Nullable |
| job_title | Intitulé du poste | VARCHAR | — | Nullable |
| department | Département / service | VARCHAR | — | Nullable |
| team | Équipe / groupe de travail | VARCHAR | — | Nullable |
| phone | Numéro de téléphone | VARCHAR | — | Nullable |
| office_location | Emplacement du bureau | VARCHAR | — | Nullable |
| manager_id | Identifiant du manager (référence interne, pas FK DB) | VARCHAR | — | Nullable |
| hired_at | Date d'embauche | TIMESTAMP | — | Nullable |

#### Table : `refresh_tokens`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du refresh token | UUID | 36 | PK, Not Null |
| user_id | Référence vers l'utilisateur | UUID | 36 | FK → users.id, Not Null |
| token_hash | Hash SHA-256 du refresh token JWT | VARCHAR | — | Not Null, Unique, Unique Index |
| is_revoked | Token révoqué (logout ou refresh) | BOOLEAN | — | Not Null, Default false |
| expires_at | Date d'expiration du token | TIMESTAMP | — | Not Null |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |

#### Table : `email_verifications`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique | UUID | 36 | PK, Not Null |
| user_id | Référence vers l'utilisateur | UUID | 36 | FK → users.id, Not Null |
| token | Token aléatoire (hex, 32 octets) | VARCHAR | — | Not Null, Unique |
| expires_at | Date d'expiration du token (24h pour vérification email, 1h pour reset) | TIMESTAMP | — | Not Null |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |

#### Table : `login_attempts`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique | UUID | 36 | PK, Not Null |
| user_id | Référence vers l'utilisateur (nullable si utilisateur introuvable) | UUID | 36 | FK → users.id, Nullable |
| email | Email tenté lors de la connexion | VARCHAR | — | Not Null |
| ip_address | Adresse IP de la tentative | VARCHAR | 45 | Nullable (IPv4 ou IPv6) |
| user_agent | User-Agent du navigateur | VARCHAR | — | Nullable |
| success | La tentative de connexion a réussi | BOOLEAN | — | Not Null |
| created_at | Horodatage de la tentative | TIMESTAMP | — | Not Null, Default now() |

#### Table : `audit_logs` (auth)

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique | UUID | 36 | PK, Not Null |
| user_id | Référence vers l'utilisateur concerné | UUID | 36 | FK → users.id, Not Null |
| action | Type d'action auditée (ex: ADMIN_USER_CREATE, ROLE_CHANGED_BY_ADMIN, ADMIN_ROLE_UPDATE, ADMIN_USER_DELETE) | VARCHAR | 50 | Not Null |
| status | Statut de l'action (SUCCESS, FAILURE) | VARCHAR | 20 | Not Null |
| reason | Description textuelle de l'action | TEXT | — | Nullable |
| timestamp | Horodatage de l'action | TIMESTAMP | — | Not Null, Default now() |

---

### 1.2 Base de Données RAG Service (`sics_rag`)

#### Table : `documents`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du document (UUID) | VARCHAR | 36 | PK, Not Null, Index |
| filename | Nom original du fichier uploadé | VARCHAR | 255 | Not Null |
| uploaded_by_id | Identifiant de l'utilisateur ayant uploadé le document | VARCHAR | 36 | Not Null, Index |
| uploaded_by_clearance | Niveau d'habilitation de l'uploader au moment de l'upload | INTEGER | — | Not Null |
| content_type | Type MIME du fichier | VARCHAR | 100 | Not Null |
| file_size | Taille du fichier en octets | INTEGER | — | Not Null |
| clearance_level | Niveau d'habilitation minimum requis pour accéder au document | INTEGER | — | Not Null, Default 1, Range [1,4] |
| status | Statut du traitement asynchrone | VARCHAR | 20 | Not Null, Default 'processing' (processing / completed / failed) |
| error_message | Message d'erreur en cas d'échec du traitement | TEXT | — | Nullable |
| progress_current | Nombre de chunks traités jusqu'à présent | INTEGER | — | Not Null, Default 0 |
| progress_total | Nombre total de chunks à traiter | INTEGER | — | Not Null, Default 0 |
| processing_phase | Phase actuelle du traitement (extracting / chunking / embedding / null) | VARCHAR | 50 | Nullable |
| source_url | URL source du document (si applicable) | VARCHAR | 2048 | Nullable |
| document_metadata | Métadonnées personnalisées (JSON) | JSON | — | Nullable, Nom logique : "metadata" |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |
| updated_at | Horodatage de dernière modification | TIMESTAMP | — | Not Null, Default now(), auto-update |

#### Table : `document_chunks`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du chunk (UUID) | VARCHAR | 36 | PK, Not Null, Index |
| document_id | Référence vers le document parent | VARCHAR | 36 | FK → documents.id, Not Null, Index, ON DELETE CASCADE |
| content | Texte extrait du chunk | TEXT | — | Not Null |
| chunk_index | Position ordonnée du chunk dans le document (0-indexed) | INTEGER | — | Not Null |
| embedding | Vecteur d'embedding (liste de floats, stocké en JSON) | JSON | — | Nullable |
| embedding_model | Nom du modèle utilisé pour générer l'embedding | VARCHAR | 255 | Nullable |
| char_count | Nombre de caractères dans le chunk | INTEGER | — | Not Null |
| token_count | Nombre estimé de tokens | INTEGER | — | Nullable |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |
| updated_at | Horodatage de dernière modification | TIMESTAMP | — | Not Null, Default now(), auto-update |

#### Table : `user_queries`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de la requête (UUID) | VARCHAR | 36 | PK, Not Null, Index |
| user_id | Identifiant de l'utilisateur ayant effectué la requête | VARCHAR | 36 | Not Null, Index |
| user_clearance | Niveau d'habilitation de l'utilisateur au moment de la requête | INTEGER | — | Not Null |
| query_text | Texte de la requête de l'utilisateur | TEXT | — | Not Null |
| answer | Réponse générée par le pipeline RAG | TEXT | — | Nullable |
| confidence_score | Score de confiance de la réponse (0.0 - 1.0) | FLOAT | — | Nullable |
| found_in_documents | La requête a-t-elle trouvé des résultats dans les documents | BOOLEAN | — | Not Null, Default false |
| is_gap | La requête a-t-elle été détectée comme un manque de connaissance | BOOLEAN | — | Not Null, Default false |
| gap_reason | Raison du gap détecté (ex: "Low confidence", "No documents found") | VARCHAR | 255 | Nullable |
| used_chunk_ids | Liste des identifiants des chunks utilisés pour la réponse | JSON | — | Nullable |
| created_at | Horodatage de la requête | TIMESTAMP | — | Not Null, Default now(), Index |

#### Table : `rag_sessions`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de la session RAG | VARCHAR | 36 | PK, Not Null, Index |
| user_id | Identifiant de l'utilisateur | VARCHAR | 36 | Not Null, Index |
| user_clearance | Niveau d'habilitation de l'utilisateur | INTEGER | — | Not Null |
| context_documents | Liste des identifiants de documents utilisés dans la session | JSON | — | Nullable |
| conversation_history | Historique des échanges Q&A (JSON array) | JSON | — | Nullable |
| is_active | La session est-elle encore active | BOOLEAN | — | Not Null, Default true |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |
| updated_at | Horodatage de dernière modification | TIMESTAMP | — | Not Null, Default now(), auto-update |
| expires_at | Date d'expiration de la session | TIMESTAMP | — | Nullable |

---

### 1.3 Base de Données Admin Service (`sics_admin`)

#### Table : `audit_logs` (admin)

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du log d'audit | VARCHAR | 36 | PK, Not Null, Index |
| user_id | Identifiant de l'utilisateur ayant effectué l'action | VARCHAR | 36 | Not Null, Index |
| action | Type d'action auditée (CREATE, READ, UPDATE, DELETE, LOGIN, LOGOUT, PERMISSION_CHANGE, GAP_DETECTION, DOCUMENT_UPLOAD) | VARCHAR | 50 | Not Null, Index |
| resource_type | Type de ressource concernée (Document, User, Query, etc.) | VARCHAR | 100 | Not Null |
| resource_id | Identifiant de la ressource concernée | VARCHAR | 36 | Nullable |
| changes | Valeurs avant/après modification (JSON) | JSON | — | Nullable |
| reason | Justification de l'action | TEXT | — | Nullable |
| ip_address | Adresse IP de l'origine de la requête | VARCHAR | 45 | Nullable |
| user_agent | User-Agent du client | VARCHAR | 500 | Nullable |
| status | Statut de l'opération (SUCCESS, FAILURE) | VARCHAR | 20 | Not Null |
| created_at | Horodatage de l'action | TIMESTAMP | — | Not Null, Default now(), Index |

**Index composites :** `(user_id, created_at)`, `(action)`, `(resource_type, resource_id)`

#### Table : `gap_analyses`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de l'analyse | VARCHAR | 36 | PK, Not Null, Index |
| analysis_date | Date de l'analyse | TIMESTAMP | — | Not Null, Default now(), Index |
| date_from | Date de début de la période analysée | TIMESTAMP | — | Not Null |
| date_to | Date de fin de la période analysée | TIMESTAMP | — | Not Null |
| total_queries | Nombre total de requêtes analysées | INTEGER | — | Not Null |
| gap_queries | Nombre de requêtes identifiées comme gaps | INTEGER | — | Not Null |
| gap_percentage | Pourcentage de gaps (gap_queries / total_queries) | FLOAT | — | Not Null |
| top_gaps | Raisons de gaps les plus fréquentes (JSON array de {reason, count}) | JSON | — | Nullable |
| by_clearance | Statistiques ventilées par niveau d'habilitation (JSON) | JSON | — | Nullable |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |

#### Table : `analytics_snapshots`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du snapshot | VARCHAR | 36 | PK, Not Null, Index |
| period | Période de capture (hourly, daily, weekly) | VARCHAR | 20 | Not Null |
| period_start | Début de la période | TIMESTAMP | — | Not Null |
| period_end | Fin de la période | TIMESTAMP | — | Not Null |
| total_users | Nombre total d'utilisateurs | INTEGER | — | Not Null |
| active_users | Nombre d'utilisateurs actifs | INTEGER | — | Not Null |
| total_queries | Nombre total de requêtes | INTEGER | — | Not Null |
| total_documents | Nombre total de documents indexés | INTEGER | — | Not Null |
| avg_query_confidence | Score de confiance moyen des requêtes | FLOAT | — | Nullable |
| avg_response_time_ms | Temps de réponse moyen (millisecondes) | FLOAT | — | Nullable |
| search_success_rate | Taux de succès des recherches (0.0 - 1.0) | FLOAT | — | Nullable |
| metrics_by_clearance | Métriques ventilées par niveau d'habilitation (JSON) | JSON | — | Nullable |
| top_queries | Requêtes les plus fréquentes (JSON) | JSON | — | Nullable |
| created_at | Horodatage de création | TIMESTAMP | — | Not Null, Default now() |

**Index composite :** `(period, period_start)`

#### Table : `system_health`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du relevé | VARCHAR | 36 | PK, Not Null, Index |
| auth_service_healthy | Statut de santé du service auth | BOOLEAN | — | Not Null, Default true |
| rag_service_healthy | Statut de santé du service RAG | BOOLEAN | — | Not Null, Default true |
| social_service_healthy | Statut de santé du service social | BOOLEAN | — | Not Null, Default true |
| database_healthy | Statut de santé de la base de données | BOOLEAN | — | Not Null, Default true |
| database_connections | Nombre de connexions actives à la base | INTEGER | — | Nullable |
| cache_hit_rate | Taux de hit du cache (0.0 - 1.0) | FLOAT | — | Nullable |
| error_rate | Taux d'erreur du système (0.0 - 1.0) | FLOAT | — | Nullable |
| cpu_usage_percent | Utilisation CPU (%) | FLOAT | — | Nullable |
| memory_usage_percent | Utilisation mémoire (%) | FLOAT | — | Nullable |
| disk_usage_percent | Utilisation disque (%) | FLOAT | — | Nullable |
| checked_at | Horodatage du relevé | TIMESTAMP | — | Not Null, Default now(), Index |

---

### 1.4 Base de Données Social Service (`sics_social`)

#### Table : `channels`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du canal (UUID) | VARCHAR | 36 | PK, Not Null (default uuid()) |
| name | Nom du canal | VARCHAR | — | Not Null |
| description | Description du canal | VARCHAR | — | Nullable |
| is_private | Canal privé (non listé publiquement) | BOOLEAN | — | Not Null, Default false |
| clearance_required | Niveau d'habilitation minimum requis pour rejoindre (1-4) | INTEGER | — | Not Null, Default 1, Index |
| created_by_user_id | Identifiant du créateur du canal | VARCHAR | — | Not Null |
| created_at | Horodatage de création | DATETIME | — | Not Null, Default now() |

#### Table : `channel_members`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| channel_id | Référence vers le canal | VARCHAR | 36 | FK → channels.id, Not Null, PK composite, ON DELETE CASCADE |
| user_id | Référence vers l'utilisateur membre | VARCHAR | 36 | Not Null, PK composite |
| joined_at | Horodatage de l'adhésion | DATETIME | — | Not Null, Default now() |

#### Table : `conversations`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de la conversation (UUID) | VARCHAR | 36 | PK, Not Null (default uuid()) |
| created_at | Horodatage de création | DATETIME | — | Not Null, Default now() |

#### Table : `user_conversations`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| user_id | Référence vers l'utilisateur participant | VARCHAR | 36 | Not Null, PK composite |
| conversation_id | Référence vers la conversation | VARCHAR | 36 | FK → conversations.id, Not Null, PK composite, ON DELETE CASCADE |

#### Table : `messages`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique du message (UUID) | VARCHAR | 36 | PK, Not Null (default uuid()) |
| conversation_id | Référence vers la conversation (null pour messages de canal) | VARCHAR | 36 | FK → conversations.id, Nullable, Index, ON DELETE CASCADE |
| channel_id | Référence vers le canal (null pour messages privés) | VARCHAR | 36 | FK → channels.id, Nullable, Index, ON DELETE CASCADE |
| sender_id | Identifiant de l'utilisateur expéditeur | VARCHAR | 36 | Not Null, Index |
| type | Type du message | ENUM('TEXT','CITATION','GAP_NOTIFICATION','SYSTEM') | — | Not Null, Default 'TEXT' |
| content | Contenu textuel du message | VARCHAR | — | Not Null |
| citation_data | Données de citation RAG (query, answer, confidence, sources) — JSON | JSON | — | Nullable |
| sent_at | Horodatage d'envoi | DATETIME | — | Not Null, Default now() |

**Contrainte :** `conversation_id` XOR `channel_id` doit être non-null (logiquement, pas en DB).

#### Table : `gap_notifications`

| Code du champ | Libellé | Type de données | Longueur | Nature / Contraintes |
|---|---|---|---|---|
| id | Identifiant unique de la notification | VARCHAR | 36 | PK, Not Null (default uuid()) |
| channel_id | Référence vers le canal de notification | VARCHAR | 36 | FK → channels.id, Not Null, Index, ON DELETE CASCADE |
| gap_id | Identifiant du gap dans le service admin (référence logique, pas FK DB) | VARCHAR | — | Not Null |
| theme | Thème / sujet du gap détecté | VARCHAR | — | Not Null |
| sent_at | Horodatage d'envoi | DATETIME | — | Not Null, Default now() |

---

## 2. Modèle Conceptuel des Données (MCD)

### 2.1 Entités et Propriétés

Le système se compose de **quatre domaines fonctionnels** isolés dans des bases de données séparées (architecture microservices). Le MCD ci-dessous représente le modèle global logique, bien que physiquement les entités soient partitionnées.

#### Domaine Authentification

| Entité | Propriétés principales |
|---|---|
| **UTILISATEUR** | id, username, email, password_hash, role, clearance_level, status, is_active, email_verified, avatar_url, is_2fa_enabled, totp_secret, backup_codes_hash, created_at, updated_at |
| **PROFIL_EMPLOYE** | id, employee_id, first_name, last_name, display_name, job_title, department, team, phone, office_location, manager_id, hired_at |
| **REFRESH_TOKEN** | id, token_hash, is_revoked, expires_at, created_at |
| **VERIFICATION_EMAIL** | id, token, expires_at, created_at |
| **TENTATIVE_CONNEXION** | id, email, ip_address, user_agent, success, created_at |
| **JOURNAL_AUDIT_AUTH** | id, action, status, reason, timestamp |

#### Domaine RAG (Recherche Augmentée)

| Entité | Propriétés principales |
|---|---|
| **DOCUMENT** | id, filename, uploaded_by_id, content_type, file_size, clearance_level, status, error_message, progress_current, progress_total, processing_phase, document_metadata, created_at, updated_at |
| **CHUNK_DOCUMENT** | id, content, chunk_index, embedding, embedding_model, char_count, token_count, created_at, updated_at |
| **REQUETE_UTILISATEUR** | id, user_id, user_clearance, query_text, answer, confidence_score, found_in_documents, is_gap, gap_reason, used_chunk_ids, created_at |
| **SESSION_RAG** | id, user_id, user_clearance, context_documents, conversation_history, is_active, created_at, updated_at, expires_at |

#### Domaine Administration

| Entité | Propriétés principales |
|---|---|
| **JOURNAL_AUDIT_ADMIN** | id, user_id, action, resource_type, resource_id, changes, reason, ip_address, user_agent, status, created_at |
| **ANALYSE_GAP** | id, analysis_date, date_from, date_to, total_queries, gap_queries, gap_percentage, top_gaps, by_clearance, created_at |
| **SNAPSHOT_ANALYTIQUE** | id, period, period_start, period_end, total_users, active_users, total_queries, total_documents, avg_query_confidence, avg_response_time_ms, search_success_rate, metrics_by_clearance, top_queries, created_at |
| **SANTE_SYSTEME** | id, auth_service_healthy, rag_service_healthy, social_service_healthy, database_healthy, database_connections, cache_hit_rate, error_rate, cpu_usage_percent, memory_usage_percent, disk_usage_percent, checked_at |

#### Domaine Social (Messagerie)

| Entité | Propriétés principales |
|---|---|
| **CANAL** | id, name, description, is_private, clearance_required, created_by_user_id, created_at |
| **MEMBRE_CANAL** | channel_id, user_id, joined_at |
| **CONVERSATION** | id, created_at |
| **PARTICIPANT_CONVERSATION** | user_id, conversation_id |
| **MESSAGE** | id, conversation_id, channel_id, sender_id, type, content, citation_data, sent_at |
| **NOTIFICATION_GAP** | id, channel_id, gap_id, theme, sent_at |

### 2.2 Associations et Cardinalités

```
=== Domaine Authentification ===

UTILISATEUR ──(1,1)────(0,1)── PROFIL_EMPLOYE
  "Un utilisateur possède au plus un profil employé"
  "Un profil employé appartient à exactement un utilisateur"

UTILISATEUR ──(1,1)────(0,n)── REFRESH_TOKEN
  "Un utilisateur possède zéro ou plusieurs refresh tokens"
  "Un refresh token appartient à exactement un utilisateur"

UTILISATEUR ──(1,1)────(0,n)── VERIFICATION_EMAIL
  "Un utilisateur possède zéro ou plusieurs tokens de vérification"
  "Un token de vérification appartient à exactement un utilisateur"

UTILISATEUR ──(0,1)────(0,n)── TENTATIVE_CONNEXION
  "Un utilisateur a zéro ou plusieurs tentatives de connexion"
  "Une tentative de connexion est liée à au plus un utilisateur"

UTILISATEUR ──(1,1)────(0,n)── JOURNAL_AUDIT_AUTH
  "Un utilisateur génère zéro ou plusieurs entrées d'audit"
  "Une entrée d'audit auth est liée à exactement un utilisateur"


=== Domaine RAG ===

DOCUMENT ──(1,1)────(1,n)── CHUNK_DOCUMENT
  "Un document contient un ou plusieurs chunks"
  "Un chunk appartient à exactement un document"

UTILISATEUR ──(1,1)────(0,n)── DOCUMENT          [uploaded_by_id]
  "Un utilisateur upload zéro ou plusieurs documents"
  "Un document est uploadé par exactement un utilisateur"

UTILISATEUR ──(1,1)────(0,n)── REQUETE_UTILISATEUR
  "Un utilisateur effectue zéro ou plusieurs requêtes"
  "Une requête est effectuée par exactement un utilisateur"

UTILISATEUR ──(1,1)────(0,n)── SESSION_RAG
  "Un utilisateur a zéro ou plusieurs sessions RAG"
  "Une session RAG appartient à exactement un utilisateur"


=== Domaine Social ===

CANAL ──(1,1)────(0,n)── MEMBRE_CANAL
  "Un canal a zéro ou plusieurs membres"
  "Un membre du canal est lié à exactement un canal"

UTILISATEUR ──(0,n)────(0,n)── MEMBRE_CANAL
  "Un utilisateur est membre de zéro ou plusieurs canaux"
  "Un membre du canal référence exactement un utilisateur"

CONVERSATION ──(1,1)────(2,n)── PARTICIPANT_CONVERSATION
  "Une conversation a au moins deux participants"
  "Un participant est lié à exactement une conversation"

UTILISATEUR ──(0,n)────(0,n)── PARTICIPANT_CONVERSATION
  "Un utilisateur participe à zéro ou plusieurs conversations"

CANAL ──(1,1)────(0,n)── MESSAGE
  "Un canal contient zéro ou plusieurs messages"
  "Un message de canal appartient à exactement un canal"

CONVERSATION ──(1,1)────(0,n)── MESSAGE
  "Une conversation contient zéro ou plusieurs messages"
  "Un message privé appartient à exactement une conversation"

UTILISATEUR ──(1,1)────(0,n)── MESSAGE           [sender_id]
  "Un utilisateur envoie zéro ou plusieurs messages"
  "Un message est envoyé par exactement un utilisateur"

CANAL ──(1,1)────(0,n)── NOTIFICATION_GAP
  "Un canal reçoit zéro ou plusieurs notifications de gap"
  "Une notification de gap est liée à exactement un canal"
```

### 2.3 Diagramme MCD (PlantUML)

```plantuml
@startuml SICS_MCD
!theme plain
skinparam linetype ortho
skinparam classFontSize 11

title SICS — Modèle Conceptuel des Données

' === AUTH DOMAIN ===
class UTILISATEUR <<auth>> {
  id : UUID <<PK>>
  --
  username : VARCHAR <<UNIQUE, NOT NULL>>
  email : VARCHAR <<UNIQUE, NOT NULL>>
  password_hash : VARCHAR <<NOT NULL>>
  role : ENUM {ADMIN, MANAGER, USER} <<NOT NULL>>
  clearance_level : INT [1-4] <<NOT NULL>>
  status : ENUM {ONLINE, OFFLINE} <<NOT NULL>>
  is_active : BOOLEAN <<NOT NULL>>
  email_verified : BOOLEAN <<NOT NULL>>
  avatar_url : VARCHAR <<NULL>>
  is_2fa_enabled : BOOLEAN <<NOT NULL>>
  totp_secret : VARCHAR <<NULL>>
  backup_codes_hash : VARCHAR <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
  updated_at : TIMESTAMP <<NOT NULL>>
}

class PROFIL_EMPLOYE <<auth>> {
  id : UUID <<PK>>
  --
  employee_id : VARCHAR <<NOT NULL>>
  first_name : VARCHAR <<NOT NULL>>
  last_name : VARCHAR <<NOT NULL>>
  display_name : VARCHAR <<NULL>>
  job_title : VARCHAR <<NULL>>
  department : VARCHAR <<NULL>>
  team : VARCHAR <<NULL>>
  phone : VARCHAR <<NULL>>
  office_location : VARCHAR <<NULL>>
  manager_id : VARCHAR <<NULL>>
  hired_at : TIMESTAMP <<NULL>>
}

class REFRESH_TOKEN <<auth>> {
  id : UUID <<PK>>
  --
  token_hash : VARCHAR <<UNIQUE, NOT NULL>>
  is_revoked : BOOLEAN <<NOT NULL>>
  expires_at : TIMESTAMP <<NOT NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class VERIFICATION_EMAIL <<auth>> {
  id : UUID <<PK>>
  --
  token : VARCHAR <<UNIQUE, NOT NULL>>
  expires_at : TIMESTAMP <<NOT NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class TENTATIVE_CONNEXION <<auth>> {
  id : UUID <<PK>>
  --
  email : VARCHAR <<NOT NULL>>
  ip_address : VARCHAR(45) <<NULL>>
  user_agent : VARCHAR <<NULL>>
  success : BOOLEAN <<NOT NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class JOURNAL_AUDIT_AUTH <<auth>> {
  id : UUID <<PK>>
  --
  action : VARCHAR(50) <<NOT NULL>>
  status : VARCHAR(20) <<NOT NULL>>
  reason : TEXT <<NULL>>
  timestamp : TIMESTAMP <<NOT NULL>>
}

' === RAG DOMAIN ===
class DOCUMENT <<rag>> {
  id : VARCHAR(36) <<PK>>
  --
  filename : VARCHAR(255) <<NOT NULL>>
  uploaded_by_id : VARCHAR(36) <<NOT NULL>>
  uploaded_by_clearance : INT <<NOT NULL>>
  content_type : VARCHAR(100) <<NOT NULL>>
  file_size : INT <<NOT NULL>>
  clearance_level : INT [1-4] <<NOT NULL>>
  status : VARCHAR(20) <<NOT NULL>>
  error_message : TEXT <<NULL>>
  progress_current : INT <<NOT NULL>>
  progress_total : INT <<NOT NULL>>
  processing_phase : VARCHAR(50) <<NULL>>
  document_metadata : JSON <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
  updated_at : TIMESTAMP <<NOT NULL>>
}

class CHUNK_DOCUMENT <<rag>> {
  id : VARCHAR(36) <<PK>>
  --
  content : TEXT <<NOT NULL>>
  chunk_index : INT <<NOT NULL>>
  embedding : JSON <<NULL>>
  embedding_model : VARCHAR(255) <<NULL>>
  char_count : INT <<NOT NULL>>
  token_count : INT <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
  updated_at : TIMESTAMP <<NOT NULL>>
}

class REQUETE_UTILISATEUR <<rag>> {
  id : VARCHAR(36) <<PK>>
  --
  user_id : VARCHAR(36) <<NOT NULL>>
  user_clearance : INT <<NOT NULL>>
  query_text : TEXT <<NOT NULL>>
  answer : TEXT <<NULL>>
  confidence_score : FLOAT <<NULL>>
  found_in_documents : BOOLEAN <<NOT NULL>>
  is_gap : BOOLEAN <<NOT NULL>>
  gap_reason : VARCHAR(255) <<NULL>>
  used_chunk_ids : JSON <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class SESSION_RAG <<rag>> {
  id : VARCHAR(36) <<PK>>
  --
  user_id : VARCHAR(36) <<NOT NULL>>
  user_clearance : INT <<NOT NULL>>
  context_documents : JSON <<NULL>>
  conversation_history : JSON <<NULL>>
  is_active : BOOLEAN <<NOT NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
  updated_at : TIMESTAMP <<NOT NULL>>
  expires_at : TIMESTAMP <<NULL>>
}

' === ADMIN DOMAIN ===
class JOURNAL_AUDIT_ADMIN <<admin>> {
  id : VARCHAR(36) <<PK>>
  --
  user_id : VARCHAR(36) <<NOT NULL>>
  action : VARCHAR(50) <<NOT NULL>>
  resource_type : VARCHAR(100) <<NOT NULL>>
  resource_id : VARCHAR(36) <<NULL>>
  changes : JSON <<NULL>>
  reason : TEXT <<NULL>>
  ip_address : VARCHAR(45) <<NULL>>
  user_agent : VARCHAR(500) <<NULL>>
  status : VARCHAR(20) <<NOT NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class ANALYSE_GAP <<admin>> {
  id : VARCHAR(36) <<PK>>
  --
  analysis_date : TIMESTAMP <<NOT NULL>>
  date_from : TIMESTAMP <<NOT NULL>>
  date_to : TIMESTAMP <<NOT NULL>>
  total_queries : INT <<NOT NULL>>
  gap_queries : INT <<NOT NULL>>
  gap_percentage : FLOAT <<NOT NULL>>
  top_gaps : JSON <<NULL>>
  by_clearance : JSON <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class SNAPSHOT_ANALYTIQUE <<admin>> {
  id : VARCHAR(36) <<PK>>
  --
  period : VARCHAR(20) <<NOT NULL>>
  period_start : TIMESTAMP <<NOT NULL>>
  period_end : TIMESTAMP <<NOT NULL>>
  total_users : INT <<NOT NULL>>
  active_users : INT <<NOT NULL>>
  total_queries : INT <<NOT NULL>>
  total_documents : INT <<NOT NULL>>
  avg_query_confidence : FLOAT <<NULL>>
  avg_response_time_ms : FLOAT <<NULL>>
  search_success_rate : FLOAT <<NULL>>
  metrics_by_clearance : JSON <<NULL>>
  top_queries : JSON <<NULL>>
  created_at : TIMESTAMP <<NOT NULL>>
}

class SANTE_SYSTEME <<admin>> {
  id : VARCHAR(36) <<PK>>
  --
  auth_service_healthy : BOOLEAN <<NOT NULL>>
  rag_service_healthy : BOOLEAN <<NOT NULL>>
  social_service_healthy : BOOLEAN <<NOT NULL>>
  database_healthy : BOOLEAN <<NOT NULL>>
  database_connections : INT <<NULL>>
  cache_hit_rate : FLOAT <<NULL>>
  error_rate : FLOAT <<NULL>>
  cpu_usage_percent : FLOAT <<NULL>>
  memory_usage_percent : FLOAT <<NULL>>
  disk_usage_percent : FLOAT <<NULL>>
  checked_at : TIMESTAMP <<NOT NULL>>
}

' === SOCIAL DOMAIN ===
class CANAL <<social>> {
  id : VARCHAR(36) <<PK>>
  --
  name : VARCHAR <<NOT NULL>>
  description : VARCHAR <<NULL>>
  is_private : BOOLEAN <<NOT NULL>>
  clearance_required : INT [1-4] <<NOT NULL>>
  created_by_user_id : VARCHAR <<NOT NULL>>
  created_at : DATETIME <<NOT NULL>>
}

class MEMBRE_CANAL <<social>> {
  channel_id : VARCHAR <<PK, FK>>
  user_id : VARCHAR <<PK, FK>>
  --
  joined_at : DATETIME <<NOT NULL>>
}

class CONVERSATION <<social>> {
  id : VARCHAR(36) <<PK>>
  --
  created_at : DATETIME <<NOT NULL>>
}

class PARTICIPANT_CONVERSATION <<social>> {
  user_id : VARCHAR <<PK, FK>>
  conversation_id : VARCHAR <<PK, FK>>
}

class MESSAGE <<social>> {
  id : VARCHAR(36) <<PK>>
  --
  conversation_id : VARCHAR(36) <<NULL, FK>>
  channel_id : VARCHAR(36) <<NULL, FK>>
  sender_id : VARCHAR <<NOT NULL>>
  type : ENUM {TEXT, CITATION, GAP_NOTIFICATION, SYSTEM} <<NOT NULL>>
  content : VARCHAR <<NOT NULL>>
  citation_data : JSON <<NULL>>
  sent_at : DATETIME <<NOT NULL>>
}

class NOTIFICATION_GAP <<social>> {
  id : VARCHAR(36) <<PK>>
  --
  gap_id : VARCHAR <<NOT NULL>>
  theme : VARCHAR <<NOT NULL>>
  sent_at : DATETIME <<NOT NULL>>
}

' === RELATIONSHIPS ===

UTILISATEUR "1,1" -- "0,1" PROFIL_EMPLOYE : possède >
UTILISATEUR "1,1" -- "0,n" REFRESH_TOKEN : génère >
UTILISATEUR "1,1" -- "0,n" VERIFICATION_EMAIL : génère >
UTILISATEUR "0,1" -- "0,n" TENTATIVE_CONNEXION : a >
UTILISATEUR "1,1" -- "0,n" JOURNAL_AUDIT_AUTH : produit >
UTILISATEUR "1,1" -- "0,n" REQUETE_UTILISATEUR : effectue >
UTILISATEUR "1,1" -- "0,n" SESSION_RAG : maintient >

DOCUMENT "1,1" -- "1,n" CHUNK_DOCUMENT : contient >
UTILISATEUR "1,1" -- "0,n" DOCUMENT : upload >

CANAL "1,1" -- "0,n" MEMBRE_CANAL : contient >
UTILISATEUR "0,n" -- "0,n" MEMBRE_CANAL : est membre de >

CONVERSATION "1,1" -- "2,n" PARTICIPANT_CONVERSATION : rassemble >
UTILISATEUR "0,n" -- "0,n" PARTICIPANT_CONVERSATION : participe à >

CANAL "1,1" -- "0,n" MESSAGE : reçoit >
CONVERSATION "1,1" -- "0,n" MESSAGE : contient >
UTILISATEUR "1,1" -- "0,n" MESSAGE : envoie >
CANAL "1,1" -- "0,n" NOTIFICATION_GAP : reçoit >

@enduml
```

---

## 3. Modèle Logique des Données (MLD) & Modèle Physique des Données (MPD)

### 3.1 MCD → MLD : Transformation des associations

| Association | Type | Transformation MLD |
|---|---|---|
| UTILISATEUR 1,1 ── 0,1 PROFIL_EMPLOYE | Identifiante (1:1) | Clé étrangère `user_id` dans `employee_profiles` avec contrainte UNIQUE |
| UTILISATEUR 1,1 ── 0,n REFRESH_TOKEN | Non-identifiante (1:n) | Clé étrangère `user_id` dans `refresh_tokens` |
| UTILISATEUR 1,1 ── 0,n VERIFICATION_EMAIL | Non-identifiante (1:n) | Clé étrangère `user_id` dans `email_verifications` |
| UTILISATEUR 0,1 ── 0,n TENTATIVE_CONNEXION | Non-identifiante (1:n) | Clé étrangère `user_id` dans `login_attempts` |
| UTILISATEUR 1,1 ── 0,n JOURNAL_AUDIT | Non-identifiante (1:n) | Clé étrangère `user_id` dans `audit_logs` |
| UTILISATEUR 1,1 ── 0,n DOCUMENT | Non-identifiante (1:n) | Clé étrangère `uploaded_by_id` dans `documents` |
| UTILISATEUR 1,1 ── 0,n REQUETE_UTILISATEUR | Non-identifiante (1:n) | Clé étrangère `user_id` dans `user_queries` |
| UTILISATEUR 1,1 ── 0,n SESSION_RAG | Non-identifiante (1:n) | Clé étrangère `user_id` dans `rag_sessions` |
| DOCUMENT 1,1 ── 1,n CHUNK_DOCUMENT | Non-identifiante (1:n) | Clé étrangère `document_id` dans `document_chunks` avec ON DELETE CASCADE |
| **CANAL 0,n ── 0,n UTILISATEUR** | **Associative (M:N)** | **Table de jonction `channel_members`** avec PK composite `(channel_id, user_id)` |
| **CONVERSATION 2,n ── 0,n UTILISATEUR** | **Associative (M:N)** | **Table de jonction `user_conversations`** avec PK composite `(user_id, conversation_id)` |
| CANAL 1,1 ── 0,n MESSAGE | Non-identifiante (1:n) | Clé étrangère `channel_id` dans `messages` |
| CONVERSATION 1,1 ── 0,n MESSAGE | Non-identifiante (1:n) | Clé étrangère `conversation_id` dans `messages` |
| UTILISATEUR 1,1 ── 0,n MESSAGE | Non-identifiante (1:n) | Clé étrangère `sender_id` dans `messages` |
| CANAL 1,1 ── 0,n NOTIFICATION_GAP | Non-identifiante (1:n) | Clé étrangère `channel_id` dans `gap_notifications` |

### 3.2 MPD — DDL SQL pour les 4 instances PostgreSQL

#### 3.2.1 Auth Service — `sics_auth`

```sql
-- ============================================================
-- SICS AUTH SERVICE — Modèle Physique des Données
-- Engine: PostgreSQL 16 | ORM: Prisma
-- ============================================================

-- Énumérations
CREATE TYPE "Role" AS ENUM ('ADMIN', 'MANAGER', 'USER');
CREATE TYPE "Status" AS ENUM ('ONLINE', 'OFFLINE');

-- ── Table: users ──────────────────────────────────────────────
CREATE TABLE "users" (
    "id"                TEXT NOT NULL PRIMARY KEY,  -- UUID généré par Prisma
    "username"          TEXT NOT NULL,
    "email"             TEXT NOT NULL,
    "password_hash"     TEXT NOT NULL,
    "role"              "Role" NOT NULL DEFAULT 'USER',
    "clearance_level"   INTEGER NOT NULL DEFAULT 1,
    "status"            "Status" NOT NULL DEFAULT 'OFFLINE',
    "is_active"         BOOLEAN NOT NULL DEFAULT true,
    "email_verified"    BOOLEAN NOT NULL DEFAULT false,
    "avatar_url"        TEXT,
    "is_2fa_enabled"    BOOLEAN NOT NULL DEFAULT false,
    "totp_secret"       TEXT,
    "backup_codes_hash" TEXT,
    "created_at"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_username_key" UNIQUE ("username"),
    CONSTRAINT "users_email_key"    UNIQUE ("email"),
    CONSTRAINT "users_clearance_level_check" CHECK ("clearance_level" >= 1 AND "clearance_level" <= 4)
);

CREATE INDEX "idx_users_role"       ON "users"("role");
CREATE INDEX "idx_users_status"     ON "users"("status");
CREATE INDEX "idx_users_is_active"  ON "users"("is_active");

-- Trigger: mise à jour automatique de updated_at
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_timestamp_users
    BEFORE UPDATE ON "users"
    FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();

-- ── Table: employee_profiles ──────────────────────────────────
CREATE TABLE "employee_profiles" (
    "id"              TEXT NOT NULL PRIMARY KEY,
    "user_id"         TEXT NOT NULL,
    "employee_id"     TEXT NOT NULL,
    "first_name"      TEXT NOT NULL,
    "last_name"       TEXT NOT NULL,
    "display_name"    TEXT,
    "job_title"       TEXT,
    "department"      TEXT,
    "team"            TEXT,
    "phone"           TEXT,
    "office_location" TEXT,
    "manager_id"      TEXT,
    "hired_at"        TIMESTAMP(3),

    CONSTRAINT "employee_profiles_user_id_key" UNIQUE ("user_id"),
    CONSTRAINT "employee_profiles_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

-- ── Table: refresh_tokens ─────────────────────────────────────
CREATE TABLE "refresh_tokens" (
    "id"          TEXT NOT NULL PRIMARY KEY,
    "user_id"     TEXT NOT NULL,
    "token_hash"  TEXT NOT NULL,
    "is_revoked"  BOOLEAN NOT NULL DEFAULT false,
    "expires_at"  TIMESTAMP(3) NOT NULL,
    "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_token_hash_key" UNIQUE ("token_hash"),
    CONSTRAINT "refresh_tokens_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE INDEX "idx_refresh_tokens_user_id" ON "refresh_tokens"("user_id");

-- ── Table: email_verifications ────────────────────────────────
CREATE TABLE "email_verifications" (
    "id"          TEXT NOT NULL PRIMARY KEY,
    "user_id"     TEXT NOT NULL,
    "token"       TEXT NOT NULL,
    "expires_at"  TIMESTAMP(3) NOT NULL,
    "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verifications_token_key" UNIQUE ("token"),
    CONSTRAINT "email_verifications_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

-- ── Table: login_attempts ─────────────────────────────────────
CREATE TABLE "login_attempts" (
    "id"          TEXT NOT NULL PRIMARY KEY,
    "user_id"     TEXT,
    "email"       TEXT NOT NULL,
    "ip_address"  TEXT,
    "user_agent"  TEXT,
    "success"     BOOLEAN NOT NULL,
    "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "login_attempts_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL
);

-- ── Table: audit_logs ─────────────────────────────────────────
CREATE TABLE "audit_logs" (
    "id"          TEXT NOT NULL PRIMARY KEY,
    "user_id"     TEXT NOT NULL,
    "action"      TEXT NOT NULL,
    "status"      TEXT NOT NULL,
    "reason"      TEXT,
    "timestamp"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_user_id_fkey"
        FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE INDEX "idx_audit_logs_user_id_timestamp" ON "audit_logs"("user_id", "timestamp");
CREATE INDEX "idx_audit_logs_action"           ON "audit_logs"("action");
```

#### 3.2.2 RAG Service — `sics_rag`

```sql
-- ============================================================
-- SICS RAG SERVICE — Modèle Physique des Données
-- Engine: PostgreSQL 16 | ORM: SQLAlchemy + Alembic
-- ============================================================

-- ── Table: documents ──────────────────────────────────────────
CREATE TABLE documents (
    id                      VARCHAR(36) NOT NULL PRIMARY KEY,
    filename                VARCHAR(255) NOT NULL,
    uploaded_by_id          VARCHAR(36) NOT NULL,
    uploaded_by_clearance   INTEGER NOT NULL,
    content_type            VARCHAR(100) NOT NULL,
    file_size               INTEGER NOT NULL,
    clearance_level         INTEGER NOT NULL DEFAULT 1,
    status                  VARCHAR(20) NOT NULL DEFAULT 'processing',
    error_message           TEXT,
    progress_current        INTEGER NOT NULL DEFAULT 0,
    progress_total          INTEGER NOT NULL DEFAULT 0,
    processing_phase        VARCHAR(50),
    source_url              VARCHAR(2048),
    metadata                JSON,    -- Nom logique: document_metadata
    created_at              TIMESTAMP NOT NULL DEFAULT now(),
    updated_at              TIMESTAMP NOT NULL DEFAULT now(),

    CONSTRAINT chk_documents_status CHECK (status IN ('processing', 'completed', 'failed')),
    CONSTRAINT chk_documents_clearance CHECK (clearance_level >= 1 AND clearance_level <= 4)
);

CREATE INDEX idx_documents_uploaded_by_id ON documents(uploaded_by_id);
CREATE INDEX idx_documents_status         ON documents(status);
CREATE INDEX idx_documents_clearance      ON documents(clearance_level);

-- ── Table: document_chunks ────────────────────────────────────
CREATE TABLE document_chunks (
    id                VARCHAR(36) NOT NULL PRIMARY KEY,
    document_id       VARCHAR(36) NOT NULL,
    content           TEXT NOT NULL,
    chunk_index       INTEGER NOT NULL,
    embedding         JSON,
    embedding_model   VARCHAR(255),
    char_count        INTEGER NOT NULL,
    token_count       INTEGER,
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP NOT NULL DEFAULT now(),

    CONSTRAINT fk_document_chunks_document
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

CREATE INDEX idx_document_chunks_document_id ON document_chunks(document_id);

-- ── Table: user_queries ───────────────────────────────────────
CREATE TABLE user_queries (
    id                  VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id             VARCHAR(36) NOT NULL,
    user_clearance      INTEGER NOT NULL,
    query_text          TEXT NOT NULL,
    answer              TEXT,
    confidence_score    FLOAT,
    found_in_documents  BOOLEAN NOT NULL DEFAULT false,
    is_gap              BOOLEAN NOT NULL DEFAULT false,
    gap_reason          VARCHAR(255),
    used_chunk_ids      JSON,
    created_at          TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_user_queries_user_id     ON user_queries(user_id);
CREATE INDEX idx_user_queries_created_at  ON user_queries(created_at);
CREATE INDEX idx_user_queries_is_gap      ON user_queries(is_gap);

-- ── Table: rag_sessions ───────────────────────────────────────
CREATE TABLE rag_sessions (
    id                    VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id               VARCHAR(36) NOT NULL,
    user_clearance        INTEGER NOT NULL,
    context_documents     JSON,
    conversation_history  JSON,
    is_active             BOOLEAN NOT NULL DEFAULT true,
    created_at            TIMESTAMP NOT NULL DEFAULT now(),
    updated_at            TIMESTAMP NOT NULL DEFAULT now(),
    expires_at            TIMESTAMP
);

CREATE INDEX idx_rag_sessions_user_id ON rag_sessions(user_id);
```

#### 3.2.3 Admin Service — `sics_admin`

```sql
-- ============================================================
-- SICS ADMIN SERVICE — Modèle Physique des Données
-- Engine: PostgreSQL 16 | ORM: SQLAlchemy + Alembic
-- ============================================================

-- ── Table: audit_logs ─────────────────────────────────────────
CREATE TABLE audit_logs (
    id              VARCHAR(36) NOT NULL PRIMARY KEY,
    user_id         VARCHAR(36) NOT NULL,
    action          VARCHAR(50) NOT NULL,
    resource_type   VARCHAR(100) NOT NULL,
    resource_id     VARCHAR(36),
    changes         JSON,
    reason          TEXT,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    status          VARCHAR(20) NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),

    CONSTRAINT chk_audit_logs_status CHECK (status IN ('SUCCESS', 'FAILURE'))
);

CREATE INDEX idx_audit_user_id_created     ON audit_logs(user_id, created_at);
CREATE INDEX idx_audit_action              ON audit_logs(action);
CREATE INDEX idx_audit_resource            ON audit_logs(resource_type, resource_id);

-- ── Table: gap_analyses ──────────────────────────────────────
CREATE TABLE gap_analyses (
    id              VARCHAR(36) NOT NULL PRIMARY KEY,
    analysis_date   TIMESTAMP NOT NULL DEFAULT now(),
    date_from       TIMESTAMP NOT NULL,
    date_to         TIMESTAMP NOT NULL,
    total_queries   INTEGER NOT NULL,
    gap_queries     INTEGER NOT NULL,
    gap_percentage  FLOAT NOT NULL,
    top_gaps        JSON,
    by_clearance    JSON,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_gap_analysis_date ON gap_analyses(analysis_date);

-- ── Table: analytics_snapshots ────────────────────────────────
CREATE TABLE analytics_snapshots (
    id                      VARCHAR(36) NOT NULL PRIMARY KEY,
    period                  VARCHAR(20) NOT NULL,
    period_start            TIMESTAMP NOT NULL,
    period_end              TIMESTAMP NOT NULL,
    total_users             INTEGER NOT NULL,
    active_users            INTEGER NOT NULL,
    total_queries           INTEGER NOT NULL,
    total_documents         INTEGER NOT NULL,
    avg_query_confidence    FLOAT,
    avg_response_time_ms    FLOAT,
    search_success_rate     FLOAT,
    metrics_by_clearance    JSON,
    top_queries             JSON,
    created_at              TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_analytics_period ON analytics_snapshots(period, period_start);

-- ── Table: system_health ─────────────────────────────────────
CREATE TABLE system_health (
    id                      VARCHAR(36) NOT NULL PRIMARY KEY,
    auth_service_healthy    BOOLEAN NOT NULL DEFAULT true,
    rag_service_healthy     BOOLEAN NOT NULL DEFAULT true,
    social_service_healthy  BOOLEAN NOT NULL DEFAULT true,
    database_healthy        BOOLEAN NOT NULL DEFAULT true,
    database_connections    INTEGER,
    cache_hit_rate          FLOAT,
    error_rate              FLOAT,
    cpu_usage_percent       FLOAT,
    memory_usage_percent    FLOAT,
    disk_usage_percent      FLOAT,
    checked_at              TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_system_health_checked ON system_health(checked_at);
```

#### 3.2.4 Social Service — `sics_social`

```sql
-- ============================================================
-- SICS SOCIAL SERVICE — Modèle Physique des Données
-- Engine: PostgreSQL 16 | ORM: Prisma
-- ============================================================

-- Énumérations
CREATE TYPE "MessageType" AS ENUM ('TEXT', 'CITATION', 'GAP_NOTIFICATION', 'SYSTEM');

-- ── Table: channels ───────────────────────────────────────────
CREATE TABLE "channels" (
    "id"                   TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "name"                 TEXT NOT NULL,
    "description"          TEXT,
    "is_private"           BOOLEAN NOT NULL DEFAULT false,
    "clearance_required"   INTEGER NOT NULL DEFAULT 1,
    "created_by_user_id"   TEXT NOT NULL,
    "created_at"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "channels_clearance_required_check"
        CHECK ("clearance_required" >= 1 AND "clearance_required" <= 4)
);

CREATE INDEX "idx_channels_clearance_required" ON "channels"("clearance_required");

-- ── Table: channel_members (table de jonction M:N) ────────────
CREATE TABLE "channel_members" (
    "channel_id"  TEXT NOT NULL,
    "user_id"     TEXT NOT NULL,
    "joined_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY ("channel_id", "user_id"),
    CONSTRAINT "channel_members_channel_id_fkey"
        FOREIGN KEY ("channel_id") REFERENCES "channels"("id") ON DELETE CASCADE
);

-- ── Table: conversations ─────────────────────────────────────
CREATE TABLE "conversations" (
    "id"          TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "created_at"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Table: user_conversations (table de jonction M:N) ─────────
CREATE TABLE "user_conversations" (
    "user_id"          TEXT NOT NULL,
    "conversation_id"  TEXT NOT NULL,

    PRIMARY KEY ("user_id", "conversation_id"),
    CONSTRAINT "user_conversations_conversation_id_fkey"
        FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE
);

-- ── Table: messages ───────────────────────────────────────────
CREATE TABLE "messages" (
    "id"               TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "conversation_id"  TEXT,
    "channel_id"       TEXT,
    "sender_id"        TEXT NOT NULL,
    "type"             "MessageType" NOT NULL DEFAULT 'TEXT',
    "content"          TEXT NOT NULL,
    "citation_data"    JSONB,
    "sent_at"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_channel_id_fkey"
        FOREIGN KEY ("channel_id") REFERENCES "channels"("id") ON DELETE CASCADE,
    CONSTRAINT "messages_conversation_id_fkey"
        FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE
);

CREATE INDEX "idx_messages_sender_id"       ON "messages"("sender_id");
CREATE INDEX "idx_messages_channel_id"      ON "messages"("channel_id");
CREATE INDEX "idx_messages_conversation_id" ON "messages"("conversation_id");

-- ── Table: gap_notifications ──────────────────────────────────
CREATE TABLE "gap_notifications" (
    "id"          TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid(),
    "channel_id"  TEXT NOT NULL,
    "gap_id"      TEXT NOT NULL,
    "theme"       TEXT NOT NULL,
    "sent_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gap_notifications_channel_id_fkey"
        FOREIGN KEY ("channel_id") REFERENCES "channels"("id") ON DELETE CASCADE
);

CREATE INDEX "idx_gap_notifications_channel_id" ON "gap_notifications"("channel_id");
```

---

## 4. Architecture Système Globale

### 4.1 Diagramme d'Architecture de Déploiement (Mermaid)

```mermaid
flowchart TB
    subgraph EXT["🌐 Extérieur"]
        BROWSER["🖥️ Navigateur\n(Browser SPA)"]
    end

    subgraph DMZ["🔒 DMZ — Port 80/8443"]
        NGINX["⚙️ NGINX Gateway\nnginx:stable-alpine\nPorts: 80 → 443 redirect\nSSL auto-signé"]
    end

    subgraph APP["📦 Conteneurs Application"]
        direction LR

        subgraph AUTH_SVC["🔐 Auth Service"]
            AUTH["auth-service\nNode.js / Express\nPort 3001"]
        end

        subgraph RAG_SVC["🧠 RAG Service"]
            RAG["rag-service\nPython / FastAPI\nPort 8001"]
        end

        subgraph ADMIN_SVC["📊 Admin Service"]
            ADMIN["admin-service\nPython / FastAPI\nPort 8002"]
        end

        subgraph SOCIAL_SVC["💬 Social Service"]
            SOCIAL["social-service\nNestJS / Socket.IO\nPort 3002"]
        end

        subgraph FE_SVC["🖥️ Frontend"]
            FE["frontend\nReact / Vite\nPort 5173"]
        end
    end

    subgraph DATA["🗄️ Données"]
        direction LR

        AUTH_DB[("🔐 auth-db\nPostgreSQL 16\nPort 5433")]
        RAG_DB[("🧠 rag-db\nPostgreSQL 16\nPort 5434")]
        ADMIN_DB[("📊 admin-db\nPostgreSQL 16\nPort 5435")]
        SOCIAL_DB[("💬 social-db\nPostgreSQL 16\nPort 5436")]
        QDRANT[("🔢 Qdrant\nVector DB\nPort 6333/6334")]
    end

    subgraph OBS["📡 Observabilité"]
        direction LR
        PROM["Prometheus\nPort 9090"]
        LOKI["Loki\nPort 3100"]
        PROMTAIL["Promtail\n(log shipper)"]
        GRAFANA["Grafana\nPort 3000"]
    end

    BROWSER -->|"HTTPS"| NGINX

    NGINX -->|"/api/auth/*"| AUTH
    NGINX -->|"/api/rag/*"| RAG
    NGINX -->|"/api/admin/*"| ADMIN
    NGINX -->|"/api/social/*"| SOCIAL
    NGINX -->|"/avatars/*"| AUTH
    NGINX -->|"/" SPA"| FE
    NGINX -.->|"WebSocket upgrade\n/api/social/socket.io"| SOCIAL

    AUTH --> AUTH_DB
    RAG --> RAG_DB
    RAG --> QDRANT
    ADMIN --> ADMIN_DB
    SOCIAL --> SOCIAL_DB

    ADMIN -.->|"HTTP: fetch gaps\n& analytics"| RAG
    ADMIN -.->|"HTTP: stats"| SOCIAL

    PROMTAIL -.->|"push logs"| LOKI
    PROM -.->|"query metrics"| GRAFANA
    LOKI -.->|"query logs"| GRAFANA
```

### 4.2 Matrice de Routage Nginx

| Chemin entrant | Upstream | Protocole | Notes |
|---|---|---|---|
| `GET /` | frontend:5173 | HTTP + WebSocket (HMR) | SPA React/Vite |
| `/api/auth/*` | auth-service:3001 | HTTP | Headers: Authorization proxy |
| `/api/auth/register` | auth-service:3001 | HTTP | Rate limit: 3/h |
| `/api/auth/login` | auth-service:3001 | HTTP | Rate limit: 5/15min |
| `/avatars/*` | auth-service:3001 | HTTP | Static file serving |
| `/api/rag/*` | rag-service:8001 | HTTP | client_max_body_size=100M |
| `/api/rag/ws` | rag-service:8001 | WebSocket | Upgrade headers |
| `/api/admin/*` | admin-service:8002 | HTTP | — |
| `/api/social/*` | social-service:3002 | HTTP + WS | Socket.IO |
| `/api/social/socket.io/*` | social-service:3002 | WebSocket | Upgrade headers |

### 4.3 Matrice de Sécurité Inter-Services

| Service source | Service cible | Mécanisme d'authentification | En-tête |
|---|---|---|---|
| Frontend | Auth Service | JWT Bearer (access token) | `Authorization: Bearer <jwt>` |
| Frontend | RAG Service | JWT Bearer (access token) | `Authorization: Bearer <jwt>` |
| Frontend | Social Service | JWT Bearer (access token) | `Authorization: Bearer <jwt>` + Socket.IO handshake auth |
| Frontend | Admin Service | JWT Bearer (access token) | `Authorization: Bearer <jwt>` |
| Admin Service | RAG Service | JWT Bearer (access token) | `Authorization: Bearer <jwt>` |
| Admin Service | Social Service | Token interne fixe | `Authorization: Bearer <INTERNAL_SERVICE_TOKEN>` |
| Auth Service | Admin Service | Token interne fixe | `Authorization: Bearer <INTERNAL_SERVICE_TOKEN>` |
| Nginx | Tous les services | Proxy pass (pas d'auth ajoutée) | Proxy headers (X-Real-IP, X-Forwarded-For) |

### 4.4 Matrice des Bases de Données

| Base de données | Service | ORM | Port d'accès Docker | Pool de connexions |
|---|---|---|---|---|
| `sics_auth` | auth-service | Prisma Client | 5433 | Managed by Prisma |
| `sics_rag` | rag-service | SQLAlchemy (psycopg) | 5434 | pool_pre_ping=True |
| `sics_admin` | admin-service | SQLAlchemy (psycopg) | 5435 | pool_pre_ping=True |
| `sics_social` | social-service | Prisma Client | 5436 | Managed by Prisma |
| `qdrant` | rag-service | QdrantClient (REST) | 6333/6334 | Lazy-initialized singleton |

### 4.5 Stack d'Observabilité

```mermaid
flowchart LR
    subgraph CONTAINERS["Conteneurs Docker"]
        C1["auth-service"]
        C2["rag-service"]
        C3["admin-service"]
        C4["social-service"]
        C5["nginx"]
    end

    PT["📦 Promtail\nScrape logs Docker\n→ /var/lib/docker/containers/*"]
    LK["📊 Loki\nStockage logs\nTSDB + compaction"]
    PR["📈 Prometheus\nScrape métriques\ntoutes les 15s"]
    GF["📉 Grafana\nDashboards\nadmin/admin"]

    CONTAINERS -->|"logs stdout/stderr"| PT
    PT -->|"push /loki/api/v1/push"| LK
    PR -.->|"scrape"| LK
    GF -.->|"Loki datasource\nhttp://loki:3100"| LK
    GF -.->|"Prometheus datasource\nhttp://prometheus:9090"| PR
```

**Configuration Grafana :**
- Datasource par défaut : Prometheus
- Datasource secondaire : Loki
- Dashboards pré-provisionnés : `transcendence-overview.json`
- Authentification : admin/admin (désactivé en production)

---

## 5. Logique de Gestion

### 5.1 Enforcement Multi-Tenant par Niveau d'Habilitation

Le système implémente un modèle de contrôle d'accès hiérarchique à **4 niveaux** :

| Niveau | Libellé | Couleur | Droits d'accès |
|---|---|---|---|
| 1 | PUBLIC | Vert | Accès de base. Peut voir les documents de niveau 1 uniquement. |
| 2 | INTERNE | Bleu | Peut voir les documents de niveau 1-2. Accès aux canaux de niveau ≤ 2. |
| 3 | CONFIDENTIEL | Orange | Peut voir les documents de niveau 1-3. Accès aux canaux de niveau ≤ 3. |
| 4 | SECRET | Rouge | Accès total. Peut voir tous les documents et canaux. |

#### Règles d'affectation automatique

**Code source :** `auth.service.ts` → `determineClearanceLevel()`

```
Si un clearance_level est fourni explicitement → valider et utiliser (borné entre 1 et 4)
Sinon, selon le rôle :
  ADMIN   → clearance_level = 4 (Secret)
  MANAGER → clearance_level = 3 (Confidentiel)
  USER    → clearance_level = 1 (Public)
```

**Exception :** L'email correspondant à `FIRST_ADMIN_EMAIL` reçoit automatiquement le rôle `ADMIN` et clearance 4 lors de l'inscription, quelle que soit la valeur fournie.

#### Points d'application du filtrage

**A. Documents (RAG Service) — `documents.py`**

```
Liste des documents (GET /documents/) :
  - Si rôle != ADMIN → filtre WHERE uploaded_by_id = user_id (ne voit que ses propres docs)
  - Si rôle = ADMIN → voit tous les documents

Accès à un document (GET /documents/{doc_id}) :
  - Vérification : document.clearance_level ≤ user.clearance_level
  - Sinon → 403 Forbidden "Insufficient clearance to access this document"

Suppression (DELETE /documents/{doc_id}) :
  - Autorisé si uploaded_by_id == user_id OU rôle == ADMIN
  - Sinon → 403 Forbidden
```

**B. Recherche vectorielle (RAG Service) — `search.py`, `rag.py`**

```
Après la recherche Qdrant :
  allowed_results = [r for r in vector_results
                     if r.get("clearance_level", 1) <= user_clearance]

Seuls les chunks dont le clearance_level ≤ clearance de l'utilisateur sont retournés.
Les chunks de documents classifiés au-dessus du niveau de l'utilisateur sont filtrés.
```

**C. Canaux (Social Service) — `chat.service.ts`**

```
Création de canal :
  - clearance_required est borné entre 1 et 4 (Math.min(clearance_required || 1, 4))

Liste des canaux (GET /chat/channels) :
  - Retourne les canaux où :
    (a) L'utilisateur est déjà membre, OU
    (b) Le canal est public (is_private=false) ET clearance_required ≤ user.clearance_level

Rejoindre un canal :
  - Vérification : user.clearance_level ≥ channel.clearance_required
  - Sinon → 403 Forbidden "Insufficient clearance level. Required: X, You have: Y"

Envoi de messages :
  - Vérification : l'utilisateur est membre du canal (channel_members)
  - Sinon → 403 Forbidden "Not a member of this channel"
```

**D. Requêtes RAG (RAG Service) — `rag.py`**

```
Génération RAG :
  - Vérification : request.user_clearance == user_data["clearance_level"]
  - Sinon → 403 Forbidden "Clearance level mismatch"
  - Empêche la falsification du niveau d'habilitation côté client
```

**E. Analytics (RAG Service) — `analytics.py`**

```
Accès aux données analytiques :
  - Vérification : user_id == user_data["user_id"] OU user_data["role"] == "ADMIN"
  - Sinon → 403 Forbidden "Cannot access other user's analytics"
```

### 5.2 Cycle de Vie de la Vérification 2FA

```
┌──────────────────────────────────────────────────────────────────────────┐
│                    CYCLE DE VIE 2FA — SICS                              │
└──────────────────────────────────────────────────────────────────────────┘

PHASE 1 : CONFIGURATION (Setup)
═══════════════════════════════

Utilisateur authentifié (token access valide)
    │
    ├── POST /api/auth/2fa/setup
    │   → AuthService.setup2FA(userId)
    │   → speakeasy.generateSecret({ name: "SICS (email)", issuer: "SICS", length: 32 })
    │   → QRCode.toDataURL(secret.otpauth_url)
    │   → Génère 10 codes de secours (randomBytes(4).toString('hex').toUpperCase())
    │   → Retourne { secret: base32, qrCode: dataURL, backupCodes: [...] }
    │
    ├── L'utilisateur scanne le QR code avec une application d'authentification
    │
    └── POST /api/auth/2fa/confirm { code, secret }
        → authenticateToken middleware (vérifie le token d'accès)
        → AuthService.confirm2FA(userId, code, secret)
        │   → speakeasy.totp.verify({ secret, encoding: 'base32', token: code, window: 2 })
        │   → Si invalide → 400 "Invalid 2FA code"
        │   → Hash les 10 backup codes (bcryptjs)
        │   → UPDATE users SET is_2fa_enabled=true, totp_secret=secret,
        │       backup_codes_hash=hash
        │   → Retourne { message, backupCodes: [...] }
        │
        └── L'utilisateur doit sauvegarder les codes de secours

PHASE 2 : AUTHENTIFICATION (Login avec 2FA)
════════════════════════════════════════════

POST /api/auth/login { email, password }
    │
    ├── AuthService.authenticate()
    │   → Vérifie email/password (bcryptjs compare)
    │   → Vérifie is_active (compte non désactivé)
    │   → Vérifie email_verified (si requis)
    │   → Si is_2fa_enabled = true :
    │       → NE PAS créer de session complète
    │       → Signer un JWT court avec { userId, purpose: '2fa_verification' }
    │       → Expiration : 5 minutes
    │       → Retourne { user, token: twoFAToken, requires2FA: true }
    │
    ├── Frontend : authStore.login()
    │   → Stocke twoFAToken (PAS dans localStorage)
    │   → Met pendingTwoFA = true, isAuthenticated = false
    │   → Affiche le formulaire de saisie TOTP
    │
    └── POST /api/auth/verify-2fa { code }
        → authenticate2FAToken middleware
        │   → Vérifie JWT avec purpose = '2fa_verification'
        │   → Sinon → 403 "Invalid token purpose"
        │
        → AuthService.verify2FA(userId, code)
        │   → Vérifie is_2fa_enabled + totp_secret
        │   → speakeasy.totp.verify({ secret, encoding: 'base32', token: code, window: 2 })
        │   → Si invalide → 401 "Invalid 2FA code"
        │   → Met status = ONLINE
        │   → Crée access token + refresh token
        │   → Retourne { user, token, refreshToken }
        │
        └── Frontend : authStore.verifyTOTP()
            → Stocke access token + user
            → isAuthenticated = true, pendingTwoFA = false

PHASE 3 : DÉSACTIVATION
════════════════════════

POST /api/auth/2fa/disable { password }
    → authenticateToken middleware
    → AuthService.disable2FA(userId, password)
        → Si l'utilisateur a un password_hash local → exige le mot de passe
        → compare(password, user.password_hash) → sinon 403
        → UPDATE users SET is_2fa_enabled=false, totp_secret=null,
            backup_codes_hash=null
        → Retourne { message: "2FA disabled successfully" }

window: 2 signifie : le code TOTP est accepté s'il correspond
au code actuel OU au code immédiatement précédent OU au code immédiatement suivant
(±30 secondes de tolérance, soit 90 secondes de fenêtre totale).
```

### 5.3 Pipeline de Traitement Asynchrone des Documents

```
┌──────────────────────────────────────────────────────────────────────────┐
│               TRAITEMENT ASYNCHRONE — PIPELINE DOCUMENT                  │
└──────────────────────────────────────────────────────────────────────────┘

POST /api/rag/documents/upload (multipart/form-data)
    │
    ├── ÉTAPE 0 : Validation synchrone
    │   ├── Sauvegarder le fichier sur disque : /tmp/rag-uploads/{uuid}_{filename}
    │   ├── DocumentProcessor.validate_file(path, max_size_mb)
    │   │   → Vérifie que le fichier existe
    │   │   → Vérifie taille ≤ MAX_FILE_SIZE_MB (défaut: 100 MB)
    │   │   → Vérifie extension (pdf, docx, doc, xlsx, xls, txt, html)
    │   │   → Si invalide → 400 + suppression du fichier temporaire
    │   ├── Créer l'enregistrement Document dans PostgreSQL
    │   │   → status = 'processing'
    │   │   → progress_current = 0, progress_total = 0
    │   │   → processing_phase = NULL
    │   └── asyncio.create_task(_process_document_async(...))
    │       → Retourne immédiatement au client (HTTP 200)
    │
    ════════════════════════════════════════════════════════
    │  TÂCHE ASYNCHRONE (ne bloque pas le serveur HTTP)    │
    ════════════════════════════════════════════════════════
    │
    ├── PHASE 1 — EXTRACTION DU TEXTE (processing_phase = "extracting")
    │   │
    │   ├── Mettre à jour : processing_phase = "extracting"
    │   ├── asyncio.to_thread(DocumentProcessor.extract_text, file_path)
    │   │   → Utilise la bibliothèque "docling" pour l'extraction
    │   │   → Supporte : PDF, DOCX, PPTX, XLSX, TXT, HTML
    │   │   → Retourne (text_content: str, metadata: dict)
    │   │   → CPU-bound : exécuté dans un thread séparé
    │   │
    │   └── En cas d'échec → status = 'failed', error_message enregistrée
    │
    ├── PHASE 2 — DÉCOUPAGE EN CHUNKS (processing_phase = "chunking")
    │   │
    │   ├── Mettre à jour : processing_phase = "chunking"
    │   ├── asyncio.to_thread(DocumentProcessor.chunk_text, text, chunk_size, overlap)
    │   │   → chunk_size = CHUNK_SIZE (défaut: 512 caractères)
    │   │   → overlap = CHUNK_OVERLAP (défaut: 128 caractères)
    │   │   → Retourne List[str] : liste de chunks textuels
    │   │   → CPU-bound : exécuté dans un thread séparé
    │   │
    │   └── progress_total = len(chunks)
    │
    ├── PHASE 3 — EMBEDDING + INDEXATION (processing_phase = "embedding")
    │   │
    │   ├── Mettre à jour : processing_phase = "embedding"
    │   │
    │   ├── Pour chaque BATCH de EMBEDDING_BATCH_SIZE chunks (défaut: 64) :
    │   │   │
    │   │   ├── 3a. GÉNÉRATION D'EMBEDDINGS
    │   │   │   asyncio.to_thread(embedding_service.embed_batch, batch_texts)
    │   │   │   → Modèle : sentence-transformers/all-MiniLM-L6-v2
    │   │   │   → Dimension : 384
    │   │   │   → Retourne List[List[float]] (un vecteur 384-d par chunk)
    │   │   │   → CPU-bound : exécuté dans un thread séparé
    │   │   │
    │   │   ├── 3b. CONSTRUCTION DES ENREGISTREMENTS
    │   │   │   Pour chaque chunk du batch :
    │   │   │   → DocumentProcessor.create_chunk_metadata(...)
    │   │   │   → chunk_id = UUID
    │   │   │   → char_count, token_count (estimé)
    │   │   │   → Créer DocumentChunk en mémoire
    │   │   │   → Créer point Qdrant avec embedding + metadata
    │   │   │
    │   │   ├── 3c. INSERTION EN BASE (batch DB insert)
    │   │   │   db.add_all(db_chunks) → INSERT INTO document_chunks
    │   │   │
    │   │   ├── 3d. INDEXATION QDRANT (batch upsert HTTP)
    │   │   │   vector_search.index_chunks(qdrant_chunks)
    │   │   │   → Appel HTTP unique vers Qdrant pour tout le batch
    │   │   │   → Collection : "documents"
    │   │   │   → Distance : COSINE
    │   │   │   → Chaque point : { id: chunk_id, vector: embedding, payload: metadata }
    │   │   │
    │   │   └── 3e. MISE À JOUR PROGRÈS
    │   │       progress_current = batch_end
    │   │       db.commit()
    │   │
    │   └── Boucle until tous les chunks sont traités
    │
    ├── FINALISATION
    │   ├── status = 'completed'
    │   ├── processing_phase = NULL
    │   ├── progress_current = progress_total (= total chunks)
    │   └── db.commit()
    │
    └── EN CAS D'ERREUR (à n'importe quelle phase)
        ├── status = 'failed'
        ├── error_message = str(exception)
        ├── processing_phase = NULL
        ├── db.commit()
        └── Supprimer le fichier temporaire (/tmp/rag-uploads/...)

═════════════════════════════════════════════════════════════════════════
Le frontend poll GET /api/rag/documents/ toutes les 2 secondes
tant qu'au moins un document a status = 'processing'.
═════════════════════════════════════════════════════════════════════════
```

### 5.4 Routage Gateway et Sécurité Inter-Services

#### 5.4.1 Authentification des Requêtes Externes (Frontend → Service)

```
RÈGLE GÉNÉRALE : Toute requête HTTP vers un endpoint protégé doit contenir
un en-tête Authorization avec un JWT signé par JWT_SECRET commun.

Auth Service (auth.middleware.ts → authenticateToken) :
  1. Extraire token depuis Authorization: Bearer <token> OU req.cookies.accessToken
  2. Si absent → 401 "Access token required"
  3. jwt.verify(token, JWT_SECRET) → decoder le payload
     - Si TokenExpiredError → 401 "Token expired"
     - Si autre erreur → 403 "Invalid token"
  4. Vérifier purpose === 'access' OU purpose est absent (rétrocompatibilité)
     - Si purpose !== 'access' → 403 "Invalid token purpose"
  5. Trouver l'utilisateur dans la DB par decoded.userId
     - Si introuvable → 401 "User not found"
  6. Attacher UserDTO à req.user → next()

Social Service (auth.guard.ts → AuthGuard) :
  1. Extraire token depuis Authorization: Bearer <token>
  2. Si absent → 401 "Token Not found"
  3. jwtService.verifyAsync(token, { secret: JWT_SECRET })
     - Si échec → 401 "Invalid token"
  4. Attacher le payload JWT à request.user
  5. Retourne true → autorise l'accès

RAG Service (utils/auth.py → verify_jwt_token) :
  1. Extraire token depuis Authorization: Bearer <token>
  2. Si absent → 403 "Not authenticated"
  3. jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
     - Si échec → 403 "Invalid token"
  4. Extraire user_id, email, role, clearance_level du payload
  5. Retourner le dict user_data (utilisé comme FastAPI dependency)
```

#### 5.4.2 Authentification des Requêtes Inter-Services

```
RÈGLE : Les services communiquant entre eux via HTTP utilisent
un token statique partagé (INTERNAL_SERVICE_TOKEN).

ADMIN-SERVICE → SOCIAL-SERVICE (gap notifications) :
  POST /internal/chat/gap-notify
  Header : Authorization: Bearer <INTERNAL_SERVICE_TOKEN>

  ChatInternalController.verifyInternalAuth(authHeader) :
    1. Lire INTERNAL_SERVICE_TOKEN depuis configService
    2. Comparer authHeader === `Bearer ${internalToken}`
    3. Si mismatch → 401 "Unauthorized: invalid or missing internal service token"
    4. Si OK → traiter la requête

  AUCUNE authentification utilisateur n'est requise pour ces endpoints.
  Ces endpoints sont exposés UNIQUEMENT sur le réseau Docker (sics-network),
  PAS accessible depuis l'extérieur (pas de port exposé pour admin → social).
```

#### 5.4.3 WebSocket Authentication (Social Service)

```
ChatGateway.handleConnection(client) :
  1. Extraire token depuis :
     a. client.handshake.auth.token (Socket.IO auth option)
     b. client.handshake.headers.authorization
  2. Si absent → client.disconnect()
  3. Si format "Bearer xxx" → extraire le token
  4. jwtService.verifyAsync(token, { secret: JWT_SECRET })
     - Si échec → client.disconnect()
  5. Extraire userId et clearance_level du payload
  6. Enregistrer dans userSockets Map(userId → Set<socketId>)
  7. Stocker client.data = { userId, clearance_level }
  8. Si c'est la première connexion de cet utilisateur :
     → server.emit('user_online', { userId }) à tous les clients

  Résolution des conflits :
  - La map userSockets gère les connexions multiples (onglets mobiles/desktop)
  - Un seul event 'user_online' est émis par session utilisateur (pas par socket)
  - Un seul event 'user_offline' est émis quand TOUTES les sockets sont déconnectées
```

#### 5.4.4 Rate Limiting (Auth Service)

```
Trois limiteurs configurés dans index.ts :

1. generalLimiter :
   - Fenêtre : 15 minutes
   - Maximum : 100 requêtes par IP
   - Appliqué globalement via app.use(generalLimiter)
   - Désactivé en développement (NODE_ENV === 'development')

2. loginLimiter :
   - Fenêtre : 15 minutes
   - Maximum : 5 tentatives par IP
   - Appliqué sur POST /api/auth/login uniquement
   - Désactivé en développement

3. registerLimiter :
   - Fenêtre : 1 heure
   - Maximum : 3 inscriptions par IP
   - Appliqué sur POST /api/auth/register uniquement
   - Désactivé en développement
```

#### 5.4.5 Request Validation Pipeline (Auth Service)

```
Middleware pipeline pour les routes sensibles :

POST /api/auth/register :
  registerLimiter → validate(registerSchema) → AuthController.register()

POST /api/auth/login :
  loginLimiter → validate(loginSchema) → AuthController.login()

POST /api/auth/admin/users :
  authenticateToken → requireRole(['ADMIN']) → validate(adminCreateUserSchema) → AuthController.createUserByAdmin()

PUT /api/auth/admin/users/:userId/role :
  authenticateToken → requireRole(['ADMIN']) → validate(roleUpdateSchema) → AuthController.updateUserRole()

DELETE /api/auth/admin/users/:userId :
  authenticateToken → requireRole(['ADMIN']) → AuthController.deleteUser()

Les schemas Joi valident :
  - registerSchema : username (3-30 chars), email (format valide), password (min 8 chars)
  - loginSchema : email (format valide), password (non vide)
  - adminCreateUserSchema : username, email, password, role, clearance_level + champs employé
  - roleUpdateSchema : role ∈ ['ADMIN', 'MANAGER', 'USER'], clearance_level ∈ [1,4]
```

### 5.5 Règles Métier Transversales

| Règle | Implémentation | Localisation code |
|---|---|---|
| Un admin ne peut pas se révoquer son propre rôle | `if (admin.id === userId && rawRole !== Role.ADMIN) → 400` | `auth.controller.ts` → `updateUserRole()` |
| Un admin ne peut pas se supprimer via admin | `if (admin.id === userId) → 400 "You cannot delete your own account"` | `auth.controller.ts` → `deleteUser()` |
| L'inscription publique peut être désactivée | `ALLOW_PUBLIC_REGISTRATION !== "true" → 403` | `auth.controller.ts` → `register()` |
| Le premier admin est déterminé par env | Email match `FIRST_ADMIN_EMAIL` → role automatiquement ADMIN | `auth.service.ts` → `register()` |
| Les mots de passe de session/cookie obligatoires en prod | `if (NODE_ENV === 'production' && !SESSION_SECRET) → throw` | `auth_service/src/index.ts` |
| Un refresh token ne peut être utilisé qu'une fois (rotation) | Ancien token → `is_revoked=true`, nouveau token créé | `auth.service.ts` → `refreshAccessToken()` |
| Tous les refresh tokens sont révoqués au logout | `prisma.refreshToken.updateMany({ where: { user_id }, data: { is_revoked: true } })` | `auth.service.ts` → `logout()` |
| Le reset de mot de passe révoque tous les refresh tokens | `prisma.refreshToken.updateMany({ where: { user_id }, data: { is_revoked: true } })` | `auth.service.ts` → `resetPassword()` |
| Empêche l'énumération d'utilisateurs (reset password) | Réponse toujours identique : "If that email exists, a password reset link will be sent" | `auth.controller.ts` → `requestPasswordReset()` |
| L'avatar est normalisé (chemin relatif uniquement) | `normalizeAvatarUrl()` extrait `/avatars/filename` depuis toute URL | `auth.service.ts` + `auth.controller.ts` |
| Un canal vérifie la clearance au join ET au message | `joinChannel()` vérifie clearance, `sendChannelMessage()` vérifie membership | `chat.service.ts` |
| Le quota de mémoire des fichiers uploadés est limité | `express.json({ limit: '10kb' })` pour le JSON ; Multer 5MB pour les avatars ; Nginx 100M pour les documents | Multiple points |
| Le pipeline RAG vérifie la cohérence de la clearance | `request.user_clearance !== user_data["clearance_level"] → 403` | `rag.py` → `generate_with_rag()` |
| Les gaps sont synchronisés à l'aube par le scheduler | APScheduler cron trigger à `NIGHTLY_JOB_HOUR` (défaut: 02:00 UTC) | `admin_service/scheduler.py` |
| Le score de confiance détermine la détection de gap | `confidence < 0.3` OU aucun document trouvé → `is_gap = true` | `rag.py` → `detect_gap()` |
| Les sessions WebSocket gèrent les connexions multiples | Map<userId, Set<socketId>> : premier socket → online, dernier socket supprimé → offline | `chat.gateway.ts` |
| Le throttle NestJS limite les requêtes REST globales | TTL 60s, limite 300 requêtes par fenêtre | `app.module.ts` → `ThrottlerModule` |
| Un utilisateur peut changer son mot de passe (authenticated) | Vérifie le mot de passe actuel, hash le nouveau, met à jour, révoque tous les refresh tokens | `auth.service.ts` → `changePassword()` |
| Les événements d'audit sont émis de manière centralisée | `emitAuditLog()` envoie tous les événements (LOGIN, LOGOUT, REGISTER, 2FA, PASSWORD_CHANGE, ADMIN_*) vers admin-service via HTTP POST | `auth_service/src/utils/audit.ts` |
| L'émission d'audit est fire-and-forget | Les erreurs HTTP vers admin-service sont loggées mais ne bloquent pas la requête utilisateur | `auth_service/src/utils/audit.ts` → `emitAuditLog()` |

### 5.6 Flux d'Audit Centralisé (Auth → Admin)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                 FLUX D'AUDIT CENTRALISÉ — SICS                           │
└──────────────────────────────────────────────────────────────────────────┘

TOUTES les actions de sécurité dans auth-service déclenchent un appel
HTTP POST vers admin-service via emitAuditLog().

SOURCE : auth_service/src/utils/audit.ts
CIBLE  : admin-service POST /api/admin/audit/logs

Auth Header : Authorization: Bearer <INTERNAL_SERVICE_TOKEN>

PAYLOAD (AuditPayload) :
  user_id      : UUID de l'utilisateur concerné
  action       : string (LOGIN, LOGOUT, REGISTER, 2FA_*, PASSWORD_CHANGE, ADMIN_*)
  resource_type: string (Auth, User, 2FA)
  status       : SUCCESS | FAILURE
  resource_id  : UUID optionnel de la ressource concernée
  reason       : texte optionnel
  changes      : JSON optionnel (avant/après)

POINTS D'ÉMISSION (auth.controller.ts) :
  register()           → action=REGISTER, resource_type=Auth
  login()              → action=LOGIN, resource_type=Auth
  verify2FA()          → action=LOGIN (via 2FA), resource_type=Auth
  setup2FA()           → action=2FA_SETUP, resource_type=2FA
  confirm2FA()         → action=2FA_CONFIRM, resource_type=2FA
  disable2FA()         → action=2FA_DISABLE, resource_type=2FA
  logout()             → action=LOGOUT, resource_type=Auth
  changePassword()     → action=PASSWORD_CHANGE, resource_type=Auth
  createUserByAdmin()  → action=ADMIN_USER_CREATE, resource_type=User
  updateUserRole()     → action=ADMIN_ROLE_UPDATE, resource_type=User
  deleteUser()         → action=ADMIN_USER_DELETE, resource_type=User
  resetPassword()      → action=ADMIN_PASSWORD_RESET, resource_type=User (admin)
  disable2FA (admin)   → action=ADMIN_2FA_DISABLE, resource_type=2FA

CONSERVATION :
  Les erreurs HTTP vers admin-service sont CATCHées et LOGGées
  mais ne BLOQUENT PAS la requête utilisateur (fire-and-forget).
  → Garantit que l'expérience utilisateur n'est pas dégradée
    même si le service admin est temporairement indisponible.

STOCKAGE :
  Tous les événements sont stockés dans la table sics_admin.audit_logs
  avec des index composites : (user_id, created_at), (action), (resource_type, resource_id)
```
