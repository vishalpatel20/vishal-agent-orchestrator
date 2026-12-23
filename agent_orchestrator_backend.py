"""
Agent Orchestrator Backend — Vishal Patel
Architecture: Frontend -> FastAPI Backend -> Manager Agent
              -> Parallel Specialist Agents (250 registered)
              -> Verifier Agent -> Final Output

Run:  pip install fastapi uvicorn openai
      OPENAI_API_KEY=your_key uvicorn agent_orchestrator_backend:app --reload
"""

import asyncio
import os
import time
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import AsyncOpenAI

app = FastAPI(title="Agent Orchestrator — Vishal Patel")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
MODEL = "gpt-4o-mini"

# ------------------------------------------------------------------
# 250-AGENT REGISTRY (12 departments, counts sum to exactly 250)
# ------------------------------------------------------------------
DEPARTMENTS = {
    "Research": 30, "Script": 30, "Visual": 30, "Video Editing": 30,
    "Voice": 20, "SEO/YouTube": 25, "Social Media": 25,
    "Teaching/PPT": 25, "Job/Career": 15, "QA/Verifier": 20,
}
# NOTE: 30+30+30+30+20+25+25+25+15+20 = 250

AGENT_REGISTRY = []
_id = 1
for dept, count in DEPARTMENTS.items():
    for i in range(1, count + 1):
        AGENT_REGISTRY.append({
            "id": _id, "name": f"{dept} Agent {i:02d}",
            "department": dept, "status": "STANDBY",
        })
        _id += 1
assert len(AGENT_REGISTRY) == 250


# ------------------------------------------------------------------
# CORE AGENT CALL — every agent is an LLM call with its own role prompt
# ------------------------------------------------------------------
async def call_agent(role: str, system_prompt: str, user_prompt: str) -> dict:
    start = time.time()
    response = await client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.7,
    )
    return {
        "agent": role,
        "output": response.choices[0].message.content,
        "seconds": round(time.time() - start, 1),
        "status": "DONE",
    }


# ------------------------------------------------------------------
# SPECIALIST AGENTS
# ------------------------------------------------------------------
async def research_agent(topic: str) -> dict:
    return await call_agent(
        "Research Agent",
        "You are a Research Agent. Find audience pain points, "
        "trending angles and the strongest hook. Short bullets.",
        f"Topic: {topic}. Format: 30-second vertical reel.",
    )


async def script_agent(topic: str) -> dict:
    return await call_agent(
        "Script Agent",
        "You are a Script Agent. Write a shot-wise 30s script: "
        "Hook 0-3s, Problem, Demo, Result, CTA. One line per shot.",
        f"Topic: {topic}.",
    )


async def visual_agent(topic: str) -> dict:
    return await call_agent(
        "Visual Agent",
        "You are a Visual Agent. Give thumbnail title (2-5 words), "
        "composition, colors, caption + 5 hashtags.",
        f"Topic: {topic}.",
    )


async def verifier_agent(topic: str, results: list) -> dict:
    combined = "\n\n".join(
        f"{r['agent']}:\n{r['output']}" for r in results)
    return await call_agent(
        "Verifier Agent",
        "You are the Verifier + Manager. Cross-check all agent outputs, "
        "remove weak/duplicate points, score quality /10, and produce "
        "ONE final ready pack: Hook, Script, Thumbnail + Caption, Next Step.",
        f"Topic: {topic}\n\n{combined}",
    )


# ------------------------------------------------------------------
# ORCHESTRATOR PIPELINE
# User Input -> Manager -> Parallel Agents -> Verifier -> Final Output
# ------------------------------------------------------------------
class RunRequest(BaseModel):
    topic: str
    format: str = "30-second vertical reel"


@app.post("/api/run-pipeline")
async def run_pipeline(req: RunRequest):
    total_start = time.time()

    # STEP 1: Manager Agent splits the task
    manager = await call_agent(
        "Manager Agent",
        "You are the Manager Agent. Split the topic into briefs for "
        "Research, Script and Visual agents. 3 short lines.",
        f"Topic: {req.topic}. Format: {req.format}.",
    )

    # STEP 2: Specialist agents run IN PARALLEL (asyncio.gather)
    research, script, visual = await asyncio.gather(
        research_agent(req.topic),
        script_agent(req.topic),
        visual_agent(req.topic),
    )

    # STEP 3: Verifier checks + synthesizes final pack
    final = await verifier_agent(req.topic, [research, script, visual])

    return {
        "topic": req.topic,
        "total_agents_registered": 250,
        "agents_engaged": 5,  # Manager + 3 specialists + Verifier
        "manager_brief": manager,
        "parallel_agents": [research, script, visual],
        "final_pack": final,
        "total_seconds": round(time.time() - total_start, 1),
        "human_approval_required": True,
    }


@app.get("/api/agents")
async def list_agents():
    """Full 250-agent registry for the dashboard."""
    return {
        "total": len(AGENT_REGISTRY),
        "departments": DEPARTMENTS,
        "agents": AGENT_REGISTRY,
    }


@app.get("/api/health")
async def health():
    return {"status": "live", "agents": 250, "model": MODEL}
