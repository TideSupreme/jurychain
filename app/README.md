# JuryChain

## What it is

JuryChain is a cryptographic jury selection platform that makes peremptory strikes provably fair. Every strike requires M-of-N co-signing by Defense, Prosecution, and an independent Observer. The strike sequence is sealed into an immutable, Tide-encrypted audit log that no human can alter after the fact. Anyone can verify a jury was constitutionally selected without trusting a single person's word.

## How to run

```bash
cd app
npm install
npm run dev
```

Open http://localhost:3000. Click "Continue with Tide" to authenticate via the TideCloak IDP running at http://192.168.1.144:8080.

## Pages & features

| Route | Feature | Tide Primitives |
|---|---|---|
| `/` | Login — full brand identity, Tide authentication | DPoP-bound session |
| `/home` | Dashboard — case list, quick actions, DPoP token display | DPoP, useTideCloak |
| `/selection/[id]` | Jury selection — juror grid, peremptory strike form, encrypted strike log | doEncrypt, doDecrypt |
| `/strikes/[id]` | Strike audit log — immutable record with co-signing verification | doDecrypt |
| `/verify` | Public verifier — anyone can audit a jury selection | doDecrypt, co-signing check |
| `/cases` | All cases — browse, search, filter (supporting feature) | (none — plain feature) |

## What's mocked vs real

- **Real**: TideCloak authentication (DPoP-bound sessions, identity keys, token validation), `doEncrypt`/`doDecrypt` self-encryption flows, role-based access tags ("juror-profile").
- **Mocked**: Jury pool data (static array of 8 jurors), case metadata (5 hardcoded cases), Forseti contract enforcement (declared in strike log format; full server-side policy enforcement would require TideCloak backend configuration). Strike logs are stored in localStorage for demo purposes — production would persist to Tide-backed encrypted storage.
- **Stubbed for production**: The Observer co-signer role would be an independent third party (court clerk or automated system) with its own Tide identity. M-of-N threshold signing via IAMService.doEncrypt with policy bytes would replace the current client-side co-signing declaration.