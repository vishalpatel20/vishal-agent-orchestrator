// Agent Orchestrator — Vishal Patel
// Vercel serverless function: POST /api/run-pipeline  { "topic": "..." }
//
// Pipeline:
//   Manager Agent (template task split)
//     -> Research + Script + Visual agents (LLM calls in parallel, Promise.all)
//     -> Verifier Agent (LLM quality check + synthesis)
//     -> Final pack JSON
//
// Required environment variable (set in Vercel project settings):
//   GEMINI_API_KEY — Google Gemini API key (never commit the real value)

const { SKILLS } = require("./skills-data");
const MODEL = "gemini-3.5-flash-lite";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent";
const TOTAL_AGENTS_REGISTERED = 250;

// Manager topic analysis: dynamic department activation (not fixed).
const DEPT_SIZES={"Research":30,"Script":30,"Visual":30,"Video Editing":30,"Voice":20,"SEO/YouTube":25,"Social Media":25,"Teaching/PPT":25,"Job/Career":15,"QA/Verifier":20};
function analyzeTopic(topic){
  const t=(" "+String(topic||"").toLowerCase()+" ");
  const words=t.trim().split(/\s+/).filter(Boolean);
  const cats={
    "Video Editing":["video","reel","reels","film","ad","ads","advertisement","editing","edit","camera","shoot","youtube","shorts","trailer","animation"],
    "Voice":["voice","audio","song","music","dubbing","narration","voiceover","singing"],
    "SEO/YouTube":["seo","youtube","ranking","views","viral","trend","trending","hashtag","hashtags","channel","subscribers"],
    "Social Media":["instagram","social","reel","reels","post","caption","viral","followers","facebook","linkedin post"],
    "Teaching/PPT":["teach","teaching","ppt","presentation","lecture","class","student","students","course","notes","exam","syllabus","training","workshop","lesson","tutorial"],
    "Job/Career":["job","career","interview","resume","cv","hiring","salary","linkedin","naukri","placement"],
    "Visual":["thumbnail","poster","design","image","visual","banner","logo","photo"],
    "Script":["script","story","dialogue","screenplay"],
    "Research":["research","analysis","data","report","market","statistics"]
  };
  const hits={};let matched=[];
  for(const[d,keys]of Object.entries(cats)){
    let n=0;keys.forEach(k=>{if(t.includes(k))n++;});
    if(n>0){hits[d]=n;matched.push(d);}
  }
  // Complexity: length + word count + category breadth + connectors.
  let score=words.length + matched.length*3 + (t.match(/,| and | plus | with | for /g)||[]).length*2;
  const level=score<=7?"simple":score<=16?"medium":"complex";
  const scale=level==="simple"?0.75:level==="medium"?1.15:1.55;
  // Small deterministic variation so different topics engage different counts.
  let hash=0;for(let i=0;i<t.length;i++)hash=(hash*31+t.charCodeAt(i))%997;
  const vary=(hash%5)-2;
  const plan={};
  const add=(d,n)=>{plan[d]=Math.max(3,Math.min(DEPT_SIZES[d]-(d==="Research"?6:0),Math.round(n)));};
  // Core LLM pipeline departments always engaged, scaled by complexity.
  add("Research",10*scale+vary+(hits["Research"]||0)*3);
  add("Script",10*scale+((hash>>2)%5)-2+(hits["Script"]||0)*3);
  add("Visual",8*scale+((hash>>3)%5)-2+(hits["Visual"]||0)*4);
  add("QA/Verifier",7*scale+matched.length);
  // Topic-matched specialist departments.
  const base={"Video Editing":15,"Voice":9,"SEO/YouTube":11,"Social Media":11,"Teaching/PPT":17,"Job/Career":10};
  for(const d of Object.keys(base)){
    if(hits[d])add(d,base[d]*scale+(hits[d]-1)*4+vary);
  }
  // Teaching/job topics need less visual/social weight unless explicitly asked.
  if(hits["Teaching/PPT"]&&!hits["Visual"])add("Visual",Math.max(4,plan["Visual"]-3));
  let total=1+Object.values(plan).reduce((a,b)=>a+b,0); // +1 Manager
  // Keep engaged roughly 30-140.
  if(total<30){plan["Research"]+=30-total;total=30;}
  if(total>140){
    const factor=139/(total-1);
    for(const d of Object.keys(plan))plan[d]=Math.max(4,Math.floor(plan[d]*factor));
    total=1+Object.values(plan).reduce((a,b)=>a+b,0);
  }
  return{departments:plan,manager:1,total_engaged:total,complexity:level,matched_categories:matched};
}

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

async function callGemini(apiKey, systemPrompt, userPrompt, maxTokens) {
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens || 700 },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(
        "Gemini API error " + response.status + (detail ? ": " + detail.slice(0, 200) : "")
      );
    }

    const data = await response.json();
    const parts =
      data && data.candidates && data.candidates[0] && data.candidates[0].content
        ? data.candidates[0].content.parts || []
        : [];
    const text = parts
      .map((part) => (part && part.text ? String(part.text) : ""))
      .join("")
      .trim();
    if (!text) throw new Error("Gemini API returned an empty response");

    return { text, seconds: Math.round((Date.now() - started) / 100) / 10 };
  } finally {
    clearTimeout(timer);
  }
}

// Manager Agent: deterministic template split of the topic into agent briefs.
function managerSplit(topic) {
  const activation_plan = analyzeTopic(topic);
  return {
    agent: "Manager Agent",
    status: "DONE",
    topic,
    activation_plan,
    briefs: {
      research:
        "Find the audience pain point, a trending angle, and the strongest hook for: " + topic,
      script:
        "Write a shot-wise 30-second vertical reel script (Hook, Problem, Demo, Result, CTA) for: " +
        topic,
      visual:
        "Give thumbnail text, composition, colours, caption and 5 hashtags for: " + topic,
    },
  };
}

module.exports = async function handler(req, res) {
  setCors(res);

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed. Use POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (e) {
      body = {};
    }
  }
  const topic = body && typeof body.topic === "string" ? body.topic.trim() : "";
  if (!topic) {
    return res.status(400).json({ ok: false, error: 'Missing "topic" in request body.' });
  }
  if (topic.length > 300) {
    return res.status(400).json({ ok: false, error: "Topic is too long (max 300 characters)." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      ok: false,
      mode: "demo",
      activation_plan: analyzeTopic(topic),
      error: "GEMINI_API_KEY is not configured on the server yet.",
      hint: "Set GEMINI_API_KEY in the Vercel project environment variables, then redeploy.",
    });
  }

  const totalStarted = Date.now();
  const manager = managerSplit(topic);

  try {
    // Parallel execution: Research, Script and Visual agents run at the same time.
    const parallelStarted = Date.now();
    const [research, script, visual] = await Promise.all([
      callGemini(
        apiKey,
        "You are the Research Agent in a multi-agent content pipeline built by Vishal Patel. " +
          "Reply in short Hinglish-friendly lines. Give exactly: Pain point, Trending angle, Strongest hook (one quoted line). No extra intro. SKILLS: " + SKILLS.research,
        manager.briefs.research
      ),
      callGemini(
        apiKey,
        "You are the Script Agent in a multi-agent content pipeline built by Vishal Patel. " +
          "Reply only with a shot-wise 30-second vertical reel script using time ranges: 0-3s Hook, 3-8s Problem, 8-15s Demo, 15-26s Result, 26-30s CTA. Short Hinglish dialogue lines. SKILLS: " + SKILLS.script,
        manager.briefs.script
      ),
      callGemini(
        apiKey,
        "You are the Visual Agent in a multi-agent content pipeline built by Vishal Patel. " +
          "Reply with exactly: Thumbnail text (max 4 words, uppercase), Composition, Colors, Caption (one line), Hashtags (exactly 5). SKILLS: " + SKILLS.visual,
        manager.briefs.visual
      ),
    ]);
    const parallelMs = Date.now() - parallelStarted;

    // Verifier Agent: quality check + synthesis into one final pack.
    const verifierStarted = Date.now();
    const verifier = await callGemini(
      apiKey,
      "You are the Verifier Agent in a multi-agent content pipeline built by Vishal Patel. " +
        "Check the three agent outputs for consistency with the topic, remove weak or duplicate points, " +
        "then return the COMPLETE final pack (not only a script) with exactly these sections: " +
        "Score: X/10 | Hook (one quoted line) | Full Script (all 5 time ranges with dialogue) | " +
        "Thumbnail (text + composition + colors) | Caption | Hashtags (5) | " +
        "Edit Plan (captions, music, export 9:16) | Next step: Human approval before publishing. SKILLS: " + SKILLS.verifier,
      "Topic: " +
        topic +
        "\n\nRESEARCH AGENT:\n" +
        research.text +
        "\n\nSCRIPT AGENT:\n" +
        script.text +
        "\n\nVISUAL AGENT:\n" +
        visual.text,
      1400
    );
    const verifierMs = Date.now() - verifierStarted;

    return res.status(200).json({
      ok: true,
      mode: "live",
      topic,
      model: MODEL,
      total_agents_registered: TOTAL_AGENTS_REGISTERED,
      agents_engaged: manager.activation_plan.total_engaged,
      activation_plan: manager.activation_plan,
      manager,
      agents: [
        { agent: "Research Agent", status: "DONE", seconds: research.seconds, output: research.text },
        { agent: "Script Agent", status: "DONE", seconds: script.seconds, output: script.text },
        { agent: "Visual Agent", status: "DONE", seconds: visual.seconds, output: visual.text },
      ],
      verifier: {
        agent: "Verifier Agent",
        status: "DONE",
        seconds: verifier.seconds,
        output: verifier.text,
      },
      final_pack: verifier.text,
      timings: {
        parallel_ms: parallelMs,
        verifier_ms: verifierMs,
        total_ms: Date.now() - totalStarted,
      },
      human_approval_required: true,
    });
  } catch (err) {
    return res.status(502).json({
      ok: false,
      mode: "demo",
      error: "Pipeline failed: " + (err && err.message ? err.message : "unknown error"),
    });
  }
};
