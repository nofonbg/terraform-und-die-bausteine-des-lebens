// ============================================================================
// loese-alle.js – löst automatisch ALLE Moleküle im Molekül-Baukasten
// ----------------------------------------------------------------------------
// Aufruf (einfachste Methode: Browser-Konsole):
//   1. http://localhost:8080 im Browser öffnen
//   2. DevTools öffnen (F12 bzw. Cmd+Opt+I auf dem Mac)
//   3. Kompletten Inhalt dieser Datei in die Konsole kopieren, Enter drücken
//   4. Fortschritt verfolgen: jede Zeile meldet ein gelöstes Molekül
//
// Nach dem Lauf: alle Moleküle sind gezählt -> Mond-Überblendung steht
// auf maximalen Wert (70 % × gelöste Arten / alle Moleküle im JSON).
//
// Hinweis: Das Skript nutzt das Test-Handle window.__mk und klickt per
// synthetischen PointerEvents exakt wie ein Mensch (Fach laden -> Sockets
// klicken). Es zählt pro Molekülart nur einmal – mehrfaches Ausführen
// ändert die Überblendung nicht.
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

  // Füllt das aktuell angezeigte Molekül komplett (Fach + Sockets klicken)
  async function looseAktuellesMolekuel(maxRunden = 80) {
    for (let runde = 0; runde < maxRunden; runde++) {
      if (mk.molecule.sockets.every((n) => n.filledBy)) return true;
      const frei = mk.molecule.sockets.find((n) => !n.filledBy && !n.reserved);
      if (!frei) { await wait(1200); continue; }
      const sym = frei.element;
      if (!mk.magazin || mk.magazin.symbol !== sym || mk.magazin.count <= 0) {
        const ball = mk.balls.find((b) => b.userData.symbol === sym && !b.userData.socket && !b.userData.inFlight);
        if (!ball) { await wait(1200); continue; }
        const bp = mk.screenPos(ball);
        click(bp.x, bp.y);
        await wait(1800);
      }
      const s = mk.molecule.sockets.find((n) => !n.filledBy && !n.reserved && n.element === sym);
      if (!s) { await wait(800); continue; }
      const sp = mk.screenPos(s.ring);
      click(sp.x, sp.y);
      await wait(2600);
    }
    return mk.molecule.sockets.every((n) => n.filledBy);
  }

  // Alle Molekül-IDs aus dem Dropdown lesen (kommt direkt aus molekuele.json)
  const sel = document.getElementById('molekSel');
  const ids = [...sel.options].map((o) => o.value);
  console.log(`Loese ${ids.length} Molekuele: ${ids.join(', ')}`);

  for (const id of ids) {
    sel.value = id;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    await wait(1500);
    const ok = await looseAktuellesMolekuel();
    await wait(2500); // Tick muss den Erfolg erkennen
    console.log(ok ? `✓ ${id} gelöst` : `✗ ${id} NICHT vollständig (${mk.molecule.sockets.filter((n) => n.filledBy).length}/${mk.molecule.sockets.length})`);
  }

  // Endzustand melden
  let mond = null;
  mk.scene.traverse((o) => {
    if (o.isMesh && o.material?.map && /mond\.jpg/.test(o.material.map.image?.src || '')) mond = o;
  });
  const anteil = mond?.children[0]?.material?.opacity;
  console.log(`Fertig. Mond-Überblendung: ${anteil !== undefined ? (anteil * 100).toFixed(0) + ' %' : 'n/a'}`);
})();