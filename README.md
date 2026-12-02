<div align="center">
  <img src="docs/aero/readme/hero.svg" width="960" alt="AERO · Local engineering workspace for agent sessions and project knowledge">
</div>

<h1 align="center">AERO</h1>

<p align="center">A local-first workspace for specialist conversations, searchable engineering documents, and a record of what happened along the way.</p>

<p align="center">
  <a href="#download">Download for Windows</a> · <a href="#demo">Watch the demo</a> · <a href="#architecture">Architecture</a> · <a href="#run-from-source">Run from source</a>
</p>

## Download

**Windows x64 portable preview**

[Download the ZIP](https://github.com/Rakshit-Rangarajan/AERO/releases/download/v0.1.0-local-ai.2/AERO-0.1.0-local-ai.2-windows-x64.zip) · [SHA-256 checksum](https://github.com/Rakshit-Rangarajan/AERO/releases/download/v0.1.0-local-ai.2/SHA256SUMS.txt) · [Release notes](https://github.com/Rakshit-Rangarajan/AERO/releases/tag/v0.1.0-local-ai.2)

Extract the whole archive and open **AERO.exe**. The ZIP includes the desktop app, Node.js runtime, and offline specialist model. The preview is built from the [bundled model branch](https://github.com/Rakshit-Rangarajan/AERO/tree/feature/bundled-agent-model). The source on `main` provides the local workspace foundation.

## Demo

https://github.com/user-attachments/assets/350bfb7e-3c04-40af-8a31-6936ec217221

[Download the 22-second captioned MP4](docs/aero/media/aero-offline-demo.mp4?raw=true). The walkthrough uses a fictional release checklist and shows specialist selection and keyword search in a fresh local workspace.

## Try the offline model

1. Open the Windows preview and go to **Command center**.
2. Type `Draft installation documentation and a quickstart guide.`
3. Select **Use Calliope** in the **Offline suggestion** row. AERO changes the specialist and leaves your draft ready to edit or send.

The classifier runs inside the app before the draft is sent. It needs no API key, model download, GPU, or connection. Generated replies use a configured provider or the local development adapter.

| Workflow | What it does |
| --- | --- |
| **Command center** | Start a conversation, choose a specialist, and retain session history locally. |
| **Knowledge** | Import a document and find matching text with local keyword search. Semantic search is optional. |
| **Activity** | Review recorded workspace events such as document indexing and message activity. |

<details>
<summary><strong>See screenshots</strong></summary>

| Command center | Offline specialist | Local document search |
| --- | --- | --- |
| [![Command center in a fresh workspace](docs/aero/images/command-center.png)](docs/aero/images/command-center.png) | [![Calliope selected with the draft still open](docs/aero/images/specialist-selected.png)](docs/aero/images/specialist-selected.png) | [![Knowledge search finds the matching line in the release checklist](docs/aero/images/knowledge-search.png)](docs/aero/images/knowledge-search.png) |

</details>

## Architecture

<p align="center">
  <img src="docs/aero/readme/architecture.svg" width="960" alt="Electron runs the workspace UI and local Next.js server. The browser uses the preview classifier. SQLite stores local records. Provider calls, Qdrant and Langfuse are optional.">
</p>

The desktop wrapper starts Next.js on a loopback port. SQLite holds sessions, messages, audit events, and extracted documents. The offline classifier evaluates the draft in the browser. Provider-backed replies and embeddings use the server, and Langfuse tracing is opt-in.

<details>
<summary><strong>Offline recommendation sequence</strong></summary>

```mermaid
sequenceDiagram
    actor User
    participant UI as Command center
    participant Model as Bundled classifier
    participant API as Loopback API
    User->>UI: Type a draft
    UI->>Model: Classify locally
    alt Recognized category
        Model-->>UI: Suggest a specialist
        UI-->>User: Show an optional action
        User->>UI: Select the suggested specialist
        UI-->>User: Keep draft open and unsent
    else Insufficient evidence
        Model-->>UI: Abstain
    end
    opt User sends a message
        User->>UI: Send
        UI->>API: Submit to local server
    end
```

</details>

### Data model

The diagram shows the main workspace tables and selected fields from [the SQLite schema](src/lib/db.ts). Audit events can carry a session ID as a logical association.

```mermaid
erDiagram
    SESSIONS ||--o{ MESSAGES : contains
    SESSIONS ||--o{ SESSION_AGENTS : has
    KNOWLEDGE_DOCUMENTS ||--o{ KNOWLEDGE_VECTOR_STATE : tracks
    COMPANIES ||--o{ COMPANY_REPOSITORIES : lists
    PLANS ||--o{ PLAN_PHASES : includes
    PLANS o|--o{ PLAN_MILESTONES : includes
    SESSIONS {
        text id PK
        text kind
        text title
    }
    MESSAGES {
        text id PK
        text session_id FK
        text role
    }
    SESSION_AGENTS {
        text session_id PK,FK
        text agent_id PK
    }
    KNOWLEDGE_DOCUMENTS {
        text id PK
        text title
        text source
    }
    KNOWLEDGE_VECTOR_STATE {
        text document_id PK,FK
        text collection_name PK
        text fingerprint
    }
    COMPANIES {
        text id PK
        text name
    }
    COMPANY_REPOSITORIES {
        text id PK
        text company_id FK
        text remote_url
    }
    PLANS {
        text id PK
        text status
    }
    PLAN_PHASES {
        text id PK
        text plan_id FK
        int position
    }
    PLAN_MILESTONES {
        text id PK
        text plan_id FK
        text due_date
    }
```

### Scalability

The local preview runs one app server with one SQLite database per workspace. Qdrant and Langfuse can run as separate services. The shared-workspace design below is a proposal and has no published capacity measurements.

```mermaid
flowchart TB
    subgraph Current["Current · single-user local workspace"]
        UI["Desktop or browser"] --> Local["Loopback Next.js"]
        Local --> SQLite[("SQLite")]
        Local -. optional .-> Optional["Qdrant and Langfuse"]
    end
    subgraph Proposed["Proposed · shared deployment"]
        Identity["Verified user and workspace identity"] --> API["Stateless API replicas"]
        API --> PG[("PostgreSQL with workspace isolation")]
        API --> Queue["Ingestion queue"]
        Queue --> Workers["Extraction and embedding workers"]
        Workers --> Storage[("Object storage and scoped vector index")]
        API --> Limits["Rate limits and provider budgets"]
    end
    Local -. design path .-> Identity
    classDef live fill:#13382e,stroke:#54bd9e,color:#effff8
    classDef future fill:#2a2347,stroke:#a18ade,color:#f5efff
    class UI,Local,SQLite,Optional live
    class Identity,API,PG,Queue,Workers,Storage,Limits future
```

See [implementation status](docs/aero/IMPLEMENTATION_STATUS.md) and [architecture decisions](docs/aero/DECISIONS.md) for design boundaries and planned work.

## Bundled model

<p align="center">
  <img src="docs/aero/readme/model-examples.svg" width="960" alt="Two doughnut charts. The dataset includes 40 training examples and 12 separate smoke cases. Database, frontend, documentation and QA automation each have 10 training examples.">
</p>

The English-language naïve Bayes classifier was trained on 40 synthetic drafts across four specialties. Twelve separate synthetic cases exercise routing and abstention. These charts count examples. Broader model accuracy has yet to be measured. See the [training examples](https://github.com/Rakshit-Rangarajan/AERO/blob/feature/bundled-agent-model/scripts/local-agent-examples.json) and [trainer](https://github.com/Rakshit-Rangarajan/AERO/blob/feature/bundled-agent-model/scripts/train-local-agent-model.mjs).

## Run from source

Requires Node.js 22.13 or later and npm. Clone `main` for the foundation. To run the preview from source, switch to `feature/bundled-agent-model` before installing.

```powershell
npm ci
npm run dev
```

Open `http://127.0.0.1:3000`. The default workspace database is `data/aero.sqlite`. Use `AERO_DATA_DIR` or `AERO_KNOWLEDGE_ROOT` to choose different local paths.

For generated replies, configure an OpenAI-compatible endpoint with `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL`, or use the app’s first-run provider setup. Keep the workspace and its provider configuration private. This foundation is intended to run on localhost.

<details>
<summary><strong>Optional services, export, and checks</strong></summary>

- Start Qdrant and Langfuse with `podman compose -f infra/containers/compose.yaml up -d`. Qdrant listens on `6333` and `6334`. Langfuse listens on `3010`. The compose file binds services to loopback.
- For semantic search, configure an embedding provider and Qdrant. If either is unavailable, AERO uses local keyword search. Configured Langfuse delivery can include submitted prompts and generated replies.
- Use `npm run export:app` to build the source-based standalone ZIP. That export uses a separately installed Node.js runtime. The Windows release ZIP bundles its runtime.
- Run `npm test`, `npm run typecheck`, and `npm run build` for local verification. To inspect lint and dependency findings, also run `npm run lint` and `npm audit`.

</details>

---

<div align="center">
  <img src="docs/aero/readme/footer.svg" width="960" alt="AERO engineering workspace">
  <p><a href="https://github.com/Rakshit-Rangarajan/AERO/releases">Releases</a> · <a href="docs/aero/IMPLEMENTATION_STATUS.md">Implementation status</a> · <a href="https://github.com/Rakshit-Rangarajan/AERO/issues">Issues</a></p>
</div>
