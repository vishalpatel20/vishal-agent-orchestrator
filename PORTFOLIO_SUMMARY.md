# Agent Orchestrator — One-Page Portfolio Summary

**Vishal Patel** · Technical Trainer & AI Filmmaking Trainer · Ahmedabad
**Live demo:** https://vishal-agent-orchestrator.vercel.app/

## What I Built

A multi-agent orchestration system with **250 registered specialist agents** across 10 departments (Research, Script, Visual, Video Editing, Voice, SEO/YouTube, Social Media, Teaching/PPT, Job/Career, QA/Verifier).

## How It Works

User gives any topic → **Manager Agent** splits it into sub-tasks → **Research, Script and Visual agents run in parallel** → **Verifier Agent** quality-checks and scores the output → one **final ready pack** (hook, script, thumbnail, caption) → **human approval** before publishing.

## Key Engineering Points

- Parallel execution with Python `asyncio.gather` — total time ≈ slowest agent, not the sum
- FastAPI backend with clean REST endpoints (`/api/run-pipeline`, `/api/agents`, `/api/health`)
- Each agent is an LLM call with its own role prompt — easy to add new specialists
- Subset activation: 250 registered, only relevant agents engaged per task — cost control by design
- Verifier gate + human-in-the-loop: quality and safety before anything ships

## Tech Stack

Python · FastAPI · asyncio · OpenAI API · HTML/CSS/JavaScript · Vercel

## Honest Scope Note

The public demo is a static frontend visualising the pipeline with topic-based sample output. The real LLM-backed pipeline is the FastAPI backend in the repository, runnable with an API key.

## Why It Matters

This is the same agent-team pattern I use in my own content and teaching workflow: specialist agents for research, scripting, visuals and editing, coordinated by a manager, checked by a verifier. It turns one person into a full production team.
