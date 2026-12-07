// ============================================================================
// loese-alle.js – löst automatisch ALLE Moleküle im Molekül-Baukasten
// ----------------------------------------------------------------------------
// Aufruf (einfachste Methode: Browser-Konsole):
//   1. http://localhost:8080 im Browser öffnen
//   2. DevTools öffnen (F12 bzw. Cmd+Opt+I auf dem Mac)
//   3. Kompletten Inhalt dieser Datei in die Konsole kopieren, Enter drücken
//   4. Fortschritt verfolgen: jede Zeile meldet ein gelöstes Molekül
//
// Ablauf (UI-Vorspiel, damit der Lauf wie ein Mensch aussieht):
//   a) Missions-Box wird gezeigt (beim Erststart automatisch, sonst per
//      #missionLink eingeblendet) und läuft 3 Sekunden mit eingeblendeten
//      Fortschrittsbalken, dann schließen
//   b) damit sind die beiden Dropdown-Listen (MOLEKÜL / GERÜST) sichtbar
//      und bedienbar; das Info-Panel (#ui) BLEIBT offen, damit die
//      Molekülart während des Laufs sichtbar ist
//   c) am Ende wird die Abschluss-Box („Hi Terraformer“) angezeigt und
//      stehen gelassen – finaleGSeen wird vorher geleert, damit die App
//      sie auch wirklich einblendet
//
// Löse-Strategie (schneller als naives Socket-für-Socket):
//   - Moleküle werden nach Größe (Atomzahl) gelöst, aufsteigend: erst O₂,
//     zuletzt C₆H₁₂O₆ – dieselbe Reihenfolge wie im Dropdown.
//   - pro Molekül werden die Atomarten GRUPIERT: jede Art wird erst
//     vollständig verbaut, bevor die nächste gewählt wird. Ein Klick auf ein
//     Fach lädt den ganzen Bedarf dieser Art (ladeMagazin zählt die freien
//     Sockets) – ein Fach-Klick pro Art statt einem pro Atom.
//   - Wartezeiten an Sockets nur so lang wie der Flug-Tween dauert (0.35 s),
//     nicht mehr wie früher 2.6 s.
//   - Die Auflösung beim Mond (Warten 1.6 s → Flug 4.5 s → Docken 2.5 s →
//     Flux 2.2 s) wird als ganzes abgewartet (Signal: molecule.group.visible
//     === false nach beendeAufloesung), bevor das nächste Molekül
//     angewählt wird.
//
// Nach dem Lauf: alle Moleküle sind gezählt -> Mond-Überblendung steht auf
// maximalen Wert. Das Skript nutzt das Test-Handle window.__mk und klickt per
// synthetischen PointerEvents exakt wie ein Mensch. Es zählt pro Molekülart
// nur einmal – mehrfaches Ausführen ändert die Überblendung nicht.
// ============================================================================
(async () => {
  const mk = window.__mk;
  if (!mk) { console.error('window.__mk nicht gefunden – läuft die aktuelle Version?'); return; }

  const cv = mk.renderer.domElement;
  cv.setPointerCapture = () => {};
  cv.releasePointerCapture = () => {};

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const click = (x, y) => {
    cv.dispatchEvent(new PointerEvent('pointermove',  { clientX: x, clientY: y, button: 0, bubbles: true, pointerId: 1 }));
    cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, button: 0, bubbles: true, pointerId: 1 }));
    cv.dispatchEvent(new PointerEvent('pointerup',   { clientX: x, clientY: y, button: 0, bubbles: true, pointerId: 1 }));
  };
  // bis fn() truthy wird (Poll, max. maxMs)
  async function warte(fn, maxMs = 5000, schritt = 150) {
    const t0 = performance.now();
    while (performance.now() - t0 < maxMs) {
      if (fn()) return true;
      await wait(schritt);
    }
    return false;
  }

  // ---- UI-Vorspiel: Mission 3 s mit Balken → Dropdowns → Panel offen ----
  const missionBox = document.getElementById('mission');
  if (missionBox.hidden) document.getElementById('missionLink').click(); // Erststart übersprungen?
  await warte(() => !missionBox.hidden, 3000);
  // Fortschrittsbalken zählt die 3 s Missions-Anzeige herunter
  const missionCard = missionBox.querySelector('.mission-card');
  const balken = document.createElement('div');
  balken.style.cssText = 'margin:14px 0 10px;height:6px;border-radius:3px;background:rgba(47,214,255,.18);overflow:hidden';
  const fuellung = document.createElement('div');
  fuellung.style.cssText = 'height:100%;width:0;border-radius:3px;background:linear-gradient(90deg,#2fd6ff,#d4489b);transition:width 3s linear';
  balken.appendChild(fuellung);
  missionCard.insertBefore(balken, document.getElementById('missionBtn'));
  console.log('1) Missions-Box gezeigt – läuft 3 s mit Fortschrittsbalken');
  requestAnimationFrame(() => { fuellung.style.width = '100%'; });
  await wait(3000);
  balken.remove();
  document.getElementById('missionBtn').click(); // annehmen → Haupt-UI wird sichtbar
  await wait(250);
  const molekSel = document.getElementById('molekSel');
  const formSel = document.getElementById('formSel');
  console.log(`2) Dropdown-Listen sichtbar: MOLEKÜL (${molekSel.options.length} Einträge), GERÜST (${formSel.options.length} Einträge)`);
  console.log('3) Dialogbox (#ui) bleibt offen – die Molekülart bleibt sichtbar');
  // damit die App die Abschluss-Box am Ende auch wirklich einblendet
  localStorage.removeItem('finaleGesehen');

  // ---- Magazin für eine Atomart laden (ein Fach-Klick = ganzer Bedarf) ----
  async function ladeMagazinFuer(sym) {
    for (let versuch = 0; versuch < 6; versuch++) {
      const ball = mk.balls.find((b) => b.userData.symbol === sym && !b.userData.socket && !b.userData.inFlight);
      if (!ball) { await wait(400); continue; }
      const bp = mk.screenPos(ball);
      click(bp.x, bp.y);
      await wait(250);
      // Klick könnte (Überlappung) eine andere Kugel getroffen haben: prüfen
      if (mk.magazin && mk.magazin.symbol === sym && mk.magazin.count > 0) return true;
    }
    return false;
  }

  // Füllt das aktuell angezeigte Molekül – Atomart für Atomart vollständig
  async function looseAktuellesMolekuel() {
    const reihenfolge = [];
    for (const n of mk.molecule.sockets) {
      if (!reihenfolge.includes(n.element)) reihenfolge.push(n.element);
    }
    for (const sym of reihenfolge) {
      if (!(await ladeMagazinFuer(sym))) return false;
      for (let runde = 0; runde < 60; runde++) {
        const s = mk.molecule.sockets.find((n) => !n.filledBy && !n.reserved && n.element === sym);
        if (!s) break; // Art vollständig verbaut → nächste Art
        const sp = mk.screenPos(s.ring);
        click(sp.x, sp.y);
        await wait(200); // Flug-Tween dauert 0.35 s; nächster Klick kann laufen
      }
    }
    // Letzter Flug-Tween (0.35 s) muss landen, bevor das Ergebnis zählt –
    // sonst steht der letzte Socket noch auf `reserved` und zählt als frei
    await warte(() => mk.molecule.sockets.every((n) => n.filledBy), 2000);
    return mk.molecule.sockets.every((n) => n.filledBy);
  }

  // Mond-Sequenz komplett abwarten: Erfolg → Flug → Docken → Auflösung
  async function warteAufloesung(maxMs = 25000) {
    return warte(() => mk.molecule && mk.molecule.group.visible === false, maxMs, 250);
  }

  // Alle Molekül-IDs nach Größe sortieren (Atomzahl aus molekuele.json,
  // aufsteigend: O₂ → C₆H₁₂O₆; bei gleicher Zahl bleibt die JSON-Reihenfolge).
  // Der Fetch beim Seitenstart kann noch laufen – kurz warten, Notfalls Fallback
  // auf die (ebenfalls sortierte) Dropdown-Reihenfolge.
  let ids = null;
  try {
    const daten = await (await fetch('molekuele.json')).json();
    const atomzahl = (m) => Math.max(...Object.values(m.varianten).map((v) => v.atome.length));
    ids = Object.entries(daten.molekuele)
      .sort(([, a], [, b]) => atomzahl(a) - atomzahl(b))
      .map(([id]) => id);
  } catch { /* Fallback unten */ }
  if (!ids || ids.length === 0) {
    await warte(() => molekSel.options.length > 0, 5000);
    ids = [...molekSel.options].map((o) => o.value);
  }
  console.log(`Loese ${ids.length} Molekuele (klein → groß): ${ids.join(', ')}`);

  for (const id of ids) {
    molekSel.value = id;
    molekSel.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(700); // Molekül umbauen
    const ok = await looseAktuellesMolekuel();
    console.log(ok ? `✓ ${id} gelöst` : `✗ ${id} NICHT vollständig (${mk.molecule.sockets.filter((n) => n.filledBy).length}/${mk.molecule.sockets.length})`);
    // Auflösung beim Mond muss abgeschlossen sein, bevor weitergegangen wird
    const fort = await warteAufloesung();
    console.log(fort ? `  Auflösung beim Mond abgeschlossen` : `  ✗ Timeout: Auflösung nicht gesehen`);
  }

  // Endzustand melden; die Abschluss-Box muss am Ende sichtbar sein
  const fertig = document.getElementById('fertig');
  const fertigZeigt = await warte(() => !fertig.hidden, 15000, 250);
  console.log(fertigZeigt ? 'Abschluss-Box („Hi Terraformer“) wird angezeigt' : '✗ Abschluss-Box nicht erschienen');
  let mond = null;
  mk.scene.traverse((o) => {
    if (o.isMesh && o.material?.map && /mond\.jpg/.test(o.material.map.image?.src || '')) mond = o;
  });
  const anteil = mond?.children[0]?.material?.opacity;
  console.log(`Fertig. Mond-Überblendung: ${anteil !== undefined ? (anteil * 100).toFixed(0) + ' %' : 'n/a'}`);
})();