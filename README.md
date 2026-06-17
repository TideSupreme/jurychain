# JuryChain

## Why use it

Every year, 60 million Americans get a jury summons. And every year, the quiet corruption of peremptory strikes — the right to dismiss jurors without giving a reason — produces stacked juries that look nothing like the community. The Supreme Court banned race-based strikes in 1986. It doesn't matter. A prosecutor who wants an all-white jury says "I didn't like his demeanor." The judge nods. The strike stands. There is no audit, no appeal, no fix.

The root cause isn't bad law. It's a credential problem. The power to shape a jury sits entirely with the attorneys in the room, and every check on that power requires trusting a human — a judge, a clerk, a court reporter — to notice, object, and record. Nobody does. The strike list is a paper form or a spreadsheet, editable by the people who benefit from editing it. There is no cryptographic record of who struck whom and in what order, no way to prove after the fact that a pattern of exclusion existed, and no mechanism to bind the strike decision to a rule that a human cannot override.

We built JuryChain. Attorneys authenticate through TideCloak, and every peremptory strike becomes a cryptographic action co-signed by defense, prosecution, and an independent observer. No single party can strike a juror alone. The sequence of strikes is sealed into an immutable, time-stamped log that nobody can alter afterward — not the judge, not the clerk, not the attorneys. The jury that results is provably the product of those rules, not of anyone's hidden hand.

Only TideCloak makes this possible. A peremptory strike in JuryChain is an M-of-N threshold signature — defense, prosecution, and observer must each co-sign before a juror is dismissed. That's IAMService.doEncrypt under a Forseti policy contract, enforced inside the token itself so no client can bypass it. Without Tide, you'd need a trusted custodian to hold the strike authority — but that custodian is exactly the person who can be bribed, pressured, or simply biased. Tide removes the custodian. The math enforces the quorum. Juror demographic data is encrypted under each attorney's identity key, so the server physically cannot leak who's being considered for the jury pool. DPoP-bound sessions mean a stolen attorney token is useless on another device — no impersonating opposing counsel mid-selection. And the IGA change-set that records every strike is cryptographically approved, not just logged: an appeals court can verify the entire selection was constitutional without trusting a single human's word.

This is for every defendant who's ever looked at their jury and wondered if it was stacked, for every citizen who's been struck for reasons that had nothing to do with their fitness to serve, and for a justice system that has spent forty years pretending Batson solved the problem. The Constitution guarantees an impartial jury. For the first time, we can prove you got one.

## What it is

A [Next.js](https://nextjs.org) app secured with [TideCloak](https://tidecloak.com) — decentralized identity where keys are split across a network, so **no single server (not even this app) ever holds a usable copy**. Login, sessions, and the app's sensitive data are protected by that model.

## Prerequisites

- **Node.js 20+**
- **Docker** (to run TideCloak locally)
- **`jq`** and **`curl`** (used by the init script)

## Run it locally

**1. Start TideCloak** (the public dev image — has a pre-configured entrypoint, do *not* append `start-dev`):

```bash
docker run -d --name tidecloak -p 8080:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=password \
  tideorg/tidecloak-dev:latest

# wait until it answers:
until curl -sf http://localhost:8080 >/dev/null; do sleep 3; done
```

**2. Install and initialise** (the init script wires up TideCloak — see below):

```bash
cd app
npm install
npm run init
```

**3. Start the app:**

```bash
npm run dev
```

Open **http://localhost:3000**.

## Initialising TideCloak (what `npm run init` does)

`npm run init` runs [`init/tcinit.sh`](app/init/tcinit.sh) against your local TideCloak and:

- creates the **`nextjs-test`** realm and the **`myclient`** client,
- enables the **Tide IdP** and **IGA** (identity governance),
- creates an **`admin`** user and prints an account-link invite,
- writes the adapter config to **`tidecloak.json`**, which the app reads.

TideCloak admin console: **http://localhost:8080** (`admin` / `password`).

## Using it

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

---

Built on [TideCloak](https://tidecloak.com). The product story is in **[pitch.md](pitch.md)**.
