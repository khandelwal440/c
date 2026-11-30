/* =========================================================
   COSMOS-01 — the 3D leaf mark. The client's 7-blade logo,
   built as a glossy sculpted object and re-dressed per scene.
   ========================================================= */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Looks: every field is blended between scenes.
const LOOKS = {
  base:     { col: [.20, .52, .035], em: [.012, .04, 0], metal: .25, rough: .26, glow: .35, glowC: [.5, .75, .2],  rimC: [.65, 1, .3],   size: 1,   beam: 0, belt: 0, disk: 0, core: 1, scan: 1 },
  elevator: { col: [.26, .66, .06], em: [.03, .09, .005], metal: .3,  rough: .2,  glow: .55, glowC: [.6, .95, .4],  rimC: [.8, 1, .55],   size: 1,   beam: 1, belt: 0, disk: 0, core: 1.4, scan: 0 },
  moon:     { col: [1.0, .50, .09], em: [.02, .01, 0],   metal: 1,   rough: .2,  glow: .35, glowC: [1, .75, .35],  rimC: [1, .85, .5],   size: 1,   beam: 0, belt: 0, disk: 0, core: .8, scan: 0 },
  belt:     { col: [.22, .17, 1.0], em: [.01, .01, .05], metal: .65, rough: .24, glow: .45, glowC: [.5, .45, 1],   rimC: [.75, .7, 1],   size: .85, beam: 0, belt: 1, disk: 0, core: 1, scan: 0 },
  hole:     { col: [.02, .02, .02], em: [0, 0, 0],       metal: .95, rough: .1,  glow: .85, glowC: [1, .5, .18],   rimC: [1, .55, .2],   size: .8,  beam: 0, belt: 0, disk: 1, core: .6, scan: 0 },
  sing:     { col: [1, 1, .95],     em: [.85, 1, .65],   metal: 0,   rough: .4,  glow: 1.7, glowC: [.75, 1, .5],   rimC: [.9, 1, .7],    size: .22, beam: 0, belt: 0, disk: 0, core: 3, scan: 0 },
};
const mixLook = (A, B, t) => {
  const o = {};
  for (const k in A) o[k] = Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * t) : A[k] + (B[k] - A[k]) * t;
  return o;
};

const NOISE = /* glsl */`
float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
`;

/* ---- the leaf: a real Cannabis sativa fan leaf, ported from the cosmos repo
   (github.com/Anishbalkhi/cosmos, src/components/gl/objectShaders.ts "leafChunk").
   Same seven leaflets as the logo: [angle from straight up (rad), length]. Each leaflet
   cups forward, bends back toward its tip, folds along the midrib and has forward-pointing
   teeth. The original is ray-traced; here it is real geometry so it casts shadows on the desk. */
const L0 = 1.18;                                    // top leaflet length in world units
const LEAFLETS = [[0, 1], [-.8203, .889], [.8203, .889], [-1.7104, .711], [1.7104, .711], [-2.4784, .444], [2.4784, .444]];
const LEAF_CY = .3 * L0;                            // vertical centre of the leaf's bounding box
const BEND = .22, FOLD = .17;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bladeWidth = (s, L) => {
  const w = L * .24 * Math.pow(s, .55) * Math.pow(1 - s, .9);
  const f = s * L * 24;
  return w * (1 - .2 * (f - Math.floor(f)) * sstep(.04, .2, s));     // forward-pointing teeth
};
function leafletFrame(th) {
  const phi = .2 + .07 * Math.abs(th);                                 // outer leaflets cup forward more
  const a = new THREE.Vector3(Math.sin(th) * Math.cos(phi), Math.cos(th) * Math.cos(phi), Math.sin(phi)).normalize();
  const s = new THREE.Vector3(Math.cos(th), -Math.sin(th), 0).normalize();
  const n = new THREE.Vector3().crossVectors(s, a);
  return { a, s, n };
}
// point on a leaflet: u along the midrib, v across it (leaf units, top leaflet = 1)
function leafletPoint(f, u, v, out = new THREE.Vector3()) {
  const h = -BEND * u * u + FOLD * Math.sqrt(v * v + 1e-5);
  return out.set(0, 0, 0).addScaledVector(f.a, .03 + u).addScaledVector(f.s, v).addScaledVector(f.n, h);
}
function leafletGeometry(th, L) {
  const f = leafletFrame(th), NU = 280, NV = 12;
  const pos = new Float32Array((NU + 1) * (NV + 1) * 3), lf = new Float32Array((NU + 1) * (NV + 1) * 3), idx = [];
  const p = new THREE.Vector3();
  for (let i = 0; i <= NU; i++) {
    const sN = i / NU, u = sN * L, w = Math.max(0, bladeWidth(sN, L));
    for (let j = 0; j <= NV; j++) {
      const v = (j / NV * 2 - 1) * w, k = i * (NV + 1) + j;
      leafletPoint(f, u, v, p);
      pos.set([p.x, p.y, p.z], k * 3);
      lf.set([sN, v, L], k * 3);
      if (i < NU && j < NV) { const r = NV + 1; idx.push(k, k + r, k + 1, k + 1, k + r, k + r + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aLeaf', new THREE.BufferAttribute(lf, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const LEAF_TIPS = LEAFLETS.map(([th, L]) => leafletPoint(leafletFrame(th), L, 0));

const LEAF_VERT = /* glsl */`
attribute vec3 aLeaf;
varying vec3 vLeaf; varying vec3 vNw; varying vec3 vPw; varying float vLy;
void main(){
  vLeaf = aLeaf; vLy = position.y;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPw = w.xyz; vNw = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// shading after the original shadeBlade(): veins, light through the blade, serrated rim, lab scan line
const LEAF_FRAG = /* glsl */`
uniform vec3 uKey, uBack, uBase0, uBase1, uTrans, uEdge, uEm;
uniform float uSpec, uLit, uScanY, uScanA, uAir;
varying vec3 vLeaf; varying vec3 vNw; varying vec3 vPw; varying float vLy;
float sq(float x){ return x * x; }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float bladeW(float s, float L){
  float w = L * 0.24 * pow(max(s, 0.0), 0.55) * pow(max(1.0 - s, 0.0), 0.9);
  return w * (1.0 - 0.2 * fract(s * L * 24.0) * smoothstep(0.04, 0.2, s));
}
void main(){
  float sN = vLeaf.x, v = vLeaf.y, L = vLeaf.z, u = sN * L;
  vec3 V = normalize(cameraPosition - vPw);
  vec3 N = normalize(vNw); if (dot(N, V) < 0.0) N = -N;           // the side facing us
  float e = bladeW(sN, L) - abs(v);
  float mid = exp(-sq(v / (0.004 + 0.006 * (1.0 - sN))));
  float lat = pow(abs(sin((u - abs(v) * 1.5) * 34.0)), 22.0) * smoothstep(0.0, 0.012, e) * smoothstep(0.002, 0.012, abs(v));
  float vein = max(mid, lat * 0.6);
  float back = clamp(-dot(N, uBack), 0.0, 1.0);
  float fwd = pow(clamp(dot(-V, uBack), 0.0, 1.0), 10.0) * uAir;   // no light through the blade while it lies on the desk
  vec3 trans = uTrans * (0.5 * back + 4.5 * fwd) * (1.0 - 0.65 * vein) * (0.8 + 0.4 * n2(vec2(u, v) * 42.0));
  vec3 base = mix(uBase0, uBase1, sN);
  float kd = max(dot(N, uKey), 0.0);
  vec3 c = base * (0.18 + uLit * kd) * vec3(1.0, 0.93, 0.82) + uBase1 * 0.5 * vein * kd;
  c += vec3(1.0, 0.92, 0.78) * uSpec * pow(max(dot(N, normalize(uKey + V)), 0.0), 50.0);
  c += trans;
  float edge = 1.0 - smoothstep(0.0, 0.0065, e);
  c += uEdge * edge * (0.35 + 2.6 * fwd);                         // serrated rim catching the light
  c += vec3(0.6, 1.0, 0.4) * 2.4 * uScanA * exp(-sq((vLy - uScanY) / 0.012));
  c += uEm;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/* =========================================================
   THE DESK (hero) — seen from straight above, like Oryzo's cutting-mat
   shot: a star-chart cutting mat on a walnut desk, with props.
   World units: the desk plane sits just behind the leaf at z = DESK_Z.
   ========================================================= */
const DESK_Z = -0.26;
const DESK_W = 16, DESK_H = 10, PX = 128;                 // texture px per world unit

function deskTexture() {
  const cv = document.createElement('canvas');
  cv.width = DESK_W * PX; cv.height = DESK_H * PX;
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height, X = u => (u + DESK_W / 2) * PX, Y = v => (DESK_H / 2 - v) * PX;

  // walnut desk: long grain streaks
  g.fillStyle = '#2b1a10'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 520; i++) {
    const y = Math.random() * H, a = .03 + Math.random() * .09, th = 1 + Math.random() * 5;
    g.strokeStyle = Math.random() < .5 ? `rgba(14,7,3,${a * 1.6})` : `rgba(120,74,40,${a})`;
    g.lineWidth = th; g.beginPath();
    for (let x = -20; x <= W + 20; x += 40) g.lineTo(x, y + Math.sin(x * .0016 + i) * 18 + Math.sin(x * .007 + i * 3) * 4);
    g.stroke();
  }

  // the mat: deep green, rounded, with a lime-and-white measuring grid
  const mx0 = X(-3.1), mx1 = X(4.7), my0 = Y(2.35), my1 = Y(-2.45);
  g.save();
  g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 40; g.shadowOffsetY = 14;
  g.fillStyle = '#123a24';
  g.beginPath(); g.roundRect(mx0, my0, mx1 - mx0, my1 - my0, 26); g.fill();
  g.restore();
  // mottled surface
  for (let i = 0; i < 3500; i++) {
    g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '60,120,80'},${Math.random() * .08})`;
    g.fillRect(mx0 + Math.random() * (mx1 - mx0), my0 + Math.random() * (my1 - my0), 2 + Math.random() * 6, 2 + Math.random() * 6);
  }
  const step = .25 * PX, pad = .32 * PX;
  g.save(); g.beginPath(); g.rect(mx0 + pad, my0 + pad, mx1 - mx0 - pad * 2, my1 - my0 - pad * 2); g.clip();
  for (let x = mx0 + pad, i = 0; x < mx1; x += step, i++) {
    g.strokeStyle = i % 4 === 0 ? 'rgba(236,244,226,.34)' : 'rgba(236,244,226,.12)'; g.lineWidth = i % 4 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(x, my0); g.lineTo(x, my1); g.stroke();
  }
  for (let y = my1 - pad, i = 0; y > my0; y -= step, i++) {
    g.strokeStyle = i % 4 === 0 ? 'rgba(236,244,226,.34)' : 'rgba(236,244,226,.12)'; g.lineWidth = i % 4 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(mx0, y); g.lineTo(mx1, y); g.stroke();
  }
  // 45° guide lines from the corners
  g.strokeStyle = 'rgba(236,244,226,.14)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(mx0 + pad, my1 - pad); g.lineTo(mx0 + pad + 3.4 * PX, my1 - pad - 3.4 * PX); g.stroke();
  g.beginPath(); g.moveTo(mx1 - pad, my1 - pad); g.lineTo(mx1 - pad - 3.4 * PX, my1 - pad - 3.4 * PX); g.stroke();
  // celestial chart around the leaf's spot (world 0,0): orbits, degree ring, constellations
  const cx = X(0), cy = Y(0);
  g.strokeStyle = 'rgba(166,214,63,.55)'; g.lineWidth = 2.5;
  g.beginPath(); g.arc(cx, cy, 1.75 * PX, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(166,214,63,.25)'; g.setLineDash([6, 12]);
  g.beginPath(); g.arc(cx, cy, 2.05 * PX, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  for (let a = 0; a < 360; a += 5) {
    const r0 = 1.75 * PX, r1 = r0 + (a % 30 === 0 ? 24 : 11), t = a * Math.PI / 180;
    g.strokeStyle = 'rgba(166,214,63,.6)'; g.lineWidth = a % 30 === 0 ? 2.5 : 1.5;
    g.beginPath(); g.moveTo(cx + Math.cos(t) * r0, cy + Math.sin(t) * r0); g.lineTo(cx + Math.cos(t) * r1, cy + Math.sin(t) * r1); g.stroke();
  }
  g.fillStyle = 'rgba(166,214,63,.75)'; g.font = '500 15px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let a = 0; a < 360; a += 30) { const t = (a - 90) * Math.PI / 180, r = 1.75 * PX + 38; g.fillText(a + '°', cx + Math.cos(t) * r, cy + Math.sin(t) * r); }
  const cons = [[[2.6, 1.6], [3.0, 1.9], [3.5, 1.75], [3.9, 2.0]], [[-2.5, -1.6], [-2.1, -1.2], [-1.7, -1.75], [-2.25, -2.05]], [[2.9, -1.4], [3.3, -1.0], [3.8, -1.3], [4.1, -0.8]]];
  for (const c of cons) {
    g.strokeStyle = 'rgba(236,244,226,.28)'; g.lineWidth = 1.5; g.beginPath();
    c.forEach(([u, v], i) => i ? g.lineTo(X(u), Y(v)) : g.moveTo(X(u), Y(v))); g.stroke();
    g.fillStyle = 'rgba(236,244,226,.9)'; c.forEach(([u, v]) => { g.beginPath(); g.arc(X(u), Y(v), 4.5, 0, 7); g.fill(); });
  }
  g.restore();
  // rulers with numbers along the bottom and left edges
  g.fillStyle = 'rgba(236,244,226,.7)'; g.font = '500 13px "JetBrains Mono", monospace'; g.textAlign = 'center';
  for (let i = 0, x = mx0 + pad; x < mx1 - pad; x += step, i++) {
    g.fillRect(x - 1, my1 - pad, 2, i % 4 === 0 ? 16 : 8);
    if (i % 4 === 0 && i) g.fillText(String(i * 10), x, my1 - pad + 32);
  }
  g.textAlign = 'right';
  for (let i = 0, y = my1 - pad; y > my0 + pad; y -= step, i++) {
    g.fillRect(mx0 + pad - (i % 4 === 0 ? 16 : 8), y - 1, i % 4 === 0 ? 16 : 8, 2);
    if (i % 4 === 0 && i) g.fillText(String(i * 10), mx0 + pad - 22, y + 6);
  }
  g.textAlign = 'left'; g.fillStyle = 'rgba(166,214,63,.85)'; g.font = '600 15px "JetBrains Mono", monospace';
  g.fillText('COSMOS · STAR CHART MAT · NO. 01', mx0 + pad + 8, my0 + pad - 4 + 22);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function buildDesk() {
  const desk = new THREE.Group();
  const mats = [];
  const mk = (geo, m) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = true; mats.push(m); return mesh; };

  const deskMat = new THREE.MeshStandardMaterial({ map: deskTexture(), roughness: .82, metalness: 0, transparent: true });
  mats.push(deskMat);
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(DESK_W, DESK_H), deskMat);
  plane.position.z = DESK_Z; plane.receiveShadow = true;
  desk.add(plane);

  // pencil (dark green lacquer, brass ferrule, sharpened tip)
  const pencil = new THREE.Group();
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x15361f, roughness: .3, clearcoat: 1, clearcoatRoughness: .2, transparent: true });
  const wood = new THREE.MeshStandardMaterial({ color: 0xd6ad78, roughness: .8, transparent: true });
  const lead = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: .4, metalness: .3, transparent: true });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: .28, metalness: 1, transparent: true });
  const body = mk(new THREE.CylinderGeometry(.075, .075, 2.7, 6), lacquer);
  const cone = mk(new THREE.CylinderGeometry(.075, .018, .34, 6), wood); cone.position.y = 1.52;
  const tip = mk(new THREE.CylinderGeometry(.018, 0, .1, 6), lead); tip.position.y = 1.74;
  const ferrule = mk(new THREE.CylinderGeometry(.08, .08, .18, 18), brass); ferrule.position.y = -1.44;
  const eraser = mk(new THREE.CylinderGeometry(.075, .075, .14, 18), new THREE.MeshStandardMaterial({ color: 0xa6d63f, roughness: .9, transparent: true })); eraser.position.y = -1.6;
  pencil.add(body, cone, tip, ferrule, eraser);
  pencil.rotation.z = -.72; pencil.position.set(3.55, 1.05, DESK_Z + .08);
  desk.add(pencil);

  // brass dividers (a navigator's compass) lying open
  const div = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xd9d9d4, roughness: .2, metalness: 1, transparent: true });
  const hinge = mk(new THREE.CylinderGeometry(.1, .1, .07, 32), brass); hinge.rotation.x = Math.PI / 2;
  div.add(hinge);
  for (const a of [-.2, .2]) {
    const leg = new THREE.Group();
    const arm = mk(new THREE.CylinderGeometry(.03, .022, 1.55, 12), brass); arm.position.y = -.8;
    const needle = mk(new THREE.CylinderGeometry(.012, 0, .22, 8), steel); needle.position.y = -1.68;
    leg.add(arm, needle); leg.rotation.z = a; div.add(leg);
  }
  div.rotation.z = 2.35; div.position.set(-2.15, -1.45, DESK_Z + .05);
  desk.add(div);

  // paperclip
  const r = .17, len = .62;
  const path = new THREE.CurvePath();
  const L3 = (a, b) => new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b));
  const arc = (cx, cy, rr, a0, a1) => new THREE.EllipseCurve(cx, cy, rr, rr, a0, a1, false);
  const arc3 = (c) => { const pts = c.getPoints(24).map(p => new THREE.Vector3(p.x, p.y, 0)); return new THREE.CatmullRomCurve3(pts); };
  path.add(L3([-.55 * r, -len * .55, 0], [-.55 * r, len * .5, 0]));
  path.add(arc3(arc(0, len * .5, .55 * r, Math.PI, 0)));
  path.add(L3([.55 * r, len * .5, 0], [.55 * r, -len * .8, 0]));
  path.add(arc3(arc(-.05 * r, -len * .8, .6 * r, 0, -Math.PI)));
  path.add(L3([-.65 * r, -len * .8, 0], [-.65 * r, len * .75, 0]));
  path.add(arc3(arc(.1 * r, len * .75, .75 * r, Math.PI, 0)));
  path.add(L3([.85 * r, len * .75, 0], [.85 * r, -len * .3, 0]));
  const clip = mk(new THREE.TubeGeometry(path, 240, .016, 8, false), steel);
  clip.rotation.z = .5; clip.position.set(-3.75, 1.75, DESK_Z + .02); clip.scale.setScalar(1.25);
  desk.add(clip);

  desk.scale.setScalar(.78);                        // pull the desk 'further away' so the mat sits inside the frame
  return { desk, mats };
}

export function createOrb(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), .04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, .1, 100);   // fov/z mirrored in main.js callouts
  camera.position.set(0, 0, 10);

  // lights: warm key from top-left (casts the desk shadows), coloured rim from behind
  const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(-3.5, 4.5, 9); scene.add(key);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 25 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 6;
  const rim = new THREE.DirectionalLight(0xa6d63f, 3.5); rim.position.set(3, -1, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, .4); fill.position.set(2, -3, 3); scene.add(fill);

  const { desk, mats: deskMats } = buildDesk();
  scene.add(desk);
  let deskTarget = 1, deskK = 0;

  const root = new THREE.Group();     // position + scale (pose)
  const tilt = new THREE.Group();     // rotation (pose)
  const sway = new THREE.Group();     // idle float
  root.add(tilt); tilt.add(sway); scene.add(root);

  /* --- the leaf: realistic sativa fan leaf (ported from the cosmos repo's leaf shader) --- */
  const leafU = {
    uKey: { value: new THREE.Vector3(-3.5, 4.5, 9).normalize() },
    uBack: { value: new THREE.Vector3(.12, .3, -1).normalize() },
    uBase0: { value: new THREE.Vector3() }, uBase1: { value: new THREE.Vector3() },
    uTrans: { value: new THREE.Vector3() }, uEdge: { value: new THREE.Vector3() },
    uSpec: { value: .35 }, uEm: { value: new THREE.Vector3() }, uLit: { value: 1 }, uAir: { value: 0 },
    uScanY: { value: 2 }, uScanA: { value: 0 },
  };
  const leafMat = new THREE.ShaderMaterial({ uniforms: leafU, vertexShader: LEAF_VERT, fragmentShader: LEAF_FRAG, side: THREE.DoubleSide });
  leafMat.shadowSide = THREE.DoubleSide;
  const leaf = new THREE.Group();
  for (const [th, r] of LEAFLETS) {
    const m = new THREE.Mesh(leafletGeometry(th, r), leafMat);
    m.castShadow = true;
    leaf.add(m);
  }
  // the petiole (stalk) the leaflets grow from
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2f5a17, roughness: .55 });
  const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, .02, 0), new THREE.Vector3(.015, -.45, .07), new THREE.Vector3(.04, -.95, .16)]), 40, .013, 10, false), stemMat);
  stem.castShadow = true;
  leaf.add(stem);
  leaf.scale.setScalar(L0);
  leaf.position.y = -LEAF_CY;
  sway.add(leaf);

  /* --- soft glow behind, centred on the leaf's heart --- */
  const glowU = { uC: { value: new THREE.Vector3() }, uG: { value: .5 } };
  const glowMatFn = () => new THREE.ShaderMaterial({
    uniforms: glowU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uG; varying vec2 vUv;
      void main(){ float d = length(vUv * 2. - 1.); float a = pow(max(0., 1. - d), 2.6) * uG; gl_FragColor = vec4(uC * a, a); }`,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), glowMatFn());
  glow.position.z = -1.2; glow.renderOrder = -1;
  root.add(glow);
  // a tight hot spot at the heart
  const heartU = { uC: { value: new THREE.Vector3(.9, 1, .6) }, uG: { value: 1 } };
  const heart = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.ShaderMaterial({
    uniforms: heartU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uG; varying vec2 vUv;
      void main(){ float d = length(vUv * 2. - 1.); float a = pow(max(0., 1. - d), 5.) * uG; gl_FragColor = vec4(uC * a, a); }`,
  }));
  heart.position.set(0, -LEAF_CY, .1);
  root.add(heart);

  /* --- Space Elevator: light beam rising from the top blade --- */
  const beamU = { uO: { value: 0 }, uTime: { value: 0 } };
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(.16, 9), new THREE.ShaderMaterial({
    uniforms: beamU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uO, uTime; varying vec2 vUv;
      void main(){ float x = 1. - abs(vUv.x * 2. - 1.); float core = pow(x, 6.); float fade = smoothstep(1., .05, vUv.y);
        float pod = smoothstep(.03, 0., abs(vUv.y - fract(uTime * .12))) * pow(x, 2.);
        vec3 c = vec3(.75, 1., .45) * (core * fade + pod * 2.); gl_FragColor = vec4(c * uO, (core * fade + pod) * uO); }`,
  }));
  beam.position.set(0, L0 - LEAF_CY + 4.5, -.05);
  root.add(beam);

  /* --- Asteroid Belt: particle ring --- */
  const N = 2400, pos = new Float32Array(N * 3), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.35 + Math.pow(Math.random(), 1.6) * .85;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (Math.random() - .5) * .06; pos[i * 3 + 2] = Math.sin(a) * r;
    sz[i] = Math.random();
  }
  const beltGeo = new THREE.BufferGeometry();
  beltGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  beltGeo.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const beltU = { uO: { value: 0 }, uPx: { value: 1 } };
  const belt = new THREE.Points(beltGeo, new THREE.ShaderMaterial({
    uniforms: beltU, transparent: true, depthWrite: false,
    vertexShader: `attribute float aS; uniform float uPx; varying float vS;
      void main(){ vS = aS; vec4 mv = modelViewMatrix * vec4(position,1.); gl_PointSize = (1. + aS * 3.5) * uPx * (10. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uO; varying float vS;
      void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; vec3 c = mix(vec3(.55,.5,.45), vec3(.85,.82,1.), vS);
        gl_FragColor = vec4(c, (1. - d * 1.6) * uO); }`,
  }));
  const beltTilt = new THREE.Group(); beltTilt.rotation.set(.42, 0, .28); beltTilt.add(belt);
  root.add(beltTilt);

  /* --- Event Horizon: accretion disk --- */
  const diskU = { uO: { value: 0 }, uTime: { value: 0 } };
  const disk = new THREE.Mesh(new THREE.RingGeometry(1.05, 2.9, 160, 1), new THREE.ShaderMaterial({
    uniforms: diskU, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uO, uTime; varying vec3 vP; ${NOISE}
      void main(){ float r = length(vP.xy); float a = atan(vP.y, vP.x);
        float t = (r - 1.05) / 1.85; float heat = pow(1. - t, 2.2);
        float streak = fbm(vec3(cos(a - uTime * .25 / r) * 3., sin(a - uTime * .25 / r) * 3., r * 4.));
        vec3 c = mix(vec3(1., .35, .08), vec3(1., .93, .75), heat) * (.35 + streak);
        float al = heat * smoothstep(0., .06, t) * uO * 1.3; gl_FragColor = vec4(c * al, al); }`,
  }));
  disk.rotation.x = -Math.PI / 2 + .22;
  root.add(disk);

  /* --- 3D product pouch (Collection): puffed stand-up pouch, front + back artwork --- */
  const PW = 1.5, PH = 2.1;                          // same 300:420 ratio as the artwork
  function pouchGeo(back) {
    const g = new THREE.PlaneGeometry(PW, PH, 60, 84), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / (PW / 2), v = p.getY(i) / (PH / 2);
      const seal = 1 - sstep(.8, .9, v);              // flat crimped seal at the top
      const puff = .2 * Math.pow(Math.max(0, 1 - u * u), .5) * Math.pow(Math.max(0, 1 - v * v), .32) * seal;
      p.setZ(i, puff);
    }
    g.computeVertexNormals();
    if (back) g.rotateY(Math.PI);
    return g;
  }
  const pMatOpts = { roughness: .3, metalness: .08, clearcoat: .9, clearcoatRoughness: .22, alphaTest: .5, envMapIntensity: .9 };
  const pFront = new THREE.MeshPhysicalMaterial({ ...pMatOpts, color: 0xffffff });
  const pBack = new THREE.MeshPhysicalMaterial({ ...pMatOpts, color: 0xffffff });
  const pouchRoot = new THREE.Group(), pouchTilt = new THREE.Group();
  pouchTilt.add(new THREE.Mesh(pouchGeo(false), pFront), new THREE.Mesh(pouchGeo(true), pBack));
  pouchRoot.add(pouchTilt); scene.add(pouchRoot);
  pouchRoot.visible = false;
  let pouchTex = [], pouchIdx = -1;
  const pc = { vis: 0, x: -.3, y: 0, s: 1, ry: 0, rx: .08 };
  let pt = { ...pc, idx: 0 };

  /* --- state --- */
  const cur = { x: 0, y: 0, s: 1, ry: 0, rx: 0, z: 0 };
  let target = { x: 0, y: 0, s: 1, ry: 0, rx: 0, z: 0 }, look = LOOKS.base, introK = 0, introTarget = 0;
  const L = mixLook(LOOKS.base, LOOKS.base, 0);
  const halfH = Math.tan(15 * Math.PI / 180) * 10;
  let halfW = halfH;
  const tmpC = new THREE.Color();

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    halfW = halfH * camera.aspect;
    beltU.uPx.value = renderer.getPixelRatio() * Math.min(1.4, h / 800);
  }
  addEventListener('resize', resize); resize();

  let mx = 0, my = 0, tmx = 0, tmy = 0;
  addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; tmy = e.clientY / innerHeight - .5; });

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime, k = 1 - Math.pow(.0025, dt);
    for (const key in cur) cur[key] += (target[key] - cur[key]) * k;
    introK += (introTarget - introK) * (1 - Math.pow(.03, dt));
    for (const key in L) {
      if (Array.isArray(L[key])) L[key].forEach((v, i) => { L[key][i] = v + (look[key][i] - v) * k; });
      else L[key] += (look[key] - L[key]) * k;
    }
    mx += (tmx - mx) * .04; my += (tmy - my) * .04;

    // desk fades in with the intro and out as you scroll away from the hero
    deskK += (deskTarget * introK - deskK) * (1 - Math.pow(.004, dt));
    desk.visible = deskK > .005;
    for (const m of deskMats) m.opacity = deskK;
    // how "airborne" the leaf is: 0 = lying flat on the mat, 1 = floating free
    const air = Math.min(1, Math.max(0, 1 - deskK + cur.z * .8));

    // intro: the leaf drops onto the mat, turning as it lands
    const ik = 1 - Math.pow(1 - introK, 3);
    const s = cur.s * L.size * Math.min(1, ik * 1.4 + .0001);
    root.position.set(cur.x * halfW, cur.y * halfH, cur.z + (1 - ik) * 6);
    root.scale.setScalar(Math.max(s, .0001));
    tilt.rotation.set(cur.rx + my * .22 * air, cur.ry + mx * .3 * air, (1 - ik) * 1.4);
    sway.rotation.set(Math.sin(t * .5) * .05 * air, Math.sin(t * .35) * .1 * air, Math.sin(t * .27) * .03 * air);
    sway.position.y = Math.sin(t * .6) * .04 * air;
    // camera drifts with the pointer for a little parallax over the desk
    camera.position.set(mx * .35, -my * .25, 10); camera.lookAt(0, 0, 0);

    // leaf look: dark top surface, light glowing through the blade once it's off the desk, bright serrated rim
    const c = L.col, airy = 1 - deskK;
    leafU.uBase0.value.set(c[0] * .17, c[1] * .17, c[2] * .17);
    leafU.uBase1.value.set(c[0] * .36, c[1] * .36, c[2] * .36);
    const tk = .85 * airy * (1 - L.metal * .55);   // light through the blade (less for metallic looks)
    leafU.uTrans.value.set(c[0] * tk, c[1] * tk, c[2] * tk);
    leafU.uEdge.value.set(L.rimC[0], L.rimC[1], L.rimC[2]).multiplyScalar(.25 + .75 * airy);
    leafU.uSpec.value = .35 + L.metal * 1.1;
    leafU.uEm.value.fromArray(L.em);
    leafU.uAir.value = airy;
    leafU.uLit.value = 1.25 + deskK * .35;          // daylight on the desk, moodier in space
    const ph = (t / 7) % 1;                          // lab scan line sweeping down every 7s (only in space)
    leafU.uScanY.value = 1.12 + (-.6 - 1.12) * Math.min(1, ph / .55);
    leafU.uScanA.value = (ph < .5 ? 1 : Math.max(0, 1 - (ph - .5) / .1)) * airy * L.scan * .6;
    rim.color.setRGB(...L.rimC);
    heartU.uC.value.fromArray(L.rimC); heartU.uG.value = .55 * L.core;
    glowU.uC.value.fromArray(L.glowC); glowU.uG.value = L.glow * (1 - deskK * .75);
    heartU.uG.value *= (1 - deskK * .5);
    glow.scale.setScalar(L.size < .5 ? .5 / L.size : 1);
    beamU.uO.value = L.beam; beamU.uTime.value = t;
    beltU.uO.value = L.belt; belt.rotation.y = t * .05;
    diskU.uO.value = L.disk; diskU.uTime.value = t;
    beam.visible = L.beam > .01; belt.visible = L.belt > .01; disk.visible = L.disk > .01;

    // product pouch: same damped, scroll-scrubbed motion as the leaf
    for (const key in pc) pc[key] += (pt[key] - pc[key]) * k;
    pouchRoot.visible = pc.vis > .01 && pouchTex.length > 0;
    if (pouchRoot.visible) {
      if (pt.idx !== pouchIdx && pouchTex[pt.idx]) {
        pouchIdx = pt.idx;
        pFront.map = pouchTex[pouchIdx].front; pBack.map = pouchTex[pouchIdx].back;
        pFront.needsUpdate = pBack.needsUpdate = true;
      }
      const ev = 1 - Math.pow(1 - pc.vis, 3);
      pouchRoot.position.set(pc.x * halfW, pc.y * halfH - (1 - ev) * 2.4, (1 - ev) * -2);
      pouchRoot.scale.setScalar(pc.s * (.6 + .4 * ev));
      pouchTilt.rotation.set(pc.rx + Math.sin(t * .6) * .04 + my * .15, pc.ry + Math.sin(t * .45) * .08 + mx * .25, Math.sin(t * .35) * .03);
      pouchTilt.position.y = Math.sin(t * .8) * .05;
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    hasTarget: false,
    setTarget(pose, a, b, m) {
      this.hasTarget = true;
      target = pose;
      look = mixLook(LOOKS[a] || LOOKS.base, LOOKS[b] || LOOKS.base, m);
    },
    intro() { introTarget = 1; },
    setDesk(v) { deskTarget = v; },
    // canvases → textures, one {front, back} per product
    setPouchTextures(list) {
      pouchTex = list.map(({ front, back }) => {
        const mk = cv => { const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; };
        return { front: mk(front), back: mk(back) };
      });
    },
    // { vis 0..1, x, y, s, ry, rx, idx }
    setPouch(p) { pt = { ...pt, ...p }; },
    debug: () => ({ cur: { ...cur }, target: { ...target } }),
    // screen-space positions of the 7 blade tips (for the feature callouts)
    tips() {
      root.updateMatrixWorld(true);
      return LEAF_TIPS.map(tip => {
        const v = tip.clone().applyMatrix4(leaf.matrixWorld).project(camera);
        return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight];
      });
    },
  };
}
