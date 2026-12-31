// =====================================================================
// LABOR, Teil 2: Versuche zum Nachmachen – Schritt für Schritt
// Jeder Versuch: setup(B) baut die Geräte auf, steps sind die Schritte der Checkliste.
//   t Text · m Stoff oder Werkzeug · at [x, y, Breite, Höhe] Stelle auf dem Tisch (x von der Mitte aus, y vom Boden aus, in Zellen)
//   ok(c) prüft, ob der Schritt geschafft ist. „Vormachen“ gibt m an der Stelle at hinein – so geht jeder Versuch auch ohne Maus.
// =====================================================================
(() => {
  const L = window.LabSandbox; if (!L) return;
  const I = L.ids, { E, WALL, SAND, WATER, OIL, FIRE, STEAM, LAVA, STONE, ICE, PLANT, NA, ACID, SALT, BRINE, K, MG, GLASS, MOLTEN, BURNER, H2, ZN, SODA, VINEGAR, CO2, CU, FE, RUST, AL, IRONL, LIME, LN2, O2, FWORK, H2O2, YEAST, FOAM, CAB, CABR, CABG, CABY,
    N2, CH4, CL2, HE, SO2, COAL, SULF, LI, AU, CUO, CUL, ALL, ZNL, BRASS, BRASSL, CUSO4, CUSW, BLUE, CAO, CAOH, LIMEW, MILK, SUGAR, SUGARW, CARAMEL, NAOH, STARCH, IOD, IODB, LUM, LUMG, ALC, HONEY, WOOD, EARTH, MUD, SEED, SNOW, DRYICE, CANDLE, HOT, COLD,
    FILTER, MAGNET, LAMP, ELP, ELN, CEMENT, CONC, FIZZ, GFIRE, YFIRE, RFIRE, KFIRE, COOL, STIR, HEAT, LASER } = I;

  // ---------- Aufbau ----------
  function builder(G, cx, fy) {
    const { gw, gh } = G, at = (x, y) => { const X = cx + x, Y = fy - 1 - y; return X < 0 || X >= gw || Y < 0 || Y >= gh ? -1 : Y * gw + X; };
    const B = {
      G, cx, fy, at,
      f(x0, y0, x1, y1, m, life) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = at(x, y); if (i >= 0) { L.set(G, i, Array.isArray(m) ? m[Math.random() * m.length | 0] : m, life); if (L.M[G.t[i]].T0 === undefined) G.T[i] = L.ROOM; } } return B; },
      cup(x, y, w, h, m = GLASS) { const a = x - (w >> 1), b = a + w - 1; return B.f(a, y, b, y, m).f(a, y, a, y + h, m).f(b, y, b, y + h, m); },
      bell(x, y, w, h, m = GLASS) { const a = x - (w >> 1), b = a + w - 1; return B.f(a, y + h, b, y + h, m).f(a, y, a, y + h, m).f(b, y, b, y + h, m); },
      box(x, y, w, h, m = GLASS) { return B.cup(x, y, w, h, m).bell(x, y, w, h, m); },
      legs(x, w, h) { const a = x - (w >> 1), b = a + w - 1; for (let y = h - 1; y >= 0; y -= 2) B.f(a, y, a, y, WALL).f(b, y, b, y, WALL); return B; },   // durchbrochen, damit Luft an den Brenner kommt
      leer(x, y, w, h) { const a = x - (w >> 1); for (let q = y + 1; q < y + h; q++) for (let p = a + 1; p < a + w - 1; p++) { const i = at(p, q); if (i >= 0 && G.t[i] === E) G.ox[i] = 0; } return B; },   // Luft ohne Sauerstoff
      in(x, y, w, h, m) { const a = x - (w >> 1); return B.f(a + 1, y + 1, a + w - 2, y + h, m); }     // Inhalt eines Gefäßes, das an derselben Stelle steht
    };
    return B;
  }
  // Becher auf einem Dreifuß über dem Brenner
  const kocher = (B, x = 0, w = 40, h = 30) => B.legs(x, w, 10).cup(x, 10, w, h);

  const CATS = [['wasser', '💧', 'Wasser und Lösungen'], ['sauer', '🧪', 'Sauer und basisch'], ['gas', '💨', 'Gase und Luft'], ['feuer', '🔥', 'Feuer und Flammen'], ['metall', '🔩', 'Metalle und Gestein'], ['natur', '🌱', 'Natur und Küche'], ['kalt', '❄️', 'Kalt, hell und laut']];
  const LIST = [];
  const v = (id, cat, name, why, eq, setup, steps) => LIST.push({ id, cat, name, why, eq, setup, steps });
  const s = (t, m, at, ok, o) => Object.assign({ t, m, at, ok }, o);
  const wait = (t, ok, o) => Object.assign({ t, ok }, o);
  const above = (n, id) => c => c.n(id) >= n;

  // ---------- 💧 Wasser und Lösungen ----------
  v('salzwasser', 'wasser', 'Salz verschwindet im Wasser', 'Das Salz ist nicht weg: Es hat sich in winzige, unsichtbare Teilchen zerteilt. Es löst sich beim Rühren schneller.', 'NaCl + Wasser → Salzwasser',
    B => B.cup(0, 0, 44, 34), [
      s('Fülle den Becher etwa zur Hälfte mit Wasser.', WATER, [0, 20, 30, 4], above(420, WATER)),
      s('Streue Kochsalz hinein.', SALT, [0, 24, 26, 3], c => c.used(SALT) >= 60 || c.n(SALT) + c.n(BRINE) >= 60),
      s('Rühre um, bis viel Salzwasser da ist.', STIR, [0, 7, 30, 10], above(150, BRINE)),
      wait('Halte den Zeiger auf die Flüssigkeit: Oben rechts steht jetzt „Salzwasser“.', c => c.look(BRINE), { see: BRINE })
    ]);
  v('eindampfen', 'wasser', 'Salz zurückholen', 'Nur das Wasser verdampft. Das Salz bleibt im Becher zurück. So gewinnt man Salz aus dem Meer.', 'Salzwasser → Wasserdampf + NaCl',
    B => kocher(B, 0, 36, 24), [
      s('Gieße Wasser in den Becher auf dem Dreifuß.', WATER, [0, 24, 24, 4], above(200, WATER)),
      s('Gib Kochsalz dazu und warte, bis es sich löst.', SALT, [0, 26, 24, 3], c => c.n(BRINE) >= 110),
      s('Stelle einen Brenner unter den Becher.', BURNER, [0, 1, 14, 3], above(12, BURNER)),
      wait('Warte: Das Wasser kocht weg, weißes Salz bleibt übrig.', c => c.n(BRINE) < 40 && c.n(SALT) >= 25)
    ]);
  v('kochen', 'wasser', 'Bei 100 °C ist Schluss', 'Wasser wird beim Kochen nicht heißer als 100 °C. Die ganze Wärme wird gebraucht, um aus Wasser Dampf zu machen.', 'H₂O (flüssig) → H₂O (Dampf)',
    B => kocher(B, 0, 36, 28), [
      s('Fülle Wasser in den Becher.', WATER, [0, 26, 24, 4], above(330, WATER)),
      s('Stelle einen Brenner darunter.', BURNER, [0, 1, 14, 3], above(12, BURNER)),
      wait('Halte den Zeiger auf das Wasser und beobachte das Thermometer, bis es kocht.', c => c.ev('kocht') > 25),
      wait('Lass es weiter kochen. Steigt die Temperatur noch?', c => c.ev('kocht') > 60 && c.max(WATER) <= 101)
    ]);
  v('destille', 'wasser', 'Trinkwasser aus Salzwasser', 'Der Dampf enthält kein Salz. An der kalten Platte wird er wieder zu sauberem Wasser und tropft in den zweiten Becher.', 'Salzwasser → Dampf → reines Wasser',
    B => { B.legs(-24, 34, 10).cup(-24, 10, 34, 24); B.f(-41, 34, -41, 52, GLASS).f(-41, 53, 45, 53, GLASS).f(45, 0, 45, 53, GLASS).f(10, 0, 10, 24, GLASS).f(10, 0, 45, 0, GLASS).f(-7, 34, 9, 34, GLASS).f(10, 25, 10, 34, GLASS); for (let x = 12; x <= 44; x++) B.f(x, 50, x, 52, COLD); B.in(-24, 10, 34, 9, BRINE); }, [
      s('Links ist Salzwasser. Stelle einen Brenner darunter.', BURNER, [-24, 1, 14, 3], above(12, BURNER)),
      wait('Beobachte: Dampf steigt auf und zieht nach rechts zur Kühlplatte.', c => c.ev('kondens') > 10),
      wait('Warte, bis sich rechts sauberes Wasser sammelt.', c => c.in(WATER, 11, 1, 44, 24) >= 35)
    ]);
  v('kreislauf', 'wasser', 'Regen im Glaskasten', 'Genau so entsteht Regen: Wasser verdunstet, steigt auf, wird oben kalt und fällt als Tropfen wieder herunter.', 'Wasser → Dampf → Tropfen',
    B => { B.box(0, 0, 60, 46); B.f(-28, 1, 28, 1, WALL).f(-28, 43, 28, 45, COLD).f(-10, 2, 10, 2, HOT); }, [
      s('Fülle Wasser in den Kasten.', WATER, [0, 20, 46, 6], above(180, WATER)),
      wait('Unten heizt eine Platte. Warte, bis Dampf aufsteigt.', c => c.n(STEAM) >= 12),
      wait('Oben ist es kalt: Der Dampf wird zu Tropfen, es regnet.', c => c.ev('kondens') >= 60)
    ]);
  v('dichte', 'wasser', 'Der bunte Dichte-Turm', 'Dichte sagt, wie schwer ein Stoff bei gleicher Größe ist. Schweres sinkt, Leichtes schwimmt oben: Honig, Wasser, Öl, Spiritus.', '',
    B => B.cup(0, 0, 26, 46), [
      s('Gieße Honig ein.', HONEY, [0, 12, 14, 4], above(140, HONEY)),
      s('Gieße Wasser darauf.', WATER, [0, 24, 14, 3], above(150, WATER)),
      s('Gieße Öl dazu.', OIL, [0, 32, 14, 3], above(130, OIL)),
      s('Zuletzt der Spiritus.', ALC, [0, 40, 14, 3], above(110, ALC)),
      wait('Warte, bis vier Schichten übereinander stehen.', c => c.h(HONEY) < c.h(WATER) - 2 && c.h(WATER) < c.h(OIL) - 2 && c.h(OIL) < c.h(ALC) - 2)
    ]);
  v('oelwasser', 'wasser', 'Öl und Wasser vertragen sich nicht', 'Öl löst sich nicht in Wasser. Nach dem Rühren trennen sich beide wieder, das leichtere Öl schwimmt oben.', '',
    B => B.cup(0, 0, 38, 34), [
      s('Gieße Wasser in den Becher.', WATER, [0, 20, 26, 4], above(280, WATER)),
      s('Gieße Öl dazu.', OIL, [0, 26, 26, 4], above(170, OIL)),
      s('Rühre kräftig, bis alles vermischt ist.', STIR, [0, 5, 32, 16], c => c.ticks > 60 && c.h(OIL) - c.h(WATER) < 4),
      wait('Lege den Rührer weg und warte.', c => c.h(OIL) - c.h(WATER) > 6, { m: E, idle: true })
    ]);
  v('filtern', 'wasser', 'Sand aus dem Wasser filtern', 'Der Filter hat winzige Löcher. Wasser passt hindurch, die viel größeren Sandkörner nicht.', '',
    B => { B.cup(0, 0, 40, 18); B.f(-20, 18, -20, 44, GLASS).f(19, 18, 19, 44, GLASS); }, [
      s('Male quer durch das Glas eine Schicht Filter.', FILTER, [0, 24, 38, 2], c => c.n(FILTER) >= 70),
      s('Streue Sand auf den Filter.', SAND, [0, 34, 26, 3], above(90, SAND)),
      s('Gieße Wasser darüber.', WATER, [0, 40, 26, 3], c => c.n(WATER) >= 160),
      wait('Warte: Unten sammelt sich klares Wasser, der Sand bleibt oben.', c => c.in(WATER, -19, 1, 18, 21) >= 110 && c.in(SAND, -19, 1, 18, 21) < 6)
    ]);
  v('sprudel', 'wasser', 'Sprudel selbst gemacht', 'Kohlendioxid löst sich in kaltem Wasser. Wird das Wasser warm, perlt das Gas wieder heraus. Darum wird warmer Sprudel schal.', 'H₂O + CO₂ ⇌ Sprudelwasser',
    B => B.legs(0, 36, 6).box(0, 6, 36, 34), [
      s('Fülle Wasser in das geschlossene Glas.', WATER, [0, 20, 26, 5], above(250, WATER)),
      s('Leite Kohlendioxid (CO₂) ein.', CO2, [0, 32, 26, 6], c => c.n(CO2) >= 120 || c.n(FIZZ) >= 60),
      wait('Warte, bis viel Sprudelwasser entstanden ist.', c => c.n(FIZZ) >= 60),
      s('Wärme das Wasser mit dem Hitze-Pinsel an, bis es perlt.', HEAT, [0, 11, 28, 6], c => c.ev('zu' + WATER) >= 25)
    ]);
  v('zucker', 'wasser', 'Vom Zucker zum Karamell', 'Zucker schmilzt und wird bei etwa 170 °C zu braunem Karamell. Wird es zu heiß, bleibt nur schwarze Kohle übrig.', 'Zucker → Karamell → C + H₂O',
    B => B.f(-16, 0, 16, 2, HOT).cup(0, 3, 34, 16), [
      s('Streue Zucker in die Pfanne auf der Heizplatte.', SUGAR, [0, 12, 24, 4], c => c.used(SUGAR) >= 100 || c.n(SUGAR) + c.n(CARAMEL) >= 100),
      wait('Warte auf das braune Karamell.', above(40, CARAMEL)),
      wait('Zu lange gewartet: Das Karamell verkohlt.', above(20, COAL))
    ]);

  // ---------- 🧪 Sauer und basisch ----------
  v('rotkohlsauer', 'sauer', 'Rotkohl wird rot', 'Rotkohlsaft ist ein Anzeiger (Indikator). In Säure wird er rot.', 'Säure → rot',
    B => B.cup(0, 0, 38, 30), [
      s('Gieße Rotkohlsaft in den Becher.', CAB, [0, 20, 26, 4], above(260, CAB)),
      s('Gib Essig dazu.', VINEGAR, [0, 24, 20, 3], c => c.n(CABR) >= 30),
      s('Rühre um, bis fast alles rot ist.', STIR, [0, 6, 30, 10], above(140, CABR))
    ]);
  v('rotkohlbasisch', 'sauer', 'Rotkohl wird blaugrün', 'Natron ist basisch, das Gegenteil von sauer. Der Rotkohlsaft wird blaugrün.', 'Base → blaugrün',
    B => B.cup(0, 0, 38, 30), [
      s('Gieße Rotkohlsaft in den Becher.', CAB, [0, 20, 26, 4], above(260, CAB)),
      s('Streue Natron hinein.', SODA, [0, 24, 20, 3], c => c.n(CABG) >= 30),
      s('Rühre um, bis fast alles blaugrün ist.', STIR, [0, 6, 30, 10], above(140, CABG))
    ]);
  v('ampel', 'sauer', 'Vier Farben aus einem Saft', 'Lila ist neutral, rot ist sauer, blaugrün ist basisch und gelb ist sehr stark basisch.', 'rot – lila – blaugrün – gelb',
    B => { for (const x of [-42, -14, 14, 42]) B.cup(x, 0, 24, 24).in(x, 0, 24, 10, CAB); }, [
      wait('In allen vier Gläsern ist Rotkohlsaft. Das linke bleibt, wie es ist.', c => c.n(CAB) > 300),
      s('Zweites Glas: Säure macht den Saft rot. Gib Essig hinein.', VINEGAR, [-14, 18, 14, 3], above(110, CABR)),
      s('Drittes Glas: Gib Natron hinein, bis er blaugrün ist.', SODA, [14, 18, 14, 3], above(90, CABG)),
      s('Viertes Glas: Gib viel Natronlauge hinein, bis er gelb ist.', NAOH, [42, 18, 14, 3], above(70, CABY))
    ]);
  v('neutral', 'sauer', 'Zwei Ätzende werden zu Salzwasser', 'Säure und Lauge heben sich gegenseitig auf. Dabei wird es warm, und übrig bleibt Salzwasser. Das heißt Neutralisation.', 'HCl + NaOH → NaCl + H₂O',
    B => B.cup(0, 0, 40, 34), [
      s('Gieße Salzsäure in den Becher.', ACID, [0, 18, 28, 4], above(220, ACID)),
      s('Gieße genauso viel Natronlauge dazu.', NAOH, [0, 24, 28, 4], c => c.ev('neutral') >= 30),
      s('Rühre um, bis Salzwasser daraus geworden ist.', STIR, [0, 7, 30, 12], above(260, BRINE)),
      wait('Miss die Temperatur: Die Mischung ist warm geworden.', c => c.avg(BRINE) > 24, { see: BRINE })
    ]);
  v('vulkan', 'sauer', 'Natron und Essig sprudeln', 'Es entsteht Kohlendioxid. Das Gas ist schwerer als Luft und bleibt unten im Becher liegen.', 'Natron + Essig → CO₂ + Wasser + Salz',
    B => B.cup(0, 0, 42, 38), [
      s('Streue Natron auf den Boden des Bechers.', SODA, [0, 10, 28, 4], above(110, SODA)),
      s('Gieße Essig darüber.', VINEGAR, [0, 24, 24, 4], c => c.ev('natronessig') >= 60),
      wait('Sieh dir das graue Gas an. Es bleibt im Becher.', c => c.in(CO2, -20, 1, 20, 37) >= 40)
    ]);
  v('kalksaeure', 'sauer', 'Der Kalk-Test', 'Kalk sprudelt in Säure. So prüfen Forschende, ob ein Stein Kalk enthält. Auch Eierschalen bestehen aus Kalk.', 'CaCO₃ + 2 HCl → CaCl₂ + H₂O + CO₂',
    B => B.cup(-24, 0, 32, 28).cup(24, 0, 32, 28).in(-24, 0, 32, 5, SAND).in(24, 0, 32, 5, LIME), [
      s('Links liegt Sand. Tropfe Salzsäure darauf.', ACID, [-24, 18, 20, 3], c => c.in(ACID, -40, 1, -9, 27) >= 70),
      s('Rechts liegt Kalk. Tropfe auch hier Salzsäure darauf.', ACID, [24, 18, 20, 3], c => c.ev('kalksaeure') >= 25),
      wait('Vergleiche: Nur der Kalk sprudelt und macht CO₂.', c => c.in(CO2, 9, 1, 40, 60) >= 15)
    ]);
  v('entkalken', 'sauer', 'Wasserkocher entkalken', 'Essig löst den Kalk auf. Deshalb kann man damit Wasserkocher und Wasserhähne reinigen.', 'Kalk + Essig → CO₂ + Wasser + Salz',
    B => { B.cup(0, 0, 40, 30, WALL); B.f(-18, 1, 18, 2, LIME).f(-18, 3, -17, 12, LIME).f(17, 3, 18, 12, LIME); }, [
      s('Im Kocher sitzt weißer Kalk. Gieße Essig hinein.', VINEGAR, [0, 22, 26, 4], c => c.n(VINEGAR) >= 170),
      wait('Warte, bis der Kalk verschwunden ist. Es sprudelt CO₂.', c => c.n(LIME) < 14, { more: VINEGAR })
    ]);
  v('kalkwasser', 'sauer', 'Welches Gas ist das?', 'Wird klares Kalkwasser trüb, war Kohlendioxid im Gas. Das ist der Nachweis für CO₂. Auch dein Atem macht es trüb.', 'Ca(OH)₂ + CO₂ → CaCO₃ + H₂O',
    B => B.cup(-24, 0, 32, 34).cup(24, 0, 32, 34).in(-24, 0, 32, 8, LIMEW).in(24, 0, 32, 8, LIMEW), [
      s('Links: Leite Sauerstoff auf das Kalkwasser. Es bleibt klar.', O2, [-24, 18, 22, 6], c => c.in(O2, -40, 1, -9, 34) >= 40),
      s('Rechts: Leite Kohlendioxid auf das Kalkwasser.', CO2, [24, 18, 22, 6], c => c.ev('kalkprobe') >= 25),
      wait('Es wird milchig trüb: Das ist der Nachweis für CO₂.', above(60, MILK))
    ]);
  v('kalkkreis', 'sauer', 'Der Kreislauf des Kalks', 'Erst wird CO₂ ausgetrieben, dann kommt Wasser dazu, zum Schluss holt sich der Kalk das CO₂ zurück. So wird Mörtel an der Mauer hart.', 'CaCO₃ → CaO → Ca(OH)₂ → CaCO₃',
    B => B.cup(0, 0, 36, 32), [
      s('Streue etwas Kalk in den Becher.', LIME, [0, 8, 20, 3], above(60, LIME)),
      s('Erhitze ihn mit dem Laser auf über 900 °C: Branntkalk entsteht.', LASER, [0, 2, 24, 2], above(40, CAO)),
      s('Gieße vorsichtig Wasser darauf. Es wird richtig heiß!', WATER, [0, 20, 22, 3], c => c.ev('kalkloeschen') >= 12),
      s('Gib mehr Wasser dazu, bis Kalkwasser entsteht.', WATER, [0, 20, 22, 3], above(50, LIMEW)),
      s('Leite CO₂ ein: Es wird wieder Kalk daraus.', CO2, [0, 26, 22, 4], above(35, MILK))
    ]);
  v('saurerregen', 'sauer', 'Wie saurer Regen entsteht', 'Beim Verbrennen von Schwefel entsteht Schwefeldioxid. Mit Wasser wird daraus Säure. Der Rotkohlsaft verrät es. Darum werden Abgase heute gereinigt.', 'S + O₂ → SO₂ · SO₂ + Wasser → Säure',
    B => { B.box(0, 0, 70, 46).in(0, 0, 70, 6, CAB).cup(0, 14, 20, 6); }, [
      s('Lege Schwefel in die kleine Schale.', SULF, [0, 18, 12, 2], above(24, SULF)),
      s('Zünde ihn an. Er brennt blau.', FIRE, [0, 19, 12, 2], c => c.ev('abgas' + SO2) >= 6),
      wait('Das Gas sinkt auf den Rotkohlsaft und macht ihn rot.', c => c.n(CABR) >= 12)
    ]);
  v('entrosten', 'sauer', 'Rost weg mit Essig', 'Säure löst Rost auf. Das Eisen darunter bleibt länger. Darum hilft Essig gegen Rostflecken.', 'Fe₂O₃ + Säure → Eisensalz + H₂O',
    B => { B.cup(0, 0, 40, 26); B.f(-12, 1, 12, 3, FE).f(-12, 4, 12, 4, RUST); }, [
      s('Der Eisenklotz ist verrostet. Gieße Salzsäure oder Essig darüber.', ACID, [0, 16, 28, 4], c => c.n(ACID) + c.n(VINEGAR) >= 150),
      wait('Warte, bis der Rost verschwunden ist.', c => c.n(RUST) <= 6)
    ]);

  // ---------- 💨 Gase und Luft ----------
  v('kerzeglas', 'gas', 'Die Kerze unter dem Glas', 'Die Flamme verbraucht Sauerstoff und macht Kohlendioxid. Sinkt der Sauerstoff unter etwa 15 %, geht sie aus.', 'Wachs + O₂ → CO₂ + H₂O',
    B => B.f(-3, 0, 3, 10, CANDLE), [
      s('Zünde die Kerze an.', FIRE, [0, 11, 5, 1], c => c.n(CANDLE) > 20 && c.ev('kerzean') > 0),
      s('Stülpe eine Glasglocke darüber: Klicke auf die markierte Stelle.', I.V_BELL, [0, 0, 32, 28], c => c.closed(CANDLE), { shape: 'bell' }),
      wait('Halte den Zeiger in das Glas. Der Sauerstoff wird weniger …', c => c.o2() < 18.5),
      wait('… bis die Kerze ausgeht.', c => !c.lit(CANDLE))
    ]);
  v('brennerkasten', 'gas', 'Dem Brenner geht die Luft aus', 'Auch ein Gasbrenner braucht Sauerstoff. In einem geschlossenen Raum geht er aus, und das giftige Abgas bleibt drin. Darum nie in Räumen ohne Fenster grillen!', 'CH₄ + 2 O₂ → CO₂ + 2 H₂O',
    B => { B.box(0, 0, 50, 36); B.f(-5, 1, 5, 3, BURNER); }, [
      wait('Der Brenner brennt im geschlossenen Kasten. Sieh auf die Sauerstoff-Anzeige.', c => c.o2() < 19),
      wait('Unten sammelt sich graues Kohlendioxid.', c => c.n(CO2) >= 25),
      wait('Warte, bis der Brenner ausgeht.', c => !c.lit(BURNER)),
      s('Mache oben ein Loch: Nimm den Radierer.', E, [0, 36, 20, 1], c => c.open(BURNER)),
      wait('Frische Luft kommt herein. Der Brenner geht wieder an.', c => c.lit(BURNER))
    ]);
  v('co2giessen', 'gas', 'Feuer löschen mit unsichtbarem Gas', 'Kohlendioxid ist schwerer als Luft und sinkt nach unten. Es verdrängt den Sauerstoff, und die Kerze geht aus. So arbeiten CO₂-Löscher.', '',
    B => { B.cup(0, 0, 44, 26); B.f(-3, 1, 3, 7, CANDLE); }, [
      s('Zünde die Kerze an.', FIRE, [0, 8, 5, 1], c => c.ev('kerzean') > 0),
      s('Gieße Kohlendioxid in das Glas.', CO2, [-12, 24, 14, 3], c => c.n(CO2) >= 150 || !c.lit(CANDLE)),
      s('Gieße weiter, bis die Kerze ausgeht.', CO2, [-12, 24, 14, 3], c => !c.lit(CANDLE))
    ]);
  v('wasserstoff', 'gas', 'Wasserstoff auffangen', 'Zink und Säure machen Wasserstoff. Er ist das leichteste Gas und steigt nach oben in das umgedrehte Glas. Dort bleibt er gefangen.', 'Zn + 2 HCl → ZnCl₂ + H₂',
    B => B.cup(0, 0, 40, 18).bell(0, 24, 40, 22), [
      s('Lege Zink in den Becher.', ZN, [0, 8, 24, 3], above(60, ZN)),
      s('Gieße Salzsäure darüber.', ACID, [0, 14, 24, 3], c => c.ev('metallsaeure') >= 15),
      wait('Es sprudelt. Oben im Glas sammelt sich Wasserstoff.', c => c.in(H2, -19, 24, 19, 46) >= 60, { more: ACID })
    ]);
  v('knallgas', 'gas', 'Die Knallgas-Probe', 'Wasserstoff und Sauerstoff verbrennen mit einem Knall. Dabei entsteht nur Wasser. So prüft man, ob ein Gas Wasserstoff ist.', '2 H₂ + O₂ → 2 H₂O',
    B => B.bell(0, 16, 34, 26), [
      s('Fülle Wasserstoff von unten in das umgedrehte Glas.', H2, [0, 20, 24, 4], above(160, H2)),
      s('Halte eine Flamme an die Öffnung.', FIRE, [0, 14, 20, 4], c => c.ev('knallgas') >= 8),
      wait('Peng! Übrig bleibt Wasserdampf, also Wasser.', c => c.n(H2) < 120 && c.ev('knallgas') + c.n(STEAM) > 0)
    ]);
  v('ohneknall', 'gas', 'Ohne Sauerstoff kein Knall', 'Wasserstoff allein kann nicht brennen. Erst mit Sauerstoff knallt es. Feuer braucht immer beides: Brennstoff und Sauerstoff.', '2 H₂ + O₂ → 2 H₂O',
    B => B.box(0, 0, 44, 32).in(0, 14, 44, 17, H2).leer(0, 0, 44, 32), [
      s('Im Kasten ist Wasserstoff, aber kein Sauerstoff. Heize mit dem Laser. Nichts passiert!', LASER, [0, 24, 20, 3], c => c.ticks > 70 && c.n(H2) > 600),
      s('Leite jetzt Sauerstoff ein.', O2, [0, 6, 24, 6], c => c.n(O2) >= 70 || c.ev('knallgas') >= 5),
      s('Halte noch einmal den Laser hinein.', LASER, [0, 16, 24, 8], c => c.all('knallgas') >= 12)
    ]);
  v('sauerstoff', 'gas', 'Sauerstoff facht das Feuer an', 'Sauerstoff brennt nicht selbst. Aber alles andere brennt darin viel heftiger.', 'C + O₂ → CO₂',
    B => { B.cup(0, 0, 44, 34); B.f(-10, 1, 10, 3, COAL); }, [
      s('Bringe die Kohle mit dem Laser zum Glühen.', LASER, [0, 3, 16, 1], c => c.ev('glut') >= 40),
      s('Leite Sauerstoff in das Glas.', O2, [0, 18, 24, 4], c => c.n(O2) >= 40 || c.used(O2) >= 80),
      s('Leite weiter Sauerstoff ein. Die Kohle glüht heller und wird weniger.', O2, [0, 12, 24, 4], c => c.max(COAL) > 1100 || c.ev('abgas' + CO2) >= 12)
    ]);
  v('peroxid', 'gas', 'Sauerstoff herstellen', 'Rost beschleunigt den Zerfall von Wasserstoffperoxid, wird dabei aber nicht verbraucht. So ein Helfer heißt Katalysator.', '2 H₂O₂ → 2 H₂O + O₂',
    B => B.box(0, 0, 44, 38), [
      s('Fülle Wasserstoffperoxid ein.', H2O2, [0, 16, 28, 4], above(250, H2O2)),
      s('Streue Rost hinein.', RUST, [0, 24, 24, 3], above(30, RUST)),
      wait('Es sprudelt: blauer Sauerstoff steigt auf.', above(60, O2)),
      wait('Zähle nach: Der Rost ist immer noch da.', c => c.n(RUST) >= 25)
    ]);
  v('schaum', 'gas', 'Elefanten-Zahnpasta', 'Hefe zerlegt Wasserstoffperoxid blitzschnell in Wasser und Sauerstoff. Der Sauerstoff macht den Schaum.', '2 H₂O₂ → 2 H₂O + O₂',
    B => B.cup(0, 0, 24, 30), [
      s('Fülle Wasserstoffperoxid in das Glas.', H2O2, [0, 18, 14, 4], above(200, H2O2)),
      s('Streue Hefe hinein und geh in Deckung!', YEAST, [0, 24, 14, 3], c => c.ev('schaum') >= 5),
      wait('Der Schaum quillt über den Rand.', above(420, FOAM))
    ]);
  v('gasschichten', 'gas', 'Gase stapeln', 'Auch Gase sind verschieden schwer. Helium steigt nach oben, Kohlendioxid liegt unten.', '',
    B => B.box(0, 0, 46, 46), [
      s('Leite Helium in den Kasten.', HE, [0, 20, 30, 8], above(260, HE)),
      s('Leite Kohlendioxid dazu.', CO2, [0, 14, 30, 8], above(260, CO2)),
      wait('Warte: Das eine Gas sammelt sich oben, das andere unten.', c => c.h(HE) - c.h(CO2) > 22)
    ]);
  v('helium', 'gas', 'Warum Ballons mit Helium fliegen', 'Beide Gase sind sehr leicht. Aber Helium ist ein Edelgas und brennt nicht. Darum nimmt man heute Helium statt Wasserstoff.', '',
    B => B.bell(-24, 16, 34, 26).bell(24, 16, 34, 26), [
      s('Fülle links Helium ein.', HE, [-24, 20, 22, 4], above(130, HE)),
      s('Halte links eine Flamme darunter. Es passiert nichts.', FIRE, [-24, 13, 20, 3], c => c.ticks > 60 && c.n(HE) > 90),
      s('Fülle rechts Wasserstoff ein.', H2, [24, 20, 22, 4], above(130, H2)),
      s('Halte auch hier eine Flamme darunter.', FIRE, [24, 13, 20, 3], c => c.ev('knallgas') >= 5)
    ]);
  v('stickstoffgas', 'gas', 'Fast die ganze Luft ist Stickstoff', 'Luft besteht zu 78 % aus Stickstoff. Er brennt nicht und erstickt Flammen, wenn er den Sauerstoff verdrängt.', '',
    B => { B.box(0, 0, 46, 32); B.f(-3, 1, 3, 9, CANDLE, 250); }, [
      wait('Die Kerze brennt im Kasten.', c => c.lit(CANDLE)),
      s('Leite viel Stickstoff ein.', N2, [0, 12, 40, 18], c => c.n(N2) >= 500 || !c.lit(CANDLE)),
      s('Fülle weiter, bis die Kerze ausgeht.', N2, [0, 12, 40, 18], c => !c.lit(CANDLE))
    ]);
  v('elektrolyse', 'gas', 'Wasser mit Strom zerlegen', 'Strom teilt Wasser in seine zwei Gase. Am Minuspol entsteht doppelt so viel Wasserstoff wie am Pluspol Sauerstoff.', '2 H₂O → 2 H₂ + O₂',
    B => { B.box(0, 0, 56, 44).in(0, 0, 56, 16, WATER); B.f(0, 5, 0, 43, GLASS); }, [
      s('Setze links die Elektrode − ins Wasser.', ELN, [-14, 6, 3, 9], above(10, ELN)),
      s('Setze rechts die Elektrode + ins Wasser.', ELP, [14, 6, 3, 9], above(10, ELP)),
      wait('Links steigt Wasserstoff auf, rechts Sauerstoff.', c => c.n(H2) >= 40 && c.n(O2) >= 15),
      wait('Vergleiche die Mengen: etwa 2 zu 1.', c => c.n(H2) >= 100 && c.n(H2) > c.n(O2) * 1.4)
    ]);
  v('chlor', 'gas', 'Chlor aus Salzwasser', 'Strom zerlegt Salzwasser in Chlor, Wasserstoff und Natronlauge. Chlor ist giftig und schwerer als Luft.', '2 NaCl + 2 H₂O → Cl₂ + H₂ + 2 NaOH',
    B => { B.box(0, 0, 56, 40).in(0, 0, 56, 14, BRINE); B.f(0, 5, 0, 39, GLASS); }, [
      s('Links kommt die Elektrode − ins Salzwasser.', ELN, [-14, 5, 3, 8], above(10, ELN)),
      s('Rechts kommt die Elektrode + ins Salzwasser.', ELP, [14, 5, 3, 8], above(10, ELP)),
      wait('Rechts steigt gelbgrünes Chlor auf.', above(35, CL2)),
      wait('Im Wasser bildet sich rosa Natronlauge.', above(12, NAOH))
    ]);
  v('bleichen', 'gas', 'Chlor frisst Farbe', 'Chlor zerstört Farbstoffe. Darum steckt es in Bleichmitteln, und darum bleicht Schwimmbadwasser die Badehose aus.', '',
    B => B.box(0, 0, 40, 34).in(0, 0, 40, 6, CAB), [
      s('Leite Chlor in das Glas.', CL2, [0, 16, 26, 6], c => c.n(CL2) >= 150),
      wait('Der lila Saft wird farblos.', c => c.ev('bleichen') >= 70, { more: CL2 })
    ]);
  v('salzausgas', 'gas', 'Kochsalz aus zwei Gefährlichen', 'Natrium ist ätzend, Chlor ist giftig. Zusammen werden sie zu Kochsalz, das du essen kannst.', '2 Na + Cl₂ → 2 NaCl',
    B => B.box(0, 0, 44, 32), [
      s('Lege Natrium in den Kasten.', NA, [0, 5, 26, 3], above(50, NA)),
      s('Leite Chlor ein.', CL2, [0, 16, 28, 6], c => c.ev('salzausgas') >= 10),
      s('Gib weiter Chlor dazu, bis alles zu Salz geworden ist.', CL2, [0, 16, 28, 6], c => c.n(SALT) >= 24)
    ]);
  v('erdgas', 'gas', 'Was tun bei Gasgeruch?', 'Erdgas steigt nach oben und sammelt sich unter der Decke. Ein Funke genügt! Darum bei Gasgeruch: Fenster auf, kein Licht, raus.', 'CH₄ + 2 O₂ → CO₂ + 2 H₂O',
    B => B.box(0, 0, 56, 38, WALL), [
      s('Lass Erdgas in das Zimmer strömen.', CH4, [0, 6, 30, 3], above(110, CH4)),
      wait('Beobachte: Es sammelt sich oben unter der Decke.', c => c.h(CH4) > 24),
      s('Lüften! Mache oben mit dem Radierer ein Loch.', E, [0, 38, 22, 1], c => c.open(CH4)),
      wait('Das Gas zieht ab. Das Zimmer ist wieder sicher.', c => c.in(CH4, -27, 1, 27, 37) < 25)
    ]);

  // ---------- 🔥 Feuer und Flammen ----------
  v('flammenfarben', 'feuer', 'Bunte Flammen', 'Jedes Metall färbt die Flamme anders. So entstehen die Farben im Feuerwerk, und so erkennt man Stoffe.', 'Cu grün · Na gelb · Li rot · K violett',
    B => { for (const x of [-36, -12, 12, 36]) B.f(x - 3, 0, x + 3, 2, BURNER); }, [
      s('Halte Kupfer in die erste Flamme: grün.', CU, [-36, 9, 5, 1], c => c.ev('farbe' + GFIRE) >= 14, { slow: true }),
      s('Streue Kochsalz in die zweite Flamme: gelb.', SALT, [-12, 9, 5, 1], c => c.ev('farbe' + YFIRE) >= 14, { slow: true }),
      s('Streue Lithium in die dritte Flamme: rot.', LI, [12, 9, 5, 1], c => c.ev('farbe' + RFIRE) >= 14, { slow: true }),
      s('Streue Kalium in die vierte Flamme: violett.', K, [36, 9, 5, 1], c => c.ev('farbe' + KFIRE) >= 14, { slow: true })
    ]);
  v('magnesium', 'feuer', 'Heller als die Sonne', 'Magnesium brennt mit über 2000 °C und gleißend weißem Licht. Übrig bleibt weißes Magnesiumoxid. Nie direkt hineinsehen!', '2 Mg + O₂ → 2 MgO',
    B => B.cup(0, 0, 40, 10, WALL), [
      s('Streue Magnesium in die Schale.', MG, [0, 5, 24, 3], above(60, MG)),
      s('Zünde es an.', FIRE, [0, 2, 24, 3], c => c.ev('brennt') >= 12),
      wait('Warte. Es bleibt weißes Pulver zurück. Geht die Flamme aus, zünde noch einmal an.', above(15, I.MGO), { more: FIRE, at: [0, 2, 24, 3] })
    ]);
  v('mgco2', 'feuer', 'Feuer, das kein CO₂ löscht', 'Magnesium holt sich den Sauerstoff sogar aus dem Kohlendioxid. Schwarzer Kohlenstoff bleibt übrig. Brennendes Metall löscht man deshalb nur mit Sand.', '2 Mg + CO₂ → 2 MgO + C',
    B => { B.box(0, 0, 44, 30); B.f(-9, 1, 9, 3, MG); }, [
      s('Fülle den Kasten mit Kohlendioxid.', CO2, [0, 12, 34, 14], above(420, CO2)),
      s('Zünde das Magnesium mit dem Laser.', LASER, [0, 3, 14, 1], c => c.ev('zu' + I.MGO) + c.n(I.WFIRE) >= 4),
      wait('Es brennt trotzdem weiter. Schwarzer Kohlenstoff entsteht.', c => c.ev('mgco2') >= 12, { more: LASER, at: [0, 3, 14, 1] })
    ]);
  v('deckel', 'feuer', 'Fett brennt: Deckel drauf!', 'Der Deckel sperrt den Sauerstoff aus, das Feuer erstickt. Das ist der richtige Weg bei einem Fettbrand.', '',
    B => { B.cup(0, 0, 44, 18, WALL).in(0, 0, 44, 5, OIL); }, [
      s('Zünde das Öl in der Pfanne an.', FIRE, [0, 7, 30, 2], c => c.n(FIRE) >= 20),
      s('Schnell: Lege einen Deckel darauf. Klicke auf die markierte Stelle.', I.V_LID, [0, 19, 46, 2], c => c.closed(OIL), { shape: 'lid' }),
      wait('Das Feuer geht aus. Es ist noch Öl übrig.', c => c.fires() < 2 && c.n(OIL) > 20)
    ]);
  v('fettbrand', 'feuer', 'Fettbrand: niemals Wasser!', 'Wasser sinkt in das heiße Fett, verdampft schlagartig und schleudert brennendes Fett heraus. Niemals mit Wasser löschen, sondern den Deckel auflegen!', '',
    B => { B.f(-14, 0, 14, 1, HOT); B.cup(0, 2, 40, 14, WALL).in(0, 2, 40, 6, OIL); }, [
      wait('Das Öl auf der Heizplatte wird sehr heiß. Warte, bis es über 200 °C hat.', c => c.max(OIL) > 200),
      s('Gieße ein wenig Wasser hinein und sieh, was passiert.', WATER, [0, 14, 20, 2], c => c.ev('fettbrand') >= 5)
    ]);
  v('oelfeuer', 'feuer', 'Löschen mit Sand', 'Sand deckt das Feuer zu. So kommt keine Luft mehr an das Öl.', '',
    B => { B.cup(0, 0, 40, 24).in(0, 0, 40, 3, OIL); }, [
      s('Zünde das Öl an.', FIRE, [0, 5, 28, 2], c => c.fires() >= 20),
      s('Schütte viel Sand darauf.', SAND, [0, 20, 34, 3], c => c.used(SAND) >= 200 || c.n(SAND) >= 200),
      wait('Das Feuer ist aus.', c => c.fires() < 2, { more: SAND })
    ]);
  v('schwefel', 'feuer', 'Blaues Feuer', 'Schwefel schmilzt erst und brennt dann mit blauer Flamme. Dabei entsteht das stechende Gas Schwefeldioxid.', 'S + O₂ → SO₂',
    B => B.cup(0, 0, 40, 30), [
      s('Streue Schwefel in das Glas.', SULF, [0, 5, 24, 3], above(60, SULF)),
      s('Zünde ihn an.', FIRE, [0, 2, 26, 3], c => c.n(I.SFIRE) >= 4),
      wait('Es entsteht Schwefeldioxid. Es ist schwer und bleibt unten. Geht die Flamme aus, zünde noch einmal an.', above(14, SO2), { more: FIRE, at: [0, 2, 26, 3] })
    ]);
  v('holzkohle', 'feuer', 'Holzkohle wie ein Köhler', 'Ohne Sauerstoff kann Holz nicht verbrennen. Es wird zu Kohle, und brennbares Holzgas entweicht.', 'Holz → C + Holzgas',
    B => { B.legs(0, 44, 10).box(0, 10, 44, 24, WALL); B.f(-12, 11, 12, 18, WOOD); B.f(-21, 19, 20, 33, N2); }, [
      s('Im Topf ist Holz, aber kaum Sauerstoff. Heize mit dem Hitze-Pinsel auf über 420 °C.', HEAT, [0, 14, 22, 6], c => c.ev('holzkohle') >= 25),
      s('Heize weiter, bis viel Kohle entstanden ist.', HEAT, [0, 14, 22, 6], above(48, COAL)),
      wait('Oben sammelt sich das Holzgas (Methan und Rauch).', above(15, CH4))
    ]);
  v('funken', 'feuer', 'Eisen brennt!', 'In reinem Sauerstoff verbrennt sogar Eisen und sprüht Funken. Wunderkerzen funktionieren ähnlich.', '4 Fe + 3 O₂ → 2 Fe₂O₃',
    B => { B.box(0, 0, 40, 32, WALL); B.f(-8, 1, 8, 2, FE); }, [
      s('Fülle den Kasten mit Sauerstoff.', O2, [0, 14, 32, 14], above(300, O2)),
      s('Erhitze das Eisen mit dem Laser.', LASER, [0, 2, 12, 1], c => c.ev('eisenfunken') >= 8),
      wait('Es sprüht Funken. Übrig bleibt Rost (Eisenoxid).', above(12, RUST), { more: LASER, at: [0, 2, 12, 1] })
    ]);
  v('feuerwerk', 'feuer', 'Feuerwerk', 'Raketen steigen auf und platzen bunt. Die Farben kommen von Metallsalzen.', '',
    B => B.cup(0, 0, 40, 8, WALL), [
      s('Streue Feuerwerk in die Schale.', FWORK, [0, 4, 26, 3], above(60, FWORK)),
      s('Zünde es an.', FIRE, [0, 6, 22, 2], c => c.ev('feuerwerk') >= 3)
    ]);
  v('alkohol', 'feuer', 'Spiritus brennen lassen', 'Spiritus verdampft schon bei 78 °C, also vor dem Wasser. An der Kühlplatte wird er wieder flüssig. So wird Alkohol gebrannt.', '',
    B => { B.f(-14, 0, 14, 0, HOT); B.box(0, 1, 44, 40); B.f(-10, 2, 10, 5, WATER).f(-20, 38, 20, 40, COLD); B.f(-13, 2, -11, 10, GLASS).f(11, 2, 13, 10, GLASS).f(-10, 6, 10, 9, ALC); }, [
      wait('In der Mitte sind Wasser und Spiritus. Die Platte heizt. Beobachte, was zuerst verdampft.', c => c.ev('zu' + I.ALCV) >= 15),
      wait('Oben wird der Dampf kalt und tropft außen herunter. Dort sammelt sich Spiritus.', c => c.in(ALC, -21, 2, -14, 12) + c.in(ALC, 14, 2, 21, 12) >= 8)
    ]);

  // ---------- 🔩 Metalle und Gestein ----------
  v('rost', 'metall', 'Warum Eisen rostet', 'Eisen, Wasser und Sauerstoff werden zu Rost. Mit Salz geht es viel schneller. Darum rosten Autos im Winter durch Streusalz.', '4 Fe + 3 O₂ + Wasser → Rost',
    B => { B.cup(-24, 0, 34, 24).cup(24, 0, 34, 24); B.f(-32, 1, -16, 3, FE).f(16, 1, 32, 3, FE); }, [
      s('Gieße links Leitungswasser über das Eisen.', WATER, [-24, 16, 22, 3], c => c.in(WATER, -40, 1, -8, 23) >= 160),
      s('Gieße rechts Salzwasser: Erst Wasser …', WATER, [24, 16, 22, 3], c => c.in(WATER, 8, 1, 40, 23) + c.in(BRINE, 8, 1, 40, 23) >= 160),
      s('… dann Salz dazu.', SALT, [24, 18, 22, 3], c => c.in(BRINE, 8, 1, 40, 23) >= 90),
      wait('Warte. Tipp: „Tempo“ macht es schneller. Rechts rostet es mehr.', c => c.in(RUST, 8, 1, 40, 23) >= 14)
    ]);
  v('magnet', 'metall', 'Eisen aus dem Sand fischen', 'Ein Magnet zieht Eisen an, Sand nicht. So sortiert man auch Schrott.', '',
    B => B.cup(0, 0, 40, 26).in(0, 0, 40, 5, [FE, SAND, SAND]), [
      s('Halte einen Magneten über das Gemisch.', MAGNET, [0, 17, 16, 3], above(20, MAGNET)),
      wait('Die Eisenspäne springen zum Magneten.', c => c.in(FE, -19, 9, 19, 26) >= 25)
    ]);
  v('verkupfern', 'metall', 'Ein Nagel wird zu Kupfer', 'Das unedle Eisen geht in Lösung, das edlere Kupfer setzt sich ab. Das Blau verschwindet dabei.', 'Fe + CuSO₄ → FeSO₄ + Cu',
    B => { B.cup(0, 0, 36, 28); }, [
      s('Gieße Wasser in den Becher.', WATER, [0, 18, 24, 3], above(200, WATER)),
      s('Löse blaues Kupfersulfat darin.', CUSO4, [0, 22, 22, 3], above(100, BLUE)),
      s('Wirf Eisen hinein.', FE, [0, 22, 16, 3], c => c.used(FE) >= 25 || c.n(FE) + c.n(CU) >= 25),
      wait('Rotes Kupfer überzieht das Eisen.', above(12, CU))
    ]);
  v('kupferoxid', 'metall', 'Kupfer wird schwarz und wieder rot', 'Heißes Kupfer verbindet sich mit Sauerstoff zu schwarzem Kupferoxid. Kohle holt den Sauerstoff wieder heraus. So haben Menschen vor 7000 Jahren Kupfer gewonnen.', '2 CuO + C → 2 Cu + CO₂',
    B => B.cup(0, 0, 36, 20), [
      s('Lege Kupfer in den Becher.', CU, [0, 5, 22, 2], above(36, CU)),
      s('Erhitze es mit dem Hitze-Pinsel, bis es schwarz wird.', HEAT, [0, 2, 26, 3], above(18, CUO)),
      s('Streue Kohle darauf.', COAL, [0, 9, 22, 3], c => c.used(COAL) >= 40 || c.n(COAL) >= 40),
      s('Rühre um und …', STIR, [0, 3, 26, 5], c => c.ticks > 50),
      s('… erhitze alles stark. Es wird wieder rotes Kupfer.', HEAT, [0, 3, 26, 5], c => c.ev('kupfergewinnung') >= 4)
    ]);
  v('hochofen', 'metall', 'Eisen aus dem Hochofen', 'Kohle nimmt dem Eisenerz (Rost) den Sauerstoff weg. Flüssiges Eisen fließt unten heraus. So wird bis heute Stahl gemacht.', '2 Fe₂O₃ + 3 C → 4 Fe + 3 CO₂',
    B => { B.cup(0, 0, 32, 34, WALL); }, [
      s('Fülle Eisenerz (Rost) in den Ofen.', RUST, [0, 14, 20, 3], above(90, RUST)),
      s('Fülle Kohle dazu.', COAL, [0, 20, 20, 3], above(90, COAL)),
      s('Mische alles gut.', STIR, [0, 5, 24, 8], c => c.ticks > 90),
      s('Heize mit dem Laser auf über 900 °C.', LASER, [0, 6, 20, 4], c => c.ev('hochofen') >= 15),
      wait('Lass es abkühlen: Aus dem flüssigen Eisen wird festes Eisen.', above(12, FE), { idle: true })
    ]);
  v('messing', 'metall', 'Falsches Gold: Messing', 'Schmilzt man Kupfer und Zink zusammen, entsteht Messing. Es glänzt wie Gold. Gemischte Metalle heißen Legierung.', 'Cu + Zn → Messing',
    B => B.cup(0, 0, 32, 20, WALL), [
      s('Lege Kupfer in den Tiegel.', CU, [0, 8, 20, 3], above(60, CU)),
      s('Lege Zink dazu.', ZN, [0, 12, 20, 3], above(50, ZN)),
      s('Schmilz alles mit dem Laser.', LASER, [0, 4, 20, 4], c => c.ev('messing') >= 12),
      wait('Lass es abkühlen: goldgelbes Messing!', above(20, BRASS), { idle: true })
    ]);
  v('schmelzen', 'metall', 'Wer schmilzt zuerst?', 'Jedes Metall hat seine eigene Schmelztemperatur: Zink 420 °C, Aluminium 660 °C, Kupfer 1085 °C, Eisen 1538 °C.', '',
    B => { [[-36, ZN], [-12, AL], [12, CU], [36, FE]].forEach(([x, m]) => B.cup(x, 0, 20, 14, WALL).in(x, 0, 20, 3, m)); }, [
      s('Erhitze das Zink ganz links mit dem Laser.', LASER, [-36, 3, 14, 1], above(6, ZNL)),
      s('Erhitze das Aluminium daneben.', LASER, [-12, 3, 14, 1], above(6, ALL)),
      s('Erhitze das Kupfer.', LASER, [12, 3, 14, 1], above(6, CUL)),
      s('Erhitze das Eisen. Es braucht am längsten.', LASER, [36, 3, 14, 1], above(6, IRONL))
    ]);
  v('gold', 'metall', 'Gold bleibt Gold', 'Säure löst Zink und Eisen auf, aber Gold nicht. Edle Metalle reagieren kaum. Darum rostet Goldschmuck nie.', '',
    B => { B.cup(0, 0, 44, 28); B.f(-18, 1, -8, 2, ZN).f(-5, 1, 5, 2, FE).f(8, 1, 18, 2, AU); }, [
      s('Im Becher liegen Zink, Eisen und Gold. Gieße Salzsäure darüber.', ACID, [0, 16, 32, 4], c => c.used(ACID) >= 260 || c.n(ACID) >= 220),
      wait('Warte. Zink und Eisen lösen sich auf, Gold bleibt übrig.', c => c.n(ZN) < 5 && c.n(FE) < 10 && c.n(AU) >= 20, { more: ACID })
    ]);
  v('alkali', 'metall', 'Drei wilde Metalle', 'Lithium, Natrium und Kalium reagieren mit Wasser, eines heftiger als das andere. Es entstehen Wasserstoff und Lauge.', '2 Na + 2 H₂O → 2 NaOH + H₂',
    B => { for (const x of [-36, 0, 36]) B.cup(x, 0, 30, 26).in(x, 0, 30, 9, WATER); }, [
      s('Links: ein wenig Lithium. Es brennt rot.', LI, [-36, 14, 6, 1], c => c.ev('alkali') >= 3, { slow: true }),
      s('Mitte: ein wenig Natrium. Es brennt gelb.', NA, [0, 14, 6, 1], c => c.ev('alkali') >= 3, { slow: true }),
      s('Rechts: ein wenig Kalium. Abstand halten!', K, [36, 14, 6, 1], c => c.ev('alkali') >= 3, { slow: true })
    ]);
  v('glas', 'metall', 'Glas aus Sand', 'Bei etwa 1700 °C schmilzt Sand und erstarrt zu Glas. Mit Zusätzen wie Soda geht es in der Fabrik schon bei weniger Hitze.', 'SiO₂ (Sand) → Glas',
    B => B.cup(0, 0, 36, 14, WALL), [
      s('Schütte Sand in die Form.', SAND, [0, 8, 24, 3], above(80, SAND)),
      s('Schmilz ihn mit dem Laser.', LASER, [0, 2, 24, 3], above(30, MOLTEN)),
      wait('Lass es abkühlen: Der Sand ist zu Glas geworden.', above(30, GLASS), { idle: true })
    ]);
  v('lava', 'metall', 'Neue Inseln aus Lava', 'Fließt Lava ins Meer, wird sie sofort zu Stein, und das Wasser verdampft. So wachsen Vulkaninseln.', 'Lava → Stein',
    B => B.cup(0, 0, 50, 26, WALL).in(0, 0, 50, 7, WATER), [
      s('Gieße Lava in das Wasser.', LAVA, [0, 22, 16, 3], c => c.ev('abgeschreckt') >= 25),
      wait('Miss die Temperatur des neuen Steins.', c => c.look(STONE), { see: STONE })
    ]);
  v('thermit', 'metall', 'Schienen schweißen', 'Aluminium reißt dem Rost den Sauerstoff weg. Dabei wird es über 2000 °C heiß, und flüssiges Eisen entsteht. So schweißen Fachleute Bahnschienen.', 'Fe₂O₃ + 2 Al → 2 Fe + Al₂O₃',
    B => B.cup(0, 0, 32, 18, WALL), [
      s('Streue Rost in den Tiegel.', RUST, [0, 6, 20, 3], above(60, RUST)),
      s('Streue Aluminium dazu.', AL, [0, 10, 20, 3], above(60, AL)),
      s('Mische beides gut.', STIR, [0, 4, 24, 5], c => c.ticks > 70),
      s('Zünde mit dem Laser.', LASER, [0, 6, 16, 2], c => c.ev('thermit') >= 12)
    ]);
  v('beton', 'metall', 'Beton anrühren', 'Zement trocknet nicht einfach. Er verbindet sich mit dem Wasser und wird sogar unter Wasser hart.', 'Zement + Wasser → Beton',
    B => B.cup(0, 0, 40, 18, WALL), [
      s('Schütte Zement in die Form.', CEMENT, [0, 9, 26, 3], above(110, CEMENT)),
      s('Gieße Wasser dazu.', WATER, [0, 13, 26, 3], c => c.used(WATER) >= 60 || c.n(WATER) >= 60),
      wait('Warte, bis er hart ist.', above(60, CONC), { more: WATER })
    ]);

  // ---------- 🌱 Natur und Küche ----------
  v('fotosynthese', 'natur', 'Pflanzen machen Sauerstoff', 'Mit Licht verwandeln Pflanzen Kohlendioxid in Sauerstoff und Zucker. Das heißt Fotosynthese. Davon lebt die ganze Erde.', '6 CO₂ + 6 H₂O + Licht → Zucker + 6 O₂',
    B => { B.box(0, 0, 52, 36); B.f(-24, 1, 24, 3, MUD).f(-14, 4, -13, 16, PLANT).f(-1, 4, 0, 20, PLANT).f(12, 4, 13, 14, PLANT); for (const [x, y] of [[-14, 9], [-14, 14], [0, 8], [0, 13], [0, 18], [12, 9]]) B.f(x - 4, y, x + 5, y, PLANT); }, [
      s('Der Kasten ist dicht. Fülle ihn mit Kohlendioxid.', CO2, [0, 22, 44, 11], above(260, CO2)),
      wait('Es muss Tag sein. Warte: Aus Grau wird Blau, also Sauerstoff.', above(120, O2), { day: true }),
      wait('Warte, bis fast das ganze Kohlendioxid verbraucht ist.', c => c.n(CO2) < 60 && c.n(O2) > 180, { day: true })
    ]);
  v('priestley', 'natur', 'Die Pflanze rettet die Kerze', 'Diesen Versuch machte Joseph Priestley 1771. Die Kerze verbraucht Sauerstoff, die Pflanze macht ihn wieder neu.', '',
    B => { B.box(0, 0, 44, 30); B.f(-14, 1, -9, 8, CANDLE, 250); B.f(-20, 1, -16, 1, WALL).f(4, 1, 20, 2, MUD); for (const x of [6, 12, 18]) B.f(x, 3, x, 16, PLANT).f(x - 2, 8, x + 2, 8, PLANT).f(x - 2, 13, x + 2, 13, PLANT); }, [
      wait('Die Kerze brennt neben einer Pflanze. Es ist Nacht. Warte, bis sie ausgeht.', c => !c.lit(CANDLE), { day: false }),
      wait('Mache das Licht an (Taste „Licht“) und warte, bis die Pflanze das CO₂ verbraucht hat.', c => c.day() && c.o2() > 16.5, { day: true }),
      s('Zünde die Kerze mit dem Laser wieder an. Es ist wieder Sauerstoff da!', LASER, [-12, 8, 3, 1], c => c.lit(CANDLE), { day: true })
    ]);
  v('nacht', 'natur', 'Nachts atmen auch Pflanzen', 'Ohne Licht gibt es keine Fotosynthese. Dann verbraucht die Pflanze selbst Sauerstoff und gibt Kohlendioxid ab, genau wie wir.', '',
    B => { B.box(0, 0, 40, 30); B.f(-18, 1, 18, 2, MUD); for (const x of [-12, -4, 4, 12]) B.f(x, 3, x, 18, PLANT).f(x - 3, 9, x + 3, 9, PLANT).f(x - 3, 14, x + 3, 14, PLANT); }, [
      wait('Mache das Licht aus (Taste „Licht“).', c => !c.day(), { day: false }),
      wait('Warte: Es entsteht graues Kohlendioxid.', above(14, CO2), { day: false }),
      wait('Mache das Licht wieder an. Das Kohlendioxid wird zu Sauerstoff.', c => c.day() && c.n(CO2) < 6, { day: true })
    ]);
  v('keimen', 'natur', 'Vom Samen zur Blume', 'Ein Samen braucht Wasser und Wärme zum Keimen. Danach braucht die Pflanze Licht.', '',
    B => B.cup(0, 0, 50, 14, WALL).in(0, 0, 50, 6, EARTH), [
      s('Gieße die Erde, bis sie feucht ist.', WATER, [0, 12, 34, 2], above(60, MUD)),
      s('Streue ein paar Samen darauf.', SEED, [0, 12, 34, 1], c => c.used(SEED) >= 6 || c.n(SEED) >= 6, { slow: true }),
      wait('Warte, bis etwas keimt.', c => c.all('keimt') >= 1, { day: true }),
      wait('Lass die Pflanzen wachsen, bis eine blüht.', c => c.all('blueht') >= 1, { day: true })
    ]);
  v('gaerung', 'natur', 'Hefe pupst', 'Hefepilze fressen Zucker und machen daraus Kohlendioxid und Alkohol. Das Gas macht den Brotteig locker.', 'Zucker → 2 Alkohol + 2 CO₂',
    B => B.box(0, 0, 40, 40), [
      s('Fülle Wasser ein.', WATER, [0, 16, 28, 4], above(260, WATER)),
      s('Löse Zucker darin.', SUGAR, [0, 22, 26, 3], above(110, SUGARW)),
      s('Gib Hefe dazu.', YEAST, [0, 22, 26, 3], c => c.used(YEAST) >= 40 || c.n(YEAST) >= 40),
      wait('Warte: Blasen steigen auf, CO₂ sammelt sich.', c => c.n(CO2) + c.n(FIZZ) >= 35)
    ]);
  v('staerke', 'natur', 'Steckt da Stärke drin?', 'Iod färbt Stärke tief blau. So findet man heraus, ob in Kartoffeln, Brot oder Nudeln Stärke steckt. Zucker bleibt braun.', 'Stärke + Iod → blauschwarz',
    B => B.cup(-24, 0, 32, 24).cup(24, 0, 32, 24).in(-24, 0, 32, 4, SUGAR).in(24, 0, 32, 4, STARCH), [
      s('Links liegt Zucker. Tropfe Iodlösung darauf.', IOD, [-24, 14, 20, 3], c => c.in(IOD, -40, 1, -9, 23) >= 60),
      s('Rechts liegt Stärke. Tropfe auch hier Iodlösung darauf.', IOD, [24, 14, 20, 3], c => c.ev('staerke') >= 15),
      wait('Nur die Stärke wird blauschwarz.', above(50, IODB))
    ]);
  v('kupfersulfat', 'natur', 'Das Pulver, das Wasser findet', 'Weißes Kupfersulfat wird mit Wasser blau. So weist man Wasser nach. Erhitzt man es, wird es wieder weiß.', 'CuSO₄ + 5 H₂O ⇌ CuSO₄·5H₂O',
    B => B.cup(0, 0, 36, 20), [
      s('Streue weißes Kupfersulfat in die Schale.', CUSW, [0, 6, 22, 3], above(80, CUSW)),
      s('Tropfe ein wenig Wasser darauf.', WATER, [0, 12, 22, 1], c => c.ev('wassernachweis') >= 40, { slow: true }),
      s('Erhitze das blaue Pulver. Es wird wieder weiß.', HEAT, [0, 3, 26, 3], c => c.ev('entwaessert') >= 20)
    ]);
  v('wurzel', 'natur', 'Eine Lampe für die Pflanze', 'Pflanzen brauchen Licht, aber nicht unbedingt die Sonne. Unter besonderen Lampen wachsen sie sogar im Keller.', '',
    B => { B.box(0, 0, 50, 40, WALL); B.f(-23, 1, 23, 4, MUD); }, [
      wait('Mache das Tageslicht aus (Taste „Licht“).', c => !c.day(), { day: false }),
      s('Hänge eine Pflanzenlampe an die Decke.', LAMP, [0, 37, 20, 2], above(16, LAMP), { day: false }),
      s('Streue Samen auf die feuchte Erde.', SEED, [0, 10, 34, 1], c => c.used(SEED) >= 6 || c.n(SEED) >= 6, { slow: true, day: false }),
      wait('Warte, bis Pflanzen wachsen.', c => c.ev('keimt') >= 1 && c.n(PLANT) >= 25, { day: false })
    ]);

  // ---------- ❄️ Kalt, hell und laut ----------
  v('kaeltemischung', 'kalt', 'Kälter als Eis', 'Salz lässt Eis schmelzen. Dafür wird Wärme gebraucht, und die Mischung wird bis zu −21 °C kalt. So machte man früher Speiseeis.', '',
    B => B.cup(0, 0, 36, 24).in(0, 0, 36, 7, SNOW), [
      wait('Miss die Temperatur vom Schnee.', c => c.look(SNOW), { see: SNOW }),
      s('Streue Salz darauf.', SALT, [0, 14, 24, 3], c => c.ev('kaelte') >= 25),
      wait('Miss noch einmal: Es ist viel kälter geworden.', c => c.min(BRINE) < -9 || c.min(SNOW) < -12)
    ]);
  v('stickstoff', 'kalt', 'Minus 196 Grad', 'Flüssiger Stickstoff ist so kalt, dass Wasser sofort gefriert. Dabei kocht er selbst und wird zu Gas.', 'N₂ (flüssig) → N₂ (Gas)',
    B => B.cup(0, 0, 40, 28).in(0, 0, 40, 6, WATER), [
      s('Gieße flüssigen Stickstoff auf das Wasser.', LN2, [0, 20, 26, 4], c => c.n(ICE) >= 40),
      wait('Aus dem Wasser wird Eis. Miss, wie kalt es ist.', c => c.min(ICE) < -20)
    ]);
  v('trockeneis', 'kalt', 'Nebel aus Trockeneis', 'Trockeneis ist gefrorenes Kohlendioxid. Es schmilzt nicht, sondern wird direkt zu Gas. Das heißt Sublimation. Der Nebel besteht aus Wassertröpfchen.', 'CO₂ (fest) → CO₂ (Gas)',
    B => B.cup(0, 0, 40, 30).in(0, 0, 40, 9, WATER), [
      s('Wirf Trockeneis ins Wasser.', DRYICE, [0, 18, 20, 3], c => c.ev('nebel') >= 10),
      wait('Nebel quillt heraus, und CO₂ sammelt sich.', c => c.ev('nebel') + c.ev('zu' + CO2) >= 25)
    ]);
  v('luminol', 'kalt', 'Leuchten ohne Strom', 'Die Reaktion gibt Licht statt Wärme ab. So leuchten Knicklichter und Glühwürmchen. Die Polizei findet damit Blutspuren.', '',
    B => B.cup(0, 0, 36, 32).in(0, 0, 36, 9, LUM), [
      wait('Mache das Licht aus (Taste „Licht“).', c => !c.day(), { day: false }),
      s('Gieße Wasserstoffperoxid dazu.', H2O2, [0, 20, 24, 3], c => c.ev('leuchten') >= 20, { day: false }),
      s('Rühre um: Es leuchtet blau!', STIR, [0, 7, 28, 10], above(200, LUMG), { day: false })
    ]);
  v('dampfdruck', 'kalt', 'Warum ein Topf ein Ventil braucht', 'Dampf braucht viel mehr Platz als Wasser. Im geschlossenen Glas steigt der Druck, bis es platzt. Nie etwas fest Verschlossenes erhitzen!', '',
    B => { B.legs(0, 30, 10).box(0, 10, 30, 20).in(0, 10, 30, 14, WATER); }, [
      s('Das Glas ist fest verschlossen. Stelle einen Brenner darunter.', BURNER, [0, 1, 14, 3], above(12, BURNER)),
      wait('Halte den Zeiger in das Gas oben im Glas und beobachte den Druck.', c => c.ev('kocht') >= 40),
      wait('Achtung …', c => c.ev('platzen') >= 1)
    ]);
  v('eisschmelzen', 'kalt', 'Eis bleibt bei 0 Grad', 'Solange noch Eis da ist, bleibt es bei 0 °C. Die Wärme wird zum Schmelzen gebraucht. Darum kühlen Eiswürfel so gut.', 'H₂O (fest) → H₂O (flüssig)',
    B => { B.f(-12, 0, 12, 0, HOT).f(-17, 1, 17, 2, WALL); B.cup(0, 3, 36, 22); B.f(-10, 4, 10, 12, ICE); }, [
      wait('Halte den Zeiger auf das Eis. Wie kalt ist es?', c => c.look(ICE), { see: ICE }),
      wait('Die Platte heizt. Das Eis schmilzt, wird aber nicht wärmer als 0 °C.', c => c.n(WATER) >= 60 && c.max(ICE) <= 1),
      wait('Warte, bis alles Wasser ist.', c => c.n(ICE) === 0)
    ]);

  // ---------- Auswertung für die Checkliste ----------
  // base: Stand beim Beginn des Schritts; look: Stoff unter dem Zeiger
  function context(G, B, base, info) {
    const { t, T, gw } = G, cnt = new Int32Array(128), sum = {}, mx = {}, mn = {}, hy = {}, M = L.M;
    for (let i = 0; i < t.length; i++) { const a = t[i]; if (!a || a === WALL) continue; cnt[a]++; const q = T[i]; sum[a] = (sum[a] || 0) + q; if (!(mx[a] >= q)) mx[a] = q; if (!(mn[a] <= q)) mn[a] = q; hy[a] = (hy[a] || 0) + B.fy - (i / gw | 0); }
    const find = id => t.indexOf(id);
    const near = id => { const i = find(id); if (i < 0) return -1; for (let k = 0; k < t.length; k++) if (t[k] === id) for (const j of [k - gw, k - 1, k + 1]) if (L.PASS[t[j]]) return j; return -1; };
    const room = () => G.regs.reduce((a, r) => r && !r.open && (!a || r.vol > a.vol) ? r : a, null);
    const c = {
      cnt, ticks: G.tick - base.tick, n: id => cnt[id], used: id => (base.used[id] || 0), ev: k => (G.ev[k] || 0) - (base.ev[k] || 0), all: k => G.ev[k] || 0, day: () => G.day,
      max: id => mx[id] ?? -999, min: id => mn[id] ?? 999, avg: id => cnt[id] ? sum[id] / cnt[id] : -999, h: id => cnt[id] ? hy[id] / cnt[id] : 0,
      in: (id, x0, y0, x1, y1) => { let n = 0; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = B.at(x, y); if (i >= 0 && t[i] === id) n++; } return n; },
      look: id => info.look === id, o2: () => { const r = room(); return r ? (r.o2 / r.vol) / L.AIR * 21 : 21; },
      closed: id => { const j = near(id); return j >= 0 && !G.open[j]; }, open: id => { const j = near(id); return j < 0 || !!G.open[j]; },
      lit: id => { for (let i = 0; i < t.length; i++) if (t[i] === id && G.life[i] > 0) return true; return false; },
      fires: () => cnt.reduce((a, q, i) => a + (M[i] && M[i].k === 5 ? q : 0), 0)
    };
    return c;
  }
  // „Vormachen“: führt einen Schritt für ein paar Takte selbst aus (auch für die Bedienung ohne Maus und für die Tests)
  function demo(S, G, B, st, base, info) {
    if (st.day !== undefined) G.day = st.day;
    if (st.see !== undefined || st.ok && !st.at && !st.idle) { const i = G.t.indexOf(st.see ?? E); if (st.see !== undefined && i >= 0) { info.look = st.see; info.at = i; } }
    const m = st.more ?? (st.idle ? undefined : st.m), at = st.at || info.last; if (m === undefined || !at) return;
    if (st.at) info.last = st.at;
    const [x, y, w = 3, h = 1] = at, x0 = x - (w >> 1), k = L.M[m] && m !== E ? L.M[m].k : -1, solid = k === 1 && m !== E;
    if (st.more !== undefined && G.tick % 6) return;
    if (st.shape || m === E) { shape(B, st); return; }   // Glocke, Deckel und Löcher in einem Zug
    const n = st.slow ? (G.tick % 10 ? 0 : 1) : solid ? 30 : k === 5 ? 3 : Math.max(4, w * h >> 4);
    for (let q = 0; q < (k < 0 ? 2 : n); q++) {
      const X = B.cx + x0 + (Math.random() * w | 0), Y = B.fy - 1 - y - (Math.random() * h | 0); if (X < 1 || Y < 1 || X >= G.gw - 1 || Y >= G.gh - 1) continue;
      const i = Y * G.gw + X;
      if (k >= 0) { if (G.t[i] === E || (solid ? L.KI[G.t[i]] !== 1 : L.isFire(G.t[i]))) { if (k !== 5 || G.ox[i] > 60) { L.set(G, i, m); if (L.M[m].T0 === undefined) G.T[i] = L.ROOM; base.used[m] = (base.used[m] || 0) + 1; } } }
      else { L.disc(G, X, Y, m === LASER ? 2 : 3, (j, a, b) => tool(S, G, m, j, a, b)); base.used[m] = (base.used[m] || 0) + 1; }
    }
  }
  function shape(B, st) {
    const [x, y, w, h] = st.at, x0 = x - (w >> 1);
    if (st.shape === 'bell') B.bell(x, y, w, h); else if (st.shape === 'lid') B.f(x0, y, x0 + w - 1, y + h - 1, WALL); else B.f(x0, y - 1, x0 + w - 1, y + h, E);
  }
  function tool(S, G, m, j, x, y) {
    const { t } = G, M = L.M;
    if (m === HEAT || m === LASER) { if (t[j] !== E && t[j] !== GLASS && t[j] !== WALL || m === HEAT) L.heat(S, G, j, x, y, m === LASER ? 15 : 1); }
    else if (m === COOL) { if (t[j] !== WALL) G.T[j] = Math.max(-190, G.T[j] - 14 / Math.max(1, L.HC[t[j]])); }
    else if (m === STIR) {   // mit einer zufälligen Nachbarzelle tauschen (nur bewegliche Stoffe)
      const k = M[t[j]].k; if (k !== 2 && k !== 3) return;
      const d = [1, -1, G.gw, -G.gw][Math.random() * 4 | 0], n = 1 + (Math.random() * 7 | 0); let q = j;
      for (let z = 0; z < n; z++) { const a = t[q + d], ka = a === undefined ? 1 : M[a].k; if (ka !== 2 && ka !== 3) break; q += d; }   // nicht durch Wände rühren
      if (q !== j) L.swap(G, j, q);
    }
  }
  // Ein Schritt mit Werkzeug (Rühren, Laser, Hitze, Kälte) zählt erst, wenn man es wirklich benutzt hat
  const needTool = (st, base) => [STIR, LASER, HEAT, COOL].includes(st.m) && (base.used[st.m] || 0) < 8;
  window.LabVersuche = { needTool, demo, tool, shape, CATS, LIST, builder, context, floor: G => G.gh - 3 - (G.lift || 0) };
})();
