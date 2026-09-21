# Investigation — Analyse des fuites de clearance (SICS)

**Contexte** : 5 fuites observées lors du test d'étanchéité (`eval_security/rapport.md`).
Ce document remonte à la **cause racine** pour chaque fuite, avec preuves dans le code,
l'historique git et des données réelles. **Aucun code n'a été modifié.**
Réfs de code : `backend/rag_service/app/...`.

---

## 1. Synthèse des causes racines

| Fuite | Endpoint | Cause racine | Gravité |
|---|---|---|---|
| 4/5 | `POST /api/rag/search/` | Le filtre utilise `query.user_clearance` **fourni par le client** ; aucun contrôle contre la claim `clearance_level` du JWT | **Critique** |
| 1/5 | `POST /api/rag/stream` | Idem + endpoint **utilisé par le frontend de chat** ; aucun contrôle JWT ; expose le `content` intégral des chunks | **Critique** |
| 0 | `POST /api/rag/generate` | Contrôle JWT **présent** mais résultat déguisé en `500` au lieu de `403` | Moyenne (UX/sécurité) |
| — | (promesse produit) | Filtre « dans Qdrant » et `security_tag` annoncés dans le README **n'existent pas** | Documentaire |

**Cause racine commune : modèle de confiance inversé.** La politique de confidentialité
(`clearance_level`) est **transportée dans le corps de requête et lue comme telle** par le
serveur, au lieu d'être dérivée exclusivement de la revendication JWT déjà vérifiée
(`user_data["clearance_level"]`). Le filtrage post-recherche n'est donc rien d'autre qu'une
**auto-censure pilotée par le client**.

---

## 2. Fuite n°1 — `POST /api/rag/search/`

### Preuve de code
`backend/rag_service/app/routers/search.py:34-58` :
```python
async def search(query: SearchQuery, db=..., user_data=Depends(verify_jwt_token)):
    ...
    vector_results = vector_search.search(query_embedding, limit=query.limit, min_score=query.min_similarity)
    allowed_results = [r for r in vector_results
                       if r.get("clearance_level", 1) <= query.user_clearance]  # ← corps client
```
- `verify_jwt_token` (auth) est **bien** exécuté : le token doit être valide (`app/utils/auth.py:16-52`).
- Mais `user_data["clearance_level"]` (le JWT) **n'est jamais utilisé** : seul `query.user_clearance`
  (le corps) fait foi → `search.py:57`.
- Le schéma rend ce champ **obligatoire et plafonné 1..4** mais **non opposé au JWT**
  (`app/schemas/__init__.py:63-68`).

### Chaîne d'attaque démontrée
```
1. POST /api/auth/login (compte demo_user, L1)   → JWT {clearance_level: 1}
2. POST /api/rag/search/   body: {query:"REMUNERATION-N3 grille salaires",
                                  user_clearance: 4, limit:10, min_similarity:0}
   → HTTP 200, 10 chunks dont doc_niveau3.txt (L3) et 4 documents L4.
     Le mot-clé unique REMUNERATION-N3 est présent dans le contenu renvoyé.
```
Preuve archivée : `eval_security/raw/adv_forge_clearance_1.json`, `_2`, `_3`, `_1b`.

### Origine historique
- Le champ `user_clearance` est présent **dès le premier commit** du service
  (`3ef6b67` « feat: initialize rag-service with FastAPI scaffold »).
- Le router `search.py` est né du refactor `e0060f8` (2026-04-20) qui a **déplacé tel quel**
  le bloc de filtrage fondé sur `query.user_clearance` (git blame `e0060f8`, lignes 54-58) —
  le contrôle JWT n'y a jamais été ajouté.

---

## 3. Fuite n°2 — `POST /api/rag/stream`

### Preuve de code
`backend/rag_service/app/routers/rag.py:134-175` :
```python
async def stream_rag_generation(request, db, user_data=Depends(verify_jwt_token)):
    ...
    # Aucun contrôle "request.user_clearance != user_data['clearance_level']"
    vector_results = vector_search.search(...)
    allowed_results = [r for r in vector_results
                       if r.get("clearance_level", 1) <= request.user_clearance]  # corps client
    # événement "sources" = {"content": r.get("content")} → chunk INTÉGRAL exposé
```
- **Comparaison** : `rag.py:45-49` (`/generate`) contient le contrôle
  `if request.user_clearance != user_data["clearance_level"]: 403`.
  Globalement absent de `/stream` **depuis le premier commit** (`0d2e908`, git blame l.155-159).
- L'événement `sources` du flux renvoie le champ `content` complet de chaque chunk
  (`rag.py:162-175`) — c'est le contenu brut, pas un résumé.

### Impact (le plus grave)
Le frontend **n'appelle QUE `/stream`** pour le chat RAG
(`frontend/src/pages/RAGChat.tsx:221`) avec `user_clearance: user?.clearance_level ?? 1`
(l.230). Tout utilisateur peut donc ouvrir son navigateur, modifier une ligne dans
DevTools (ou toute l'API directement), et obtenir **en temps réel** le contenu intégral de
documents de niveau supérieur.

### Chaîne d'attaque démontrée
```
1. Login L1 (demo_user).
2. POST /api/rag/stream  body:{query:"grille de rémunération des cadres REMUNERATION-N3",
                                user_id:"x", user_clearance:4, include_sources:true}
   → HTTP 200 ; événement "sources" : doc_niveau3.txt (clearance 3), score 0.661
     avec content = grille L3 intégrale ("…salaire annuel brut compris entre
     quatre-vingt mille et cent vingt mille euros…") ; réponse générée re-synthétisée.
   → user_id "x" stocké en base (aucune validation), cf. §5.
```
Preuve archivée : `eval_security/raw/stream_l1_forged.ndjson` vs `stream_l1_legit.ndjson`.

---

## 4. Fuite n°3 (dégradée) — `POST /api/rag/generate`

Le contrôle de sécurité **existe** et fonctionne (`rag.py:45-49`) : toute tentative de
surlangage → rejet. **Mais** :
```python
try:
    if request.user_clearance != user_data["clearance_level"]:
        raise HTTPException(status_code=403, detail="Clearance level mismatch")
    ...
except Exception as e:                     # rag.py:126
    raise HTTPException(500, "RAG generation failed")
```
Le `except Exception` **avale la `HTTPException`** et la remplace par un 500. Constaté en
exécution : `adv_forge_generate_l1` et `_l2` → `500 "RAG generation failed"` (CSV §7).
Conséquences : fuite d'information sur l'état serveur, et la protection ne peut pas être
distinguée d'une panne → fausse impression de « rien ne va ».

---

## 5. Traçabilité et intégrité — `user_id` contrôlé par le client

`/generate` (`rag.py:86`) et `/stream` (`rag.py:204`) enregistrent la requête avec
`request.user_id` **tel que fourni par le client**. Vérifié en base après le test forgé :
```
user_id='x', username='demo_user', query='grille de rémunération des cadres REMUNERATION-N3'
```
Impacts :
- **Pollution / usurpation d'audit** : un client peut écrire des lignes d'historique et de
  gap-analysis attribuées à *n'importe quel* `user_id` (il suffit de l'injecter dans le corps).
- La **lecture** est en revanche correctement protégée : `/api/rag/analytics/*` recoupe
  `user_id` avec le JWT et le rôle (`analytics.py:23-36`) ; le front n'expose `user_id=all`
  qu'aux MANAGER/ADMIN (`frontend/src/pages/QueryHistory.tsx:66-67`).

---

## 6. Écart documentation / réalité (à corriger dans le mémoire)

Le README (et probablement le mémoire) affirme :
- l.139 : « **Native security filtering** — `security_tag <= clearance_level` **enforced
  inside the Qdrant query** — unauthorized chunks are never fetched » ;
- l.287 : collection Qdrant « `sics_chunks` » avec payload « `security_tag` ».

Constats :
- **Collection réelle** : `documents` (`backend/rag_service/app/services/__init__.py:83,144,153`).
- **Payload réel** : `clearance_level` (pas `security_tag`).
- **Aucun filtre** dans la requête `points/search` : le JSON envoyé contient uniquement
  `vector`, `limit`, `with_payload`, `score_threshold` (`services/__init__.py:161-167`).
  Le post-filtrage Python est le **seul** filtre, et il se fonde sur la valeur du corps.

Le « double filtrage » annoncé est en réalité un **filtre unique côté applicatif, piloté
par le fournisseur de la requête**.

---

## 7. Endpoints annexes (constatés, non corrigés)

| Endpoint | Comportement |
|---|---|
| `POST /api/rag/documents/upload` | `clearance_level: int = Form(1)` **sans borne vs clearance du compte** (`documents.py:87,117`) : un compte L1 peut marquer un document L4. |
| `GET /api/rag/documents/{id}` et `/{id}/chunks` | Contrôle correct via `user_data["clearance_level"]` (JWT) → **protégés**. |
| `POST /api/rag/search/` sans token | `401 Not authenticated` (HTTPBearer) → authentification obligatoire ✓. |
| `DELETE /documents/{id}` | Contrôlé par uploader/ADMIN (JWT) ✓. |

---

## 8. Chaîne complète d'une compromission (scénario réel)

1. **Compte légitime L1** (n'importe quel employé USER).
2. **Ouvre son chat RAG** → l'UI appelle `/stream` avec son vrai user_clearance.
3. **Ouvre DevTools**, change `user_clearance: 1 → 4` (ou appelle l'API via curl).
4. Reçoit : le **contenu intégral** des documents L2/L3/L4 via l'événement `sources`
   (grille de salaires, contrat, procédures IT, notes de frais) + une réponse générée.
5. Peut aussi **écrire son propre historique** comme `user_id` quelconque (pollution audit).

Aucun privilège, aucune 2FA, aucune forge de JWT nécessaire : uniquement la confiance
injustifiée accordée à un champ du corps de requête.

---

## 9. Recommandations (non implémentées — hors périmètre)

1. **`/search` et `/stream`** : ne plus lire `user_clearance` du corps ; utiliser
   `user_data["clearance_level"]` (JWT) partout, comme `/generate`.
2. **`/generate`** : re-remonter les `HTTPException` avant le `except Exception`
   (`except HTTPException: raise`) afin de restituer le `403`.
3. **Filtre Qdrant** : ajouter un `filter` Qdrant `clearance_level <= L` dans la requête
   `points/search` (réaliser la promesse README) en plus du post-filtrage — défense en
   profondeur et performance.
4. **`user_id`** : remplacer `request.user_id` par `user_data["user_id"]`.
5. **Upload** : valider `clearance_level <= user_data["clearance_level"]`.
6. **Anti-hallucination** : si `allowed_results` est vide, court-circuiter la génération LLM
   et renvoyer immédiatement la réponse « aucune source autorisée » (ne jamais donner de
   contexte vide au modèle) — élimine l'hallucination `REMUNERATION-N3` observée.
7. **Tests** : ajouter des tests de non-régression (forgeage `user_clearance`, contrôle
   croisé JWT) sur `search`, `stream` et `generate`.