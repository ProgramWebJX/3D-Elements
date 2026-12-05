import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// ---------------------------------------------------------------------------
// Scene, Camera, Renderer & Post-Processing
// ---------------------------------------------------------------------------
const canvas = document.getElementById('scene-canvas');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030207);
scene.fog = new THREE.FogExp2(0x030207, 0.032);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.35, 10.5);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.maxDistance = 22;
controls.minDistance = 2.2;
controls.enablePan = false;
controls.target.set(0, 0.9, 0);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.42,
  0.55,
  0.68
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------------------
// Procedural Art Textures
// ---------------------------------------------------------------------------
function createRosePetalTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, size, 0, 0);
  grad.addColorStop(0.0, '#8c3d5c');
  grad.addColorStop(0.35, '#d682a8');
  grad.addColorStop(0.82, '#f7c8df');
  grad.addColorStop(1.0, '#ffffff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(95, 8, 42, 0.16)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 22; i++) {
    const xEnd = (i / 21) * size;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.quadraticCurveTo(size * 0.5 + (xEnd - size * 0.5) * 0.52, size * 0.45, xEnd, 0);
    ctx.stroke();
  }

  let seed = 77;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = (0.12 + rand() * 0.78) * size;
    const distFromCenter = Math.abs(x / size - 0.5) * 2;
    if (rand() < distFromCenter * 0.45) continue;
    const r = 1.1 + rand() * 3.2;
    ctx.fillStyle = `rgba(68, 2, 26, ${0.28 + rand() * 0.42})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.72, r * 1.45, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const rimGrad = ctx.createRadialGradient(size * 0.5, size * 0.56, size * 0.25, size * 0.5, size * 0.5, size * 0.54);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  rimGrad.addColorStop(0.84, 'rgba(255, 225, 245, 0.22)');
  rimGrad.addColorStop(1, 'rgba(255, 248, 255, 0.65)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunflowerPetalTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fff9e6';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(180, 95, 10, 0.16)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 18; i++) {
    const x = (i / 17) * size;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRadialGlowTexture(innerColor, midColor, outerColor) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.32, midColor);
  g.addColorStop(0.7, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------------------------------------------------------------------
// Ethereal Feathery Glowing Fibers
// ---------------------------------------------------------------------------
function createEtherealFibersForMesh(mesh, options = {}) {
  const {
    baseColor = new THREE.Color(0xffb8df),
    tipColor = new THREE.Color(0xffffff),
    fiberLength = 0.088,
    strandsPerVertex = 1,
    density = 0.48,
    opacity = 0.36,
    edgeThresholdU = 0.89,
    edgeThresholdV = 0.91,
    blending = THREE.NormalBlending,
  } = options;

  const geo = mesh.geometry;
  const posAttr = geo.attributes.position;
  const normAttr = geo.attributes.normal;
  const uvAttr = geo.attributes.uv;
  if (!posAttr || !normAttr) return null;

  const linePositions = [];
  const lineColors = [];
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const outDir = new THREE.Vector3();
  const end = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    const u = uvAttr ? uvAttr.getX(i) : 0.5;
    const vCoord = uvAttr ? uvAttr.getY(i) : 0.5;
    const edgeDist = Math.abs(u - 0.5) * 2;

    const isOuterRim = edgeDist > edgeThresholdU || vCoord > edgeThresholdV;
    if (!isOuterRim) continue;

    const h = Math.sin(i * 127.1 + u * 311.7 + vCoord * 74.7) * 43758.5453;
    const r1 = h - Math.floor(h);
    if (r1 > density) continue;

    v.fromBufferAttribute(posAttr, i);
    n.fromBufferAttribute(normAttr, i).normalize();

    for (let s = 0; s < strandsPerVertex; s++) {
      const h2 = Math.sin((i + s * 23) * 269.5 + 183.3) * 43758.5453;
      const r2 = h2 - Math.floor(h2);
      const h3 = Math.sin((i + s * 41) * 419.2 + 97.1) * 43758.5453;
      const r3 = h3 - Math.floor(h3);

      const lateral = (u - 0.5) * 2.2;
      const upward = Math.max(0, vCoord - 0.25) * 1.15;
      outDir
        .set(lateral + (r2 - 0.5) * 1.0, upward + (r3 - 0.5) * 0.9, n.z * 0.65 + (r1 - 0.5) * 0.8)
        .normalize();

      const len = fiberLength * (0.5 + r2 * 0.85);
      end.copy(v).addScaledVector(outDir, len);

      linePositions.push(v.x, v.y, v.z, end.x, end.y, end.z);
      lineColors.push(baseColor.r, baseColor.g, baseColor.b, tipColor.r, tipColor.g, tipColor.b);
    }
  }

  if (linePositions.length === 0) return null;

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    blending,
    depthWrite: false,
  });

  const lines = new THREE.LineSegments(lineGeo, lineMat);
  lines.name = 'ethereal_fibers';
  mesh.add(lines);
  return lineMat;
}

// ---------------------------------------------------------------------------
// Lighting Setup
// ---------------------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x281634, 0.95);
scene.add(ambientLight);

const sunLight = new THREE.PointLight(0xffcb69, 26, 36, 1.45);
sunLight.position.set(0, 3.2, -1.0);
scene.add(sunLight);

const roseKeyLight = new THREE.PointLight(0xff70b5, 10, 16, 1.6);
roseKeyLight.position.set(-2.8, 1.8, 3.8);
scene.add(roseKeyLight);

const rimBackLight = new THREE.DirectionalLight(0xa078ff, 1.35);
rimBackLight.position.set(-3, 2.5, -5);
scene.add(rimBackLight);

const frontFill = new THREE.DirectionalLight(0xffe6f0, 0.72);
frontFill.position.set(1.2, 1.0, 6.5);
scene.add(frontFill);

// ---------------------------------------------------------------------------
// Background Ethereal Silk Threads & Floating Stardust
// ---------------------------------------------------------------------------
const bgThreadsGroup = new THREE.Group();
scene.add(bgThreadsGroup);

const bgThreadLines = [];
for (let i = 0; i < 36; i++) {
  const y = -2.2 + (i / 35) * 6.8;
  const z = -1.8 - (i % 6) * 0.45;
  const pts = [];
  const segs = 26;
  for (let j = 0; j <= segs; j++) {
    const t = j / segs;
    const x = -5.6 + t * 11.2;
    const waveY = y + Math.sin(t * Math.PI * 2.2 + i * 0.42) * 0.16;
    pts.push(new THREE.Vector3(x, waveY, z));
  }
  const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: i % 3 === 0 ? 0xffc2e4 : 0xf0e4ff,
    transparent: true,
    opacity: 0.075 + (i % 4) * 0.025,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const line = new THREE.Line(curveGeo, mat);
  line.userData = { baseY: y, phase: i * 0.31 };
  bgThreadsGroup.add(line);
  bgThreadLines.push(line);
}

const particleCount = 240;
const pPositions = new Float32Array(particleCount * 3);
const pColors = new Float32Array(particleCount * 3);
const pPhases = new Float32Array(particleCount);
const cRoseDust = new THREE.Color(0xff99cc);
const cGoldDust = new THREE.Color(0xffd670);
const cWhiteDust = new THREE.Color(0xfff0f8);

for (let i = 0; i < particleCount; i++) {
  pPositions[i * 3] = (Math.random() - 0.5) * 11;
  pPositions[i * 3 + 1] = -2.6 + Math.random() * 8.2;
  pPositions[i * 3 + 2] = (Math.random() - 0.5) * 7;
  pPhases[i] = Math.random() * Math.PI * 2;

  const pick = Math.random();
  const col = pick < 0.48 ? cRoseDust : pick < 0.82 ? cGoldDust : cWhiteDust;
  pColors[i * 3] = col.r;
  pColors[i * 3 + 1] = col.g;
  pColors[i * 3 + 2] = col.b;
}

const particleGeo = new THREE.BufferGeometry();
particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
const particleTex = createRadialGlowTexture(
  'rgba(255,255,255,1)',
  'rgba(255,220,240,0.55)',
  'rgba(255,180,220,0.08)'
);
const particleMat = new THREE.PointsMaterial({
  size: 0.1,
  map: particleTex,
  vertexColors: true,
  transparent: true,
  opacity: 0.75,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const stardust = new THREE.Points(particleGeo, particleMat);
scene.add(stardust);

// ---------------------------------------------------------------------------
// Load Real .GLB Models via GLTFLoader
// ---------------------------------------------------------------------------
const loader = new GLTFLoader();
const rosePetalTex = createRosePetalTexture();
const sunflowerPetalTex = createSunflowerPetalTexture();

const artState = {
  currentMode: 'all', // 'all' | 'rose' | 'sunflower' | 'sun'
  bouquetRoot: null,
  roseHeads: [],
  rosePetals: [],
  roseHearts: [],
  roseFiberMats: [],
  sunflowerRoot: null,
  sunflowerHead: null,
  sunflowerPetals: [],
  sunflowerFiberMats: [],
  sunRoot: null,
  sunCore: null,
  sunPrimaryRays: null,
  sunSecondaryRays: null,
  sunHaloInner: null,
  sunHaloOuter: null,
  sunGlowSprite: null,
};

function loadGLB(url) {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

async function initModels() {
  try {
    const [bouquetGltf, sunflowerGltf, sunGltf] = await Promise.all([
      loadGLB('./models/pink-rose-bouquet.glb'),
      loadGLB('./models/sunflower.glb'),
      loadGLB('./models/sun.glb'),
    ]);

    // --- 1. WRAPPED FLORIST ROSE BOUQUET ---
    const bouquet = bouquetGltf.scene;

    const enhancedRosePetalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      map: rosePetalTex,
      roughness: 0.54,
      metalness: 0.02,
      sheen: 0.7,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xff99cc),
      emissive: new THREE.Color(0x3b041c),
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });

    bouquet.traverse((child) => {
      if (child.name.startsWith('rose_bloom_head_')) {
        const roseId = parseInt(child.name.replace('rose_bloom_head_', ''), 10) || 0;
        artState.roseHeads.push({
          node: child,
          roseId,
          baseY: child.position.y,
        });
      }
      if (child.name.startsWith('rose_heart_core_')) {
        artState.roseHearts.push(child);
      }
      if (child.name.startsWith('rose_petal_R')) {
        const parts = child.name.split('_');
        const roseId = parseInt(parts[2].replace('R', ''), 10) || 0;
        const layer = parseInt(parts[3].replace('L', ''), 10) || 0;
        const idx = parseInt(parts[4], 10) || 0;
        artState.rosePetals.push({
          pivot: child,
          roseId,
          layer,
          idx,
          baseRotX: child.rotation.x,
          baseRotZ: child.rotation.z,
        });
      }
      if (child.isMesh && child.name.startsWith('rose_petal_mesh_')) {
        child.material = enhancedRosePetalMat;
        const fMat = createEtherealFibersForMesh(child, {
          baseColor: new THREE.Color(0xff99cc),
          tipColor: new THREE.Color(0xfff2fa),
          fiberLength: 0.088,
          strandsPerVertex: 1,
          density: 0.48,
          opacity: 0.36,
          edgeThresholdU: 0.89,
          edgeThresholdV: 0.91,
          blending: THREE.NormalBlending,
        });
        if (fMat) artState.roseFiberMats.push(fMat);
      }
      if (child.isMesh && (child.name.includes('leaf_mesh') || child.name.includes('rim_leaf'))) {
        const fMat = createEtherealFibersForMesh(child, {
          baseColor: new THREE.Color(0x98e89a),
          tipColor: new THREE.Color(0xe6ffe6),
          fiberLength: 0.06,
          strandsPerVertex: 1,
          density: 0.42,
          opacity: 0.25,
          edgeThresholdU: 0.88,
          edgeThresholdV: 0.90,
          blending: THREE.NormalBlending,
        });
        if (fMat) artState.roseFiberMats.push(fMat);
      }
    });

    scene.add(bouquet);
    artState.bouquetRoot = bouquet;

    // --- 2. SUNFLOWER (Nestles right inside the bouquet in Full View, or solo centered!) ---
    const sunflower = sunflowerGltf.scene;

    const enhancedSunflowerPetalMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      map: sunflowerPetalTex,
      roughness: 0.46,
      metalness: 0.04,
      sheen: 0.72,
      sheenRoughness: 0.4,
      sheenColor: new THREE.Color(0xfff099),
      emissive: new THREE.Color(0x5e3200),
      emissiveIntensity: 0.20,
      side: THREE.DoubleSide,
    });

    sunflower.traverse((child) => {
      if (child.name === 'sunflower_head') {
        artState.sunflowerHead = child;
        child.userData.baseRotX = child.rotation.x;
      }
      if (child.name.startsWith('sunflower_petal_R')) {
        const parts = child.name.split('_');
        const ring = parseInt(parts[2].replace('R', ''), 10) || 0;
        const idx = parseInt(parts[3], 10) || 0;
        artState.sunflowerPetals.push({
          pivot: child,
          ring,
          idx,
          baseRotX: child.rotation.x,
        });
        child.children.forEach((m) => {
          if (m.isMesh) {
            m.material = enhancedSunflowerPetalMat;
            const fMat = createEtherealFibersForMesh(m, {
              baseColor: new THREE.Color(0xffd659),
              tipColor: new THREE.Color(0xfffbe0),
              fiberLength: 0.085,
              strandsPerVertex: 1,
              density: 0.52,
              opacity: 0.40,
              edgeThresholdU: 0.86,
              edgeThresholdV: 0.88,
              blending: THREE.NormalBlending,
            });
            if (fMat) artState.sunflowerFiberMats.push(fMat);
          }
        });
      }
    });

    scene.add(sunflower);
    artState.sunflowerRoot = sunflower;

    // --- 3. SUN ---
    const sun = sunGltf.scene;

    sun.traverse((child) => {
      if (child.name === 'sun_core') artState.sunCore = child;
      if (child.name === 'sun_rays_primary') artState.sunPrimaryRays = child;
      if (child.name === 'sun_rays_secondary') artState.sunSecondaryRays = child;
      if (child.name === 'sun_halo_inner') artState.sunHaloInner = child;
      if (child.name === 'sun_halo_outer') artState.sunHaloOuter = child;
    });

    const sunGlowTex = createRadialGlowTexture(
      'rgba(255, 246, 195, 0.90)',
      'rgba(255, 168, 38, 0.34)',
      'rgba(255, 84, 18, 0.07)'
    );
    const sunGlowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sunGlowSprite.scale.set(5.0, 5.0, 1);
    sun.add(sunGlowSprite);
    artState.sunGlowSprite = sunGlowSprite;

    scene.add(sun);
    artState.sunRoot = sun;

    // Apply initial full-bouquet layout & responsive camera framing
    applyViewMode('all', true);

    const loaderEl = document.getElementById('loader');
    if (loaderEl) loaderEl.classList.add('hidden');
  } catch (err) {
    console.error('Error loading GLB models:', err);
    const txt = document.querySelector('.loader-text');
    if (txt) txt.textContent = 'Gabim gjatë ngarkimit.';
  }
}

initModels();

// ---------------------------------------------------------------------------
// Responsive Full-Screen Solo & Bouquet View Modes (Desktop + Phone)
// ---------------------------------------------------------------------------
let cameraTransition = null;

function getPhoneDistanceFactor() {
  const aspect = window.innerWidth / window.innerHeight;
  // On narrow portrait phones, pull camera back proportionally so subjects fit with zero cropping
  if (aspect < 0.85) {
    return THREE.MathUtils.clamp(0.95 / aspect, 1.15, 2.05);
  }
  return 1.0;
}

function getCameraPresetForMode(mode) {
  const k = getPhoneDistanceFactor();
  switch (mode) {
    case 'rose':
      return {
        pos: new THREE.Vector3(0, 1.15, 6.2 * k),
        target: new THREE.Vector3(0, 0.72, 0),
      };
    case 'sunflower':
      return {
        pos: new THREE.Vector3(0, 0.75, 5.4 * k),
        target: new THREE.Vector3(0, 0.45, 0),
      };
    case 'sun':
      return {
        pos: new THREE.Vector3(0, 0.25, 5.6 * k),
        target: new THREE.Vector3(0, 0.15, 0),
      };
    case 'all':
    default:
      return {
        pos: new THREE.Vector3(0, 1.35, 10.6 * k),
        target: new THREE.Vector3(0, 0.92, 0),
      };
  }
}

function applyViewMode(mode, instant = false) {
  artState.currentMode = mode;

  document.querySelectorAll('.dock-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.focus === mode);
  });

  const { bouquetRoot, sunflowerRoot, sunRoot } = artState;
  if (bouquetRoot && sunflowerRoot && sunRoot) {
    if (mode === 'all') {
      // Flowers together inside ONE wrapped florist bouquet + Sun shining above!
      bouquetRoot.visible = true;
      bouquetRoot.position.set(0, -1.75, 0);
      bouquetRoot.rotation.set(0, 0.06, 0);
      bouquetRoot.scale.setScalar(1.06);

      // Sunflower tucked right inside the right-upper pocket of the wrapped bouquet
      sunflowerRoot.visible = true;
      sunflowerRoot.position.set(0.76, -1.02, -0.08);
      sunflowerRoot.rotation.set(0.08, -0.16, -0.22);
      sunflowerRoot.scale.setScalar(0.76);

      // Sun glowing above the bouquet
      sunRoot.visible = true;
      sunRoot.position.set(0.05, 3.25, -1.55);
      sunRoot.scale.setScalar(0.74);

      sunLight.position.set(0.05, 3.25, -1.0);
    } else if (mode === 'rose') {
      // ONLY the Wrapped Pink Rose Bouquet full-screen centered
      bouquetRoot.visible = true;
      bouquetRoot.position.set(0, -0.85, 0);
      bouquetRoot.rotation.set(0, 0.08, 0);
      bouquetRoot.scale.setScalar(1.12);

      sunflowerRoot.visible = false;
      sunRoot.visible = false;
      sunLight.position.set(0.5, 3.5, 2.5);
    } else if (mode === 'sunflower') {
      // ONLY the Sunflower full-screen centered
      bouquetRoot.visible = false;
      sunRoot.visible = false;

      sunflowerRoot.visible = true;
      sunflowerRoot.position.set(0, -1.55, 0);
      sunflowerRoot.rotation.set(0, 0, 0);
      sunflowerRoot.scale.setScalar(1.06);
      sunLight.position.set(1.2, 2.8, 3.2);
    } else if (mode === 'sun') {
      // ONLY the Sun full-screen centered
      bouquetRoot.visible = false;
      sunflowerRoot.visible = false;

      sunRoot.visible = true;
      sunRoot.position.set(0, 0.15, 0);
      sunRoot.scale.setScalar(1.05);
      sunLight.position.set(0, 0.15, 0.5);
    }
  }

  const preset = getCameraPresetForMode(mode);
  if (instant) {
    camera.position.copy(preset.pos);
    controls.target.copy(preset.target);
    cameraTransition = null;
  } else {
    cameraTransition = {
      toPos: preset.pos.clone(),
      toTarget: preset.target.clone(),
    };
  }
}

controls.addEventListener('start', () => {
  cameraTransition = null;
});

document.querySelectorAll('.dock-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyViewMode(btn.dataset.focus));
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  // Smoothly adapt framing when rotating phone or resizing
  const preset = getCameraPresetForMode(artState.currentMode);
  cameraTransition = {
    toPos: preset.pos.clone(),
    toTarget: preset.target.clone(),
  };
});

// ---------------------------------------------------------------------------
// Animation Loop — Calm Meditative Breathing
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();
let simTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  simTime += delta;

  if (cameraTransition) {
    camera.position.lerp(cameraTransition.toPos, 0.075);
    controls.target.lerp(cameraTransition.toTarget, 0.075);
    if (
      camera.position.distanceTo(cameraTransition.toPos) < 0.02 &&
      controls.target.distanceTo(cameraTransition.toTarget) < 0.02
    ) {
      cameraTransition = null;
    }
  }

  // Calm breathing wave (~6.6s full inhale-exhale cycle)
  const breathCycle = simTime * 0.95;
  const calmBreath = 0.5 - 0.5 * Math.cos(breathCycle);

  // 1. PINK ROSE BOUQUET
  if (artState.bouquetRoot && artState.bouquetRoot.visible) {
    artState.bouquetRoot.rotation.z = Math.sin(simTime * 0.42) * 0.02;

    for (let i = 0; i < artState.roseHeads.length; i++) {
      const rh = artState.roseHeads[i];
      const b = 0.5 - 0.5 * Math.cos(breathCycle - rh.roseId * 0.45);
      rh.node.position.y = rh.baseY + b * 0.042;
    }

    for (let i = 0; i < artState.rosePetals.length; i++) {
      const p = artState.rosePetals[i];
      const wave = 0.5 - 0.5 * Math.cos(breathCycle - p.roseId * 0.42 - p.layer * 0.32 + p.idx * 0.08);
      const openAmp = 0.065 + p.layer * 0.032;
      p.pivot.rotation.x = p.baseRotX + wave * openAmp;
      p.pivot.rotation.z = p.baseRotZ + Math.sin(simTime * 0.65 + p.idx * 1.1 + p.roseId) * 0.015;
      const sc = 1 + wave * (0.018 + p.layer * 0.004);
      p.pivot.scale.setScalar(sc);
    }

    for (let i = 0; i < artState.roseHearts.length; i++) {
      const h = artState.roseHearts[i];
      if (h.material) h.material.emissiveIntensity = 0.4 + calmBreath * 0.55;
    }

    const fiberPulse = 0.28 + calmBreath * 0.16;
    for (let i = 0; i < artState.roseFiberMats.length; i++) {
      artState.roseFiberMats[i].opacity = fiberPulse;
    }
  }

  // 2. SUNFLOWER
  if (artState.sunflowerRoot && artState.sunflowerRoot.visible && artState.sunflowerHead) {
    const baseTiltZ = artState.currentMode === 'all' ? -0.22 : 0;
    artState.sunflowerRoot.rotation.z = baseTiltZ + Math.sin(simTime * 0.42 + 1.2) * 0.022;
    artState.sunflowerHead.rotation.x =
      artState.sunflowerHead.userData.baseRotX + Math.sin(breathCycle * 0.5) * 0.035;

    for (let i = 0; i < artState.sunflowerPetals.length; i++) {
      const sp = artState.sunflowerPetals[i];
      const wave = Math.sin(breathCycle - sp.idx * 0.25 + sp.ring * 0.8);
      sp.pivot.rotation.x = sp.baseRotX + wave * 0.05;
    }
  }

  // 3. SUN
  if (artState.sunRoot && artState.sunRoot.visible) {
    if (artState.sunCore) {
      artState.sunCore.rotation.y = simTime * 0.16;
      artState.sunCore.scale.setScalar(1 + calmBreath * 0.04);
    }
    if (artState.sunPrimaryRays) {
      artState.sunPrimaryRays.rotation.z = simTime * 0.12;
      artState.sunPrimaryRays.scale.setScalar(1 + calmBreath * 0.06);
    }
    if (artState.sunSecondaryRays) {
      artState.sunSecondaryRays.rotation.z = -simTime * 0.08;
      artState.sunSecondaryRays.scale.setScalar(1 + (1 - calmBreath) * 0.05);
    }
    if (artState.sunHaloInner) {
      artState.sunHaloInner.rotation.z = simTime * 0.22;
      artState.sunHaloInner.rotation.x = 0.55 + Math.sin(simTime * 0.35) * 0.12;
    }
    if (artState.sunHaloOuter) {
      artState.sunHaloOuter.rotation.z = -simTime * 0.15;
      artState.sunHaloOuter.rotation.y = -0.4 + Math.cos(simTime * 0.28) * 0.14;
    }
    if (artState.sunGlowSprite) {
      const gScale = 4.8 + calmBreath * 0.6;
      artState.sunGlowSprite.scale.set(gScale, gScale, 1);
    }
    sunLight.intensity = 23 + calmBreath * 5.5;
  }

  // 4. Background ethereal silk threads & stardust
  for (let i = 0; i < bgThreadLines.length; i++) {
    const line = bgThreadLines[i];
    line.position.y = Math.sin(simTime * 0.35 + line.userData.phase) * 0.12;
  }

  const pArr = particleGeo.attributes.position.array;
  for (let i = 0; i < particleCount; i++) {
    pArr[i * 3 + 1] += delta * 0.05;
    pArr[i * 3] += Math.sin(simTime * 0.6 + pPhases[i]) * delta * 0.03;
    if (pArr[i * 3 + 1] > 5.6) pArr[i * 3 + 1] = -2.6;
  }
  particleGeo.attributes.position.needsUpdate = true;

  controls.update();
  composer.render();
}

animate();
