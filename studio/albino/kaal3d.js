// Scheer het hoofd kaal: platte stripstijl met inktlijnen. Vasthouden = scheren, de kappersstoel draait dan vanzelf mee.
// Is het hoofd kaal, dan valt de drop van het nummer dat bij het kapsel hoort (via ALBINO's eigen SoundCloud).
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const vak = $('stoel'), teller = $('teller'), melding = $('melding'), hint = $('hint'), knopAuto = $('scheer-auto'), knopGeluid = $('scheer-geluid');
const SC_URL = 'https://soundcloud.com/albino_music/';
// drop = seconde waarop de drop valt, gemeten in de openbare golfvorm van SoundCloud. Alleen nummers die ingesloten mogen worden.
const KAPSELS = {
  mullet: { naam: 'Mullet', titel: 'RIJE MOAT', sc: SC_URL + 'rije-moat-1', drop: 32.95 },
  mohawk: { naam: 'Mohawk', titel: 'PICK UP THE PHONE', sc: SC_URL + 'albino-pick-up-the-phone', drop: 40.42 },
  curls: { naam: 'Curls', titel: 'BOUND BY NOISE', sc: SC_URL + 'bound-by-noise-official', drop: 100.39 },
};
const st = { kapsel: 'mullet', fase: 'eat', geluid: true, deel: 0 };
const FASES = { eat: 'eat', shave: 'shave', repeat: 'repeat' };
function fase(f) { st.fase = f; document.querySelectorAll('[data-fase]').forEach(w => w.classList.toggle('nu', w.dataset.fase === FASES[f])); knopAuto.textContent = f === 'repeat' ? 'Grow it back' : 'Shave it for me'; }

// ---------- geluid ----------
const geluid = (() => {
  let ctx = null, lus = null; const buf = {};
  try { const los = new OfflineAudioContext(1, 1, 44100); ['tondeuse', 'tondeuse-aan'].forEach(n => fetch(new URL(`geluid/${n}.mp3`, import.meta.url)).then(r => r.arrayBuffer()).then(a => los.decodeAudioData(a)).then(b => { buf[n] = b; }).catch(() => {})); } catch {}
  const zeker = () => { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch {} return ctx; };
  return {
    zeker,
    // echte opnames van een tondeuse (Freesound, CC0: 523416 en 424986)
    tondeuse(aan) {
      if (aan && !lus && st.geluid && zeker() && buf.tondeuse) {
        if (buf['tondeuse-aan']) { const k = ctx.createBufferSource(), kg = ctx.createGain(); k.buffer = buf['tondeuse-aan']; kg.gain.value = 0.25; k.connect(kg).connect(ctx.destination); k.start(); }
        const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.tondeuse; s.loop = true; g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.12); s.connect(g).connect(ctx.destination); s.start(); lus = { s, g };
      } else if (!aan && lus) { const t = ctx.currentTime; lus.g.gain.setTargetAtTime(0.0001, t, 0.05); lus.s.stop(t + 0.4); lus = null; }
    },
    // in haar klinkt een tondeuse zwaarder dan op een kale kop
    druk(vol) { if (lus) lus.s.playbackRate.setTargetAtTime(vol ? 0.93 : 1.04, ctx.currentTime, 0.06); },
  };
})();

const muziek = (() => {
  let widget = null, klaar = null, geladen = '', wil = false, speelt = false, gezet = false, wacht = 0;
  const api = () => window.SC?.Widget ? Promise.resolve() : new Promise((ok, nee) => { const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = ok; s.onerror = nee; document.head.append(s); });
  const OPT = { auto_play: false, color: '#0c0c0a', show_artwork: false, show_comments: false, show_teaser: false, sharing: false, buying: false, download: false, show_playcount: false, hide_related: true };
  const nr = () => KAPSELS[st.kapsel];
  function speel() {
    gezet = false; widget.setVolume(100); widget.seekTo(nr().drop * 1000); widget.play();
    clearTimeout(wacht); wacht = setTimeout(() => { if (wil && !speelt) { widget.seekTo(nr().drop * 1000); melding.textContent = 'Bald. Press play on the SoundCloud player to hear the drop.'; hint.textContent = 'Your browser blocked the music. Press play below for the drop.'; } }, 3500);
  }
  return {
    // bij de eerste haal alvast klaarzetten, zodat de drop straks meteen kan vallen
    zetKlaar() {
      if (!st.geluid) return;
      if (!klaar) {
        klaar = api().then(() => new Promise(ok => {
          const f = Object.assign(document.createElement('iframe'), { title: 'SoundCloud player', allow: 'autoplay', height: 20 });
          geladen = nr().sc; f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url: geladen, ...OPT }); $('sc-speler').append(f); $('nu').hidden = false;
          widget = window.SC.Widget(f); const E = window.SC.Widget.Events;
          widget.bind(E.READY, ok);
          widget.bind(E.PLAY, () => { speelt = true; clearTimeout(wacht); });
          widget.bind(E.PAUSE, () => { speelt = false; }); widget.bind(E.FINISH, () => { speelt = false; });
          // springt SoundCloud niet meteen naar de drop, dan één keer bijzetten
          widget.bind(E.PLAY_PROGRESS, p => { if (wil && !gezet) { gezet = true; if (p.currentPosition < nr().drop * 1000 - 400) widget.seekTo(nr().drop * 1000); } });
        })).catch(() => { klaar = null; melding.textContent = 'The music could not load. Shaving still works.'; });
      } else klaar.then(() => { if (widget && geladen !== nr().sc) { geladen = nr().sc; widget.load(geladen, OPT); } });
    },
    drop() {
      if (!st.geluid) return; wil = true; this.zetKlaar();
      klaar?.then(() => { if (!widget || !wil) return; if (geladen !== nr().sc) { geladen = nr().sc; widget.load(geladen, { ...OPT, callback: () => wil && speel() }); } else speel(); });
    },
    stop() { wil = false; clearTimeout(wacht); if (widget) widget.pause(); },
    get speelt() { return speelt; },
  };
})();

function toonNummer() { const k = KAPSELS[st.kapsel]; $('nu-titel').textContent = k.titel; $('nu-link').href = k.sc; }
function toonDeel(d) { st.deel = d; teller.textContent = `${Math.round(d * 100)}% bald`; }

// ---------- 3D ----------
(async () => {
  let THREE;
  try { THREE = await import('three'); } catch { return zonder3d(); }
  let r; try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return zonder3d(); }
  r.setPixelRatio(Math.min(2, devicePixelRatio)); vak.prepend(r.domElement); vak.classList.add('klaar');
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.35, 9.1); cam.lookAt(0, -0.02, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 1.35)); const zon = new THREE.DirectionalLight(0xffffff, 2.3); zon.position.set(-3, 5, 5); scene.add(zon);
  const trap = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); trap.minFilter = trap.magFilter = THREE.NearestFilter; trap.needsUpdate = true;
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: trap }), INKT = new THREE.MeshBasicMaterial({ color: 0x0c0c0a, side: THREE.BackSide }), vlak = c => new THREE.MeshBasicMaterial({ color: c });
  // inktlijn: dezelfde vorm iets dikker, binnenstebuiten en zwart
  const inkt = (geo, d = 0.035) => { const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); return new THREE.Mesh(g, INKT); };
  const deel = (geo, mat, ouder, x = 0, y = 0, z = 0, d = 0.035) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); if (d) g.add(inkt(geo, d)); g.position.set(x, y, z); ouder.add(g); return g; };
  const bol = (sx, sy, sz, a = 32) => new THREE.SphereGeometry(1, a, a * 0.75).scale(sx, sy, sz);

  const lijf = new THREE.Group(), kop = new THREE.Group(); scene.add(lijf); lijf.add(kop);
  const vorm = (d, uit = new THREE.Vector3()) => { let { x, y, z } = d; if (y < 0) { const t = -y; x *= 1 - 0.2 * t * t; z = z * (1 - 0.06 * t) + 0.16 * t * t; y *= 1.2; } else y *= 1.06; return uit.set(x * 0.95, y, z * 1.02); };
  const schedelGeo = new THREE.SphereGeometry(1, 64, 48); { const p = schedelGeo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { vorm(v.fromBufferAttribute(p, i), v); p.setXYZ(i, v.x, v.y, v.z); } schedelGeo.computeVertexNormals(); }
  const HUID = toon(0xf3c9ae);
  deel(schedelGeo, HUID, kop);
  const raakvlak = new THREE.Mesh(schedelGeo.clone().scale(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial()); raakvlak.visible = false; kop.add(raakvlak);
  // ruimer vlak om het haar heen: druk je op het haar naast of boven de schedel, dan pakt de tondeuse de dichtstbijzijnde plek op het hoofd
  const haarvlak = new THREE.Mesh(schedelGeo.clone().scale(1.35, 1.75, 1.35), new THREE.MeshBasicMaterial()); haarvlak.visible = false; kop.add(haarvlak);
  // glimplek op de kale kop: een platte witte vlek, zoals in een strip
  const glim = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32).scale(1.5, 0.75, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); glim.position.set(-0.36, 0.9, 0.58); glim.lookAt(-1.2, 3, 2.2); lijf.add(glim);
  for (const k of [-1, 1]) {
    deel(bol(0.12, 0.23, 0.16), HUID, kop, k * 0.96, -0.02, -0.02);
    const lens = deel(bol(0.37, 0.205, 0.1), toon(0x17171a), kop, k * 0.37, 0.13, 0.96, 0.03); lens.rotation.set(-0.02, k * 0.36, k * 0.1);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.05), vlak(0xffffff)); w.position.set(-0.1, 0.07, 0.125); w.rotation.z = 0.35; lens.add(w);
    const poot = deel(new THREE.BoxGeometry(0.05, 0.1, 0.85), toon(0x17171a), kop, k * 0.87, 0.15, 0.4, 0.025); poot.rotation.y = -k * 0.24;
    const brauw = deel(new THREE.CapsuleGeometry(0.045, 0.3, 4, 10).rotateZ(Math.PI / 2), toon(0x8a5a34), kop, k * 0.37, 0.46, 0.9, 0.025); brauw.rotation.set(-0.3, k * 0.35, k * 0.28);
  }
  deel(new THREE.BoxGeometry(0.2, 0.07, 0.08), toon(0x17171a), kop, 0, 0.14, 1.04, 0.02);
  deel(bol(0.15, 0.19, 0.17), HUID, kop, 0, -0.15, 1.1);
  // mond: grijns met tanden, gaat wijd open op de drop
  const mond = new THREE.Group(); mond.position.set(0, -0.56, 1.0); mond.rotation.x = 0.12; kop.add(mond);
  const gat = deel(bol(0.4, 0.17, 0.1), vlak(0x3a0a0a), mond, 0, 0, 0, 0.035), tong = new THREE.Mesh(bol(0.2, 0.12, 0.06), vlak(0xe0261b)); tong.position.set(0, -0.12, 0.085); tong.visible = false; mond.add(tong);
  const rijen = [1, -1].map(k => { const g = new THREE.Group(); mond.add(g); for (let i = -2; i <= 2; i++) { const h = 0.115 - Math.abs(i) * 0.018; const t = deel(new THREE.BoxGeometry(0.115, h, 0.05), vlak(0xffffff), g, i * 0.128, k * 0.062, 0.1 - Math.abs(i) * 0.018, 0.013); t.rotation.y = i * 0.12; } return g; });
  // nek en bomberjack
  deel(new THREE.CylinderGeometry(0.52, 0.6, 1, 32), HUID, lijf, 0, -1.45, -0.08);
  const JACK = toon(0x26262b); deel(bol(1.75, 0.95, 0.95, 40), JACK, lijf, 0, -2.6, -0.1, 0.045); deel(new THREE.TorusGeometry(0.66, 0.17, 16, 40).rotateX(Math.PI / 2 + 0.12), JACK, lijf, 0, -1.72, -0.04, 0.04);
  deel(new THREE.BoxGeometry(0.06, 1, 0.04), toon(0xe9ee1f), lijf, 0, -2.25, 0.86, 0.02).rotation.x = -0.2;

  // tondeuse
  const tond = new THREE.Group(); scene.add(tond); tond.visible = false;
  deel(new THREE.CapsuleGeometry(0.15, 0.85, 6, 16).rotateX(Math.PI / 2), toon(0x1d1d20), tond, 0, 0, 0.68, 0.03); deel(new THREE.BoxGeometry(0.4, 0.13, 0.24), toon(0x1fae5b), tond, 0, 0, 0.1, 0.03);
  for (let i = -3; i <= 3; i++) deel(new THREE.BoxGeometry(0.03, 0.05, 0.1), vlak(0xdfe3e6), tond, i * 0.055, 0, -0.04, 0.008);

  // ---------- haar ----------
  const MAX = 1500, POOL = 420, Y = new THREE.Vector3(0, 1, 0), nul = new THREE.Matrix4().makeScale(0, 0, 0);
  const lok = new THREE.ConeGeometry(1, 1, 7, 1).translate(0, 0.5, 0);
  // kurkentrekkerkrul: een buis langs een spiraal, die naar de punt toe smaller wordt. De inktlijn is dezelfde krul met een dikkere buis
  const spiraal = new (class extends THREE.Curve { getPoint(t, uit = new THREE.Vector3()) { const a = t * Math.PI * 2 * 2.6, r = 0.34 * (1 - 0.45 * t) * Math.min(1, 0.3 + t * 4); return uit.set(Math.cos(a) * r, t, Math.sin(a) * r); } })();
  const maakKrul = (dikte, rand) => {
    const g = new THREE.TubeGeometry(spiraal, 40, 1, 6), p = g.attributes.position, m = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i <= 40; i++) { spiraal.getPointAt(i / 40, m); const d = dikte * Math.sqrt(Math.max(0, Math.min(1, (1 - i / 40) * 4))) + rand * (i === 40 ? 0 : 1); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; w.fromBufferAttribute(p, k).sub(m).multiplyScalar(d).add(m); p.setXYZ(k, w.x, w.y, w.z); } }
    return g;
  };
  const krul = maakKrul(0.155, 0), krulInkt = maakKrul(0.155, 0.055);
  const inst = (geo, n, mat) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, nul); return m; };
  const HAARMAT = toon(0xffffff), haar = inst(lok, MAX, HAARMAT), haarInkt = inst(lok, MAX, INKT), val = inst(lok, POOL, HAARMAT), valInkt = inst(lok, POOL, INKT); kop.add(haar, haarInkt); scene.add(val, valInkt);
  haar.setColorAt(0, new THREE.Color()); val.setColorAt(0, new THREE.Color());
  // vaste toevalsreeks, zodat elk kapsel er altijd hetzelfde uitziet
  let zaad = 5; const toeval = () => { zaad = (zaad * 16807) % 2147483647; return zaad / 2147483647; };
  const haarlijn = z => THREE.MathUtils.lerp(-0.42, 0.5, THREE.MathUtils.clamp((z + 0.35) / 0.95, 0, 1));
  const STIJL = {
    mullet: { geo: lok, n: 900, kleur: [0x7d4a1e, 0x8f5826, 0x6a3c16], maak(d, n) { const voor = d.y > 0.3 && d.z > -0.25; if (voor) return { richt: n.clone().multiplyScalar(0.55).add(new THREE.Vector3(d.x * 0.3, 0.12, -0.75)), len: 0.5 + toeval() * 0.12, dik: 0.13 }; return { richt: n.clone().multiplyScalar(0.42).add(new THREE.Vector3(0, -0.95, -0.1)), len: (d.z < 0.1 ? 0.95 : 0.4) + toeval() * 0.2, dik: 0.12 }; } },
    mohawk: { geo: lok, n: 2300, kleur: [0xe0261b, 0xf0402f, 0xc01c14], maak(d, n) { if (Math.abs(d.x) < 0.17) return { richt: n.clone().add(new THREE.Vector3(d.x * 0.3, 0.25, 0)), len: 0.8 + toeval() * 0.2, dik: 0.13 }; return toeval() < 0.62 ? { richt: n.clone().add(new THREE.Vector3(0, -0.3, -0.3)), len: 0.13, dik: 0.045, kleur: 0x5a3a22 } : null; } },
    curls: { geo: krul, geoInkt: krulInkt, n: 640, kleur: [0xc8561a, 0xdb6a24, 0xb04812], maak(d, n) { const laag = THREE.MathUtils.clamp(0.75 - d.y, 0, 1); return { richt: n.clone().add(new THREE.Vector3((toeval() - 0.5) * 0.6, 0.15 - laag * 0.95, (toeval() - 0.5) * 0.6)), len: 0.5 + toeval() * 0.16 + laag * 0.12, dik: 0.3 + toeval() * 0.06, rol: toeval() * Math.PI * 2 }; } },
  };
  let lokken = [], vallend = [], groei = 0, valNr = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), kl = new THREE.Color();
  let rand = 0.05; const rolQ = new THREE.Quaternion(), stand = h => { q.setFromUnitVectors(Y, h.richt); if (h.rol) q.multiply(rolQ.setFromAxisAngle(Y, h.rol)); return q; };
  const zet = (i, h, f) => { stand(h); haar.setMatrixAt(i, m4.compose(h.voet, q, s3.set(h.dik * f, h.len * f, h.dik * f))); haarInkt.setMatrixAt(i, m4.compose(h.voet, q, s3.set((h.dik + rand) * f, (h.len + rand) * f, (h.dik + rand) * f))); };
  const vuil = () => { haar.instanceMatrix.needsUpdate = haarInkt.instanceMatrix.needsUpdate = true; };
  function kapsel(naam) {
    st.kapsel = naam; zaad = 5; const S = STIJL[naam]; haar.geometry = val.geometry = S.geo; haarInkt.geometry = valInkt.geometry = S.geoInkt || S.geo; rand = S.geoInkt ? 0 : 0.05; for (let i = 0; i < POOL; i++) { val.setMatrixAt(i, nul); valInkt.setMatrixAt(i, nul); } vallend = []; val.instanceMatrix.needsUpdate = valInkt.instanceMatrix.needsUpdate = true; lokken = [];
    for (let i = 0; i < S.n && lokken.length < MAX; i++) {
      const y = 1 - 2 * (i + 0.5) / S.n, straal = Math.sqrt(1 - y * y), a = i * 2.399963, d = new THREE.Vector3(Math.cos(a) * straal, y, Math.sin(a) * straal);
      if (y < haarlijn(d.z) || (Math.abs(d.x) > 0.8 && y < 0.2 && d.z > -0.3)) continue;
      const n = new THREE.Vector3(d.x, d.y, d.z).normalize(), h = S.maak(d, n); if (!h) continue;
      h.voet = vorm(d).multiplyScalar(0.97).addScaledVector(n, h.uit || 0); h.richt.normalize(); h.weg = false; h.kleur ??= S.kleur[Math.floor(toeval() * S.kleur.length)]; h.traag = toeval() * 0.4;
      haar.setColorAt(lokken.length, kl.setHex(h.kleur)); lokken.push(h);
    }
    for (let i = 0; i < MAX; i++) if (i >= lokken.length) { haar.setMatrixAt(i, nul); haarInkt.setMatrixAt(i, nul); }
    haar.instanceColor.needsUpdate = true; groei = rustig ? 9 : 0.0001; lokken.forEach((h, i) => zet(i, h, rustig ? 1 : 0)); vuil(); toonDeel(0); toonNummer();
  }
  const wereld = new THREE.Matrix4();
  function knip(i, duw) {
    const h = lokken[i]; if (h.weg) return; h.weg = true;
    if (!rustig) {
      const v = valNr++ % POOL; stand(h); wereld.compose(h.voet, q, s3.set(h.dik, h.len, h.dik)).premultiply(kop.matrixWorld);
      const p = new THREE.Vector3(), rot = new THREE.Quaternion(), sch = new THREE.Vector3(); wereld.decompose(p, rot, sch); val.setColorAt(v, kl.setHex(h.kleur)); val.instanceColor.needsUpdate = true;
      vallend = vallend.filter(x => x.v !== v); vallend.push({ v, p, rot, sch, t: 0, s: new THREE.Vector3(p.x * duw + (Math.random() - 0.5) * 1.4, 1 + Math.random() * 1.6 * duw, p.z * duw * 0.8 + Math.random()), as: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), w: 3 + Math.random() * 6 });
    }
    haar.setMatrixAt(i, nul); haarInkt.setMatrixAt(i, nul);
  }
  function scheerBij(punt, straal = 0.4) {
    let n = 0; const lang = st.kapsel === 'mullet' ? 0.45 : 1;   // lang haar pak je ook onderaan, ver van de wortel
    lokken.forEach((h, i) => { if (h.weg) return; const dy = h.voet.y - punt.y; if ((h.voet.x - punt.x) ** 2 + (h.voet.z - punt.z) ** 2 + (dy > 0 ? dy * lang : dy) ** 2 < straal * straal) { knip(i, 0.8); n++; } });
    if (n) { vuil(); const d = lokken.filter(h => h.weg).length / lokken.length; toonDeel(d); if (d >= 0.88) kaal(); } return n;
  }
  function begin() { if (st.fase === 'repeat') return; if (st.fase !== 'shave') { fase('shave'); hint.textContent = 'Keep holding. The chair turns for you.'; } muziek.zetKlaar(); }
  function kaal() {
    if (st.fase === 'repeat') return; lokken.forEach((h, i) => knip(i, 1.4)); vuil(); toonDeel(1); houdt = auto = false; geluid.tondeuse(false); fase('repeat'); dropOp = performance.now();
    vak.classList.add('kaal'); hint.textContent = 'Bald. Pick a new haircut to go again.'; melding.textContent = `Bald. The drop of ${KAPSELS[st.kapsel].titel} is playing.`; if (!st.geluid) melding.textContent = 'Bald.'; muziek.drop();
  }
  function opnieuw(naam = st.kapsel) { muziek.stop(); houdt = auto = false; geluid.tondeuse(false); vak.classList.remove('kaal'); fase('eat'); hint.textContent = 'Press and hold on the hair to shave.'; kapsel(naam); melding.textContent = `New haircut: ${KAPSELS[naam].naam}.`; }

  // ---------- bediening ----------
  let houdt = false, auto = false, autoT = 0, dropOp = 0, draai = 0.35, draaiDoel = 0.35, mx = 0, my = 0, erop = false;
  const ray = new THREE.Raycaster(), wijs = new THREE.Vector2(9, 9), punt = new THREE.Vector3(), norm = new THREE.Vector3(), pos = new THREE.Vector3(0, 1.4, 3), uit = new THREE.Vector3();
  const richt = e => { const b = r.domElement.getBoundingClientRect(); wijs.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2); };
  const raak = () => { ray.setFromCamera(wijs, cam); raakvlak.visible = true; let h = ray.intersectObject(raakvlak, false)[0]; raakvlak.visible = false; if (h) return { point: h.point, normal: h.face.normal };
    haarvlak.visible = true; h = ray.intersectObject(haarvlak, false)[0]; haarvlak.visible = false; if (!h) return null;
    const d = kop.worldToLocal(h.point.clone()); if (d.y < -0.2) return null; d.normalize(); return { point: kop.localToWorld(vorm(d).multiplyScalar(1.05)), normal: d }; };
  const el = r.domElement;
  // op een telefoon: op het hoofd scheer je, ernaast kun je gewoon scrollen
  el.addEventListener('touchstart', e => { richt(e.touches[0]); if (raak() && st.fase !== 'repeat') e.preventDefault(); }, { passive: false });
  el.addEventListener('pointerdown', e => { richt(e); erop = true; if (st.fase === 'repeat' || !raak()) return; auto = false; houdt = true; try { el.setPointerCapture(e.pointerId); } catch {} geluid.zeker(); begin(); geluid.tondeuse(true); });
  el.addEventListener('pointermove', e => { richt(e); erop = true; });
  const los = () => { if (houdt) { houdt = false; geluid.tondeuse(false); if (st.fase === 'shave') hint.textContent = 'Not done yet. Hold to keep shaving.'; } };
  ['pointerup', 'pointercancel'].forEach(n => el.addEventListener(n, e => { los(); if (e.pointerType !== 'mouse') erop = false; })); el.addEventListener('pointerleave', () => { erop = false; });
  addEventListener('blur', los); document.addEventListener('visibilitychange', () => { if (document.hidden) los(); });
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  knopAuto.addEventListener('click', () => { if (st.fase === 'repeat') { opnieuw(); return; } geluid.zeker(); begin(); if (rustig) { kaal(); return; } auto = true; autoT = 0; geluid.tondeuse(true); });
  knopGeluid.addEventListener('click', () => { st.geluid = !st.geluid; knopGeluid.textContent = st.geluid ? 'Sound on' : 'Sound off'; knopGeluid.setAttribute('aria-pressed', String(st.geluid)); if (!st.geluid) { muziek.stop(); geluid.tondeuse(false); } else { if (houdt || auto) geluid.tondeuse(true); if (st.fase === 'repeat') muziek.drop(); } });
  document.querySelectorAll('input[name=kapsel]').forEach(k => k.addEventListener('change', () => opnieuw(k.value)));

  const maat = () => { const b = vak.clientWidth, h = vak.clientHeight; if (!b || !h) return; r.setSize(b, h, false); cam.aspect = b / h; cam.fov = b / h < 1 ? 30 / Math.max(0.8, b / h) : 30; cam.updateProjectionMatrix(); }; new ResizeObserver(maat).observe(vak); maat();
  kapsel('mullet');
  let zicht = false; new IntersectionObserver(x => { zicht = x[0].isIntersecting; if (!zicht) los(); }).observe(vak);
  const klok = new THREE.Clock(); let open = 0;
  const stap = dt => {
    const t = performance.now() / 1000;
    if (groei && groei < 1.2) { groei += dt; lokken.forEach((h, i) => { if (h.weg) return; const f = THREE.MathUtils.clamp((groei - h.traag) / 0.5, 0, 1); zet(i, h, f * (1 + 0.25 * Math.sin(f * Math.PI))); }); vuil(); }
    if (auto) { autoT += dt; wijs.set(Math.sin(autoT * 5) * 0.16, 0.42 - 0.34 * ((autoT / 4.6) % 1) + 0.05); if (autoT > 5) kaal(); }
    // scheren
    let hit = null; if (houdt || auto || (erop && st.fase !== 'repeat')) { kop.updateWorldMatrix(true, false); hit = raak(); }
    const bezig = (houdt || auto) && hit;
    if (bezig) { draaiDoel += dt * (auto ? 3.1 : 1.5); const n = scheerBij(kop.worldToLocal(punt.copy(hit.point)), auto ? 0.5 : 0.4); geluid.druk(n > 0); }
    else if (!houdt && !auto) { const rust = 0.0 + mx * 0.5; const rond = Math.round((draaiDoel - rust) / (Math.PI * 2)) * Math.PI * 2; if (st.fase !== 'shave') draaiDoel += (rond + rust - draaiDoel) * Math.min(1, dt * 3); }
    draai += (draaiDoel - draai) * Math.min(1, dt * 9);
    // de tondeuse volgt je muis, of ligt tegen het hoofd
    tond.visible = Boolean(st.fase !== 'repeat' && (hit || erop || auto)); el.style.cursor = tond.visible && hit ? 'none' : 'default';
    if (tond.visible) {
      if (hit) { norm.copy(hit.normal).transformDirection(kop.matrixWorld); punt.copy(hit.point).addScaledVector(norm, bezig ? -0.02 : 0.3); uit.copy(norm).multiplyScalar(0.55).add(s3.set(0.75, -0.35, 0.75)).add(punt); }
      else { ray.setFromCamera(wijs, cam); punt.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 7); uit.set(0.75, -0.6, 0.9).add(punt); }
      pos.lerp(punt, Math.min(1, dt * 22)); tond.position.copy(pos); if (bezig && !rustig) tond.position.x += Math.sin(t * 190) * 0.008; tond.lookAt(uit.sub(punt).add(tond.position));
    }
    // na de drop: mond open en headbangen
    const kaalNu = st.fase === 'repeat', sinds = (performance.now() - dropOp) / 1000, feest = kaalNu && !rustig && (st.geluid ? muziek.speelt : sinds < 6);
    open += ((kaalNu ? 1 : 0) - open) * Math.min(1, dt * 12); gat.scale.set(1 - open * 0.12, 1 + open * 1.15, 1); rijen[0].position.y = open * 0.17; rijen[1].position.y = -open * 0.17; mond.position.y = -0.56 - open * 0.13; tong.visible = open > 0.4; tong.position.y = -0.14 * open;
    glim.material.opacity = THREE.MathUtils.clamp((st.deel - 0.8) * 5, 0, 1); glim.visible = glim.material.opacity > 0.01;
    const bons = feest ? Math.abs(Math.sin(t * Math.PI * 1.65)) : 0; kop.rotation.set(0.02 + my * 0.12 + bons * 0.2, draai, feest ? Math.sin(t * Math.PI * 1.65) * 0.05 : 0); kop.position.y = -bons * 0.07; lijf.position.y = bons * 0.05 - 0.05; glim.position.y = 0.9 - bons * 0.1;
    // vallend haar
    if (vallend.length) { vallend = vallend.filter(h => { h.t += dt; if (h.t > 1.7) { val.setMatrixAt(h.v, nul); valInkt.setMatrixAt(h.v, nul); return false; } h.s.y -= 9.5 * dt; h.p.addScaledVector(h.s, dt); q.setFromAxisAngle(h.as, h.w * dt); h.rot.premultiply(q); val.setMatrixAt(h.v, m4.compose(h.p, h.rot, h.sch)); valInkt.setMatrixAt(h.v, m4.compose(h.p, h.rot, s3.copy(h.sch).addScalar(rand))); return true; }); val.instanceMatrix.needsUpdate = valInkt.instanceMatrix.needsUpdate = true; }
    r.render(scene, cam);
  };
  r.setAnimationLoop(() => { const dt = Math.min(klok.getDelta(), 0.05); if (zicht) stap(dt); });
})();

// zonder WebGL: de knop laat gewoon de drop horen
function zonder3d() {
  vak.classList.add('zonder'); hint.textContent = 'Your browser can not show the head, but the drop still works.'; knopAuto.textContent = 'Play the drop';
  knopAuto.addEventListener('click', () => { muziek.drop(); toonDeel(1); });
  document.querySelectorAll('input[name=kapsel]').forEach(k => k.addEventListener('change', () => { muziek.stop(); st.kapsel = k.value; toonNummer(); }));
}
