// Scheer het hoofd kaal: platte stripstijl met inktlijnen. Vasthouden = scheren, de kappersstoel draait dan vanzelf mee.
// Is het hoofd kaal, dan valt de drop van het nummer dat bij het kapsel hoort (via ALBINO's eigen SoundCloud).
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const vak = $('stoel'), teller = $('teller'), melding = $('melding'), hint = $('hint'), knopAuto = $('scheer-auto'), knopGeluid = $('scheer-geluid');
const SC_URL = 'https://soundcloud.com/albino_music/';
// drop = seconde waarop de drop valt, gemeten in de openbare golfvorm van SoundCloud. Alleen nummers die ingesloten mogen worden.
const KAPSELS = {
  mullet: { naam: 'Mullet', titel: 'RIJE MOAT', sc: SC_URL + 'rije-moat-1', drop: 33.97 },
  mohawk: { naam: 'Mohawk', titel: 'PICK UP THE PHONE', sc: SC_URL + 'albino-pick-up-the-phone', drop: 41.18 },
  curls: { naam: 'Curls', titel: 'BOUND BY NOISE', sc: SC_URL + 'bound-by-noise-official', drop: 41.39 },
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

// De laatste plukjes vallen pas als het nummer echt bij de drop is. Laden of springen mag dus even duren: beeld en geluid blijven gelijk.
const AANLOOP = 1.1;
const muziek = (() => {
  let widget = null, klaar = null, geladen = '', wil = false, speelt = false, warm = false, opDrop = null, tDrop = 0, tNood = 0;
  const api = () => window.SC?.Widget ? Promise.resolve() : new Promise((ok, nee) => { const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = ok; s.onerror = nee; document.head.append(s); });
  const OPT = { auto_play: false, color: '#0c0c0a', show_artwork: false, show_comments: false, show_teaser: false, sharing: false, buying: false, download: false, show_playcount: false, hide_related: true };
  const nr = () => KAPSELS[st.kapsel], begin = () => (nr().drop - AANLOOP) * 1000;
  // zachtjes voorladen: even geluidloos aanzetten bij de aanloop en meteen weer op pauze, dan staat dat stuk al in het geheugen
  function warmOp() { if (wil) return speel(); warm = true; widget.setVolume(0); widget.seekTo(begin()); widget.play(); }
  function speel() { warm = false; widget.seekTo(begin()); widget.setVolume(100); widget.play(); }
  function val() { clearTimeout(tDrop); clearTimeout(tNood); const f = opDrop; opDrop = null; f?.(); }
  function voortgang(p) {
    const t = p.currentPosition;
    if (warm) { if (t > begin() - 300) { warm = false; widget.pause(); widget.seekTo(begin()); } return; }
    if (!wil || !opDrop) return;
    const rest = nr().drop * 1000 - t; if (rest > AANLOOP * 1000 + 500) { widget.seekTo(begin()); return; }
    clearTimeout(tDrop); if (rest <= 15) val(); else tDrop = setTimeout(val, rest);
  }
  return {
    // bij de eerste haal alvast klaarzetten
    zetKlaar() {
      if (!st.geluid) return;
      if (!klaar) {
        klaar = api().then(() => new Promise(ok => {
          const f = Object.assign(document.createElement('iframe'), { title: 'SoundCloud player', allow: 'autoplay', height: 20 });
          geladen = nr().sc; f.src = 'https://w.soundcloud.com/player/?' + new URLSearchParams({ url: geladen, ...OPT }); $('sc-speler').append(f); $('nu').hidden = false;
          widget = window.SC.Widget(f); const E = window.SC.Widget.Events;
          widget.bind(E.READY, () => { ok(); }); widget.bind(E.PLAY, () => { speelt = !warm; });
          widget.bind(E.PAUSE, () => { speelt = false; }); widget.bind(E.FINISH, () => { speelt = false; }); widget.bind(E.PLAY_PROGRESS, voortgang);
        })).catch(() => { klaar = null; melding.textContent = 'The music could not load. Shaving still works.'; });
        klaar.then(() => { if (widget && !wil) warmOp(); });
      } else klaar.then(() => { if (widget && geladen !== nr().sc) { geladen = nr().sc; widget.load(geladen, { ...OPT, callback: warmOp }); } });
    },
    // start de aanloop; f wordt aangeroepen op het moment dat de drop te horen is, of na 4 seconden als de muziek niet wil
    drop(f) {
      if (!st.geluid) { f?.(); return; }
      wil = true; opDrop = f || null; clearTimeout(tNood);
      tNood = setTimeout(() => { if (!wil || speelt) { if (wil) tNood = setTimeout(val, 2000); return; } val(); melding.textContent = 'Bald. Press play on the SoundCloud player to hear the drop.'; hint.textContent = 'The music did not start. Press play below for the drop.'; }, 4000);
      if (klaar && widget && geladen === nr().sc) klaar.then(() => { if (wil) speel(); }); else this.zetKlaar();
    },
    stop() { wil = warm = false; opDrop = null; clearTimeout(tDrop); clearTimeout(tNood); if (widget) widget.pause(); },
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
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 1.25, 9.7); cam.lookAt(0, -0.16, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 1.35)); const zon = new THREE.DirectionalLight(0xffffff, 2.3); zon.position.set(-3, 5, 5); scene.add(zon);
  const trap = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); trap.minFilter = trap.magFilter = THREE.NearestFilter; trap.needsUpdate = true;
  const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap: trap }), INKT = new THREE.MeshBasicMaterial({ color: 0x0c0c0a, side: THREE.BackSide }), vlak = c => new THREE.MeshBasicMaterial({ color: c });
  // inktlijn: dezelfde vorm iets dikker, binnenstebuiten en zwart
  const inkt = (geo, d = 0.035) => { const g = geo.clone(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); return new THREE.Mesh(g, INKT); };
  const deel = (geo, mat, ouder, x = 0, y = 0, z = 0, d = 0.035) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, mat)); if (d) g.add(inkt(geo, d)); g.position.set(x, y, z); ouder.add(g); return g; };
  const bol = (sx, sy, sz, a = 32) => new THREE.SphereGeometry(1, a, a * 0.75).scale(sx, sy, sz);

  const lijf = new THREE.Group(), kop = new THREE.Group(); scene.add(lijf); lijf.add(kop);
  const klok3 = (x, m, b) => Math.exp(-(((x - m) / b) ** 2)), mix = THREE.MathUtils.lerp, klem = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z);
  // schedel met jukbeenderen, wenkbrauwboog en een stevige kaak
  const vorm = (d, uit = new THREE.Vector3()) => {
    let { x, y, z } = d; const voor = Math.max(0, z);
    z += 0.045 * klok3(y, 0.33, 0.14) * voor; const juk = 0.045 * klok3(y, -0.16, 0.16) * klok3(Math.abs(x), 0.68, 0.25) * voor; x *= 1 + juk; z += juk;
    if (y < 0) { const t = -y; x *= 1 + 0.13 * klok3(t, 0.62, 0.26) - 0.1 * t * t; z = z * (1 - 0.06 * t) + 0.17 * t * t; y *= 1.21; } else y *= 1.06;
    return uit.set(x * 0.95, y, z * 1.02);
  };
  const schedelGeo = new THREE.SphereGeometry(1, 72, 54); { const p = schedelGeo.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { vorm(v.fromBufferAttribute(p, i), v); p.setXYZ(i, v.x, v.y, v.z); } schedelGeo.computeVertexNormals(); }
  // waar de baard groeit: 0 is kaal, 1 is vol. Wangen vrij, snor boven de lip
  const baard = v => {
    const ax = Math.abs(v.x); if (v.z < -0.12) return 0; const boven = ax < 0.3 ? -0.345 - ax * 0.12 : ax < 0.55 ? mix(-0.39, -0.5, (ax - 0.3) / 0.25) : mix(-0.5, -0.1, klem((ax - 0.55) / 0.33, 0, 1));
    const m = (v.x / 0.45) ** 2 + ((v.y + 0.65) / 0.19) ** 2; return klem((boven - v.y) / 0.07, 0, 1) * klem((v.z + 0.12) / 0.15, 0, 1) * klem((m - 1) / 0.25, 0, 1);
  };
  // huid: vlakke kleur met stoppels onder de baard en blosjes op wangen en oren
  const huidKaart = (() => {
    const B = 768, H = 384, c = document.createElement('canvas'); c.width = B; c.height = H; const x = c.getContext('2d'), im = x.createImageData(B, H), d = V(0, 0, 0), v = V(0, 0, 0); let z = 9;
    for (let j = 0; j < H; j++) for (let i = 0; i < B; i++) {
      const th = (j + 0.5) / H * Math.PI, ph = (i + 0.5) / B * Math.PI * 2; d.set(-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)); vorm(d, v); z = (z * 16807) % 2147483647; const ruis = z / 2147483647;
      const b = baard(v), a = b * (0.5 + 0.2 * ruis), blos = v.z > 0 && klok3(Math.abs(v.x), 0.6, 0.2) * klok3(v.y, -0.25, 0.16) > 0.45 && b < 0.1 ? 0.3 : 0, k = (j * B + i) * 4;
      const kl = [243, 201, 174].map((q, n) => mix(mix(q, [236, 160, 135][n], blos), [150, 86, 46][n], a)); im.data[k] = kl[0]; im.data[k + 1] = kl[1]; im.data[k + 2] = kl[2]; im.data[k + 3] = 255;
    }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  })();
  const HUID = toon(0xf3c9ae), HUIDKOP = toon(0xffffff); HUIDKOP.map = huidKaart;
  const schedel = deel(schedelGeo, HUIDKOP, kop).children[0];
  const raakvlak = new THREE.Mesh(schedelGeo.clone().scale(1.1, 1.1, 1.1), new THREE.MeshBasicMaterial()); raakvlak.visible = false; kop.add(raakvlak);
  // ruimer vlak om het haar heen: druk je op het haar naast of boven de schedel, dan pakt de tondeuse de dichtstbijzijnde plek op het hoofd
  const haarvlak = new THREE.Mesh(schedelGeo.clone().scale(1.35, 1.75, 1.35), new THREE.MeshBasicMaterial()); haarvlak.visible = false; kop.add(haarvlak);
  // glimplek op de kale kop: een platte witte vlek, zoals in een strip
  const glim = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32).scale(1.5, 0.75, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 })); glim.position.set(-0.36, 0.9, 0.58); glim.lookAt(-1.2, 3, 2.2); lijf.add(glim);

  // gereedschap om te boetseren: punt op een oppervlak, lijn over een oppervlak, en een vorm uit ringen
  const prik = new THREE.Raycaster(), opp = (m, x, y, uit = 0) => { prik.set(V(x, y, 6), V(0, 0, -1)); const h = prik.intersectObject(m, false)[0]; return h ? h.point.addScaledVector(h.face.normal, uit) : V(x, y, 0); };
  const lijn = (m, punten, dik, kleur, ouder) => { const n = 24, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punten.map(([x, y]) => opp(m, x, y, 0.002))), n, 1, 6), p = g.attributes.position, c = V(0, 0, 0), w = V(0, 0, 0); for (let i = 0; i <= n; i++) { g.parameters.path.getPointAt(i / n, c); const s = dik * (0.25 + Math.sin(i / n * Math.PI)); for (let j = 0; j <= 6; j++) { const k = i * 7 + j; w.fromBufferAttribute(p, k).sub(c).multiplyScalar(s).add(c); p.setXYZ(k, w.x, w.y, w.z); } } ouder.add(new THREE.Mesh(g, vlak(kleur))); };
  const loft = ringen => {
    const n = ringen[0].length, pos = [], ix = []; ringen.forEach(r => r.forEach(v => pos.push(v.x, v.y, v.z)));
    for (let i = 0; i < ringen.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    [0, ringen.length - 1].forEach((i, e) => { const c = V(0, 0, 0); ringen[i].forEach(v => c.add(v)); c.divideScalar(n); const m = pos.length / 3; pos.push(c.x, c.y, c.z); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; e ? ix.push(a, b, m) : ix.push(b, a, m); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };

  // neus uit één stuk: smalle rug, bolle punt, neusvleugels
  const neusGeo = bol(1, 1, 1, 36); { const p = neusGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), Y2 = -0.1 + y * 0.25, t = THREE.MathUtils.smoothstep(0.12 - Y2, 0, 0.42); p.setXYZ(i, x * (mix(0.07, 0.135, t) + 0.05 * klok3(Y2, -0.27, 0.06)), Y2 - Math.max(0, z) * 0.02 * t, 0.98 + z * mix(0.09, 0.27, t) * (1 - 0.35 * Math.abs(x) * t)); } neusGeo.computeVertexNormals(); }
  deel(neusGeo, HUID, kop, 0, 0, 0, 0.026);
  const BRIL = toon(0x1b1b20), PLOOI = 0xb9785a, BAARD = [0x9a5628, 0x7f4520, 0xb46c36];
  // smalle, om het gezicht gebogen zonnebril
  const buig = x => 1.115 - 0.6 * x * x - 0.13 * x ** 4, RAND = [[0.095, 0.13], [0.18, 0.235], [0.38, 0.295], [0.6, 0.29], [0.78, 0.235], [0.835, 0.15], [0.76, 0.03], [0.58, -0.055], [0.36, -0.075], [0.17, -0.005]];
  const randK = new THREE.CatmullRomCurve3(RAND.map(([x, y]) => V(x, y, 0)), true), glasKaart = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#08080a'); g.addColorStop(0.55, '#17171b'); g.addColorStop(1, '#4a3f3c'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); x.fillStyle = '#f4f4f0'; x.beginPath(); x.moveTo(88, 24); x.lineTo(116, 21); x.lineTo(92, 62); x.lineTo(68, 64); x.fill(); x.beginPath(); x.moveTo(126, 20); x.lineTo(134, 19); x.lineTo(108, 61); x.lineTo(101, 61); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (const k of [-1, 1]) {
    const R = 10, S = 48, pos = [], uv = [], ix = [], mid = V(0.46, 0.14, 0);
    for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) { const e = randK.getPoint(j / S).sub(mid).multiplyScalar(i / R).add(mid); pos.push(k * e.x, e.y, buig(e.x) + 0.035 * (1 - (i / R) ** 2)); uv.push((k * (e.x - mid.x) + 0.42) / 0.84, (e.y + 0.07) / 0.41); }
    for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); kop.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: glasKaart, side: THREE.DoubleSide })));
    deel(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(randK.getPoints(40).slice(0, 40).map(v => V(k * v.x, v.y, buig(v.x))), true), 80, 0.032, 10, true), BRIL, kop, 0, 0, 0, 0.016);
    // poot: hoog bij het scharnier, dun bij het oor
    const pad = new THREE.CatmullRomCurve3([V(k * 0.8, 0.185, 0.655), V(k * 0.92, 0.2, 0.42), V(k * 0.985, 0.19, 0.12), V(k * 0.985, 0.1, -0.08)]);
    deel(loft(Array.from({ length: 15 }, (_, i) => { const c = pad.getPoint(i / 14), h = mix(0.085, 0.045, i / 14); return Array.from({ length: 10 }, (_, j) => { const a = -k * j / 10 * Math.PI * 2; return V(c.x + Math.cos(a) * 0.03, c.y + Math.sin(a) * h, c.z); }); })), BRIL, kop, 0, 0, 0, 0.018);
    // oor met rand en schelp
    const oor = new THREE.Group(); oor.position.set(k * 0.97, -0.06, -0.06); oor.rotation.set(-0.12, -k * 0.45, -k * 0.1); kop.add(oor);
    const og = bol(1, 1, 1, 28); { const p = og.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), b = mix(0.09, 0.165, klem((y + 1) / 1.5, 0, 1)); p.setXYZ(i, p.getX(i) * 0.075, y * 0.25, p.getZ(i) * b - (y < 0 ? -y * 0.03 : 0)); } og.computeVertexNormals(); }
    deel(og, HUID, oor, 0, 0, 0, 0.026); const schelp = new THREE.Mesh(bol(0.03, 0.13, 0.075), vlak(0xc98a6c)); schelp.position.set(k * 0.06, -0.01, 0.01); oor.add(schelp);
    const helix = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 28, Math.PI * 1.35).rotateZ(-0.5).scale(0.85, 1.35, 1).rotateY(Math.PI / 2), vlak(PLOOI)); helix.position.set(k * 0.062, 0.03, 0); oor.add(helix);
    // neusgat en plooien van de grijns
    const gaatje = new THREE.Mesh(bol(0.035, 0.022, 0.03, 14), vlak(0x4a2216)); gaatje.position.set(k * 0.07, -0.345, 1.13); kop.add(gaatje);
    lijn(schedel, [[k * 0.2, -0.27], [k * 0.36, -0.36], [k * 0.49, -0.52], [k * 0.51, -0.66]], 0.017, PLOOI, kop); lijn(schedel, [[k * 0.6, -0.16], [k * 0.69, -0.24], [k * 0.73, -0.36]], 0.012, PLOOI, kop);
    lijn(schedel, [[k * 0.08, 0.36], [k * 0.07, 0.43], [k * 0.095, 0.5]], 0.012, PLOOI, kop);
  }
  deel(new THREE.CapsuleGeometry(0.035, 0.14, 4, 10).rotateZ(Math.PI / 2), BRIL, kop, 0, 0.165, 1.125, 0.018);
  [[0.6, 0.4], [0.7, 0.34]].forEach(([y, b]) => lijn(schedel, [[-b, y], [-b / 2, y + 0.03], [0, y + 0.005], [b / 2, y + 0.03], [b, y]], 0.011, 0xd9a283, kop));

  // baard, snor en wenkbrauwen: losse haartjes die je niet kunt wegscheren
  {
    const N = 6400, haartjes = [], v = V(0, 0, 0), nr = V(0, 0, 0); let z = 77; const kans = () => { z = (z * 16807) % 2147483647; return z / 2147483647; };
    for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, s = Math.sqrt(1 - y * y), a = i * 2.399963; nr.set(Math.cos(a) * s, y, Math.sin(a) * s); vorm(nr, v); if (kans() > baard(v)) continue; const snor = v.y > -0.46 && Math.abs(v.x) < 0.42; haartjes.push([v.clone(), nr.clone().multiplyScalar(0.55).add(V(snor ? Math.sign(v.x) * 0.55 : v.x * 0.25, -0.8, 0)), (snor ? 0.075 : 0.095) + kans() * 0.045, 0.017]); }
    for (const k of [-1, 1]) for (let i = 0; i < 70; i++) { const t = kans(), h = (kans() - 0.5) * 0.065 * (1 - t * 0.6); haartjes.push([opp(schedel, k * mix(0.15, 0.68, t), 0.395 + 0.1 * Math.sin(t * 2.3) + h, 0.004), V(k * 1, 0.35 - t * 0.7, 0.25), 0.12 + kans() * 0.04, 0.02]); }
    const m = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 5, 1).translate(0, 0.5, 0), toon(0xffffff), haartjes.length), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), c = new THREE.Color(); m.frustumCulled = false;
    haartjes.forEach(([p, r, l, d], i) => { m.setMatrixAt(i, m4.compose(p, q.setFromUnitVectors(V(0, 1, 0), r.normalize()), V(d, l, d))); m.setColorAt(i, c.setHex(BAARD[Math.floor(kans() * 3)])); }); kop.add(m);
  }

  // mond: opeengeklemde tanden met lippen, gaat wijd open op de drop
  const mond = new THREE.Group(); mond.position.set(0, -0.64, 1.0); mond.rotation.x = 0.12; kop.add(mond);
  const gat = deel(bol(0.4, 0.17, 0.1), vlak(0x3a0a0a), mond, 0, 0, 0, 0.03), tong = new THREE.Mesh(bol(0.2, 0.12, 0.06), vlak(0xe0261b)); tong.position.set(0, -0.12, 0.085); tong.visible = false; mond.add(tong);
  gat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return V(Math.cos(a) * 0.4, Math.sin(a) * 0.165, 0.07 - 0.07 * Math.cos(a) ** 2); }), true), 60, 0.024, 8, true), toon(0xd9917a)));
  const rijen = [1, -1].map(k => { const g = new THREE.Group(); mond.add(g); for (let i = 0; i < 8; i++) { const x = i - 3.5, a = Math.abs(x), b = k > 0 ? (a < 1 ? 0.105 : 0.08) : 0.074, px = Math.sign(x) * (k > 0 ? [0.053, 0.146, 0.227, 0.303][a - 0.5] : [0.037, 0.112, 0.187, 0.262][a - 0.5]), h = (k > 0 ? 0.125 : 0.1) * (1 - a * 0.1); const t = deel(new THREE.CapsuleGeometry(0.5, 0.6, 3, 10).scale(b, h / 1.6, 0.05), toon(0xfffdf4), g, px, k * h * 0.5, 0.1 - px * px * 0.55, 0.009); t.rotation.y = px * 1.1; } return g; });

  // nek met spieren, zwart shirt, en een jas met puntkraag en gouden ritsen
  const nek = deel(new THREE.CylinderGeometry(0.55, 0.64, 1, 40), HUID, lijf, 0, -1.45, -0.08).children[0]; nek.updateWorldMatrix(true, false);
  const JACK = toon(0x2a2a30), GOUD = toon(0xd9a53a), LICHT = 0x55555f;
  const romp = deel(bol(1.8, 0.98, 0.98, 48), JACK, lijf, 0, -2.62, -0.1, 0.045).children[0]; romp.updateWorldMatrix(true, false);
  deel(new THREE.TorusGeometry(0.6, 0.11, 14, 48).rotateX(Math.PI / 2 + 0.1), toon(0x141417), lijf, 0, -1.72, -0.02, 0.03);
  const rits = y => 0.13 + klem((-1.75 - y) / 1.5, 0, 1) * 0.3;
  { const g = new THREE.PlaneGeometry(1, 1, 8, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = -2.45 + p.getY(i) * 1.5, o = opp(romp, p.getX(i) * 2 * rits(y), y, 0.012); p.setXYZ(i, o.x, o.y, o.z); } lijf.add(new THREE.Mesh(g, vlak(0x111114))); }
  for (const k of [-1, 1]) {
    const n = 34, tand = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.018, 0.03), GOUD, n), m = new THREE.Matrix4(); tand.frustumCulled = false; lijn(romp, [0, 1, 2, 3, 4].map(i => [k * rits(-1.8 - i * 0.33), -1.8 - i * 0.33]), 0.05, 0x0c0c0a, lijf);
    for (let i = 0; i < n; i++) { const y = -1.8 - i * 0.04, o = opp(romp, k * rits(y), y, 0.045); tand.setMatrixAt(i, m.makeTranslation(o.x, o.y, o.z)); } lijf.add(tand);
    // naden en vouwen in de stof
    lijn(romp, [[k * 0.72, -1.78], [k * 0.86, -2.1], [k * 0.9, -2.6]], 0.012, LICHT, lijf); lijn(romp, [[k * 1.05, -2.02], [k * 1.2, -2.2], [k * 1.24, -2.45]], 0.016, 0x0c0c0a, lijf); lijn(romp, [[k * 1.32, -2.18], [k * 1.42, -2.35], [k * 1.44, -2.55]], 0.013, 0x0c0c0a, lijf);
    // kraag: loopt van achter de nek naar een punt op de borst
    const KN = 26, kraag = loft(Array.from({ length: KN }, (_, i) => { const t = i / (KN - 1), a = k * mix(Math.PI + 0.12, 0.3, t), p = THREE.MathUtils.smoothstep(t, 0.55, 1), r1 = 0.64 + p * 0.05, r2 = 0.9 + p * 0.12, y1 = -1.38 - p * 0.24, y2 = -1.74 - p * 0.42, a2 = a + k * p * 0.26, dun = t > 0.97 ? 0.4 : 1;
      const T = V(Math.sin(a) * r1, y1, Math.cos(a) * r1 - 0.06), O = V(Math.sin(a2) * r2, y2, Math.cos(a2) * r2 - 0.02), u = V(Math.sin(a), 0.55, Math.cos(a)).normalize(); return Array.from({ length: 12 }, (_, j) => { const h = -k * j / 12 * Math.PI * 2; return T.clone().lerp(O, (1 - Math.cos(h)) / 2).addScaledVector(u, Math.sin(h) * 0.055 * dun); }); }));
    deel(kraag, JACK, lijf, 0, 0, 0, 0.03);
    const knoop = deel(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 18).rotateX(Math.PI / 2), GOUD, lijf, 0, 0, 0, 0.014), plek = opp(romp, k * 0.56, -2.22, 0.02); knoop.position.copy(plek);
    lijn(nek, [[k * 0.36, -1.24], [k * 0.27, -1.42], [k * 0.12, -1.6]], 0.016, PLOOI, lijf);
  }

  // tondeuse: gebogen zwart lijf, metalen mes, ronde knop en een groene opzetkam. De kam ligt op z = 0, het handvat loopt naar +z
  const tond = new THREE.Group(); scene.add(tond); tond.visible = false; tond.up.set(0, 0.35, 1);
  {
    const PROF = [[0.1, 0, 0.19, 0.07], [0.2, 0.015, 0.215, 0.105], [0.42, 0.05, 0.2, 0.135], [0.68, 0.07, 0.155, 0.135], [1.0, 0.065, 0.135, 0.125], [1.35, 0.02, 0.15, 0.13], [1.62, -0.05, 0.14, 0.11], [1.74, -0.085, 0.08, 0.06]];
    const p1 = new THREE.CatmullRomCurve3(PROF.map(a => V(a[0], a[1], 0))), p2 = new THREE.CatmullRomCurve3(PROF.map(a => V(a[0], a[2], a[3]))), kast = (n, van, tot, dik, boog) => loft(Array.from({ length: n + 1 }, (_, i) => { const t = mix(van, tot, i / n), a = p1.getPoint(t), b = p2.getPoint(t); return Array.from({ length: 24 }, (_, j) => { const h = j / 24 * Math.PI * 2, c = Math.cos(h), s = Math.sin(h), e = v => Math.sign(v) * Math.abs(v) ** 0.75; return V(e(c) * b.y * boog, a.y + e(s) * (b.z + dik), a.x); }); }));
    deel(kast(44, 0, 1, 0, 1), toon(0x26262c), tond, 0, 0, 0, 0.028); 
    deel(kast(16, 0.52, 0.88, 0.012, 0.72), toon(0x3b3b44), tond, 0, 0, 0, 0.008);                                       // rubberen greep
    for (let i = 0; i < 7; i++) deel(new THREE.CapsuleGeometry(0.014, 0.15, 3, 8).rotateZ(Math.PI / 2), vlak(0x0c0c0a), tond, 0, 0.198 - i * 0.0075 - i * i * 0.0012, 0.95 + i * 0.065, 0);
    const streep = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.42, 3, 8).rotateX(Math.PI / 2 + 0.02), vlak(0x8d8d99)); streep.position.set(-0.105, 0.172, 0.68); tond.add(streep);
    deel(new THREE.CylinderGeometry(0.135, 0.145, 0.05, 36), toon(0x9aa0a8), tond, 0, 0.19, 0.44, 0.014); deel(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 32), toon(0x1b1b20), tond, 0, 0.222, 0.44, 0); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.012, 0.016).translate(0.03, 0, 0).rotateY(i * Math.PI * 2 / 3), vlak(0xc9ced4)); s.position.set(0, 0.24, 0.44); tond.add(s); }
    deel(new THREE.CapsuleGeometry(0.036, 0.07, 4, 12).rotateX(Math.PI / 2), toon(0x9aa0a8), tond, 0, 0.205, 0.72, 0.012);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), vlak(0x39ff14)); lamp.position.set(0, 0.2, 0.85); tond.add(lamp);
    deel(new THREE.BoxGeometry(0.4, 0.035, 0.16), toon(0xc9ced4), tond, 0, 0.02, 0.05, 0.014);
    for (let i = -8; i <= 8; i++) deel(new THREE.BoxGeometry(0.012, 0.028, 0.05), vlak(0xe9edf0), tond, i * 0.022, 0.025, -0.05, 0);
    const GROEN = toon(0x1fae5b), kam = loft(Array.from({ length: 9 }, (_, i) => { const x = mix(-0.235, 0.235, i / 8), r = i % 8 ? 1 : 0.7; return Array.from({ length: 14 }, (_, j) => { const h = -j / 14 * Math.PI * 2; return V(x, -0.035 + Math.sin(h) * 0.06 * r, 0.09 + Math.cos(h) * 0.085 * r); }); })); deel(kam, GROEN, tond, 0, 0, 0, 0.018);
    for (let i = 0; i < 9; i++) { const x = mix(-0.21, 0.21, i / 8); deel(loft(Array.from({ length: 7 }, (_, n) => { const t = n / 6, s = mix(0.045, 0.012, t), z = 0.04 - t * 0.21, y = -0.04 - Math.sin(t * 2.4) * 0.03; return Array.from({ length: 8 }, (_, j) => { const h = j / 8 * Math.PI * 2; return V(x + Math.cos(h) * 0.013, y + Math.sin(h) * s, z); }).reverse(); })), GROEN, tond, 0, 0, 0, 0.009); }
    tond.scale.setScalar(0.92);
  }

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
    lokken.forEach((h, i) => { if (h.weg || wacht) return; const dy = h.voet.y - punt.y; if ((h.voet.x - punt.x) ** 2 + (h.voet.z - punt.z) ** 2 + (dy > 0 ? dy * lang : dy) ** 2 < straal * straal) { knip(i, 0.8); n++; } });
    if (n) { vuil(); const d = lokken.filter(h => h.weg).length / lokken.length; toonDeel(d); if (d >= 0.88) bijna(); } return n;
  }
  function begin() { if (st.fase === 'repeat') return; if (st.fase !== 'shave') { fase('shave'); hint.textContent = 'Keep holding. The chair turns for you.'; } muziek.zetKlaar(); }
  // bijna kaal: de aanloop start, de laatste plukjes blijven staan tot de drop
  let wacht = false;
  function bijna() { if (wacht || st.fase === 'repeat') return; if (!st.geluid) { kaal(); return; } wacht = true; hint.textContent = 'Last bit. Here comes the drop.'; muziek.drop(kaal); }
  function kaal() {
    if (st.fase === 'repeat') return; wacht = false; lokken.forEach((h, i) => knip(i, 1.4)); vuil(); toonDeel(1); houdt = auto = false; geluid.tondeuse(false); fase('repeat'); dropOp = performance.now();
    vak.classList.add('kaal'); hint.textContent = 'Bald. Pick a new haircut to go again.'; melding.textContent = `Bald. The drop of ${KAPSELS[st.kapsel].titel} is playing.`; if (!st.geluid) melding.textContent = 'Bald.';
  }
  function opnieuw(naam = st.kapsel) { muziek.stop(); wacht = false; houdt = auto = false; geluid.tondeuse(false); vak.classList.remove('kaal'); fase('eat'); hint.textContent = 'Press and hold on the hair to shave.'; kapsel(naam); melding.textContent = `New haircut: ${KAPSELS[naam].naam}.`; }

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
  knopAuto.addEventListener('click', () => { if (st.fase === 'repeat') { opnieuw(); return; } geluid.zeker(); begin(); if (rustig) { bijna(); return; } auto = true; autoT = 0; geluid.tondeuse(true); });
  knopGeluid.addEventListener('click', () => { st.geluid = !st.geluid; knopGeluid.textContent = st.geluid ? 'Sound on' : 'Sound off'; knopGeluid.setAttribute('aria-pressed', String(st.geluid)); if (!st.geluid) { muziek.stop(); geluid.tondeuse(false); if (wacht) kaal(); } else { if (houdt || auto) geluid.tondeuse(true); if (st.fase === 'repeat') muziek.drop(); } });
  document.querySelectorAll('input[name=kapsel]').forEach(k => k.addEventListener('change', () => opnieuw(k.value)));

  const maat = () => { const b = vak.clientWidth, h = vak.clientHeight; if (!b || !h) return; r.setSize(b, h, false); cam.aspect = b / h; cam.fov = b / h < 1 ? 30 / Math.max(0.8, b / h) : 30; cam.updateProjectionMatrix(); }; new ResizeObserver(maat).observe(vak); maat();
  kapsel('mullet');
  let zicht = false; new IntersectionObserver(x => { zicht = x[0].isIntersecting; if (!zicht) los(); }).observe(vak);
  const klok = new THREE.Clock(); let open = 0;
  const stap = dt => {
    const t = performance.now() / 1000;
    if (groei && groei < 1.2) { groei += dt; lokken.forEach((h, i) => { if (h.weg) return; const f = THREE.MathUtils.clamp((groei - h.traag) / 0.5, 0, 1); zet(i, h, f * (1 + 0.25 * Math.sin(f * Math.PI))); }); vuil(); }
    if (auto) { autoT += dt; wijs.set(Math.sin(autoT * 5) * 0.16, 0.42 - 0.34 * ((autoT / 4.6) % 1) + 0.05); if (autoT > 5) bijna(); }
    // scheren
    let hit = null; if (houdt || auto || (erop && st.fase !== 'repeat')) { kop.updateWorldMatrix(true, false); hit = raak(); }
    const bezig = (houdt || auto) && hit;
    if (bezig) { draaiDoel += dt * (auto ? 3.1 : 1.5); const n = scheerBij(kop.worldToLocal(punt.copy(hit.point)), auto ? 0.5 : 0.4); geluid.druk(n > 0); }
    else if (!houdt && !auto) { const rust = 0.0 + mx * 0.5; const rond = Math.round((draaiDoel - rust) / (Math.PI * 2)) * Math.PI * 2; if (st.fase !== 'shave') draaiDoel += (rond + rust - draaiDoel) * Math.min(1, dt * 3); }
    draai += (draaiDoel - draai) * Math.min(1, dt * 9);
    // de tondeuse volgt je muis, of ligt tegen het hoofd
    tond.visible = Boolean(st.fase !== 'repeat' && (hit || erop || auto)); el.style.cursor = tond.visible && hit ? 'none' : 'default';
    if (tond.visible) {
      if (hit) { norm.copy(hit.normal).transformDirection(kop.matrixWorld); punt.copy(hit.point).addScaledVector(norm, bezig ? -0.02 : 0.3); uit.copy(norm).multiplyScalar(0.35).add(s3.set(0.95, 0.5, 0.25)).add(punt); }
      else { ray.setFromCamera(wijs, cam); punt.copy(ray.ray.origin).addScaledVector(ray.ray.direction, 7); uit.set(0.95, 0.5, 0.35).add(punt); }
      pos.lerp(punt, Math.min(1, dt * 22)); tond.position.copy(pos); if (bezig && !rustig) tond.position.x += Math.sin(t * 190) * 0.008; tond.lookAt(uit.sub(punt).add(tond.position));
    }
    // na de drop: mond open en headbangen
    const kaalNu = st.fase === 'repeat', sinds = (performance.now() - dropOp) / 1000, feest = kaalNu && !rustig && (st.geluid ? muziek.speelt : sinds < 6);
    open += ((kaalNu ? 1 : 0) - open) * Math.min(1, dt * 12); gat.scale.set(1 - open * 0.12, 1 + open * 0.75, 1); rijen[0].position.y = open * 0.1; rijen[1].position.y = -open * 0.12; mond.position.y = -0.64 - open * 0.1; tong.visible = open > 0.4; tong.position.y = -0.14 * open;
    glim.material.opacity = THREE.MathUtils.clamp((st.deel - 0.8) * 5, 0, 1); glim.visible = glim.material.opacity > 0.01;
    const bons = feest ? Math.abs(Math.cos(sinds * Math.PI * 1.65)) : 0; kop.rotation.set(0.02 + my * 0.12 + bons * 0.2, draai, feest ? Math.sin(t * Math.PI * 1.65) * 0.05 : 0); kop.position.y = -bons * 0.07; lijf.position.y = bons * 0.05 - 0.05; glim.position.y = 0.9 - bons * 0.1;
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
