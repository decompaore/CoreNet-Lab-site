/* =====================================================================
 * CoreNet Lab — fiche.js
 * Fiche imprimable d'un workflow (HTML autonome, à enregistrer en PDF) :
 * en-tête, variantes, topologie, diagramme de séquence complet, puis
 * chaque étape avec son interface, sa pile et ses paramètres décodés.
 * Sans DOM : utilisé par l'application (bouton « Fiche PDF ») et par
 * outils/fiches-pdf.js (recueil de tous les workflows).
 *   CNLFiche.trace(wf, SIM, choix)        → étapes avec les variantes choisies
 *   CNLFiche.section(wf, steps, opts)     → fiche d'un workflow (fragment HTML)
 *   CNLFiche.documentHTML(titre, sections, opts) → document complet
 *   CNLFiche.html(wf, steps, opts)        → document d'un seul workflow
 *   CNLFiche.schema(wf, steps, opts)      → schéma seul (topologie + séquence), en paysage
 * opts : { SIM, couleur(proto), choix: { groupe: option }, notes, edition, sommaire }
 * ===================================================================== */
(function (global) {
  'use strict';
  const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const fmt = (n, d) => Number(n).toFixed(d).replace('.', ',');
  const DUREE_PROTO = { RR: 12, RRC: 12, VOICE: 0, GTPU: 0, INTERNAL: 2 };
  const GENS = { '2G': '2G — GSM / GPRS', '3G': '3G — UMTS R4', '4G': '4G — EPC / IMS', '5G': '5G — 5GC SBA', ICX: 'Interconnexion (Master / Ingénieur)' };

  // Même règle que l'application : la variante choisie remplace les champs, { omit: true } retire l'étape
  function trace(wf, SIM, choix) {
    const groupes = Object.keys(SIM.variantes || {});
    const opts = groupes.map((g) => (choix && choix[g]) || SIM.variantes[g].defaut);
    return JSON.parse(JSON.stringify(wf.steps)).map((s) => {
      if (!s.variants) return s;
      const o = opts.find((x) => s.variants[x]);
      const r = o ? Object.assign({}, s, s.variants[o]) : s;
      delete r.variants;
      return r;
    }).filter((s) => !s.omit);
  }
  const groupesDe = (wf, SIM) => Object.keys(SIM.variantes || {}).filter((g) => wf.steps.some((s) => s.variants && SIM.variantes[g].options.some((o) => s.variants[o])));
  function horodatage(steps) {
    let t = 0;
    return steps.map((s) => { t += typeof s.dt === 'number' && s.dt >= 0 ? s.dt : (DUREE_PROTO[s.proto] != null ? DUREE_PROTO[s.proto] : 5); return t; });
  }

  /* ---------------- Topologie ---------------- */
  function topologie(wf, steps, SIM) {
    const t = SIM.topologies[wf.topo];
    if (!t) return '';
    const utilises = new Set(wf.nodes.concat(...steps.map((s) => [s.from, s.to].concat(s.path || []))));
    const pts = Object.entries(t.nodes).filter(([id]) => utilises.has(id)).map(([, n]) => n);
    const x0 = Math.min(...pts.map((n) => n.x)) - 70, x1 = Math.max(...pts.map((n) => n.x)) + 70;
    const ptsY = t.zones ? Object.values(t.nodes) : pts;
    const y0 = Math.min(...ptsY.map((n) => n.y)) - 40, y1 = Math.max(...ptsY.map((n) => n.y)) + 40 + (t.zones ? 18 : 0);
    const dim = (id) => !utilises.has(id);
    let h = `<svg class="topo" viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" xmlns="http://www.w3.org/2000/svg">`;
    (t.zones || []).forEach((z) => {
      const zx0 = Math.max(z.x0, x0 + 4), zx1 = Math.min(z.x1, x1 - 4);
      if (zx1 - zx0 < 40) return;
      h += `<rect class="zone" x="${zx0}" y="${y0 + 4}" width="${zx1 - zx0}" height="${y1 - y0 - 8}" rx="10"/><text class="zone-t" x="${zx0 + 10}" y="${y1 - 12}">${esc(z.label)}</text>`;
    });
    t.links.forEach((l) => {
      const A = t.nodes[l.a], B = t.nodes[l.b];
      if (!A || !B) return;
      if (dim(l.a) || dim(l.b)) return;   // fiche imprimée : seulement les nœuds du workflow
      const d = '';
      h += `<line class="lien${d}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/><text class="lien-t${d}" x="${(A.x + B.x) / 2}" y="${(A.y + B.y) / 2 - 5}">${esc(l.etiquette || l.iface)}</text>`;
    });
    Object.entries(t.nodes).forEach(([id, n]) => {
      if (dim(id)) return;
      const d = '';
      h += `<g class="noeud${d}" transform="translate(${n.x},${n.y})"><rect x="-52" y="-22" width="104" height="44" rx="8"/><text class="n1" y="-3">${esc(n.label)}</text><text class="n2" y="12">${esc(n.sub)}</text></g>`;
    });
    return h + '</svg>';
  }

  /* ---------------- Diagramme de séquence (par blocs, pour la pagination) ---------------- */
  const BLOC = 26, ROW = 30, HEAD = 40, COLW = 112;
  // bloc : étapes par bloc (un bloc ne se coupe pas d'une page à l'autre) ; premier : taille du premier bloc
  function sequence(wf, steps, SIM, couleur, bloc, premier) {
    const BLOC_N = bloc || BLOC;
    const bornes = [];
    for (let b = 0; b < steps.length; b = bornes[bornes.length - 1][1]) bornes.push([b, Math.min(steps.length, b + (b === 0 && premier ? premier : BLOC_N))]);
    const t = SIM.topologies[wf.topo] || { nodes: {} };
    const cols = wf.nodes.slice();
    steps.forEach((s) => [s.from, s.to].forEach((n) => { if (!cols.includes(n)) cols.push(n); }));
    const W = cols.length * COLW;
    const x = (id) => cols.indexOf(id) * COLW + COLW / 2;
    const lab = (id) => (t.nodes[id] ? t.nodes[id].label : id);
    let out = '';
    for (const [b, fin] of bornes) {
      const part = steps.slice(b, fin);
      const H = HEAD + part.length * ROW + 10;
      let h = `<svg class="seq" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="max-width:${Math.max(W, 560)}px">`;
      cols.forEach((id) => {
        const cx = x(id), w = COLW - 10;
        h += `<line class="vie" x1="${cx}" y1="${HEAD - 4}" x2="${cx}" y2="${H}"/><rect class="col" x="${cx - w / 2}" y="4" width="${w}" height="28" rx="6"/><text class="col-t" x="${cx}" y="22">${esc(lab(id))}</text>`;
      });
      part.forEach((s, k) => {
        const i = b + k, y = HEAD + k * ROW + 20, c = couleur(s.proto);
        const xa = x(s.from), xb = x(s.to);
        const gauche = Math.min(xa, xb);
        const place = Math.max(60, W - gauche - 10);
        const max = Math.floor(place / 6.2);
        let txt = `${i + 1}. ${s.msg}`;
        if (txt.length > max) txt = txt.slice(0, max - 1) + '…';
        if (s.from === s.to) {
          h += `<path d="M${xa} ${y - 6} h22 v12 h-22" fill="none" stroke="${c}" stroke-width="1.6"/><text class="msg" x="${xa + 28}" y="${y + 2}" fill="${c}">${esc(txt)}</text>`;
        } else {
          const dir = xb > xa ? -1 : 1;
          h += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" stroke="${c}" stroke-width="1.8"/>` +
            `<path d="M${xb} ${y} l${dir * 8} -4 v8 z" fill="${c}"/>` +
            `<text class="msg" x="${gauche + 4}" y="${y - 5}" fill="${c}">${esc(txt)}</text>`;
        }
      });
      out += h + '</svg>';
    }
    return out;
  }

  /* ---------------- Détail des étapes ---------------- */
  function arbre(obj) {
    return '<table class="params">' + Object.entries(obj).map(([k, v]) => isObj(v)
      ? `<tr><td class="k grp" colspan="2">${esc(k)}</td></tr><tr><td class="ind"></td><td>${arbre(v)}</td></tr>`
      : `<tr><td class="k">${esc(k)}</td><td class="v">${esc(Array.isArray(v) ? v.join(', ') : v)}</td></tr>`).join('') + '</table>';
  }
  function etapes(wf, steps, SIM, couleur, notes) {
    const t = SIM.topologies[wf.topo] || { nodes: {} };
    const lab = (id) => (t.nodes[id] ? t.nodes[id].label : id);
    const times = horodatage(steps);
    return steps.map((s, i) => {
      const c = couleur(s.proto);
      const route = s.from === s.to ? `${esc(lab(s.from))} · traitement interne` : `${esc(lab(s.from))} → ${esc(lab(s.to))}${s.iface ? ' · ' + esc(s.iface) : ''}`;
      const chemin = s.path && s.path.length > 2 ? `<div class="chemin">Chemin : ${s.path.map((n) => esc(lab(n))).join(' → ')}</div>` : '';
      return `<div class="etape"><div class="e-titre"><span class="num">${i + 1}</span><span class="chip" style="background:${c}">${esc(s.proto)}</span><b>${esc(s.msg)}</b></div>` +
        `<div class="route">${route} · t = ${fmt(times[i] / 1000, 3)} s${s.stack ? ' · ' + esc(s.stack) : ''}</div>${chemin}` +
        (s.desc ? `<p class="desc">${esc(s.desc)}</p>` : '') +
        (notes && s.note ? `<p class="note">📝 Note pédagogique : ${esc(s.note)}</p>` : '') +
        (s.params ? arbre(s.params) : '') + '</div>';
    }).join('');
  }

  /* ---------------- Assemblage ---------------- */
  function section(wf, steps, opts) {
    const SIM = opts.SIM, couleur = opts.couleur || (() => '#64748b');
    const groupes = groupesDe(wf, SIM);
    const variantes = groupes.length ? '<div class="variantes"><b>Variantes</b> (cette fiche suit le choix en gras) : ' + groupes.map((g) => {
      const v = SIM.variantes[g], choisi = (opts.choix && opts.choix[g]) || v.defaut;
      return `${esc(v.libelle)} : ` + v.options.map((o) => (o === choisi ? `<b>${esc(o)}</b>` : esc(o))).join(' / ');
    }).join(' ; ') + '</div>' : '';
    const protos = [...new Set(steps.map((s) => s.proto).filter(Boolean))];
    return `<section class="fiche" id="${esc(wf.id)}">` +
      `<div class="entete"><span class="gen">${esc(GENS[wf.gen] || wf.gen)}</span><span class="cat">${esc(wf.category || '')}</span><span class="pied">CoreNet Lab${opts.edition ? ' ' + esc(opts.edition) : ''} — © Hassami COMPAORE</span></div>` +
      `<h1>${esc(wf.title)}</h1><p class="description">${esc(wf.description || '')}</p>${variantes}` +
      `<div class="resume">${steps.length} étapes · protocoles : ${protos.map((p) => `<span class="chip" style="background:${couleur(p)}">${esc(p)}</span>`).join(' ')}</div>` +
      `<h2>Topologie</h2>${topologie(wf, steps, SIM)}` +
      `<h2 class="saut">Diagramme de séquence</h2>${sequence(wf, steps, SIM, couleur)}` +
      `<h2 class="saut">Détail des étapes</h2>${etapes(wf, steps, SIM, couleur, opts.notes)}</section>`;
  }

  const CSS = `
  @page { size: A4; margin: 14mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { font: 10.5pt/1.4 -apple-system, "Segoe UI", Roboto, Arial, sans-serif; color: #0f172a; margin: 0; }
  .couverture { padding: 30mm 10mm; page-break-after: always; }
  .couverture h1 { font-size: 26pt; margin: 0 0 6mm; } .couverture p { font-size: 12pt; color: #334155; }
  .sommaire { page-break-after: always; } .sommaire h2 { margin-top: 0; }
  .sommaire ul { padding-left: 14px; } .sommaire li { margin: 2px 0; } .sommaire .g { margin: 10px 0 2px -14px; font-weight: 700; list-style: none; }
  .sommaire a { color: #0f172a; text-decoration: none; }
  .fiche { page-break-before: always; } .fiche:first-of-type { page-break-before: auto; }
  .entete { display: flex; gap: 8px; font-size: 9pt; color: #475569; }
  .gen { background: #0ea5e9; color: #fff; border-radius: 4px; padding: 1px 6px; font-weight: 600; }
  .cat { padding: 1px 0; }
  h1 { font-size: 15pt; margin: 4px 0 6px; } h2 { font-size: 12pt; margin: 14px 0 6px; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; }
  h2.saut { page-break-before: always; }
  .description { margin: 0 0 6px; color: #334155; }
  .variantes, .resume { font-size: 9pt; margin: 4px 0; color: #334155; }
  .chip { display: inline-block; color: #fff; border-radius: 3px; padding: 0 5px; font-size: 8pt; font-weight: 600; margin-right: 2px; }
  svg { display: block; width: 100%; height: auto; margin: 4px auto 8px; }
  svg text { font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
  .topo .lien { stroke: #64748b; stroke-width: 2; } .topo .lien.dim { stroke: #e2e8f0; }
  .topo .lien-t { font-size: 9px; fill: #475569; text-anchor: middle; } .topo .lien-t.dim { fill: #cbd5e1; }
  .topo .noeud rect { fill: #f1f5f9; stroke: #0284c7; stroke-width: 1.6; } .topo .noeud.dim rect { fill: #fafafa; stroke: #e2e8f0; }
  .topo .n1 { font-size: 11px; font-weight: 700; text-anchor: middle; fill: #0f172a; } .topo .n2 { font-size: 8px; text-anchor: middle; fill: #475569; }
  .topo .noeud.dim text { fill: #cbd5e1; }
  .topo .zone { fill: #f8fafc; stroke: #e2e8f0; } .topo .zone-t { font-size: 10px; fill: #94a3b8; }
  .seq { page-break-inside: avoid; } .seq .vie { stroke: #cbd5e1; stroke-dasharray: 3 3; }
  .seq .col { fill: #f1f5f9; stroke: #94a3b8; } .seq .col-t { font-size: 10px; font-weight: 700; text-anchor: middle; fill: #0f172a; }
  .seq .msg { font-size: 10.5px; font-weight: 600; }
  .etape { border: 1px solid #e2e8f0; border-left: 3px solid #0284c7; border-radius: 4px; padding: 5px 8px; margin: 0 0 6px; page-break-inside: avoid; }
  .e-titre { display: flex; align-items: center; gap: 6px; font-size: 10pt; }
  .num { background: #0f172a; color: #fff; border-radius: 10px; min-width: 20px; text-align: center; font-size: 8pt; padding: 1px 5px; }
  .route, .chemin { font-size: 8.5pt; color: #475569; margin-top: 2px; }
  .desc { margin: 3px 0; } .note { margin: 3px 0; background: #fef9c3; padding: 2px 5px; }
  table.params { border-collapse: collapse; width: 100%; font-size: 8.5pt; margin-top: 2px; }
  table.params td { padding: 1px 4px; vertical-align: top; border-bottom: 1px solid #f1f5f9; }
  table.params td.k { color: #334155; width: 36%; } table.params td.v { font-family: Menlo, Consolas, monospace; }
  table.params td.grp { font-weight: 700; color: #0369a1; } table.params td.ind { width: 10px; }
  table.params table.params td.k { width: 34%; }
  .pied { margin-left: auto; color: #94a3b8; }
  @media screen { body { max-width: 210mm; margin: 0 auto; padding: 10mm; } .fiche { border-bottom: 2px dashed #cbd5e1; padding-bottom: 10mm; margin-bottom: 10mm; } }
  `;

  const CSS_SCHEMA = `
  @page { size: A4 landscape; margin: 10mm 12mm; }
  .schema h1 { font-size: 13pt; margin: 2px 0 4px; }
  .schema .topo { max-height: 72mm; }
  .schema .seq { margin-top: 6px; }
  @media screen { body { max-width: 297mm; } }
  `;
  function documentHTML(titre, sections, opts) {
    const o = opts || {};
    const css = CSS + (o.paysage ? CSS_SCHEMA : '');
    return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(titre)}</title><style>${css}</style></head><body>` +
      (o.couverture || '') + (o.sommaire || '') + sections.join('') + '</body></html>';
  }
  // Schéma seul : en-tête court, topologie, diagramme de séquence complet (paysage)
  function schema(wf, steps, opts) {
    const SIM = opts.SIM, couleur = opts.couleur || (() => '#64748b');
    const groupes = groupesDe(wf, SIM);
    const variantes = groupes.length ? '<div class="variantes">' + groupes.map((g) => {
      const v = SIM.variantes[g];
      return `${esc(v.libelle)} : <b>${esc((opts.choix && opts.choix[g]) || v.defaut)}</b>`;
    }).join(' ; ') + '</div>' : '';
    const sec = `<section class="fiche schema" id="${esc(wf.id)}">` +
      `<div class="entete"><span class="gen">${esc(GENS[wf.gen] || wf.gen)}</span><span class="cat">${esc(wf.category || '')}</span><span class="pied">CoreNet Lab${opts.edition ? ' ' + esc(opts.edition) : ''} — © Hassami COMPAORE</span></div>` +
      `<h1>${esc(wf.title)}</h1>${variantes}${topologie(wf, steps, SIM)}${sequence(wf, steps, SIM, couleur, 15, 7)}</section>`;
    return documentHTML('CoreNet Lab — schéma — ' + wf.title, [sec], Object.assign({}, opts, { paysage: true }));
  }
  function html(wf, steps, opts) {
    return documentHTML('CoreNet Lab — ' + wf.title, [section(wf, steps, opts)], opts);
  }
  // Recueil : couverture, sommaire et fiches de plusieurs workflows (variantes par défaut)
  function recueil(titre, wfs, opts) {
    const SIM = opts.SIM;
    const couverture = `<div class="couverture"><h1>${esc(titre)}</h1><p>${wfs.length} call flows, rejoués message par message, avec la topologie, le diagramme de séquence et les paramètres décodés de chaque étape.</p><p>CoreNet Lab${opts.edition ? ' ' + esc(opts.edition) : ''} — © Hassami COMPAORE — Tous droits réservés. Les variantes suivent les choix par défaut ; les autres se rejouent dans l'application.</p></div>`;
    let gen = null;
    const sommaire = '<div class="sommaire"><h2>Sommaire</h2><ul>' + wfs.map((w) => {
      const g = w.gen !== gen ? `<li class="g">${esc(GENS[w.gen] || w.gen)}</li>` : '';
      gen = w.gen;
      return g + `<li><a href="#${esc(w.id)}">${esc(w.title)}</a></li>`;
    }).join('') + '</ul></div>';
    return documentHTML(titre, wfs.map((w) => section(w, trace(w, SIM), opts)), Object.assign({}, opts, { couverture, sommaire }));
  }

  global.CNLFiche = { trace, horodatage, section, documentHTML, html, schema, recueil, GENS };
})(typeof window !== 'undefined' ? window : globalThis);
