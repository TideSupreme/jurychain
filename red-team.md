# Red-Team Report: JuryChain TideCloak Next.js App

## **What it is**

JuryChain is a Next.js 16 application using `@tidecloak/nextjs` for TideCloak login, a Tide DPoP helper page, and client-side Tide encryption/decryption APIs for mock jury-selection strike logs. The application presents itself as a verifiable jury-selection/audit-log system, but the implementation is largely demo/client-side: case data is hard-coded, strike logs are stored in browser `localStorage`, and most business routes are not server-gated.

Attacker model used for this review: **privileged insider with root on the server and/or database access**. Under this model, Tide can reduce blast radius for protected user secrets and encrypted payloads, but the application still must enforce server-side authorization, DPoP proof validation, policy gates, secure deployment, and client-bundle integrity.

---

## **Posture verdict**

**Demo-grade TideCloak integration with some good primitives present, but not production-ready.** The app has server-side token verification for the sample `/api/protected` endpoint and a Tide DPoP helper route with CSP hashes. However, the main business workflows are client-only and not protected by middleware, Forseti/policy gating is absent, DPoP proof enforcement is not visible on resource-server APIs, the “immutable/co-signed” audit log is only a client-side string convention, and global client-bundle integrity controls are missing.

Tide helps reduce exposure of identity material and Tide-encrypted payloads, but it does **not** make an app safe if the app serves malicious JavaScript, accepts bearer tokens without DPoP proof checks, stores audit data only in `localStorage`, or relies on client-side UI text as authorization/audit control.

---

## **Findings**

### **F-01 — Main business routes are not server-authenticated or role-gated**

- **Traditional outcome + severity:** **High.** A user can directly request `/home`, `/cases`, `/verify`, `/selection/:id`, and `/strikes/:id` without any server-side route gate shown in middleware. The application’s only middleware matcher covers `/protected`, not the actual jury-selection workflows.
- **Tide neutralization:** TideCloak can verify tokens and enforce roles when the app invokes the server middleware or server helpers. It does not automatically protect arbitrary routes unless the application configures those routes.
- **Mechanism:** Middleware is configured only for `/protected` and `/protected/:path*`. The business pages are client components and do not perform server-side redirects or server-side role checks before rendering.
- **Evidence:**
  - `middleware.ts:7-13` configures `protectedRoutes` only for `"/protected": ["offline_access"]`.
  - `middleware.ts:37-39` sets the matcher to `["/protected", "/protected/:path*"]`.
  - `app/layout.tsx:31-33` wraps the app with `TideCloakProvider`, but this is a provider, not a route gate.
  - `app/cases/page.tsx:1-3` is a client component and does not import or call TideCloak authorization.
  - `app/selection/[id]/page.tsx:35-39` uses `useTideCloak()` client-side for crypto helpers but does not server-gate route access.
- **Residual:** A compromised server/root user could modify middleware or client bundles regardless. Tide protects cryptographic identity operations only when the app consistently invokes the server-side protections and serves trustworthy code.

---

### **F-02 — DPoP helper exists, but resource-server DPoP proof enforcement is not evidenced**

- **Traditional outcome + severity:** **High.** The app advertises “DPoP-bound sessions,” but the protected API accepts an `Authorization: Bearer` token and does not visibly require or validate a DPoP proof header, `htm`, `htu`, nonce, `jti`, or key thumbprint binding. If the verification helper does not enforce DPoP proof internally, token replay remains possible.
- **Tide neutralization:** Tide’s DPoP flow can bind tokens to a browser-held key and reduce replay. That protection only applies to resource access if APIs verify the DPoP proof, not merely the bearer token.
- **Mechanism:** The DPoP auth page retrieves a private key from IndexedDB and signs a challenge, but `/api/protected` only extracts the bearer token and calls token verification.
- **Evidence:**
  - `app/tide_dpop/[...path]/route.ts:19-22` defines a CSP for the Tide DPoP helper page.
  - `app/tide_dpop/[...path]/route.ts:24-32` serves `public/tide_dpop_auth.html` with CSP and `Allow-CSP-From`.
  - `public/tide_dpop_auth.html:118-163` retrieves the DPoP key, validates message origin, signs `dpop-auth-challenge:<challenge>`, and posts the public key/signature back.
  - `app/api/protected/route.ts:8-16` reads only the `authorization` bearer token.
  - `app/api/protected/route.ts:18-20` calls `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])`; no DPoP proof header validation is visible in app code.
  - `app/home/page.tsx:45-54` copies the token to clipboard and labels it “DPoP-bound token copied,” increasing replay impact if APIs accept bearer-only tokens.
- **Residual:** Even with correct DPoP, a root-compromised server can serve malicious JavaScript to ask the legitimate browser to sign requests. DPoP reduces replay from stolen tokens but does not eliminate risk from malicious origin code.

---

### **F-03 — T-09 JWT verification is partially implemented but not globally sufficient**

- **Traditional outcome + severity:** **Medium/High.** The sample API performs server-side token verification using the TideCloak server helper and embedded config, but main application routes are not covered, and the app code does not directly evidence `createLocalJWKSet`, issuer, authorized party/client, `exp`, or `iat` checks.
- **Tide neutralization:** Embedded JWKS reduces dependence on live remote JWKS fetching and limits some IdP/JWKS substitution risks. Tide cannot compensate for routes/actions that never call server verification.
- **Mechanism:** `/api/protected` verifies a bearer token with a role list, and `tidecloak.json` contains an embedded JWK. Middleware protects only `/protected`.
- **Evidence:**
  - `app/api/protected/route.ts:2-3` imports `verifyTideCloakToken` and `tcConfig`.
  - `app/api/protected/route.ts:18-20` invokes `verifyTideCloakToken(tcConfig, token, [ALLOWED_ROLE])`.
  - `tidecloak.json:1` contains an embedded `jwk.keys` array with an Ed25519 public signing key.
  - `data/tidecloak.json:1` duplicates the embedded JWK config.
  - `middleware.ts:7-13` configures a protected route with role `offline_access`.
  - `middleware.ts:37-39` limits middleware coverage to `/protected`.
- **Residual:** Because the app relies on SDK internals, this review cannot confirm from application code that `createLocalJWKSet` rather than `createRemoteJWKSet` is used, or that `iss`, `azp`/client, `exp`, and `iat` are all enforced. A server/root attacker can also replace the embedded JWK or verification code.

---

### **F-04 — Forseti / Tide policy gating is absent for business actions**

- **Traditional outcome + severity:** **High.** The app enables Tide IGA during setup and uses a Tide role mapper, but the actual business action—recording a peremptory strike—is not guarded by a server-side policy or Forseti decision. “Defense + Prosecution + Observer” co-signing is just appended as text.
- **Tide neutralization:** Tide/Forseti can enforce governance, role decisions, and policy-backed access when the app calls the policy gate. It does not automatically convert client-side UI strings into enforceable approvals.
- **Mechanism:** `recordStrike()` creates a string claiming co-signature and encrypts it. No server approval, no multi-party signature, no policy-check API call, and no durable append-only server log are visible.
- **Evidence:**
  - `init/tcinit.sh:126-132` enables IGA via `/tide-admin/toggle-iga`.
  - `init/realm.json:75-84` configures the `tide-roles-mapper`.
  - `app/selection/[id]/page.tsx:65-73` constructs the strike entry string.
  - `app/selection/[id]/page.tsx:73` includes literal text `Co-signed: Defense + Prosecution + Observer`.
  - `app/selection/[id]/page.tsx:75-81` encrypts the local log but performs no policy decision.
  - `app/selection/[id]/page.tsx:83` stores the encrypted log in browser `localStorage`.
- **Residual:** Tide can protect policy-enforced workflows, but this app currently does not show an enforced policy workflow. A malicious client, compromised browser, or root-served malicious bundle can generate false “co-signed” entries.

---

### **F-05 — “Immutable audit log” is not actually immutable or server-backed**

- **Traditional outcome + severity:** **High.** The app represents strike logs as immutable and cryptographically co-signed, but the log is stored in browser `localStorage` and overwritten client-side. A user can delete, replace, or fork the log locally. The app computes display hashes from string length and index, not cryptographic signatures.
- **Tide neutralization:** Tide encryption can protect confidentiality of encrypted entries. It does not provide immutability, append-only storage, consensus, or multi-party signing unless the app implements those mechanisms.
- **Mechanism:** The app decrypts the previous log, appends a new line, re-encrypts the whole log, and writes the result back to `localStorage`.
- **Evidence:**
  - `app/selection/[id]/page.tsx:54-61` restores encrypted strike logs from `localStorage`.
  - `app/selection/[id]/page.tsx:78-81` appends to the decrypted log and re-encrypts the full log.
  - `app/selection/[id]/page.tsx:83` writes `strikes:${caseId}` to `localStorage`.
  - `app/strikes/[id]/page.tsx:25-32` reads the audit log from `localStorage` and decrypts it.
  - `app/strikes/[id]/page.tsx:43` derives a pseudo-hash from `line.length`, index, and case ID, not a cryptographic signature.
  - `app/verify/page.tsx:22-23` verifies by reading `localStorage`, not a trusted server ledger.
- **Residual:** Tide-encrypted ciphertext may remain confidential against raw storage disclosure, but local state can be removed, replayed, replaced, or generated by a malicious client. Integrity and non-repudiation remain application responsibilities.

---

### **F-06 — E2EE is used, but authorization semantics are unclear and appear self/developer-demo oriented**

- **Traditional outcome + severity:** **Medium.** The app uses `doEncrypt`/`doDecrypt` with tag `juror-profile`, which is good for confidentiality, but the realm evidence shows default self-encrypt/self-decrypt roles and `appUser`; it does not show a clear policy-governed role/tag model for public verification, attorneys, observers, or juror-profile access.
- **Tide neutralization:** Tide E2EE can protect data at rest from DB/server insiders when encryption and tag policy are configured correctly. It does not decide the legal/business authorization model unless the app maps tags and policies correctly.
- **Mechanism:** Client-side encryption/decryption is invoked on strike logs. Realm default roles include `_tide_message.selfencrypt` and `_tide_message.selfdecrypt`.
- **Evidence:**
  - `app/selection/[id]/page.tsx:38-39` imports `doEncrypt`, `doDecrypt`, and sets `TAG = 'juror-profile'`.
  - `app/selection/[id]/page.tsx:75-81` encrypts the strike entry/log using `doEncrypt([{ data, tags: [TAG] }])`.
  - `app/verify/page.tsx:8-10` imports `doDecrypt` and sets the same `TAG`.
  - `app/verify/page.tsx:32-33` decrypts the stored strike log using `doDecrypt`.
  - `app/strikes/[id]/page.tsx:18-19` uses `doDecrypt` with `TAG = 'juror-profile'`.
  - `init/realm.json:15-22` defines `_tide_message.selfencrypt` and `_tide_message.selfdecrypt`.
  - `init/realm.json:29-33` grants self encrypt/decrypt and `appUser` in default roles.
- **Residual:** If tag authorization is misconfigured or self-decrypt is too broad, confidentiality expectations may not match the business claim. A compromised server can also serve code that asks an authorized user’s browser to decrypt and exfiltrate plaintext.

---

### **F-07 — Client-bundle integrity and global CSP are missing except for the DPoP helper**

- **Traditional outcome + severity:** **Medium/High.** The DPoP helper route has a hash-pinned CSP, but the main app has no global CSP, no SRI configuration, and extensive inline styles/`dangerouslySetInnerHTML`. Under the privileged-server attacker model, malicious JavaScript served from the app origin can steal tokens, invoke Tide decrypt operations in the user’s browser, or alter audit UI.
- **Tide neutralization:** Tide can protect keys and encrypted data against passive storage compromise. It does not protect users from malicious JavaScript served by the trusted origin unless the app deploys client integrity controls and secure release practices.
- **Mechanism:** `next.config.js` is empty. The DPoP route sets a targeted CSP; the main app does not.
- **Evidence:**
  - `next.config.js:1-5` contains no security headers, CSP, SRI, or build integrity configuration.
  - `app/tide_dpop/[...path]/route.ts:19-22` defines a CSP only for the DPoP helper HTML.
  - `app/tide_dpop/[...path]/route.ts:28-31` applies CSP only to that route response.
  - `app/layout.tsx:24-25` uses `dangerouslySetInnerHTML` for global style injection.
  - `app/page.tsx:125` uses `dangerouslySetInnerHTML` for inline animation CSS.
- **Residual:** CSP/SRI reduce but do not eliminate supply-chain or server-compromise risk. A root attacker can still alter server-rendered HTML or CSP headers unless deployment uses external integrity verification and hardened release controls.

---

### **F-08 — Default admin credentials and local HTTP setup are unsafe if reused beyond local demo**

- **Traditional outcome + severity:** **Medium.** The init script defaults to `admin/password`, local HTTP URLs, and a public client. This is acceptable only for disposable local development. If copied into staging/production, it creates a straightforward admin compromise path.
- **Tide neutralization:** Tide admin governance can reduce rogue-admin risk when deployed correctly with real credentials, secure transport, and change approval. Tide does not secure a deployment that retains default admin credentials.
- **Mechanism:** Shell defaults assign weak credentials and HTTP endpoints.
- **Evidence:**
  - `init/tcinit.sh:29-36` sets defaults including `TIDECLOAK_LOCAL_URL=http://localhost:8080`, `CLIENT_APP_URL=http://localhost:3000`, `KC_USER=admin`, and `KC_PASSWORD=password`.
  - `init/tcinit.sh:77-84` exchanges those credentials for an admin token.
  - `tidecloak.json:1` uses `auth-server-url":"http://localhost:8080/"` and `"public-client":true`.
  - `init/realm.json:46-53` configures redirect URIs and web origins for `http://localhost:3000`.
- **Residual:** For local demos, this may be expected. In any shared environment, credentials must be rotated, TLS enforced, and setup scripts treated as privileged deployment tooling.

---

### **F-09 — Supply-chain pinning is weak**

- **Traditional outcome + severity:** **Medium.** Dependencies are version-ranged and no lockfile was provided in the audit bundle. A supply-chain compromise or unexpected minor/patch behavior change could alter authentication, middleware, or crypto-helper behavior.
- **Tide neutralization:** Tide does not neutralize malicious application dependencies or compromised build artifacts. The app must pin, review, and attest its supply chain.
- **Mechanism:** `next`, React packages, and TideCloak SDK use broad ranges.
- **Evidence:**
  - `package.json:12-16` uses `next: "16.x"`, `react: "19.x"`, `react-dom: "19.x"`, and `@tidecloak/nextjs: "^0.13.32"`.
  - No `package-lock.json`, `pnpm-lock.yaml`, or `yarn.lock` was included in the supplied files.
- **Residual:** Pinning and lockfiles reduce accidental drift but do not eliminate malicious maintainer, registry, CI, or build-system risk.

---

### **F-10 — `/api/protected` uses a universal role and returns sensitive identity fields**

- **Traditional outcome + severity:** **Medium.** The sample API allows any authenticated user with `offline_access`, which the middleware comment states is granted to every authenticated user, and returns `vuid` and `tideuserkey`. That may be acceptable for a demo, but it is too broad for production identity-data access.
- **Tide neutralization:** TideCloak can enforce realm/client roles and claims. The app must choose least-privilege roles and minimize returned identity material.
- **Mechanism:** `ALLOWED_ROLE` is `offline_access`; successful response includes user identity fields.
- **Evidence:**
  - `app/api/protected/route.ts:5` sets `ALLOWED_ROLE = 'offline_access'`.
  - `middleware.ts:10-12` comments that `offline_access` is granted to every authenticated user.
  - `app/api/protected/route.ts:27-30` returns `{ vuid: user.vuid, userkey: user.tideuserkey }`.
- **Residual:** A valid but low-privilege account can access this endpoint. Tide can verify who the user is, but authorization scope is an application choice.

---

## **App-responsibility checklist**

| Control | Status | Evidence / rationale |
|---|---:|---|
| **T-09 server-side JWT verification with embedded JWKS; local JWKS, not remote; `iss`/`azp`/`exp`/`iat`** | **FAIL** | Partial implementation exists: `/api/protected` calls `verifyTideCloakToken` with config (`app/api/protected/route.ts:18-20`), and embedded JWK is present (`tidecloak.json:1`). Middleware protects `/protected` only (`middleware.ts:37-39`). However, the app code does not directly evidence `createLocalJWKSet`, absence of `createRemoteJWKSet`, or explicit `iss`/`azp`/`exp`/`iat` checks, and the main business routes are not server-verified. |
| **T-05 DPoP / token replay protection** | **FAIL** | DPoP helper page and CSP are present (`app/tide_dpop/[...path]/route.ts:19-31`; `public/tide_dpop_auth.html:118-163`). But `/api/protected` accepts bearer auth and shows no DPoP proof-header validation (`app/api/protected/route.ts:8-20`). Token copy-to-clipboard exists (`app/home/page.tsx:45-54`). |
| **T-10 Forseti / policy gating** | **FAIL** | IGA is enabled during setup (`init/tcinit.sh:126-132`) and Tide role mapper exists (`init/realm.json:75-84`), but strike recording performs no server-side policy check and no enforceable multi-party approval (`app/selection/[id]/page.tsx:65-83`). |
| **T-01/T-02 secrets at rest under DB/server breach** | **PASS with residual risk** | No confidential client secret is present; client is public (`tidecloak.json:1`). E2EE ciphertext is used for strike logs (`app/selection/[id]/page.tsx:75-83`). However, default setup credentials exist (`init/tcinit.sh:29-36`), and a root server attacker can alter code served to users. |
| **E2EE: `doEncrypt`/`doDecrypt`; self vs policy-governed use** | **FAIL** | Encryption/decryption APIs are used (`app/selection/[id]/page.tsx:75-81`; `app/verify/page.tsx:32-33`; `app/strikes/[id]/page.tsx:25-32`). But realm evidence shows self encrypt/decrypt default roles (`init/realm.json:15-22`, `init/realm.json:29-33`) and no clear policy-governed authorization model for `juror-profile` or public verification. |
| **T-14 client-bundle integrity: SRI/CSP** | **FAIL** | DPoP helper route has CSP hashes (`app/tide_dpop/[...path]/route.ts:19-31`), but the global Next app has no CSP/SRI configuration (`next.config.js:1-5`) and uses inline style injection (`app/layout.tsx:24-25`; `app/page.tsx:125`). |
| **Unauthenticated setup/admin routes** | **N-A / local tooling risk** | No unauthenticated Next.js setup/admin route was found. Admin setup occurs through `init/tcinit.sh` using a bearer admin token (`init/tcinit.sh:77-84`, `init/tcinit.sh:121-132`). However, the script defaults to `admin/password` (`init/tcinit.sh:34-35`) and must not be reused in shared environments. |

---

## **Breach blast-radius**

### **Exposed or weakly protected under server/root compromise**

- The server can serve modified JavaScript to authenticated users. That code can:
  - read client tokens from app state;
  - trigger `doDecrypt` in an authorized browser and exfiltrate plaintext;
  - forge UI states or local audit logs;
  - alter policy/verification flows.
- Main app routes are not middleware-protected except `/protected`.
- Strike logs are browser-local and overwriteable.
- “Co-signing” and “immutability” are not enforced by server-side signatures, append-only storage, or Forseti policy.
- Clipboard token copying increases risk if resource APIs accept bearer-only tokens.
- Local/demo admin defaults and HTTP settings are dangerous if promoted unchanged.

### **Protected or reduced by Tide, when correctly configured**

- Embedded JWK configuration reduces reliance on runtime remote JWKS fetching for token verification, assuming the SDK verifies locally and the config is not tampered with.
- TideCloak identity secrets are not stored as ordinary app DB secrets.
- Tide E2EE can protect encrypted payload confidentiality from passive DB/storage disclosure, assuming correct tag/policy configuration and trustworthy client code.
- DPoP can reduce token replay if resource servers validate proof headers and token binding.

### **Not protected by Tide alone**

- Malicious app-origin JavaScript.
- Missing server-side route gates.
- Missing resource-server DPoP proof enforcement.
- Missing policy/Forseti decisions.
- Mutable local audit logs.
- Weak deployment credentials or supply-chain compromise.

---

## **Residual risk**

Even after remediation, residual risk remains. Tide can materially reduce the blast radius of DB/server compromise for identity and encrypted data, but it does not make the application immune to a root attacker who can alter code, deployment artifacts, CSP headers, or runtime configuration. Production deployment should assume defense-in-depth:

- protect every sensitive route and API server-side;
- validate JWTs locally with embedded JWKS and explicit issuer/audience/client/time claims;
- require and verify DPoP proofs on resource APIs;
- move strike recording to a server-backed, append-only, policy-gated workflow;
- use Forseti/Tide policy decisions for role- and multi-party approvals;
- define clear E2EE tag authorization, not only self-encrypt/self-decrypt defaults;
- deploy global CSP/SRI or equivalent client-integrity controls;
- remove demo credentials and enforce TLS;
- pin dependencies and lock builds.
