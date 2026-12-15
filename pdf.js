/* =====================================================================
 * CoreNet Lab — pdf.js
 * Générateur PDF intégré (sans bibliothèque, hors ligne) : le schéma et la
 * fiche complète d'un workflow, dessinés en vectoriel et téléchargés
 * directement, sans boîte d'impression.
 *   CNLPdf.schema(wf, steps, opts) → Uint8Array (A4 paysage : topologie + séquence)
 *   CNLPdf.fiche(wf, steps, opts)  → Uint8Array (A4 portrait : schéma + détail des étapes)
 * opts : { SIM, couleur(proto), choix: { groupe: option }, notes, edition }
 * Polices standard du PDF (Helvetica, Helvetica-Bold, Courier, codage
 * WinAnsi) : les caractères hors de ce codage sont remplacés (→ devient ->).
 * ===================================================================== */
(function (global) {
  'use strict';

  /* ---------------- Polices : largeurs (unités de 1/1000 em) ---------------- */
  const HELV = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  const HELVB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  const SPECIAL = { 0x80: 556, 0x85: 1000, 0x8C: 1000, 0x91: 222, 0x92: 222, 0x93: 333, 0x94: 333, 0x95: 350, 0x96: 556, 0x97: 1000, 0x9C: 944, 0xA0: 278, 0xAB: 556, 0xB0: 400, 0xB2: 333, 0xB3: 333, 0xB5: 556, 0xBB: 556, 0xD7: 584 };
  const WIN = { '€': 0x80, '…': 0x85, 'Œ': 0x8C, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, 'œ': 0x9C, ' ': 0xA0, ' ': 0x20, '−': 0x2D };
  const REMPL = { '→': '->', '←': '<-', '↔': '<->', '⇄': '<->', '⇆': '<->', '⇒': '=>', '⟶': '->', '≈': '~', '≤': '<=', '≥': '>=', '≠': '!=', '✓': 'OK', '✔': 'OK', '✗': 'X', '✘': 'X', '▶': '>', '◀': '<', '…': '...', '•': '-' };

  // Texte → octets WinAnsi
  function octets(s) {
    const out = [];
    for (const ch of String(s == null ? '' : s)) {
      const c = ch.codePointAt(0);
      if (c >= 32 && c < 127) out.push(c);
      else if (c === 9 || c === 10 || c === 13) out.push(32);
      else if (WIN[ch] !== undefined) out.push(WIN[ch]);
      else if (c >= 0xA0 && c <= 0xFF) out.push(c);
      else if (REMPL[ch]) out.push(...octets(REMPL[ch]));
      else {
        const base = ch.normalize('NFD')[0];
        if (base && base.charCodeAt(0) < 127 && base.charCodeAt(0) >= 32) out.push(base.charCodeAt(0));
        // autres symboles (émojis, flèches rares) : supprimés
      }
    }
    return out;
  }
  function largeurOctet(b, f) {
    if (f === 'F3') return 600;
    const t = f === 'F2' ? HELVB : HELV;
    if (b >= 32 && b < 127) return t[b - 32];
    if (SPECIAL[b]) return SPECIAL[b];
    const base = String.fromCharCode(b).normalize('NFD')[0].charCodeAt(0);
    return base >= 32 && base < 127 ? t[base - 32] : 556;
  }
  const largeur = (s, f, taille) => octets(s).reduce((n, b) => n + largeurOctet(b, f), 0) * taille / 1000;
  const litteral = (s) => '(' + octets(s).map((b) => (b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : b < 32 || b > 126 ? '\\' + b.toString(8).padStart(3, '0') : String.fromCharCode(b))).join('') + ')';
  const rgb = (hex) => { const h = String(hex || '#000000').replace('#', ''); return [0, 2, 4].map((i) => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3)).join(' '); };
  const n2 = (v) => (Math.round(v * 100) / 100).toString();

  // Coupe un texte en lignes de largeur maximale
  function couper(s, f, taille, max) {
    const lignes = [];
    String(s == null ? '' : s).split('\n').forEach((para) => {
      let cur = '';
      para.split(/ +/).forEach((mot) => {
        const essai = cur ? cur + ' ' + mot : mot;
        if (largeur(essai, f, taille) <= max) { cur = essai; return; }
        if (cur) lignes.push(cur);
        cur = mot;
        while (largeur(cur, f, taille) > max && cur.length > 1) {   // mot plus long que la ligne
          let k = cur.length;
          while (k > 1 && largeur(cur.slice(0, k), f, taille) > max) k--;
          lignes.push(cur.slice(0, k));
          cur = cur.slice(k);
        }
      });
      lignes.push(cur);
    });
    return lignes;
  }
  function tronquer(s, f, taille, max) {
    if (largeur(s, f, taille) <= max) return s;
    let k = s.length;
    while (k > 1 && largeur(s.slice(0, k) + '…', f, taille) > max) k--;
    return s.slice(0, k) + '…';
  }

  /* ---------------- Document ---------------- */
  class Doc {
    constructor(W, H) { this.W = W; this.H = H; this.pages = []; this.liens = []; this.signets = []; this.page(); }
    page() { this.ops = []; this.pages.push(this.ops); return this; }
    get num() { return this.pages.indexOf(this.ops); }   // page courante (à partir de 0)
    // zone cliquable de la page courante qui mène à la page « cible »
    lien(x, y, w, h, cible) { this.liens.push({ page: this.num, r: [x, this.H - y - h, x + w, this.H - y], cible }); }
    texte(x, y, s, o = {}) {
      const f = o.f || 'F1', t = o.t || 9;
      let xx = x;
      if (o.align === 'centre') xx = x - largeur(s, f, t) / 2;
      else if (o.align === 'droite') xx = x - largeur(s, f, t);
      this.ops.push(`BT /${f} ${n2(t)} Tf ${rgb(o.c || '#0f172a')} rg ${n2(xx)} ${n2(this.H - y)} Td ${litteral(s)} Tj ET`);
    }
    ligne(x1, y1, x2, y2, o = {}) {
      this.ops.push(`q ${rgb(o.c || '#64748b')} RG ${n2(o.e || 1)} w ${o.tirets ? '[' + o.tirets.join(' ') + '] 0 d ' : ''}${n2(x1)} ${n2(this.H - y1)} m ${n2(x2)} ${n2(this.H - y2)} l S Q`);
    }
    rect(x, y, w, h, o = {}) {
      const r = Math.min(o.r || 0, w / 2, h / 2), Y = this.H - y - h, k = 0.5523 * r;
      const p = r ? `${n2(x + r)} ${n2(Y)} m ${n2(x + w - r)} ${n2(Y)} l ${n2(x + w - r + k)} ${n2(Y)} ${n2(x + w)} ${n2(Y + r - k)} ${n2(x + w)} ${n2(Y + r)} c ` +
        `${n2(x + w)} ${n2(Y + h - r)} l ${n2(x + w)} ${n2(Y + h - r + k)} ${n2(x + w - r + k)} ${n2(Y + h)} ${n2(x + w - r)} ${n2(Y + h)} c ` +
        `${n2(x + r)} ${n2(Y + h)} l ${n2(x + r - k)} ${n2(Y + h)} ${n2(x)} ${n2(Y + h - r + k)} ${n2(x)} ${n2(Y + h - r)} c ` +
        `${n2(x)} ${n2(Y + r)} l ${n2(x)} ${n2(Y + r - k)} ${n2(x + r - k)} ${n2(Y)} ${n2(x + r)} ${n2(Y)} c h`
        : `${n2(x)} ${n2(Y)} ${n2(w)} ${n2(h)} re`;
      const op = o.fond && o.trait ? 'B' : o.fond ? 'f' : 'S';
      this.ops.push(`q ${o.fond ? rgb(o.fond) + ' rg ' : ''}${o.trait ? rgb(o.trait) + ' RG ' : ''}${n2(o.e || 1)} w ${p} ${op} Q`);
    }
    poly(pts, couleur) {
      this.ops.push(`q ${rgb(couleur)} rg ${pts.map(([x, y], i) => `${n2(x)} ${n2(this.H - y)} ${i ? 'l' : 'm'}`).join(' ')} h f Q`);
    }
    // Assemble le fichier ; pied(doc, i, n) dessine le pied de chaque page
    fichier(titre, pied) {
      const n = this.pages.length;
      this.pages.forEach((ops, i) => { this.ops = ops; if (pied) pied(this, i + 1, n); });
      const objs = [];
      const add = (s) => { objs.push(s); return objs.length; };
      const cat = add(''), pages = add('');
      const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const f3 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>');
      const ids = this.pages.map(() => ({ c: add(''), p: add('') }));
      const dest = (k) => `[${ids[k].p} 0 R /XYZ 0 ${this.H} null]`;
      ids.forEach(({ c, p }, k) => {
        const contenu = this.pages[k].join('\n');
        objs[c - 1] = `<< /Length ${contenu.length} >>\nstream\n${contenu}\nendstream`;
        const annots = this.liens.filter((l) => l.page === k).map((l) => add(`<< /Type /Annot /Subtype /Link /Rect [${l.r.map(n2).join(' ')}] /Border [0 0 0] /Dest ${dest(l.cible)} >>`));
        objs[p - 1] = `<< /Type /Page /Parent ${pages} 0 R /MediaBox [0 0 ${this.W} ${this.H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >> /Contents ${c} 0 R${annots.length ? ` /Annots [${annots.map((a) => a + ' 0 R').join(' ')}]` : ''} >>`;
      });
      const kids = ids.map((x) => x.p);
      // signets (panneau latéral des lecteurs PDF)
      let plan = '';
      if (this.signets.length) {
        const racine = add('');
        const items = this.signets.map(() => add(''));
        this.signets.forEach((sg, k) => {
          objs[items[k] - 1] = `<< /Title ${litteral(sg.titre)} /Parent ${racine} 0 R${k ? ` /Prev ${items[k - 1]} 0 R` : ''}${k < items.length - 1 ? ` /Next ${items[k + 1]} 0 R` : ''} /Dest ${dest(sg.page)} >>`;
        });
        objs[racine - 1] = `<< /Type /Outlines /First ${items[0]} 0 R /Last ${items[items.length - 1]} 0 R /Count ${items.length} >>`;
        plan = ` /Outlines ${racine} 0 R /PageMode /UseOutlines`;
      }
      objs[cat - 1] = `<< /Type /Catalog /Pages ${pages} 0 R${plan} >>`;
      objs[pages - 1] = `<< /Type /Pages /Kids [${kids.map((k) => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`;
      const info = add(`<< /Title ${litteral(titre)} /Producer (CoreNet Lab) /Creator (CoreNet Lab) >>`);
      let out = '%PDF-1.4\n';
      const pos = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
      const xref = out.length;
      out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('');
      out += `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
      const u = new Uint8Array(out.length);
      for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 0xFF;   // texte déjà en ASCII (octets échappés)
      return u;
    }
  }

  /* ---------------- Éléments communs ---------------- */
  const GENS = { '2G': '2G — GSM / GPRS', '3G': '3G — UMTS R4', '4G': '4G — EPC / IMS', '5G': '5G — 5GC SBA', ICX: 'Interconnexion (Master / Ingénieur)' };
  const GRIS = '#475569', BLEU = '#0284c7';
  const M = 30;   // marge (pt)

  function groupesDe(wf, SIM) { return Object.keys(SIM.variantes || {}).filter((g) => wf.steps.some((s) => s.variants && SIM.variantes[g].options.some((o) => s.variants[o]))); }
  function horodatage(steps) {
    const D = { RR: 12, RRC: 12, VOICE: 0, GTPU: 0, INTERNAL: 2 };
    let t = 0;
    return steps.map((s) => { t += typeof s.dt === 'number' && s.dt >= 0 ? s.dt : (D[s.proto] != null ? D[s.proto] : 5); return t; });
  }
  function puce(d, x, y, txt, couleur, t = 6.5) {
    const w = largeur(txt, 'F2', t) + 6;
    d.rect(x, y - t + 0.5, w, t + 3, { fond: couleur, r: 2 });
    d.texte(x + 3, y + 1, txt, { f: 'F2', t, c: '#ffffff' });
    return w;
  }
  // En-tête : génération, catégorie, titre, variantes ; renvoie la nouvelle ordonnée
  function entete(d, wf, opts, y, avecDescription) {
    const W = d.W - 2 * M;
    const w = puce(d, M, y + 8, GENS[wf.gen] || wf.gen, '#0ea5e9', 7.5);
    d.texte(M + w + 6, y + 9, wf.category || '', { t: 8, c: GRIS });
    d.texte(d.W - M, y + 9, `CoreNet Lab${opts.edition ? ' ' + opts.edition : ''} — © Hassami COMPAORE`, { t: 7, c: '#94a3b8', align: 'droite' });
    y += 26;
    couper(wf.title, 'F2', 13, W).forEach((l) => { d.texte(M, y, l, { f: 'F2', t: 13 }); y += 16; });
    if (avecDescription && wf.description) { y += 2; couper(wf.description, 'F1', 9, W).forEach((l) => { d.texte(M, y, l, { t: 9, c: '#334155' }); y += 11.5; }); }
    const groupes = groupesDe(wf, opts.SIM);
    if (groupes.length) {
      const v = 'Variantes : ' + groupes.map((g) => `${opts.SIM.variantes[g].libelle} : ${(opts.choix && opts.choix[g]) || opts.SIM.variantes[g].defaut}`).join(' ; ');
      y += 2;
      couper(v, 'F1', 8, W).forEach((l) => { d.texte(M, y, l, { t: 8, c: GRIS }); y += 10; });
    }
    return y + 4;
  }
  function titreSection(d, y, txt) {
    d.texte(M, y + 10, txt, { f: 'F2', t: 11 });
    d.ligne(M, y + 14, d.W - M, y + 14, { c: '#cbd5e1', e: 0.6 });
    return y + 22;
  }
  function pied(titre) {
    return (d, i, n) => {
      d.ligne(M, d.H - 22, d.W - M, d.H - 22, { c: '#e2e8f0', e: 0.5 });
      d.texte(M, d.H - 12, tronquer('CoreNet Lab — ' + titre, 'F1', 7, d.W - 2 * M - 60), { t: 7, c: '#94a3b8' });
      d.texte(d.W - M, d.H - 12, `page ${i} / ${n}`, { t: 7, c: '#94a3b8', align: 'droite' });
    };
  }

  /* ---------------- Topologie ---------------- */
  function topologie(d, wf, steps, SIM, y, maxH) {
    const t = SIM.topologies[wf.topo];
    if (!t) return y;
    const utilises = new Set(wf.nodes.concat(...steps.map((s) => [s.from, s.to].concat(s.path || []))));
    const ids = Object.keys(t.nodes).filter((id) => utilises.has(id));
    const xs = ids.map((id) => t.nodes[id].x), ys = ids.map((id) => t.nodes[id].y);
    const bx0 = Math.min(...xs) - 60, bx1 = Math.max(...xs) + 60, by0 = Math.min(...ys) - 28, by1 = Math.max(...ys) + 28;
    const W = d.W - 2 * M;
    const s = Math.min(W / (bx1 - bx0), maxH / (by1 - by0), 1.1);
    const ox = M + (W - (bx1 - bx0) * s) / 2;
    const X = (v) => ox + (v - bx0) * s, Y = (v) => y + (v - by0) * s;
    t.links.forEach((l) => {
      if (!utilises.has(l.a) || !utilises.has(l.b)) return;
      const A = t.nodes[l.a], B = t.nodes[l.b];
      d.ligne(X(A.x), Y(A.y), X(B.x), Y(B.y), { c: '#64748b', e: 1 });
      d.texte((X(A.x) + X(B.x)) / 2, (Y(A.y) + Y(B.y)) / 2 - 3, l.etiquette || l.iface, { t: Math.max(5, 8 * s), c: GRIS, align: 'centre' });
    });
    ids.forEach((id) => {
      const n = t.nodes[id], w = 104 * s, h = 44 * s;
      d.rect(X(n.x) - w / 2, Y(n.y) - h / 2, w, h, { fond: '#f1f5f9', trait: BLEU, e: 1, r: 6 * s });
      d.texte(X(n.x), Y(n.y) - 1 * s, tronquer(n.label, 'F2', Math.max(5.5, 10.5 * s), w - 4), { f: 'F2', t: Math.max(5.5, 10.5 * s), align: 'centre' });
      d.texte(X(n.x), Y(n.y) + 11 * s, tronquer(n.sub || '', 'F1', Math.max(4.5, 7.5 * s), w - 4), { t: Math.max(4.5, 7.5 * s), c: GRIS, align: 'centre' });
    });
    return y + (by1 - by0) * s + 8;
  }

  /* ---------------- Diagramme de séquence (sur plusieurs pages) ---------------- */
  function sequence(d, wf, steps, SIM, couleur, y, nouvellePage) {
    const t = SIM.topologies[wf.topo] || { nodes: {} };
    const cols = wf.nodes.slice();
    steps.forEach((s) => [s.from, s.to].forEach((n) => { if (!cols.includes(n)) cols.push(n); }));
    const W = d.W - 2 * M, colW = Math.min(120, W / cols.length);
    const x0 = M + (W - colW * cols.length) / 2;
    const X = (id) => x0 + cols.indexOf(id) * colW + colW / 2;
    const ROW = 17, BAS = d.H - 32;
    const lab = (id) => (t.nodes[id] ? t.nodes[id].label : id);
    let i = 0;
    while (i < steps.length) {
      // en-tête des colonnes
      cols.forEach((id) => {
        d.rect(X(id) - colW / 2 + 3, y, colW - 6, 16, { fond: '#f1f5f9', trait: '#94a3b8', e: 0.6, r: 3 });
        d.texte(X(id), y + 11, tronquer(lab(id), 'F2', 7.5, colW - 9), { f: 'F2', t: 7.5, align: 'centre' });
      });
      const haut = y + 16;
      y += 22;
      const marque = d.ops.length;   // les lignes de vie seront insérées ici, sous les flèches
      while (i < steps.length && y + ROW <= BAS) {
        const s = steps[i], c = couleur(s.proto), yy = y + 11;
        const xa = X(s.from), xb = X(s.to), gauche = Math.min(xa, xb);
        const txt = tronquer(`${i + 1}. ${s.msg}`, 'F2', 7, d.W - M - gauche - 4);
        if (s.from === s.to) {
          d.ligne(xa, yy - 4, xa + 12, yy - 4, { c, e: 1 }); d.ligne(xa + 12, yy - 4, xa + 12, yy + 3, { c, e: 1 }); d.ligne(xa + 12, yy + 3, xa, yy + 3, { c, e: 1 });
          d.texte(xa + 16, yy + 1, txt, { f: 'F2', t: 7, c });
        } else {
          d.ligne(xa, yy, xb, yy, { c, e: 1.2 });
          const dir = xb > xa ? -1 : 1;
          d.poly([[xb, yy], [xb + dir * 6, yy - 3], [xb + dir * 6, yy + 3]], c);
          d.texte(gauche + 3, yy - 3, txt, { f: 'F2', t: 7, c });
        }
        y += ROW; i++;
      }
      // lignes de vie, sous les flèches de ce bloc
      const lignes = cols.map((id) => `q ${rgb('#cbd5e1')} RG 0.6 w [2 2] 0 d ${n2(X(id))} ${n2(d.H - haut)} m ${n2(X(id))} ${n2(d.H - y)} l S Q`);
      d.ops.splice(marque, 0, ...lignes);
      if (i < steps.length) y = nouvellePage();
    }
    return y;
  }

  /* ---------------- Détail des étapes ---------------- */
  function details(d, wf, steps, SIM, couleur, notes, y, nouvellePage) {
    const t = SIM.topologies[wf.topo] || { nodes: {} };
    const lab = (id) => (t.nodes[id] ? t.nodes[id].label : id);
    const times = horodatage(steps);
    const W = d.W - 2 * M, BAS = d.H - 32;
    const place = (h) => { if (y + h > BAS) { y = nouvellePage(); } };
    steps.forEach((s, i) => {
      const c = couleur(s.proto);
      place(40);
      const y0 = y;
      // titre : numéro, protocole, message
      d.rect(M + 6, y, 16, 11, { fond: '#0f172a', r: 5 });
      d.texte(M + 14, y + 8.5, String(i + 1), { f: 'F2', t: 7, c: '#ffffff', align: 'centre' });
      const wp = puce(d, M + 26, y + 8.5, s.proto || '', c, 6.5);
      const lignesMsg = couper(s.msg, 'F2', 9, W - 36 - wp);
      lignesMsg.forEach((l, k) => { d.texte(M + 30 + wp, y + 9 + k * 11, l, { f: 'F2', t: 9 }); });
      y += 6 + lignesMsg.length * 11;
      const route = (s.from === s.to ? `${lab(s.from)} · traitement interne` : `${lab(s.from)} -> ${lab(s.to)}${s.iface ? ' · ' + s.iface : ''}`) +
        ` · t = ${(times[i] / 1000).toFixed(3).replace('.', ',')} s${s.stack ? ' · ' + s.stack : ''}`;
      couper(route, 'F1', 7.5, W - 12).forEach((l) => { place(10); d.texte(M + 8, y + 7, l, { t: 7.5, c: GRIS }); y += 9.5; });
      if (s.path && s.path.length > 2) couper('Chemin : ' + s.path.map(lab).join(' -> '), 'F1', 7.5, W - 12).forEach((l) => { place(10); d.texte(M + 8, y + 7, l, { t: 7.5, c: GRIS }); y += 9.5; });
      if (s.desc) { y += 1; couper(s.desc, 'F1', 8.5, W - 12).forEach((l) => { place(11); d.texte(M + 8, y + 8, l, { t: 8.5 }); y += 10.5; }); }
      if (notes && s.note) { y += 1; couper('Note pédagogique : ' + s.note, 'F1', 8, W - 16).forEach((l) => { place(11); d.rect(M + 6, y, W - 8, 10.5, { fond: '#fef9c3' }); d.texte(M + 9, y + 7.8, l, { t: 8, c: '#713f12' }); y += 10.5; }); }
      // paramètres
      const arbre = (obj, ind) => Object.entries(obj).forEach(([k, v]) => {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          place(10); d.texte(M + 8 + ind, y + 7.5, k, { f: 'F2', t: 7.5, c: '#0369a1' }); y += 9.5;
          arbre(v, ind + 10);
        } else {
          const kx = M + 12 + ind, colK = Math.max(110, (W - ind) * 0.36);
          const cles = couper(k, 'F1', 7.5, colK - 6);
          const vals = couper(Array.isArray(v) ? v.join(', ') : String(v), 'F3', 7, W - (kx - M) - colK - 4);
          const n = Math.max(cles.length, vals.length);
          for (let j = 0; j < n; j++) {
            place(9);
            if (cles[j]) d.texte(kx, y + 7, cles[j], { t: 7.5, c: '#334155' });
            if (vals[j]) d.texte(kx + colK, y + 7, vals[j], { f: 'F3', t: 7 });
            y += 9;
          }
        }
      });
      if (s.params) { y += 2; arbre(s.params, 0); }
      // filet de gauche (sur la page courante seulement) et séparation
      if (y > y0) d.ligne(M + 2, y0, M + 2, y, { c: BLEU, e: 1.5 });
      y += 4;
      d.ligne(M, y, d.W - M, y, { c: '#e2e8f0', e: 0.5 });
      y += 6;
    });
    return y;
  }

  /* ---------------- Documents ---------------- */
  function schema(wf, steps, opts) {
    const d = new Doc(842, 595);
    const couleur = opts.couleur || (() => '#64748b');
    let y = entete(d, wf, opts, M - 6, false);
    y = topologie(d, wf, steps, opts.SIM, y, 190);
    sequence(d, wf, steps, opts.SIM, couleur, y + 4, () => { d.page(); return M; });
    return d.fichier('CoreNet Lab — schéma — ' + wf.title, pied(wf.title));
  }
  // Fiche complète dessinée dans le document d, à partir de sa page courante (vide)
  function ficheDans(d, wf, steps, opts) {
    const couleur = opts.couleur || (() => '#64748b');
    let y = entete(d, wf, opts, M - 6, true);
    // protocoles utilisés
    let x = M;
    d.texte(x, y + 7, `${steps.length} étapes · protocoles :`, { t: 8, c: GRIS });
    x += largeur(`${steps.length} étapes · protocoles :`, 'F1', 8) + 5;
    [...new Set(steps.map((s) => s.proto).filter(Boolean))].forEach((p) => {
      if (x > d.W - M - 50) { x = M; y += 12; }
      x += puce(d, x, y + 7, p, couleur(p)) + 3;
    });
    y += 18;
    y = titreSection(d, y, 'Topologie');
    topologie(d, wf, steps, opts.SIM, y, 330);
    d.page();
    y = titreSection(d, M - 6, 'Diagramme de séquence');
    sequence(d, wf, steps, opts.SIM, couleur, y, () => { d.page(); return M; });
    d.page();
    y = titreSection(d, M - 6, 'Détail des étapes');
    details(d, wf, steps, opts.SIM, couleur, opts.notes, y, () => { d.page(); return titreSection(d, M - 6, 'Détail des étapes (suite)'); });
  }
  function fiche(wf, steps, opts) {
    const d = new Doc(595, 842);
    ficheDans(d, wf, steps, opts);
    return d.fichier('CoreNet Lab — ' + wf.title, pied(wf.title));
  }
  // Recueil : couverture, sommaire cliquable (avec numéros de page), puis une fiche par workflow ;
  // signets par workflow. opts.trace(wf) donne les étapes (variantes par défaut).
  function recueil(titre, wfs, opts) {
    const d = new Doc(595, 842);
    const PAR_PAGE = 50;   // lignes du sommaire par page
    const lignes = [];
    let cat = null;
    wfs.forEach((w) => { if (w.category !== cat) { cat = w.category; lignes.push({ cat }); } lignes.push({ w }); });
    const nSom = Math.max(1, Math.ceil(lignes.length / PAR_PAGE));
    const court = titre.replace(/^CoreNet Lab — /, '');
    const debut = new Map(), titres = [court];   // titre de pied, par page
    for (let k = 0; k < nSom; k++) { d.page(); titres.push(court + ' — sommaire'); }
    wfs.forEach((w) => {
      d.page();
      debut.set(w, d.num);
      d.signets.push({ titre: w.title, page: d.num });
      ficheDans(d, w, opts.trace(w), opts);
      while (titres.length < d.pages.length) titres.push(w.title);
    });
    // couverture
    d.ops = d.pages[0];
    d.rect(0, 0, d.W, 300, { fond: '#0f172a' });
    d.texte(M + 20, 120, 'CoreNet Lab', { f: 'F2', t: 14, c: '#38bdf8' });
    let y = 160;
    couper(court, 'F2', 24, d.W - 2 * M - 40).forEach((l) => { d.texte(M + 20, y, l, { f: 'F2', t: 24, c: '#ffffff' }); y += 30; });
    y = 340;
    couper(`${wfs.length} call flows, rejoués message par message, avec la topologie, le diagramme de séquence et les paramètres décodés de chaque étape.`, 'F1', 11, d.W - 2 * M - 40)
      .forEach((l) => { d.texte(M + 20, y, l, { t: 11, c: '#334155' }); y += 15; });
    y += 10;
    couper(`CoreNet Lab${opts.edition ? ' ' + opts.edition : ''} — © Hassami COMPAORE — Tous droits réservés. Les variantes suivent les choix par défaut ; les autres se rejouent dans l'application.`, 'F1', 9, d.W - 2 * M - 40)
      .forEach((l) => { d.texte(M + 20, y, l, { t: 9, c: GRIS }); y += 12; });
    d.signets.unshift({ titre: 'Sommaire', page: 1 });
    // sommaire
    lignes.forEach((l, k) => {
      if (k % PAR_PAGE === 0) { d.ops = d.pages[1 + k / PAR_PAGE]; y = titreSection(d, M - 6, k ? 'Sommaire (suite)' : 'Sommaire') + 4; }
      if (l.cat) { d.texte(M, y + 9, l.cat, { f: 'F2', t: 9, c: '#0369a1' }); y += 15; return; }
      const p = String(debut.get(l.w) + 1);
      const wp = largeur(p, 'F1', 9);
      d.texte(M + 10, y + 9, tronquer(l.w.title, 'F1', 9, d.W - 2 * M - 40 - wp), { t: 9 });
      d.texte(d.W - M, y + 9, p, { t: 9, c: GRIS, align: 'droite' });
      d.lien(M + 10, y, d.W - 2 * M - 10, 13, debut.get(l.w));
      y += 14;
    });
    return d.fichier(titre, (dd, i, n) => { if (i > 1) pied(titres[i - 1])(dd, i, n); });
  }
  // Nom de fichier : CoreNet-Lab-schema-5g-oran-attach.pdf
  const nomFichier = (wf, type) => `CoreNet-Lab-${type}-${String(wf.id).replace(/[^\w.-]+/g, '-')}.pdf`;

  global.CNLPdf = { schema, fiche, recueil, nomFichier, _octets: octets, _largeur: largeur };
})(typeof window !== 'undefined' ? window : globalThis);
