/* Library / bookmarks: web scraping + local-folder scanning + JSON store */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const STORE = path.join(__dirname, 'library.json');
const VIDEO_EXTS = new Set(['.mp4','.mkv','.avi','.mov','.webm','.flv','.ts','.m2ts','.m4v','.3gp','.mpg','.mpeg','.wmv','.rmvb','.ogv','.vob','.asf','.divx','.f4v']);
const IMG_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const POSTER_NAMES = ['poster', 'folder', 'cover', 'thumb', 'front', 'movie'];

const load = () => { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch { return { items: [] }; } };
const save = (db) => fs.writeFileSync(STORE, JSON.stringify(db, null, 1));
const uid = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);

const decodeEnt = (s) => String(s || '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const stripTags = (s) => decodeEnt(String(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const meta = (html, prop) => {
  const m = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']*)["']`, 'i'))
         || html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${prop}["']`, 'i'));
  return m ? decodeEnt(m[1]) : '';
};
const isVideoUrl = (u) => VIDEO_EXTS.has(path.extname(u.split(/[?#]/)[0]).toLowerCase());

async function fetchText(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 LocalPlayer' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.text();
}

const cleanTitle = (t) => t.replace(/\s*[-|–]\s*(Circle\s*Network|CircleFTP).*$/i, '').trim();
const isSeriesTitle = (t) => /tv\s*series|\bseries\b|\bS\d{1,2}E\d{1,3}\b|season/i.test(t);

/* ── Parse a single title page (movie or series) ── */
function parseTitlePage(html, pageUrl) {
  const title = cleanTitle(meta(html, 'og:title') || stripTags((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '')) || pageUrl;
  const poster = meta(html, 'og:image');
  const abs = (u) => { try { return new URL(decodeEnt(u), pageUrl).href; } catch { return null; } };

  // Series: season panes with episode tables
  const seasons = [];
  const navNames = [...html.matchAll(/<span[^>]*class="[^"]*btnplayvid[^"]*"[^>]*>([\s\S]*?)<\/span>/gi)].map((m) => stripTags(m[1]));
  const paneTags = [...html.matchAll(/<div class="su-tabs-pane\b(?!s)[^>]*>/gi)];
  let pi = 0;
  for (let k = 0; k < paneTags.length; k++) {
    const t = paneTags[k];
    const block = html.slice(t.index + t[0].length, k + 1 < paneTags.length ? paneTags[k + 1].index : html.length);
    const m = [null, (t[0].match(/data-title="([^"]*)"/) || [])[1]];
    const episodes = [];
    for (const row of block.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const href = (row[1].match(/<a[^>]+href=["']([^"']+)["']/i) || [])[1];
      const u = href && abs(href);
      if (!u || !isVideoUrl(u)) continue;
      const first = stripTags((row[1].match(/<td[^>]*>([\s\S]*?)<\/td>/i) || [])[1] || '');
      const fname = decodeURIComponent(u.split('/').pop().replace(/\.[^.]+$/, ''));
      episodes.push({ name: first && !/^download$/i.test(first) ? first : fname, url: u });
    }
    if (!episodes.length) { for (const a of block.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) {
      const u = abs(a[1]); if (u && isVideoUrl(u)) episodes.push({ name: decodeURIComponent(u.split('/').pop().replace(/\.[^.]+$/, '')), url: u });
    } }
    if (episodes.length) seasons.push({ name: decodeEnt(m[1] || navNames[pi] || `Season ${pi + 1}`), episodes });
    pi++;
  }
  if (seasons.length) return { type: 'series', title, poster, seasons };

  // Movie: <source src=...> or direct video links
  const urls = new Set();
  for (const s of html.matchAll(/<source[^>]+src=["']?([^"'\s>]+)/gi)) { const u = abs(s[1]); if (u && isVideoUrl(u)) urls.add(u); }
  for (const a of html.matchAll(/<a[^>]+href=["']([^"']+)["']/gi)) { const u = abs(a[1]); if (u && isVideoUrl(u)) urls.add(u); }
  if (urls.size) {
    const list = [...urls];
    if (list.length > 1 && isSeriesTitle(title)) {
      return { type: 'series', title, poster, seasons: [{ name: 'Episodes', episodes: list.map((u) => ({ name: decodeURIComponent(u.split('/').pop().replace(/\.[^.]+$/, '')), url: u })) }] };
    }
    return { type: 'movie', title, poster, url: list[0], files: list.length > 1 ? list : undefined };
  }
  return null;
}

/* ── Parse a listing page ── */
function parseListing(html, pageUrl) {
  const items = [];
  for (const a of html.matchAll(/<article[^>]*class="[^"]*category-listing[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)) {
    const link = (a[1].match(/<a[^>]+href=["']([^"']+)["']/i) || [])[1];
    if (!link) continue;
    const t = stripTags((a[1].match(/<h3[^>]*>([\s\S]*?)<\/h3>/i) || [])[1] || '');
    const img = (a[1].match(/data-src=["']([^"']+)["']/i) || a[1].match(/<img[^>]+src=["'](http[^"']+)["']/i) || [])[1];
    try { items.push({ url: new URL(decodeEnt(link), pageUrl).href, title: t, poster: img ? new URL(decodeEnt(img), pageUrl).href : '' }); } catch { }
  }
  const next = (html.match(/<a[^>]+class="[^"]*next[^"]*page-numbers[^"]*"[^>]+href=["']([^"']+)["']/i)
             || html.match(/<a[^>]+href=["']([^"']+)["'][^>]+class="[^"]*next[^"]*page-numbers/i) || [])[1];
  return { items, next: next ? new URL(decodeEnt(next), pageUrl).href : null };
}

function upsert(db, item) {
  const i = db.items.findIndex((x) => x.id === item.id);
  if (i >= 0) db.items[i] = { ...db.items[i], ...item, added: db.items[i].added }; else db.items.unshift(item);
}

async function addWeb(db, url, pages, kindHint, log) {
  const html = await fetchText(url);
  const page = parseTitlePage(html, url);
  const listing = parseListing(html, url);
  if (listing.items.length && !page) {
    const results = []; let cur = url, curHtml = html, curList = listing, n = 0;
    while (curList && n < pages) {
      const queue = [...curList.items];
      const worker = async () => {
        while (queue.length) {
          const it = queue.shift();
          try {
            const p = parseTitlePage(await fetchText(it.url), it.url);
            if (!p) { log.push(`skip ${it.url}`); continue; }
            const item = { id: uid(it.url), source: 'web', sourceUrl: it.url, added: Date.now(), ...p, poster: it.poster || p.poster };
            if (!item.title) item.title = it.title;
            upsert(db, item); results.push(item.id);
          } catch (e) { log.push(`${it.url}: ${e.message}`); }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      n++;
      if (n >= pages || !curList.next) break;
      cur = curList.next; curHtml = await fetchText(cur); curList = parseListing(curHtml, cur);
    }
    save(db); return results.length;
  }
  if (!page) throw new Error('No playable video links found on this page');
  const item = { id: uid(url), source: 'web', sourceUrl: url, added: Date.now(), ...page };
  upsert(db, item); save(db); return 1;
}

/* ── Local folder scanning ── */
const SEASON_DIR = /(season|series|\bs)\s*0*(\d{1,2})\b|^s0*(\d{1,2})$/i;
const EP_RE = /s(\d{1,2})\s*e(\d{1,3})|(\d{1,2})x(\d{2,3})|\bep?\.?\s*(\d{1,3})\b/i;
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
const tidy = (n) => n.replace(/[._]+/g, ' ').replace(/\s*[\[(]?(2160p|1080p|720p|480p|x264|x265|hevc|bluray|web-?dl|webrip|hdts|hdrip)[^\])]*[\])]?/ig, '').replace(/\s+/g, ' ').trim();

const listDir = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => !e.name.startsWith('.')); } catch { return []; } };
const videosIn = (d) => listDir(d).filter((e) => e.isFile() && VIDEO_EXTS.has(path.extname(e.name).toLowerCase())).map((e) => path.join(d, e.name)).sort(natural);
const subdirs = (d) => listDir(d).filter((e) => e.isDirectory()).map((e) => path.join(d, e.name)).sort(natural);
const findPoster = (d) => {
  const imgs = listDir(d).filter((e) => e.isFile() && IMG_EXTS.has(path.extname(e.name).toLowerCase())).map((e) => e.name);
  for (const base of POSTER_NAMES) { const f = imgs.find((n) => path.parse(n).name.toLowerCase() === base); if (f) return path.join(d, f); }
  return imgs.length ? path.join(d, imgs[0]) : '';
};
const epName = (f) => path.parse(f).name;
// Does a folder (recursively, 2 levels) hold video files?
const deepVideos = (d, depth = 2) => videosIn(d).length || (depth > 0 && subdirs(d).some((s) => deepVideos(s, depth - 1)));

// Folders holding videos below `d`, at any wrapper depth
const videoDirs = (d, depth = 3) => subdirs(d).flatMap((s) => [...(videosIn(s).length ? [s] : []), ...(depth > 1 ? videoDirs(s, depth - 1) : [])]);
// "1 - Intro", "02. Basics", "3_Setup"…: sections of one course
const NUMBERED = /^\s*\d{1,3}\s*[-._)]/;

function localSeries(dir) {
  const seasons = [];
  const direct = videosIn(dir);
  const dirs = videoDirs(dir);
  // Name a season by its folder; drop a lone wrapper folder from the path
  const rel = dirs.map((s) => path.relative(dir, s).split(path.sep));
  while (rel.length && rel.every((p) => p.length > 1 && p[0] === rel[0][0])) rel.forEach((p) => p.shift());
  dirs.forEach((s, i) => seasons.push({ name: rel[i].join(' / '), episodes: videosIn(s).map((f) => ({ name: epName(f), path: f })) }));
  if (direct.length) {
    // group by SxxExx season number if present
    const groups = new Map();
    for (const f of direct) { const m = path.basename(f).match(/s(\d{1,2})\s*e\d{1,3}/i); const k = m ? `Season ${+m[1]}` : seasons.length ? 'Extras' : 'Episodes'; (groups.get(k) || groups.set(k, []).get(k)).push(f); }
    for (const [k, v] of [...groups].sort((a, b) => natural(a[0], b[0]))) seasons.push({ name: k, episodes: v.map((f) => ({ name: epName(f), path: f })) });
  }
  seasons.sort((a, b) => natural(a.name, b.name));
  return seasons;
}
const looksLikeSeries = (dir) => {
  const subs = subdirs(dir);
  if (subs.some((s) => SEASON_DIR.test(path.basename(s)) && deepVideos(s))) return true;
  const v = videosIn(dir);
  const sections = subs.filter((s) => deepVideos(s));
  if (sections.length > 1 && sections.filter((s) => NUMBERED.test(path.basename(s))).length > sections.length / 2) return true;
  // A lone wrapper folder around the real course
  if (!v.length && sections.length === 1 && looksLikeSeries(sections[0])) return true;
  return v.length > 1 && v.filter((f) => EP_RE.test(path.basename(f))).length >= Math.min(2, v.length);
};

function scanLocal(root, type) {
  const items = [];
  const mk = (dir, kind) => {
    const poster = findPoster(dir);
    const base = { id: uid('local:' + dir), source: 'local', sourcePath: dir, added: Date.now(), title: tidy(path.basename(dir)) || path.basename(dir), poster: poster ? '/api/localimg?path=' + encodeURIComponent(poster) : '' };
    if (kind === 'series') { const seasons = localSeries(dir); return seasons.length ? { ...base, type: 'series', seasons } : null; }
    const files = videosIn(dir); if (!files.length) return null;
    return { ...base, type: 'movie', path: files[0], files: files.length > 1 ? files : undefined };
  };
  const hasVids = videosIn(root).length > 0;
  const subs = subdirs(root).filter((s) => deepVideos(s));
  if (type === 'series' || (type !== 'movie' && looksLikeSeries(root))) { const it = mk(root, 'series'); if (it) items.push(it); }
  else if (type === 'movie' && hasVids && !subs.length) { const it = mk(root, 'movie'); if (it) items.push(it); }
  else if (subs.length || hasVids) {
    // Collection: each subfolder is a title; loose files are movies
    for (const s of subs) { const it = mk(s, looksLikeSeries(s) ? 'series' : (type === 'movie' ? 'movie' : (subdirs(s).some((x) => deepVideos(x)) ? 'series' : 'movie'))); if (it) items.push(it); }
    for (const f of videosIn(root)) items.push({ id: uid('local:' + f), source: 'local', sourcePath: root, added: Date.now(), type: 'movie', title: tidy(path.parse(f).name), poster: '', path: f });
  }
  return items;
}

// Re-adding a course replaces the per-folder entries an earlier scan made for it
function dropCovered(db, item) {
  if (item.source !== 'local' || item.type !== 'series') return;
  db.items = db.items.filter((x) => x.id === item.id || x.source !== 'local' || !String(x.path || x.sourcePath).startsWith(item.sourcePath + path.sep));
}

module.exports = function mount(app) {
  app.get('/api/library', (req, res) => res.json(load()));

  app.post('/api/library/web', async (req, res) => {
    const url = String(req.body?.url || '').trim();
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'Enter a valid http(s) link' });
    const log = [];
    try {
      const db = load();
      const count = await addWeb(db, url, Math.max(1, Math.min(20, +req.body?.pages || 1)), req.body?.type, log);
      res.json({ added: count, skipped: log, items: load().items });
    } catch (e) { res.status(502).json({ error: e.message }); }
  });

  app.post('/api/library/local', (req, res) => {
    const dir = String(req.body?.dir || '').trim();
    try { if (!fs.statSync(dir).isDirectory()) throw 0; } catch { return res.status(404).json({ error: 'Folder not found: ' + dir }); }
    const found = scanLocal(dir, req.body?.type === 'movie' || req.body?.type === 'series' ? req.body.type : 'auto');
    if (!found.length) return res.status(422).json({ error: 'No video files found in this folder' });
    const db = load();
    found.forEach((it) => { dropCovered(db, it); upsert(db, it); }); save(db);
    res.json({ added: found.length, items: db.items });
  });

  app.post('/api/library/:id/refresh', async (req, res) => {
    const db = load(); const it = db.items.find((x) => x.id === req.params.id);
    if (!it) return res.status(404).json({ error: 'Not found' });
    try {
      if (it.source === 'web') await addWeb(db, it.sourceUrl, 1, null, []);
      else { const kind = it.type; const dir = it.sourcePath; const found = scanLocal(dir, kind); found.filter((f) => f.id === it.id).forEach((f) => upsert(db, f)); save(db); }
      res.json({ items: load().items });
    } catch (e) { res.status(502).json({ error: e.message }); }
  });

  app.patch('/api/library/:id', (req, res) => {
    const db = load(); const it = db.items.find((x) => x.id === req.params.id);
    if (!it) return res.status(404).json({ error: 'Not found' });
    if (typeof req.body?.title === 'string' && req.body.title.trim()) it.title = req.body.title.trim();
    if (req.body?.type === 'movie' || req.body?.type === 'series') it.type = req.body.type;
    save(db); res.json({ items: db.items });
  });

  app.delete('/api/library/:id', (req, res) => {
    const db = load(); db.items = db.items.filter((x) => x.id !== req.params.id); save(db); res.json({ items: db.items });
  });

  // Poster proxy + disk cache: fetched server-side (with the site's own Referer) so
  // hotlink protection / mixed-content / blocked third-party loads can't hide covers.
  const CACHE = path.join(__dirname, '.poster-cache');
  app.get('/api/poster', async (req, res) => {
    const url = String(req.query.url || '');
    if (!/^https?:\/\//i.test(url)) return res.status(400).end();
    const file = path.join(CACHE, uid(url));
    try {
      let buf, type;
      if (fs.existsSync(file) && fs.existsSync(file + '.type')) { buf = fs.readFileSync(file); type = fs.readFileSync(file + '.type', 'utf8'); }
      else {
        const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 LocalPlayer', Referer: new URL(url).origin + '/' }, signal: AbortSignal.timeout(15000) });
        type = r.headers.get('content-type') || '';
        if (!r.ok || !type.startsWith('image/')) return res.status(404).end();
        buf = Buffer.from(await r.arrayBuffer());
        fs.mkdirSync(CACHE, { recursive: true }); fs.writeFileSync(file, buf); fs.writeFileSync(file + '.type', type);
      }
      res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'public, max-age=604800'); res.end(buf);
    } catch { res.status(502).end(); }
  });

  // Serve poster images that live next to local videos (images only)
  app.get('/api/localimg', (req, res) => {
    const p = String(req.query.path || '');
    if (!IMG_EXTS.has(path.extname(p).toLowerCase()) || !fs.existsSync(p)) return res.status(404).end();
    res.sendFile(path.resolve(p));
  });
};
