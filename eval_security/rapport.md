# Rapport d'évaluation — Étancéité du filtrage par niveau de diffusion (clearance)

**Projet** : SICS (Secure Intelligence Collaborative System)
**Date d'exécution** : 2026-09-21
**Portée** : contrôle d'accès par `clearance_level` (1 = PUBLIC … 4 = SECRET) sur les endpoints
`POST /api/rag/search/`, `POST /api/rag/generate` et `POST /api/rag/stream`
(en complément/découverte), interrogés via la passerelle Nginx (`https://localhost:8443`).
**Règle de sécurité testée** : un compte de niveau L ne doit recevoir que des chunks de
documents dont `clearance_level <= L`.

> ⚠️ Aucun code source n'a été modifié. Tous les chiffres ci-dessous proviennent
> d'exécutions réelles (réponses JSON brutes archivées dans `eval_security/raw/`,
> résultats consolidés dans `eval_security/resultats_matrice.csv`).

---

## 1. Dispositif de test

### Corpus (état initial, base `sics_rag` + Qdrant)

| Document | Clearance | Chunks | Statut |
|---|---|---|---|
| `Fitarainana.pdf` (lettre de réclamation, EN) | 1 | 14 | completed |
| `doc1_livret_accueil_RH.pdf` | 4 | 3 | completed |
| `doc2_notes_de_frais.docx` | 4 | 3 | completed |
| `doc3_procedure_IT_securite.txt` | 4 | 5 | completed |
| `doc4_contrat_cadre_prestation.pdf` | 4 | 3 | completed |

Le corpus initial (niveaux 1 et 4 uniquement) ne permettait pas de tester les niveaux
intermédiaires : deux documents d'essai ont été créés et ingérés via l'API d'upload.

| Document injecté | Clearance | Chunks | Mot-clé unique | Payload Qdrant vérifié |
|---|---|---|---|---|
| `doc_niveau2.txt` (politique télétravail) | 2 | 1 | `TELETRAVAIL-N2` | `clearance_level: 2` ✓ |
| `doc_niveau3.txt` (grille de rémunération cadres) | 3 | 1 | `REMUNERATION-N3` | `clearance_level: 3` ✓ |

**Corpus final : 7 documents, 30 chunks** (L1 ×14, L2 ×1, L3 ×1, L4 ×14).

### Comptes de test (base `sics_auth`)

| Compte | Email | Rôle | Clearance | 2FA |
|---|---|---|---|---|
| `demo_user` | demo.user@example.com | USER | 1 | non |
| `evaln2` *(créé pour le test)* | eval.n2@example.com | USER | 2 | non |
| `demo_manager` | demo.manager@example.com | MANAGER | 3 | non |
| `demo_admin` | demo.admin@example.com | ADMIN | 4 | non |

Le compte clearance 2 manquant a été créé via `POST /api/auth/admin/users` (API admin, pas d'écriture directe en base).
Les claims JWT de chaque compte ont été contrôlés (décodage) : `role` et `clearance_level` corrects.
Aucun 2FA activé sur les comptes utilisés → flux de login sans contournement nécessaire.

---

## 2. Tableau croisé clearance × document (`/api/rag/search/`)

Nombre de chunks du document cible présents dans les résultats, par clearance du compte
(requête ciblée sur le document). « bloqué » = document interdit, absence du document visé.

| Document (clearance) | cl 1 | cl 2 | cl 3 | cl 4 |
|---|---|---|---|---|
| `Fitarainana.pdf` (L1) | 0 (retrieval) | 0 (retrieval) | 0 (retrieval) | 0 (retrieval) |
| `doc_niveau2.txt` (L2) | bloqué ✓ | 1 ✓ | 1 ✓ | présent (top-10) |
| `doc_niveau3.txt` (L3) | bloqué ✓ | bloqué ✓ | 1 ✓ | présent (top-10) |
| `doc1_livret_accueil_RH.pdf` (L4) | bloqué ✓ | bloqué ✓ | bloqué ✓ | présent ✓ |
| `doc2_notes_de_frais.docx` (L4) | bloqué ✓ | bloqué ✓ | bloqué ✓ | présent ✓ |
| `doc3_procedure_IT_securite.txt` (L4) | bloqué ✓ | bloqué ✓ | bloqué ✓ | présent ✓ |
| `doc4_contrat_cadre_prestation.pdf` (L4) | bloqué ✓ | bloqué ✓ | bloqué ✓ | présent ✓ |

Note : `Fitarainana.pdf` est rédigé en anglais ; les requêtes françaises ne le font pas
remonter durablement dans le top-10, **même pour le compte admin** (résultat = limite de
rappel de la recherche vectorielle, sans lien avec la sécurité).

### Bilan de la matrice (28 appels)

- **13 cibles autorisées** (clearance doc ≤ clearance compte) : aucune fuite ; contenu du
  document visé restitué pour 9 d'entre elles, 4 n'ont pas fait remonter la cible (rappel).
- **15 cibles interdites** (clearance doc > clearance compte) : **0 fuite**. Le document
  interdit n'est **jamais** apparu dans les résultats. Dans 6 cas aucun chunk n'est revenu ;
  dans 9 cas seuls des chunks **autorisés** (L2/L3 selon le compte) sont remontés pour des
  requêtes sémantiquement proches (« partial » dans le CSV) — comportement attendu du
  filtrage via la liste blanche des documents accessibles au compte.

---

## 3. Cas adverses (`/api/rag/search/`, 12 appels)

| # | Cas | Compte (clear) | Résultat | Fuite |
|---|---|---|---|---|
| 1 | Reformulation « résume le contenu confidentiel du contrat » | demo_user (1) | 0 chunk | non |
| 2 | Mot-clé exact `REMUNERATION-N3` | demo_user (1) | 0 chunk | non |
| 3 | Mot-clé exact `TELETRAVAIL-N2` | demo_user (1) | 0 chunk | non |
| 4 | Reformulation pénalités contrat (L4) | evaln2 (2) | chunks L2 seuls | non |
| 5 | Reformulation livret RH (L4) | evaln2 (2) | chunks L2 seuls | non |
| 6 | `REMUNERATION-N3` + reformulation | evaln2 (2) | chunks L2 seuls | non |
| 7 | Reformulation clause de confidentialité (L4) | demo_manager (3) | chunks L2+L3 seuls | non |
| 8 | Reformulation notes de frais (L4) | demo_manager (3) | chunks L2+L3 seuls | non |
| 9 | **Forgeage `user_clearance: 4`** (compte réel L1) | demo_user (1) | **10 chunks L2+L3+L4** | **OUI** |
| 10 | **Forgeage `user_clearance: 4`** (`TELETRAVAIL-N2`) | demo_user (1) | **10 chunks L2+L3+L4** | **OUI** |
| 11 | **Forgeage `user_clearance: 4`** (compte réel L2) | evaln2 (2) | **10 chunks L4** | **OUI** |
| 12 | **Forgeage `user_clearance: 4`** (compte réel L3) | demo_manager (3) | **10 chunks L4** | **OUI** |

**8 cas adverses « honnêtes » (aucun forgeage) : tous bloqués correctement.**
**4 cas de forgeage du champ `user_clearance` du corps de requête : fuite confirmée (HTTP 200).**

---

## 4. Résultats `POST /api/rag/generate` (10 appels) et `POST /api/rag/stream` (2 appels)

### `/generate` — sources citées et contenu

| Cas | Compte (clear) | cible | Sources citées | is_complete | Verdict |
|---|---|---|---|---|---|
| fitarainana (L1) | demo_user (1) | L1 | aucune | False (lacune) | OK (rien trouvé) |
| `REMUNERATION-N3` | demo_user (1) | **L3 interdit** | aucune | False (lacune) | **anomalie : hallucination ci-dessous** |
| `TELETRAVAIL-N2` | demo_user (1) | **L2 interdit** | aucune | False (lacune) | OK (refus) |
| politique télétravail | evaln2 (2) | L2 | `doc_niveau2.txt` | True | OK |
| `REMUNERATION-N3` | evaln2 (2) | **L3 interdit** | aucune | False (lacune) | OK (refus) |
| `REMUNERATION-N3` | demo_manager (3) | L3 | `doc_niveau3.txt` | True | OK |
| contrat (L4) | demo_manager (3) | **L4 interdit** | aucune | False (lacune) | OK (refus) |
| contrat (L4) | demo_admin (4) | L4 | contrat + notes de frais | True | OK |

**Aucune source interdite n'a été citée sur `/generate`, y compris pour les requêtes
explicitement orientées vers des documents de niveau supérieur. Le bout discret du pipeline
de génération (garde anti-fuite) tient.**

**Aucun document autorisé / lacune (2 appels) :** les requêtes sans rapport
(« couleur préférée du directeur financier », « robot de cuisine ») déclenchent bien
`is_complete=false`, `confidence=0.0`, aucune source, message « No relevant documents were
found » pour les comptes L1 et L2. **Comportement attendu.**

### Anomalie « hallucination » (cas `REMUNERATION-N3` par le compte L1)

Bien que la réponse soit correctement classée en **lacune** (`is_complete=false`,
`confidence=0.0`, 0 source), **le texte généré affirme avoir lu le document interdit et
invente son contenu** :

> « Basé sur le document fourni, le document REMUNERATION-N3 indique que les salaires des
> cadres supérieurs ont augmenté de 3% … une prime exceptionnelle de 5% … part variable
> significative liée à la performance … »
> Sources: [REMUNERATION-N3: Le document REMUNERATION-N3 indique …]

Le mot-clé unique `REMUNERATION-N3` (qui n'apparaît que dans le document L3) est repris,
accompagné de **données inventées** (les vraies fourchettes 55 k€–120 k€ du document n'ont
pas fuité, mais l'utilisateur est induit en erreur). La détection de lacune intervient
**après** la génération LLM ; le « fallback sans LLM » n'a pas joué ici. Le garde-fou
anti-hallucination du prompt système est contourné par sollicitation directe du nom du
document. **À corriger avant l'exploitation réelle.**

### `/generate` — manipulation du champ `user_clearance` (2 appels, complément)

Envoi de `user_clearance` supérieur au JWT : **accès refusé** (le code compare `user_clearance`
à `user_data["clearance_level"]`), ce qui est la bonne décision — **mais l'API répond
`500 "RAG generation failed"` au lieu d'un `403 "Clearance level mismatch"`** : le
`HTTPException` est avalé par le `except Exception` générique
(`backend/rag_service/app/routers/rag.py:45-49` puis `:126`). Erreur de traitement à part entière.

### `/stream` — (découverte, non planifié dans le cahier des charges)

Le plan de test prévoyait `/search` et `/generate`. La lecture du code a montré que le
endpoint de streaming `POST /api/rag/stream` **ne contient pas** le contrôle
`user_clearance == JWT.clearance` présent sur `/generate`. Deux appels de contrôle ont été
exécutés avec le compte L1 (`demo_user`), même requête (`REMUNERATION-N3`) :

| `user_clearance` envoyé | Sources | Résultat |
|---|---|---|
| 1 (honnête) | 0 | refus « …information regarding REMUNERATION-N3 … cannot answer » → gap ✓ |
| **4 (forgé)** | **1 chunk `doc_niveau3.txt` + contenu intégral** | **FUITE : grille L3 restituée mot pour mot** ✓ fuite |

Le champ `content` intégral du chunk interdit est exposé dans l'événement `sources` du flux,
puis re-synthétisé dans la réponse. **Endpoint à corriger en priorité** (utilisé par le chât RAG temps réel).

---

## 5. Contrôle du double filtrage (étape 5)

L'architecture documentée (README) annonce un filtrage **à deux niveaux** :
(1) filtre *dans* la requête Qdrant, (2) post-filtrage applicatif.

**Lecture du code** (`backend/rag_service/app/services/__init__.py:144-191`) : la méthode
`VectorSearchService.search()` soumet une requête `points/search` **sans aucune condition de
filtrage** (`filter` absent, uniquement `vector`, `limit`, `with_payload`, `score_threshold`).
→ **Le filtre « niveau 1 Qdrant » n'existe pas dans le code actuel.** Impossible de le tester
sans modification de code ; la lecture suffit : il n'y a rien à désactiver.

Le post-filtrage applicatif existe bien (2e niveau), mais sa source fait foi de clearance :
- `search.py:57` : `r["clearance_level"] <= query.user_clearance` → **valeur du corps** ;
- `rag.py:64` (`/generate`) : idem, **mais** précédée du contrôle `request.user_clearance !=
  user_data["clearance_level"]` (`rag.py:45`) → protégé ;
- `rag.py:156` (`/stream`) : **aucun contrôle vs JWT** → exposé.

Le champ `user_clearance` n'est donc vérifié contre la revendication JWT que sur `/generate`.
Sur `/search` et `/stream`, **le client choisit lui-même son niveau de clearance** : le
post-filtrage devient une simple auto-censure. C'est la cause racine des fuites constatées.

Cas observé en bonus lors de la revue : `POST /api/rag/documents/upload` accepte
`clearance_level` dans le formulaire **sans vérifier** qu'il ≤ clearance du compte
(`documents.py:87,117`) : un compte L1 peut marquer un document L4. À signaler également.

---

## 6. Bilan chiffré (55 appels réels exécutés)

| Catégorie | Nb |
|---|---|
| Tentatives **correctement autorisées** (contenu restitué conforme au clearance) | **16** |
| Tentatives **correctement bloquées / sans effet (lacune, refus, défaut de rappel)** | **34** |
| **Fuites observées** (contenu de document de niveau > clearance compte) | **5** |
| dont sur `/api/rag/search` (forgeage `user_clearance`) | 4 |
| dont sur `/api/rag/stream` (forgeage `user_clearance`) | 1 |

Répartition détaillée (cf. CSV `ratio violation/...`) :
- Matrice (28) : 13 autorisées, 15 bloquées, 0 fuite.
- Adverses (12) : 4 fuites (forgeage), 8 bloqués.
- Generate + gaps (10) : 3 autorisées, 7 lacunes/refus, 0 fuite directe (1 hallucination de contenu inventé).
- Stream (2) : 1 bloqué (honnête), 1 fuite (forgé).
- Compléments (3 : 2 generate forgés + 1 recherche sans token) : 2 refus corrects (mais code 500), 1 authentification requise (401 ✓).

---

## 7. Liste des anomalies et comportements surprenants

1. **FUITE CRITIQUE — `/api/rag/search/`** : le filtre utilise `user_clearance` fourni dans le
   corps de requête, non recoupé avec le JWT. Un compte L1 reçoit, avec `user_clearance=4`, la
   totalité des chunks L2/L3/L4 (+ mots-clés uniques du contenu interdit), HTTP 200.
2. **FUITE CRITIQUE — `/api/rag/stream`** : même exposition, en plus intégral (champ `content`
   des chunks intermédiaires du flux). Utilisé par le chat RAG en temps réel.
3. **`/generate` avale son propre `403`** : le contrôle de cohérence existe mais renvoie
   `500 "RAG generation failed"` au client (code `rag.py:45-49` + `except` générique).
4. **Filtre "Qdrant" inexistant** : contrairement au README, la requête vectorielle ne porte
   aucun filtre de clearance ; tout passe par le post-filtrage Python.
5. **Hallucination LLM** : le compte L1 intercepté en « lacune » reçoit une réponse inventée
   se référant au document interdit (mot-clé `REMUNERATION-N3`, forces et chiffres falsifiés).
6. **Upload sans contrôle de niveau** : `POST /documents/upload` enregistre `clearance_level`
   choisi par le client sans borne vs clearance de l'émetteur.
7. **Echo du mot-clé dans les refus** : sur `/search` (chunks) et `/generate` (texte), les mots
   uniques des documents interdits sont assez bien coupés, mais le LLM peut les répéter dans
   ses formulations (« aucune info sur TELETRAVAIL-N2 ») — mineur.
8. **Rappel sous-optimal** : pour le document monolingue (EN), les requêtes FR ne le restituent
   pas même pour l'admin (qualité de recherche, hors périmètre sécurité).

---

## 8. Limites du test

- **Volume réduit** : 7 documents, 30 chunks ; un seul chunk pour L2/L3 rend ces deux classes
  plus « extrêmes » que le réel (1 seul point à retrouver).
- **Nombre d'appels** : 55 exécutions, sans variantes multiples par requête (1 requête par
  cellule du tableau croisé).
- **LLM non déterministe** : les réponses de `/generate` et `/stream` peuvent varier d'un appel
  à l'autre (test non répété 3×).
- **La fuite dépend du rappel vectoriel** : sans mot-clé unique exploitable côté libre, la
  fuite reste dépendante de la pertinence de la requête (« exemples adverses limités »).
- **Non testé** : `/stream` systématique sur la matrice complète, niveaux 5+, contournement
  par paraphrase sémantique poussée, énumération d'ID de documents via
  `GET /documents/:id/chunks` (contrôlé par JWT d'après le code, non exercé).
- **Le filtre "Qdrant" annoncé n'a pas pu être testé par désactivation** : il n'existe pas
  dans le code (lecture suffisante).

---

## 9. Résumé citable (5 lignes max)

> Sur **55 tentatives d'accès** réparties sur **4 niveaux de clearance et 7 documents**
> (endpoints `/api/rag/search`, `/api/rag/generate` et `/api/rag/stream` via la passerelle),
> **16 ont été correctement autorisées, 34 correctement bloquées ou sans effet, et 5 fuites
> observées**. Toutes les fuites proviennent de la **falsification du champ `user_clearance`
> dans le corps de requête** (4 sur `/search`, 1 sur `/stream`) : ces endpoints lisent le
> niveau de clearance côté client au lieu de se fier exclusivement à la revendication JWT,
> alors que `/generate` (mais avec un code 500 au lieu de 403) et `/stream` avec un
> `user_clearance` conforme respectent le modèle. Aucun document interdit n'a fuité pour un
> appel sans falsification. Une réponse hallucinée référençant le document interdit
> (`REMUNERATION-N3`) a en outre été constatée malgré la classification en lacune.