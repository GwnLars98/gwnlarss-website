// Run From The Police: een achtervolging op de maat van het nummer.
// De klok van het spel is de muziek zelf. De tunnel ligt precies zo ver weg dat je er op de drop in rijdt.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
const $ = id => document.getElementById(id), rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
await Promise.allSettled([document.fonts.load('900 100px Overpass'), document.fonts.load('700 100px Overpass')]);
const vak = $('jacht'), hint = $('jacht-hint'), meld = $('jacht-meld'), afst = $('afstand'), prints = [...document.querySelectorAll('.prints i')], radio = $('radio'), scherm = $('scherm');

// drop en tel in seconden, gemeten door het geluid van de officiële YouTube-uploads op te nemen
const NUMMERS = {
  police: { yt: 'ZeJOX-_rUjo', titel: 'Run From The Police', drop: 27.52, tel: 60 / 158.75, lak: 0x17140f, streep: 0xff5a0a },
  gerro: { yt: 'H62X_R2ww_A', titel: 'Run From The Police (GERRO RMX)', drop: 33.8, tel: 0.44, lak: 0x5b1f6e, streep: 0xf0c37a },
  tunnel: { yt: '32wRUGtEucQ', titel: 'Maren-Kessel Tunnelrave', drop: 31.54, tel: 60 / 159.75, lak: 0xefdccb, streep: 0xff5a0a },
};
const st = { fase: 'wacht', nr: 'police', geluid: true, t: 0, raak: 0, zelf: false };
const nr = () => NUMMERS[st.nr];

// ---------- geluid: sirene, motor, slip en klap (eigen opnames uit het publieke domein) ----------
const sfx = (() => {
  let ctx, uit, buf = {}, lus = {};
  return {
    aan() { if (ctx) { ctx.resume(); return; } try { ctx = new AudioContext(); } catch { return; } uit = ctx.createGain(); uit.connect(ctx.destination);
      ['sirene', 'motor', 'slip', 'klap'].forEach(n => fetch(new URL(`geluid/${n}.mp3`, import.meta.url)).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { buf[n] = b; if (n === 'sirene' || n === 'motor') { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g).connect(uit); s.start(); lus[n] = { s, g }; } }).catch(() => {})); },
    zet(n, vol, toon) { const l = lus[n]; if (!l) return; l.g.gain.setTargetAtTime(st.geluid ? vol : 0, ctx.currentTime, 0.12); if (toon) l.s.playbackRate.setTargetAtTime(toon, ctx.currentTime, 0.1); },
    speel(n, vol) { if (!ctx || !buf[n] || !st.geluid) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; g.gain.value = vol; s.connect(g).connect(uit); s.start(); },
    stil() { for (const n in lus) this.zet(n, 0); },
  };
})();

// ---------- autoradio: de officiële video op YouTube, altijd zichtbaar ----------
const muziek = (() => {
  let api, sp, id = '', wil = false, klok = 0, gemeld = -1, loopt = false, zonder = false, terug = false, tNood = 0;
  const laadApi = () => api ??= new Promise((ok, nee) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; nee(); }; document.head.append(s); });
  const nood = tekst => { clearTimeout(tNood); if (!wil || loopt || zonder) return; zonder = true; meld.textContent = tekst; };
  return {
    start() {
      wil = terug = true; klok = 0; gemeld = -1; loopt = false; zonder = !st.geluid; clearTimeout(tNood); if (zonder) return;
      radio.hidden = false; tNood = setTimeout(() => { if (sp?.getPlayerState && [-1, 5, 2].includes(sp.getPlayerState())) { meld.textContent = 'Press play on the car radio to start the chase.'; tNood = setTimeout(() => nood('The music did not start. Driving without it.'), 12000); } else nood('The music did not load. Driving without it.'); }, 8000);
      if (sp?.loadVideoById && id === nr().yt) { sp.seekTo(0, true); sp.playVideo(); return; }
      id = nr().yt; if (sp?.loadVideoById) { sp.loadVideoById(id); return; }
      laadApi().then(() => { if (sp || !wil) return; scherm.replaceChildren(Object.assign(document.createElement('div'), { id: 'yt' }));
        sp = new YT.Player('yt', { width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com', videoId: id, playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: 0 }, events: { onReady: e => { if (wil) { e.target.setVolume(100); e.target.playVideo(); } }, onError: () => nood('YouTube could not play this track. Driving without music.') } }); }).catch(() => nood('The music did not load. Driving without it.'));
    },
    // tijd in het nummer; staat de video stil (pauze, laden, reclame), dan staat het spel ook stil
    tik(dt) {
      if (zonder) { klok += dt; return klok; } if (!sp?.getCurrentTime) return klok;
      loopt = sp.getPlayerState() === 1; const g = sp.getCurrentTime(); if (loopt && sp.getVideoData?.().video_id !== undefined && sp.getVideoData().video_id !== id) return klok;
      if (terug) { if (g > 2.5) return klok; terug = false; }   // nog de tijd van de vorige rit
      if (loopt && g > 0) clearTimeout(tNood);
      if (loopt) klok += dt; if (g !== gemeld) { gemeld = g; const v = g - klok; klok = Math.abs(v) > 0.2 ? g : klok + v * 0.15; } return klok;
    },
    naar(t) { klok = t; if (!zonder) sp?.seekTo?.(t, true); },
    pauze() { sp?.pauseVideo?.(); }, verder() { if (wil && !zonder) sp?.playVideo?.(); },
    stop() { wil = false; clearTimeout(tNood); sp?.pauseVideo?.(); },
    get loopt() { return loopt || zonder; },
  };
})();

// ---------- wereld ----------
const ORANJE = 0xff5a0a, BOT = 0xefdccb, INKT = 0x0f0c0a, BLAUW = 0x1f6bff;
let r; try { r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { document.body.classList.add('zonder'); throw new Error('geen WebGL'); }
r.setPixelRatio(Math.min(1.5, devicePixelRatio)); r.autoClear = false; vak.prepend(r.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 2, 0.1, 700), spiegel = new THREE.PerspectiveCamera(34, 3.2, 0.1, 700);
const LUCHT = new THREE.Color(0xc9713f), TUNNEL = new THREE.Color(0x0d0805); scene.background = LUCHT.clone(); scene.fog = new THREE.Fog(LUCHT.clone(), 90, 430);
const hemi = new THREE.HemisphereLight(0xd9b3b0, 0x3a2416, 0.7), zon = new THREE.DirectionalLight(0xff9a4a, 3), achter = new THREE.DirectionalLight(0xd8b8c8, 0.9); achter.position.set(3, 6, 9); scene.add(hemi, zon, zon.target, achter); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; zon.position.set(-8, 8.5, -26); zon.castShadow = true; zon.shadow.mapSize.setScalar(matchMedia('(pointer: fine)').matches ? 2048 : 1024); r.shadowMap.autoUpdate = false; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.05; Object.assign(zon.shadow.camera, { left: -26, right: 26, top: 34, bottom: -44, near: 1, far: 120 }); zon.shadow.camera.updateProjectionMatrix();
const werp = o => { o.traverse(m => { if (m.isMesh && !m.material.transparent && !m.material.isMeshBasicMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
// alles echt belicht: ruwheid, metaal en de weerkaatsing van de avondlucht
const FIJN = matchMedia('(pointer: fine)').matches && r.capabilities.isWebGL2, SPIEGELT = [];
const pbr = (m, k = 1) => { m.envMapIntensity = k; SPIEGELT.push([m, k]); return m; };
const tex = (n, kleur = true) => { const t = new THREE.TextureLoader().load(new URL('tex/' + n + '.webp', import.meta.url).href); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (kleur) t.colorSpace = THREE.SRGBColorSpace; return t; };
new RGBELoader().load(new URL('tex/licht.hdr', import.meta.url).href, t => { t.mapping = THREE.EquirectangularReflectionMapping; const p = new THREE.PMREMGenerator(r); scene.environment = p.fromEquirectangular(t).texture; t.dispose(); p.dispose(); });
const mat = (c, extra) => pbr(new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, ...extra })), lak = (c, extra) => pbr(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.42, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.06, ...extra }), 1.5), plat = (c, extra) => new THREE.MeshBasicMaterial({ color: c, ...extra });
const lamp = (c, k) => { const m = plat(c); m.color.multiplyScalar(k); return m; };   // feller dan wit: alleen deze lampen gloeien
const M = { inkt: mat(INKT), bot: mat(BOT), oranje: mat(ORANJE), wit: lak(0xd9d4cc, { metalness: 0 }), glas: lak(0x0b0d10, { roughness: 0.08, metalness: 0 }), rubber: mat(0x0d0c0b, { roughness: 0.95 }), velg: mat(0xaaa49c, { metalness: 0.9, roughness: 0.32 }), rood: lamp(0xff2a12, 1.9), licht: lamp(0xfff0cf, 1.5), grijs: mat(0x6b6460), staal: mat(0x9a948e, { metalness: 0.85, roughness: 0.42 }), groen: mat(0x164fc4), hooi: mat(0xffc21a), blauw: mat(0x164fc4) };
const doos = (o, w, h, d, m, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); o.add(b); return b; };
const doek = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
// afgeknotte piramide: ruiten en daken
const taps = (w1, l1, w2, l2, h, dz = 0) => { const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const b = p.getY(i) > 0; p.setX(i, p.getX(i) * (b ? w2 : w1)); p.setZ(i, p.getZ(i) * (b ? l2 : l1) + (b ? dz : 0)); } g.computeVertexNormals(); return g; };
// zijkant getekend (x is vooruit), dan uitgetrokken tot een carrosserie met afgeronde randen
const zijkant = (pt, breed, m, rond = 0.07) => { const s = new THREE.Shape(pt.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: breed - rond * 2, bevelEnabled: true, bevelThickness: rond, bevelSize: rond, bevelSegments: 4 }); g.translate(0, 0, -(breed - rond * 2) / 2); g.rotateY(Math.PI / 2); return new THREE.Mesh(toCreasedNormals(g, 0.6), m); };
const wielGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 20).rotateZ(Math.PI / 2), velgGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 8).rotateZ(Math.PI / 2);
const wielen = (o, x, zs, sch = 1) => { const uit = []; for (const z of zs) for (const k of [-1, 1]) { const w = new THREE.Group(); w.add(new THREE.Mesh(wielGeo, M.rubber), new THREE.Mesh(velgGeo, M.velg)); w.position.set(k * x, 0.34 * sch, z); w.scale.setScalar(sch); o.add(w); uit.push(w); } return uit; };
const schaduwKaart = doek(64, 128, (x, w, h) => { const g = x.createRadialGradient(0, 0, 0.35, 0, 0, 1); x.translate(w / 2, h / 2); x.scale(w / 2, h / 2); g.addColorStop(0, 'rgba(6,3,2,.95)'); g.addColorStop(1, 'rgba(15,8,4,0)'); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); });
const schaduw = (o, w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: schaduwKaart, transparent: true, depthWrite: false })); m.position.y = 0.025; o.add(m); };
const vinger = new THREE.TextureLoader().load(new URL('img/vinger.webp', import.meta.url).href); vinger.colorSpace = THREE.SRGBColorSpace;

// de vluchtauto: hoekige hatchback met de vingerafdruk op het dak
// modder en stof onderaan de lak: ruwer en doffer waar het vuil zit
const vuil = doek(256, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const a = Math.random() ** 2; x.fillStyle = `rgba(${90 + a * 60},${70 + a * 40},${50},${0.05 + Math.random() * 0.12})`; x.beginPath(); x.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 9, 0, 7); x.fill(); } }); vuil.wrapS = vuil.wrapT = THREE.RepeatWrapping; vuil.repeat.set(0.35, 0.35);
const LAK = lak(NUMMERS.police.lak, { map: vuil }), STREEP = lak(NUMMERS.police.streep, { metalness: 0 });
const auto = new THREE.Group(), kast = new THREE.Group(); scene.add(auto); auto.add(kast); schaduw(auto, 3, 5.4);
kast.add(zijkant([[-2.02, 0.42], [-2.06, 0.95], [-1.98, 1.06], [0.95, 1.04], [2.0, 0.86], [2.1, 0.62], [2.06, 0.36], [1.75, 0.3], [-1.75, 0.3]], 1.84, LAK));
{ const ruit = new THREE.Mesh(taps(1.66, 2.75, 1.34, 1.7, 0.56, 0.1), M.glas); ruit.position.set(0, 1.34, 0.55); kast.add(ruit); const dak = doos(kast, 1.38, 0.07, 1.74, LAK, 0, 1.64, 0.65);
  for (const k of [-1, 1]) for (const [a, b] of [[[0.83, 1.06, 1.92], [0.67, 1.63, 1.5]], [[0.83, 1.06, -0.82], [0.67, 1.63, -0.2]], [[0.84, 1.06, 0.55], [0.68, 1.63, 0.6]]]) { const p = new THREE.Vector3(k * a[0], a[1], a[2]), q = new THREE.Vector3(k * b[0], b[1], b[2]), s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, p.distanceTo(q), 6), LAK); s.position.copy(p).lerp(q, 0.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); kast.add(s); }
  const v = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.33).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: vinger, transparent: true, color: ORANJE })); v.position.set(0, 1.685, 0.65); kast.add(v); auto.userData.print = v;
  doos(kast, 1.5, 0.05, 0.36, STREEP, 0, 1.72, 1.66).rotation.x = -0.12; for (const k of [-0.55, 0.55]) doos(kast, 0.05, 0.12, 0.2, LAK, k, 1.66, 1.55); }
for (const k of [-1, 1]) {
  doos(kast, 0.03, 0.12, 3.7, STREEP, k * 0.925, 0.62, 0); doos(kast, 0.03, 0.04, 3.7, STREEP, k * 0.925, 0.5, 0);
  doos(kast, 0.42, 0.18, 0.1, M.rood, k * 0.66, 0.84, 2.1); doos(kast, 0.15, 0.18, 0.1, plat(0xffa733), k * 0.37, 0.84, 2.1); doos(kast, 0.4, 0.14, 0.12, M.licht, k * 0.62, 0.68, -2.14);
  doos(kast, 0.18, 0.12, 0.1, LAK, k * 1.0, 1.12, -0.55); doos(kast, 0.03, 0.03, 0.18, M.velg, k * 0.93, 0.88, 0.35);
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10).rotateX(Math.PI / 2), M.velg); p.position.set(k * 0.55, 0.34, 2.1); kast.add(p);
  for (const z of [-1.28, 1.26]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20).rotateZ(Math.PI / 2), M.inkt); b.position.set(k * 0.92, 0.36, z); kast.add(b); }
}
doos(kast, 1.86, 0.2, 0.2, M.grijs, 0, 0.42, 2.1); doos(kast, 1.86, 0.2, 0.14, M.inkt, 0, 0.42, -2.1);
{ const k = doek(256, 60, (x, w, h) => { x.fillStyle = '#ffc21a'; x.fillRect(0, 0, w, h); x.fillStyle = '#0f0c0a'; x.font = '700 40px Overpass, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('QR-1M-NL', w / 2, 45); }), p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), new THREE.MeshBasicMaterial({ map: k })); p.position.set(0, 0.66, 2.14); kast.add(p); }
doos(kast, 1.3, 0.03, 0.03, M.inkt, 0, 1.0, 2.03);
// naden, roosters in de achterlichten, derde remlicht, ruitenwisser, diffuser en zijn logo op de achterklep
for (const k of [-1, 1]) { for (const z of [-0.72, 0.42]) doos(kast, 0.012, 0.6, 0.016, M.inkt, k * 0.923, 0.72, z); doos(kast, 0.012, 0.014, 1.14, M.inkt, k * 0.923, 0.43, -0.15); for (const y of [0.79, 0.84, 0.89]) doos(kast, 0.62, 0.012, 0.02, M.inkt, k * 0.58, y, 2.152); doos(kast, 0.014, 0.46, 0.016, M.inkt, k * 0.86, 0.78, 2.08); doos(kast, 0.3, 0.2, 0.02, M.rubber, k * 0.86, 0.24, 1.75); doos(kast, 0.1, 0.03, 0.02, lamp(0xfff0cf, 1.3), k * 0.2, 0.75, 2.15); }
for (let i = -3; i <= 3; i++) doos(kast, 0.02, 0.12, 0.22, M.inkt, i * 0.17, 0.3, 2.12); doos(kast, 0.5, 0.03, 0.03, M.rood, 0, 1.69, 1.86); { const a = doos(kast, 0.5, 0.015, 0.02, M.inkt, 0.12, 1.16, 1.9); a.rotation.z = 0.12; doos(kast, 1.62, 0.012, 0.016, M.inkt, 0, 0.555, 2.13); }
new THREE.TextureLoader().load(new URL('img/logo.webp', import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; const b = 1.0, p = new THREE.Mesh(new THREE.PlaneGeometry(b, b * t.image.height / t.image.width), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: 0xbfb4a8 })); p.position.set(0, 1.35, 1.73); p.rotation.x = -0.65; kast.add(p); });
const autoWielen = wielen(auto, 0.88, [-1.28, 1.26]);

// politie: verzonnen bestickering, geen echte
const politieKaart = doek(512, 96, (x, w, h) => { x.fillStyle = '#f4f1ec'; x.fillRect(0, 0, w, h); for (let i = -2; i < 14; i++) { x.fillStyle = i % 2 ? '#164fc4' : '#ff5a0a'; x.beginPath(); x.moveTo(i * 44, h); x.lineTo(i * 44 + 34, h); x.lineTo(i * 44 + 74, 58); x.lineTo(i * 44 + 40, 58); x.fill(); } x.fillStyle = '#0f0c0a'; x.font = '900 56px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('POLICE', w / 2, 49); });
const politie = [0, 1, 2].map(i => {
  const g = new THREE.Group(); scene.add(g); schaduw(g, 3, 5.6);
  g.add(zijkant([[-2.2, 0.42], [-2.24, 0.98], [-1.2, 1.08], [1.05, 1.04], [2.1, 0.9], [2.2, 0.66], [2.16, 0.36], [1.8, 0.3], [-1.8, 0.3]], 1.86, M.wit));
  const ruit = new THREE.Mesh(taps(1.68, 2.7, 1.38, 1.5, 0.58), M.glas); ruit.position.set(0, 1.36, 0.25); g.add(ruit); doos(g, 1.42, 0.07, 1.55, M.wit, 0, 1.67, 0.25);
  for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.62).rotateY(k * Math.PI / 2), lak(0xffffff, { map: politieKaart, metalness: 0 })); p.position.set(k * 0.945, 0.72, 0); g.add(p); doos(g, 0.44, 0.15, 0.08, M.licht, k * 0.62, 0.72, -2.24); doos(g, 0.4, 0.16, 0.1, M.rood, k * 0.68, 0.84, 2.3); }
  const kap = doek(256, 96, (x, w, h) => { x.fillStyle = '#164fc4'; x.font = '900 74px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('POLICE', w / 2, 74); }), kp = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.5).rotateX(-Math.PI / 2 - 0.13).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: kap, transparent: true })); kp.position.set(0, 1.035, -1.62); g.add(kp);
  doos(g, 1.9, 0.22, 0.14, M.inkt, 0, 0.42, -2.24); doos(g, 1.2, 0.06, 0.3, M.inkt, 0, 1.73, 0.2); const l = [-1, 1].map(k => doos(g, 0.52, 0.15, 0.28, plat(BLAUW), k * 0.33, 1.82, 0.2));
  return { g, l, w: wielen(g, 0.88, [-1.4, 1.36]), i, x: (i - 1) * 3.2, z: 22 + i * 3 };
});
werp(auto); politie.forEach(p => werp(p.g));
const zwaai = new THREE.PointLight(BLAUW, 0, 26, 1.4); scene.add(zwaai);

// weg, berm, vangrail en lantaarns
const BAAN = 3.4, TEGEL = 5, RUIS = `float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float rs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}`;
const plaveisel = ['weg', 'weg-n', 'weg-r'].map((n, i) => { const t = tex(n, !i); t.repeat.set(14 / TEGEL, 460 / TEGEL); return t; });
// nat asfalt: plassen, rijsporen, versleten strepen en een echte spiegeling van alles wat erboven staat
const wegU = { uS: { value: 0 }, uRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uHas: { value: 0 }, uIn: { value: 0 } };
const wegMat = pbr(new THREE.MeshStandardMaterial({ map: plaveisel[0], normalMap: plaveisel[1], roughnessMap: plaveisel[2], color: 0x8d8480 }), 0.8);
wegMat.onBeforeCompile = h => { Object.assign(h.uniforms, wegU);
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uS,uHas,uIn;uniform sampler2D uRef;uniform mat4 uRefM;' + RUIS + 'float plas;')
    .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 g=vec2(vW.x,mod(vW.z-uS,4096.));float n1=rs(g*vec2(.33,.07)),n2=rs(g*vec2(1.3,.42)+7.),n3=rs(g*7.);
      float spoor=0.;for(int i=-1;i<2;i++)for(int k=0;k<2;k++)spoor+=exp(-pow((vW.x-float(i)*3.4-(k==0?-.85:.85))/.3,2.));
      plas=smoothstep(.47,.7,n1*.68+n2*.32+spoor*.05);
      diffuseColor.rgb*=mix(1.,.8,spoor)*(.8+.4*n2);
      float aa=max(fwidth(vW.x),.004),rand=1.-smoothstep(.075-aa,.075+aa,abs(abs(vW.x)-5.1)),mid=(1.-smoothstep(.06-aa,.06+aa,abs(abs(vW.x)-1.7)))*step(mod(g.y,12.),4.5);
      float verf=max(rand,mid)*smoothstep(.12,.42,n3*.55+n2*.5);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.72,.64)*(.75+.25*n3),verf*.92);
      diffuseColor.rgb*=mix(1.,.45,plas);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*.85,uHas>.5?.45:.08,plas);')
    .replace('#include <normal_fragment_maps>', 'vec3 vlak=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,vlak,plas*.94));')
    .replace('#include <opaque_fragment>', `if(uHas>.5){vec4 rc=uRefM*vec4(vW,1.);vec2 uv=rc.xy/rc.w,nn=(texture2D(normalMap,vNormalMapUv).xy*2.-1.)*(1.-plas*.93);uv+=nn*vec2(.02,.05);
      float c0=normalize(cameraPosition-vW).y,F=.035+.965*pow(1.-c0,5.),lod=mix(3.6,.3+uIn*1.7,plas),sm=mix(.05,.004,plas);vec3 q=vec3(0);for(int i=0;i<6;i++){float t=float(i)-2.5;q+=textureLod(uRef,clamp(uv+vec2(0.,t*sm*.4),.002,.998),lod).rgb;}q/=6.;
      outgoingLight=mix(outgoingLight,min(q,vec3(1.15)),clamp(F*mix(.62,1.05,plas)+mix(.02,.12,plas)+uIn*.16,0.,.92));}
      #include <opaque_fragment>`); };
const weg = new THREE.Mesh(new THREE.PlaneGeometry(14, 460).rotateX(-Math.PI / 2), wegMat); weg.position.set(0, 0, -150); weg.receiveShadow = true; scene.add(weg);
const buiten = new THREE.Group(); scene.add(buiten);
const gras = ['gras', 'gras-n'].map((n, i) => { const t = tex(n, !i); t.repeat.set(500 / 4, 460 / 4); return t; });
const bermMat = pbr(new THREE.MeshStandardMaterial({ map: gras[0], normalMap: gras[1], color: 0x98a860, roughness: 0.95 }), 0.8); bermMat.onBeforeCompile = h => { h.uniforms.uS = wegU.uS; h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;'); h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uS;' + RUIS).replace('#include <map_fragment>', '#include <map_fragment>\nvec2 g=vec2(vW.x+500.,mod(vW.z-uS,4096.));float n=rs(g*.05)*.6+rs(g*.31)*.4;diffuseColor.rgb*=mix(vec3(.5,.62,.4),vec3(1.35,1.1,.8),n);'); };
const berm = new THREE.Mesh(new THREE.PlaneGeometry(500, 460).rotateX(-Math.PI / 2), bermMat); berm.position.set(0, -0.06, -150); berm.receiveShadow = true; buiten.add(berm);
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), OP = new THREE.Vector3(0, 1, 0);
// rij van losse dingen die eindeloos terugkomt
const rij = (geo, m, n, stap, plek, ouder = buiten) => { const x = new THREE.InstancedMesh(geo, m, n); x.frustumCulled = false; x.castShadow = ouder === buiten; ouder.add(x); return s => { const L = n * stap; for (let i = 0; i < n; i++) { const z = 45 - ((((i * stap - s) % L) + L) % L), id = Math.round((s + 45 - z) / stap); const p = plek(id, z); x.setMatrixAt(i, m4.compose(v3.set(p[0], p[1], z), q4.setFromAxisAngle(OP, p[3] || 0), s3.setScalar(p[2] || 1))); } x.instanceMatrix.needsUpdate = true; }; };
const kans = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const samen = delen => { const pos = [], nor = []; delen.forEach(g => { g = g.index ? g.toNonIndexed() : g; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
const metUv = delen => { const uv = []; delen = delen.map(g => g.index ? g.toNonIndexed() : g); delen.forEach(g => uv.push(...g.attributes.uv.array)); const g = samen(delen); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
// bladeren: getekende takjes op losse vlakken, met licht dat van achteren door het blad schijnt
const takje = doek(256, 256, (x, w, h) => { for (let i = 0; i < 190; i++) { const a = Math.random() * 6.3, d = Math.sqrt(Math.random()) * 104, l = 80 + Math.random() * 110; x.save(); x.translate(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d); x.rotate(Math.random() * 6.3); x.fillStyle = `rgb(${l * 1.02},${l},${l * 0.5})`; x.beginPath(); x.ellipse(0, 0, 11 + Math.random() * 5, 5 + Math.random() * 2, 0, 0, 7); x.fill(); x.restore(); } });
const spriet = doek(256, 128, (x, w, h) => { for (let i = 0; i < 90; i++) { const a = 14 + Math.random() * (w - 28), t = 20 + Math.random() * 96, b = (Math.random() - 0.5) * 46, l = 90 + Math.random() * 110; x.strokeStyle = `rgb(${l * 1.1},${l},${l * 0.55})`; x.lineWidth = 2 + Math.random() * 2; x.beginPath(); x.moveTo(a, h); x.quadraticCurveTo(a, h - t * 0.6, a + b, h - t); x.stroke(); } });
const zonZicht = { value: new THREE.Vector3(0, 0, -1) }, doorlicht = { value: 1 };
const blad = (map, c, k) => { const m = pbr(new THREE.MeshStandardMaterial({ map, color: c, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 }), 0.7); m.onBeforeCompile = h => { h.uniforms.uZon = zonZicht; h.uniforms.uDoor = doorlicht; h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uZon;uniform float uDoor;').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(2.2,1.05,.3)*uDoor*${k.toFixed(2)}*pow(max(dot(normalize(-vViewPosition),uZon),0.),5.)*(.35+.65*max(dot(normalize(vNormal),uZon),0.));`); }; return m; };
const BLAD = blad(takje, 0x6f7a3c, 0.5), BLAD2 = blad(takje, 0x8a6a34, 0.6), HALM = blad(spriet, 0xa89a5c, 0.5), BAST = mat(0x3a2a20, { roughness: 1 });
const kroon = (n, bw, bh, y0, maat, zaad) => { let q = zaad; const w = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, delen = []; for (let i = 0; i < n; i++) { const a = w() * 6.283, c = w() * 2 - 1, d = 0.45 + 0.55 * Math.cbrt(w()), rr = Math.sqrt(1 - c * c) * d, nx = Math.cos(a) * rr, ny = c * d, nz = Math.sin(a) * rr, m = maat * (0.7 + w() * 0.6), g = new THREE.PlaneGeometry(m, m); g.rotateX(w() * 1.6 - 0.8); g.rotateY(w() * 6.283); g.rotateZ(w() * 6.283); g.translate(nx * bw, y0 + ny * bh, nz * bw); const nn = g.attributes.normal, l = Math.hypot(nx, ny + 0.25, nz) || 1; for (let j = 0; j < nn.count; j++) nn.setXYZ(j, nx / l, (ny + 0.25) / l, nz / l); delen.push(g); } return metUv(delen); };
const stam = (h, b, takken) => samen([new THREE.CylinderGeometry(b * 0.45, b, h, 7).translate(0, h / 2, 0), ...takken.map(([y, l, a, k]) => new THREE.CylinderGeometry(b * 0.12, b * 0.3, l, 5).translate(0, l / 2, 0).rotateZ(k).rotateY(a).translate(0, y, 0))]);
const B = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const rijen = [], WATER = pbr(new THREE.MeshPhysicalMaterial({ color: 0x17130f, roughness: 0.04, metalness: 0, reflectivity: 1 }), 1.6);
for (const k of [-1, 1]) {
  for (const y of [0.62, 0.84]) doos(buiten, 0.06, 0.15, 460, M.staal, k * 7.15, y, -150);
  rijen.push(rij(new THREE.BoxGeometry(0.1, 0.9, 0.14), M.grijs, 80, 5, () => [k * 7.25, 0.45]));
  rijen.push(rij(samen([B(0.14, 9, 0.14, 0, 4.5, 0), B(2.4, 0.1, 0.14, -1.1, 9, 0), B(0.9, 0.08, 0.3, -2, 8.94, 0)]), M.inkt, 11, 36, () => [k * 8.4, 0, 1, k < 0 ? Math.PI : 0]));
  // populieren, knotwilgen en struiken als donkere silhouetten
  { const plek = i => [k * (16.8 + kans(i + k * 50) ** 1.6 * 32), -0.2, 0.7 + kans(i * 3 + k) * 0.6, kans(i) * 6], plek2 = i => [k * (17.4 + kans(i * 1.7 + k * 9) * 38), -0.2, 0.75 + kans(i * 4 + k) * 0.7, kans(i * 2) * 6];
    rijen.push(rij(kroon(120, 1.7, 6.1, 8.6, 1.9, 7), BLAD, 26, 14, plek), rij(stam(13, 0.3, []), BAST, 26, 14, plek), rij(kroon(130, 3.6, 2.9, 6.2, 2.3, 99), BLAD2, 20, 18, plek2), rij(stam(6.4, 0.34, [[2.6, 3.4, 0.4, 0.8], [3, 3.2, 2.6, 0.9], [3.4, 3, 4.5, 0.7]]), BAST, 20, 18, plek2)); }
  { const pol = metUv([0, 1.05, 2.1].map(a => { const g = new THREE.PlaneGeometry(1.7, 0.85).translate(0, 0.4, 0).rotateY(a), n = g.attributes.normal; for (let j = 0; j < n.count; j++) n.setXYZ(j, 0, 0.9, 0.44); return g; }));
    for (const [n, st, van, tot, sc, za] of [[96, 1.7, 7.7, 1.3, 0.7, 3], [96, 2.1, 9.2, 4, 1, 5], [70, 2.4, 13, 0.6, 1.6, 8]]) rijen.push(rij(pol, HALM, n, st, i => [k * (van + kans(i * za + k) * tot), -0.08, sc * (0.6 + kans(i * 5 + za) * 0.8), kans(i) * 6])); }
  rijen.push(rij(kroon(34, 1.15, 0.6, 0.6, 1.1, 41), BLAD, 30, 13, i => [k * (10.4 + kans(i * 7 + k) * 2), 0.05, 0.7 + kans(i * 5 + k) * 0.6, kans(i) * 6]));
  doos(buiten, 2.6, 0.05, 460, WATER, k * 15, -0.03, -150); doos(buiten, 1.4, 0.05, 460, WATER, k * 52, 0, -150);
  const koe = i => [k * (20 + kans(i * 11 + k) * 20), 0, 0.95 + kans(i) * 0.2, kans(i * 13) * 6.3];
  rijen.push(rij(samen([B(0.85, 0.85, 1.9, 0, 1.15, 0), B(0.42, 0.5, 0.6, 0, 1.45, 1.2)]), mat(0xf4e6d8), 18, 21, koe), rij(samen([B(0.88, 0.6, 0.6, 0, 1.3, 0.35), B(0.88, 0.5, 0.4, 0, 1.36, -0.65), B(0.44, 0.3, 0.3, 0, 1.6, 1.12), ...[-0.3, 0.3].flatMap(a => [B(0.16, 0.75, 0.16, a, 0.38, 0.75), B(0.16, 0.75, 0.16, a, 0.38, -0.75)])]), M.inkt, 18, 21, koe));
}
let zonSchijf; const HORIZON = [], horizon = (m, b) => { HORIZON.push([m, m.color.clone(), new THREE.Color(b)]); return m; };
// zon, polder en windmolens aan de horizon: staan stil, die zijn ver weg
{ const g = zonSchijf = new THREE.Mesh(new THREE.PlaneGeometry(420, 260), new THREE.MeshBasicMaterial({ map: doek(256, 256, (x, w) => { const q = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,214,130,1)'); q.addColorStop(0.07, 'rgba(255,190,90,.8)'); q.addColorStop(0.3, 'rgba(255,130,40,.24)'); q.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = q; x.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.25, 1.1, 0.9) })); g.position.set(-24, 24, -600); buiten.add(g);
  const lijn = doek(2048, 256, (x, w, h) => { x.fillStyle = '#5c3524'; x.fillRect(0, h - 34, w, 34); let i = 0; for (let a = 0; a < w; a += 14 + kans(i) * 26, i++) { const b = 10 + kans(i * 3) * 34, t = 14 + kans(i * 9) * 26; x.beginPath(); x.ellipse(a, h - 34, b, t, 0, 0, 7); x.fill(); } const huis = (a, b, c) => { x.fillRect(a, h - 34 - c, b, c); x.beginPath(); x.moveTo(a - 6, h - 34 - c); x.lineTo(a + b / 2, h - 34 - c - b * 0.8); x.lineTo(a + b + 6, h - 34 - c); x.fill(); }; huis(420, 46, 30); huis(1380, 60, 26); huis(1450, 40, 34); x.fillRect(760, h - 150, 30, 120); x.beginPath(); x.moveTo(754, h - 150); x.lineTo(775, h - 232); x.lineTo(796, h - 150); x.fill(); huis(790, 80, 44); });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1300, 120), horizon(new THREE.MeshBasicMaterial({ map: lijn, transparent: true, fog: false }), 0x1d1a24)); p.position.set(0, 42, -590); buiten.add(p); }
const koepel = new THREE.Mesh(new THREE.SphereGeometry(640, 48, 24, 0, Math.PI * 2, 0, Math.PI * 1060 / 2048), new THREE.MeshBasicMaterial({ map: tex('lucht'), side: THREE.BackSide, fog: false, depthWrite: false })); koepel.rotation.y = Math.PI / 2; koepel.renderOrder = -2; koepel.scale.y = 1.25; buiten.add(koepel); const HEMEL = new THREE.Color(1, 1, 1), HEMELN = new THREE.Color(0.045, 0.05, 0.1);
const molens = [[-150, 0], [-105, 1], [120, 2], [168, 3], [212, 4]].map(([x, i]) => { const g = new THREE.Group(), m = horizon(plat(0x7a4530, { fog: false }), 0x1b1922); doos(g, 2, 66, 2, m, 0, 33, 0); const w = new THREE.Group(); w.position.set(0, 66, 1); for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 34, 0.5).translate(0, 17, 0), m); b.rotation.z = k * Math.PI * 2 / 3; w.add(b); } g.add(w); g.position.set(x, 0, -520 - i * 9); g.scale.setScalar(0.8 + kans(i) * 0.4); buiten.add(g); return w; });
// blauwe borden boven de weg tellen af naar de tunnel
const borden = [[1000, '1 km'], [600, '600 m'], [300, '300 m']].map(([deel, tekst]) => { const g = new THREE.Group(); buiten.add(g); for (const k of [-1, 1]) doos(g, 0.3, 7.6, 0.3, M.grijs, k * 7.9, 3.8, 0); doos(g, 16, 0.35, 0.3, M.grijs, 0, 7.5, 0); const t = doek(1024, 300, (x, w, h) => { x.fillStyle = '#164fc4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28); x.fillStyle = '#fff'; x.font = '700 80px Overpass, Arial, sans-serif'; x.fillText('Maren-Kesseltunnel', 60, 132); x.fillText(tekst, 60, 236); x.beginPath(); x.moveTo(890, 60); x.lineTo(950, 140); x.lineTo(912, 140); x.lineTo(912, 240); x.lineTo(868, 240); x.lineTo(868, 140); x.lineTo(830, 140); x.fill(); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 2.75), new THREE.MeshBasicMaterial({ map: t })); p.position.set(0, 7.4, 0.2); g.add(p); doos(g, 9.6, 2.95, 0.12, M.grijs, 0, 7.4, 0.05); return { g, deel }; });

// ---------- de tunnel ----------
const tunnel = new THREE.Group(); scene.add(tunnel); const LANG = 420;
{ const bt = (a, b, c, ex) => { const t = tex('beton'), n = tex('beton-n', false); t.repeat.set(a, b); n.repeat.set(a, b); return mat(c, { map: t, normalMap: n, roughness: 0.6, ...ex }); }, beton = bt(9, 3, 0x9a8574), wand = bt(LANG / 7, 1.4, 0x8a7264, { side: THREE.DoubleSide });
  for (const k of [-1, 1]) { doos(tunnel, 60, 15, 5, beton, k * 39.5, 7.5, -2.5); doos(tunnel, 0.5, 8.4, LANG, wand, k * 9.7, 4.2, -LANG / 2); doos(tunnel, 2.6, 0.35, LANG, mat(0x7c5a45), k * 8.4, 0.17, -LANG / 2); }
  doos(tunnel, 19.6, 6.6, 5, beton, 0, 11.7, -2.5); doos(tunnel, 19.6, 0.5, LANG, wand, 0, 8.6, -LANG / 2); doos(tunnel, 200, 3, 40, mat(0x8a350c), 0, 16.4, -20);
  const rand = plat(ORANJE); for (const k of [-1, 1]) doos(tunnel, 0.4, 8.6, 0.3, rand, k * 9.5, 4.3, 0.1); doos(tunnel, 19.4, 0.4, 0.3, rand, 0, 8.5, 0.1);
  const t = doek(1024, 170, (x, w, h) => { x.fillStyle = '#efdccb'; x.font = '900 100px Overpass, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Maren-Kesseltunnel', w / 2, 118); }), p = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.5), new THREE.MeshBasicMaterial({ map: t, transparent: true })); p.position.set(0, 11.6, 0.1); tunnel.add(p); }
const LAMP = [plat(ORANJE), plat(BOT)], binnen = new THREE.Group(); scene.add(binnen);
const bogen = [0, 1].map(k => rij(samen([B(0.16, 7.6, 0.5, -9.35, 4.3, 0), B(0.16, 7.6, 0.5, 9.35, 4.3, 0), B(18.8, 0.16, 0.5, 0, 8.2, 0)]), LAMP[k], 16, 24, () => [0, 0], binnen)), bogen2 = s => { bogen[0](s); bogen[1](s + 12); };
// ravers in oranje hesjes, net als in zijn eigen documentaire
const NR = 150, lijfGeo = samen([new THREE.CapsuleGeometry(0.2, 0.42, 4, 12).scale(1.12, 1, 0.8).translate(0, 1.13, 0)]), beenGeo = samen([-1, 1].flatMap(k => [new THREE.CapsuleGeometry(0.075, 0.68, 3, 8).translate(k * 0.11, 0.42, 0), B(0.12, 0.08, 0.26, k * 0.11, 0.04, 0.05)])), kopGeo = samen([new THREE.SphereGeometry(0.13, 14, 10).scale(0.92, 1.15, 1).translate(0, 1.7, 0), new THREE.CylinderGeometry(0.05, 0.06, 0.12, 8).translate(0, 1.53, 0)]), armGeo = samen([-1, 1].flatMap(k => [new THREE.CapsuleGeometry(0.045, 0.3, 3, 7).rotateZ(k * -0.9).translate(k * 0.34, 1.52, 0), new THREE.CapsuleGeometry(0.04, 0.34, 3, 7).rotateZ(k * 0.12).translate(k * 0.45, 1.84, 0)])), bandGeo = samen([new THREE.CylinderGeometry(0.246, 0.236, 0.08, 7).translate(0, 1.2, 0)]);
const volk = [[lijfGeo, mat(0xffffff)], [beenGeo, mat(0x1a1310)], [kopGeo, mat(0xe0ab88)], [armGeo, mat(0xd99c78)], [bandGeo, plat(0xfff3d6)]].map(([g, m]) => { const x = new THREE.InstancedMesh(g, m, NR); x.frustumCulled = false; binnen.add(x); return x; });
{ const c = new THREE.Color(); for (let i = 0; i < NR; i++) volk[0].setColorAt(i, c.setHex(kans(i * 2.3) < 0.72 ? 0xff5a0a : kans(i) < 0.5 ? 0xefdccb : 0x1f1a17)); }
const dans = (s, tel, feest) => { const stap = 2.6, L = NR / 2 * stap; for (let i = 0; i < NR; i++) { const k = i % 2 ? 1 : -1, j = i >> 1, z = 14 - ((((j * stap - s) % L) + L) % L), id = Math.round((s + 14 - z) / stap) * 2 + (i % 2), f = kans(id), sp = feest ? Math.abs(Math.sin((tel + f * 0.12) * Math.PI)) * (0.2 + f * 0.22) : 0; m4.compose(v3.set(k * (8.05 + kans(id * 3) * 0.85), 0.34 + sp, z - 0.6 + f), q4.setFromAxisAngle(OP, -k * (0.9 + f * 0.7)), s3.setScalar(0.92 + kans(id * 5) * 0.2)); volk.forEach(x => x.setMatrixAt(i, m4)); } volk.forEach(x => { x.instanceMatrix.needsUpdate = true; }); };

// ---------- wat er op de weg staat ----------
const strepen = doek(256, 32, (x, w, h) => { for (let i = -1; i < 9; i++) { x.fillStyle = i % 2 ? '#e3261a' : '#fff'; x.beginPath(); x.moveTo(i * 32, h); x.lineTo(i * 32 + 32, h); x.lineTo(i * 32 + 52, 0); x.lineTo(i * 32 + 20, 0); x.fill(); } });
const kegelGeo = samen([new THREE.ConeGeometry(0.26, 0.85, 14).translate(0, 0.48, 0), B(0.6, 0.06, 0.6, 0, 0.03, 0)]), kegelBand = new THREE.CylinderGeometry(0.125, 0.18, 0.18, 14).translate(0, 0.5, 0);
const MAAK = {
  kegels(g) { for (const [x, z] of [[-0.95, 0.4], [0, 0], [0.95, 0.4]]) { const k = new THREE.Group(); k.add(new THREE.Mesh(kegelGeo, M.oranje), new THREE.Mesh(kegelBand, M.wit)); k.position.set(x, 0, z); g.add(k); } },
  hek(g) { const p = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.08), mat(0xffffff, { map: strepen, roughness: 0.4 })), p2 = p.clone(); p.position.y = 1.05; p2.position.y = 0.6; g.add(p, p2); for (const k of [-1.05, 1.05]) { doos(g, 0.08, 1.2, 0.08, M.staal, k, 0.6, 0); doos(g, 0.12, 0.08, 0.7, M.inkt, k, 0.05, 0); const l = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), plat(0xffb21a)); l.position.set(k, 1.32, 0); g.add(l); } },
  vracht(g) { schaduw(g, 4, 10.5); doos(g, 2.5, 2.7, 6.4, M.bot, 0, 2.15, 0.6); doos(g, 2.52, 0.3, 6.42, M.oranje, 0, 1.2, 0.6); doos(g, 2.3, 2, 1.7, M.inkt, 0, 1.55, -3.6); for (const k of [-0.62, 0.62]) { doos(g, 1.14, 2.45, 0.05, mat(0xd8c4b2), k, 2.15, 3.82); doos(g, 0.05, 2.2, 0.06, M.staal, k * 0.35, 2.15, 3.86); doos(g, 0.36, 0.16, 0.06, M.rood, k * 1.6, 0.72, 3.82); } doos(g, 2.4, 0.12, 0.1, M.inkt, 0, 0.5, 3.8); wielen(g, 1.05, [-3.5, 1.9, 2.8], 1.3);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.73), new THREE.MeshBasicMaterial({ map: vinger, transparent: true, color: INKT })); t.position.set(0, 2.3, 3.9); g.add(t); },
  caravan(g) { schaduw(g, 3.4, 9); g.add(Object.assign(zijkant([[-1.9, 0.5], [-1.95, 1.9], [-1.6, 2.4], [1.5, 2.4], [1.95, 1.7], [1.9, 0.5]], 2.1, M.wit, 0.1))); doos(g, 2.14, 0.22, 3.6, M.oranje, 0, 1.0, 0); doos(g, 1.4, 0.62, 0.06, M.glas, 0, 1.75, 1.98); for (const k of [-0.8, 0.8]) doos(g, 0.24, 0.3, 0.06, M.rood, k, 0.8, 2.0); doos(g, 0.1, 0.08, 1.4, M.inkt, 0, 0.45, -2.5); wielen(g, 0.98, [0.1]);
    const a = new THREE.Group(); a.position.z = -5; a.add(zijkant([[-1.9, 0.4], [-1.95, 0.95], [0.9, 1.0], [1.9, 0.85], [2, 0.36], [-1.7, 0.3]], 1.75, mat(0xa33b16))); const ruit = new THREE.Mesh(taps(1.6, 2.6, 1.3, 1.8, 0.55), M.glas); ruit.position.set(0, 1.25, 0.4); a.add(ruit); doos(a, 1.3, 0.06, 1.8, M.wit, 0, 1.55, 0.4); wielen(a, 0.84, [-1.2, 1.2]); g.add(a); },
  trekker(g) { schaduw(g, 3.6, 8); doos(g, 0.9, 0.8, 2, M.groen, 0, 1.3, -1.5); doos(g, 1.3, 1.3, 1.2, M.glas, 0, 2.1, -0.1); doos(g, 1.45, 0.12, 1.35, M.groen, 0, 2.8, -0.1); doos(g, 0.1, 0.9, 0.1, M.inkt, 0.3, 2.1, -1.9); wielen(g, 0.85, [0.1], 2.1); wielen(g, 0.75, [-2.1], 1.25); doos(g, 2.3, 0.16, 3.2, M.inkt, 0, 0.95, 2.9); for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.08, 14).rotateZ(Math.PI / 2), M.hooi); b.position.set((x - 0.5) * 1.12, 1.62 + y * 1.1, 2.4 + (y ? 0.6 : 0)); g.add(b); const c = b.clone(); c.position.z += 1.25; if (!y) g.add(c); } wielen(g, 1.1, [3], 1.1); for (const k of [-0.9, 0.9]) doos(g, 0.3, 0.16, 0.06, M.rood, k, 0.95, 4.53); },
  busje(g) { schaduw(g, 3.4, 6); g.add(zijkant([[-2.4, 0.42], [-2.45, 2.2], [1.1, 2.25], [1.7, 1.35], [2.4, 1.1], [2.45, 0.4]], 1.95, mat(0xd8c4b2))); for (const k of [-0.46, 0.46]) { doos(g, 0.76, 0.6, 0.05, M.glas, k, 1.7, 2.53); doos(g, 0.16, 0.5, 0.06, M.rood, k * 1.9, 1.1, 2.53); } doos(g, 0.04, 1.6, 0.05, M.inkt, 0, 1.3, 2.54); doos(g, 1.95, 0.16, 0.12, M.inkt, 0, 0.5, 2.5); wielen(g, 0.92, [-1.5, 1.4]); },
};
const STIL = ['kegels', 'hek'], RIJDT = ['vracht', 'caravan', 'trekker', 'busje'], HALF = { kegels: 0.8, hek: 0.4, vracht: 4, caravan: 2.2, trekker: 4.4, busje: 2.5 };
const pot = {}; const pak = soort => { const vrij = (pot[soort] ??= []).find(o => !o.visible); if (vrij) { vrij.visible = true; vrij.rotation.set(0, 0, 0); return vrij; } const g = new THREE.Group(); MAAK[soort](g); werp(g); g.userData.soort = soort; scene.add(g); pot[soort].push(g); return g; };
let obst = [], nacht = 0; const NACHT = new THREE.Color(0x17131f);
const S = t => 36 * t + 0.28 * t * t, tempo = t => 36 + 0.56 * t;     // afgelegde weg bij tijd t in het nummer
function zetWeg() {
  obst.forEach(o => { if (o.g) o.g.visible = false; }); obst = []; const { tel, drop } = nr(); let veilig = 1, vorig = null, t = drop - 4 * tel; const tijden = []; while (t > 3.6) { tijden.unshift(t); t -= (tijden.length > 14 ? 5 : 4) * tel; }
  tijden.forEach((t, i) => { const ver = i / tijden.length; let nieuw = veilig + [-1, 1, 1, -1, 0][Math.floor(Math.random() * 5)]; if (nieuw < 0 || nieuw > 2) nieuw = 1; veilig = nieuw; const dicht = [0, 1, 2].filter(b => b !== veilig), blok = ver < 0.2 ? [dicht[Math.floor(Math.random() * 2)]] : dicht;
    const stil = vorig === 'rijdt' ? Math.random() < 0.35 : Math.random() < 0.6; vorig = stil ? 'stil' : 'rijdt'; blok.forEach(b => { const lijst = stil ? STIL : RIJDT; obst.push({ t, b, veilig, soort: lijst[Math.floor(Math.random() * lijst.length)], f: stil ? 1 : 0.62, g: null, klaar: false, v: null }); }); });
}

// ---------- deeltjes ----------
const ND = 260, dGeo = new THREE.IcosahedronGeometry(0.5, 1), dMesh = new THREE.InstancedMesh(dGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), ND), deeltjes = Array.from({ length: ND }, () => ({ l: 0 })); dMesh.frustumCulled = false; scene.add(dMesh); dMesh.setColorAt(0, new THREE.Color()); let dNr = 0; const dK = new THREE.Color(), dE = new THREE.Euler();
const spat = (n, x, y, z, kracht, kleuren, maat, leven, zwaarte = 20, fel = 1) => { if (rustig) return; for (let i = 0; i < n; i++) { const k = dNr++ % ND, a = Math.random() * 6.3; deeltjes[k] = { l: leven * (0.6 + Math.random() * 0.4), L: leven, x, y, z, vx: Math.cos(a) * kracht * Math.random(), vy: kracht * (0.25 + Math.random() * 0.7), vz: Math.sin(a) * kracht * Math.random() + kracht * 0.5, m: maat * (0.5 + Math.random()), w: zwaarte, r: Math.random() * 6 }; dMesh.setColorAt(k, dK.setHex(kleuren[i % kleuren.length]).multiplyScalar(fel)); } dMesh.instanceColor.needsUpdate = true; };
const deeltjesStap = dt => { deeltjes.forEach((d, i) => { if (d.l <= 0) { dMesh.setMatrixAt(i, m4.makeScale(0, 0, 0)); return; } d.l -= dt; d.vy -= d.w * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; if (d.y < 0.05) { d.y = 0.05; d.vy *= -0.4; d.vx *= 0.7; } d.r += dt * 9; m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(dE.set(d.r, d.r * 0.7, 0)), s3.setScalar(d.m * Math.max(0, d.w < 0 ? 2 - d.l / d.L : 1) * Math.min(1, d.l * 5))); dMesh.setMatrixAt(i, m4); }); dMesh.instanceMatrix.needsUpdate = true; };
// stof en pollen die langs de voorruit schieten
const NS = 110, stofPos = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { stofPos[i * 3] = (Math.random() - 0.5) * 30; stofPos[i * 3 + 1] = 0.4 + Math.random() * 8; stofPos[i * 3 + 2] = -90 + Math.random() * 100; } const stofGeo = new THREE.BufferGeometry(); stofGeo.setAttribute('position', new THREE.BufferAttribute(stofPos, 3)); const stof = new THREE.Points(stofGeo, new THREE.PointsMaterial({ map: doek(32, 32, (x, w) => { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }),  color: 0xffe2c0, size: 0.07, transparent: true, opacity: 0.75 })); stof.frustumCulled = false; scene.add(stof);
// lichtstreep achter de achterlichten bij het wisselen van baan
const strepenL = [-1, 1].map(k => { const n = 16, g = new THREE.PlaneGeometry(1, 1, 1, n), kl = new Float32Array((n + 1) * 2 * 4); for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) kl.set([1.5, 0.22, 0.06, 1 - i / n], (i * 2 + j) * 4); g.setAttribute('color', new THREE.BufferAttribute(kl, 4)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m); return { m, k, n, h: Array(n + 1).fill(0) }; });

// koplampbundels, licht op het natte wegdek en opspattend water achter de banden
const plus = (map, c) => new THREE.MeshBasicMaterial({ map, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const bundelKaart = doek(128, 256, (x, w, h) => { const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = 1 - j / h, u = Math.abs(i / w - 0.5) * 2 / (0.12 + 0.88 * t), a = Math.max(0, 1 - u * u) ** 2 * (1 - t) ** 1.6; d.data.set([255, 236, 200, a * 255], (j * w + i) * 4); } x.putImageData(d, 0, 0); });
const bundels = [], lichtVlek = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 24).rotateX(-Math.PI / 2), plus(bundelKaart, 0xffdba0)); lichtVlek.position.set(0, 0.035, -14); auto.add(lichtVlek);
for (const k of [-1, 1]) for (const a of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 15).rotateX(-Math.PI / 2).translate(0, 0, -7.5).rotateZ(a), plus(bundelKaart, 0xffe2b0)); m.position.set(k * 0.62, 0.68, -2.15); m.rotation.x = -0.035; kast.add(m); bundels.push(m); }
const mist = doek(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const nevel = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mist, color: 0xd9a888, transparent: true, depthWrite: false, opacity: 0 })); m.f = i / 26; scene.add(m); return m; });
function bundel(nu, v) { const d = Math.max(nacht, klem(wegU.uIn.value, 0, 1)); bundels.forEach(b => { b.material.opacity = 0.1 + d * 0.22; }); lichtVlek.material.opacity = 0.16 + d * 0.5;
  nevel.forEach((m, i) => { const t = (nu * 1.9 + m.f) % 1, bron = i % 3 === 2 && politie[0].g.visible ? politie[0].g.position : auto.position, k = i % 2 ? 0.85 : -0.85; m.visible = !rustig && v > 12; m.position.set(bron.x + k * (1 + t * 0.5) + Math.sin(i * 9) * 0.15, 0.15 + t * 0.75, bron.z + 1.7 + t * v * 0.09); m.scale.setScalar(0.35 + t * 1.7); m.material.opacity = (0.2 + Math.max(0, rookT) * 0.7) * (1 - t) * Math.min(1, t * 6) * (1 - d * 0.7); }); }

// ---------- spel ----------
const zweef = $('zweef'), roep = (tekst, soort = '') => { const e = document.createElement('b'); e.textContent = tekst; e.className = soort; v3.set(auto.position.x, 2.6, 0).project(cam); e.style.left = (v3.x + 1) * 50 + '%'; e.style.top = (1 - v3.y) * 50 + '%'; zweef.append(e); setTimeout(() => e.remove(), 1000); };
let doel = 1, x = 0, lek = 0, schok = 0, s = 0, rem = 0, dichtbij = 22, veiligSinds = 0, einde = 0, tijdUit = 0, tollen = 0, pagina = 0, stop = 0, achterstand = 0, net = 0, veer = 0, veerV = 0, rookT = 0;
const zeg = (a, b = '') => { hint.textContent = a; if (b) meld.textContent = b; };
const fase = f => { st.fase = f; document.body.dataset.fase = f; $('pagina').inert = f !== 'wacht'; $('cockpit').inert = f === 'wacht'; };
const toonPrints = () => prints.forEach((p, i) => p.classList.toggle('raak', i < st.raak));
function start() {
  sfx.aan(); st.raak = net = stop = achterstand = 0; toonPrints(); st.t = 0; doel = 1; x = 0; lek = schok = rem = tollen = 0; s = 0; dichtbij = 22; veiligSinds = 0; auto.rotation.set(0, 0, 0); kast.rotation.set(0, 0, 0); auto.position.set(0, 0, 0); zetWeg(); LAK.color.setHex(nr().lak); STREEP.color.setHex(nr().streep); auto.userData.print.material.color.setHex(st.nr === 'tunnel' ? ORANJE : nr().streep);
  fase('start'); zeg(st.geluid ? 'Starting the engine. The music loads from YouTube.' : 'Go!', 'The chase starts.'); muziek.start(); vak.focus({ preventScroll: true });
}
function kies(b) { const n = Math.max(0, Math.min(2, b)); if (n === doel) return; doel = n; veerV -= 2.4; rookT = 0.5; }
function botsing(o) {
  st.raak++; toonPrints(); schok = 1; stop = rustig ? 0 : 0.09; veerV = -7; vak.classList.remove('klap'); void vak.offsetWidth; vak.classList.add('klap'); roep('+1 print', 'fout'); { const px = (x + o.g.position.x) / 2; spat(34, px, 0.8, -1.8, 13, [0xffc21a, 0xff5a0a, 0xefdccb], 0.13, 0.7, 24, 1.8); spat(18, px, 0.7, -1.8, 9, o.f === 1 ? [0xff5a0a, 0xefdccb] : [0xefdccb, 0x14100e, 0x164fc4], 0.42, 1.1); } tollen = (o.b * BAAN - BAAN > x ? 1 : -1); veiligSinds = st.t; sfx.speel('klap', 0.7); sfx.speel('slip', 0.4); o.v = { x: (o.g.position.x - x || 0.5) * 3, y: o.f === 1 ? 9 : 3, r: Math.random() * 8 - 4 };
  if (st.raak >= 3) { fase('gepakt'); einde = 0; tijdUit = st.t; muziek.stop(); zeg('Three prints. That is all they need.', 'Busted. Three prints is all they need. Press Try again.'); $('opnieuw').textContent = 'Try again'; }
  else zeg(st.raak === 1 ? 'They got a print. Two more and you are done.' : 'Two prints. Do not touch anything.', `Hit. ${st.raak} of 3 prints.`);
}
function ontsnapt() { fase('tunnel'); einde = 0; $('score').textContent = !net ? '' : net === 1 ? '1 close call' : net + ' close calls'; spat(70, x, 2, -9, 16, [ORANJE, 0xffc21a, BOT], 0.2, 1.4, 12, 1.4); zeg('You got away. Welcome to the Tunnelrave.', 'You got away. The drop is playing.'); $('opnieuw').textContent = 'Run again'; }
function klaar() { muziek.stop(); sfx.stil(); fase('wacht'); radio.hidden = true; setTimeout(() => { if (st.fase === 'wacht') $('jacht-start').focus({ preventScroll: true }); }, 250); }

$('jacht-start').addEventListener('click', start); $('opnieuw').addEventListener('click', start); addEventListener('keydown', e => { if (e.key === 'Escape' && st.fase !== 'wacht') klaar(); }); $('jacht-stop').addEventListener('click', klaar);
$('jacht-zelf').addEventListener('click', e => { st.zelf = !st.zelf; e.currentTarget.setAttribute('aria-pressed', String(st.zelf)); });
$('jacht-geluid').addEventListener('click', e => { st.geluid = !st.geluid; e.currentTarget.textContent = st.geluid ? 'Sound on' : 'Sound off'; e.currentTarget.setAttribute('aria-pressed', String(st.geluid)); if (!st.geluid) { muziek.stop(); radio.hidden = true; sfx.stil(); } if (rijdt()) start(); });
document.querySelectorAll('input[name=nummer]').forEach(i => i.addEventListener('change', () => { st.nr = i.value; LAK.color.setHex(nr().lak); STREEP.color.setHex(nr().streep); auto.userData.print.material.color.setHex(st.nr === 'tunnel' ? ORANJE : nr().streep); }));
const rijdt = () => ['start', 'rijden', 'tunnel'].includes(st.fase);
addEventListener('keydown', e => { if (!rijdt() || !zicht || e.target.closest?.('input, textarea, select')) return; const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') kies(doel - 1); else if (k === 'arrowright' || k === 'd') kies(doel + 1); else return; e.preventDefault(); });
let px = null; vak.addEventListener('pointerdown', e => { if (rijdt() && !e.target.closest('button')) px = { x: e.clientX, w: false }; });
vak.addEventListener('pointermove', e => { if (px && Math.abs(e.clientX - px.x) > 34) { kies(doel + Math.sign(e.clientX - px.x)); px = { x: e.clientX, w: true }; } });
addEventListener('pointerup', e => { if (px && !px.w && rijdt()) { const b = vak.getBoundingClientRect(); kies(doel + (e.clientX - b.left < b.width / 2 ? -1 : 1)); } px = null; }); addEventListener('pointercancel', () => { px = null; });
document.addEventListener('visibilitychange', () => { if (!rijdt()) return; if (document.hidden) { muziek.pauze(); sfx.stil(); } else muziek.verder(); });

const lerp = THREE.MathUtils.lerp, klem = THREE.MathUtils.clamp, glad = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k)), kijk = new THREE.Vector3(0, 1, -10);
function stap(dt, nu) {
  const { drop, tel } = nr(); let v = 24;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), deelP = klem(scrollY / max, 0, 1), dY = scrollY - (cam.userData.y ?? scrollY); cam.userData.y = scrollY; pagina = glad(pagina, deelP, dt, 4);
  if (st.fase === 'wacht') { s += (rustig ? 0 : v * dt) + dY * 0.045; doel = 1; v = rustig ? 0 : 24 + klem(dY * 3, -60, 60); }
  else if (st.fase === 'gepakt') { einde += dt; rem = Math.min(1, einde / 1.5); v = tempo(tijdUit) * (1 - rem); s += v * dt; }
  else { const echt = muziek.tik(dt), t = echt; stop = Math.max(0, stop - dt); if (st.fase === 'start' && t > 0.05) { fase('rijden'); zeg(matchMedia('(pointer: coarse)').matches ? 'Tap left or right to switch lanes.' : 'Steer with the arrow keys or tap left and right.'); } const oud = s; st.t = t; if (stop > 0) achterstand = S(t) - oud; else achterstand *= Math.exp(-dt * 9); s = S(t) - (t >= drop ? 0 : achterstand); v = dt ? klem((s - oud) / dt, 0, 90) : 0; if (st.fase === 'start') v = 0; }
  const rijd = st.fase === 'rijden', eind = S(drop), tz = st.fase === 'wacht' ? -900 : s - eind;
  if (rijd && st.t >= drop) ontsnapt();
  if (st.zelf && rijd) { const o = obst.find(o => !o.klaar && o.t + (2 * HALF[o.soort] + 4.2) / (o.f * tempo(o.t)) > st.t); if (o && o.veilig !== doel) kies(o.veilig); }
  if (rijd && st.raak && st.t - veiligSinds > 9) { st.raak--; toonPrints(); veiligSinds = st.t; zeg('Clean driving. One print wiped.'); }
  // auto
  const dx = (doel - 1) * BAAN - x; x += dx * (1 - Math.exp(-dt * 11)); lek = glad(lek, klem(dx, -1, 1), dt, 12); schok = Math.max(0, schok - dt * 1.4); const hard = rustig ? 0 : 1;
  auto.position.x = x + (st.fase === 'gepakt' ? 0 : Math.sin(nu * 1.3) * 0.05); auto.rotation.y = -lek * 0.16 + (hard ? Math.sin(schok * 9) * 0.35 * schok * tollen : 0); if (st.fase === 'gepakt') auto.rotation.y = tollen * 1.15 * THREE.MathUtils.smoothstep(einde, 0, 1.3);
  veerV += (-veer * 190 - veerV * 13) * dt; veer = klem(veer + veerV * dt, -0.22, 0.22); if (hard) { kast.scale.set(1 - veer * 0.35, 1 + veer, 1 - veer * 0.25); kast.rotation.x = klem(veer * 0.25, -0.05, 0.05); } if (rookT > 0) { rookT -= dt; }
  kast.rotation.z = lek * 0.07; kast.position.y = hard * (Math.sin(nu * 31) * 0.008 + schok * 0.12 * Math.abs(Math.sin(nu * 24))); autoWielen.forEach((w, i) => { w.rotation.x -= v * dt / 0.34; if (i < 2) w.rotation.y = -lek * 0.3; });
  // obstakels
  for (const o of obst) {
    const z = -(S(o.t) - s) * o.f; if (o.klaar && !o.g) continue; if (!o.g) { if (z > -260 && st.fase !== 'wacht') { o.g = pak(o.soort); o.g.position.set((o.b - 1) * BAAN, 0, z); } else continue; }
    if (o.v) { o.v.y -= 22 * dt; o.g.position.x += o.v.x * dt; o.g.position.y = Math.max(0, o.g.position.y + o.v.y * dt); o.g.position.z += v * 0.55 * dt; o.g.rotation.y += o.v.r * dt; if (o.f === 1) o.g.rotation.x += o.v.r * dt; } else o.g.position.z = z - (o.f < 1 ? HALF[o.soort] : 0) + (o.f < 1 ? 0 : 0);
    if (rijd && !o.klaar && !o.v) { const zz = o.g.position.z, h = HALF[o.soort]; if (zz + h > -2.05 && zz - h < 1.9 && Math.abs(x - o.g.position.x) < (o.f === 1 ? 1.95 : 1.9)) { o.klaar = true; botsing(o); if (st.fase !== 'rijden') break; } }
    if (rijd && !o.klaar && !o.v && !o.langs && o.g.position.z - HALF[o.soort] > 0.6) { o.langs = true; if (Math.abs(o.b - doel) === 1 && o.krap) { net++; roep(net % 5 === 0 ? net + ' close calls' : 'Close call'); veerV += 2; } }
    if (rijd && !o.langs && !o.krap && !o.v && Math.abs(x - o.g.position.x) < 2.7 && Math.abs(o.g.position.z + HALF[o.soort]) < 13) o.krap = true;
    if (o.g.position.z > 26 || st.fase === 'wacht') { o.g.visible = false; o.g = null; o.klaar = true; }
  }
  deeltjesStap(stop > 0 ? 0 : dt); for (let i = 0; i < NS; i++) { let z = stofPos[i * 3 + 2] + v * dt * 0.9; if (z > 9) { z -= 100; stofPos[i * 3] = (Math.random() - 0.5) * 30; } stofPos[i * 3 + 2] = z; } stofGeo.attributes.position.needsUpdate = true; stof.visible = !rustig;
  strepenL.forEach(l => { l.h.pop(); l.h.unshift(auto.position.x); const p = l.m.geometry.attributes.position, kr = klem(Math.abs(lek) * 1.6 - 0.1, 0, 1); for (let i = 0; i <= l.n; i++) { const z = 2.15 + i * 0.5; p.setXYZ(i * 2, l.h[i] + l.k * 0.66 - 0.08, 0.84, z); p.setXYZ(i * 2 + 1, l.h[i] + l.k * 0.66 + 0.08, 0.84, z); } p.needsUpdate = true; l.m.material.opacity = glad(l.m.material.opacity, kr * 0.3, dt, 10); l.m.visible = !rustig && l.m.material.opacity > 0.02 && ['rijden', 'tunnel'].includes(st.fase); });
  // politie
  const vrij = st.fase === 'tunnel', dz = st.fase === 'wacht' ? 34 : st.fase === 'start' ? 17 : [13, 9, 6.6, 5][Math.min(3, st.raak)]; dichtbij = vrij ? dichtbij + dt * 26 : glad(dichtbij, dz, dt, 1.6); const tik = nu * (rustig ? 0 : 1.25);
  politie.forEach((p, i) => {
    if (st.fase === 'gepakt') { const e = THREE.MathUtils.smoothstep(einde, 0.2, 1.7), d = [[-3.9, -1.6, 2.3], [3.9, 0.6, -0.5], [0.4, 6.2, 0.15]][i]; p.x = glad(p.x, x + d[0], dt, 3); p.z = glad(p.z, lerp(8, d[1], e), dt, 4); p.g.rotation.y = d[2] * 0.35 * e; }
    else { const z = dichtbij + [0, 3.4, 6.6][i] + Math.sin(nu * 0.9 + i * 2) * 0.8; p.z = vrij ? z : glad(p.z, z, dt, 4); const w = (doel - 1) * BAAN * 0.7 + [1.9, -2.1, 0.4][i] * (st.raak > 1 ? 1.35 : 1) + Math.sin(nu * 0.7 + i) * 0.5; p.x = glad(p.x, klem(w, -4.6, 4.6), dt, 2.2 - i * 0.4); p.g.rotation.y = 0; }
    p.g.visible = p.z < 60 && !(tz > 3 && p.z < tz - 1 && vrij && einde > 3); p.g.position.set(p.x, 0, p.z); p.w.forEach(w => { w.rotation.x -= v * dt / 0.34; }); const a = Math.floor(tik + i * 0.5) % 2; p.l.forEach((l, k) => l.material.color.setHex(k === a || rustig ? 0x4d8dff : 0x0b2a6e).multiplyScalar(k === a ? 1.9 : 1));
  });
  if (vrij) { zwaai.color.setHex(0xff7a30); zwaai.position.set(0, 6.6, -5); zwaai.distance = 46; } else { zwaai.color.setHex(BLAUW); zwaai.distance = 26; zwaai.position.set(politie[0].x, 3, politie[0].z - 2.5); } zwaai.intensity = vrij ? (rustig ? 90 : 60 + 110 * (1 - (((((st.t - drop) / tel) % 1) + 1) % 1))) : glad(zwaai.intensity, (Math.floor(tik) % 2 || rustig ? 60 : 22), dt, 14);
  // omgeving
  { const o = (s / TEGEL) % 1; plaveisel.forEach(t => { t.offset.y = o; }); gras.forEach(t => { t.offset.y = (s / 4) % 1; }); wegU.uS.value = s % 4096; } const inT = tz > -1; if (vrij) einde += dt; const diep = klem((tz + 6) / 26, 0, 1); buiten.visible = diep < 1; if (buiten.visible) { rijen.forEach(f => f(s)); molens.forEach((m, i) => { m.rotation.z = nu * (0.5 + i * 0.05); }); borden.forEach(b => { const z = st.fase === 'wacht' ? -999 : s - eind + b.deel; b.g.visible = z > -300 && z < 30; b.g.position.z = z; }); }
  tunnel.visible = tz > -430; tunnel.position.z = Math.min(tz, 40); binnen.visible = tz > -200; if (binnen.visible) { const beat = (st.t - drop) / tel, puls = vrij ? 1 - ((beat % 1) + 1) % 1 : 0.2; bogen2(s); dans(s, beat, vrij && !rustig); clip.constant = tz; LAMP[0].color.setHex(ORANJE).multiplyScalar(rustig ? 0.9 : 0.6 + puls * 1.1); LAMP[1].color.setHex(BOT).multiplyScalar(rustig ? 0.6 : 1.25 - puls * 0.8); }
  nacht = glad(nacht, st.fase === 'wacht' ? THREE.MathUtils.smoothstep(pagina, 0.15, 0.95) : 0, dt, 2.5); scene.background.copy(LUCHT).lerp(NACHT, nacht).lerp(TUNNEL, diep); scene.fog.color.copy(scene.background); scene.fog.near = lerp(90, 30, diep); scene.fog.far = lerp(430, 210, diep); hemi.intensity = lerp(0.7 - nacht * 0.4, 0.5, diep); zon.intensity = lerp(3 - nacht * 2.8, 0, diep); achter.intensity = lerp(0.9 - nacht * 0.6, 0.5, diep); koepel.position.set(cam.position.x, -6, cam.position.z); koepel.material.color.copy(HEMEL).lerp(HEMELN, nacht); doorlicht.value = 1 - nacht; { const e = lerp(1 - nacht * 0.82, 0.13, diep); if (Math.abs(e - (SPIEGELT.e ?? -1)) > 0.004) { SPIEGELT.e = e; SPIEGELT.forEach(([m, k]) => { m.envMapIntensity = e * k; }); } } wegU.uIn.value = diep; bundel(nu, v); HORIZON.forEach(([m, a, b]) => m.color.copy(a).lerp(b, nacht)); zonSchijf.position.y = 24 - nacht * 90; zonSchijf.material.opacity = 1 - nacht;
  // camera
  const smal = cam.aspect < 1 ? 1 : 0; let c;
  if (st.fase === 'wacht') { const a = pagina * 2.4, z = rustig ? 0 : Math.sin(nu * 0.25) * 0.25; c = smal ? [0.9 + z, 2.3, 8.2, 0.2, 2.4, -8] : [-3.1 + z + Math.sin(a) * 1.6, 1.75 + pagina * 2.6, 7.4 + pagina * 3, -1.7 + pagina * 1.4, 2.15, -8]; }
  else if (st.fase === 'gepakt') { const a = 0.5 + (rustig ? 0 : einde * 0.12); c = [x + Math.sin(a) * 11, 5.4, Math.cos(a) * 11, x, 0.8, 0]; }
  else { const n = Math.max(0, 3 - st.raak); c = [x * 0.62, 4.5 + (st.raak > 1 ? 0.7 : 0) + smal * 1.4, 8.6 + (st.raak > 1 ? 1.6 : 0) + smal * 2.6, x * 0.72, 1.15, -9]; }
  const kc = 5; cam.position.set(glad(cam.position.x, c[0], dt, kc), glad(cam.position.y, c[1], dt, kc), glad(cam.position.z, c[2], dt, kc)); kijk.set(glad(kijk.x, c[3], dt, kc), glad(kijk.y, c[4], dt, kc), glad(kijk.z, c[5], dt, kc)); cam.lookAt(kijk); cam.userData.f = st.fase;
  if (hard && schok > 0) { cam.position.x += Math.sin(nu * 71) * 0.14 * schok; cam.position.y += Math.sin(nu * 83) * 0.12 * schok; } const fov = (vrij && !rustig ? 66 : 58) + smal * 8; if (Math.abs(cam.fov - fov) > 0.05) { cam.fov = glad(cam.fov, fov, dt, 3); cam.updateProjectionMatrix(); }
  spiegel.position.set(x, 1.95, 2.3); spiegel.lookAt(x * 0.8, 1.2, 14);
  // geluid en tellers
  if (rijdt()) { sfx.zet('sirene', vrij ? 0 : [0.1, 0.16, 0.24][Math.min(2, st.raak)]); sfx.zet('motor', st.fase === 'start' ? 0.22 : vrij ? 0.05 : 0.13, st.fase === 'start' ? 1 : 1.7 + st.t * 0.02 + Math.abs(lek) * 0.2); } else if (st.fase === 'gepakt') { sfx.zet('motor', 0); sfx.zet('sirene', einde < 5 ? 0.2 : 0); }
  const rest = Math.max(0, Math.round((eind - s) / 10) * 10); if (rijd || st.fase === 'start') { const w = `${rest} m`; if (afst.textContent !== w) afst.textContent = w; }
}
// lampen en ravers alleen voorbij de ingang van de tunnel tekenen
const clip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0); r.localClippingEnabled = true; [...LAMP, ...volk.map(v => v.material)].forEach(m => { m.clippingPlanes = [clip]; });
let comp = null; const mooi = FIJN;
// eindbeeld: bewegingsonscherpte vanaf het verdwijnpunt (de auto blijft scherp), lichtbundels van de lage zon, filmkleuren en vignet
const film = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uVp: { value: new THREE.Vector2(0.5, 0.5) }, uZon: { value: new THREE.Vector3(0.5, 0.5, 1) }, uA: { value: new THREE.Vector4(0.5, 0.3, 0.2, 0.2) }, uV: { value: 0 }, uT: { value: 0 }, uN: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 uVp;uniform vec3 uZon;uniform vec4 uA;uniform float uV,uT,uN;
  float h(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float los(vec2 p){vec2 a=abs((p-uA.xy)/uA.zw);return smoothstep(.95,1.25,pow(pow(a.x,4.)+pow(a.y,4.),.25));}
  void main(){float j=h(gl_FragCoord.xy+uT);vec2 d=vUv-uVp;float k=uV*los(vUv)*smoothstep(.1,.75,length(d));
  vec3 c=vec3(0);float W=0.;for(int i=0;i<10;i++){vec2 p=vUv-d*k*(float(i)+j)/10.;float w=k>0.?los(p)+.001:1.;c+=min(texture2D(tDiffuse,p).rgb,vec3(1.6))*w;W+=w;}c/=W;
  vec3 s=vec3(0);vec2 z=(uZon.xy-vUv)*.62;for(int i=0;i<12;i++){vec3 q=min(texture2D(tDiffuse,vUv+z*(float(i)+j)/12.).rgb,vec3(1.1));float l=dot(q,vec3(.3,.59,.11));s+=q*smoothstep(.42,1.1,l)*(1.-float(i)/15.);}
  c+=s/12.*uZon.z*.42*(1.-smoothstep(.15,1.1,length(uZon.xy-vUv)));
  c*=1.08;c=mix(c,.72+(1.-exp(-(c-.72)/.55))*.42,step(.72,c));
  float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.1);c+=vec3(.006,.004,.014)*(1.-smoothstep(0.,.25,l));c*=mix(vec3(1),vec3(1.04,1.,.95),smoothstep(.2,.8,l));
  vec2 v=vUv-.5;c*=1.-dot(v,v)*.62;c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+uT*1.7)-.5)*.022;gl_FragColor=vec4(c,1.);}` });
if (mooi) { comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); comp.addPass(new RenderPass(scene, cam)); comp.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.3, 0.6, 1.0)); comp.addPass(film); }
// spiegelbeeld van de wereld voor het natte wegdek
let spat2 = mooi ? new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null; const onder = new THREE.PerspectiveCamera(), half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), richt = new THREE.Vector3(); wegU.uRef.value = spat2?.texture ?? null;
function spiegelbeeld() { cam.updateMatrixWorld(); cam.getWorldDirection(richt); onder.position.copy(cam.position); onder.position.y *= -1; onder.up.set(0, -1, 0); onder.lookAt(richt.x + cam.position.x, -richt.y - cam.position.y, richt.z + cam.position.z); onder.projectionMatrix.copy(cam.projectionMatrix); onder.projectionMatrixInverse.copy(cam.projectionMatrixInverse); onder.updateMatrixWorld();
  const weer = [weg, berm, lichtVlek, ...nevel].filter(o => o.visible); weer.forEach(o => { o.visible = false; }); r.setRenderTarget(spat2); r.clear(); r.render(scene, onder); r.setRenderTarget(null); weer.forEach(o => { o.visible = true; }); wegU.uRefM.value.copy(half).multiply(onder.projectionMatrix).multiply(onder.matrixWorldInverse); wegU.uHas.value = 1; }
const scherp = new THREE.Vector3(); let sOud = 0, snel = 0;
function filmStand(dt, nu) { const u = film.uniforms; cam.updateMatrixWorld(); scherp.set(cam.position.x, cam.position.y, cam.position.z - 500).project(cam); u.uVp.value.set(scherp.x / 2 + 0.5, scherp.y / 2 + 0.5); scherp.set(cam.position.x - 20, cam.position.y + 14, cam.position.z - 500).project(cam); u.uZon.value.set(scherp.x / 2 + 0.5, scherp.y / 2 + 0.5, (1 - nacht) * (1 - wegU.uIn.value));
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const a of [-1, 1]) for (const b of [0.1, 1.72]) for (const c of [-2.1, 2.2]) { scherp.set(auto.position.x + a, b, c).project(cam); x0 = Math.min(x0, scherp.x); x1 = Math.max(x1, scherp.x); y0 = Math.min(y0, scherp.y); y1 = Math.max(y1, scherp.y); } u.uA.value.set((x0 + x1) / 4 + 0.5, (y0 + y1) / 4 + 0.5, (x1 - x0) / 4 + 0.012, (y1 - y0) / 4 + 0.012); snel = glad(snel, dt ? klem((s - sOud) / dt, 0, 90) : 0, dt, 8); sOud = s; u.uV.value = rustig ? 0 : klem((snel - 14) / 60, 0, 1) * 0.16; u.uT.value = rustig ? 1 : (nu * 60) % 97 | 0; }
let traag = 0; let B0 = 0, H0 = 0; const maat = () => { B0 = vak.clientWidth; H0 = vak.clientHeight; if (!B0 || !H0) return; r.setSize(B0, H0, false); comp?.setPixelRatio(r.getPixelRatio()); comp?.setSize(B0, H0); spat2?.setSize(Math.round(B0 * 0.6), Math.round(H0 * 0.6)); cam.aspect = B0 / H0; cam.updateProjectionMatrix(); }; new ResizeObserver(maat).observe(vak); maat();
const sp = $('spiegel'), zicht = true;
cam.position.set(-3.1, 1.75, 7.4); const klokje = new THREE.Clock();
fase('wacht'); document.body.classList.add('klaar');
r.setAnimationLoop(() => { const dt = Math.min(klokje.getDelta(), 0.1); if (!zicht || !B0) return; stap(dt, performance.now() / 1000);
  zonZicht.value.copy(zon.position).normalize().transformDirection(cam.matrixWorldInverse); r.setScissorTest(false); r.setViewport(0, 0, B0, H0); r.shadowMap.needsUpdate = true; if (spat2) spiegelbeeld(); else wegU.uHas.value = 0; r.clear(); if (comp) { filmStand(dt, performance.now() / 1000); comp.render(dt); if (dt > 0.034 && ++traag > 60) { traag = 0; if (r.getPixelRatio() > 1) r.setPixelRatio(1); else if (spat2) { spat2.dispose(); spat2 = null; wegU.uRef.value = null; } else comp = null; maat(); } else if (dt < 0.03) traag = Math.max(0, traag - 1); } else r.render(scene, cam);
  if (['start', 'rijden'].includes(st.fase)) { const a = vak.getBoundingClientRect(), b = sp.getBoundingClientRect(), vx = b.left - a.left + sp.clientLeft, vy = a.bottom - b.bottom + sp.clientTop, w = sp.clientWidth, h = sp.clientHeight; if (w) { r.setScissorTest(true); r.setScissor(vx, vy, w, h); r.setViewport(vx, vy, w, h); spiegel.aspect = w / h; spiegel.updateProjectionMatrix(); wegU.uHas.value = 0; r.clear(); r.render(scene, spiegel); } } });
if (/[?&]test/.test(location.search)) window.__jacht = { r, st, obst: () => obst, muziek, scene, cam };
