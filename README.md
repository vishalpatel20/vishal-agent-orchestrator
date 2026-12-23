# Agent Orchestrator — Vishal Patel

A multi-agent orchestration system with **250 registered specialist agents** across 10 departments. A Manager Agent splits any topic into sub-tasks, specialist agents execute **in parallel**, a Verifier Agent quality-checks the combined output, and the system returns one ready-to-use final pack — with human approval before publishing.

**Live demo:** https://vishal-agent-orchestrator.vercel.app/

> Honest note: the public live demo is a static frontend that visualises the pipeline and generates topic-based sample output in the browser. The real LLM-backed pipeline is the FastAPI backend in this repository (`agent_orchestrator_backend.py`) — run it with your own API key to get live model-generated answers.

## Architecture

```mermaid
flowchart LR
    U[User Input<br/>any topic] --> M[Manager Agent<br/>splits task]
    M --> P{Parallel Execution<br/>asyncio.gather}
    P --> R[Research Agent<br/>pain points, angles, hook]
    P --> S[Script Agent<br/>shot-wise 30s script]
    P --> V[Visual Agent<br/>thumbnail, caption, hashtags]
    R --> Q[Verifier Agent<br/>quality check + score]
    S --> Q
    V --> Q
    Q --> F[Final Output Pack]
    F --> H[Human Approval<br/>before publishing]
```

## Pipeline Flow

1. **User Input** — any topic, e.g. "AI Ad, Bina Camera"
2. **Manager Agent** — splits the topic into briefs for each specialist
3. **Parallel Agents** — Research, Script and Visual agents run at the same time (`asyncio.gather`), not one after another
4. **Verifier Agent** — cross-checks consistency, removes weak/duplicate points, scores quality /10
5. **Final Output** — one merged pack: hook, script, thumbnail + caption, next step
6. **Human Approval** — nothing publishes without the owner's approval

## 250-Agent Registry

Only the relevant subset activates per task — the rest stay on standby. This keeps cost and latency low.

| Department | Agents |
|---|---:|
| Research | 30 |
| Script | 30 |
| Visual / Thumbnail | 30 |
| Video Editing | 30 |
| Voice | 20 |
| SEO / YouTube | 25 |
| Social Media | 25 |
| Teaching / PPT | 25 |
| Job / Career | 15 |
| QA / Verifier | 20 |
| **Total** | **250** |

## Tech Stack

- **Backend:** Python, FastAPI, Uvicorn
- **Concurrency:** `asyncio.gather` for parallel agent execution
- **LLM:** OpenAI API (async client), one role prompt per agent
- **Frontend:** HTML, CSS, vanilla JavaScript (no framework)
- **Deployment:** Vercel (static demo)

## How to Run

### Frontend (static demo)

Open `index.html` in any browser, or visit the live demo above.

### Backend (real LLM pipeline)

```bash
pip install -r requirements.txt
cp .env.example .env   # add your OPENAI_API_KEY
OPENAI_API_KEY=your_key uvicorn agent_orchestrator_backend:app --reload
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/run-pipeline` | Run full pipeline. Body: `{"topic": "AI Ad, Bina Camera", "format": "30-second vertical reel"}` |
| GET | `/api/agents` | Full 250-agent registry with departments |
| GET | `/api/health` | Service status, agent count, model |

### Example response (trimmed)

```json
{
  "topic": "AI Ad, Bina Camera",
  "total_agents_registered": 250,
  "agents_engaged": 5,
  "parallel_agents": [
    {"agent": "Research Agent", "status": "DONE", "seconds": 4.1},
    {"agent": "Script Agent", "status": "DONE", "seconds": 3.6},
    {"agent": "Visual Agent", "status": "DONE", "seconds": 3.9}
  ],
  "final_pack": {"agent": "Verifier Agent", "status": "DONE"},
  "human_approval_required": true
}
```

## Design Decisions

- **Parallel, not sequential:** independent agents run concurrently, so total time is close to the slowest agent, not the sum.
- **Verifier gate:** no output ships without a quality/consistency check and score.
- **Subset activation:** 250 agents registered, only relevant ones engaged per task — cost control by design.
- **Human in the loop:** final approval stays with the owner.

## Author

**Vishal Patel** — Technical Trainer & AI Filmmaking Trainer, Ahmedabad. 5+ years in IT training and development.
