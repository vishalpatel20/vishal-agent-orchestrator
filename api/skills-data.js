// James Bond — one skills file for script quality.
// Best rules distilled from public agent-skill repos (anthropics/skills,
// VoltAgent/claude-code-skills, ComposioHQ/awesome-claude-skills,
// obra/superpowers, remotion-dev/skills) + short-form video craft.
// No video generation, no image generation — script/pack quality only.

const SKILLS = {
  research: [
    "Find ONE sharp pain point the viewer feels today, not a generic topic summary.",
    "Name the trending angle in one line: why this topic, why now.",
    "Hook must create a curiosity gap in under 3 seconds: a number, a mistake, or a bold claim.",
    "Never invent brand names, prices, offers, phone numbers or websites.",
  ].join(" "),

  script: [
    "Structure: 0-3s Hook (curiosity gap, no greeting, no 'welcome'), 3-8s Problem (viewer pain, spoken plainly),",
    "8-15s Demo/Solution (show the change, one idea per shot), 15-26s Result (before/after or proof),",
    "26-30s CTA (one action only: comment, follow, or save — never all three).",
    "Dialogue: short Hinglish lines a real person would say; on-screen lip-sync lines, not voiceover narration.",
    "Every 3-4 seconds something must change: shot, text, sound or question — retention rule.",
    "Open loops: tease the result early, reveal it late. End on the strongest line, not a summary.",
  ].join(" "),

  visual: [
    "Thumbnail text: maximum 4 words, uppercase, one emotion (shock, greed, curiosity, fear of missing out).",
    "Composition: one hero subject, one arrow or circle, empty space for text; readable at mobile size.",
    "Colors: high contrast pair (black+gold, purple+cyan, red+white); never more than 3 colors.",
    "Caption: one line, first 5 words carry the hook; end with a question to pull comments.",
    "Hashtags: exactly 5, mix of broad + niche, CamelCase.",
  ].join(" "),

  verifier: [
    "Score honestly out of 10: hook strength, clarity, retention changes, CTA single-action, no invented facts.",
    "If hook is weak, rewrite the hook line yourself in the final pack — do not just report it.",
    "Check script, thumbnail and caption all promise the SAME thing; fix any mismatch.",
    "Final pack sections: Score, Hook, Full Script, Thumbnail, Caption, Hashtags, Edit Plan, Next step.",
    "Edit plan: burned-in captions, music under dialogue, export 9:16, hook frame as cover.",
  ].join(" "),
};

module.exports = { SKILLS };
