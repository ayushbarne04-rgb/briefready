/* BriefReady review engine — rule-based, deterministic, runs in the browser.
   Golden rule: never invent a requirement. Every finding quotes the client's
   own words, and anything not stated is reported as Missing, not guessed. */

export interface Finding { label: string; evidence?: string; question?: string }
export interface AnalysisResult {
  confirmed: Finding[]; unclear: Finding[]; missing: Finding[];
  questions: string[]; readiness: number;
}

const DELIVERABLES: [string, RegExp][] = [
  ["Landing page", /\blanding page\b/i],
  ["Website", /\b(web ?site|webpage|web page)\b/i],
  ["Mobile app", /\b(mobile app|android app|ios app|app)\b/i],
  ["Logo", /\blogo\b/i],
  ["Dashboard", /\bdashboard\b/i],
  ["Online store / e-commerce", /\b(e-?commerce|online store|online shop|online ordering|sell online)\b/i],
  ["Booking system", /\b(booking|appointment|reservation)s?\b/i],
  ["Online payments", /\b(payment|pay online|checkout|razorpay|stripe|upi)\b/i],
  ["Contact form", /\bcontact form\b/i],
  ["Blog", /\bblog\b/i],
  ["Portfolio", /\bportfolio\b/i],
  ["Brochure / poster", /\b(brochure|poster|flyer|banner)\b/i],
  ["Social media posts", /\b(instagram|social media) (posts?|content|creatives?)\b/i],
  ["Video", /\b(video|reel|animation)\b/i],
  ["Admin panel", /\badmin (panel|dashboard)\b/i],
  ["Login / user accounts", /\b(login|sign ?up|user accounts?)\b/i],
];

const VAGUE: [string, string][] = [
  ["modern", "What does “modern” mean here — can you share 1–2 example sites/designs you like?"],
  ["simple", "What should stay simple — fewer pages, fewer features, or a plainer look?"],
  ["clean", "Can you show an example of the clean look you have in mind?"],
  ["professional", "Which reference looks “professional” to you, so we match that standard?"],
  ["attractive", "What style do you find attractive — minimal, bold, colourful? Any examples?"],
  ["premium", "What makes it feel premium to you — colours, typography, imagery, or features?"],
  ["user-friendly", "Who are the users, and what is the one task they must finish easily?"],
  ["fast", "How fast, measured how — page load time, or delivery speed?"],
  ["soon", "What is the exact date you need this by?"],
  ["asap", "What is the exact date you need this by, and what happens if it slips?"],
  ["quickly", "What is the exact date you need this by?"],
  ["some", "Exactly how many, and which ones?"],
  ["few", "Exactly how many?"],
  ["many", "Exactly how many, and which ones matter most?"],
  ["good", "What would “good” look like — can you point to an example?"],
  ["nice", "Can you share an example of the look you mean by “nice”?"],
  ["flexible", "What range is actually flexible — and what is the hard limit?"],
  ["etc", "What else is included after “etc.”? Please list everything."],
  ["like amazon", "Which exact features of that reference do you need — and which do you not?"],
  ["like flipkart", "Which exact features of that reference do you need — and which do you not?"],
];

const MISSING_CHECKS = [
  {
    id: "deadline", label: "Deadline",
    present: /\b(by|before|deadline|due|launch(?:ing)? on|deliver(?:y|ed)? (?:by|on))\b[^.]*\b(\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}[\/-]\d{1,2}|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|next month)/i,
    question: "What is the exact deadline date, and is there a launch event tied to it?",
  },
  {
    id: "budget", label: "Budget",
    present: /(₹|\$|rs\.?|inr|budget of|budget is)\s*[\d,]+/i,
    question: "What budget range have you approved for this project?",
  },
  {
    id: "content", label: "Content owner (text & images)",
    present: /\b(we|i) (will )?(provide|share|send|give) (the )?(content|text|images?|photos?|copy|logo)\b|\bcontent (is )?ready\b/i,
    question: "Who provides the text, images and logo — you, or should I create/source them?",
  },
  {
    id: "approver", label: "Approver / decision-maker",
    present: /\b(approve|approval|final call|decision|sign[- ]?off)\b/i,
    question: "Who gives final approval, and how many people need to review before that?",
  },
  {
    id: "audience", label: "Target audience",
    present: /\b(customers?|students?|clients?|users?|audience|visitors?|patients?|members?)\b/i,
    question: "Who is this for, exactly — and what should they do after seeing it?",
  },
  {
    id: "brand", label: "Brand assets (logo / colours)",
    present: /\b(brand|colours?|colors?|fonts?|guidelines?)\b/i,
    question: "Do you have a logo, brand colours or fonts I should use, or is that part of this project?",
  },
  {
    id: "platform", label: "Platform / hosting",
    present: /\b(wordpress|react|shopify|wix|hosting|domain|vercel|netlify|android|ios)\b/i,
    question: "Any platform or hosting preference — and do you already own a domain?",
  },
  {
    id: "revisions", label: "Revisions included",
    present: /\b(revisions?|rounds? of changes|changes included)\b/i,
    question: "How many revision rounds are included before extra changes are charged?",
  },
  {
    id: "done", label: "Definition of done",
    present: /\b(done|success|complete when|ready when|go live|launch)\b/i,
    question: "How will we both know this is done — what does the finished result include?",
  },
];

function sentencesOf(text: string): string[] {
  return text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean);
}
function evidenceFor(text: string, regex: RegExp): string {
  const hit = sentencesOf(text).find(s => regex.test(s));
  return hit ? "“" + hit + "”" : "";
}

export function analyzeRequest(raw: string): AnalysisResult {
  const text = (raw || "").trim();
  const confirmed: Finding[] = [], unclear: Finding[] = [], missing: Finding[] = [], questions: string[] = [];

  for (const [label, regex] of DELIVERABLES) {
    if (regex.test(text)) confirmed.push({ label, evidence: evidenceFor(text, regex) });
  }
  const pages = text.match(/\b(\d+)\s*(pages?|screens?)\b/i);
  if (pages) confirmed.push({ label: pages[1] + " " + pages[2].toLowerCase(), evidence: evidenceFor(text, /\b\d+\s*(pages?|screens?)\b/i) });
  const money = text.match(/(₹|\$|Rs\.?|INR)\s*[\d,]+/i);
  if (money) confirmed.push({ label: "Budget stated: " + money[0], evidence: evidenceFor(text, /(₹|\$|Rs\.?|INR)\s*[\d,]+/i) });
  const date = text.match(/\b(by|before|on)\s+\d{1,2}(st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)\b/i);
  if (date) confirmed.push({ label: "Date mentioned: " + date[0], evidence: evidenceFor(text, new RegExp(date[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")) });

  const seenVague = new Set();
  for (const [word, question] of VAGUE) {
    const regex = new RegExp("\\b" + word.replace(/ /g, "\\s+") + "\\b", "i");
    if (regex.test(text) && !seenVague.has(word)) {
      seenVague.add(word);
      unclear.push({ label: "“" + word + "” needs defining", evidence: evidenceFor(text, regex), question });
    }
  }

  for (const check of MISSING_CHECKS) {
    if (!check.present.test(text)) {
      missing.push({ label: check.label, question: check.question });
      questions.push(check.question);
    }
  }
  for (const item of unclear) if (item.question) questions.push(item.question);

  const total = confirmed.length + unclear.length + missing.length;
  const readiness = total ? Math.round((confirmed.length / total) * 100) : 0;
  return { confirmed, unclear, missing, questions, readiness };
}

export function buildBrief(text: string, result: AnalysisResult): string {
  const lines: string[] = ["# Project Brief (draft — confirm before starting)", "",
    "## Original request", text.trim(), "",
    "## Confirmed deliverables"];
  result.confirmed.forEach(c => lines.push("- " + c.label));
  if (!result.confirmed.length) lines.push("- (none stated clearly yet)");
  lines.push("", "## Still unclear — needs client definition");
  result.unclear.forEach(u => lines.push("- " + u.label));
  if (!result.unclear.length) lines.push("- (nothing vague detected)");
  lines.push("", "## Missing — do not guess");
  result.missing.forEach(m => lines.push("- " + m.label));
  if (!result.missing.length) lines.push("- (all key decisions covered)");
  lines.push("", "## Next step", "Client answers the questions below; only then is scope final.");
  result.questions.forEach((q, i) => lines.push((i + 1) + ". " + q));
  return lines.join("\n");
}

