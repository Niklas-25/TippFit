// =====================================================================
// PDF-LERNNACHWEIS – wird komplett offline im Browser erzeugt (jsPDF)
// =====================================================================

const PDF = (() => {
  const C = {
    primary: '#3a6ff7', primary2: '#7a5af8', text: '#1b2433', muted: '#5d6b80',
    border: '#dbe3ef', panel: '#f6f8fc', ok: '#22a06b', okSoft: '#dcf5e9', danger: '#e5484d', dangerSoft: '#ffe4e5'
  };
  const PAGE_W = 210, M = 16;

  function newDoc() {
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    doc.addFileToVFS('AH-Regular.ttf', PDF_FONTS.regular);
    doc.addFileToVFS('AH-Bold.ttf', PDF_FONTS.bold);
    doc.addFont('AH-Regular.ttf', 'AH', 'normal');
    doc.addFont('AH-Bold.ttf', 'AH', 'bold');
    doc.setFont('AH', 'normal');
    doc.setLanguage('de-DE'); doc.setProperties({ title: 'TippFit', creator: 'TippFit' });
    return doc;
  }

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function ready() {
    if (window.jspdf && typeof PDF_FONTS !== 'undefined') return true;
    App.modal('<h3>❌ PDF nicht möglich</h3><p>Die PDF-Bausteine fehlen (Ordner <b>lib</b>). Kopiere den ganzen TippFit-Ordner noch einmal vollständig.</p>', [{ label: 'OK', cls: 'primary', esc: true }]);
    return false;
  }
  // Geht beim Erstellen etwas schief, erscheint eine Meldung statt gar nichts
  const safe = fn => (...args) => {
    try { return fn(...args); }
    catch (e) {
      console.error(e);
      App.modal(`<h3>❌ Das PDF konnte nicht erstellt werden</h3><p>In den Daten steht etwas, womit der Bericht nicht umgehen kann. Dein Fortschritt ist davon nicht betroffen.</p>
        <p class="muted">Fehlermeldung: ${escapeHTML(String(e && e.message || e).slice(0, 160))}</p>`, [{ label: 'OK', cls: 'primary', esc: true }]);
    }
  };

  // Nachweise brauchen einen Namen: Fehlt er, wird erst jetzt danach gefragt
  const named = fn => { const f = safe(fn); return (...a) => Profile.forProof(() => f(...a)); };
  // Zeichen, die die Schrift im PDF nicht kennt
  const plainText = t => String(t).replace(/⭐+/g, m => m.length === 1 ? '1 Stern' : [...m].length + ' Sternen').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, '').replace(/ {2,}/g, ' ').trim();

  // Kopfzeile mit Farbverlauf (wie in der App)
  // who: Name und Klasse oben rechts – damit Ausdrucke schnell zugeordnet werden können
  function header(doc, title, subtitle, who) {
    if (doc.internal.getNumberOfPages() === 1) doc.setProperties({ title: `TippFit: ${title}`, subject: String(subtitle || ''), creator: 'TippFit' });
    const a = hexToRgb(C.primary), b = hexToRgb(C.primary2);
    const steps = 60;
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      doc.setFillColor(...a.map((v, k) => Math.round(v + (b[k] - v) * t)));
      doc.rect((PAGE_W / steps) * i, 0, PAGE_W / steps + 0.3, 34, 'F');
    }
    doc.setFillColor('#ffffff');
    doc.roundedRect(M, 9, 16, 16, 3, 3, 'F');
    doc.setTextColor(C.primary);
    doc.setFont('AH', 'bold');
    doc.setFontSize(18);
    doc.text('T', M + 8, 20.2, { align: 'center' });
    doc.setTextColor('#ffffff');
    doc.setFontSize(20);
    doc.text(title, M + 22, 17);
    doc.setFont('AH', 'normal');
    doc.setFontSize(11);
    doc.text(subtitle, M + 22, 24);
    doc.setFontSize(9);
    doc.text('TippFit · 10-Finger-Training', PAGE_W - M, 13, { align: 'right' });
    if (who) {
      doc.setFont('AH', 'bold'); doc.setFontSize(12);
      doc.text(who, PAGE_W - M, 25, { align: 'right' });
      doc.setFont('AH', 'normal');
    }
  }

  function infoBlock(doc, y, rows) {
    doc.setFillColor(C.panel);
    doc.setDrawColor(C.border);
    const h = 8 + rows.length * 6.5;
    doc.roundedRect(M, y, PAGE_W - 2 * M, h, 3, 3, 'FD');
    rows.forEach(([k, v], i) => {
      doc.setFont('AH', 'bold'); doc.setFontSize(11); doc.setTextColor(C.muted);
      doc.text(k, M + 5, y + 8 + i * 6.5);
      doc.setFont('AH', i === 0 ? 'bold' : 'normal'); doc.setTextColor(C.text);
      doc.setFontSize(i === 0 ? 13 : 11);
      doc.text(String(v), M + 45, y + 8 + i * 6.5);
    });
    return y + h + 6;
  }

  function sectionTitle(doc, y, text) {
    doc.setFont('AH', 'bold'); doc.setFontSize(13); doc.setTextColor(C.text);
    doc.text(text, M, y);
    doc.setDrawColor(C.primary); doc.setLineWidth(0.6);
    doc.line(M, y + 1.8, M + 18, y + 1.8);
    doc.setLineWidth(0.2);
    return y + 7;
  }

  function statBoxes(doc, y, stats, records) {
    if (!stats || !stats.length) return y;
    const cols = Math.min(4, stats.length);
    const gap = 4, w = (PAGE_W - 2 * M - gap * (cols - 1)) / cols, h = 20;
    stats.forEach(([label, value, m], i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = M + col * (w + gap), yy = y + row * (h + gap);
      const best = m && records && records.includes(m);
      doc.setFillColor(best ? C.okSoft : '#ffffff');
      doc.setDrawColor(best ? C.ok : C.border);
      doc.roundedRect(x, yy, w, h, 3, 3, 'FD');
      doc.setFont('AH', 'bold'); doc.setTextColor(C.text);
      let fs = 16;
      doc.setFontSize(fs);
      while (fs > 8 && doc.getTextWidth(String(value)) > w - 4) doc.setFontSize(--fs);
      doc.text(String(value), x + w / 2, yy + 9.5, { align: 'center' });
      doc.setFont('AH', 'normal'); doc.setFontSize(9); doc.setTextColor(best ? C.ok : C.muted);
      doc.text(label + (best ? ' – Rekord!' : ''), x + w / 2, yy + 15.5, { align: 'center' });
    });
    return y + Math.ceil(stats.length / cols) * (h + gap) + 3;
  }

  function settingsTable(doc, y, rows, x0, width) {
    doc.setFontSize(10);
    let yy = y;
    for (const [k, v] of rows) {
      doc.setFont('AH', 'bold'); doc.setTextColor(C.muted);
      doc.text(k, x0, yy);
      doc.setFont('AH', 'normal'); doc.setTextColor(C.text);
      const lines = doc.splitTextToSize(String(v), width - 36);
      doc.text(lines, x0 + 36, yy);
      yy += 5.2 * lines.length;
    }
    return yy;
  }

  function problemKeys(doc, y, problems, x0, width) {
    if (!problems.length) {
      doc.setFont('AH', 'normal'); doc.setFontSize(10); doc.setTextColor(C.ok);
      doc.text('Keine Problem-Tasten – sehr gut!', x0, y);
      return y + 6;
    }
    let x = x0, yy = y - 4;
    for (const p of problems.slice(0, 10)) {
      const keyLabel = p.key === ' ' ? 'Leer' : p.key;
      const f = fingerOf(keyFor(p.key).base);
      const w = 24;
      if (x + w > x0 + width) { x = x0; yy += 15; }
      doc.setFillColor(FINGER_COLORS[f] || '#dddddd');
      doc.roundedRect(x, yy, 11, 11, 2, 2, 'F');
      doc.setFont('AH', 'bold'); doc.setFontSize(12); doc.setTextColor(C.text);
      doc.text(keyLabel, x + 5.5, yy + 7.6, { align: 'center' });
      doc.setFont('AH', 'normal'); doc.setFontSize(8); doc.setTextColor(C.danger);
      doc.text(p.label, x + 12.5, yy + 7, { maxWidth: 12 });
      x += w + 2;
    }
    return yy + 16;
  }

  // Lernkurve als Liniendiagramm
  function chart(doc, y, data, h = 52) {
    const x0 = M, w = PAGE_W - 2 * M, L = 12, R = data.second ? 12 : 4, T = 4, B = 9;
    doc.setFillColor('#ffffff'); doc.setDrawColor(C.border);
    doc.roundedRect(x0, y, w, h, 3, 3, 'FD');
    const pts = data.points;
    if (!pts.length) {
      doc.setFontSize(10); doc.setTextColor(C.muted);
      doc.text('Noch keine Daten.', x0 + w / 2, y + h / 2, { align: 'center' });
      return y + h + 6;
    }
    const iw = w - L - R, ih = h - T - B;
    let max = Math.max(...pts.map(p => p.main)), min = Math.min(...pts.map(p => p.main));
    if (max - min < 10) { const mid = (max + min) / 2; max = mid + 5; min = Math.max(0, mid - 5); }
    const pad = (max - min) * 0.15; max += pad; min = Math.max(0, Math.floor(min - pad));
    max = min + Math.ceil((max - min) / 4) * 4; // glatte Achsenwerte
    const X = i => x0 + L + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
    const Y = v => y + T + ih - ((v - min) / (max - min)) * ih;
    const Y2 = v => y + T + ih - (v / 100) * ih;
    doc.setFontSize(7); doc.setTextColor(C.muted); doc.setDrawColor(C.border);
    for (let i = 0; i <= 4; i++) {
      const v = min + ((max - min) * i) / 4;
      doc.line(x0 + L, Y(v), x0 + w - R, Y(v));
      doc.text(String(Math.round(v)), x0 + L - 1.5, Y(v) + 1, { align: 'right' });
      if (data.second) doc.text(i * 25 + '%', x0 + w - R + 1.5, Y2(i * 25) + 1);
    }
    const step = Math.max(1, Math.ceil(pts.length / 8));
    pts.forEach((p, i) => {
      if (i % step === 0 || i === pts.length - 1) {
        doc.text(p.date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }), X(i), y + h - 3, { align: 'center' });
      }
    });
    if (data.second) {
      doc.setDrawColor(C.ok); doc.setLineWidth(0.5); doc.setLineDashPattern([1.5, 1.2], 0);
      for (let i = 1; i < pts.length; i++) doc.line(X(i - 1), Y2(pts[i - 1].second), X(i), Y2(pts[i].second));
      doc.setLineDashPattern([], 0);
    }
    doc.setDrawColor(C.primary); doc.setLineWidth(0.8);
    for (let i = 1; i < pts.length; i++) doc.line(X(i - 1), Y(pts[i - 1].main), X(i), Y(pts[i].main));
    doc.setFillColor(C.primary);
    pts.forEach((p, i) => doc.circle(X(i), Y(p.main), i === pts.length - 1 ? 1.3 : 0.8, 'F'));
    doc.setLineWidth(0.2);
    // Legende (mit Hinweis, wenn die Achse nicht bei 0 beginnt)
    doc.setFontSize(8); doc.setTextColor(C.primary);
    doc.text('— ' + data.main.label + (data.main.better === 'low' ? ' (weniger ist besser)' : '') + (min > 0 ? ` · Achse beginnt bei ${Math.round(min)}` : ''), x0 + L, y + h + 4);
    if (data.second) { doc.setTextColor(C.ok); doc.text('- - ' + data.second.label + ' (rechte Achse)', x0 + w / 2, y + h + 4); }
    return y + h + 9;
  }

  function footer(doc, created) {
    doc.setFont('AH', 'normal'); doc.setFontSize(8); doc.setTextColor(C.muted);
    doc.text(`Erstellt mit TippFit am ${formatDateTime(created)} · automatisch im Browser erzeugt`, PAGE_W / 2, 289, { align: 'center' });
  }

  // Feld für die Lehrkraft – direkt unter Name/Datum, damit es auch bei viel Inhalt sofort auffällt
  function teacherBox(doc, y, badge) {
    const right = badge ? PAGE_W - M - 44 : PAGE_W - M;
    doc.setDrawColor(C.primary); doc.setLineWidth(0.4); doc.setFillColor('#ffffff');
    doc.roundedRect(M, y, right - M, 12, 2.5, 2.5, 'FD'); doc.setLineWidth(0.2);
    doc.setFont('AH', 'bold'); doc.setFontSize(10); doc.setTextColor(C.text);
    doc.text('Gesehen (Lehrkraft):', M + 4, y + 7.6);
    doc.setDrawColor(C.muted); doc.line(M + 40, y + 8, M + (badge ? 88 : 108), y + 8);
    doc.text('Datum:', M + (badge ? 93 : 114), y + 7.6);
    doc.line(M + (badge ? 106 : 128), y + 8, right - 4, y + 8);
    if (badge) {
      // Kennwert für die Lehrkraft (Erklärung in der README)
      const bx = PAGE_W - M - 40;
      doc.setFillColor(C.primary); doc.roundedRect(bx, y, 40, 12, 2.5, 2.5, 'F');
      doc.setTextColor('#ffffff'); doc.setFont('AH', 'bold'); doc.setFontSize(8);
      doc.text(badge.label, bx + 4, y + 5); doc.setFont('AH', 'normal'); doc.setFontSize(6.5); doc.text(badge.sub, bx + 4, y + 9.2);
      doc.setFont('AH', 'bold'); doc.setFontSize(17); doc.text(String(badge.value), bx + 37, y + 8.6, { align: 'right' });
      doc.setTextColor(C.text);
    }
    doc.setFont('AH', 'normal');
    return y + 17;
  }

  function fileName(name, part, date) {
    const d = new Date(date);
    const stamp = d.toISOString().slice(0, 10) + '_' + String(d.getHours()).padStart(2, '0') + '-' + String(d.getMinutes()).padStart(2, '0');
    const clean = s => String(s).replace(/[^\wäöüÄÖÜß-]+/g, '_').replace(/^_|_$/g, '');
    return `TippFit_${clean(name)}_${clean(part)}_${stamp}.pdf`;
  }

  // Selbst eingegebener Text: groß und deutlich, denn er kann leichter sein als die eingebauten
  function ownText(doc, y, noScore) {
    doc.setFillColor('#fff4d6'); doc.setDrawColor('#d97706'); doc.setLineWidth(0.5);
    doc.roundedRect(M, y, PAGE_W - 2 * M, 14, 2.5, 2.5, 'FD'); doc.setLineWidth(0.2);
    doc.setFont('AH', 'bold'); doc.setFontSize(14); doc.setTextColor('#92400e'); doc.text('EIGENER TEXT', M + 5, y + 8.9);
    doc.setFont('AH', 'normal'); doc.setFontSize(9.5); doc.setTextColor(C.text);
    doc.text(doc.splitTextToSize(noScore ? 'Dieser Text wurde selbst eingegeben und hat weniger als 6 verschiedene Wörter. Er zählt nicht für Bestwerte, Münzen und Erfolge.' : 'Dieser Text wurde selbst eingegeben. Er ist nicht mit den eingebauten Texten vergleichbar.', PAGE_W - 2 * M - 52), M + 47, y + 5.8);
    return y + 19;
  }

  // Runden im Zeitraum, die unter einem anderen Namen gespielt wurden
  const norm = t => String(t || '').trim().toLowerCase().replace(/\s+/g, ' ');
  function foreign(list) { const me = norm(App.playerName()); return list.filter(r => r.name && norm(r.name) !== me); }
  // Abschnitt „Konten und Namen“: welche Konten wann zusammengeführt wurden und welche Runden einen anderen Namen tragen
  function accountsPart(doc, y, list, newPage, all) {
    const log = Store.get('mergeLog', []), other = foreign(list);
    if (!log.length && !other.length) return y;
    const need = h => { if (y + h > 278) y = newPage(); };
    need(34);
    y = sectionTitle(doc, y + 2, 'Konten und Namen');
    doc.setFont('AH', 'normal'); doc.setFontSize(9.5); doc.setTextColor(C.text);
    const cut = (t, n) => (t.length > n ? t.slice(0, n - 2) + ' …' : t), who = (n, k) => cut((n || 'ohne Namen') + (k ? ` (${k})` : ''), 40);
    doc.text(other.length ? `${other.length} von ${list.length} Runden ${all ? '' : 'in diesem Zeitraum '}wurden unter einem anderen Namen geübt als „${App.playerName()}“.` : `Alle Runden ${all ? '' : 'in diesem Zeitraum '}wurden unter dem Namen „${App.playerName()}“ geübt.`, M, y); y += 6;
    if (log.length) {
      const rows = log.slice(-12).reverse().map(x => [formatDateTime(x.date), who(x.name, x.klasse), x.rounds, x.mode === 'replace' ? 'eingespielt (Konto ersetzt)' : `zusammengeführt mit ${who(x.into, x.intoClass)}`]);
      need(14 + rows.length * 6.5);
      y = table(doc, y, ['Wann', 'Konto aus der Datei', 'Runden', 'Was'], rows, [38, 52, 16, 72]);
      if (log.length > 12) { doc.setFontSize(8); doc.text(`… und ${log.length - 12} ältere`, M, y - 2); y += 3; }
    }
    if (other.length) {
      const per = new Map();
      other.forEach(r => { const d = new Date(r.date).toLocaleDateString('de-DE'), k = d + '|' + norm(r.name) + '|' + r.mode; if (!per.has(k)) per.set(k, { d, n: who(r.name, r.klasse), m: r.mode, c: 0, sec: 0 }); const o = per.get(k); o.c++; o.sec += r.seconds || 0; });
      const rows = [...per.values()].reverse().map(o => [o.d, o.n, MODES[o.m].label, o.c, formatMinutes(o.sec)]);
      const show = rows.slice(0, 60);
      for (let i = 0; i < show.length;) {
        need(22);
        const n = Math.max(1, Math.min(show.length - i, Math.floor((272 - y) / 6.5) - 2));
        y = table(doc, y, ['Tag', 'geübt unter dem Namen', 'Modus', 'Runden', 'Zeit'], show.slice(i, i + n), [28, 62, 44, 20, 24]); i += n;
      }
      if (rows.length > 60) { doc.setFontSize(8); doc.setTextColor(C.muted); doc.text(`… und ${rows.length - 60} weitere Zeilen`, M, y - 2); y += 3; }
    }
    return y;
  }

  // ---------- Lernnachweis für eine Runde ----------
  function session(s) {
    if (!ready()) return;
    if (s.extra && s.extra.exam && s.typedLog && s.typedLog.tokens) { examSession(s); return; }
    const doc = newDoc();
    const info = MODES[s.mode];
    s = Object.assign({}, s, { name: s.name || App.playerName(), settings: Array.isArray(s.settings) ? s.settings : [], problems: Array.isArray(s.problems) ? s.problems : [] });
    const who = s.name + (s.klasse ? ' · Klasse ' + s.klasse : '');
    header(doc, 'Lernnachweis', `10-Finger-Schreiben · ${info.label}`, who);
    let y = 42;
    y = infoBlock(doc, y, [
      ['Name', s.name],
      ...(s.klasse ? [['Klasse', s.klasse]] : []),
      ['Datum, Uhrzeit', formatDateTime(s.date)],
      ['Übung', info.label + (s.detail ? ' – ' + s.detail : '')],
      ['Übungszeit', Results.formatDuration(s.seconds)],
      ...(s.unverified ? [['Hinweis', 'Aus einer älteren Sicherungsdatei übernommen – nicht geprüft']] : [])
    ]);
    y = teacherBox(doc, y - 2);
    if (s.extra && s.extra.own) y = ownText(doc, y, s.extra.noScore);
    y = sectionTitle(doc, y + 1, 'Ergebnis');
    // Runden ohne gespeicherte Ergebnis-Kästen (z. B. aus einer Datei): aus den Messwerten bilden
    const stats = Array.isArray(s.stats) && s.stats.length ? s.stats
      : Object.entries(info.metrics).filter(([k]) => typeof (s.metrics || {})[k] === 'number').map(([k, d]) => [d.label, metricText(s.mode, k, s.metrics[k]), k]);
    y = statBoxes(doc, y, stats, s.newRecords);
    if (s.newRecords && s.newRecords.length) {
      doc.setFont('AH', 'bold'); doc.setFontSize(10); doc.setTextColor(C.ok);
      doc.text('Neuer persönlicher Rekord: ' + s.newRecords.map(m => info.metrics[m].label).join(', '), M, y);
      y += 6;
    }
    // zwei Spalten: Einstellungen | Problem-Tasten
    const colW = (PAGE_W - 2 * M - 8) / 2;
    const yStart = y + 2;
    let yl = sectionTitle(doc, yStart, 'Einstellungen');
    yl = settingsTable(doc, yl, s.settings, M, colW);
    doc.setFont('AH', 'bold'); doc.setFontSize(13); doc.setTextColor(C.text);
    doc.text('Daran noch arbeiten', M + colW + 8, yStart);
    doc.setDrawColor(C.primary); doc.setLineWidth(0.6);
    doc.line(M + colW + 8, yStart + 1.8, M + colW + 26, yStart + 1.8); doc.setLineWidth(0.2);
    const yr = problemKeys(doc, yStart + 9, s.problems, M + colW + 8, colW);
    y = Math.max(yl, yr) + 4;

    // Lernkurve + Übersicht – immer auf derselben Seite, bei wenig Platz kleiner
    const all = History.forMode(s.mode);
    const hasTyped = s.mode === 'speed' && s.typedLog && s.typedLog.length;
    const bottom = 282;
    const room = bottom - (y + 7) - 16;
    if (room >= 16) {
      y = sectionTitle(doc, y, `Lernkurve ${info.label} (letzte ${Math.min(20, all.length)} Runden)`);
      y = chart(doc, y, chartData(s.mode, 20), Math.max(16, Math.min(50, room)));
    }
    if (y < bottom - 2) {
      const total = all.reduce((a, x) => a + (x.seconds || 0), 0);
      const best = History.best(s.mode, info.main);
      doc.setFont('AH', 'normal'); doc.setFontSize(10); doc.setTextColor(C.text);
      doc.text(`Runden in diesem Modus: ${all.length}   ·   Übungszeit gesamt: ${formatMinutes(total)}   ·   ` +
        `Bester Wert (${info.metrics[info.main].label}): ${best === null ? '–' : metricText(s.mode, info.main, best)}`, M, y);
    }
    const deferChart = false;
    footer(doc, new Date());
    if (hasTyped) typedPages(doc, s, deferChart);
    if (s.mode === 'story' && s.typedLog && s.typedLog.scenes) storyPages(doc, s);
    doc.save(fileName(s.name, info.label, s.date));
  }

  // ---------- Tempo-Test: getippter Text (ab Seite 2) ----------
  // weiß = richtig, gelb = richtig verbessert, rot = bis zum Ende falsch
  function typedPages(doc, s, withChart) {
    const COL = { fixed: '#fde68a', wrong: '#fca5a5' };
    const log = s.typedLog;
    const count = st => log.filter(x => x[1] === st).length;
    const startPage = () => {
      doc.addPage();
      header(doc, 'Getippter Text', `Tempo-Test · ${formatDateTime(s.date)}`, s.name + (s.klasse ? ' · Klasse ' + s.klasse : ''));
      return 42;
    };
    let y = startPage();
    if (withChart) {
      const all = History.forMode('speed');
      y = sectionTitle(doc, y, `Lernkurve Tempo-Test (letzte ${Math.min(20, all.length)} Runden)`);
      y = chart(doc, y, chartData('speed', 20), 45) + 2;
    }
    y = sectionTitle(doc, y, 'So wurde getippt');
    // Legende
    doc.setFont('AH', 'normal'); doc.setFontSize(10);
    let lx = M;
    [['#ffffff', `richtig (${count('ok')})`], [COL.fixed, `richtig verbessert (${count('fixed')})`], [COL.wrong, `falsch geblieben (${count('wrong')})`]].forEach(([c, t]) => {
      doc.setFillColor(c); doc.setDrawColor(C.border);
      doc.roundedRect(lx, y - 3.6, 5, 5, 1, 1, 'FD');
      doc.setTextColor(C.text);
      doc.text(t, lx + 7, y);
      lx += 9 + doc.getTextWidth(t) + 6;
    });
    y += 5;
    doc.setFontSize(8.5); doc.setTextColor(C.muted);
    doc.text('Bei roten Stellen steht das Zeichen, das getippt wurde. Ein falsches Leerzeichen erscheint als „·“, ein Leerzeichen an falscher Stelle als „_“.', M, y);
    y += 7;

    const FS = 11.5, LH = 7.2, maxX = PAGE_W - M;
    doc.setFont('AH', 'normal'); doc.setFontSize(FS);
    // in Wörter aufteilen (Leerzeichen bleibt am Wortende), damit nur zwischen Wörtern umgebrochen wird
    const words = [];
    let cur = [];
    for (const item of log) {
      cur.push(item);
      if (item[2] === ' ') { words.push(cur); cur = []; }
    }
    if (cur.length) words.push(cur);
    const shown = ([ch, st, exp]) => {
      if (st !== 'wrong') return ch;
      if (exp === ' ') return ch === ' ' ? '·' : ch;   // statt Leerzeichen etwas anderes getippt
      return ch === ' ' ? '_' : ch;
    };
    const width = w => w.reduce((a, it) => a + doc.getTextWidth(shown(it)), 0);
    let x = M;
    for (const w of words) {
      if (x + width(w) > maxX && x > M) { x = M; y += LH; }
      if (y > 278) { footer(doc, new Date()); y = startPage() + 4; doc.setFont('AH', 'normal'); doc.setFontSize(FS); x = M; }
      for (const it of w) {
        const ch = shown(it), cw = doc.getTextWidth(ch);
        if (it[1] !== 'ok') { doc.setFillColor(COL[it[1]]); doc.rect(x - 0.1, y - 4.6, cw + 0.2, 6.2, 'F'); }
        doc.setTextColor(it[1] === 'wrong' ? '#9f1239' : C.text);
        if (ch !== ' ') doc.text(ch, x, y);
        x += cw;
      }
    }
    footer(doc, new Date());
  }

  // ---------- Tipp-Abenteuer: getippte Geschichte mit Fehlern (ab Seite 2) ----------
  // gelb = verbessert (klein darüber: was zuerst getippt wurde), rot = falsch geblieben (klein darüber: was richtig wäre)
  function storyPages(doc, s) {
    const BG = { f: '#fde68a', w: '#fca5a5' }, UP = { f: '#b45309', w: '#15803d' }, FS = 11.5, SM = 7, LH = 8.6, maxX = PAGE_W - M;
    const scenes = s.typedLog.scenes, c = StoryLog.counts(scenes), page = () => { doc.addPage(); header(doc, 'Getippter Text', `Tipp-Abenteuer · ${formatDateTime(s.date)}`, s.name + (s.klasse ? ' · Klasse ' + s.klasse : '')); return 42; };
    let y = page(), x = M;
    const need = h => { if (y + h > 280) { footer(doc, new Date()); y = page() + 4; x = M; } };
    y = sectionTitle(doc, y, 'So wurde die Geschichte getippt');
    doc.setFont('AH', 'bold'); doc.setFontSize(11); doc.setTextColor(C.text); doc.text(doc.splitTextToSize(String(s.detail || ''), maxX - M)[0] || '', M, y); y += 6;
    doc.setFont('AH', 'normal'); doc.setFontSize(10);
    doc.text(`${c.chars} Zeichen · ${c.fixed} ${c.fixed === 1 ? 'Stelle' : 'Stellen'} verbessert · ${c.wrong} ${c.wrong === 1 ? 'Stelle' : 'Stellen'} falsch geblieben`, M, y); y += 10;
    let lx = M;
    [['f', 'x', 'a', 'verbessert (klein darüber: zuerst getippt)'], ['w', 'a', 'x', 'falsch geblieben (klein darüber: so wäre es richtig)']].forEach(([k, up, t, label]) => {
      doc.setFillColor(BG[k]); doc.rect(lx, y - 4.2, 4.5, 5.6, 'F'); doc.setFontSize(SM); doc.setTextColor(UP[k]); doc.text(up, lx + 1.3, y - 4.8);
      doc.setFontSize(10); doc.setTextColor(C.text); doc.text(t, lx + 1.3, y); doc.text(label, lx + 6.5, y); lx += 11 + doc.getTextWidth(label);
    });
    y += 9.5;
    // Text in Wörter teilen: jedes Wort ist eine Liste aus [Art, Text, klein darüber]
    const wordsOf = t => {
      const out = [[]]; const put = (k, a, b) => out[out.length - 1].push([k, a, b]);
      for (const p of t) {
        if (typeof p !== 'string') { put(p[0], StoryLog.vis(p[1]), StoryLog.vis(p[2])); if (p[1] === ' ') out.push([]); continue; }
        p.split(/(?<= )/).forEach(w => { put('', w); if (w.endsWith(' ')) out.push([]); });
      }
      return out.filter(w => w.length);
    };
    const partW = ([k, a, b]) => { doc.setFontSize(FS); const w = doc.getTextWidth(a); if (!k) return w; doc.setFontSize(SM); return Math.max(w, doc.getTextWidth(b) + 0.6); };
    for (const sc of scenes) {
      need(LH * 2); x = M;
      doc.setFont('AH', 'bold'); doc.setFontSize(9); doc.setTextColor(C.muted); doc.text(`Szene ${sc.n}`, M, y); y += 7.4;
      doc.setFont('AH', 'normal');
      for (const w of wordsOf(sc.t)) {
        const ws = w.map(partW), full = ws.reduce((a, b) => a + b, 0);
        if (x + full > maxX && x > M) { x = M; y += LH; need(2); }
        w.forEach(([k, a, b], i) => {
          if (k) { doc.setFillColor(BG[k]); doc.rect(x, y - 4.3, ws[i], 5.7, 'F'); doc.setFontSize(SM); doc.setTextColor(UP[k]); doc.text(b, x + (ws[i] - doc.getTextWidth(b)) / 2, y - 4.7); }
          doc.setFontSize(FS); doc.setTextColor(k === 'w' ? '#9f1239' : C.text); if (a.trim()) doc.text(a, k ? x + (ws[i] - doc.getTextWidth(a)) / 2 : x, y); x += ws[i];
        });
      }
      if (sc.z) { doc.setFontSize(9); doc.setTextColor(C.muted); if (x + 26 > maxX) { x = M; y += LH; need(2); } doc.text('(hier beendet)', x + 2, y); }
      y += LH - 1;
      if (sc.w) { need(LH); doc.setFont('AH', 'bold'); doc.setFontSize(10.5); doc.setTextColor(C.primary); doc.text('» ' + sc.w + (sc.k ? '  (angeklickt)' : ''), M + 6, y); y += LH; }
      y += 1.5;
    }
    footer(doc, new Date());
  }

  // ---------- Übersicht über alle Modi ----------
  function overview() {
    if (!ready()) return;
    const doc = newDoc();
    const now = new Date();
    const name = App.playerName();
    const who = App.playerName() + (App.playerClass() ? ' · Klasse ' + App.playerClass() : '');
    header(doc, 'Übungsübersicht', '10-Finger-Schreiben · alle Modi', who);
    const hist = History.all();
    let y = infoBlock(doc, 42, [
      ['Name', name],
      ...(App.playerClass() ? [['Klasse', App.playerClass()]] : []),
      ['Erstellt am', formatDateTime(now)],
      ['Runden gesamt', String(History.total())],
      ['Übungszeit gesamt', formatMinutes(History.practiceSeconds())]
    ]);
    y = teacherBox(doc, y - 2);
    y = sectionTitle(doc, y + 2, 'Persönliche Rekorde');
    const stats = Object.keys(MODES).filter(m => !MODES[m].hidden).map(m => {
      const info = MODES[m];
      const b = History.best(m, info.main);
      return [`${info.label} (${info.metrics[info.main].label})`, b === null ? '–' : metricText(m, info.main, b), null];
    });
    y = statBoxes(doc, y, stats.slice(0, 4), []);
    y = statBoxes(doc, y - 3, stats.slice(4), []);
    for (const m of Object.keys(MODES)) {
      if (MODES[m].hidden || !History.forMode(m).length) continue;
      if (y > 235) { footer(doc, now); doc.addPage(); header(doc, 'Übungsübersicht', '10-Finger-Schreiben · alle Modi', who); y = 44; }
      y = sectionTitle(doc, y + 2, `Lernkurve ${MODES[m].label} (${History.forMode(m).length} Runden)`);
      y = chart(doc, y, chartData(m, 20), 42);
    }
    y = accountsPart(doc, y, hist, () => { footer(doc, now); doc.addPage(); header(doc, 'Übungsübersicht', '10-Finger-Schreiben · alle Modi', who); return 44; }, true);
    footer(doc, now);
    doc.save(fileName(name, 'Uebersicht', now));
  }

  // ---------- Lernstandsbericht: letzte 30 Tage ----------
  function barChart(doc, y, bars, goalMin, h = 48) {
    const x0 = M, w = PAGE_W - 2 * M, L = 12, R = 4, T = 5, B = 9;
    doc.setFillColor('#ffffff'); doc.setDrawColor(C.border);
    doc.roundedRect(x0, y, w, h, 3, 3, 'FD');
    const iw = w - L - R, ih = h - T - B;
    const max = Math.max(goalMin * 1.2, ...bars.map(b => b.min), 10);
    const top = Math.ceil(max / 10) * 10;
    const Y = v => y + T + ih - (v / top) * ih;
    doc.setFontSize(7); doc.setTextColor(C.muted); doc.setDrawColor(C.border);
    for (let i = 0; i <= 4; i++) { const v = (top * i) / 4; doc.line(x0 + L, Y(v), x0 + w - R, Y(v)); doc.text(Math.round(v) + '', x0 + L - 1.5, Y(v) + 1, { align: 'right' }); }
    const bw = iw / bars.length;
    bars.forEach((b, i) => {
      const bx = x0 + L + i * bw;
      if (b.min > 0) {
        doc.setFillColor(b.min >= goalMin ? C.ok : C.primary);
        doc.rect(bx + bw * 0.15, Y(b.min), bw * 0.7, Y(0) - Y(b.min), 'F');
      }
      if (b.ach) { doc.setFillColor('#e8b93c'); doc.circle(bx + bw / 2, y + T + 1, 0.9, 'F'); }
      if (i % 3 === 0 || i === bars.length - 1) { doc.setTextColor(C.muted); doc.text(b.label, bx + bw / 2, y + h - 3, { align: 'center' }); }
    });
    doc.setDrawColor(C.danger); doc.setLineWidth(0.4); doc.setLineDashPattern([1.5, 1.2], 0);
    doc.line(x0 + L, Y(goalMin), x0 + w - R, Y(goalMin));
    doc.setLineDashPattern([], 0); doc.setLineWidth(0.2);
    doc.setFontSize(8);
    const ly = y + h + 4;
    doc.setFillColor(C.primary); doc.rect(x0 + L, ly - 2.4, 2.6, 2.6, 'F');
    doc.setTextColor(C.primary); doc.text('Minuten geübt', x0 + L + 4, ly);
    doc.setFillColor(C.ok); doc.rect(x0 + L + 32, ly - 2.4, 2.6, 2.6, 'F');
    doc.setTextColor(C.ok); doc.text('Tagesziel erreicht', x0 + L + 36, ly);
    doc.setTextColor(C.danger); doc.text(`- - Tagesziel (${goalMin} Min.)`, x0 + L + 70, ly);
    doc.setFillColor('#e8b93c'); doc.circle(x0 + L + 113, ly - 1.1, 1.1, 'F');
    doc.setTextColor('#b8862b'); doc.text('Erfolg erreicht', x0 + L + 116, ly);
    return y + h + 9;
  }

  function table(doc, y, head, rows, widths) {
    const x0 = M;
    doc.setFillColor(C.panel); doc.setDrawColor(C.border);
    doc.rect(x0, y, PAGE_W - 2 * M, 7, 'FD');
    doc.setFont('AH', 'bold'); doc.setFontSize(8.5); doc.setTextColor(C.muted);
    let x = x0 + 2;
    head.forEach((h, i) => { doc.text(h, x, y + 4.8); x += widths[i]; });
    y += 7;
    doc.setFont('AH', 'normal'); doc.setTextColor(C.text); doc.setFontSize(9);
    rows.forEach((r, k) => {
      if (k % 2) { doc.setFillColor('#fbfcfe'); doc.rect(x0, y, PAGE_W - 2 * M, 6.5, 'F'); }
      let xx = x0 + 2;
      r.forEach((c, i) => { doc.text(String(c), xx, y + 4.5); xx += widths[i]; });
      y += 6.5;
    });
    doc.setDrawColor(C.border); doc.line(x0, y, PAGE_W - M, y);
    return y + 6;
  }

  // Kennwert „W7“ (0–100): Wie lief die letzte Woche, gemessen an der eigenen Leistung davor? 30 Punkte = gleich gut wie vorher.
  //  • Fortschritt, 0–60 Punkte: Tempo mal Genauigkeit im Tempo-Test und in den Lektionen, mittlerer Wert (Median) der letzten
  //    7 Tage gegen die 4 Wochen davor. 30 = unverändert, je 1 % besser oder schlechter 1,5 Punkte mehr oder weniger.
  //    Schwankt jemand stark, zählt der Unterschied weniger – so entscheidet nicht der Zufall. Spielpunkte zählen nicht.
  //  • Fleiß, 0–40 Punkte: Übungszeit (volle 25 Punkte ab 100 Minuten) und Übungstage (3 je Tag, höchstens 15).
  //  Ohne genug vergleichbare Runden (je mindestens 3 Runden und 5 Minuten) gibt es keinen Wert.
  function weekScore() {
    const H = History.all(), now = Date.now(), D = 864e5, age = r => now - new Date(r.date);
    const checked = H.some(r => r.mode === 'lesson' && r.extra && r.extra.checkApm);
    const good = r => (r.mode === 'speed' || r.mode === 'lesson') && (r.mode !== 'lesson' || !checked || (r.extra && r.extra.checkApm)) && r.seconds >= 30 && r.metrics.apm > 0 && !(r.extra && (r.extra.noScore || r.extra.own));
    // Lektionen: verglichen wird nur der Prüfsatz am Ende, der immer gleich ist
    const val = r => r.extra && r.extra.checkApm ? r.extra.checkApm * (r.extra.checkAcc || 0) / 100 : r.metrics.apm * (r.metrics.acc || 0) / 100;
    const median = a => { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
    const enough = a => a.length >= 3 && a.reduce((x, r) => x + r.seconds, 0) >= 300;
    const week = H.filter(r => age(r) < 7 * D);
    let wSum = 0, sum = 0;
    for (const mode of ['speed', 'lesson']) {
      let c = week.filter(r => r.mode === mode && good(r)), b = H.filter(r => r.mode === mode && good(r) && age(r) >= 7 * D && age(r) < 35 * D);
      if (!b.length && c.length >= 6) { const h = c.length >> 1; b = c.slice(0, h); c = c.slice(h); }   // neu dabei: erste gegen zweite Hälfte der Woche
      if (!enough(c) || !enough(b)) continue;
      const cv = c.map(val), bv = b.map(val), mb = median(bv), rel = (median(cv) - mb) / Math.max(1, mb);
      const spread = 1.48 * median(bv.map(v => Math.abs(v - mb))) / Math.max(1, mb), noise = Math.max(0.02, spread) * Math.sqrt(1 / cv.length + 1 / bv.length);
      const trust = rel * rel / (rel * rel + noise * noise), w = c.reduce((x, r) => x + r.seconds, 0);
      sum += rel * trust * w; wSum += w;
    }
    if (!wSum) return null;
    const minutes = week.reduce((a, r) => a + (r.seconds || 0), 0) / 60, days = new Set(week.map(r => new Date(r.date).toDateString())).size;
    return Math.round(Math.max(0, Math.min(60, 30 + sum / wSum * 150)) + Math.min(25, minutes / 4) + Math.min(15, days * 3));
  }

  // Wo steht das Kind bei den Lektionen?
  function lessonLine() {
    const lp = Store.get('lessonProgress', {}), done = BASE_LEVELS.filter(l => lp[l.id] && lp[l.id].stars >= 1), three = done.filter(l => lp[l.id].stars >= 3).length;
    if (!done.length) return `noch keine von ${BASE_LEVELS.length} geschafft`;
    const next = BASE_LEVELS.findIndex(l => !(lp[l.id] && lp[l.id].stars >= 1));
    return `${done.length} von ${BASE_LEVELS.length} geschafft, davon ${three} mit 3 Sternen` + (next >= 0 ? ` · als Nächstes: Lektion ${next + 1}` : '');
  }

  function report30() {
    if (!ready()) return;
    const doc = newDoc();
    const now = new Date();
    const from = new Date(now); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - 29);
    const name = App.playerName();
    const who = name + (App.playerClass() ? ' · Klasse ' + App.playerClass() : '');
    const range = `${from.toLocaleDateString('de-DE')} – ${now.toLocaleDateString('de-DE')}`;
    const title = 'Lernstandsbericht', sub = 'Die letzten 30 Tage · ' + range;
    header(doc, title, sub, who);
    const list = History.all().filter(r => new Date(r.date) >= from);
    const goalMin = Settings.get().dailyGoal || 20;
    const dayData = Calendar.days(), dayGoals = Store.get('goalDays', {});
    const bars = [];
    let practiceDays = 0, goalDays = 0;
    for (let i = 0; i < 30; i++) {
      const d = new Date(from); d.setDate(from.getDate() + i);
      const info = dayData[Calendar.key(d)];
      const min = info ? Math.round(info.sec / 60) : 0;
      if (info && info.sec > 0) practiceDays++;
      if (info && info.sec >= (dayGoals[Calendar.key(d)] || goalMin) * 60) goalDays++;   // das Ziel, das an dem Tag galt
      bars.push({ min, ach: !!(info && info.ach.length), label: d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) });
    }
    const sec = list.reduce((a, r) => a + (r.seconds || 0), 0);
    const got = Store.get('achievements', {});
    const achIn = Achievements.LIST.filter(a => got[a.id] && new Date(got[a.id]) >= from).sort((a, b) => got[a.id].localeCompare(got[b.id]));
    const accs = list.filter(r => !(r.extra && r.extra.noScore)).map(r => typeof r.metrics.acc === 'number' ? r.metrics.acc : typeof r.metrics.hitRate === 'number' ? r.metrics.hitRate : null).filter(v => v !== null);
    let y = infoBlock(doc, 42, [
      ['Name', name],
      ...(App.playerClass() ? [['Klasse', App.playerClass()]] : []),
      ['Zeitraum', range],
      ['Übungstage', `${practiceDays} von 30 Tagen (Tagesziel ${goalMin} Min. an ${goalDays} Tagen erreicht)`],
      ['Übungszeit', `${formatMinutes(sec)} in ${list.length} Runde${list.length === 1 ? '' : 'n'}` + (practiceDays ? ` · Ø ${formatMinutes(sec / practiceDays)} pro Übungstag` : '')],
      ['Ø Genauigkeit', accs.length ? Genau.text(Math.floor(accs.reduce((a, b) => a + b, 0) / accs.length * 100) / 100) : '–'],
      ['Lektionen', lessonLine()],
      ['Neue Erfolge', String(achIn.length)],
      ...(list.some(r => r.unverified) ? [['Hinweis', `${list.filter(r => r.unverified).length} Runden aus einer älteren Sicherungsdatei – nicht geprüft`]] : [])
    ]);
    const w7 = weekScore();
    y = teacherBox(doc, y - 2, w7 === null ? { label: 'W7', sub: 'zu wenig Daten', value: '–' } : { label: 'W7', sub: 'von 100', value: w7 });
    y = sectionTitle(doc, y + 2, 'Wie oft und wie lange? (Minuten pro Tag)');
    y = barChart(doc, y, bars, goalMin);

    y = sectionTitle(doc, y + 3, 'Wie gut? (alle Spiele und Tests)');
    const rows = [];
    for (const m of Object.keys(MODES)) {
      const rs = list.filter(r => r.mode === m);
      if (!rs.length) continue;
      const info = MODES[m], mk = info.main, md = info.metrics[mk];
      const vals = rs.map(r => r.metrics[mk]).filter(v => typeof v === 'number');
      const best = vals.length ? (md.better === 'low' ? Math.min(...vals.filter(v => v > 0)) : Math.max(...vals)) : '–';
      const half = Math.ceil(vals.length / 2);
      const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
      let trend = '–';
      if (vals.length >= 4) {
        const d = avg(vals.slice(half)) - avg(vals.slice(0, half));
        const good = md.better === 'low' ? d < 0 : d > 0;
        trend = Math.abs(d) < Math.max(1, avg(vals) * 0.03) ? 'gleich' : good ? 'besser' : 'schwächer';
      }
      const ra = rs.map(r => typeof r.metrics.acc === 'number' ? r.metrics.acc : r.metrics.hitRate).filter(v => typeof v === 'number');
      const lv = Math.max(0, ...rs.map(r => (r.extra && r.extra.level) || 0));
      rows.push([`${info.label}`, rs.length, formatMinutes(rs.reduce((a, r) => a + (r.seconds || 0), 0)),
        `${best === '–' ? best : metricText(m, mk, best)} ${md.label}`, ra.length ? Genau.text(Math.floor(avg(ra) * 100) / 100) : '–', lv ? 'Level ' + lv : '–', trend]);
    }
    if (rows.length) y = table(doc, y, ['Modus', 'Runden', 'Zeit', 'Bestwert', 'Ø Genauigk.', 'Höchstes', 'Entwicklung'], rows, [30, 15, 20, 46, 22, 22, 23]);
    else { doc.setFontSize(10); doc.setTextColor(C.muted); doc.text('In den letzten 30 Tagen wurde noch nicht geübt.', M, y + 4); y += 10; }

    // neue Seite nur, wenn danach wirklich etwas kommt; leere Seiten werden am Ende entfernt
    const ops = () => doc.internal.pages[doc.internal.getCurrentPageInfo().pageNumber].length;
    let headOps = null; const empty = [];
    const newPage = () => { footer(doc, now); doc.addPage(); header(doc, title, sub, who); headOps = ops(); y = 44; };
    const markEmpty = () => { if (headOps !== null && ops() === headOps) empty.push(doc.internal.getCurrentPageInfo().pageNumber); };
    for (const m of Object.keys(MODES)) {
      const rs = list.filter(r => r.mode === m);
      if (rs.length < 2 || MODES[m].hidden) continue;
      if (y > 232) newPage();
      const info = MODES[m];
      const second = Object.keys(info.metrics).find(k => k !== info.main && info.metrics[k].unit === ' %');
      y = sectionTitle(doc, y + 2, `${info.label}: Verlauf (${rs.length} Runde${rs.length === 1 ? '' : 'n'})`);
      y = chart(doc, y, {
        mode: m,
        main: { key: info.main, label: info.metrics[info.main].label, unit: info.metrics[info.main].unit || '', better: info.metrics[info.main].better },
        second: second ? { key: second, label: info.metrics[second].label } : null,
        points: rs.slice(-30).map(r => ({ date: new Date(r.date), main: r.metrics[info.main] || 0, second: second ? r.metrics[second] || 0 : null }))
      }, 40);
    }
    // Schwächentraining (ohne Wertung): was wurde wie lange trainiert?
    const wl = list.filter(r => r.mode === 'weak');
    if (wl.length) {
      if (y > 240) newPage();
      y = sectionTitle(doc, y + 2, `Schwächentraining (${wl.length}× · ${formatMinutes(wl.reduce((a, r) => a + (r.seconds || 0), 0))})`);
      y = weakTable(doc, y, wl);
    }
    if (achIn.length) {
      // nur die 5 schwierigsten neuen Erfolge (höchste Stufe innerhalb ihrer Reihe)
      const per = {}; Achievements.LIST.forEach(a => { per[a.cat] = (per[a.cat] || 0) + 1; });
      const hard = achIn.slice().sort((a, b) => (b.tier / per[b.cat]) - (a.tier / per[a.cat]) || b.tier - a.tier).slice(0, 5);
      if (y > 250) newPage();
      y = sectionTitle(doc, y + 2, `Die schwierigsten neuen Erfolge (${hard.length} von ${achIn.length})`);
      doc.setFontSize(9.5); doc.setTextColor(C.text);
      for (const a of hard) {
        if (y > 278) newPage();
        doc.setFont('AH', 'bold');
        const l = doc.splitTextToSize(plainText(a.title), 50);
        doc.setFont('AH', 'normal');
        const r = doc.splitTextToSize(`Stufe ${a.tier} von ${per[a.cat]} · ${new Date(got[a.id]).toLocaleDateString('de-DE')} · ${plainText(a.desc)}`, PAGE_W - 2 * M - 54);
        doc.setFont('AH', 'bold'); doc.text(l, M, y);
        doc.setFont('AH', 'normal'); doc.text(r, M + 54, y);
        y += Math.max(l.length, r.length) * 4.4 + 2.2;
      }
    }
    y = accountsPart(doc, y, list, () => { newPage(); return y; });
    markEmpty();
    footer(doc, now);
    empty.sort((a, b) => b - a).forEach(p => { if (p > 1) doc.deletePage(p); });
    doc.save(fileName(name, 'Lernstand_30_Tage', now));
  }

  // ---------- Urkunde für einen Erfolg ----------
  // Tabelle: welche Schwächen wie lange trainiert wurden
  function weakTable(doc, y, sessions) {
    const per = {};
    sessions.forEach(r => weakList(r).forEach(w => { const o = per[w.title] = per[w.title] || { secs: 0, n: 0, err: 0 }; o.secs += w.secs || 0; o.n++; o.err += w.errors || 0; }));
    const rows = Object.entries(per).sort((a, b) => b[1].secs - a[1].secs).map(([t, o]) => [t, o.n, formatMinutes(o.secs), o.err]);
    if (!rows.length) return y;
    return table(doc, y, ['Schwerpunkt', 'Mal trainiert', 'Zeit', 'Fehler dabei'], rows, [82, 30, 30, 36]);
  }
  // Eigenes Protokoll des Schwächentrainings (kein Lernnachweis)
  function weakLog() {
    if (!ready()) return;
    const doc = newDoc();
    const now = new Date();
    const name = App.playerName() || 'Gast';
    const who = name + (App.playerClass() ? ' · Klasse ' + App.playerClass() : '');
    const list = History.forMode('weak');
    header(doc, 'Schwächentraining', 'Protokoll: was wurde wie lange trainiert', who);
    let y = infoBlock(doc, 42, [
      ['Name', name], ...(App.playerClass() ? [['Klasse', App.playerClass()]] : []),
      ['Erstellt am', formatDateTime(now)], ['Trainings', String(list.length)],
      ['Zeit gesamt', formatMinutes(list.reduce((a, r) => a + (r.seconds || 0), 0))]
    ]);
    y = sectionTitle(doc, y + 2, 'Schwerpunkte gesamt');
    y = weakTable(doc, y, list);
    y = sectionTitle(doc, y + 4, 'Alle Trainings');
    const rows = list.slice().reverse().map(r => [formatDateTime(r.date), (t => t.length > 58 ? t.slice(0, 56) + ' …' : t)(weakList(r).map(w => w.title).join(', ') || r.detail || '–'),
      formatMinutes(r.seconds || 0), Genau.text(r.metrics.acc)]);
    const head = ['Datum', 'Schwerpunkte', 'Zeit', 'Genauigkeit'], widths = [36, 96, 22, 24];
    for (let i = 0; i < rows.length; i += 30) {
      if (i) { footer(doc, now); doc.addPage(); header(doc, 'Schwächentraining', 'Protokoll (Fortsetzung)', who); y = 44; }
      y = table(doc, y, head, rows.slice(i, i + 30), widths);
    }
    doc.setFontSize(8.5); doc.setTextColor(C.muted);
    doc.text('Das Schwächentraining ist eine freiwillige Zusatzübung ohne Wertung. Die Zeit zählt zur Übungszeit.', M, Math.min(y + 6, 284));
    footer(doc, now);
    doc.save(fileName(name, 'Schwaechentraining', now));
  }

  function achievement(a, dateIso) {
    if (!ready()) return;
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
    doc.addFileToVFS('AH-Regular.ttf', PDF_FONTS.regular); doc.addFileToVFS('AH-Bold.ttf', PDF_FONTS.bold);
    doc.addFont('AH-Regular.ttf', 'AH', 'normal'); doc.addFont('AH-Bold.ttf', 'AH', 'bold');
    const W = 297, H = 210, cx = W / 2;
    const TIER = [['#b06e3c', '#e9b98a', 'Bronze'], ['#b06e3c', '#e9b98a', 'Bronze'], ['#7d8a9c', '#d6dde7', 'Silber'], ['#7d8a9c', '#d6dde7', 'Silber'], ['#c99a2e', '#f6dd84', 'Gold']];
    const [dark, light, metal] = a.epic ? ['#3a6fd8', '#bdefff', 'Diamant (Legende)'] : (TIER[Math.min(a.tier, 5) - 1] || TIER[0]);
    // Rahmen
    doc.setFillColor('#fffdf6'); doc.rect(0, 0, W, H, 'F');
    doc.setDrawColor(dark); doc.setLineWidth(2.2); doc.rect(9, 9, W - 18, H - 18);
    doc.setLineWidth(0.6); doc.rect(13, 13, W - 26, H - 26);
    // Medaille (Bänder + Scheibe)
    doc.setFillColor(C.primary); doc.triangle(cx - 16, 26, cx - 4, 26, cx - 12, 62, 'F');
    doc.setFillColor(C.primary2); doc.triangle(cx + 16, 26, cx + 4, 26, cx + 12, 62, 'F');
    doc.setFillColor(dark); doc.circle(cx, 62, 17, 'F');
    doc.setFillColor(light); doc.circle(cx, 62, 14, 'F');
    doc.setFillColor(dark); doc.circle(cx, 62, 10.5, 'F');
    doc.setFont('AH', 'bold'); doc.setFontSize(15); doc.setTextColor('#ffffff');
    doc.text('Stufe ' + a.tier, cx, 63.8, { align: 'center' });
    doc.setTextColor(C.text); doc.setFontSize(34);
    doc.text('Urkunde', cx, 98, { align: 'center' });
    doc.setFont('AH', 'normal'); doc.setFontSize(13); doc.setTextColor(C.muted);
    doc.text('TippFit · 10-Finger-Training · Erfolg in ' + metal, cx, 106, { align: 'center' });
    doc.setFontSize(14); doc.setTextColor(C.text);
    doc.text('Hiermit wird bestätigt, dass', cx, 120, { align: 'center' });
    doc.setFont('AH', 'bold'); doc.setFontSize(26);
    doc.text(App.playerName() + (App.playerClass() ? ' (Klasse ' + App.playerClass() + ')' : ''), cx, 133, { align: 'center' });
    doc.setFont('AH', 'normal'); doc.setFontSize(14);
    doc.text('den folgenden Erfolg erreicht hat:', cx, 143, { align: 'center' });
    doc.setFont('AH', 'bold'); doc.setFontSize(20); doc.setTextColor(dark);
    doc.text(`„${a.title}“`, cx, 155, { align: 'center' });
    doc.setFont('AH', 'normal'); doc.setFontSize(12); doc.setTextColor(C.muted);
    doc.text(doc.splitTextToSize(a.desc + ' (Bereich: ' + a.cat + ')', 200), cx, 163, { align: 'center' });
    const d = new Date(dateIso);
    doc.setFontSize(12); doc.setTextColor(C.text);
    doc.text('Erreicht am ' + d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ' um ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr', cx, 178, { align: 'center' });
    doc.setDrawColor(C.muted); doc.setLineWidth(0.3);
    doc.line(40, 190, 120, 190); doc.line(W - 120, 190, W - 40, 190);
    doc.setFontSize(9); doc.setTextColor(C.muted);
    doc.text('Unterschrift Lehrkraft', 80, 195, { align: 'center' }); doc.text('Ort, Datum', W - 80, 195, { align: 'center' });
    doc.save(fileName(App.playerName(), 'Urkunde_' + a.title, d));
  }

  // ---------- Abschrift-Prüfung: Blatt zum Abschreiben ----------
  function examSheet({ title, source, text }) {
    if (!ready()) return;
    const doc = newDoc();
    header(doc, 'Abschrift', title, '');
    let y = 44;
    doc.setFont('AH', 'normal'); doc.setFontSize(11); doc.setTextColor(C.text);
    doc.text('Name:', M, y); doc.setDrawColor(C.muted); doc.line(M + 13, y + 0.6, M + 85, y + 0.6);
    doc.text('Klasse:', M + 92, y); doc.line(M + 106, y + 0.6, M + 128, y + 0.6);
    doc.text('Datum:', M + 135, y); doc.line(M + 148, y + 0.6, PAGE_W - M, y + 0.6);
    y += 9;
    doc.setFillColor(C.panel); doc.setDrawColor(C.border);
    doc.setFontSize(9.5);
    const info = doc.splitTextToSize('Schreibe den Text in TippFit ab (Tempo-Test, „Abschrift vom Blatt“). Die Zeit beginnt mit dem ersten Tastendruck. ' +
      'Zeilenumbrüche musst du nicht abschreiben – schreibe einfach mit der Leertaste weiter (kein Enter). Bist du vor dem Ende fertig, fang wieder von vorne an. ' +
      'Rechts steht, wie viele Anschläge (Zeichen mit Leerzeichen) bis zum Zeilenende geschafft sind.', PAGE_W - 2 * M - 8);
    const ih = 5 + info.length * 4.6;
    doc.roundedRect(M, y, PAGE_W - 2 * M, ih, 3, 3, 'FD');
    doc.setTextColor(C.muted);
    doc.text(info, M + 4, y + 5.6, { lineHeightFactor: 1.35 });
    y += ih + 9;
    doc.setFont('AH', 'bold'); doc.setFontSize(14); doc.setTextColor(C.text);
    doc.text(title, M, y); y += 9;
    const FS = 12.5, LH = 8.2, width = PAGE_W - 2 * M - 16;
    doc.setFont('AH', 'normal'); doc.setFontSize(FS);
    const lines = doc.splitTextToSize(text, width);
    let count = 0;
    lines.forEach((ln, i) => {
      if (y > 276) { footer(doc, new Date()); doc.addPage(); header(doc, 'Abschrift', title + ' (Fortsetzung)', ''); y = 46; doc.setFont('AH', 'normal'); doc.setFontSize(FS); }
      count += ln.length + (i < lines.length - 1 ? 1 : 0);
      doc.setTextColor(C.text); doc.setFontSize(FS); doc.text(ln, M, y);
      doc.setTextColor(C.muted); doc.setFontSize(8.5); doc.text(String(count), PAGE_W - M, y, { align: 'right' });
      y += LH;
    });
    if (source) { doc.setFontSize(8.5); doc.setTextColor(C.muted); doc.text('Quelle: ' + source, M, Math.min(y + 4, 282), { maxWidth: PAGE_W - 2 * M }); }
    footer(doc, new Date());
    doc.save(fileName('Abschrift', title, new Date().toISOString()));
  }

  // ---------- Abschrift-Prüfung: Auswertung mit Korrekturzeichen ----------
  function examSession(s) {
    const doc = newDoc();
    const ex = s.extra.exam;
    const who = s.name + (s.klasse ? ' · Klasse ' + s.klasse : '');
    header(doc, 'Abschrift-Prüfung', 'Tempo-Test · Abschrift vom Blatt', who);
    let y = 42;
    const textRow = (s.settings.find(r => r[0] === 'Text') || ['Text', ''])[1];
    y = infoBlock(doc, y, [
      ['Name', s.name], ...(s.klasse ? [['Klasse', s.klasse]] : []),
      ['Datum, Uhrzeit', formatDateTime(s.date)], ['Text', textRow], ['Schreibzeit', Results.formatDuration(s.seconds)],
      ...(s.unverified ? [['Hinweis', 'Aus einer älteren Sicherungsdatei übernommen – nicht geprüft']] : [])
    ]);
    y = teacherBox(doc, y - 2);
    if (s.extra.own) y = ownText(doc, y, s.extra.noScore);
    y = sectionTitle(doc, y + 1, 'Ergebnis');
    const fq = String(ex.fq.toFixed(2)).replace('.', ',') + ' %';
    y = statBoxes(doc, y, [['Anschläge', ex.strokes], ['Fehler', ex.errors], ['Fehlerquote', fq]], []);
    y = sectionTitle(doc, y + 1, 'Einstellungen');
    y = settingsTable(doc, y, s.settings.filter(r => r[0] !== 'Text'), M, PAGE_W - 2 * M);
    footer(doc, new Date());
    examReview(doc, s);
    doc.save(fileName(s.name, 'Abschrift', s.date));
  }

  function examReview(doc, s) {
    const RED = '#c81e2c', GREEN = '#15803d';
    const start = () => { doc.addPage(); header(doc, 'Korrektur', `Abschrift · ${formatDateTime(s.date)}`, s.name + (s.klasse ? ' · Klasse ' + s.klasse : '')); return 44; };
    let y = start();
    y = sectionTitle(doc, y, 'So wurde geschrieben');
    // Legende
    doc.setFont('AH', 'normal'); doc.setFontSize(9); doc.setTextColor(C.muted);
    doc.text(['Rot = Fehler. Grün darüber = so wäre es richtig. Durchgestrichen = zu viel. Rotes Dach (^) = hier fehlt etwas, grün darüber steht was.',
      `„[fehlt: …]“ = ausgelassen: je Wort 1 Fehler, ab ${Exam.SLIP} Wörtern am Stück (Zeile verrutscht) zusammen 1 Fehler. „_“ = Leerzeichen.`,
      'Kleine rote Zahl = Nummer der Stelle, „2×“ dahinter = zählt als 2 Fehler.'], M, y, { lineHeightFactor: 1.4 });
    y += 17;
    const shifts = Exam.handShifts(s.typedLog.tokens);
    if (shifts.length) {
      const t = doc.splitTextToSize(`Hinweis für die Lehrkraft: An ${shifts.length} Stelle${shifts.length === 1 ? '' : 'n'} (blau: „Hand?“) lagen mehrere Anschläge hintereinander genau eine Taste daneben. Wahrscheinlich war die Hand verrutscht. Die Fehler sind normal gezählt, bitte selbst entscheiden.`, PAGE_W - 2 * M - 6);
      doc.setFillColor('#e8f0ff'); doc.setDrawColor(C.primary); doc.roundedRect(M, y - 4, PAGE_W - 2 * M, t.length * 4.4 + 4, 2, 2, 'FD'); doc.setTextColor(C.text); doc.text(t, M + 3, y + 0.5); y += t.length * 4.4 + 7;
    }
    const FS = 11.5, LH = 10.5, maxX = PAGE_W - M;
    const vis = c => c === ' ' ? '_' : c;
    // Wörter als unteilbare Kästchen aus Zeichen-Bausteinen
    const boxes = [];
    let nr = 0;
    const W = (t, size = FS, bold = false) => { doc.setFont('AH', bold ? 'bold' : 'normal'); doc.setFontSize(size); return doc.getTextWidth(t); };
    for (const [ti, t] of s.typedLog.tokens.entries()) {
      if (shifts.some(h => h.from === ti)) boxes.push([{ k: 'hand', s: 'Hand?' }]);
      if (t.k === 'ok') { boxes.push([{ k: 'txt', s: t.s }]); continue; }
      nr++;
      const num = { k: 'nr', s: String(nr) + (t.e > 1 ? ` (${t.e}×)` : '') };
      if (t.k === 'extra') { const ws = t.s.split(' '); ws.forEach((w, i) => boxes.push(i === ws.length - 1 ? [{ k: 'ext', s: w }, num] : [{ k: 'ext', s: w }])); continue; }
      if (t.k === 'skip') { const ws = ('[fehlt: „' + Exam.short(t.c, 80) + '“' + (t.n > 3 ? ` (${t.n} Wörter)` : '') + ']').split(' '); ws.forEach((w, i) => boxes.push(i === ws.length - 1 ? [{ k: 'skip', s: w }, num] : [{ k: 'skip', s: w }])); continue; }
      const b = [];
      t.parts.forEach(p => {
        if (p.t === 'ok') b.push({ k: 'txt', s: p.s });
        else if (p.t === 'sub') b.push({ k: 'sub', s: vis(p.s), c: vis(p.c) });
        else if (p.t === 'ext') b.push({ k: 'ext', s: [...p.s].map(vis).join('') });
        else b.push({ k: 'mis', c: [...p.c].map(vis).join('') });
      });
      b.push(num);
      boxes.push(b);
    }
    const pieceW = p => p.k === 'mis' ? 1.6 : p.k === 'nr' ? W(p.s, 6.5, true) + 0.6 : p.k === 'hand' ? W(p.s, 8, true) + 1 : p.k === 'sub' ? Math.max(W(p.s, FS, true), W(p.c, 8, true)) : W(p.s, FS, p.k !== 'txt' && p.k !== 'skip');
    const space = W(' ');
    let x = M;
    for (const b of boxes) {
      const bw = b.reduce((a, p) => a + pieceW(p), 0);
      if (x + bw > maxX && x > M) { x = M; y += LH; }
      if (y > 280) { footer(doc, new Date()); y = start() + 4; x = M; }
      for (const p of b) {
        const w = pieceW(p);
        if (p.k === 'txt') { doc.setFont('AH', 'normal'); doc.setFontSize(FS); doc.setTextColor(C.text); doc.text(p.s, x, y); }
        else if (p.k === 'hand') { doc.setFont('AH', 'bold'); doc.setFontSize(8); doc.setTextColor(C.primary); doc.text(p.s, x, y - 1); }
        else if (p.k === 'skip') { doc.setFont('AH', 'normal'); doc.setFontSize(FS); doc.setTextColor(GREEN); doc.text(p.s, x, y); }
        else if (p.k === 'ext') { doc.setFont('AH', 'bold'); doc.setFontSize(FS); doc.setTextColor(RED); doc.text(p.s, x, y); doc.setDrawColor(RED); doc.setLineWidth(0.45); doc.line(x, y - 1.4, x + w, y - 1.4); }
        else if (p.k === 'sub') {
          doc.setFont('AH', 'bold'); doc.setFontSize(FS); doc.setTextColor(RED); doc.text(p.s, x + w / 2, y, { align: 'center' });
          doc.setDrawColor(RED); doc.setLineWidth(0.35); doc.line(x, y + 1.1, x + w, y + 1.1);
          doc.setFontSize(8); doc.setTextColor(GREEN); doc.text(p.c, x + w / 2, y - 4.6, { align: 'center' });
        } else if (p.k === 'mis') {
          const cx = x + w / 2;
          doc.setDrawColor(RED); doc.setLineWidth(0.45); doc.line(cx - 1.2, y + 1.3, cx, y - 0.6); doc.line(cx, y - 0.6, cx + 1.2, y + 1.3);
          doc.setFont('AH', 'bold'); doc.setFontSize(8); doc.setTextColor(GREEN); doc.text(p.c, cx, y - 4.6, { align: 'center' });
        } else if (p.k === 'nr') { doc.setFont('AH', 'bold'); doc.setFontSize(6.5); doc.setTextColor(RED); doc.text(p.s, x + 0.3, y - 2.6); }
        x += w;
      }
      x += space;
    }
    doc.setLineWidth(0.2);
    footer(doc, new Date());
  }

  return { weekScore, foreign, session: named(session), overview: named(overview), report30: named(report30), achievement: named(achievement), examSheet: safe(examSheet), weakLog: safe(weakLog) };
})();
