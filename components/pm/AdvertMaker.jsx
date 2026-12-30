import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FPS, H, W, drawFrame, duration, renderVideo, slidesOf, starts } from "../../lib/socialVideo";
import { MUSIC_STYLES, decodeParts, mixAdvert, renderMusic } from "../../lib/socialMusic";
import { api } from "../../lib/pm";
import { sendToTikTok, tiktokResult } from "./TikTok";

/**
 * One-click adverts for the Buildsuite360 team: a portrait video (TikTok / WhatsApp Status) about one tender or notice,
 * made in the browser from fields copied from the notice. Every field can be checked and changed before the video is saved.
 */

const kampalaToday = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
const daysLeft = (d) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${kampalaToday()}T00:00:00Z`)) / 86400000);
const dateText = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const isConsultancy = (type) => /consult|interest|individual/i.test(type || "");

/** A tender found in the app -> the same fields the notice reader gives. */
export function tenderToNotice(t, sourceName) {
  const ref = t.reference || (/Procurement reference (\S+)/.exec(t.description || "") || [])[1] || (/Ref (\S+)/.exec(t.description || "") || [])[1] || null;
  return {
    notice_type: isConsultancy(`${t.type} ${t.title}`) ? "Consultancy" : "Tender", method: t.type || null, title: t.title || "", buyer: t.buyer || "",
    reference: ref, place: t.country || null, summary: null, fee: null, funded_by: null, how_to_apply: null,
    closes_date: t.deadline || null, closes_time: null, website: null, source: sourceName || null,
  };
}

/** The major requirements a contractor checks first. Fill in only what the notice states: empty rows are left off the video. */
const REQ_FIELDS = [["bid_security", "Bid security", "e.g. Required, UGX 5,000,000"], ["site_visit", "Site visit", "e.g. Mandatory, 12 Mar 2026, 10:00 at the site"],
  ["experience", "Experience", "e.g. 5 years, 3 similar projects"], ["financial", "Financial capacity", "e.g. Turnover of UGX 2bn in the last 3 years"],
  ["personnel", "Professional qualifications", "e.g. Registered civil engineer; ERB class A licence"], ["submission", "Submission", "e.g. Hard copy, delivered to the registry"]];

/** Notice fields -> the editable advert (what the video shows). */
export function noticeToAdvert(n, caption) {
  const consult = isConsultancy(n.notice_type);
  const facts = [[consult ? "Client" : "Buyer", n.buyer || ""]];
  if (n.summary) facts.push([consult ? "Positions" : "What", n.summary]);
  else if (n.place) facts.push(["Where", n.place]);
  if (n.fee) facts.push(["Bid document", n.fee]);
  else if (n.funded_by) facts.push(["Funded by", n.funded_by]);
  else if (n.how_to_apply) facts.push(["Apply", n.how_to_apply]);
  else if (n.summary && n.place) facts.push(["Where", n.place]);
  const left = n.closes_date ? daysLeft(n.closes_date) : null;
  facts.push(["Closes", n.closes_date ? `${dateText(n.closes_date)}${n.closes_time ? `, ${n.closes_time}` : ""}${left >= 0 ? ` · ${left} days left` : " · closed"}` : "See the notice"]);
  const label = [n.notice_type || "Tender", n.method].filter(Boolean).join(" · ");
  const when = n.closes_date ? `Closes ${dateText(n.closes_date)}${n.closes_time ? `, ${n.closes_time}` : ""}.` : "";
  return {
    label,
    headline: (n.title || "").slice(0, 90),
    source: [n.reference ? `Ref. ${n.reference}` : null, n.source].filter(Boolean).join(" · "),
    facts,
    reqs: REQ_FIELDS.map(([k, label]) => [label, n[`req_${k}`] || "", n[`req_${k}_mandatory`] || ""]),
    more: n.website ? `Full notice: ${n.website}` : "Find it on buildsuite360.org",
    intro: consult ? "New consultancy opportunity in Uganda" : "New tender for Ugandan contractors",
    chip: consult ? "Consultancy" : "Tender",
    closes: n.closes_date,
    caption: caption || [`${consult ? "Consultancy opportunity" : "New tender"}: ${n.title}${n.buyer ? `, ${n.buyer}` : ""}.`, when,
      n.reference ? `Ref. ${n.reference}.` : "", "Always check the official notice before you apply.", n.website ? `Details: ${n.website}` : "More tenders daily on buildsuite360.org"].filter(Boolean).join(" "),
    hashtags: `#Uganda #UgandaTenders #Tenders ${consult ? "#Consultancy #Jobs" : "#Construction #Contractors"} #Buildsuite360`,
  };
}

const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th")}`;
const spokenDate = (d) => { const x = new Date(`${d}T12:00:00Z`); return `${ordinal(x.getUTCDate())} of ${x.toLocaleDateString("en-GB", { month: "long" })}`; };

/** What the voice says: one line for the opening, one for the slide, one for the close. */
export function voiceLines(a, notice) {
  const consult = /consult/i.test(a.chip || "") || isConsultancy(notice?.notice_type);
  const buyer = (a.facts.find(([k]) => /buyer|client/i.test(k)) || [])[1] || notice?.buyer || "";
  const what = (a.headline || "").replace(/\.$/, "");
  const lead = buyer && !what.toLowerCase().startsWith(buyer.toLowerCase().replace(/^the /, "").slice(0, 12))
    ? `${buyer} ${consult ? "is looking for" : "invites bids for"} ${what.charAt(0).toLowerCase() + what.slice(1)}.` : `${what}.`;
  const close = a.closes ? ` ${consult ? "Applications" : "Bids"} close on the ${spokenDate(a.closes)}, so don't miss it!` : "";
  return [
    consult ? "Here's a new consultancy opportunity in Uganda!" : "Contractors, here's a new tender for you!",
    `${lead}${close}`,
    `Find this and more tenders every day on buildsuite360.org. Always check the official notice before you ${consult ? "apply" : "bid"}.`,
  ];
}

const toPost = (a, timing) => ({ timing,
  day: kampalaToday(), intro: a.intro, chip: a.chip,
  items: [{ kind: "tender", ref: "advert", label: a.label, headline: a.headline || " ", source_name: a.source, facts: a.facts.filter(([k, v]) => k && v), reqs: a.reqs.filter(([, v]) => v.trim()), more: a.more }],
});

/** Plays the video on a canvas exactly as the file will look, with its music if `audio` is given (sound off until asked). */
export function Preview({ post, audio, width = 300 }) {
  const ref = useRef(null), [t, setT] = useState(0), [playing, setPlaying] = useState(true), [sound, setSound] = useState(false), [epoch, setEpoch] = useState(0);
  const tRef = useRef(0), actx = useRef(null);
  const len = duration(post);
  tRef.current = t;
  // Back / Next jump to the start of the previous / next part (opening, each slide, closing); the picture then waits there
  const jump = (dir) => {
    const at = starts(post), eps = 0.05;
    const to = dir > 0 ? at.find((x) => x > t + eps) : [...at].reverse().find((x) => x < t - 0.5);
    setPlaying(false); setT(to ?? (dir > 0 ? at[at.length - 1] : 0)); setEpoch((e) => e + 1);
  };
  useEffect(() => { const c = ref.current; if (c) drawFrame(c.getContext("2d"), post, Math.min(t, len)); }, [post, t, len]);
  useEffect(() => {
    if (!playing) return;
    let raf, last = performance.now();
    const step = (now) => { setT((x) => { const n = x + (now - last) / 1000; if (n >= len) { setEpoch((e) => e + 1); return 0; } return n; }); last = now; raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, len]);
  // the music follows the picture: (re)started from the current moment whenever playback starts, loops or is moved
  useEffect(() => {
    if (!playing || !sound || !audio) return;
    actx.current ||= new AudioContext();
    const src = actx.current.createBufferSource(); src.buffer = audio; src.connect(actx.current.destination);
    src.start(0, Math.min(tRef.current, audio.duration - 0.01));
    return () => { try { src.stop(); } catch { /* already ended */ } };
  }, [playing, sound, audio, epoch]);
  useEffect(() => () => { actx.current?.close(); }, []);
  return (
    <div className="space-y-2">
      <canvas ref={ref} width={W} height={H} className="w-full aspect-[9/16] rounded-xl border shadow-sm bg-[#F4F1EA]" style={{ maxWidth: width }} />
      <div className="flex items-center gap-2" style={{ maxWidth: width }}>
        <button type="button" onClick={() => jump(-1)} className="rounded-md border px-2 py-1 text-sm bg-white" aria-label="Previous slide" title="Previous slide">&larr;</button>
        <button type="button" onClick={() => setPlaying((p) => !p)} className="rounded-md border px-3 py-1 text-sm bg-white">{playing ? "Pause" : "Play"}</button>
        <button type="button" onClick={() => jump(1)} className="rounded-md border px-2 py-1 text-sm bg-white" aria-label="Next slide" title="Next slide">&rarr;</button>
        {audio && <button type="button" onClick={() => setSound((x) => !x)} className="rounded-md border px-3 py-1 text-sm bg-white" aria-pressed={sound}>{sound ? "Sound off" : "Sound on"}</button>}
        <input type="range" min="0" max={len} step={1 / FPS} value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} className="flex-1" aria-label="Position in the video" />
      </div>
    </div>
  );
}

/** The music for a video, made again when its length or style changes. */
export function useMusic(post, style) {
  const [audio, setAudio] = useState(null);
  const len = Math.round(duration(post) * 10) / 10;
  useEffect(() => {
    let live = true;
    if (style === "none") { setAudio(null); return undefined; }
    renderMusic(len, style).then((b) => live && setAudio(b)).catch(() => live && setAudio(null));
    return () => { live = false; };
  }, [len, style]);
  return audio;
}

export const MusicPicker = ({ value, onChange }) => (
  <label className="block text-xs font-semibold text-gray-600">Music
    <select value={value} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm font-normal text-gray-900">
      {MUSIC_STYLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  </label>
);

export const audioMessage = (ext, note) => (ext !== "mp4" ? "This browser can't make MP4s, so a WebM was saved (TikTok accepts it). Use Chrome or Edge for MP4."
  : note === "opus" ? "Saved. This browser can't make the usual MP4 sound format, so the music may not play on iPhones: for the safest file, use Chrome or Edge on Windows or Mac."
  : note === "no-audio" ? "Saved without music: this browser can't add sound to MP4s. Use Chrome or Edge on Windows or Mac."
  : "The MP4 is in your downloads.");

/** Default voice lines for a multi-slide daily post: an opening, one line per slide, a closing. */
export function postVoiceLines(post) {
  const items = post?.items || [];
  const tenders = items.every((s) => s.kind === "tender");
  return [
    items.length === 1 ? (tenders ? "Contractors, here's a new tender for you!" : "Here's a new opportunity for you!") : tenders ? "Contractors, here are today's new tenders for you!" : "Here are today's new tenders and subcontracts for Ugandan contractors!",
    ...items.map((s, i) => {
      const what = (s.headline || "").replace(/\.$/, "");
      const lead = s.who && s.kind === "tender" && !what.toLowerCase().startsWith(s.who.toLowerCase().replace(/^the /, "").slice(0, 12)) ? `${s.who} invites bids for ${what.charAt(0).toLowerCase() + what.slice(1)}.` : `${what}.`;
      return `${items.length > 1 ? `${["First", "Second", "Third", "Fourth", "Fifth"][i] || `Number ${i + 1}`}: ` : ""}${lead}${s.closes ? ` Closes on the ${spokenDate(s.closes)}.` : ""}`;
    }),
    `Find ${items.length > 1 ? "these" : "this"} and more tenders every day on buildsuite360.org. Always check the official notice before you bid.`,
  ];
}

/**
 * The voice for any post: the lines (editable), the recordings made from them and the timing they need.
 * Phase 1: call this; build the post with `timing`; make the music from that post. Phase 2: useMixedVoice.
 * `defaults` is [opening, ...one line per slide, closing].
 */
export function useVoiceState(defaults) {
  const [info, setInfo] = useState(null), [on, setOn] = useState(false), [lines, setLines] = useState(null);
  const [voices, setVoices] = useState(null), [voicedLines, setVoicedLines] = useState(null), [voicing, setVoicing] = useState(false);
  const [msg, setMsg] = useState(""), [err, setErr] = useState("");
  useEffect(() => { api("/api/social/voice").then((v) => { setInfo(v); setOn(!!v.configured); }).catch(() => setInfo({ configured: false })); }, []);
  const shown = lines && lines.length === defaults.length ? lines : defaults;
  const use = on && !!voices && voices.some(Boolean);
  const d = (i) => voices?.[i]?.duration || 0;
  const n = defaults.length - 2;                // slides = lines between the opening and the closing
  const timing = use ? { intro: 0.3 + d(0) + 0.6, slide: Math.max(0, ...Array.from({ length: n }, (_, i) => 0.6 + d(i + 1) + 0.9)), outro: 0.3 + d(n + 1) + 1.1 } : undefined;
  async function make() {
    setErr(""); setMsg(""); setVoicing(true);
    try {
      const r = await api("/api/social/voice", { method: "POST", body: { lines: shown }, timeout: 120000 });
      setVoices(await decodeParts(r.parts)); setVoicedLines(shown); setOn(true); setMsg("Voice ready: press Play and Sound on to hear it.");
    } catch (e) { setErr(e.message); } finally { setVoicing(false); }
  }
  return { info, on, setOn, shown, lines, setLines, voices, use, timing, make, voicing, msg, err, stale: use && JSON.stringify(voicedLines) !== JSON.stringify(shown) };
}

/** Phase 2: the soundtrack with the voice laid over the music (null when the voice is off). */
export function useMixedVoice(post, vs, music, musicTrack) {
  const [mixed, setMixed] = useState(null);
  const n = slidesOf(post).length;
  useEffect(() => {
    let live = true;
    if (!vs.use) { setMixed(null); return undefined; }
    const I = Math.max(3.2, vs.timing.intro), S = Math.max(4.6, vs.timing.slide);
    mixAdvert({ len: duration(post), music: music === "none" ? null : musicTrack, voices: vs.voices, starts: [0.3, ...Array.from({ length: n }, (_, i) => I + i * S + 0.6), I + n * S + 0.3] })
      .then((b) => live && setMixed(b)).catch(() => live && setMixed(null));
    return () => { live = false; };
  }, [vs.use, vs.voices, musicTrack, music, n]); // eslint-disable-line react-hooks/exhaustive-deps
  return mixed;
}

/** The voice box under the preview. */
export function VoicePanel({ vs, busy, slideNames = [], width = 300 }) {
  const labels = ["Opening", ...slideNames, "Closing"];
  return (
    <div className="rounded-lg border p-3 space-y-2" style={{ maxWidth: width }}>
      <div className="flex items-center justify-between"><span className="text-xs font-semibold text-gray-600">Voice{vs.info?.configured && vs.info.name ? ` (${vs.info.name})` : ""}</span>
        {vs.info?.configured && <label className="text-xs flex items-center gap-1"><input type="checkbox" checked={vs.on} onChange={(e) => vs.setOn(e.target.checked)} /> On</label>}</div>
      {vs.info && !vs.info.configured && <p className="text-xs text-gray-500">The voice isn't switched on: set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION on the server.</p>}
      {vs.err && <p className="text-xs text-red-700">{vs.err}</p>}
      {vs.msg && !vs.err && <p className="text-xs text-green-800">{vs.msg}</p>}
      {vs.info?.configured && vs.on && <>
        {labels.map((label, i) => (
          <label key={i} className="block text-[11px] font-semibold text-gray-500">{label}
            <textarea rows={i === 0 || i === labels.length - 1 ? 2 : 3} maxLength={400} value={vs.shown[i] ?? ""} onChange={(e) => vs.setLines(vs.shown.map((l, j) => (j === i ? e.target.value : l)))} className="mt-0.5 w-full rounded-md border px-2 py-1 text-xs font-normal text-gray-900" />
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={vs.make} disabled={vs.voicing || busy} className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">{vs.voicing ? "Making the voice..." : vs.voices ? "Make the voice again" : "Make voice"}</button>
          {vs.lines && <button type="button" onClick={() => vs.setLines(null)} className="text-xs text-blue-700 hover:underline">Write the lines again</button>}
        </div>
        {vs.stale && <p className="text-xs text-amber-800">You changed the lines or slides: make the voice again so it says them.</p>}
      </>}
    </div>
  );
}

const Input = ({ label, value, onChange, max = 120, area }) => (
  <label className="block text-xs font-semibold text-gray-600">{label}
    {area ? <textarea value={value} maxLength={max} rows={3} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm font-normal text-gray-900" />
      : <input value={value} maxLength={max} onChange={(e) => onChange(e.target.value)} className="mt-1 w-full rounded-md border px-2.5 py-1.5 text-sm font-normal text-gray-900" />}
  </label>
);

/** The advert maker, as an overlay. `notice` is the fields from tenderToNotice or the notice reader. */
export default function AdvertMaker({ notice, caption, tt, onClose }) {
  const [a, setA] = useState(() => noticeToAdvert(notice, caption));
  const [busy, setBusy] = useState(false), [progress, setProgress] = useState(0), [msg, setMsg] = useState(""), [err, setErr] = useState("");
  const [music, setMusic] = useState("upbeat");
  const set = (k) => (v) => setA((x) => ({ ...x, [k]: v }));
  const setFact = (i, j) => (v) => setA((x) => ({ ...x, facts: x.facts.map((f, k) => (k === i ? (j ? [f[0], v] : [v, f[1]]) : f)) }));
  const setReq = (i, j) => (v) => setA((x) => ({ ...x, reqs: x.reqs.map((r, k) => (k === i ? r.map((c, p) => (p === j ? v : c)) : r)) }));
  // the voice says what each slide shows: the opening, the notice card, the requirements slide (if any), the closing
  const spoken = voiceLines(a, notice), reqSaid = a.reqs.filter(([, v]) => v.trim()).map(([k, v, m]) => `${k}: ${v.trim().replace(/[.\s]+$/, "")}${m ? `, ${m}` : ""}.`);
  const vs = useVoiceState([spoken[0], spoken[1], ...(reqSaid.length ? [`Key requirements. ${reqSaid.join(" ")}`] : []), spoken[2]]);
  const post = toPost(a, vs.timing);
  const musicTrack = useMusic(post, music);
  const mixed = useMixedVoice(post, vs, music, musicTrack);
  const useVoice = vs.use;
  const audio = useVoice ? mixed : musicTrack;
  const closed = a.closes && daysLeft(a.closes) < 0;
  const name = (a.headline || "advert").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

  async function download(to = "save") {
    setErr(""); setMsg(""); setBusy(to === "tiktok" ? "tiktok" : true); setProgress(0);
    try {
      const track = useVoice ? mixed : music === "none" ? null : audio || await renderMusic(duration(post), music);
      if (useVoice && !track) throw new Error("the voice is still being mixed; try again in a moment");
      const { blob, ext, audioNote } = await renderVideo(post, { onProgress: setProgress, audio: track });
      if (to === "tiktok") {                       // to the team's TikTok inbox as a draft: a person adds the caption and posts it in the TikTok app
        setProgress(1);
        try { setMsg(tiktokResult(await sendToTikTok(blob, `buildsuite360-${name}.${ext}`, null))); tt?.reload(); } catch (e) { setErr(e.message); }
        return;
      }
      const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `buildsuite360-${name}.${ext}`; link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      setMsg(audioMessage(ext, audioNote));
    } catch (e) { setErr(`The video could not be made here (${e.message}). Try Chrome or Edge on a computer.`); } finally { setBusy(false); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(`${a.caption}\n\n${a.hashtags}`.trim()); setMsg("Caption and hashtags copied."); } catch { setErr("Copy didn't work here: select the caption and copy it."); }
  }

  return createPortal(
    <div className="fixed inset-0 z-[1000] bg-black/40 flex items-start justify-center overflow-y-auto p-3 sm:p-8" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="w-full max-w-5xl rounded-2xl bg-white shadow-xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Make an advert</h2><p className="text-sm text-gray-600">Check every field against the notice, then download the video and copy the caption.</p></div>
          <button onClick={onClose} disabled={busy} className="rounded-md border px-3 py-1 text-sm">Close</button>
        </div>
        {closed && <div className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">This notice's closing date has passed.</div>}
        {err && <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{err}</div>}
        {msg && <div className="text-sm text-green-800 bg-green-50 border border-green-200 rounded-lg p-3">{msg}</div>}
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          <div className="space-y-3"><Preview post={post} audio={audio} /><MusicPicker value={music} onChange={setMusic} />
            <p className="text-xs text-gray-500">Original music made for these adverts: free to post. You can still swap it for a TikTok sound when you post.</p>
            <VoicePanel vs={vs} busy={busy} slideNames={reqSaid.length ? ["The notice", "Requirements"] : ["The notice"]} /></div>
          <div className="space-y-3 min-w-0">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Opening line" value={a.intro} onChange={set("intro")} max={60} />
              <Input label="Opening tag" value={a.chip} onChange={set("chip")} max={24} />
              <Input label="Label (top of the slide)" value={a.label} onChange={set("label")} max={60} />
              <Input label="Reference line" value={a.source} onChange={set("source")} max={80} />
            </div>
            <Input label="Headline" value={a.headline} onChange={set("headline")} max={90} />
            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-600">Facts on the card (up to 4)</div>
              {a.facts.map(([k, v], i) => (
                <div key={i} className="grid grid-cols-[130px_1fr_auto] gap-2">
                  <input value={k} maxLength={20} onChange={(e) => setFact(i, 0)(e.target.value)} className="rounded-md border px-2 py-1.5 text-sm" aria-label="Fact label" />
                  <input value={v} maxLength={110} onChange={(e) => setFact(i, 1)(e.target.value)} className="rounded-md border px-2 py-1.5 text-sm" aria-label="Fact" />
                  <button type="button" onClick={() => setA((x) => ({ ...x, facts: x.facts.filter((_, j) => j !== i) }))} className="text-xs text-red-700 px-1">Remove</button>
                </div>
              ))}
              {a.facts.length < 4 && <button type="button" onClick={() => setA((x) => ({ ...x, facts: [...x.facts, ["", ""]] }))} className="text-xs text-blue-700 hover:underline">Add a fact</button>}
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-gray-600">Major requirements: quick preview (a second slide in the video)</div>
              <p className="text-xs text-gray-500">Fill in only what the notice states, including the bid security amount. Leave a row empty to keep it off the video.</p>
              {a.reqs.map(([label, v, m], i) => (
                <div key={label} className="grid grid-cols-[150px_1fr_110px] gap-2 items-center">
                  <span className="text-xs font-semibold text-gray-600">{label}</span>
                  <input value={v} maxLength={110} placeholder={REQ_FIELDS[i][2]} onChange={(e) => setReq(i, 1)(e.target.value)} className="rounded-md border px-2 py-1.5 text-sm" aria-label={label} />
                  <select value={m} onChange={(e) => setReq(i, 2)(e.target.value)} className="rounded-md border px-1.5 py-1.5 text-xs" aria-label={`${label}: mandatory or optional`}>
                    <option value="">Not marked</option><option value="mandatory">Mandatory</option><option value="optional">Optional</option>
                  </select>
                </div>
              ))}
            </div>
            <Input label="Bottom line" value={a.more} onChange={set("more")} max={60} />
            <Input label="Caption" value={a.caption} onChange={set("caption")} max={600} area />
            <Input label="Hashtags" value={a.hashtags} onChange={set("hashtags")} max={300} />
            <div className="flex flex-wrap gap-2 pt-1">
              <button onClick={() => download()} disabled={!!busy} className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-black disabled:opacity-60">{busy === true ? `Making the video... ${Math.round(progress * 100)}%` : "Download MP4"}</button>
              {tt?.status?.connected && <button onClick={() => download("tiktok")} disabled={!!busy} className="rounded-lg border border-yellow-600 px-4 py-2 text-sm font-semibold text-gray-900 disabled:opacity-60">{busy === "tiktok" ? (progress < 1 ? `Making the video... ${Math.round(progress * 100)}%` : "Sending to TikTok...") : "Send to TikTok (draft)"}</button>}
              <button onClick={copy} disabled={busy} className="rounded-lg border px-4 py-2 text-sm font-semibold">Copy caption</button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
