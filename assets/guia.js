/* FMDrops Yugioh — Guia do jogo (#/guia e #/guia/ID).
 * Dicas gerais + caminho da história + uma página por duelista com dicas para vencer.
 * As dicas de cada duelista são calculadas a partir do deck dele em data/fm-data.json
 * (segue o botão Mod 13 / Original): monstros mais fortes, tipos, estrelas guardiãs,
 * mágicas/armadilhas perigosas, campos e o que vale farmar. */
(function () {
  "use strict";
  let F = null;
  const $ = (s, el = document) => el.querySelector(s);
  const fmt = n => Number(n || 0).toLocaleString("pt-BR");
  const DECK = 40;                      // cartas no deck do oponente; cada uma sorteada do pool Deck (N/2048)

  // ---------- caminho da história (ids = data/fm-data.json → duelists) ----------
  const CAP = [
    { t: "Prólogo: Egito antigo", ids: [1, 2, 3, 4, 5, 6, 7, 8],
      txt: "O começo da história. Os decks são fracos e o seu deck inicial dá conta. Aproveite para aprender a fazer fusões e a escolher a estrela guardiã. Heishin, no fim do prólogo, é bem mais forte que os outros." },
    { t: "O torneio no presente", ids: [9, 10, 11, 12, 13, 14, 15, 16, 17],
      txt: "Você enfrenta os duelistas do torneio em sequência, e o nível sobe muito perto de Pegasus, Isis e Kaiba. Os duelistas vencidos ficam no Duelo Livre: se travar, volte e farme cartas melhores antes de seguir." },
    { t: "De volta ao Egito", ids: [18, 19, 20],
      txt: "De volta ao passado, com oponentes já bem mais fortes que no prólogo. É uma boa hora para reforçar o deck com os drops do torneio." },
    { t: "Os santuários dos magos", ids: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32],
      txt: "Cada santuário tem um Mago e um Alto Mago. Muitos deles jogam com um campo que fortalece os próprios monstros, então confira na página de cada um qual campo ele usa e quais tipos ficam mais fortes. No meio dos santuários acontece o resgate da Teana, a única chance de duelar com o Seto 2nd (veja o quadro abaixo)." },
    { t: "A reta final", ids: [33, 34, 35, 36, 37, 38],
      txt: "Os decks mais fortes do jogo, cheios de monstros de 2.500 ATK ou mais. Chegue aqui com fusões fortes, equipamentos e mágicas de remoção." },
    { t: "Extra", ids: [39],
      txt: "Duelista extra, fora da história principal." }
  ];
  // como não perder o Seto 2nd (fonte: guias da comunidade — Yugipedia, Yu-Gi-Oh! Wiki, TV Tropes)
  const SETO2 = `<div class="note gd-alert" id="seto2"><b>Como duelar contra o Seto 2nd</b>
    <p>O Seto 2nd aparece uma vez só na história, e muita gente perde esse duelo sem saber.</p>
    <ol class="gd-ul">
      <li>Vença <b>2 dos 5 Altos Magos</b> (Secmeton, Anubisius, Atenza, Martis e Kepura). <b>Não vença todos ainda.</b></li>
      <li>Volte à arena de duelos. O <b>Jono</b> avisa que os magos levaram a <b>Teana</b> e leva você até o santuário onde ela está.</li>
      <li>Vença o <b>Labyrinth Mage</b> e atravesse o labirinto pelo caminho <b>direita, direita, esquerda, direita</b>. Errar uma curva faz você duelar de novo contra outro Labyrinth Mage (<a href="#/guia/31">veja o quadro do labirinto</a>).</li>
      <li>No fim do labirinto o <b>Seto 2nd</b> espera você. Ao vencê-lo, a Teana é libertada e ele também fica liberado no Duelo Livre.</li>
    </ol>
    <p class="small"><b>Atenção:</b> se você vencer os 5 Altos Magos antes de resgatar a Teana, o resgate pula direto para o final da história, sem o Seto 2nd. Aí ele só fica disponível no Duelo Livre depois de terminar o jogo e recomeçar a história.</p>
    <p class="small muted" style="margin:0">Segundo guias da comunidade; o Mod 13 não muda a história.</p></div>`;
  const LAB = `<div class="note gd-alert" id="labirinto"><b>Como passar do labirinto do Labyrinth Mage</b>
    <p>Depois do primeiro duelo contra o Labyrinth Mage, o labirinto pede que você escolha o caminho em cada bifurcação. Cada curva errada leva a <b>mais um duelo contra o Labyrinth Mage</b>, e é por isso que parece que o jogo "volta para o duelo".</p>
    <p class="gd-path">➡️ direita &nbsp;→&nbsp; ➡️ direita &nbsp;→&nbsp; ⬅️ esquerda &nbsp;→&nbsp; ➡️ direita</p>
    <p>Seguindo essa ordem, você enfrenta o Labyrinth Mage <b>uma vez só</b> e chega até o Seto 2nd e a Teana.</p>
    <p class="small"><b>Para vencer o Labyrinth Mage:</b> o deck dele tem muitas armadilhas (Acid Trap Hole, Reverse Trap, Fake Trap), monstros de DEF alta e até <b>Gate Guardian</b> (3.750 ATK). Se ele tiver carta virada na fila de mágicas, ataque primeiro com um monstro mais fraco para gastar a armadilha. Veja a página dele no guia para as outras dicas.</p>
    <p class="small muted" style="margin:0">Caminho segundo guias da comunidade (Yu-Gi-Oh! Wiki).</p></div>`;
  const LAB_IDS = new Set([31, 32]);
  const SETO2_IDS = new Set([22, 24, 26, 28, 30, 31, 32]);   // Altos Magos, Labyrinth Mage e o próprio Seto 2nd
  const CAP_OF = {}; CAP.forEach((c, i) => c.ids.forEach(id => CAP_OF[id] = i));
  const ORDER = CAP.flatMap(c => c.ids);

  // ---------- regras do jogo usadas nas dicas ----------
  // estrela que vence cada estrela (+500 ATK/DEF na batalha)
  const BEATS = { Sun: "Moon", Moon: "Venus", Venus: "Mercury", Mercury: "Sun",
    Mars: "Jupiter", Jupiter: "Saturn", Saturn: "Uranus", Uranus: "Pluto", Pluto: "Neptune", Neptune: "Mars" };
  const BEATEN_BY = {}; for (const [a, b] of Object.entries(BEATS)) BEATEN_BY[b] = a;
  const FIELDS = { 330: ["Insect", "Beast", "Plant", "Beast-Warrior"], 331: ["Zombie", "Dinosaur", "Rock"],
    332: ["Dragon", "Winged Beast", "Thunder"], 333: ["Warrior", "Beast-Warrior"], 334: ["Aqua", "Sea Serpent", "Fish"],
    335: ["Fiend", "Spellcaster"] };
  const DANGER = {
    337: "destrói todos os seus monstros. Não coloque todos os monstros fortes no campo de uma vez.",
    336: "destrói todos os monstros do campo, dos dois lados.",
    661: "destrói os seus monstros de ATK alto. Guarde um monstro forte na mão como reserva.",
    348: "impede você de atacar por alguns turnos. Fique com monstros em defesa até passar.",
    672: "destrói as suas mágicas e armadilhas viradas no campo.",
    320: "coloca o seu monstro em posição de ataque, mesmo se estiver em defesa.",
    329: "enfraquece os seus dragões. Se ele tiver essa carta, não dependa só de dragões.",
    350: "vira os seus monstros para cima, revelando o que estava em defesa.",
    343: "tira pontos de vida direto.", 344: "tira pontos de vida direto.", 345: "tira pontos de vida direto.",
    346: "tira pontos de vida direto.", 347: "tira pontos de vida direto.",
    342: "recupera pontos de vida dele, o que deixa o duelo mais longo."
  };
  // valor de uma carta para o farm: ATK dos monstros; mágicas de remoção/equipamento forte contam como 3.000
  const KEY_SPELLS = new Set([337, 336, 661, 672, 348, 657, 685, 686]);
  const worth = c => { const k = F.CARD[c]; return k.c === "monster" || k.c === "ritual" ? (k.a || 0) : KEY_SPELLS.has(+c) ? 3000 : 0; };
  const trapTip = "armadilha que reage ao seu ataque. Se ele tiver uma carta virada na fila de mágicas, ataque primeiro com o monstro mais fraco.";
  const equipTip = "equipamento que aumenta o ATK dos monstros dele.";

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
    const fields = spells.filter(([c]) => FIELDS[c]);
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
  const copies = p => { const v = DECK * p / 2048; return v >= 0.95 ? v.toFixed(1).replace(".", ",") : v >= 0.1 ? v.toFixed(1).replace(".", ",") : "<0,1"; };
  const tName = t => F.TYPE_PT[t] || t;
  const sName = s => F.STAR_PT[s] || s;
  const verName = () => F.S.ver === "original" ? "jogo original" : "Mod 13";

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
    if (A.fields.length) {
      A.fields.forEach(([c]) => out.push(`Usa o campo <b>${F.esc(F.CARD[c].n)}</b>, que fortalece ${FIELDS[c].map(tName).join(", ")}. Se você tiver um campo, jogue o seu por cima do dele.`));
    }
    if (A.maxAtk >= 2500) out.push(`Pode descer monstros de até <b>${fmt(A.maxAtk)} ATK</b>. Leve fusões ou equipamentos que passem desse valor, ou mágicas de remoção.`);
    else if (A.maxAtk) out.push(`O monstro mais forte dele tem <b>${fmt(A.maxAtk)} ATK</b>. Um monstro ou fusão acima disso já domina o duelo.`);
    if (A.strongShare < 0.15) out.push("Quase todo o deck é de monstros fracos: ataque rápido e com força para tirar rank S/A-POW.");
    if (A.monShare < 0.7) out.push(`Cerca de ${Math.round((1 - A.monShare) * 100)}% do deck são mágicas, equipamentos e armadilhas. Espere surpresas.`);
    return out;
  }

  // ---------- telas ----------
  function hasDeck() { return Object.keys((F.D.pools[F.S.ver] || {})).length > 0; }

  function viewGuide() {
    const app = $("#app");
    if (!hasDeck()) { app.innerHTML = `<div class="empty">Sem dados para esta versão.</div>`; return; }
    app.innerHTML = `
      <section class="hero"><div><h1>Guia do jogo</h1>
        <p class="muted">Detonado do Yu-Gi-Oh! Forbidden Memories (${verName()}): o caminho da história e dicas para passar de cada duelista.</p></div></section>

      <h2>Dicas gerais</h2>
      <div class="cols3 gd-tips">
        <div class="panel"><h3>Fusões</h3><p>Juntar duas cartas da mão (ou da mão com o campo) cria um monstro mais forte. Fusão é a forma mais rápida de ter ATK alto no começo. Veja as combinações em <a href="#/fusoes">Fusões</a>; ali o filtro "posso fazer" mostra as que a sua coleção já permite.</p></div>
        <div class="panel"><h3>Estrelas guardiãs</h3><p>Cada monstro escolhe 1 de 2 estrelas ao entrar. Se a sua vence a do oponente, ganha +500 de ATK/DEF na batalha.</p>
          <p class="small"><b>Sol</b> → Lua → Vênus → Mercúrio → Sol<br><b>Marte</b> → Júpiter → Saturno → Urano → Plutão → Netuno → Marte</p>
          <p class="small muted">A seta significa "vence". Na página de cada duelista o guia diz qual estrela escolher.</p></div>
        <div class="panel"><h3>Campos</h3><p>As mágicas de campo fortalecem alguns tipos de monstro:</p>
          <p class="small">${Object.entries(FIELDS).map(([c, ts]) => `<b>${F.esc(F.CARD[c].n)}</b>: ${ts.map(tName).join(", ")}`).join("<br>")}</p>
          <p class="small muted">Um campo novo substitui o anterior. Use isso contra quem joga com campo.</p></div>
        <div class="panel"><h3>Ranks e drops</h3><p>Ao vencer, você ganha 1 carta sorteada do pool do seu rank: <span class="rank pow">S/A-POW</span> vencendo rápido e no ataque, <span class="rank tec">S/A-TEC</span> vencendo com mágicas, armadilhas e defesa, <span class="rank bcd">B/C/D</span> nos ranks baixos.</p>
          <p class="small muted">Cada duelista tem a lista do que dropa em cada rank em <a href="#/duelistas">Duelistas</a>.</p></div>
        <div class="panel"><h3>Starchips e senhas</h3><p>Cada vitória dá starchips. Com eles você compra cartas pela senha na loja do jogo. A página de cada carta mostra a senha e quanto custa.</p></div>
        <div class="panel"><h3>Travou num duelista?</h3><p>Volte ao Duelo Livre e farme os duelistas que já venceu. O <a href="#/farm">Farm</a> mostra onde é mais fácil conseguir as cartas que você quer. Monte o deck com os monstros mais fortes e as melhores fusões, e deixe de fora os fracos que não fundem com nada.</p></div>
      </div>

      <h2 style="margin-top:22px">Caminho da história</h2>
      <p class="small muted">A força (★) compara o ATK médio do deck de cada duelista com o dos outros 39, no ${verName()}. Clique num duelista para ver as dicas.</p>
      ${CAP.map((c, i) => `<section class="gd-cap"><h3><span class="gd-n">${i + 1}</span> ${F.esc(c.t)}</h3>
        <p class="muted">${c.txt}</p>
        <div class="dgrid">${c.ids.filter(id => F.DUEL[id]).map(id => `<a class="dtile" href="#/guia/${id}">${avatar(id)}<b>${F.esc(F.DUEL[id].n)}</b><span>${starsHtml(strength(id))}</span></a>`).join("")}</div>
        ${c.ids.includes(32) ? SETO2 + LAB : ""}</section>`).join("")}`;
  }

  function avatar(id, size) {
    const d = F.DUEL[id];
    return `<span class="av"${size ? ` style="width:${size}px"` : ""}><img src="img/duelists/${d.k}.jpg" alt="" loading="lazy"${size ? ` style="width:${size}px;height:${size}px"` : ""}>${d.b ? `<em>${F.esc(d.b)}</em>` : ""}</span>`;
  }
  const mini = cid => `<a class="gd-card" href="#/carta/${cid}" title="${F.esc(F.CARD[cid].n)}"><img class="thumb" src="${F.img(cid)}" alt="" loading="lazy"><span><b>${F.esc(F.CARD[cid].n)}</b>${F.CARD[cid].c === "monster" ? `<em>ATK ${fmt(F.CARD[cid].a)} / DEF ${fmt(F.CARD[cid].d)}</em>` : `<em>${F.esc(F.CAT_PT[F.CARD[cid].c] || "")}</em>`}</span></a>`;

  function viewGuideDuelist(arg) {
    const id = +arg, d = F.DUEL[id];
    if (!d) return viewGuide();
    const A = analyze(id), ci = CAP_OF[id], pos = ORDER.indexOf(id);
    const prev = ORDER[pos - 1], next = ORDER[pos + 1];
    const owned = F.S.owned;
    const dropRow = (list, label, cls) => {
      const top = list.slice().sort((a, b) => worth(b[0]) - worth(a[0]) || b[1] - a[1]).slice(0, 6);
      if (!top.length) return "";
      const have = list.filter(([c]) => owned.has(c)).length;
      return `<div class="panel"><h3><span class="rank ${cls}">${label}</span> <span class="small muted">você tem ${have} de ${list.length}</span></h3>
        <div class="gd-list">${top.map(([c, p]) => `<div class="gd-li${owned.has(c) ? " gd-have" : ""}">${mini(c)}<span class="pct">${(p / 2048 * 100).toFixed(1).replace(".", ",")}%</span></div>`).join("")}</div></div>`;
    };
    const danger = A.spells.filter(([c]) => DANGER[c] || F.CARD[c].c === "trap" || F.CARD[c].c === "equip")
      .sort((a, b) => b[1] - a[1]).slice(0, 8);
    $("#app").innerHTML = `
      <a class="back" href="#/guia">← Guia do jogo</a>
      <section class="hero"><div class="row">${avatar(id, 84)}<div><h1>Como vencer ${F.esc(d.n)}</h1>
        <p class="muted">${ci != null ? `Capítulo ${ci + 1}: ${F.esc(CAP[ci].t)} · ` : ""}${verName()} · força ${starsHtml(strength(id))}</p></div></div>
        <div class="kpis"><div class="kpi"><b>${fmt(Math.round(A.avg))}</b><span>ATK médio dos monstros</span></div>
          <div class="kpi"><b>${fmt(A.maxAtk)}</b><span>ATK mais alto</span></div>
          <div class="kpi"><b>${Math.round(A.monShare * 100)}%</b><span>do deck são monstros</span></div></div></section>

      ${SETO2_IDS.has(id) ? SETO2 : ""}${LAB_IDS.has(id) ? LAB : ""}
      <div class="note"><b>Dicas</b><ul class="gd-ul">${tips(id).map(t => `<li>${t}</li>`).join("")}</ul>
        ${ci != null ? `<p class="small muted" style="margin:6px 0 0">${CAP[ci].txt}</p>` : ""}</div>

      <div class="cols3">
        <div class="panel"><h3>Monstros mais fortes do deck</h3>
          ${A.strong.length ? `<div class="gd-list">${A.strong.slice(0, 8).map(([c, p]) => `<div class="gd-li">${mini(c)}<span class="small muted" title="cópias esperadas num deck de 40">~${copies(p)}×</span></div>`).join("")}</div>`
            : `<p class="muted">Nenhum monstro com 1.500 de ATK ou mais.</p>`}</div>
        <div class="panel"><h3>Cuidado com</h3>
          ${danger.length ? `<div class="gd-list">${danger.map(([c, p]) => `<div class="gd-li gd-col">${mini(c)}<p class="small">${DANGER[c] || (F.CARD[c].c === "trap" ? trapTip : equipTip)} <span class="muted">(~${copies(p)}× no deck)</span></p></div>`).join("")}</div>`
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
