# Interview Q&A Prep — Agent Orchestrator

Short ready-to-speak English answers. Practice out loud.

## 1. What is your Agent Orchestrator?
"It is a multi-agent system I built. One Manager Agent splits a topic into sub-tasks, specialist agents work in parallel, a Verifier Agent checks quality, and I get one final ready output. Human approval is required before publishing."

## 2. You said 250 agents. Do all 250 run together?
"No. 250 agents are registered across 10 departments. For each task, the Manager activates only the relevant subset. The rest stay on standby. This keeps cost and time low."

## 3. What is your backend?
"Python with FastAPI. The frontend sends the topic to a REST API. The backend runs the Manager, then the specialist agents, then the Verifier, and returns the final pack as JSON."

## 4. Where does the answer come from?
"Each agent is an LLM API call with its own role prompt. Research Agent, Script Agent and Visual Agent each call the model with different instructions, so each answer is specialised."

## 5. How do agents work in parallel?
"I use asyncio.gather in Python. Independent agents run at the same time, so total time is close to the slowest agent, not the sum of all agents."

## 6. What does the Verifier Agent do?
"It cross-checks all outputs for consistency, removes weak or duplicate points, scores quality out of 10, and merges everything into one final pack. Nothing ships without this check."

## 7. How do you control cost?
"Three ways: subset activation so only needed agents run, a smaller fast model for specialist agents, and human approval so no wasted publishing or regeneration."

## 8. What if one agent fails?
"The pipeline handles it gracefully — failed output is marked, the Verifier works with the successful outputs, and the failed agent can be retried alone instead of rerunning everything."

## 9. Is the live demo fully backend-connected?
"Honestly, the public demo is a static frontend that visualises the pipeline. The real LLM backend is in my repository — FastAPI code that runs the full pipeline with an API key. I can show both."

## 10. Why did you build this?
"I train students in AI filmmaking. I wanted one system that works like a full production team — research, script, visual, editing, QA — so one person can produce professional content end to end."

## 11. How is this different from using ChatGPT directly?
"One chatbot gives one answer. My orchestrator gives coordinated specialist outputs, checked by a verifier, in a fixed ready-to-use format. It is a workflow, not a single prompt."

## 12. What will you add next?
"Real-time streaming of each agent's output, a database for run history, and more departments like voice and video editing agents connected to generation tools."
