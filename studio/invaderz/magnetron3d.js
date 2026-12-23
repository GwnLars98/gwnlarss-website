// Werkende magnetron voor het Microwave-blok. Vlak en strak, in de kleuren van Invaderz (geen glans of gloed).
// De bediening werkt op twee manieren: klikken op de knoppen van de 3D-magnetron, of met de knoppenrij eronder.
// Zonder WebGL blijft de knoppenrij gewoon werken, alleen zonder 3D.
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mini = document.getElementById('mini'), plaatje = document.getElementById('plaatje'), melding = document.getElementById('mw-melding');
// [naam, draaisnelheid plaat, kleur binnenlicht, bpm, grondtoon in Hz]
// tempo en toon gemeten in zijn eigen nummers: uptempo (WHIPLASH, Bound By Noise, SLOW MUSIC) rond 195 BPM in F,
// TURN ON THE MICROWAVE rond 150 BPM in E, Bouncezaag rond 165 BPM in G
const STANDEN = [['Uptempo', 2.4, 0xff8a4a, 195, 43.65], ['Microwave', 3.6, 0xff4a1c, 150, 41.2], ['Zaag', 5.2, 0xffc13a, 165, 49]];

// ---------- de magnetron zelf: tijd, stand, deur ----------
const mw = { tijd: 0, loopt: false, deurOpen: rustig, stand: 1, geluid: true, intro: false };
const tekstTijd = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const lijsten = new Set(), op = f => lijsten.add(f), meld = () => lijsten.forEach(f => f());
let klok = null;
function tik() {
  if (mw.tijd > 0) mw.tijd--;
  if (mw.tijd === 0) { klaar(); return; }
  if (mw.tijd === 4 && !mw.intro) geluid.opbouw(4);
  meld();
}
function start() {
  if (mw.loopt) return;
  if (mw.tijd === 0) mw.tijd = 30;          // zoals een echte magnetron: start zonder tijd = 30 seconden
  mw.deurOpen = false; mw.loopt = true; plaatje.classList.remove('ding');
  clearInterval(klok); klok = setInterval(tik, mw.intro ? 450 : 1000);
  mw.beatStart = performance.now(); geluid.beat(true); meld();
}
function stop() {
  if (mw.loopt) { mw.loopt = false; clearInterval(klok); geluid.beat(false); }
  else { mw.tijd = 0; mw.intro = false; }   // tweede keer stop: tijd wissen
  meld();
}
function klaar() {
  clearInterval(klok); mw.loopt = false; mw.intro = false; mw.deurOpen = true; mw.klapOp = performance.now(); geluid.klap(); geluid.beat(false); setTimeout(geluid.ding, mw.intro ? 0 : 900);
  void plaatje.offsetWidth; plaatje.classList.add('ding');
  melding.textContent = 'Ding! The microwave is done.';
  meld(); mini.textContent = 'End'; led('End');
}
const ACTIES = {
  plus10: () => { if (mw.intro) stop(); mw.tijd = Math.min(599, mw.tijd + 10); mw.deurOpen = false; meld(); },
  plus30: () => { if (mw.intro) stop(); mw.tijd = Math.min(599, mw.tijd + 30); mw.deurOpen = false; meld(); },
  stand: () => { mw.stand = (mw.stand + 1) % STANDEN.length; melding.textContent = `Power: ${STANDEN[mw.stand][0]}`; if (mw.loopt) { mw.beatStart = performance.now(); geluid.beat(true); } meld(); toonStand(); },
  geluid: () => { mw.geluid = !mw.geluid; geluid.beat(mw.loopt); meld(); },
  stop, start: () => { if (mw.loopt) { mw.intro = false; mw.tijd = Math.min(599, mw.tijd + 30); meld(); } else { mw.intro = false; start(); } },
  deur: () => { if (mw.loopt) stop(); mw.deurOpen = !mw.deurOpen; meld(); },
};
function doe(actie) { geluid.piep(); ACTIES[actie](); }

// ---------- geluid: alleen na een klik, en altijd uit te zetten ----------
const geluid = (() => {
  let ctx = null, beatKlok = null, bus = null, spanning = null; const blijvend = [];
  const zeker = () => { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const toon = (freq, duur, wanneer = 0, vol = 0.12) => { if (!mw.geluid) return; const c = zeker(), o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime + wanneer); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + wanneer + duur); o.connect(g).connect(c.destination); o.start(c.currentTime + wanneer); o.stop(c.currentTime + wanneer + duur + 0.02); };
  return {
    piep: () => toon(1760, 0.07),
    // opbouw: ruis-sweep omhoog, snare-roll die steeds sneller gaat, toon die omhoog trekt, filter op de muziek dicht
    opbouw(sec) {
      if (!ctx || !mw.geluid) return;
      const c = ctx, t = c.currentTime, eind = t + sec, uit = c.createDynamicsCompressor(); uit.threshold.value = -8; uit.ratio.value = 10; uit.connect(c.destination);
      if (spanning) { spanning.frequency.cancelScheduledValues(t); spanning.frequency.setValueAtTime(18000, t); spanning.frequency.exponentialRampToValueAtTime(380, eind); spanning.Q.setValueAtTime(1, t); spanning.Q.linearRampToValueAtTime(9, eind); }
      const lengte = c.sampleRate * sec, buf = c.createBuffer(1, lengte, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < lengte; i++) d[i] = Math.random() * 2 - 1;
      const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain(); n.buffer = buf; bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(9000, eind);
      ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.22, eind - 0.05); ng.gain.exponentialRampToValueAtTime(0.0001, eind);
      n.connect(bp).connect(ng).connect(uit); n.start(t); n.stop(eind);
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(1760, eind);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.05, eind - 0.05); og.gain.exponentialRampToValueAtTime(0.0001, eind); o.connect(og).connect(uit); o.start(t); o.stop(eind);
      // snare-roll: eerst achtsten, dan zestienden, dan tweeëndertigsten
      const bpm = STANDEN[mw.stand][3], tel = 60 / bpm; let tt = t;
      while (tt < eind - 0.02) {
        const deel = (tt - t) / sec, stapje = deel < 0.5 ? tel / 2 : deel < 0.8 ? tel / 4 : tel / 8;
        const sn = c.createBufferSource(), hp = c.createBiquadFilter(), sg = c.createGain(); sn.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 1200 + deel * 2500;
        sg.gain.setValueAtTime(0.06 + deel * 0.22, tt); sg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.08); sn.connect(hp).connect(sg).connect(uit); sn.start(tt, Math.random() * (sec - 0.2)); sn.stop(tt + 0.09);
        tt += stapje;
      }
    },
    // de klap op nul: sub-boem, crash en één vervormde drop-klap in de stijl van de stand
    klap() {
      if (!ctx || !mw.geluid) return;
      const c = ctx, t = c.currentTime + 0.01, grond = STANDEN[mw.stand][4], uit = c.createDynamicsCompressor(); uit.threshold.value = -6; uit.ratio.value = 14; uit.attack.value = 0.001; uit.connect(c.destination);
      const vervorm = k => { const n = 2048, curve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; curve[i] = (1 + k) * x / (1 + k * Math.abs(x)); } const w = c.createWaveShaper(); w.curve = curve; w.oversample = '4x'; return w; };
      const boem = c.createOscillator(), bg = c.createGain(), bw = vervorm(12); boem.type = 'sine'; boem.frequency.setValueAtTime(220, t); boem.frequency.exponentialRampToValueAtTime(grond, t + 0.12); boem.frequency.exponentialRampToValueAtTime(grond * 0.6, t + 1.6);
      bg.gain.setValueAtTime(1, t); bg.gain.setValueAtTime(1, t + 0.25); bg.gain.exponentialRampToValueAtTime(0.35, t + 0.9); bg.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); boem.connect(bw).connect(bg).connect(uit); boem.start(t); boem.stop(t + 2.3);
      const len = c.sampleRate * 2.2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const cr = c.createBufferSource(), hp = c.createBiquadFilter(), cg = c.createGain(); cr.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 3000; cg.gain.value = 0.35; cr.connect(hp).connect(cg).connect(uit); cr.start(t);
      // drop-klap: kort, vies en hard, met de lead van de stand erbovenop
      const lead = c.createOscillator(), l2 = c.createOscillator(), lw = vervorm(200), lf = c.createBiquadFilter(), lg = c.createGain(), stijl = STANDEN[mw.stand][0];
      lead.type = l2.type = 'sawtooth'; lead.frequency.setValueAtTime(grond * (stijl === 'Zaag' ? 14 : stijl === 'Microwave' ? 24 : 8), t); lead.frequency.exponentialRampToValueAtTime(grond * 4, t + 0.6); l2.frequency.value = grond * 2;
      lf.type = 'lowpass'; lf.frequency.setValueAtTime(6000, t); lf.frequency.exponentialRampToValueAtTime(300, t + 0.9); lg.gain.setValueAtTime(0.32, t); lg.gain.exponentialRampToValueAtTime(0.0001, t + 1);
      lead.connect(lw); l2.connect(lw); lw.connect(lf).connect(lg).connect(uit); lead.start(t); l2.start(t); lead.stop(t + 1.05); l2.stop(t + 1.05);
    },
    ding: () => { if (!ctx) return; for (let i = 0; i < 3; i++) toon(1320, 0.28, i * 0.42, 0.15); },
    // kleine drumcomputer: per stand het geluid van dat genre, live gemaakt (geen opnames)
    beat(aan) {
      clearInterval(beatKlok); beatKlok = null;
      if (bus) { const b = bus, vast = blijvend.splice(0); b.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => { vast.forEach(o => { try { o.stop(); } catch {} }); b.disconnect(); }, 400); bus = null; }
      if (!aan || !mw.geluid || !ctx) return;
      const c = ctx, [stijl, , , bpm, grond] = STANDEN[mw.stand], stap = 60 / bpm / 4;
      // eigen uitgang met een limiter, zodat het hard klinkt maar nooit kraakt
      bus = c.createGain(); bus.gain.value = 0.5;
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 12; lim.attack.value = 0.002; lim.release.value = 0.12;
      spanning = c.createBiquadFilter(); spanning.type = 'lowpass'; spanning.frequency.value = 18000; spanning.Q.value = 1;
      bus.connect(spanning).connect(lim).connect(c.destination);
      const ruis = (() => { const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
      const vervorm = k => { const n = 2048, curve = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; curve[i] = (1 + k) * x / (1 + k * Math.abs(x)); } const w = c.createWaveShaper(); w.curve = curve; w.oversample = '4x'; return w; };
      const env = (g, t, piek, aanval, uit) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(piek, t + aanval); g.gain.exponentialRampToValueAtTime(0.0001, t + uit); };

      // harde uptempo-kick: klik, pitch die omlaag duikt, flink vervormd
      const kick = (t, hard = 1) => {
        const o = c.createOscillator(), g = c.createGain(), w = vervorm(60 * hard), f = c.createBiquadFilter();
        o.type = 'sine'; o.frequency.setValueAtTime(330, t); o.frequency.exponentialRampToValueAtTime(grond * 1.25, t + 0.06); o.frequency.exponentialRampToValueAtTime(grond, t + 0.25);
        f.type = 'lowpass'; f.frequency.value = 3200; env(g, t, 0.9 * hard, 0.002, 0.26);
        o.connect(w).connect(f).connect(g).connect(bus); o.start(t); o.stop(t + 0.3);
        const n = c.createBufferSource(), ng = c.createGain(), hp = c.createBiquadFilter(); n.buffer = ruis; hp.type = 'highpass'; hp.frequency.value = 2500; env(ng, t, 0.35 * hard, 0.001, 0.02);
        n.connect(hp).connect(ng).connect(bus); n.start(t); n.stop(t + 0.03);
      };
      // microwave: één doorlopende sub op de grondtoon die per tel aanzwelt (geen kick, zoals in TURN ON THE MICROWAVE)
      let subGain = null;
      if (stijl === 'Microwave') {
        const o = c.createOscillator(), o2 = c.createOscillator(), w = vervorm(4), lp = c.createBiquadFilter(); subGain = c.createGain(); subGain.gain.value = 0.0001;
        o.type = 'sine'; o.frequency.value = grond; o2.type = 'triangle'; o2.frequency.value = grond * 2; const g2 = c.createGain(); g2.gain.value = 0.25;
        lp.type = 'lowpass'; lp.frequency.value = 180; o.connect(w); o2.connect(g2).connect(w); w.connect(lp).connect(subGain).connect(bus); o.start(); o2.start(); blijvend.push(o, o2);
      }
      const zwel = t => { const g = subGain.gain; g.setTargetAtTime(0.04, t, 0.008); g.setTargetAtTime(0.32, t + stap * 0.6, stap * 0.9); };
      // u-screech: buigt omlaag en weer omhoog
      const uScreech = (t, lang) => {
        const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), w = vervorm(25);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(grond * 32, t); o.frequency.exponentialRampToValueAtTime(grond * 12, t + lang * 0.5); o.frequency.exponentialRampToValueAtTime(grond * 32, t + lang);
        f.type = 'bandpass'; f.Q.value = 7; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(900, t + lang * 0.5); f.frequency.exponentialRampToValueAtTime(2600, t + lang);
        env(g, t, 0.13, 0.03, lang); o.connect(w).connect(f).connect(g).connect(bus); o.start(t); o.stop(t + lang + 0.02);
      };
      // zaag: lead die op en neer glijdt, als zagen (de schuine strepen in Bouncezaag)
      const zaagHaal = (t, lang, omhoog) => {
        const o = c.createOscillator(), o2 = c.createOscillator(), w = vervorm(300), f = c.createBiquadFilter(), g = c.createGain(), [a, b] = omhoog ? [grond * 6, grond * 14] : [grond * 14, grond * 6];
        o.type = o2.type = 'sawtooth'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + lang); o2.frequency.setValueAtTime(a * 1.01, t); o2.frequency.exponentialRampToValueAtTime(b * 1.01, t + lang);
        f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(a * 3, t); f.frequency.exponentialRampToValueAtTime(b * 3, t + lang);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.17, t + 0.01); g.gain.setValueAtTime(0.17, t + lang * 0.85); g.gain.exponentialRampToValueAtTime(0.0001, t + lang);
        o.connect(w); o2.connect(w); w.connect(f).connect(g).connect(bus); o.start(t); o2.start(t); o.stop(t + lang + 0.01); o2.stop(t + lang + 0.01);
      };
      const sub = t => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(41, t + 0.2); env(g, t, 0.85, 0.03, stap * 3.6); o.connect(g).connect(bus); o.start(t); o.stop(t + stap * 4); };
      // brullende bas: twee ontstemde saws, vervormd, filter dat open en dicht gaat
      const roar = (t, lang, toon = 55) => {
        const g = c.createGain(), f = c.createBiquadFilter(), w = vervorm(30);
        f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1900, t + lang * 0.45); f.frequency.exponentialRampToValueAtTime(320, t + lang);
        env(g, t, 0.28, 0.01, lang);
        for (const d of [0, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = toon; o.detune.value = d * 3; o.connect(w); o.start(t); o.stop(t + lang + 0.02); }
        w.connect(f).connect(g).connect(bus);
      };
      // screech: hoge, krijsende lead die omhoog en omlaag buigt
      const screech = (t, lang) => {
        const o = c.createOscillator(), lfo = c.createOscillator(), diepte = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), w = vervorm(20);
        o.type = 'sawtooth'; o.frequency.setValueAtTime(660, t); o.frequency.exponentialRampToValueAtTime(1480, t + lang * 0.6); o.frequency.exponentialRampToValueAtTime(880, t + lang);
        lfo.frequency.value = 9; diepte.gain.value = 40; lfo.connect(diepte).connect(o.frequency);
        f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(1200, t); f.frequency.exponentialRampToValueAtTime(3200, t + lang);
        env(g, t, 0.16, 0.02, lang); o.connect(w).connect(f).connect(g).connect(bus);
        o.start(t); lfo.start(t); o.stop(t + lang + 0.02); lfo.stop(t + lang + 0.02);
      };
      // zaag: extreem vervormde saw-bas, kort afgekapt, als een kettingzaag
      const zaag = (t, toon, lang) => {
        const o = c.createOscillator(), o2 = c.createOscillator(), w = vervorm(400), f = c.createBiquadFilter(), g = c.createGain();
        o.type = o2.type = 'sawtooth'; o.frequency.setValueAtTime(toon * 1.5, t); o.frequency.exponentialRampToValueAtTime(toon, t + 0.03); o2.frequency.value = toon * 1.01;
        f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(1400, t + lang);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.004); g.gain.setValueAtTime(0.22, t + lang * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + lang);
        o.connect(w); o2.connect(w); w.connect(f).connect(g).connect(bus); o.start(t); o2.start(t); o.stop(t + lang + 0.01); o2.stop(t + lang + 0.01);
      };
      const hat = (t, vol = 0.12) => { const n = c.createBufferSource(), g = c.createGain(), hp = c.createBiquadFilter(); n.buffer = ruis; hp.type = 'highpass'; hp.frequency.value = 8000; env(g, t, vol, 0.001, 0.04); n.connect(hp).connect(g).connect(bus); n.start(t, Math.random() * 0.3); n.stop(t + 0.05); };

      // patronen per stap (16 stappen per maat)
      const speel = (s, t) => {
        const maat = Math.floor(s / 16), i = s % 16;
        if (stijl === 'Uptempo') {
          if (i % 4 === 0) kick(t, 1);
          if (i % 4 === 2) hat(t, 0.14);
          if (i % 2 === 1) hat(t, 0.05);
          if (maat % 2 === 1 && i === 8) screech(t, stap * 6);
          if (i % 4 === 2) roar(t, stap * 1.2, grond * 2);
        } else if (stijl === 'Microwave') {
          if (i % 4 === 0) zwel(t);
          if (i % 4 === 2) hat(t, 0.05);
          if (maat % 2 === 1 && i === 0) uScreech(t, stap * 8);
          if (maat % 4 === 3 && i === 8) uScreech(t, stap * 6);
        } else {
          if (i % 4 === 0) kick(t, 0.8);
          if (i % 2 === 0) zaagHaal(t + stap * 0.05, stap * 1.9, (i / 2) % 2 === 0);
          if (i % 4 === 2) hat(t, 0.09);
        }
      };
      // planner met vooruitkijken, zodat de maat strak blijft
      let volgende = c.currentTime + 0.05, s = 0;
      mw.beatStart = performance.now() + 50;
      beatKlok = setInterval(() => { while (volgende < c.currentTime + 0.12) { speel(s, volgende); volgende += stap; s++; } }, 25);
    },
  };
})();

// ---------- knoppenrij in html ----------
const rij = document.getElementById('mw-knoppen');
rij.addEventListener('click', e => { const k = e.target.closest('[data-actie]'); if (k) doe(k.dataset.actie); });
function toonStand() { rij.querySelector('[data-actie="stand"] span').textContent = STANDEN[mw.stand][0]; }
op(() => {
  rij.querySelector('[data-actie="geluid"]').setAttribute('aria-pressed', String(!mw.geluid));
  rij.querySelector('[data-actie="geluid"] span').textContent = mw.geluid ? 'Sound on' : 'Sound off';
  rij.querySelector('[data-actie="deur"] span').textContent = mw.deurOpen ? 'Close door' : 'Open door';
  rij.querySelector('[data-actie="start"]').textContent = mw.loopt ? '+30 s' : 'Start';
  if (mw.tijd || mw.loopt) mini.textContent = tekstTijd(mw.tijd);
  led(mw.tijd || mw.loopt ? tekstTijd(mw.tijd) : mw.deurOpen ? 'End' : '0:00');
});
toonStand();

// ---------- 3D: echte magnetron in geborsteld rvs ----------
let led = () => {};
(async () => {
  let THREE, RoundedBoxGeometry, RoomEnvironment;
  try {
    THREE = await import('three');
    ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch { return; }
  const vak = document.getElementById('magnetron3d');
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { vak.remove(); return; }
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  vak.append(r.domElement);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  cam.position.set(0.5, 1.9, 9); cam.lookAt(0, -0.15, 0);
  // weerspiegelingen van een neutrale kamer, zodat rvs en glas echt ogen
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3d2a55, 0.7));
  const zon = new THREE.DirectionalLight(0xffffff, 1.6); zon.position.set(-3, 5, 5); scene.add(zon);

  const doekTex = (b, h, teken, kleur = true) => { const d = Object.assign(document.createElement('canvas'), { width: b, height: h }); teken(d.getContext('2d'), b, h); const t = new THREE.CanvasTexture(d); if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // geborsteld staal: fijne horizontale streepjes
  const streep = doekTex(512, 512, (c, b, h) => { c.fillStyle = '#d4d7dc'; c.fillRect(0, 0, b, h); for (let i = 0; i < 2600; i++) { const y = Math.random() * h, l = 40 + Math.random() * 220, v = 190 + Math.random() * 50; c.fillStyle = `rgba(${v},${v + 2},${v + 6},.35)`; c.fillRect(Math.random() * b - 40, y, l, 1); } });
  streep.wrapS = streep.wrapT = THREE.RepeatWrapping; streep.repeat.set(2, 2);
  const RVS = new THREE.MeshStandardMaterial({ color: 0xeef0f3, map: streep, metalness: 0.62, roughness: 0.3, envMapIntensity: 1.4 });
  const RVS_DONKER = new THREE.MeshStandardMaterial({ color: 0xc4c8ce, map: streep, metalness: 0.6, roughness: 0.4, envMapIntensity: 1.2 });
  const ZWART_GLAS = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  const ZWART = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.6 });
  const BINNEN = new THREE.MeshStandardMaterial({ color: 0xb9b7b2, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide });
  const rond = (b, h, d, radius, m) => new THREE.Mesh(new RoundedBoxGeometry(b, h, d, 4, radius), m);
  const zet = (m, x, y, z) => { m.position.set(x, y, z); return m; };

  // maten zoals een gewone 20-liter magnetron
  const W = 3.7, H = 2.15, D = 2.7, F = D / 2, PANEEL = 0.92, OVEN = W - PANEEL, ox = -W / 2 + OVEN / 2, px = W / 2 - PANEEL / 2;
  const magnetron = new THREE.Group(); scene.add(magnetron);
  // kast: boven, onder, links, achter en het paneelblok, zodat de oven echt hol is
  magnetron.add(zet(rond(W, 0.12, D, 0.05, RVS), 0, H / 2 - 0.06, 0), zet(rond(W, 0.12, D, 0.05, RVS), 0, -H / 2 + 0.06, 0));
  magnetron.add(zet(rond(0.12, H, D, 0.05, RVS), -W / 2 + 0.06, 0, 0), zet(rond(W, H, 0.12, 0.05, RVS), 0, 0, -F + 0.06));
  magnetron.add(zet(rond(PANEEL, H, D, 0.05, RVS), px, 0, 0));
  // binnenkant van de oven, licht grijs zoals emaille
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, H - 0.3, 0.02), BINNEN), ox + 0.03, 0, -F + 0.14));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, 0.02, D - 0.3), BINNEN), ox + 0.03, -H / 2 + 0.14, 0));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, 0.02, D - 0.3), BINNEN), ox + 0.03, H / 2 - 0.14, 0));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(0.02, H - 0.3, D - 0.3), BINNEN), -W / 2 + 0.14, 0, 0));
  const binnenLicht = new THREE.PointLight(0xffb070, 0, 5, 1.3); binnenLicht.position.set(ox, 0.5, 0.3); magnetron.add(binnenLicht);

  // draaiplateau van glas met een plaat erop
  const plateau = zet(new THREE.Group(), ox + 0.03, -H / 2 + 0.2, 0.05); magnetron.add(plateau);
  plateau.add(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.04, 48), new THREE.MeshStandardMaterial({ color: 0xdfe6e4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45 })));
  const plaat = zet(new THREE.Group(), 0, 0.05, 0); plateau.add(plaat);
  const groef = doekTex(512, 512, (c, b) => { c.fillStyle = '#121212'; c.fillRect(0, 0, b, b); for (let rr = 150; rr < 250; rr += 3) { c.strokeStyle = rr % 9 ? '#1d1d1d' : '#2a2a2a'; c.beginPath(); c.arc(b / 2, b / 2, rr, 0, Math.PI * 2); c.stroke(); } });
  plaat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.025, 64), [new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: groef, roughness: 0.35 }), new THREE.MeshStandardMaterial({ color: 0x111111 })]));
  const logoBeeld = Object.assign(new Image(), { src: 'img/logo-teken.png' });
  await new Promise(ok => { logoBeeld.onload = logoBeeld.onerror = ok; });
  await document.fonts.load('900 60px "Big Shoulders Display"').catch(() => {});
  const labelTex = doekTex(256, 256, (c, b) => { c.fillStyle = '#ff4a1c'; c.beginPath(); c.arc(b / 2, b / 2, b / 2, 0, Math.PI * 2); c.fill(); if (logoBeeld.naturalWidth) { const h = 140, w = h * logoBeeld.naturalWidth / logoBeeld.naturalHeight; c.filter = 'brightness(0)'; c.drawImage(logoBeeld, b / 2 - w / 2, b / 2 - h / 2, w, h); } });
  const labelZij = new THREE.MeshStandardMaterial({ color: 0xff4a1c, roughness: 0.7 });
  plaat.add(zet(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 40), [labelZij, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.7 }), labelZij]), 0, 0.003, 0));

  // deur: zwart glas met gaatjesraster, rvs-greep op twee pootjes
  const scharnier = zet(new THREE.Group(), -W / 2 + 0.02, 0, F + 0.05); magnetron.add(scharnier);
  const deur = zet(new THREE.Group(), OVEN / 2, 0, 0); scharnier.add(deur);
  deur.add(rond(OVEN - 0.04, H - 0.04, 0.09, 0.04, ZWART_GLAS));
  const gaatjes = doekTex(512, 384, (c, b, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, b, h); c.fillStyle = '#fff'; for (let y = 4; y < h; y += 7) for (let x = (y / 7) % 2 ? 7 : 3.5; x < b; x += 7) { c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill(); } }, false);
  const raam = zet(new THREE.Mesh(new THREE.PlaneGeometry(OVEN - 0.95, H - 0.62), new THREE.MeshBasicMaterial({ color: 0xffffff, alphaMap: gaatjes, transparent: true, opacity: 0.0, depthWrite: false })), -0.12, 0.04, 0.047); deur.add(raam);
  const raamrand = zet(new THREE.Mesh(new THREE.PlaneGeometry(OVEN - 0.9, H - 0.57), new THREE.MeshBasicMaterial({ color: 0x1c1c1f, transparent: true, opacity: 0.55 })), -0.12, 0.04, 0.046); deur.add(raamrand);
  const merk = doekTex(512, 64, (c, b, h) => { c.fillStyle = '#e9e9ec'; c.font = '600 30px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '3px'; c.fillText('INVADERZ', b / 2, h / 2); });
  deur.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.11), new THREE.MeshBasicMaterial({ map: merk, transparent: true })), -0.12, -H / 2 + 0.19, 0.048));
  const greepX = OVEN / 2 - 0.36, staaf = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.45, 24), RVS);
  deur.add(zet(staaf, greepX, 0.02, 0.2));
  for (const y of [0.62, -0.58]) { const poot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.17, 16), RVS); poot.rotation.x = Math.PI / 2; deur.add(zet(poot, greepX, y, 0.12)); }

  // bedieningspaneel: rvs met opschrift, led in zwart glas, ovale knoppen en een geribbelde draaiknop
  const fz = F + 0.004;
  const opschrift = doekTex(360, 860, (c, b) => {
    c.fillStyle = '#2b2d32'; c.font = '600 22px Barlow, sans-serif'; c.textBaseline = 'alphabetic';
    const rij = (y, l, rr) => { c.textAlign = 'left'; c.fillText(l, 44, y); c.textAlign = 'right'; c.fillText(rr, b - 44, y); };
    rij(318, 'power', 'sound'); rij(420, '+10 s', 'stop'); c.textAlign = 'center'; c.fillText('start / +30 sec', b / 2, 522);
    c.font = '500 19px Barlow, sans-serif'; c.save(); c.translate(b / 2, 712); const woorden = ['time', 'power', 'menu']; woorden.forEach((w, i) => { c.save(); c.rotate(-0.62 + i * 0.62); c.fillText(w, 0, -98); c.restore(); }); c.restore();
    c.strokeStyle = '#3c3f45'; c.lineWidth = 2; c.beginPath(); c.arc(b / 2, 712, 108, Math.PI * 0.78, Math.PI * 0.95); c.stroke(); c.beginPath(); c.arc(b / 2, 712, 108, Math.PI * 0.05, Math.PI * 0.22); c.stroke();
  });
  magnetron.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(PANEEL - 0.12, (PANEEL - 0.12) * 860 / 360), new THREE.MeshBasicMaterial({ map: opschrift, transparent: true })), px, 0.0, fz));
  const ledDoek = Object.assign(document.createElement('canvas'), { width: 256, height: 112 }), ledTex = new THREE.CanvasTexture(ledDoek); ledTex.colorSpace = THREE.SRGBColorSpace;
  magnetron.add(zet(rond(0.5, 0.26, 0.03, 0.02, ZWART_GLAS), px, 0.74, F + 0.005));
  magnetron.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.19), new THREE.MeshBasicMaterial({ map: ledTex, transparent: true })), px, 0.74, F + 0.022));
  led = tekst => { const c = ledDoek.getContext('2d'); c.clearRect(0, 0, 256, 112); c.font = '64px DSEG7, monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#ff2a1a'; c.fillText(tekst, 236, 58); ledTex.needsUpdate = true; };
  // drie led-puntjes voor de stand
  const puntjes = [0, 1, 2].map(i => zet(new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), new THREE.MeshBasicMaterial({ color: 0x3a1010 })), px - 0.18 + i * 0.04, 0.6, F + 0.024));
  puntjes.forEach(p => magnetron.add(p));

  const klikbaar = [];
  const knop = (b, x, y, actie) => { const k = zet(rond(b, 0.12, 0.06, 0.055, RVS), x, y, F + 0.02); k.userData = { actie, z: k.position.z }; magnetron.add(k); klikbaar.push(k); return k; };
  const kx = 0.18, schaal = (PANEEL - 0.12) / 360, ry = v => ((860 / 2) - v) * schaal;
  knop(0.3, px - kx, ry(345), 'stand'); knop(0.3, px + kx, ry(345), 'geluid');
  knop(0.3, px - kx, ry(447), 'plus10'); knop(0.3, px + kx, ry(447), 'stop');
  knop(0.66, px, ry(549), 'start');
  // draaiknop met ribbels
  const draaiknop = new THREE.Group(); draaiknop.position.set(px, ry(712), F + 0.06); magnetron.add(draaiknop);
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.175, 0.1, 48, 1), RVS_DONKER); rib.rotation.x = Math.PI / 2; draaiknop.add(rib);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.1), RVS); s.position.set(Math.cos(a) * 0.172, Math.sin(a) * 0.172, 0); draaiknop.add(s); }
  const kapje = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 48), RVS); kapje.rotation.x = Math.PI / 2; kapje.position.z = 0.055; draaiknop.add(kapje);
  draaiknop.add(zet(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.01), ZWART), 0, 0.09, 0.066));
  draaiknop.userData = { actie: 'plus10' }; draaiknop.traverse(m => { if (m.isMesh) { m.userData.actie = 'plus10'; klikbaar.push(m); } });
  deur.traverse(m => { if (m.isMesh) { m.userData.actie = 'deur'; klikbaar.push(m); } });

  // zijkant: ingeperst ventilatievak zoals op een echte magnetron, met een geperforeerde speaker die meepompt
  const zijvak = zet(rond(0.03, H - 0.55, D - 0.7, 0.012, RVS_DONKER), W / 2 + 0.002, 0, 0); magnetron.add(zijvak);
  const perfo = doekTex(256, 256, (c, b) => { c.fillStyle = '#0b0b0c'; c.beginPath(); c.arc(b / 2, b / 2, b / 2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5b5e64'; for (let y = 8; y < b; y += 10) for (let x = 8; x < b; x += 10) { if ((x - b / 2) ** 2 + (y - b / 2) ** 2 < (b / 2 - 10) ** 2) { c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill(); } } });
  const speaker = zet(new THREE.Group(), W / 2 + 0.022, -0.08, 0.1); speaker.rotation.y = Math.PI / 2; magnetron.add(speaker);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 12, 64), RVS); speaker.add(ring);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(0.46, 64), new THREE.MeshStandardMaterial({ map: perfo, metalness: 0.6, roughness: 0.5 })); speaker.add(grill);
  // pootjes en een zachte schaduw
  for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) magnetron.add(zet(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 20), ZWART), x, -H / 2 - 0.035, z));
  const schaduw = zet(new THREE.Mesh(new THREE.PlaneGeometry(W * 1.6, D * 1.6), new THREE.MeshBasicMaterial({ map: doekTex(256, 256, (c, b) => { const g = c.createRadialGradient(b / 2, b / 2, 10, b / 2, b / 2, b / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, b, b); }), transparent: true, depthWrite: false })), 0, -H / 2 - 0.07, 0);
  schaduw.rotation.x = -Math.PI / 2; magnetron.add(schaduw);
  // sticker bovenop
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshStandardMaterial({ map: doekTex(640, 160, (c, b, h) => { c.fillStyle = '#ff4a1c'; c.beginPath(); c.roundRect(4, 4, b - 8, h - 8, 18); c.fill(); c.fillStyle = '#160500'; c.font = '900 76px "Big Shoulders Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('TURN ON THE MICROWAVE', b / 2, h / 2 + 4); }), transparent: true, roughness: 0.85 }));
  sticker.rotation.set(-Math.PI / 2, 0, 0.08); sticker.position.set(-0.55, H / 2 + 0.003, 0.35); magnetron.add(sticker);
  magnetron.rotation.set(0.04, -0.55, 0);

  // klikken op de 3D-knoppen
  const ray = new THREE.Raycaster(), wijs = new THREE.Vector2();
  const raak = e => { const b = r.domElement.getBoundingClientRect(); wijs.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(wijs, cam); return ray.intersectObjects(klikbaar, false)[0]?.object; };
  r.domElement.addEventListener('pointermove', e => { r.domElement.style.cursor = raak(e) ? 'pointer' : 'default'; });
  r.domElement.addEventListener('click', e => { const m = raak(e); if (!m) return; doe(m.userData.actie); if (m.userData.z !== undefined) { m.position.z = m.userData.z - 0.025; setTimeout(() => { m.position.z = m.userData.z; }, 120); } if (m.userData.actie === 'plus10' && m.parent === draaiknop) draaiknop.rotation.z -= 0.5; });

  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  const maat = () => { const b = vak.clientWidth, h = vak.clientHeight; if (!b || !h) return; r.setSize(b, h, false); cam.aspect = b / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(maat).observe(vak); maat();
  await document.fonts.load('64px DSEG7').catch(() => {}); meld();

  let zichtbaar = false, draai = 0, licht = 0, deurV = 0;
  new IntersectionObserver(x => { zichtbaar = x[0].isIntersecting; }).observe(vak);
  const klokje = new THREE.Clock();
  r.setAnimationLoop(() => {
    if (!zichtbaar) return;
    const dt = Math.min(klokje.getDelta(), 0.05), [, snel, kleur, bpm] = STANDEN[mw.stand];
    draai += ((mw.loopt ? snel : 0) - draai) * Math.min(1, dt * 3);
    plaat.rotation.y += draai * dt;
    licht += (((mw.loopt || mw.deurOpen) ? 1 : 0) - licht) * Math.min(1, dt * 6);
    binnenLicht.color.setHex(mw.loopt ? kleur : 0xfff0dc); binnenLicht.intensity = licht * 7;
    raam.material.opacity = licht * 0.5;               // het gaatjesraster licht op als de oven aan is
    raam.material.color.setHex(mw.loopt ? 0xffc89a : 0xf4efe6);
    const sindsKlap = mw.klapOp ? (performance.now() - mw.klapOp) / 1000 : 9, klapt = sindsKlap < 1.2 && !rustig;
    if (klapt) {
      // deur knalt open: harde veer met een beetje terugslag
      deurV = (deurV ?? 0) + ((-1.35 - scharnier.rotation.y) * 260 - deurV * 9) * dt; scharnier.rotation.y = Math.max(-1.55, scharnier.rotation.y + deurV * dt);
      const schok = Math.exp(-sindsKlap * 5); magnetron.position.set((Math.random() - 0.5) * 0.12 * schok, (Math.random() - 0.5) * 0.08 * schok, 0);
      plaat.position.y = 0.05 + Math.max(0, Math.sin(Math.min(1, sindsKlap / 0.45) * Math.PI)) * 0.35;
    } else {
      deurV = 0; magnetron.position.set(0, 0, 0); plaat.position.y = 0.05;
      scharnier.rotation.y += ((mw.deurOpen ? -1.2 : 0) - scharnier.rotation.y) * Math.min(1, dt * 8);
    }
    const interval = 60000 / bpm, fase = mw.loopt && !rustig ? ((performance.now() - (mw.beatStart || 0)) % interval) / interval : 1, pomp = mw.loopt && !rustig ? Math.exp(-fase * 7) : 0;
    grill.scale.setScalar(1 + pomp * 0.05); grill.position.z = pomp * 0.03;
    puntjes.forEach((p, i) => p.material.color.setHex(i <= mw.stand ? 0xff2a1a : 0x3a1010));
    if (!rustig) { magnetron.rotation.y += ((-0.55 + mx * 0.4) - magnetron.rotation.y) * 0.06; magnetron.rotation.x += ((0.04 + my * 0.12) - magnetron.rotation.x) * 0.06; }
    r.render(scene, cam);
  });
})();

// ---------- intro: snel aftellen van 0:10 zodra je het blok ziet ----------
if (rustig) { mini.textContent = 'End'; meld(); }
else new IntersectionObserver((x, o) => {
  if (!x[0].isIntersecting) return; o.disconnect();
  setTimeout(() => { if (mw.loopt || mw.tijd) return; mw.tijd = 10; mw.intro = true; start(); }, 400);
}, { threshold: .6 }).observe(plaatje);
