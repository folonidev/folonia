# Architecture and operations

FastAPI serves a public Jinja shell, local Tailwind assets and a same-origin JSON API. main.py checks Host and mutation Origin, sets CSP and prevents caching of API responses. app/sessions.py maps a random cookie digest to a process-local visitor, credential and lock. app/models.py uses SQLAlchemy with SQLite and a versioned PRAGMA user_version migration at startup. Back up the database while stopped before upgrading. Append ordered migration steps in migrate() for schema changes.

1. The browser submits a key over POST. app/gemini.py validates it by requesting a constrained token. The validation token is discarded.
2. POST /api/start combines profile, mode, up to three summaries from twelve recent lessons, frequent errors and ten due terms with app/prompts/live.txt. Google issues a single-use [ephemeral token](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens) with a server-defined deadline.
3. static/voice.js opens Google's [constrained WebSocket](https://ai.google.dev/gemini-api/docs/live-api/get-started-websocket). There is no inbound application WebSocket. CSP limits the outbound destination. Google controls the handshake. The worklet streams 40 ms mono PCM16 chunks at 16 kHz. Web Audio schedules 24 kHz responses. Google VAD interruptions cancel pending sources. Reconnection opens a new session using recent text and the original deadline. It cannot recover missing audio.
4. POST /api/finish saves browser-reported turns and elapsed seconds before requesting a validated report. Only a bounded transcript excerpt enters the review prompt. A placement estimate updates the profile. Vocabulary recall progresses through intervals of 1, 3, 7, 14, 30 and 60 days. A miss schedules another attempt in one minute.
5. The browser renders user and model text with textContent. API data is never placed in Cache Storage. Progress is personal study evidence and can be edited by the client. It should not be used for certification.

## Private VPS deployment

Run as an unprivileged account with a private persistent working directory and uv sync --locked --no-dev. Set ORIGIN to the exact public HTTPS origin. Leave GEMINI_API_KEY unset. Start .venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000 --workers 1 --no-access-log under a process supervisor. Reverse proxy HTTPS to loopback, preserve Host and Origin, disable body logging, limit request sizes and rate, and restrict access to trusted users. Use a dedicated origin. Multiple workers would split process-local sessions. Do not expose this personal deployment as an unrestricted public service. The SQLite guest profile has no account recovery or cross-device sync. Export and history load the whole learner timeline.

## Supabase and GitHub Pages

The optional static build uses relative URLs under the repository path. See [setup](supabase.md). The local F5 server and static site share a cloud adapter when a user signs in. Logged-out local requests retain the original Python implementation. Pages guests store learning data in IndexedDB. Supabase Auth JS 2.121.0 uses Google OAuth with PKCE. Its browser bundle and licenses are in static/vendor. Regenerate with Deno by bundling an entry that exports GoTrueClient from npm:@supabase/auth-js@2.121.0 using the browser platform.

The Edge Function resolves account identity through Supabase Auth. Only its service role can run the account RPC. A private table with RLS enabled stores the per-user progress document and a reference to a Vault secret. A UUID revision protects updates against concurrent overwrites. The client retries conflicting changes against the latest document. Stored credentials are validated before replacement. A delete trigger cleans up secrets when a profile or Auth user is removed. Guest and temporary credentials use an expiring AES-GCM envelope scoped to the current user or guest context.

Run `uv run python -m scripts.cloud_resources` after editing prompts or report schemas and redeploy the function. Cloud grading, scheduling and progress orchestration live in static/cloud.js. The function issues tokens and sends structured review requests to Google. Tests use a local PostgreSQL runtime with mock Vault functions and mocked HTTP endpoints, plus a two-context Chrome test. A real project is required for final OAuth and Vault verification.

## What runs where

```mermaid
flowchart TD
    P[GitHub Pages] -->|Static files| B[Browser]
    B -->|Guest progress on Pages| I[(IndexedDB)]
    B -->|Google login| A[Supabase Auth]
    B -->|Cloud API| F[Edge Function]
    F -->|Validate user| A
    F -->|Server-only RPC| D[(PostgreSQL and Vault)]
    B -->|Local guest| L[FastAPI and SQLite]
    L -->|Review and live token| G[Gemini]
    F -->|Review and live token| G
    B -->|Audio with ephemeral token| G
```

I kept audio on a direct connection to avoid routing microphone data through the application server. That still leaves the server responsible for processing keys and lesson text. A guest can keep progress locally without a login. A signed-in student gets cross-device access at the cost of trusting the account backend. Neither path provides end-to-end encrypted transcripts. Browser and database tests simulate the external providers. They cannot verify production permissions or model quality.
