import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  SNACKS, THREADS, QUALITY_COLORS, CONFETTI_COLORS, INK, PINK, FONT_EN, FONT_JA,
} from './data.js';

const BG = new THREE.Color('#e9f4f7'); // what threads fade from (between white and sky)
const FOG = new THREE.Color('#dcedf2');
const INK_C = new THREE.Color(INK);
const PINK_C = new THREE.Color(PINK);
const SPHERE_R = 16;
const NEUTRAL = '#e6dccb'; // for snacks with no colored quality

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Force layout: all-pairs repulsion, springs on threads, pull to center, damping
// ---------------------------------------------------------------------------
function createLayout() {
  const n = SNACKS.length;
  const pos = [];
  const vel = [];
  // deterministic-ish start on a sphere so every load looks similar
  for (let i = 0; i < n; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const r = 160;
    pos.push(new THREE.Vector3(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi),
    ));
    vel.push(new THREE.Vector3());
  }
  const springs = THREADS.map((t) => ({ ...t, rest: 230 - 190 * t.s }));
  const f = new THREE.Vector3();
  const d = new THREE.Vector3();
  const forces = pos.map(() => new THREE.Vector3());

  const REPULSE = 25000;
  const SPRING = 0.02;
  const CENTER = 0.01;
  const DAMP = 0.82;
  const MAX_V = 12;

  function step(strength = 1) {
    for (const v of forces) v.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        d.subVectors(pos[i], pos[j]);
        const dist2 = Math.max(d.lengthSq(), 100);
        f.copy(d).multiplyScalar(REPULSE / (dist2 * Math.sqrt(dist2)));
        forces[i].add(f);
        forces[j].sub(f);
      }
    }
    for (const s of springs) {
      d.subVectors(pos[s.b], pos[s.a]);
      const dist = Math.max(d.length(), 0.01);
      f.copy(d).multiplyScalar((SPRING * (1 + s.s) * (dist - s.rest)) / dist);
      forces[s.a].add(f);
      forces[s.b].sub(f);
    }
    for (let i = 0; i < n; i++) {
      forces[i].addScaledVector(pos[i], -CENTER);
      vel[i].addScaledVector(forces[i], strength).multiplyScalar(DAMP);
      if (vel[i].length() > MAX_V) vel[i].setLength(MAX_V);
      pos[i].add(vel[i]);
    }
  }

  return { pos, step };
}

// ---------------------------------------------------------------------------
// Label: letter + English name (Gemini), Japanese below (Kaisei Decol), white pill
// ---------------------------------------------------------------------------
function makeLabel(snack, maxAniso) {
  const S = 2; // supersample for crisp text
  const enSize = 46 * S;
  const jaSize = 30 * S;
  const padX = 26 * S;
  const padY = 14 * S;
  const gap = 4 * S;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  const enText = `${snack.letter} ${snack.en}`;
  ctx.font = `${enSize}px ${FONT_EN}`;
  const enW = ctx.measureText(enText).width;
  ctx.font = `500 ${jaSize}px ${FONT_JA}`;
  const jaW = ctx.measureText(snack.ja).width;
  const w = Math.ceil(Math.max(enW, jaW) + padX * 2);
  const h = Math.ceil(enSize * 1.05 + gap + jaSize * 1.2 + padY * 2);
  c.width = w;
  c.height = h;

  const r = Math.min(h / 2, 34 * S);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(29,42,47,0.10)';
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, r);
  ctx.fill();

  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${enSize}px ${FONT_EN}`;
  ctx.fillText(enText, w / 2, padY + enSize * 0.85);
  ctx.globalAlpha = 0.8;
  ctx.font = `500 ${jaSize}px ${FONT_JA}`;
  ctx.fillText(snack.ja, w / 2, padY + enSize * 1.05 + gap + jaSize * 0.95);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true });
  const sprite = new THREE.Sprite(mat);
  const worldH = 26; // label height in world units
  sprite.scale.set((worldH * w) / h, worldH, 1);
  sprite.center.set(0.5, 0);
  sprite.renderOrder = 2;
  sprite.userData.index = snack.index;
  return sprite;
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.6, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------------------
export function createWeb(container, { onOpen, reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0); // CSS gradient shows through
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(FOG, 380, 1100);

  const camera = new THREE.PerspectiveCamera(45, 1, 1, 4000);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfeef2, 2.4));
  const sun = new THREE.DirectionalLight(0xffffff, 0.9);
  sun.position.set(0.4, 1, 0.6);
  scene.add(sun);

  // ---- layout (pre-run so it doesn't explode on load) ----
  const layout = createLayout();
  for (let i = 0; i < 300; i++) layout.step(1);

  // ---- spheres ----
  const sphereGeo = new THREE.SphereGeometry(SPHERE_R, 40, 28);
  const nodes = SNACKS.map((snack) => {
    // first quality that has a color (Zaku zaku is only "crunchy", which has none)
    const q = snack.qualities.find((k) => QUALITY_COLORS[k]);
    const color = new THREE.Color(q ? QUALITY_COLORS[q] : NEUTRAL);
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.85, metalness: 0, emissive: color, emissiveIntensity: 0.18,
    });
    const mesh = new THREE.Mesh(sphereGeo, mat);
    mesh.userData.index = snack.index;
    const group = new THREE.Group();
    group.add(mesh);
    scene.add(group);
    return { snack, group, mesh, label: null, scale: 1 };
  });

  // ---- threads ----
  const threadGeo = new THREE.BufferGeometry();
  const tPos = new Float32Array(THREADS.length * 6);
  const tCol = new Float32Array(THREADS.length * 6);
  threadGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
  threadGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
  const threadMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, fog: true });
  const threads = new THREE.LineSegments(threadGeo, threadMat);
  threads.renderOrder = 0;
  scene.add(threads);
  const baseThreadColors = THREADS.map((t) => BG.clone().lerp(INK_C, 0.15 + 0.75 * t.s));

  function paintThreads(hovered) {
    THREADS.forEach((t, k) => {
      const c = hovered != null && (t.a === hovered || t.b === hovered) ? PINK_C : baseThreadColors[k];
      for (let v = 0; v < 2; v++) {
        tCol[k * 6 + v * 3] = c.r;
        tCol[k * 6 + v * 3 + 1] = c.g;
        tCol[k * 6 + v * 3 + 2] = c.b;
      }
    });
    threadGeo.attributes.color.needsUpdate = true;
  }
  paintThreads(null);

  // ---- confetti ----
  const CONFETTI = 360;
  const cPos = new Float32Array(CONFETTI * 3);
  const cCol = new Float32Array(CONFETTI * 3);
  const cDrift = [];
  const tmpC = new THREE.Color();
  for (let i = 0; i < CONFETTI; i++) {
    const r = 120 + Math.random() * 620;
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    cPos.set([r * s * Math.cos(th), r * u, r * s * Math.sin(th)], i * 3);
    tmpC.set(CONFETTI_COLORS[i % CONFETTI_COLORS.length]);
    cCol.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
    cDrift.push([(Math.random() - 0.5) * 0.12, -0.04 - Math.random() * 0.1, (Math.random() - 0.5) * 0.12, Math.random() * 6.28]);
  }
  const confettiGeo = new THREE.BufferGeometry();
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const confetti = new THREE.Points(confettiGeo, new THREE.PointsMaterial({
    size: 6, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, opacity: 0.95, fog: true,
  }));
  scene.add(confetti);

  // ---- camera + controls ----
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.45;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };

  let idleTimer = 0;
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    clearTimeout(idleTimer);
  });
  controls.addEventListener('end', () => {
    if (reducedMotion) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { controls.autoRotate = true; }, 4000);
  });

  function radius() {
    let r = 0;
    for (const p of layout.pos) r = Math.max(r, p.length());
    return r + 40;
  }

  function fitCamera() {
    const r = radius();
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const dist = (r / Math.sin(Math.min(vFov, hFov) / 2)) * (camera.aspect < 1 ? 0.74 : 0.85);
    camera.position.set(0, r * 0.18, dist);
    camera.lookAt(0, 0, 0);
    controls.minDistance = r * 0.5;
    controls.maxDistance = dist * 2.2;
    controls.update();
  }

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  fitCamera();
  let lastW = container.clientWidth;
  window.addEventListener('resize', () => {
    resize();
    // refit when the orientation / layout width changes a lot (phone rotation)
    if (Math.abs(container.clientWidth - lastW) > 120) fitCamera();
    lastW = container.clientWidth;
  });

  // ---- labels (called once fonts are ready) ----
  function addLabels() {
    const aniso = renderer.capabilities.getMaxAnisotropy();
    for (const node of nodes) {
      node.label = makeLabel(node.snack, aniso);
      node.label.position.set(0, SPHERE_R + 6, 0);
      node.group.add(node.label);
    }
  }

  // ---- picking ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let hovered = null;

  function pick(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const targets = [];
    for (const n of nodes) {
      targets.push(n.mesh);
      if (n.label) targets.push(n.label);
    }
    const hit = raycaster.intersectObjects(targets, false)[0];
    return hit ? hit.object.userData.index : null;
  }

  function setHover(i) {
    if (i === hovered) return;
    hovered = i;
    container.classList.toggle('hovering', i != null);
    paintThreads(i);
  }

  const el = renderer.domElement;
  let down = null;
  el.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' && !down) setHover(pick(e.clientX, e.clientY));
  });
  el.addEventListener('pointerleave', () => setHover(null));
  el.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const quick = performance.now() - down.t < 600;
    down = null;
    if (moved < 8 && quick) {
      const i = pick(e.clientX, e.clientY);
      if (i != null) {
        setHover(null);
        onOpen(i);
      }
    } else if (e.pointerType === 'mouse') {
      setHover(pick(e.clientX, e.clientY));
    }
  });
  el.addEventListener('pointercancel', () => { down = null; });

  // ---- loop ----
  let running = false;
  let raf = 0;
  let last = performance.now();
  let t = 0;
  let layoutR = radius();

  function frame() {
    raf = requestAnimationFrame(frame);
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;

    layout.step(0.25); // keep gently settling

    nodes.forEach((n, i) => {
      n.group.position.copy(layout.pos[i]);
      const target = i === hovered ? 1.22 : 1;
      n.scale += (target - n.scale) * Math.min(1, dt * 12);
      n.mesh.scale.setScalar(n.scale);
      if (n.label) n.label.position.y = SPHERE_R * n.scale + 6;
    });

    THREADS.forEach((th, k) => {
      const a = layout.pos[th.a];
      const b = layout.pos[th.b];
      tPos.set([a.x, a.y, a.z, b.x, b.y, b.z], k * 6);
    });
    threadGeo.attributes.position.needsUpdate = true;
    threadGeo.computeBoundingSphere();

    if (!reducedMotion) {
      for (let i = 0; i < CONFETTI; i++) {
        const dr = cDrift[i];
        cPos[i * 3] += dr[0] + Math.sin(t * 0.4 + dr[3]) * 0.05;
        cPos[i * 3 + 1] += dr[1];
        cPos[i * 3 + 2] += dr[2];
        if (cPos[i * 3 + 1] < -700) cPos[i * 3 + 1] = 700;
        if (Math.abs(cPos[i * 3]) > 800) cPos[i * 3] *= -0.98;
        if (Math.abs(cPos[i * 3 + 2]) > 800) cPos[i * 3 + 2] *= -0.98;
      }
      confettiGeo.attributes.position.needsUpdate = true;
    }

    // fog follows the camera so far-side snacks fade, whatever the zoom
    const camD = camera.position.length();
    scene.fog.near = Math.max(1, camD - layoutR * 0.3);
    scene.fog.far = camD + layoutR * 2.4;

    controls.update(dt);
    renderer.render(scene, camera);
  }

  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    frame();
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    setHover(null);
  }

  return { start, stop, addLabels };
}
