import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Lightweight FileReader polyfill for Three.js GLTFExporter in Node.js
if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          this.result = buf;
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
          if (typeof this.onload === 'function') this.onload({ target: this });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
    readAsDataURL(blob) {
      blob
        .arrayBuffer()
        .then((buf) => {
          const base64 = Buffer.from(buf).toString('base64');
          this.result = `data:${blob.type || 'application/octet-stream'};base64,${base64}`;
          if (typeof this.onloadend === 'function') this.onloadend({ target: this });
          if (typeof this.onload === 'function') this.onload({ target: this });
        })
        .catch((err) => {
          if (typeof this.onerror === 'function') this.onerror(err);
        });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/models');
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------------------
// 1. SCULPTED FLORIST BOUQUET WRAP (Burgundy inner + Pink outer + Satin Bow)
// ---------------------------------------------------------------------------
function createBouquetWrap() {
  const wrapGroup = new THREE.Group();
  wrapGroup.name = 'bouquet_wrap';

  // A. Outer Dusty-Pink Pinched Hourglass Paper Wrapper (flared top, pinched waist, pleated bottom skirt)
  const radSegs = 56;
  const hSegs = 28;
  const pos = [];
  const col = [];
  const uvs = [];
  const idx = [];

  const cPinkDark = new THREE.Color(0xa64268);
  const cPinkMid = new THREE.Color(0xcf5f88);
  const cPinkLight = new THREE.Color(0xe684a8);
  const tmpC = new THREE.Color();

  for (let iy = 0; iy <= hSegs; iy++) {
    const v = iy / hSegs; // 0 = bottom skirt (-0.55), 1 = upper rim (2.05)
    const y = -0.55 + v * 2.60;

    // Hourglass profile pinched at v = 0.46 (y ≈ 0.65)
    let rBase;
    if (v < 0.46) {
      const t = v / 0.46; // 0 bottom -> 1 waist
      rBase = THREE.MathUtils.lerp(0.86, 0.30, Math.pow(t, 0.85));
    } else {
      const t = (v - 0.46) / 0.54; // 0 waist -> 1 upper flare
      rBase = THREE.MathUtils.lerp(0.30, 1.52, Math.pow(t, 0.92));
    }

    for (let ix = 0; ix <= radSegs; ix++) {
      const u = ix / radSegs;
      const theta = u * Math.PI * 2;

      // Natural florist paper pleats (stronger away from pinched waist)
      const waistDist = Math.abs(v - 0.46) / 0.54;
      const pleat =
        (Math.sin(theta * 7 + 0.4) * 0.085 + Math.cos(theta * 11 - 0.8) * 0.04) *
        Math.pow(waistDist, 1.15);

      // Asymmetric higher back collar (classic bouquet silhouette: taller behind flowers, dipped in front!)
      const backLift = Math.max(0, -Math.sin(theta)) * 0.42 * Math.pow(Math.max(0, v - 0.45) / 0.55, 1.4);
      const frontDip = Math.max(0, Math.sin(theta)) * 0.16 * Math.pow(Math.max(0, v - 0.55) / 0.45, 1.6);

      const r = rBase + pleat;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const yFinal = y + backLift - frontDip;

      pos.push(x, yFinal, z);
      uvs.push(u, v);

      // Soft fabric shading baked into vertex colors
      const shade = 0.5 + 0.5 * Math.sin(theta * 7 + 0.4);
      tmpC.copy(cPinkDark).lerp(cPinkMid, 0.35 + v * 0.45).lerp(cPinkLight, shade * 0.25);
      col.push(tmpC.r, tmpC.g, tmpC.b);
    }
  }

  for (let iy = 0; iy < hSegs; iy++) {
    for (let ix = 0; ix < radSegs; ix++) {
      const a = iy * (radSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radSegs + 1);
      const d = c + 1;
      idx.push(a, b, d, a, d, c);
    }
  }

  const outerGeo = new THREE.BufferGeometry();
  outerGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  outerGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  outerGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  outerGeo.setIndex(idx);
  outerGeo.computeVertexNormals();

  const outerMat = new THREE.MeshStandardMaterial({
    name: 'BouquetOuterPaperMaterial',
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const outerMesh = new THREE.Mesh(outerGeo, outerMat);
  outerMesh.name = 'bouquet_outer_paper';
  wrapGroup.add(outerMesh);

  // B. Deep Burgundy / Wine Velvet Inner Folded Collar Sheets (inspired directly by Image 2!)
  const burgundyMat = new THREE.MeshStandardMaterial({
    name: 'BouquetInnerBurgundyMaterial',
    color: 0x521526,
    emissive: 0x1a040b,
    emissiveIntensity: 0.25,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const collarConfigs = [
    { angle: -Math.PI * 0.5, arc: 1.55, yTop: 2.55, rTop: 1.44, tilt: 0.12 }, // Tall back center sheet
    { angle: -Math.PI * 0.82, arc: 1.35, yTop: 2.38, rTop: 1.42, tilt: 0.16 }, // Back-left fold
    { angle: -Math.PI * 0.18, arc: 1.35, yTop: 2.38, rTop: 1.42, tilt: 0.16 }, // Back-right fold
    { angle: Math.PI * 0.28, arc: 1.25, yTop: 1.98, rTop: 1.34, tilt: 0.26 },  // Front-right folded lip
    { angle: Math.PI * 0.72, arc: 1.25, yTop: 1.98, rTop: 1.34, tilt: 0.26 },  // Front-left folded lip
  ];

  collarConfigs.forEach((cfg, cIdx) => {
    const sU = 20;
    const sV = 14;
    const cPos = [];
    const cIdxArr = [];
    for (let iv = 0; iv <= sV; iv++) {
      const v = iv / sV; // 0 waist -> 1 folded top rim
      const y = THREE.MathUtils.lerp(0.70, cfg.yTop, v);
      const rBaseSheet = THREE.MathUtils.lerp(0.28, cfg.rTop, Math.pow(v, 0.88));
      for (let iu = 0; iu <= sU; iu++) {
        const u = iu / sU;
        const localAngle = cfg.angle + (u - 0.5) * cfg.arc;
        // Soft folded S-wave along the upper rim like folded matte florist paper
        const rimWave = Math.sin(u * Math.PI * 2.5 + cIdx) * 0.11 * Math.pow(v, 2.0);
        const rimRoll = Math.pow(Math.max(0, v - 0.75) / 0.25, 2.0) * 0.14;
        const r = rBaseSheet + rimWave + rimRoll;
        const x = Math.cos(localAngle) * r;
        const z = Math.sin(localAngle) * r;
        const yArch = y + Math.sin(u * Math.PI) * 0.16 * v - rimRoll * 0.45;
        cPos.push(x, yArch, z);
      }
    }
    for (let iv = 0; iv < sV; iv++) {
      for (let iu = 0; iu < sU; iu++) {
        const a = iv * (sU + 1) + iu;
        const b = a + 1;
        const c = a + (sU + 1);
        const d = c + 1;
        cIdxArr.push(a, b, d, a, d, c);
      }
    }
    const sheetGeo = new THREE.BufferGeometry();
    sheetGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
    sheetGeo.setIndex(cIdxArr);
    sheetGeo.computeVertexNormals();
    const sheetMesh = new THREE.Mesh(sheetGeo, burgundyMat);
    sheetMesh.name = `bouquet_burgundy_sheet_${cIdx}`;
    wrapGroup.add(sheetMesh);
  });

  // C. Pastel Satin Pink Ribbon Band, Bow & Flowing Tails (Image 2!)
  const ribbonMat = new THREE.MeshStandardMaterial({
    name: 'BouquetSatinRibbonMaterial',
    color: 0xf9b8d4,
    emissive: 0x5c1836,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });

  // Waist tie band
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 14, 42), ribbonMat);
  band.name = 'bouquet_ribbon_band';
  band.position.set(0, 0.65, 0);
  band.rotation.x = Math.PI * 0.5;
  wrapGroup.add(band);

  // Center knot in front (+Z)
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), ribbonMat);
  knot.name = 'bouquet_ribbon_knot';
  knot.scale.set(1.25, 0.9, 0.85);
  knot.position.set(0, 0.65, 0.36);
  wrapGroup.add(knot);

  // Two satin bow loops
  function createRibbonStrip(curve, width = 0.13) {
    const segs = 28;
    const pts = curve.getPoints(segs);
    const rPos = [];
    const rIdx = [];
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const up = new THREE.Vector3(0, 0, 1);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      curve.getTangent(t, tangent).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize();
      const halfW = width * 0.5 * (0.75 + 0.35 * Math.sin(t * Math.PI));
      const p = pts[i];
      rPos.push(
        p.x - side.x * halfW,
        p.y - side.y * halfW,
        p.z - side.z * halfW,
        p.x + side.x * halfW,
        p.y + side.y * halfW,
        p.z + side.z * halfW
      );
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      rIdx.push(a, b, d, a, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    geo.setIndex(rIdx);
    geo.computeVertexNormals();
    return geo;
  }

  // Left & Right Bow Loops
  [-1, 1].forEach((dir, idxLoop) => {
    const loopCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.65, 0.36),
      new THREE.Vector3(dir * 0.24, 0.80, 0.44),
      new THREE.Vector3(dir * 0.36, 0.66, 0.42),
      new THREE.Vector3(dir * 0.22, 0.54, 0.40),
      new THREE.Vector3(0, 0.64, 0.36),
    ]);
    const loopMesh = new THREE.Mesh(createRibbonStrip(loopCurve, 0.13), ribbonMat);
    loopMesh.name = `bouquet_ribbon_loop_${idxLoop}`;
    wrapGroup.add(loopMesh);
  });

  // Two flowing satin ribbon tails draping down the front skirt
  const tailLeftCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.03, 0.62, 0.38),
    new THREE.Vector3(-0.14, 0.28, 0.54),
    new THREE.Vector3(-0.20, -0.10, 0.72),
    new THREE.Vector3(-0.24, -0.52, 0.86),
  ]);
  const tailLeft = new THREE.Mesh(createRibbonStrip(tailLeftCurve, 0.14), ribbonMat);
  tailLeft.name = 'bouquet_ribbon_tail_0';
  wrapGroup.add(tailLeft);

  const tailRightCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.04, 0.62, 0.38),
    new THREE.Vector3(0.16, 0.24, 0.58),
    new THREE.Vector3(0.24, -0.18, 0.76),
    new THREE.Vector3(0.28, -0.62, 0.90),
  ]);
  const tailRight = new THREE.Mesh(createRibbonStrip(tailRightCurve, 0.15), ribbonMat);
  tailRight.name = 'bouquet_ribbon_tail_1';
  wrapGroup.add(tailRight);

  return wrapGroup;
}

// ---------------------------------------------------------------------------
// 2. SCULPTED HIGH-DETAIL PINK ROSE & ROSE BOUQUET
// ---------------------------------------------------------------------------
function createRosePetalGeometry({
  width = 0.72,
  height = 0.88,
  cupDepth = 0.22,
  lipCurl = 0.18,
  arch = 0.14,
  ruffleAmp = 0.018,
  seed = 1,
  innerFactor = 0.0,
}) {
  const segU = 24;
  const segV = 26;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const cBase = new THREE.Color().setHSL(0.945, 0.90, 0.16 + innerFactor * 0.04);
  const cMid = new THREE.Color().setHSL(0.94, 0.88, 0.40 + (1 - innerFactor) * 0.05);
  const cUpper = new THREE.Color().setHSL(0.945, 0.84, 0.58 + (1 - innerFactor) * 0.06);
  const cRim = new THREE.Color().setHSL(0.955, 0.65, 0.88);
  const tmpColor = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const wProfile = Math.sin(Math.pow(v, 0.68) * Math.PI);
    const fullness = 0.82 + 0.28 * Math.sin(v * Math.PI);

    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU;
      const u = uNorm * 2 - 1;
      const absU = Math.abs(u);

      const x = u * width * 0.5 * wProfile * fullness;
      const apexLift = Math.pow(1 - absU * absU, 1.5) * 0.045 * Math.pow(v, 2.2);
      let y = (v + apexLift) * height;

      const cupEnv = Math.sin(v * Math.PI * 0.92);
      let z = -cupDepth * (1 - u * u) * cupEnv;
      z += arch * Math.pow(v, 1.85);

      const tipEnv = Math.pow(Math.max(0, v - 0.58) / 0.42, 2.1);
      const curl = tipEnv * (0.45 + 0.55 * absU * absU) * lipCurl;
      z += curl;
      y -= curl * 0.18;

      const ruffle = Math.sin(u * 4.2 + seed * 2.7) * Math.pow(v, 2.4) * absU * ruffleAmp;
      z += ruffle;

      positions.push(x, y, z);
      uvs.push(uNorm, v);

      if (v < 0.38) {
        tmpColor.copy(cBase).lerp(cMid, v / 0.38);
      } else {
        tmpColor.copy(cMid).lerp(cUpper, (v - 0.38) / 0.62);
      }
      const rimMask = Math.pow(Math.max(absU * 0.96, v), 4.2);
      tmpColor.lerp(cRim, rimMask * 0.62);

      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createLeafGeometry(length = 0.72, width = 0.34, arch = 0.14, serration = 0.02) {
  const segU = 10;
  const segV = 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const baseWidth = Math.sin(Math.pow(v, 0.72) * Math.PI);
    const tooth = serration > 0 && v > 0.12 && v < 0.92 ? Math.sin(v * 24) * serration : 0;
    const w = Math.max(0, baseWidth + tooth) * width * 0.5;

    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU;
      const u = uNorm * 2 - 1;
      const x = u * w;
      const y = v * length;
      const vFold = Math.abs(u) * 0.045 * Math.sin(v * Math.PI);
      const droop = -arch * Math.pow(v, 1.8);
      const z = vFold + droop;

      positions.push(x, y, z);
      uvs.push(uNorm, v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSingleRose({
  id = 0,
  budMode = false,
  stemHeight = 1.9,
  stemBendX = 0.05,
  stemBendZ = 0.04,
  withLeaves = true,
} = {}) {
  const root = new THREE.Group();
  root.name = `Rose_${id}`;

  const bloomHead = new THREE.Group();
  bloomHead.name = `rose_bloom_head_${id}`;
  bloomHead.position.set(stemBendX * 0.4, stemHeight, stemBendZ * 0.4);
  root.add(bloomHead);

  const petalMat = new THREE.MeshStandardMaterial({
    name: 'RosePetalMaterial',
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const layers = budMode
    ? [
        { count: 4, radius: 0.04, yOff: 0.05, tilt: 0.08, w: 0.34, h: 0.52, cup: 0.21, curl: 0.04, arch: 0.03, inner: 1.0 },
        { count: 5, radius: 0.08, yOff: 0.02, tilt: 0.20, w: 0.44, h: 0.60, cup: 0.21, curl: 0.09, arch: 0.06, inner: 0.7 },
        { count: 6, radius: 0.12, yOff: -0.02, tilt: 0.36, w: 0.52, h: 0.66, cup: 0.18, curl: 0.14, arch: 0.09, inner: 0.35 },
      ]
    : [
        { count: 4, radius: 0.04, yOff: 0.07, tilt: 0.10, w: 0.35, h: 0.55, cup: 0.21, curl: 0.04, arch: 0.03, inner: 1.0 },
        { count: 5, radius: 0.088, yOff: 0.04, tilt: 0.24, w: 0.46, h: 0.62, cup: 0.22, curl: 0.10, arch: 0.06, inner: 0.8 },
        { count: 6, radius: 0.14, yOff: 0.01, tilt: 0.44, w: 0.58, h: 0.70, cup: 0.19, curl: 0.17, arch: 0.11, inner: 0.55 },
        { count: 7, radius: 0.19, yOff: -0.03, tilt: 0.66, w: 0.68, h: 0.76, cup: 0.16, curl: 0.24, arch: 0.16, inner: 0.28 },
        { count: 7, radius: 0.23, yOff: -0.06, tilt: 0.90, w: 0.76, h: 0.80, cup: 0.12, curl: 0.30, arch: 0.19, inner: 0.0 },
      ];

  let petalIndex = id * 11;
  layers.forEach((L, layerIdx) => {
    for (let i = 0; i < L.count; i++) {
      const seed = id * 97 + layerIdx * 31 + i * 17 + 5;
      const jitter = (seededRandom(seed) - 0.5) * 0.10;
      const angle = petalIndex * GOLDEN_ANGLE + jitter;
      const r = L.radius + (seededRandom(seed + 1) - 0.5) * 0.012;

      const geo = createRosePetalGeometry({
        width: L.w * (0.95 + seededRandom(seed + 2) * 0.1),
        height: L.h * (0.96 + seededRandom(seed + 3) * 0.08),
        cupDepth: L.cup,
        lipCurl: L.curl,
        arch: L.arch,
        ruffleAmp: 0.016,
        seed,
        innerFactor: L.inner,
      });

      const pivot = new THREE.Group();
      pivot.name = `rose_petal_R${id}_L${layerIdx}_${i}`;
      pivot.position.set(Math.cos(angle) * r, L.yOff, Math.sin(angle) * r);
      pivot.rotation.order = 'YXZ';
      pivot.rotation.y = -angle + Math.PI * 0.5;
      pivot.rotation.x = L.tilt + (seededRandom(seed + 4) - 0.5) * 0.05;
      pivot.rotation.z = (seededRandom(seed + 5) - 0.5) * 0.05;

      const mesh = new THREE.Mesh(geo, petalMat);
      mesh.name = `rose_petal_mesh_R${id}_L${layerIdx}_${i}`;
      pivot.add(mesh);
      bloomHead.add(pivot);
      petalIndex++;
    }
  });

  const heartMat = new THREE.MeshStandardMaterial({
    name: 'RoseHeartMaterial',
    color: 0xd9f27e,
    emissive: 0xff6b9d,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const heartMesh = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), heartMat);
  heartMesh.name = `rose_heart_core_${id}`;
  heartMesh.position.set(0, 0.20, 0);
  bloomHead.add(heartMesh);

  const stemMat = new THREE.MeshStandardMaterial({
    name: 'RoseStemMaterial',
    color: 0x1e4a28,
    roughness: 0.65,
    metalness: 0.04,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    name: 'RoseLeafMaterial',
    color: 0x245c30,
    roughness: 0.5,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const receptacle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), stemMat);
  receptacle.scale.set(1.0, 1.35, 1.0);
  receptacle.position.set(0, -0.20, 0);
  bloomHead.add(receptacle);

  const sepalGeo = createLeafGeometry(0.46, 0.15, 0.24, 0.008);
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3 + id;
    const sepalPivot = new THREE.Group();
    sepalPivot.position.set(Math.cos(angle) * 0.12, -0.16, Math.sin(angle) * 0.12);
    sepalPivot.rotation.order = 'YXZ';
    sepalPivot.rotation.y = -angle + Math.PI * 0.5;
    sepalPivot.rotation.x = budMode ? 0.65 : 1.7;
    sepalPivot.add(new THREE.Mesh(sepalGeo, leafMat));
    bloomHead.add(sepalPivot);
  }

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(stemBendX * 0.4, stemHeight - 0.2, stemBendZ * 0.4),
    new THREE.Vector3(stemBendX * 0.8, stemHeight * 0.6, stemBendZ * 0.7),
    new THREE.Vector3(0, 0.5, 0),
  ]);
  const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 18, 0.038, 8, false), stemMat);
  root.add(stemMesh);

  if (withLeaves) {
    const leafGeoMain = createLeafGeometry(0.56, 0.28, 0.12, 0.016);
    const lPivot = new THREE.Group();
    lPivot.position.set(stemBendX * 0.4, stemHeight - 0.28, stemBendZ * 0.4);
    lPivot.rotation.order = 'YXZ';
    lPivot.rotation.y = id * 1.45 + 0.6;
    lPivot.rotation.x = 0.85;
    const lMesh = new THREE.Mesh(leafGeoMain, leafMat);
    lMesh.name = `rose_leaf_mesh_${id}`;
    lPivot.add(lMesh);
    root.add(lPivot);
  }

  return root;
}

function buildRoseBouquet() {
  const bouquet = new THREE.Group();
  bouquet.name = 'PinkRoseBouquet';

  // Sculpted burgundy + pink florist paper wrap & satin ribbon
  bouquet.add(createBouquetWrap());

  // 5 Lush Pink Roses nestled gracefully inside the burgundy collar (leaving space on the right for the Sunflower in Full View!)
  const rosesGroup = new THREE.Group();
  rosesGroup.name = 'bouquet_roses_group';
  bouquet.add(rosesGroup);

  const configs = [
    // Center-top hero rose
    { id: 0, budMode: false, pos: [-0.08, 0.35, -0.05], rot: [0.36, 0.08, 0.05], scale: 0.96, stemHeight: 1.95, bendX: -0.04, bendZ: 0.02 },
    // Left lush rose
    { id: 1, budMode: false, pos: [-0.46, 0.12, 0.18], rot: [0.54, 0.38, 0.34], scale: 0.92, stemHeight: 1.85, bendX: -0.14, bendZ: 0.08 },
    // Front-center lush rose
    { id: 2, budMode: false, pos: [0.02, -0.02, 0.34], rot: [0.62, -0.08, -0.06], scale: 0.90, stemHeight: 1.72, bendX: 0.02, bendZ: 0.12 },
    // Upper-left romantic bud
    { id: 3, budMode: true, pos: [-0.36, 0.38, -0.22], rot: [0.22, 0.32, 0.24], scale: 0.85, stemHeight: 2.15, bendX: -0.12, bendZ: -0.08 },
    // Right-front rosy bud (tucks smoothly beside sunflower in full view)
    { id: 4, budMode: true, pos: [0.44, 0.06, 0.28], rot: [0.58, -0.42, -0.34], scale: 0.82, stemHeight: 1.75, bendX: 0.12, bendZ: 0.08 },
  ];

  configs.forEach((cfg) => {
    const rose = buildSingleRose({
      id: cfg.id,
      budMode: cfg.budMode,
      stemHeight: cfg.stemHeight,
      stemBendX: cfg.bendX,
      stemBendZ: cfg.bendZ,
      withLeaves: true,
    });
    rose.position.set(...cfg.pos);
    rose.rotation.set(...cfg.rot);
    rose.scale.setScalar(cfg.scale);
    rosesGroup.add(rose);
  });

  // Extra emerald foliage peeking around the burgundy paper rim (just like Image 2!)
  const leafMat = new THREE.MeshStandardMaterial({
    name: 'BouquetFoliageMaterial',
    color: 0x1d5227,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const rimLeafGeo = createLeafGeometry(0.68, 0.30, 0.16, 0.015);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.2;
    const leaf = new THREE.Mesh(rimLeafGeo, leafMat);
    leaf.name = `bouquet_rim_leaf_${i}`;
    leaf.position.set(Math.cos(ang) * 0.72, 1.85 + (i % 2) * 0.14, Math.sin(ang) * 0.62);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -ang + Math.PI * 0.5;
    leaf.rotation.x = 0.65 + (i % 3) * 0.15;
    bouquet.add(leaf);
  }

  return bouquet;
}

// ---------------------------------------------------------------------------
// 3. SUNFLOWER (Luledielli)
// ---------------------------------------------------------------------------
function createSunflowerPetalGeometry({ length = 1.05, width = 0.31, droop = 0.20, seed = 1 }) {
  const segU = 12;
  const segV = 18;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const cBase = new THREE.Color(0xd9730d);
  const cMid = new THREE.Color(0xffbe0b);
  const cTip = new THREE.Color(0xffe966);
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const wProfile = Math.sin(Math.pow(v, 0.65) * Math.PI);
    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU;
      const u = uNorm * 2 - 1;
      const x = u * width * 0.5 * wProfile;
      const y = v * length;
      const ridge = (1 - Math.abs(u)) * 0.042 * Math.sin(v * Math.PI);
      const wave = Math.sin(v * Math.PI * 1.3 + seed) * 0.035 * v;
      const z = ridge - droop * Math.pow(v, 2.0) + wave;

      positions.push(x, y, z);
      uvs.push(uNorm, v);

      if (v < 0.3) {
        tmp.copy(cBase).lerp(cMid, v / 0.3);
      } else {
        tmp.copy(cMid).lerp(cTip, (v - 0.3) / 0.7);
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSunflower() {
  const root = new THREE.Group();
  root.name = 'Sunflower';

  const head = new THREE.Group();
  head.name = 'sunflower_head';
  head.position.set(0, 2.35, 0);
  head.rotation.x = 0.22;
  root.add(head);

  const cushionMat = new THREE.MeshStandardMaterial({
    name: 'SunflowerDiscMaterial',
    color: 0x2b170b,
    roughness: 0.88,
    metalness: 0.05,
  });
  const cushionGeo = new THREE.SphereGeometry(0.64, 28, 18);
  cushionGeo.scale(1.0, 1.0, 0.34);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.name = 'sunflower_cushion';
  head.add(cushion);

  const seedCount = 170;
  const baseFloret = new THREE.ConeGeometry(0.04, 0.10, 5);
  baseFloret.rotateX(Math.PI * 0.5);
  const posArr = [];
  const normArr = [];
  const colArr = [];
  const idxArr = [];
  let vertOffset = 0;

  const cInnerSeed = new THREE.Color(0x2d180a);
  const cMidSeed = new THREE.Color(0x5e3413);
  const cOuterPollen = new THREE.Color(0xe09f24);
  const tmpColor = new THREE.Color();
  const mat4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const normalMat = new THREE.Matrix3();
  const vTmp = new THREE.Vector3();
  const nTmp = new THREE.Vector3();

  const bPos = baseFloret.attributes.position;
  const bNorm = baseFloret.attributes.normal;
  const bIdx = baseFloret.index;

  for (let i = 0; i < seedCount; i++) {
    const t = i / (seedCount - 1);
    const r = 0.59 * Math.sqrt(t);
    const theta = i * GOLDEN_ANGLE;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    const domeZ = Math.sqrt(Math.max(0.02, 1 - (r / 0.68) ** 2)) * 0.21;

    pos.set(x, y, domeZ);
    q.setFromEuler(new THREE.Euler(-y * 0.35, x * 0.35, theta));
    const s = 0.75 + 0.52 * t;
    scl.set(s, s, s);
    mat4.compose(pos, q, scl);
    normalMat.getNormalMatrix(mat4);

    if (t < 0.65) {
      tmpColor.copy(cInnerSeed).lerp(cMidSeed, t / 0.65);
    } else {
      tmpColor.copy(cMidSeed).lerp(cOuterPollen, (t - 0.65) / 0.35);
    }

    for (let v = 0; v < bPos.count; v++) {
      vTmp.fromBufferAttribute(bPos, v).applyMatrix4(mat4);
      nTmp.fromBufferAttribute(bNorm, v).applyMatrix3(normalMat).normalize();
      posArr.push(vTmp.x, vTmp.y, vTmp.z);
      normArr.push(nTmp.x, nTmp.y, nTmp.z);
      colArr.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
    for (let k = 0; k < bIdx.count; k++) {
      idxArr.push(bIdx.getX(k) + vertOffset);
    }
    vertOffset += bPos.count;
  }

  const floretsGeo = new THREE.BufferGeometry();
  floretsGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
  floretsGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
  floretsGeo.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
  floretsGeo.setIndex(idxArr);

  const floretsMat = new THREE.MeshStandardMaterial({
    name: 'SunflowerFloretsMaterial',
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.08,
  });
  const floretsMesh = new THREE.Mesh(floretsGeo, floretsMat);
  floretsMesh.name = 'sunflower_florets';
  head.add(floretsMesh);

  const petalMat = new THREE.MeshStandardMaterial({
    name: 'SunflowerPetalMaterial',
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const rings = [
    { count: 22, r: 0.58, zOff: 0.04, len: 0.98, wid: 0.29, droop: 0.15, tiltZ: 0.18, phase: 0 },
    { count: 22, r: 0.61, zOff: -0.05, len: 1.12, wid: 0.33, droop: 0.26, tiltZ: -0.08, phase: Math.PI / 22 },
  ];

  rings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const seed = rIdx * 50 + i * 13 + 7;
      const angle = (i / ring.count) * Math.PI * 2 + ring.phase;
      const geo = createSunflowerPetalGeometry({
        length: ring.len * (0.93 + seededRandom(seed) * 0.14),
        width: ring.wid * (0.94 + seededRandom(seed + 1) * 0.12),
        droop: ring.droop + (seededRandom(seed + 2) - 0.5) * 0.08,
        seed,
      });

      const pivot = new THREE.Group();
      pivot.name = `sunflower_petal_R${rIdx}_${i}`;
      pivot.position.set(Math.cos(angle) * ring.r, Math.sin(angle) * ring.r, ring.zOff);
      pivot.rotation.order = 'ZYX';
      pivot.rotation.z = angle - Math.PI * 0.5;
      pivot.rotation.x = ring.tiltZ + (seededRandom(seed + 3) - 0.5) * 0.09;

      pivot.add(new THREE.Mesh(geo, petalMat));
      head.add(pivot);
    }
  });

  const stemMat = new THREE.MeshStandardMaterial({
    name: 'SunflowerStemMaterial',
    color: 0x2f5e2c,
    roughness: 0.7,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    name: 'SunflowerLeafMaterial',
    color: 0x346b2f,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });

  const bractGeo = createLeafGeometry(0.50, 0.22, 0.24, 0);
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    const bract = new THREE.Mesh(bractGeo, leafMat);
    bract.position.set(Math.cos(angle) * 0.52, Math.sin(angle) * 0.52, -0.14);
    bract.rotation.order = 'ZYX';
    bract.rotation.z = angle - Math.PI * 0.5;
    bract.rotation.x = -0.55;
    head.add(bract);
  }

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.28, -0.14),
    new THREE.Vector3(0.05, 1.65, -0.20),
    new THREE.Vector3(-0.05, 0.80, -0.10),
    new THREE.Vector3(0, 0, 0),
  ]);
  const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 26, 0.082, 10, false), stemMat);
  stemMesh.name = 'sunflower_stem';
  root.add(stemMesh);

  const bigLeafGeo = createLeafGeometry(1.08, 0.78, 0.34, 0.015);
  const leafCfgs = [
    { t: 0.38, yaw: -1.1, pitch: 1.05, scale: 0.96 },
    { t: 0.64, yaw: 1.8, pitch: 1.15, scale: 0.84 },
  ];
  leafCfgs.forEach((cfg, idx) => {
    const grp = new THREE.Group();
    grp.name = `sunflower_leaf_${idx}`;
    grp.position.copy(stemCurve.getPoint(cfg.t));
    grp.rotation.order = 'YXZ';
    grp.rotation.y = cfg.yaw;
    grp.rotation.x = cfg.pitch;
    grp.scale.setScalar(cfg.scale);
    grp.add(new THREE.Mesh(bigLeafGeo, leafMat));
    root.add(grp);
  });

  return root;
}

// ---------------------------------------------------------------------------
// 4. SUN (Dielli)
// ---------------------------------------------------------------------------
function createSunRayGeometry(length = 1.12, baseWidth = 0.26, waveAmp = 0.13, seed = 1) {
  const segU = 6;
  const segV = 18;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  const cBase = new THREE.Color(0xfff4b8);
  const cMid = new THREE.Color(0xffaa1d);
  const cTip = new THREE.Color(0xff5e1a);
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    const w = baseWidth * Math.pow(1 - v, 0.85) * (0.4 + 0.6 * Math.sin(Math.min(v * 3, 1) * Math.PI * 0.5));
    const sway = Math.sin(v * Math.PI * 1.6 + seed) * waveAmp * Math.pow(v, 1.2);

    for (let iu = 0; iu <= segU; iu++) {
      const uNorm = iu / segU;
      const u = uNorm * 2 - 1;
      const x = u * w + sway;
      const y = v * length;
      const thickness = (1 - Math.abs(u)) * 0.072 * (1 - v * 0.8);
      const z = thickness * (seed % 2 === 0 ? 1 : -1) * 0.5 + Math.cos(v * 4 + seed) * 0.04 * v;

      positions.push(x, y, z);
      uvs.push(uNorm, v);

      if (v < 0.45) {
        tmp.copy(cBase).lerp(cMid, v / 0.45);
      } else {
        tmp.copy(cMid).lerp(cTip, (v - 0.45) / 0.55);
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSun() {
  const root = new THREE.Group();
  root.name = 'Sun';

  const coreGeo = new THREE.IcosahedronGeometry(1.0, 5);
  const posAttr = coreGeo.attributes.position;
  const colArr = new Float32Array(posAttr.count * 3);
  const v = new THREE.Vector3();
  const cHot = new THREE.Color(0xfff7cc);
  const cGold = new THREE.Color(0xffb703);
  const cFlare = new THREE.Color(0xfb5607);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const dir = v.clone().normalize();
    const n1 = Math.sin(dir.x * 6.5) * Math.cos(dir.y * 6.5) * Math.sin(dir.z * 6.5);
    const n2 = Math.sin(dir.x * 13.0 + dir.y * 9.0) * 0.5;
    v.multiplyScalar(1.0 + n1 * 0.042 + n2 * 0.02);
    posAttr.setXYZ(i, v.x, v.y, v.z);

    const heat = THREE.MathUtils.clamp(0.5 + n1 * 0.5 + n2 * 0.35, 0, 1);
    if (heat > 0.55) {
      tmp.copy(cGold).lerp(cHot, (heat - 0.55) / 0.45);
    } else {
      tmp.copy(cFlare).lerp(cGold, heat / 0.55);
    }
    colArr[i * 3] = tmp.r;
    colArr[i * 3 + 1] = tmp.g;
    colArr[i * 3 + 2] = tmp.b;
  }
  coreGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  coreGeo.computeVertexNormals();

  const coreMat = new THREE.MeshStandardMaterial({
    name: 'SunCoreMaterial',
    vertexColors: true,
    emissive: 0xff9f1c,
    emissiveIntensity: 1.1,
    roughness: 0.35,
    metalness: 0.05,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.name = 'sun_core';
  root.add(coreMesh);

  const rayMat = new THREE.MeshStandardMaterial({
    name: 'SunRayMaterial',
    vertexColors: true,
    emissive: 0xff8800,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const primaryRays = new THREE.Group();
  primaryRays.name = 'sun_rays_primary';
  root.add(primaryRays);

  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const isLong = i % 2 === 0;
    const geo = createSunRayGeometry(isLong ? 1.12 : 0.80, isLong ? 0.25 : 0.20, isLong ? 0.13 : 0.09, i + 1);
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.92, Math.sin(angle) * 0.92, 0);
    pivot.rotation.z = angle - Math.PI * 0.5;
    pivot.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.18;
    pivot.add(new THREE.Mesh(geo, rayMat));
    primaryRays.add(pivot);
  }

  const secondaryRays = new THREE.Group();
  secondaryRays.name = 'sun_rays_secondary';
  root.add(secondaryRays);

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const geo = createSunRayGeometry(0.72, 0.19, 0.08, i + 20);
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.93, Math.sin(angle) * 0.93, i % 2 === 0 ? 0.15 : -0.15);
    pivot.rotation.order = 'ZYX';
    pivot.rotation.z = angle - Math.PI * 0.5;
    pivot.rotation.x = i % 2 === 0 ? 0.42 : -0.42;
    pivot.add(new THREE.Mesh(geo, rayMat));
    secondaryRays.add(pivot);
  }

  const haloMat = new THREE.MeshStandardMaterial({
    name: 'SunHaloMaterial',
    color: 0xffdf7a,
    emissive: 0xffb703,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.6,
  });

  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.015, 12, 96), haloMat);
  halo1.name = 'sun_halo_inner';
  halo1.rotation.set(0.55, 0.35, 0);
  root.add(halo1);

  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.82, 0.010, 10, 96), haloMat);
  halo2.name = 'sun_halo_outer';
  halo2.rotation.set(-0.65, -0.4, 0.2);
  root.add(halo2);

  return root;
}

// ---------------------------------------------------------------------------
// Export Helper
// ---------------------------------------------------------------------------
function exportToGLB(object3D, outPath) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      object3D,
      async (result) => {
        try {
          const buffer = Buffer.from(result);
          await fs.writeFile(outPath, buffer);
          resolve(buffer.byteLength);
        } catch (err) {
          reject(err);
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

  const models = [
    { name: 'pink-rose-bouquet.glb', builder: buildRoseBouquet },
    { name: 'sunflower.glb', builder: buildSunflower },
    { name: 'sun.glb', builder: buildSun },
  ];

  for (const m of models) {
    const sceneObj = m.builder();
    const outPath = path.join(OUT_DIR, m.name);
    const bytes = await exportToGLB(sceneObj, outPath);
    console.log(`Generated ${m.name} (${(bytes / 1024).toFixed(1)} KB) -> ${outPath}`);
  }
}

main().catch((err) => {
  console.error('Failed to generate GLB models:', err);
  process.exit(1);
});
