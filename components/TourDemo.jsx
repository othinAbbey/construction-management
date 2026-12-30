import { useEffect, useRef, useState } from "react";

/**
 * A short step-by-step demo made of real screenshots (sample data). It plays by itself while it is on screen and
 * stops when the visitor pauses it, uses the arrows, or prefers reduced motion. Every step's caption is real text on the page,
 * so the demo reads fine without images or JavaScript, and search engines can read it.
 */
export default function TourDemo({ id, title, steps, width = 1280, height = 800, seconds = 4.5 }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [visible, setVisible] = useState(false);
  const box = useRef(null), touched = useRef(false);
  const last = steps.length - 1;

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) setPlaying(true);
    const io = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.4 }) : null;
    if (io && box.current) io.observe(box.current); else setVisible(true);
    return () => io?.disconnect();
  }, []);
  useEffect(() => {
    if (!playing || !visible) return;
    const t = setTimeout(() => setI((x) => (x >= last ? 0 : x + 1)), seconds * 1000);
    return () => clearTimeout(t);
  }, [playing, visible, i, last, seconds]);

  const pick = (n) => { touched.current = true; setPlaying(false); setI((n + steps.length) % steps.length); };

  return (
    <section aria-labelledby={`${id}-h`} className="max-w-6xl mx-auto px-4 py-12">
      <h2 id={`${id}-h`} className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h2>
      <div className="mt-6 grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6 items-start">
        <div>
          <div ref={box} className="relative overflow-hidden rounded-xl border border-gray-300 bg-gray-900 shadow-lg" style={{ aspectRatio: `${width} / ${height}` }}>
            {steps.map((s, n) => (
              <img key={s.img} src={`/tour/${s.img}.webp`} alt={s.alt} width={width} height={height} decoding="async" loading={n === 0 ? "eager" : "lazy"}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${n === i ? "opacity-100" : "opacity-0"}`} aria-hidden={n === i ? undefined : true} />
            ))}
            <div className="absolute right-3 bottom-3 rounded bg-black/70 px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-yellow-300">Sample data</div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => pick(i - 1)} aria-label="Previous step" className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold hover:border-gray-500">←</button>
              <button type="button" onClick={() => { touched.current = true; setPlaying((p) => !p); }} aria-pressed={playing} className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-semibold hover:border-gray-500">{playing ? "Pause" : "Play"}</button>
              <button type="button" onClick={() => pick(i + 1)} aria-label="Next step" className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-semibold hover:border-gray-500">→</button>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <a href={`/tour/${steps[i].img}.webp`} target="_blank" rel="noopener" className="inline-block whitespace-nowrap py-3 font-semibold text-gray-800 underline">Full size</a>
              <span className="whitespace-nowrap" aria-live={touched.current ? "polite" : "off"}>Step {i + 1} of {steps.length}</span>
            </div>
          </div>
        </div>
        <ol className="space-y-3">
          {steps.map((s, n) => (
            <li key={s.img}>
              <button type="button" onClick={() => pick(n)} aria-current={n === i ? "step" : undefined}
                className={`w-full rounded-lg border p-4 text-left transition ${n === i ? "border-yellow-500 bg-yellow-50" : "border-gray-200 bg-white hover:border-gray-400"}`}>
                <span className="block text-sm font-bold text-gray-900">{n + 1}. {s.heading}</span>
                <span className="mt-1 block text-sm text-gray-600">{s.caption}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
