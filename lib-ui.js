/* Library UI — Netflix-style catalogue of movies & TV series (web + local folders). SVG icons only. */
const Lib = (() => {
  const css = `
  #libView{position:fixed;left:0;right:0;bottom:0;top:44px;z-index:40;background:#0d0d0f;display:none;flex-direction:column;color:#fff}
  #libView.open{display:flex}
  .lb-head{display:flex;align-items:center;gap:14px;padding:14px 28px;border-bottom:1px solid rgba(255,255,255,.06);background:linear-gradient(#141417,#0d0d0f);flex-shrink:0}
  .lb-title{font-size:18px;font-weight:800;letter-spacing:.2px;display:flex;align-items:center;gap:8px}
  .lb-title .ic{color:#ff6a00;font-size:20px}
  .lb-tabs{display:flex;gap:4px;margin-left:12px}
  .lb-tab{padding:6px 14px;border-radius:999px;font-size:12px;font-weight:600;color:rgba(255,255,255,.55);cursor:pointer;border:1px solid transparent;background:none}
  .lb-tab:hover{color:#fff;background:rgba(255,255,255,.06)}
  .lb-tab.on{color:#fff;background:rgba(255,106,0,.18);border-color:rgba(255,106,0,.45)}
  .lb-search{margin-left:auto;display:flex;align-items:center;gap:8px;background:#1a1a1e;border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:6px 14px;width:240px}
  .lb-search input{background:none;border:0;outline:0;color:#fff;font-size:12px;width:100%}
  .lb-search:focus-within{border-color:rgba(255,106,0,.5)}
  .lb-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#fff}
  .lb-btn:hover{background:rgba(255,255,255,.12)}
  .lb-btn.pri{background:linear-gradient(90deg,#ff6a00,#ff8a1e);border-color:transparent}
  .lb-btn.pri:hover{filter:brightness(1.1)}
  .lb-btn:disabled{opacity:.5;cursor:wait}
  .lb-body{flex:1;overflow-y:auto;padding:8px 28px 40px}
  .lb-row{margin-top:24px}
  .lb-rowhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
  .lb-rowhead h2{font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px}
  .lb-rowhead h2 .ic{color:#ff6a00}
  .lb-rowhead h2 small{font-size:11px;font-weight:600;color:rgba(255,255,255,.35);background:#1a1a1e;border-radius:999px;padding:2px 8px}
  .lb-rowhead a{font-size:12px;color:rgba(255,255,255,.5);cursor:pointer}
  .lb-rowhead a:hover{color:#ff8a1e}
  .lb-scroll{display:flex;gap:14px;overflow-x:auto;padding:4px 2px 12px;scroll-snap-type:x proximity}
  .lb-scroll::-webkit-scrollbar{height:8px}.lb-scroll::-webkit-scrollbar-thumb{background:#333338;border-radius:8px}
  .lb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:18px;margin-top:20px}
  .lb-card{position:relative;flex:0 0 150px;scroll-snap-align:start;cursor:pointer;transition:transform .18s}
  .lb-grid .lb-card{flex:none}
  .lb-card:hover{transform:translateY(-4px) scale(1.03);z-index:2}
  .lb-poster{position:relative;aspect-ratio:2/3;border-radius:10px;overflow:hidden;background:#1a1a1e;border:1px solid rgba(255,255,255,.07);box-shadow:0 6px 18px rgba(0,0,0,.45)}
  .lb-poster img{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover;display:block}
  .lb-poster img.frame{object-fit:contain}
  .lb-ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:44px;color:rgba(255,255,255,.12);background:linear-gradient(160deg,#252529,#141417)}
  .lb-badge{z-index:3;position:absolute;left:8px;top:8px;font-size:10px;font-weight:700;padding:2px 7px;border-radius:5px;background:rgba(0,0,0,.72);backdrop-filter:blur(4px);display:flex;gap:4px;align-items:center}
  .lb-badge.loc{left:auto;right:8px;color:#ff8a1e}
  .lb-over{position:absolute;inset:0;z-index:2;background:linear-gradient(transparent 35%,rgba(0,0,0,.88));opacity:0;transition:opacity .18s;display:flex;align-items:center;justify-content:center}
  .lb-card:hover .lb-over{opacity:1}
  .lb-play{width:46px;height:46px;border-radius:50%;background:#ff6a00;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 4px 14px rgba(255,106,0,.5)}
  .lb-name{font-size:12px;font-weight:600;margin-top:8px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .lb-sub{font-size:11px;color:rgba(255,255,255,.4);margin-top:2px}
  .lb-empty{text-align:center;color:rgba(255,255,255,.35);padding:90px 20px;line-height:1.9;font-size:13px}
  .lb-empty .ic{font-size:54px;color:rgba(255,255,255,.12);display:block;margin:0 auto 12px}
  .lb-modal{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.72);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:24px}
  .lb-box{background:#141417;border:1px solid rgba(255,255,255,.08);border-radius:16px;max-width:880px;width:100%;max-height:100%;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.6)}
  .lb-box.sm{max-width:520px}
  .lb-mhead{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,.06);font-weight:700;font-size:14px}
  .lb-x{cursor:pointer;color:rgba(255,255,255,.5);padding:4px;border-radius:6px;background:none;border:0;font-size:18px}.lb-x:hover{color:#fff;background:rgba(255,255,255,.1)}
  .lb-detail{display:flex;gap:22px;padding:22px;overflow:hidden;min-height:0}
  .lb-dposter{width:200px;flex-shrink:0}
  .lb-dposter .lb-poster{box-shadow:0 10px 30px rgba(0,0,0,.6)}
  .lb-dinfo{flex:1;min-width:0;display:flex;flex-direction:column;min-height:0}
  .lb-dinfo h1{font-size:22px;font-weight:800;line-height:1.25}
  .lb-meta{font-size:12px;color:rgba(255,255,255,.5);margin:6px 0 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
  .lb-meta span.pill{background:#1a1a1e;border:1px solid rgba(255,255,255,.08);border-radius:5px;padding:2px 8px}
  .lb-seasons{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
  .lb-eps{overflow-y:auto;border:1px solid rgba(255,255,255,.06);border-radius:10px;background:#0d0d0f;min-height:0}
  .lb-ep{display:flex;align-items:center;gap:12px;padding:10px 14px;cursor:pointer;border-bottom:1px solid rgba(255,255,255,.04);font-size:12.5px}
  .lb-ep:last-child{border-bottom:0}
  .lb-ep:hover{background:rgba(255,106,0,.09)}
  .lb-ep.cur{background:rgba(255,106,0,.14)}
  .lb-ep .n{width:26px;text-align:center;color:rgba(255,255,255,.35);font-weight:700;flex-shrink:0}
  .lb-ep .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .lb-ep .ic{color:#ff8a1e;font-size:16px;flex-shrink:0;opacity:.7}
  .lb-ep:hover .ic{opacity:1}
  .lb-actions{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
  .lb-form{padding:18px;display:flex;flex-direction:column;gap:12px}
  .lb-form label{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.4)}
  .lb-in{width:100%;background:#1a1a1e;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:10px 12px;font-size:13px;color:#fff;outline:0}
  .lb-in:focus{border-color:rgba(255,106,0,.55)}
  .lb-hint{font-size:11.5px;color:rgba(255,255,255,.4);line-height:1.6}
  .lb-msg{font-size:12px;min-height:16px}
  .lb-msg.err{color:#ff6b60}.lb-msg.ok{color:#5fd68a}
  .lb-seg{display:flex;gap:4px;background:#0d0d0f;border-radius:10px;padding:4px}
  .lb-seg button{flex:1;padding:8px;border-radius:7px;font-size:12px;font-weight:700;color:rgba(255,255,255,.55);background:none;border:0;cursor:pointer;display:flex;gap:6px;align-items:center;justify-content:center}
  .lb-seg button.on{background:#252529;color:#fff}
  @media(max-width:700px){.lb-detail{flex-direction:column}.lb-dposter{width:120px}.lb-search{width:140px}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const root = document.createElement('div'); root.id = 'libView';
  root.innerHTML = `
    <div class="lb-head">
      <div class="lb-title">${ICON.library} Library</div>
      <div class="lb-tabs" id="lbTabs">
        <button class="lb-tab on" data-t="all">All</button>
        <button class="lb-tab" data-t="movie">Movies</button>
        <button class="lb-tab" data-t="series">TV Series</button>
      </div>
      <div class="lb-search">${ICON.search}<input id="lbSearch" placeholder="Search titles"></div>
      <button class="lb-btn pri" id="lbAdd">${ICON.plus} Add to library</button>
      <button class="lb-x" id="lbClose" title="Close (Esc)">${ICON.close}</button>
    </div>
    <div class="lb-body" id="lbBody"></div>`;
  document.body.appendChild(root);
  const q = (id) => document.getElementById(id);

  let items = [], tab = 'all', filter = '', modal = null;
  const pic = (p) => !p ? '' : /^https?:/i.test(p) ? '/api/poster?url=' + encodeURIComponent(p) : p;
  const esc = (s) => escH(String(s ?? ''));
  const epCount = (it) => (it.seasons || []).reduce((n, s) => n + s.episodes.length, 0);
  const sorted = (arr) => [...arr].sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  const lastKey = 'libLast';
  const getLast = () => { try { return JSON.parse(localStorage.getItem(lastKey) || '{}'); } catch { return {}; } };

  async function api(url, method = 'GET', body) {
    const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')');
    return j;
  }

  const firstFile = (it) => it.seasons?.[0]?.episodes?.[0]?.path || it.files?.[0] || it.path;
  function card(it) {
    const frame = !it.poster && it.source === 'local' && firstFile(it);
    const sub = it.type === 'series' ? `${it.seasons.length} season${it.seasons.length > 1 ? 's' : ''} · ${epCount(it)} ep` : (it.files ? it.files.length + ' files' : 'Movie');
    return `<div class="lb-card" data-id="${it.id}">
      <div class="lb-poster">
        <div class="lb-ph">${ICON[it.type === 'series' ? 'tv' : 'movie']}</div>
        ${it.poster ? `<img loading="lazy" src="${esc(pic(it.poster))}" alt="" onerror="this.remove()">` : ''}
        ${frame ? `<img class="frame" loading="lazy" src="/thumb?path=${esc(encodeURIComponent(frame))}" alt="" onerror="this.remove()">` : ''}
        <span class="lb-badge">${ICON[it.type === 'series' ? 'tv' : 'movie']}${it.type === 'series' ? 'Series' : 'Movie'}</span>
        ${it.source === 'local' ? `<span class="lb-badge loc">${ICON.folder} Local</span>` : ''}
        <div class="lb-over"><div class="lb-play">${ICON.play}</div></div>
      </div>
      <div class="lb-name">${esc(it.title)}</div><div class="lb-sub">${esc(sub)}</div></div>`;
  }

  function render() {
    const f = filter.toLowerCase();
    const vis = items.filter((i) => !f || i.title.toLowerCase().includes(f));
    const movies = sorted(vis.filter((i) => i.type === 'movie')), series = sorted(vis.filter((i) => i.type === 'series'));
    const body = q('lbBody');
    if (!items.length) {
      body.innerHTML = `<div class="lb-empty">${ICON.library}Your library is empty.<br>Add a website link (a series, a movie or a whole category page) or a folder on your computer.<br><br><button class="lb-btn pri" onclick="Lib.openAdd()">${ICON.plus} Add to library</button></div>`; return;
    }
    if (!vis.length) { body.innerHTML = `<div class="lb-empty">${ICON.search}No titles match "${esc(filter)}".</div>`; return; }
    const recent = tab === 'all' && !f ? [...items].sort((a, b) => b.added - a.added).slice(0, 12) : [];
    const last = getLast(); const cont = tab === 'all' && !f && last.id ? items.find((i) => i.id === last.id) : null;
    const rowHtml = (icon, label, arr, goto) => arr.length ? `<div class="lb-row"><div class="lb-rowhead"><h2>${ICON[icon]} ${label} <small>${arr.length}</small></h2>${goto ? `<a data-goto="${goto}">Show all</a>` : ''}</div><div class="lb-scroll">${arr.map(card).join('')}</div></div>` : '';
    if (tab === 'all') {
      body.innerHTML = (cont ? rowHtml('play', 'Continue watching', [cont]) : '') + rowHtml('bookmark', 'Recently added', recent) + rowHtml('movie', 'Movies', movies, 'movie') + rowHtml('tv', 'TV Series', series, 'series');
    } else {
      const arr = tab === 'movie' ? movies : series;
      body.innerHTML = arr.length ? `<div class="lb-grid">${arr.map(card).join('')}</div>` : `<div class="lb-empty">${ICON[tab === 'movie' ? 'movie' : 'tv']}Nothing here yet.</div>`;
    }
  }

  async function reload() { try { items = (await api('/api/library')).items || []; } catch { items = []; } render(); }

  /* ── detail modal ── */
  function closeModal() { if (modal) { modal.remove(); modal = null; } }
  function openModal(html, small) {
    closeModal(); modal = document.createElement('div'); modal.className = 'lb-modal';
    modal.innerHTML = `<div class="lb-box${small ? ' sm' : ''}">${html}</div>`;
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) closeModal(); });
    document.body.appendChild(modal); return modal;
  }

  function openDetail(id, seasonIdx) {
    const it = items.find((i) => i.id === id); if (!it) return;
    const last = getLast(); const sIdx = seasonIdx ?? (last.id === id && last.s != null ? last.s : 0);
    let list = [];
    if (it.type === 'series') list = (it.seasons[sIdx] || it.seasons[0]).episodes.map((e, i) => ({ ...e, i, s: sIdx }));
    else list = (it.files || [it.url || it.path]).map((f, i) => ({ name: it.files ? decodeURIComponent(String(f).split(/[\\/]/).pop().replace(/\.[^.]+$/, '')) : it.title, [it.source === 'local' ? 'path' : 'url']: f, i, s: 0 }));
    const m = openModal(`
      <div class="lb-mhead"><span>${it.type === 'series' ? 'TV Series' : 'Movie'}</span><button class="lb-x" data-act="close">${ICON.close}</button></div>
      <div class="lb-detail">
        <div class="lb-dposter"><div class="lb-poster"><div class="lb-ph">${ICON[it.type === 'series' ? 'tv' : 'movie']}</div>${it.poster ? `<img src="${esc(pic(it.poster))}" alt="" onerror="this.remove()">` : ''}</div></div>
        <div class="lb-dinfo">
          <h1>${esc(it.title)}</h1>
          <div class="lb-meta">
            <span class="pill">${it.type === 'series' ? it.seasons.length + ' seasons' : 'Movie'}</span>
            ${it.type === 'series' ? `<span class="pill">${epCount(it)} episodes</span>` : ''}
            <span class="pill">${it.source === 'local' ? 'Local folder' : 'Web'}</span>
          </div>
          ${it.type === 'series' ? `<div class="lb-seasons">${it.seasons.map((s, i) => `<button class="lb-tab${i === sIdx ? ' on' : ''}" data-season="${i}">${esc(s.name)}</button>`).join('')}</div>` : ''}
          <div class="lb-eps">${list.map((e) => `<div class="lb-ep${last.id === id && last.s === e.s && last.e === e.i ? ' cur' : ''}" data-s="${e.s}" data-e="${e.i}"><span class="n">${e.i + 1}</span><span class="t">${esc(e.name)}</span>${ICON.play}</div>`).join('')}</div>
          <div class="lb-actions">
            <button class="lb-btn pri" data-act="playfirst">${ICON.play} ${it.type === 'series' ? (last.id === id ? 'Resume' : 'Play from start') : 'Play'}</button>
            <button class="lb-btn" data-act="refresh">${ICON.refresh} Refresh</button>
            <button class="lb-btn" data-act="remove">${ICON.trash} Remove</button>
          </div>
        </div>
      </div>`);
    m.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-act],[data-season],.lb-ep'); if (!t) return;
      if (t.dataset.season != null) return openDetail(id, +t.dataset.season);
      if (t.classList.contains('lb-ep')) return play(id, +t.dataset.s, +t.dataset.e);
      const act = t.dataset.act;
      if (act === 'close') closeModal();
      else if (act === 'playfirst') play(id, last.id === id && last.s != null ? last.s : sIdx, last.id === id && last.e != null ? last.e : 0);
      else if (act === 'remove') { if (confirm(`Remove "${it.title}" from the library?`)) { items = (await api('/api/library/' + id, 'DELETE')).items; closeModal(); render(); } }
      else if (act === 'refresh') { t.disabled = true; try { items = (await api(`/api/library/${id}/refresh`, 'POST')).items; openDetail(id, sIdx); render(); } catch (er) { showOSD(er.message, 'error'); t.disabled = false; } }
    });
  }

  /* ── playback: hands the file/URL to the existing player ── */
  function epAt(it, s, e) {
    if (it.type === 'series') return (it.seasons[s] || {}).episodes?.[e] || null;
    const f = it.files ? it.files[e] : (it.url || it.path);
    return f ? (it.source === 'local' ? { name: it.title, path: f } : { name: it.title, url: f }) : null;
  }
  function play(id, s = 0, e = 0) {
    const it = items.find((i) => i.id === id); const ep = it && epAt(it, s, e); if (!ep) return;
    closeModal(); close();
    localStorage.setItem(lastKey, JSON.stringify({ id, s, e }));
    const label = it.type === 'series' ? `${it.title} - ${ep.name}` : it.title;
    if (ep.path) playFile(ep.path, ep.path.split(/[\\/]/).pop());
    else { playUrl(ep.url); S.fileName = label; }
    $('topNow').innerHTML = `Now playing: <em class="text-white/50">${esc(label)}</em>`;
    S.libCtx = { id, s, e };
  }
  function playNext() {
    const c = S.libCtx; if (!c) return false;
    const it = items.find((i) => i.id === c.id); if (!it) return false;
    if (epAt(it, c.s, c.e + 1)) { showOSD('Next episode', 'next'); play(c.id, c.s, c.e + 1); return true; }
    if (it.type === 'series' && epAt(it, c.s + 1, 0)) { showOSD('Next season', 'next'); play(c.id, c.s + 1, 0); return true; }
    return false;
  }
  vid.addEventListener('ended', () => { if (S.libCtx && S.autoplay && S.duration - actualTime() < 2) setTimeout(playNext, 600); });

  /* ── add dialog ── */
  function openAdd() {
    let mode = 'web';
    const m = openModal(`
      <div class="lb-mhead"><span>Add to library</span><button class="lb-x" data-act="close">${ICON.close}</button></div>
      <div class="lb-form">
        <div class="lb-seg"><button data-mode="web" class="on">${ICON.globe} Website link</button><button data-mode="local">${ICON.folder} Local folder</button></div>
        <div id="lbWeb">
          <label>Page link</label>
          <input class="lb-in" id="lbUrl" placeholder="http://…/cn/some-series/   or a category page" autocomplete="off">
          <div class="lb-hint" style="margin-top:8px">Paste a series page (all seasons and episodes are added), a movie page, or a category page (every title on it is added).</div>
          <label style="display:block;margin-top:10px">Category pages to scan</label>
          <input class="lb-in" id="lbPages" type="number" min="1" max="20" value="1" style="width:90px">
        </div>
        <div id="lbLocal" style="display:none">
          <label>Folder path</label>
          <input class="lb-in" id="lbDir" placeholder="/home/you/Videos/Breaking Bad   or   /home/you/Movies" autocomplete="off">
          <label style="display:block;margin-top:10px">This folder contains</label>
          <select class="lb-in" id="lbKind"><option value="auto">Auto-detect (recommended)</option><option value="series">One TV series (Season 1, Season 2 …)</option><option value="movie">Movie / movies</option></select>
          <div class="lb-hint" style="margin-top:8px">Auto-detect: a folder with Season subfolders or S01E02 file names becomes a series. A folder holding many title folders adds each one separately. A poster.jpg / folder.jpg inside the folder is used as the cover.</div>
        </div>
        <div class="lb-msg" id="lbMsg"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px"><button class="lb-btn" data-act="close">Cancel</button><button class="lb-btn pri" id="lbGo">${ICON.bookmark} Add</button></div>
      </div>`, true);
    const msg = (t, c) => { const el = q('lbMsg'); el.textContent = t; el.className = 'lb-msg ' + (c || ''); };
    m.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act],[data-mode]'); if (!t) return;
      if (t.dataset.act === 'close') closeModal();
      if (t.dataset.mode) { mode = t.dataset.mode; m.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b === t)); q('lbWeb').style.display = mode === 'web' ? '' : 'none'; q('lbLocal').style.display = mode === 'local' ? '' : 'none'; msg(''); }
    });
    const go = async () => {
      const btn = q('lbGo'); btn.disabled = true; msg(mode === 'web' ? 'Reading page… this can take a moment for category pages' : 'Scanning folder…');
      try {
        const r = mode === 'web' ? await api('/api/library/web', 'POST', { url: q('lbUrl').value, pages: +q('lbPages').value || 1 })
                                  : await api('/api/library/local', 'POST', { dir: q('lbDir').value, type: q('lbKind').value });
        items = r.items; render(); msg(`Added ${r.added} title${r.added === 1 ? '' : 's'}`, 'ok');
        setTimeout(closeModal, 900);
      } catch (e) { msg(e.message, 'err'); btn.disabled = false; }
    };
    q('lbGo').onclick = go;
    m.querySelectorAll('input').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
    setTimeout(() => q('lbUrl').focus(), 30);
  }

  /* ── wiring ── */
  q('lbAdd').onclick = openAdd; q('lbClose').onclick = () => close();
  q('lbTabs').addEventListener('click', (e) => { const t = e.target.closest('.lb-tab'); if (!t) return; tab = t.dataset.t; q('lbTabs').querySelectorAll('.lb-tab').forEach((b) => b.classList.toggle('on', b === t)); render(); });
  q('lbSearch').addEventListener('input', (e) => { filter = e.target.value.trim(); render(); });
  q('lbBody').addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]'); if (g) { tab = g.dataset.goto; q('lbTabs').querySelectorAll('.lb-tab').forEach((b) => b.classList.toggle('on', b.dataset.t === tab)); return render(); }
    const c = e.target.closest('.lb-card'); if (c) openDetail(c.dataset.id);
  });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ''));
    if (e.key === 'Escape') { if (modal) { closeModal(); e.stopImmediatePropagation(); } else if (root.classList.contains('open')) { close(); e.stopImmediatePropagation(); } }
    else if (!typing && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'l') { toggle(); e.preventDefault(); }
  }, true);

  // The address keeps the chosen view (#library / #player), so a reload stays on it
  function mark(o) {
    q('btnLibrary').classList.toggle('on', o); q('btnPlayerView').classList.toggle('on', !o);
    const hash = o ? '#library' : '#player';
    if (location.hash !== hash) history.replaceState(null, '', hash);
  }
  function open() { root.classList.add('open'); mark(true); reload(); }
  function close() { root.classList.remove('open'); mark(false); closeModal(); }
  function toggle() { root.classList.contains('open') ? close() : open(); }
  const showFromAddress = () => (location.hash === '#player' ? close() : open()); // library is the default
  window.addEventListener('hashchange', showFromAddress);
  showFromAddress();
  return { open, close, toggle, openAdd, playNext };
})();
