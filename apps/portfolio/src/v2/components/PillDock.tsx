import { useEffect, useLayoutEffect, useRef } from "react";
import ChromeSeg from "./ChromeSeg";
import { useIsDark } from "../lib";

/* The reading-mode pill on a case page. It sits above the content until it reaches the dock, then leaves the page
   and joins the dock like two drops merging (spec: canvas "Pill morph"). Scroll back above the first heading and
   it lets go. The dock and the moving pill are drawn as one liquid surface (an SVG "goo" layer) under their buttons,
   so the merge is a real shape change, not a fade. While the pill rests in the page it is plain CSS, so it scrolls
   with the content without any lag. */

const GAP = 2;       // gap between the dock and the docked pill (the goo closes it into a waist)
const SHRINK = 0.86; // docked pill size, relative to its size in the page
const WAIST = 0.46;  // waist width, as a share of the docked pill's width
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function gooSvg(dark: boolean) {
  const [top, bottom] = dark ? ["#232A33", "#161B22"] : ["#FFFFFF", "#F3F5F7"];
  const [rim, rimA] = dark ? ["#FFFFFF", "0.10"] : ["#0D1117", "0.09"];
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>' +
    '<filter id="v2pd-goo" x="-30%" y="-60%" width="160%" height="220%" color-interpolation-filters="sRGB">' +
    '<feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b"/>' +
    '<feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 26 -12"/></filter>' +
    // The rim is drawn on the merged shape (goo + the pill's exact body), so the bottom keeps the pill's own radius.
    '<filter id="v2pd-rim" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB">' +
    '<feMorphology in="SourceAlpha" operator="erode" radius="1" result="e"/>' +
    '<feComposite in="SourceAlpha" in2="e" operator="out" result="ring"/>' +
    `<feFlood flood-color="${rim}" flood-opacity="${rimA}" result="fc"/>` +
    '<feComposite in="fc" in2="ring" operator="in" result="rc"/>' +
    '<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="rc"/></feMerge></filter>' +
    `<linearGradient id="v2pd-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>` +
    '<g filter="url(#v2pd-rim)" fill="url(#v2pd-fill)"><g filter="url(#v2pd-goo)"><rect class="sd"/><rect class="sp"/><ellipse class="dr"/><ellipse class="bu"/></g><rect class="cap"/></g></svg>';
}

type Props = { label: string; options: string[]; value: number; onChange: (i: number) => void };

export default function PillDock({ label, options, value, onChange }: Props) {
  const dark = useIsDark();
  const slot = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const goo = useRef<HTMLDivElement>(null);
  const kick = useRef<() => void>(() => {});

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("v2-pd-on");
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const s = { t: 0, v: 0, docked: false, fixed: false, raf: 0, last: 0, idle: 0, sig: "" };
    const set = (el: Element | null, a: Record<string, number>) => { if (el) for (const k in a) el.setAttribute(k, a[k].toFixed(2)); };

    const frame = (now: number) => {
      s.raf = 0;
      const sl = slot.current, pl = pill.current, g = goo.current;
      const dock = document.querySelector<HTMLElement>(".v2-dock");
      if (!sl || !pl || !g || !dock) return;
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 0.016;
      s.last = now;

      const dr = dock.getBoundingClientRect(), sr = sl.getBoundingClientRect();
      const pw = pl.offsetWidth, ph = pl.offsetHeight;
      const first = sl.closest(".v2-cs")?.querySelector("h2");
      const fTop = first ? first.getBoundingClientRect().top : Infinity;

      // The docked pill is smaller; its top edge sits GAP below the dock.
      const tgtX = dr.left + dr.width / 2 - pw / 2, tgtY = dr.bottom + GAP - ph * (1 - SHRINK) / 2;
      // Dock when the pill's place in the page reaches the docking line; let go once the first heading has moved
      // back down clear of the docked pill (36px of hysteresis, so it never flickers).
      if (!s.docked && sr.top <= tgtY) s.docked = true;
      else if (s.docked && sr.top > tgtY + 36 && fTop > tgtY + ph + 24) s.docked = false;

      const goal = s.docked ? 1 : 0;
      if (mq?.matches) { s.t = goal; s.v = 0; }
      else {
        const a = 210 * (goal - s.t) - 19 * s.v;
        s.v += a * dt; s.t += s.v * dt;
        if (Math.abs(goal - s.t) < 0.0005 && Math.abs(s.v) < 0.001) { s.t = goal; s.v = 0; }
      }
      const settled = s.t === goal && s.v === 0;
      const free = !s.docked && settled;

      const q = (c: string) => g.querySelector("." + c);
      set(q("sd"), { x: dr.left, y: dr.top, width: dr.width, height: dr.height, rx: dr.height / 2 });

      if (free) {
        // Back in the page: plain CSS, scrolling with the content.
        if (s.fixed) { pl.style.cssText = ""; sl.style.width = sl.style.height = ""; pl.classList.add("is-free"); s.fixed = false; }
        set(q("sp"), { width: 0, height: 0 }); set(q("cap"), { width: 0, height: 0 });
        set(q("dr"), { rx: 0, ry: 0 }); set(q("bu"), { rx: 0, ry: 0 });
      } else {
        if (!s.fixed) {
          // Hand over from the page to the fixed layer at exactly the same spot, so nothing jumps.
          sl.style.width = pw + "px"; sl.style.height = ph + "px";
          pl.classList.remove("is-free"); s.fixed = true;
        }
        const t = s.t, tc = clamp(t, 0, 1.2);
        // Path: x eases a little ahead of y so the drop arcs toward the dock.
        const tx = Math.pow(clamp(t, 0, 1), 0.75) + Math.max(0, t - 1);
        const x = sr.left + (tgtX - sr.left) * tx, y = sr.top + (tgtY - sr.top) * tc;
        // Squash and stretch from velocity.
        const st = clamp(Math.abs(s.v) * 0.035, 0, 0.16);
        const k = 1 - (1 - SHRINK) * clamp(t, 0, 1.08);
        const w = pw * k * (1 - st * 0.45), h = ph * k * (1 + st);
        const cx = x + pw / 2, cy = y + ph / 2;
        // The merge: a drip grows under the dock and a bulge on top of the pill as they meet.
        const m = clamp((t - 0.45) / 0.55, 0, 1.15);
        const near = clamp(1 - (cy - h / 2 - dr.bottom) / 60, 0, 1);
        const mm = Math.min(m, near + 0.2);
        // The pill's exact body (radius = half its height), so the bottom stays rounded around the pressed segment.
        const bw = pw * k, bh = ph * k;
        set(q("cap"), { x: cx - bw / 2, y: cy - bh / 2, width: bw, height: bh, rx: bh / 2 });
        set(q("sp"), { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: Math.min(w, h) / 2 });
        set(q("dr"), { cx: dr.left + dr.width / 2, cy: dr.bottom - 3, rx: pw * SHRINK * WAIST * mm, ry: 13 * mm });
        set(q("bu"), { cx, cy: cy - h / 2 + 3, rx: pw * SHRINK * (WAIST + 0.04) * mm, ry: 12 * mm });
        pl.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${k.toFixed(4)})`;
      }

      // Keep running while anything moves; sleep once still (scroll, resize and size changes wake it).
      const sig = [dr.left, dr.top, dr.width, sr.left, sr.top, pw, ph, fTop].map(Math.round).join();
      s.idle = settled && sig === s.sig ? s.idle + 1 : 0;
      s.sig = sig;
      if (s.idle < 20) s.raf = requestAnimationFrame(frame);
      else s.last = 0;
    };

    const go = () => { s.idle = 0; if (!s.raf) s.raf = requestAnimationFrame(frame); };
    kick.current = go;
    window.addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    const ro = new ResizeObserver(go);
    if (pill.current) ro.observe(pill.current);
    const dock = document.querySelector(".v2-dock");
    if (dock) ro.observe(dock);
    document.fonts?.ready.then(go);
    go();
    return () => {
      cancelAnimationFrame(s.raf);
      window.removeEventListener("scroll", go);
      window.removeEventListener("resize", go);
      ro.disconnect();
      root.classList.remove("v2-pd-on");
    };
  }, []);

  // The theme swaps the goo's markup, and the pressed segment can move: redraw.
  useEffect(() => { kick.current(); }, [dark, value]);

  return (
    <>
      <div className="v2-pd-goo" ref={goo} aria-hidden="true" dangerouslySetInnerHTML={{ __html: gooSvg(dark) }} />
      <div className="wrap mode-row">
        <div className="v2-pd-slot" ref={slot}>
          <div className="v2-pd-pill is-free" ref={pill}>
            <ChromeSeg label={label} options={options} value={value} onChange={onChange} plain />
          </div>
        </div>
      </div>
    </>
  );
}
