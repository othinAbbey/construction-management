/*
 * Tells Bing (and other search engines that support IndexNow) which pages are new or changed, so they are crawled sooner.
 * Run it AFTER a deploy:  npm run indexnow            (add  -- --dry  to only print what it would send)
 * It sends only public page addresses plus the public key in public/indexed.txt (IndexNow keys are meant to be public). No personal data.
 * The key file must already be live at https://<your site>/indexed.txt, or the search engine rejects the request.
 */
const fs = require("fs"), path = require("path");
const site = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.NEXT_PUBLIC_SITE_URL || "") ? process.env.NEXT_PUBLIC_SITE_URL : "https://buildsuite360.org";
const key = fs.readFileSync(path.join(__dirname, "..", "public", "indexed.txt"), "utf8").trim();
if (!/^[a-f0-9]{8,128}$/i.test(key)) { console.error("indexnow: public/indexed.txt does not hold a valid key"); process.exit(1); }
const xml = fs.readFileSync(path.join(__dirname, "..", "public", "sitemap.xml"), "utf8");
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, "&")).filter((u) => u.startsWith(site + "/") || u === site);
const body = { host: new URL(site).host, key, keyLocation: `${site}/indexed.txt`, urlList };
if (process.argv.includes("--dry")) { console.log(`indexnow (dry run): would send ${urlList.length} addresses for ${body.host}, key file ${body.keyLocation}`); process.exit(0); }
(async () => {
  const live = await fetch(body.keyLocation).then((r) => r.ok ? r.text() : "").catch(() => "");
  if (live.trim() !== key) { console.error(`indexnow: ${body.keyLocation} is not live yet (or does not match). Deploy first, then run this again.`); process.exit(1); }
  const res = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body: JSON.stringify(body) });
  console.log(`indexnow: ${res.status} ${res.statusText} (200 or 202 means accepted) for ${urlList.length} addresses`);
  if (res.status >= 400) process.exit(1);
})();
