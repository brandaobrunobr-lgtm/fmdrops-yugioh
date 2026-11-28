/* FMDrops Yugioh — Guia do jogo (#/guia e #/guia/ID).
 * Dicas gerais + caminho da história + uma página por duelista com dicas para vencer.
 * Textos em data/guia.json (os mesmos das páginas estáticas guia/*.html, geradas por
 * tools/build_pages.py). As dicas de cada duelista são calculadas do deck dele em
 * data/fm-data.json (segue o botão Mod 13 / Original). Mantenha a análise igual à do
 * build_pages.py (funções analyze/tips). */
(function () {
  "use strict";
  let F = null, G = null, loading = null;
  const $ = (s, el = document) => el.querySelector(s);
  const fmt = n => Number(n || 0).toLocaleString("pt-BR");
  const DECK = 40;                      // cartas no deck do oponente; cada uma sorteada do pool Deck (N/2048)
  // estrela que vence cada estrela (+500 ATK/DEF na batalha)
  const BEATS = { Sun: "Moon", Moon: "Venus", Venus: "Mercury", Mercury: "Sun",
    Mars: "Jupiter", Jupiter: "Saturn", Saturn: "Uranus", Uranus: "Pluto", Pluto: "Neptune", Neptune: "Mars" };
  const BEATEN_BY = {}; for (const [a, b] of Object.entries(BEATS)) BEATEN_BY[b] = a;

  let CAP_OF = {}, ORDER = [], KEY = new Set();
  function load() {
    if (G) return Promise.resolve(G);
    if (!loading) loading = fetch("data/guia.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
      j.capitulos.forEach((c, i) => c.ids.forEach(id => CAP_OF[id] = i));
      ORDER = j.capitulos.flatMap(c => c.ids);
      KEY = new Set(j.cartas_chave);
      return (G = j);
    });
    return loading;
  }
  const tName = t => F.TYPE_PT[t] || t;
  const sName = s => F.STAR_PT[s] || s;
  const verName = () => F.S.ver === "original" ? "jogo original" : "Mod 13";
  // troca os marcadores de link do guia.json pelos endereços do app
  const links = h => h.replace(/\{guia:(\d+)\}/g, "#/guia/$1").replace(/\{guia\}/g, "#/guia").replace(/\{app:([a-z\/0-9]+)\}/g, "#/$1")
    .replace(/\{campos\}/g, () => Object.entries(G.campos).map(([c, ts]) => `<b>${F.esc(F.CARD[c].n)}</b>: ${ts.map(tName).join(", ")}`).join("<br>"));
  const box = k => `<div class="note gd-alert" id="${k}"><b>${F.esc(G.quadros[k].titulo)}</b>${links(G.quadros[k].html)}</div>`;
  const boxesFor = id => Object.keys(G.quadros).filter(k => G.quadros[k].ids.includes(id)).map(box).join("");
  const worth = c => { const k = F.CARD[c]; return k.c === "monster" || k.c === "ritual" ? (k.a || 0) : KEY.has(+c) ? 3000 : 0; };

  // ---------- análise do deck de um duelista ----------
  const cache = {};
  function analyze(id) {
    const key = F.S.ver + ":" + id;
    if (cache[key]) return cache[key];
    const P = (F.D.pools[F.S.ver] || {})[id] || {};
    const deck = (P.Deck || []).filter(([c]) => F.CARD[c]);
    const mons = [], spells = [], types = {}, stars = {};
    let monW = 0, atkW = 0;
    for (const [cid, p] of deck) {
      const c = F.CARD[cid];
      if (c.c === "monster") {
        mons.push([cid, p]); monW += p; atkW += p * (c.a || 0);
        types[c.t] = (types[c.t] || 0) + p;
        (c.g || []).forEach(g => stars[g] = (stars[g] || 0) + p / (c.g.length || 1));
      } else spells.push([cid, p]);
    }
    const avg = monW ? atkW / monW : 0;
    const strong = mons.filter(([c]) => (F.CARD[c].a || 0) >= 1500).sort((a, b) => F.CARD[b[0]].a - F.CARD[a[0]].a || b[1] - a[1]);
    const strongShare = strong.reduce((s, x) => s + x[1], 0) / 2048;
    const typeList = Object.entries(types).sort((a, b) => b[1] - a[1]);
    const starList = Object.entries(stars).sort((a, b) => b[1] - a[1]);
    // estrela que vence a maior parte das estrelas dele
    const score = {}; for (const [s, w] of starList) { const b = BEATEN_BY[s]; if (b) score[b] = (score[b] || 0) + w; }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1]);
    const fields = spells.filter(([c]) => G.campos[c]);
    const P2 = k => (P[k] || []).filter(([c]) => F.CARD[c]);
    return (cache[key] = { P, deck, mons, spells, avg, strong, strongShare, typeList, starList, best, fields,
      monShare: monW / 2048, maxAtk: mons.reduce((m, [c]) => Math.max(m, F.CARD[c].a || 0), 0),
      pow: P2("SAPow"), tec: P2("SATec"), bcd: P2("BCD") });
  }
  // força relativa (1 a 5) pelo ATK médio esperado do deck, comparando os 39 duelistas
  function strength(id) {
    const all = F.D.duelists.map(d => analyze(d.id).avg).sort((a, b) => a - b);
    const v = analyze(id).avg, pos = all.indexOf(v) / Math.max(1, all.length - 1);
    return Math.max(1, Math.min(5, 1 + Math.floor(pos * 5)));
  }
  const starsHtml = n => `<span class="gd-str" aria-label="força ${n} de 5">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>`;
  const copies = p => { const v = DECK * p / 2048; return v >= 0.1 ? v.toFixed(1).replace(".", ",") : "<0,1"; };

  // ---------- dicas geradas ----------
  function tips(id) {
    const A = analyze(id), out = [];
    if (A.best.length) {
      const [s] = A.best[0], beaten = BEATS[s];
      out.push(`Escolha a estrela <b>${sName(s)}</b> nos seus monstros quando puder: ela vence <b>${sName(beaten)}</b>, a estrela mais comum no deck dele, e dá +500 de ATK/DEF na batalha.`);
    }
    if (A.typeList.length) {
      const top = A.typeList.slice(0, 2).map(([t, w]) => `${tName(t)} (${Math.round(w / 2048 * 100)}%)`).join(" e ");
      out.push(`O deck é de maioria ${top}.`);
    }
    A.fields.forEach(([c]) => out.push(`Usa o campo <b>${F.esc(F.CARD[c].n)}</b>, que fortalece ${G.campos[c].map(tName).join(", ")}. Se você tiver um campo, jogue o seu por cima do dele.`));
    if (A.maxAtk >= 2500) out.push(`Pode descer monstros de até <b>${fmt(A.maxAtk)} ATK</b>. Leve fusões ou equipamentos que passem desse valor, ou mágicas de remoção.`);
    else if (A.maxAtk) out.push(`O monstro mais forte dele tem <b>${fmt(A.maxAtk)} ATK</b>. Um monstro ou fusão acima disso já domina o duelo.`);
    if (A.strongShare < 0.15) out.push("Quase todo o deck é de monstros fracos: ataque rápido e com força para tirar rank S/A-POW.");
    if (A.monShare < 0.7) out.push(`Cerca de ${Math.round((1 - A.monShare) * 100)}% do deck são mágicas, equipamentos e armadilhas. Espere surpresas.`);
    return out;
  }

  // ---------- telas ----------
  const wait = () => { $("#app").innerHTML = `<div class="empty">Carregando o guia…</div>`; };
  const fail = () => { $("#app").innerHTML = `<div class="empty">Não foi possível carregar o guia.</div>`; };
  function viewGuide() {
    if (!G) { wait(); load().then(() => { if (F.route().name === "guia" && !F.route().arg) viewGuide(); }).catch(fail); return; }
    $("#app").innerHTML = `
      <section class="hero"><div><h1>Guia do jogo</h1>
        <p class="muted">Detonado do Yu-Gi-Oh! Forbidden Memories (${verName()}): o caminho da história e dicas para passar de cada duelista.</p></div></section>

      <h2>Dicas gerais</h2>
      <div class="cols3 gd-tips">${G.gerais.map(g => `<div class="panel"><h3>${F.esc(g.t)}</h3>${links(g.html)}</div>`).join("")}</div>

      <h2 style="margin-top:22px">Caminho da história</h2>
      <p class="small muted">A força (★) compara o ATK médio do deck de cada duelista com o dos outros 39, no ${verName()}. Clique num duelista para ver as dicas.</p>
      ${G.capitulos.map((c, i) => `<section class="gd-cap"><h3><span class="gd-n">${i + 1}</span> ${F.esc(c.t)}</h3>
        <p class="muted">${c.txt}</p>
        <div class="dgrid">${c.ids.filter(id => F.DUEL[id]).map(id => `<a class="dtile" href="#/guia/${id}">${avatar(id)}<b>${F.esc(F.DUEL[id].n)}</b><span>${starsHtml(strength(id))}</span></a>`).join("")}</div>
        ${(c.quadros || []).map(box).join("")}</section>`).join("")}`;
  }

  function avatar(id, size) {
    const d = F.DUEL[id];
    return `<span class="av"${size ? ` style="width:${size}px"` : ""}><img src="img/duelists/${d.k}.jpg" alt="" loading="lazy"${size ? ` style="width:${size}px;height:${size}px"` : ""}>${d.b ? `<em>${F.esc(d.b)}</em>` : ""}</span>`;
  }
  const mini = cid => `<a class="gd-card" href="#/carta/${cid}" title="${F.esc(F.CARD[cid].n)}"><img class="thumb" src="${F.img(cid)}" alt="" loading="lazy"><span><b>${F.esc(F.CARD[cid].n)}</b>${F.CARD[cid].c === "monster" ? `<em>ATK ${fmt(F.CARD[cid].a)} / DEF ${fmt(F.CARD[cid].d)}</em>` : `<em>${F.esc(F.CAT_PT[F.CARD[cid].c] || "")}</em>`}</span></a>`;

  function viewGuideDuelist(arg) {
    const id = +arg, d = F.DUEL[id];
    if (!d) return viewGuide();
    if (!G) { wait(); load().then(() => { if (F.route().name === "guia" && +F.route().arg === id) viewGuideDuelist(arg); }).catch(fail); return; }
    const A = analyze(id), ci = CAP_OF[id], pos = ORDER.indexOf(id), CAP = G.capitulos;
    const prev = ORDER[pos - 1], next = ORDER[pos + 1];
    const owned = F.S.owned;
    const dropRow = (list, label, cls) => {
      const top = list.slice().sort((a, b) => worth(b[0]) - worth(a[0]) || b[1] - a[1]).slice(0, 6);
      if (!top.length) return "";
      const have = list.filter(([c]) => owned.has(c)).length;
      return `<div class="panel"><h3><span class="rank ${cls}">${label}</span> <span class="small muted">você tem ${have} de ${list.length}</span></h3>
        <div class="gd-list">${top.map(([c, p]) => `<div class="gd-li${owned.has(c) ? " gd-have" : ""}">${mini(c)}<span class="pct">${(p / 2048 * 100).toFixed(1).replace(".", ",")}%</span></div>`).join("")}</div></div>`;
    };
    const danger = A.spells.filter(([c]) => G.perigos[c] || F.CARD[c].c === "trap" || F.CARD[c].c === "equip")
      .sort((a, b) => b[1] - a[1]).slice(0, 8);
    $("#app").innerHTML = `
      <a class="back" href="#/guia">← Guia do jogo</a>
      <section class="hero"><div class="row">${avatar(id, 84)}<div><h1>Como vencer ${F.esc(d.n)}</h1>
        <p class="muted">${ci != null ? `Capítulo ${ci + 1}: ${F.esc(CAP[ci].t)} · ` : ""}${verName()} · força ${starsHtml(strength(id))}</p></div></div>
        <div class="kpis"><div class="kpi"><b>${fmt(Math.round(A.avg))}</b><span>ATK médio dos monstros</span></div>
          <div class="kpi"><b>${fmt(A.maxAtk)}</b><span>ATK mais alto</span></div>
          <div class="kpi"><b>${Math.round(A.monShare * 100)}%</b><span>do deck são monstros</span></div></div></section>

      ${boxesFor(id)}
      <div class="note"><b>Dicas</b><ul class="gd-ul">${tips(id).map(t => `<li>${t}</li>`).join("")}</ul>
        ${ci != null ? `<p class="small muted" style="margin:6px 0 0">${CAP[ci].txt}</p>` : ""}</div>

      <div class="cols3">
        <div class="panel"><h3>Monstros mais fortes do deck</h3>
          ${A.strong.length ? `<div class="gd-list">${A.strong.slice(0, 8).map(([c, p]) => `<div class="gd-li">${mini(c)}<span class="small muted" title="cópias esperadas num deck de 40">~${copies(p)}×</span></div>`).join("")}</div>`
            : `<p class="muted">Nenhum monstro com 1.500 de ATK ou mais.</p>`}</div>
        <div class="panel"><h3>Cuidado com</h3>
          ${danger.length ? `<div class="gd-list">${danger.map(([c, p]) => `<div class="gd-li gd-col">${mini(c)}<p class="small">${G.perigos[c] || (F.CARD[c].c === "trap" ? G.armadilha : G.equipamento)} <span class="muted">(~${copies(p)}× no deck)</span></p></div>`).join("")}</div>`
            : `<p class="muted">Ele quase não usa mágicas nem armadilhas perigosas.</p>`}</div>
        <div class="panel"><h3>Tipos e estrelas do deck</h3>
          <p class="small"><b>Tipos:</b> ${A.typeList.slice(0, 5).map(([t, w]) => `${tName(t)} ${Math.round(w / 2048 * 100)}%`).join(" · ")}</p>
          <p class="small"><b>Estrelas:</b> ${A.starList.slice(0, 5).map(([s, w]) => `${sName(s)} ${Math.round(w / 2048 * 100)}%`).join(" · ")}</p>
          ${A.best.length ? `<p class="small">Melhor estrela para os seus monstros: <b>${A.best.slice(0, 2).map(([s]) => sName(s)).join(" ou ")}</b>.</p>` : ""}</div>
      </div>

      <h2 style="margin-top:22px">Vale farmar?</h2>
      <p class="small muted">As cartas mais fortes que ele dropa em cada rank, com a chance de cada uma. As que você já tem na coleção aparecem com ✓. A lista completa está em <a href="#/duelista/${id}">${F.esc(d.n)} · drops</a>.</p>
      <div class="cols3">${dropRow(A.pow, "S/A-POW", "pow")}${dropRow(A.tec, "S/A-TEC", "tec")}${dropRow(A.bcd, "B/C/D", "bcd")}</div>

      <div class="row gd-nav">
        ${prev ? `<a class="btn" href="#/guia/${prev}">← ${F.esc(F.DUEL[prev].n)}</a>` : ""}
        <span style="flex:1"></span>
        ${next ? `<a class="btn" href="#/guia/${next}">${F.esc(F.DUEL[next].n)} →</a>` : ""}
      </div>`;
  }

  window.FMGuia = {
    init() {
      F = window.FMD;
      F.EXTRA_VIEWS.guia = arg => arg ? viewGuideDuelist(arg) : viewGuide();
    }
  };
})();
