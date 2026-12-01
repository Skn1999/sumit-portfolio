import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { APPROACH, WORK_LIST } from "../data/home";
import { asset, EMAIL, SUBSTACK_URL } from "../lib";
import "../eng-letter.css";

/* --------------------------------------------------------------------------
   Engineering view of the homepage (the dock's Design / Engineering switch, or ?mode=eng).
   The letter, ordered for engineering roles, with personality photos beside the paragraphs
   they belong to. Photo captions are draft.
   -------------------------------------------------------------------------- */

type Work = { title: string; href: string; r: string; y: string };
const byHref = (h: string) => WORK_LIST.find((w) => w.href === h)!;
/** Engineering work first: shipped and measured, then full-stack and AI-native builds. External links open in a new tab. */
const ENG_WORK: Work[] = [
  { ...byHref("/projects/optmyzr-dashboard-migration"), r: "— Optmyzr · 5–6 s → under 1 s load" },
  { title: "Pulma", href: "https://pulma-phi.vercel.app", r: "— Junction 2026 · Next.js, Redis, AI · built in 27 hours", y: "2026" },
  { title: "AgentLens", href: "https://www.npmjs.com/package/@naylabs/agent-lens", r: "— npm package · visual UI feedback for AI coding agents", y: "2026" },
  { title: "Candidate review tool", href: "https://github.com/Skn1999/reimagined-candidate-review-tool", r: "— React, Redux Toolkit, Express · a recruiter queue that stays honest on a flaky API", y: "2026" },
];
/* ---------- personality photos (public/v2/about), placed beside the paragraph they belong to ----------
   Wide screens: they hang in the side space, as white-bordered prints that slide in from the edge and settle.
   Narrower screens: the same photos sit inline after their paragraph, one or two to a row. Captions are draft. */
type PhotoKey = "cutout" | "present" | "door" | "grad" | "figs" | "sketch" | "hay" | "moth" | "desk" | "noodles";
const PHOTO: Record<PhotoKey, { file: string; cap: string; alt: string; ar: number }> = {
  cutout: { file: "cutout.png", cap: "", alt: "Sumit laughing, holding a paper cup", ar: 334 / 511 },
  present: { file: "present.jpg", cap: "Presenting", alt: "Sumit presenting in front of a screen", ar: 1000 / 859 },
  door: { file: "door.jpg", cap: "Pull, not push", alt: "Sumit holding a glass door marked PULL", ar: 3 / 4 },
  grad: { file: "grad.jpg", cap: "Graduation day", alt: "Sumit wearing a laurel wreath outside a university building", ar: 4 / 5 },
  figs: { file: "figs.jpg", cap: "On a hike", alt: "Sumit reaching up into a fig tree on a country road", ar: 3 / 4 },
  sketch: { file: "sketch.jpg", cap: "Ink, in a sketchbook", alt: "An ink drawing of a cathedral facade in a sketchbook, under the printed reference", ar: 1 },
  hay: { file: "hay.jpg", cap: "Somewhere green", alt: "Hay bales on a mountain meadow under a blue sky", ar: 1 },
  moth: { file: "moth.jpg", cap: "Curious", alt: "A small white moth resting on a finger", ar: 1 },
  desk: { file: "desk.jpg", cap: "The desk wall", alt: "A wall of postcards and an origami squirrel above a desk", ar: 1000 / 873 },
  noodles: { file: "noodles.jpg", cap: "Cooking at home", alt: "A bowl of noodles with boiled eggs and crispy toppings", ar: 1 },
};
const ORDER: PhotoKey[] = ["cutout", "present", "door", "grad", "figs", "sketch", "hay", "moth", "desk", "noodles"];
/** k = photo, s = side (l/r) or "in" for inline, w = width px, t = offset from the paragraph top px, r = tilt deg */
type Pin = { k: PhotoKey; s: "l" | "r" | "in"; w: number; t: number; r: number };
const SIDE: Record<string, Pin[]> = {
  hi: [{ k: "cutout", s: "l", w: 160, t: -60, r: -3 }],
  intro: [{ k: "present", s: "r", w: 250, t: -10, r: 2 }],
  optmyzr: [{ k: "door", s: "l", w: 190, t: 90, r: 2.5 }],
  msc: [{ k: "grad", s: "r", w: 210, t: -150, r: -2 }],
  life: [{ k: "figs", s: "l", w: 190, t: -60, r: -3 }, { k: "sketch", s: "r", w: 230, t: 80, r: 3 }],
  care: [{ k: "moth", s: "r", w: 200, t: 300, r: -2 }],
  stack: [{ k: "desk", s: "l", w: 250, t: 30, r: -1.5 }],
  approach: [{ k: "noodles", s: "r", w: 210, t: 90, r: 2 }, { k: "hay", s: "l", w: 230, t: 300, r: 1.5 }],
};
const INLINE: Record<string, Pin[][]> = {
  hi: [[{ k: "cutout", s: "in", w: 120, t: 0, r: -3 }]],
  intro: [[{ k: "present", s: "in", w: 300, t: 0, r: 1.5 }]],
  msc: [[{ k: "door", s: "in", w: 152, t: 0, r: -2.5 }, { k: "grad", s: "in", w: 152, t: 24, r: 2 }]],
  life: [[{ k: "figs", s: "in", w: 152, t: 0, r: 2.5 }, { k: "sketch", s: "in", w: 152, t: 30, r: -2 }], [{ k: "hay", s: "in", w: 152, t: 0, r: -1.5 }, { k: "moth", s: "in", w: 152, t: 20, r: 2 }]],
  stack: [[{ k: "desk", s: "in", w: 300, t: 0, r: -1 }]],
  approach: [[{ k: "noodles", s: "in", w: 220, t: 0, r: 2 }]],
};
function Print({ p }: { p: Pin }) {
  const ph = PHOTO[p.k];
  const style = { "--w": `${p.w}px`, "--t": `${p.t}px`, "--r": `${p.r}deg`, "--ar": String(ph.ar) } as React.CSSProperties;
  return (
    <figure className={`v2-eng-ph ${p.s} ${p.k === "cutout" ? "cut" : "pic"}`} style={style}>
      <span className="im"><img src={asset(`about/${ph.file}`)} alt={ph.alt} loading="lazy" /></span>
      {ph.cap && <figcaption><span className="code">IMG-{String(ORDER.indexOf(p.k) + 1).padStart(2, "0")} · </span>{ph.cap}</figcaption>}
    </figure>
  );
}
/** A paragraph with its side photos, then the inline row(s) used on narrower screens. */
function Para({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <>
      <div className="v2-eng-pw"><p>{children}</p>{id && SIDE[id]?.map((p) => <Print key={p.k} p={p} />)}</div>
      {id && INLINE[id]?.map((row, i) => <div key={i} className="v2-eng-row">{row.map((p) => <Print key={p.k} p={p} />)}</div>)}
    </>
  );
}
/** Photos settle in as they scroll into view; ones that arrive together come a beat apart. */
function usePrints(root: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) { el?.querySelectorAll(".v2-eng-ph").forEach((f) => f.setAttribute("data-in", "true")); return; }
    let batch = 0, t = 0;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const f = e.target as HTMLElement;
        f.style.setProperty("--d", `${batch++ * 140}ms`);
        f.setAttribute("data-in", "true");
        io.unobserve(f);
        window.clearTimeout(t); t = window.setTimeout(() => { batch = 0; }, 200);
      });
    }, { rootMargin: "0px 0px -15% 0px", threshold: 0.2 });
    el.querySelectorAll(".v2-eng-ph").forEach((f) => io.observe(f));
    return () => { io.disconnect(); window.clearTimeout(t); };
  }, [root]);
}
const SKILLS: [string, string][] = [
  ["Frontend", "React · TypeScript · JavaScript (ES6+) · Next.js · Vite · Redux · HTML5 / CSS3 / Sass · Tailwind CSS"],
  ["Backend & data", "Node.js · Express · REST APIs · MySQL · MongoDB · Redis · Firebase"],
  ["Cloud & tooling", "AWS · GCP · Vercel · Git · Design tokens"],
  ["AI-assisted building", "Claude · Cursor · v0"],
  ["Design", "Product design · Design systems · Prototyping · WCAG accessibility"],
];
/** Work history, newest first: a quiet list right after the intro, so engineering recruiters see it before the projects. */
type Job = { when: string; co: string; href?: string; role: string; line: string; stack: string };
const JOBS: Job[] = [
  { when: "Jun 2025 – Aug 2026", co: "Groundwork", href: "/projects/groundwork", role: "Co-founder, Product Engineer",
    line: "An AI-assisted workflow that turns stakeholder context into reviewable pull requests.",
    stack: "React · TypeScript · Node.js · GitHub Actions · Claude Code · WCAG" },
  { when: "Mar – May 2026", co: "Deda Next", href: "/projects/ediaqi-decision-support-system", role: "Product Design Researcher",
    line: "An air-quality dashboard and in-room display for the EU EDIAQI project, tested with 200 people.",
    stack: "UX research → Problem hypotheses → User journeys → Concepts → Prototypes · Figma" },
  { when: "Sep 2024 – Dec 2025", co: "Freelance", role: "Consultant",
    line: "Kept client websites in Google’s ‘good’ Core Web Vitals range, and restructured a B2B SaaS site so visitors reach sign-up or contact in under five steps.",
    stack: "HTML · CSS · JavaScript · React · SEO · Branding" },
  { when: "May 2020 – Jul 2024", co: "Optmyzr", href: "/projects/optmyzr-dashboard-migration", role: "Front-end intern → Full-stack Engineer",
    line: "Owned the PPC Benchmark tool end to end (11% higher sales-call conversion), built the CRM data integrations (13% more connector additions) and a shared component library used across five tools.",
    stack: "React · TypeScript · Redux · C#/.NET · SQL" },
];

const ext = (h: string) => /^https?:/.test(h);
function WorkItem({ w }: { w: Work }) {
  const a = ext(w.href)
    ? <a href={w.href} target="_blank" rel="noopener noreferrer">{w.title} ↗</a>
    : <Link to={w.href}>{w.title}</Link>;
  return <li>{a} <span className="r">{w.r}</span> <span className="y">({w.y})</span></li>;
}
/** "I design in the material" (prototyping in code) leads; the rest keep their order. */
const ENG_APPROACH = [APPROACH[1], APPROACH[0], ...APPROACH.slice(2)];

export default function EngLetter({ toDesign }: { toDesign: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  usePrints(root);
  return (
    <div className="v2-letter-col v2-eng-letter v2-fade-in" ref={root}>
      <section className="v2-lsec v2-letter" aria-label="About me">
        <div>
          <Para id="hi">Hi, I’m Sumit.</Para>
          <Para id="intro">I’m a product engineer who does the design too. I help teams figure out what’s actually worth building, then take fuzzy concepts all the way to fast, accessible, beautifully crafted software.</Para>
          <ol className="v2-eng-xp" aria-label="Work history">
            {JOBS.map((j) => (
              <li key={j.co}>
                <span className="yr">{j.when}</span>
                <div>
                  <div className="h">{j.href ? <Link className="co" to={j.href}>{j.co}</Link> : <span className="co">{j.co}</span>} <span className="ro">{j.role}</span></div>
                  <p className="ln">{j.line}</p>
                  <span className="st">{j.stack}</span>
                </div>
              </li>
            ))}
          </ol>
          <Para id="optmyzr">Before grad school I spent four years at <Link to="/projects/optmyzr-dashboard-migration">Optmyzr</Link>, growing from front-end intern to Full-stack Engineer. That’s where I learned what slow software costs people — and how to fix it in the code.</Para>
          <Para>Since then I’ve been a freelance consultant working on custom projects with different clients, and in 2026 I joined <Link to="/projects/ediaqi-decision-support-system">Deda Next</Link> (Dedagroup) in Trento on the EU Horizon Europe EDIAQI project, where I designed an air-quality dashboard and an in-room display tested with 200 participants, and documented a reusable component framework for the engineering team.</Para>
          <p>The work I’m most proud of:</p>
          <ul className="v2-wl">
            {ENG_WORK.map((w) => <WorkItem key={w.title} w={w} />)}
          </ul>
          <p>Looking for the design side? <button type="button" className="v2-eng-switch" onClick={toDesign}>Switch to the design view</button>.</p>
          <Para id="msc">
            I did a double M.Sc. in Human–Computer Interaction and Cognitive Science at <a href="https://www.aalto.fi/en" target="_blank" rel="noopener noreferrer">Aalto University</a> and
            the <a href="https://www.unitn.it/en" target="_blank" rel="noopener noreferrer">University of Trento</a>, and co-built <Link to="/projects/groundwork">Groundwork</Link>, an accessibility venture that placed 2nd of 900+ teams at EIT Jumpstarter.
          </Para>
          <Para id="life">I’ve lived in three countries and I’m now in Helsinki, Finland. I run, hike, fill sketchbooks with ink, write on my <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer">Substack</a>, and I’m learning Finnish and Italian, slowly.</Para>
          <Para id="care">I care about teams where designers ship code and curiosity is a feature. Looking for next career opportunity in Helsinki or remote (anywhere in the world). The easiest way to reach me is email: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</Para>
        </div>
      </section>
      <section className="v2-lsec v2-eng-pw" aria-label="Stack">
        <span className="lab">Stack</span>
        <dl className="v2-eng-skills">
          {SKILLS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
        {SIDE.stack.map((p) => <Print key={p.k} p={p} />)}
        {INLINE.stack.map((row, i) => <div key={i} className="v2-eng-row">{row.map((p) => <Print key={p.k} p={p} />)}</div>)}
      </section>
      <section className="v2-lsec v2-eng-pw" aria-label="Approach">
        <span className="lab">Approach</span>
        <ol className="v2-approach">
          {ENG_APPROACH.map((a, i) => (
            <li key={a.t} style={{ borderBottom: i < ENG_APPROACH.length - 1 ? "1px solid var(--rule)" : undefined }}>
              <span className="n">{String(i + 1).padStart(2, "0")}</span><span className="t">{a.t}</span><span className="d">{a.d}</span>
            </li>
          ))}
        </ol>
        {SIDE.approach.map((p) => <Print key={p.k} p={p} />)}
        {INLINE.approach.map((row, i) => <div key={i} className="v2-eng-row">{row.map((p) => <Print key={p.k} p={p} />)}</div>)}
      </section>
    </div>
  );
}
