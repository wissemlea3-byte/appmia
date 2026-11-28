import * as THREE from 'three';
import { HotspotItem, MODEL_REFERENCE_IMAGES, ModelType } from '../data/scienceBookData';

export interface BuiltScientificModel {
  root: THREE.Group;
  partsMap: Map<string, THREE.Group>;
  update: (elapsed: number, dt: number, dissect: number, selectedPartId: string | null) => void;
  dispose: () => void;
}

interface CutoutEntry {
  texture: THREE.CanvasTexture;
  aspect: number;
  ready: boolean;
  callbacks: Array<() => void>;
}

const cutoutCache = new Map<string, CutoutEntry>();
const _tmpVec = new THREE.Vector3();

// ---------------------------------------------------------------------------
// Clean Border-Seeded Flood-Fill Alpha Cutout Extraction
// Removes dark studio backdrop cleanly while preserving internal dark anatomy
// ---------------------------------------------------------------------------
function processImageToCutoutCanvas(img: HTMLImageElement): { canvas: HTMLCanvasElement; aspect: number } {
  const maxDim = 768;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(16, Math.round(img.width * scale));
  const h = Math.max(16, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample outer perimeter median-ish background color
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  let count = 0;
  for (let x = 0; x < w; x += 4) {
    const iTop = x * 4;
    const iBot = ((h - 1) * w + x) * 4;
    bgR += data[iTop] + data[iBot];
    bgG += data[iTop + 1] + data[iBot + 1];
    bgB += data[iTop + 2] + data[iBot + 2];
    count += 2;
  }
  bgR /= count;
  bgG /= count;
  bgB /= count;

  // BFS flood fill from all 4 border edges
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBackdropPixel = (idx: number): boolean => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const dr = r - bgR;
    const dg = g - bgG;
    const db = b - bgB;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return dist < 44 && sat < 38 && lum < 96;
  };

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBackdropPixel(idx)) {
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x < w - 1) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y < h - 1) pushIfBg(x, y + 1);
  }

  // Apply crisp feathered alpha along silhouette edge
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (isBg[idx]) {
        data[p + 3] = 0;
      } else {
        // Count how many 4-neighbors are background for subtle 1px anti-aliasing
        let bgNeighbors = 0;
        if (x > 0 && isBg[idx - 1]) bgNeighbors++;
        if (x < w - 1 && isBg[idx + 1]) bgNeighbors++;
        if (y > 0 && isBg[idx - w]) bgNeighbors++;
        if (y < h - 1 && isBg[idx + w]) bgNeighbors++;
        if (bgNeighbors > 0) {
          data[p + 3] = Math.round(255 * Math.max(0.32, 1 - bgNeighbors * 0.22));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return { canvas, aspect: w / h };
}

function getOrganCutoutEntry(url: string, onReady?: () => void): CutoutEntry {
  const existing = cutoutCache.get(url);
  if (existing) {
    if (existing.ready) {
      onReady?.();
    } else if (onReady) {
      existing.callbacks.push(onReady);
    }
    return existing;
  }

  // Placeholder canvas until decoded
  const placeholder = document.createElement('canvas');
  placeholder.width = 4;
  placeholder.height = 4;
  const tex = new THREE.CanvasTexture(placeholder);
  tex.colorSpace = THREE.SRGBColorSpace;

  const entry: CutoutEntry = {
    texture: tex,
    aspect: 4 / 3,
    ready: false,
    callbacks: onReady ? [onReady] : [],
  };
  cutoutCache.set(url, entry);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const { canvas, aspect } = processImageToCutoutCanvas(img);
    entry.texture.image = canvas;
    entry.texture.needsUpdate = true;
    entry.aspect = aspect;
    entry.ready = true;
    entry.callbacks.forEach((cb) => cb());
    entry.callbacks = [];
  };
  img.src = url;

  return entry;
}

export async function preloadOrganCutoutTextures(): Promise<void> {
  const uniqueUrls = Array.from(new Set(Object.values(MODEL_REFERENCE_IMAGES)));
  await Promise.all(
    uniqueUrls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const entry = getOrganCutoutEntry(url, resolve);
          if (entry.ready) resolve();
        }),
    ),
  );
}

// ---------------------------------------------------------------------------
// Accurate Anatomical Anchor Coordinates (UV 0..1 bottom-left) for All 20 Models
// ---------------------------------------------------------------------------
interface PartAnchorSpec {
  u: number;
  v: number;
  explode: [number, number, number];
  zoom?: number;
}

const PART_ANCHORS: Record<ModelType, Record<string, PartAnchorSpec>> = {
  holistic_torso: {
    lungs: { u: 0.50, v: 0.63, explode: [-0.68, 0.32, 0.35] },
    heart: { u: 0.53, v: 0.56, explode: [0.68, 0.25, 0.48] },
    stomach: { u: 0.55, v: 0.42, explode: [0.64, -0.34, 0.38] },
    vessels: { u: 0.42, v: 0.52, explode: [-0.66, -0.25, 0.36] },
    ribcage: { u: 0.36, v: 0.65, explode: [0, 0.68, 0.28] },
  },
  cellular_atp: {
    adenine: { u: 0.30, v: 0.52, explode: [-0.72, 0.28, 0.36] },
    ribose: { u: 0.44, v: 0.48, explode: [-0.36, -0.45, 0.42] },
    p1: { u: 0.55, v: 0.56, explode: [0.22, 0.52, 0.38] },
    p2: { u: 0.64, v: 0.44, explode: [0.48, -0.42, 0.42] },
    p3: { u: 0.74, v: 0.55, explode: [0.76, 0.26, 0.48] },
  },
  digestive_tract: {
    mouth: { u: 0.49, v: 0.87, explode: [-0.58, 0.48, 0.34] },
    esophagus: { u: 0.51, v: 0.68, explode: [0.58, 0.34, 0.36] },
    stomach: { u: 0.55, v: 0.47, explode: [0.66, 0.02, 0.42] },
    small_int: { u: 0.49, v: 0.30, explode: [-0.62, -0.22, 0.44] },
    large_int: { u: 0.42, v: 0.27, explode: [0.58, -0.44, 0.36] },
  },
  esophagus_bolus: {
    outer_muscle: { u: 0.51, v: 0.72, explode: [-0.62, 0.38, 0.36] },
    mucosa: { u: 0.51, v: 0.63, explode: [0.62, 0.28, 0.38] },
    bolus: { u: 0.51, v: 0.67, explode: [0, 0.12, 0.58] },
    sphincter: { u: 0.53, v: 0.53, explode: [0.55, -0.35, 0.40] },
  },
  intestinal_villi: {
    epithelium: { u: 0.50, v: 0.80, explode: [0, 0.62, 0.35] },
    arteriole: { u: 0.45, v: 0.50, explode: [-0.66, 0.14, 0.42] },
    venule: { u: 0.55, v: 0.50, explode: [0.66, 0.14, 0.42] },
    lacteal: { u: 0.50, v: 0.56, explode: [0, -0.15, 0.56] },
    nutrients: { u: 0.36, v: 0.36, explode: [-0.58, -0.44, 0.44] },
  },
  healthy_nutrition: {
    glucose: { u: 0.28, v: 0.56, explode: [-0.66, 0.36, 0.40] },
    protein: { u: 0.62, v: 0.66, explode: [0.64, 0.38, 0.38] },
    lipid: { u: 0.50, v: 0.52, explode: [-0.55, -0.38, 0.44] },
    vitamins: { u: 0.66, v: 0.36, explode: [0.62, -0.38, 0.42] },
  },
  liver_pancreas: {
    liver: { u: 0.58, v: 0.70, explode: [0.62, 0.44, 0.36] },
    gallbladder: { u: 0.50, v: 0.52, explode: [-0.42, 0.35, 0.52] },
    pancreas: { u: 0.68, v: 0.36, explode: [0.68, -0.34, 0.44] },
    duodenum: { u: 0.50, v: 0.34, explode: [-0.25, -0.54, 0.44] },
    stomach_ref: { u: 0.25, v: 0.56, explode: [-0.72, 0.15, 0.34] },
  },
  oral_cavity: {
    upper_teeth: { u: 0.44, v: 0.68, explode: [-0.45, 0.56, 0.38] },
    lower_jaw: { u: 0.44, v: 0.33, explode: [-0.45, -0.52, 0.38] },
    tongue: { u: 0.46, v: 0.52, explode: [0.15, 0.08, 0.60] },
    salivary: { u: 0.56, v: 0.28, explode: [0.68, -0.28, 0.42] },
  },
  stomach_cross: {
    outer_wall: { u: 0.16, v: 0.56, explode: [-0.68, 0.32, 0.34] },
    rugae: { u: 0.26, v: 0.56, explode: [0.18, 0.48, 0.52] },
    acid_pool: { u: 0.26, v: 0.38, explode: [-0.45, -0.45, 0.48] },
    pylorus: { u: 0.44, v: 0.39, explode: [0.64, -0.25, 0.42] },
  },
  small_intestine: {
    jejunum: { u: 0.46, v: 0.58, explode: [-0.62, 0.32, 0.42] },
    ileum: { u: 0.56, v: 0.36, explode: [0.62, -0.34, 0.42] },
    mesentery: { u: 0.52, v: 0.48, explode: [0, 0.42, 0.54] },
    enzymes: { u: 0.38, v: 0.48, explode: [-0.58, -0.36, 0.44] },
  },
  large_intestine: {
    ascending: { u: 0.24, v: 0.52, explode: [-0.70, -0.10, 0.38] },
    transverse: { u: 0.50, v: 0.74, explode: [0, 0.58, 0.40] },
    descending: { u: 0.76, v: 0.48, explode: [0.70, -0.10, 0.38] },
    water_drops: { u: 0.72, v: 0.24, explode: [0.56, -0.48, 0.46] },
  },
  circulatory_system: {
    arterial_tree: { u: 0.54, v: 0.32, explode: [0.66, -0.26, 0.38] },
    venous_tree: { u: 0.45, v: 0.34, explode: [-0.66, -0.24, 0.38] },
    core_heart: { u: 0.51, v: 0.54, explode: [0, 0.14, 0.58] },
    silhouette: { u: 0.50, v: 0.76, explode: [0, 0.62, 0.30] },
  },
  heart_pump: {
    left_ventricle: { u: 0.54, v: 0.38, explode: [0.64, -0.28, 0.46] },
    right_ventricle: { u: 0.43, v: 0.42, explode: [-0.64, -0.24, 0.44] },
    atria: { u: 0.35, v: 0.58, explode: [-0.62, 0.32, 0.38] },
    aorta: { u: 0.46, v: 0.78, explode: [0, 0.64, 0.36] },
    valves: { u: 0.62, v: 0.54, explode: [0.66, 0.28, 0.48] },
  },
  red_blood_cells: {
    rbc_cluster: { u: 0.32, v: 0.50, explode: [-0.66, 0.18, 0.42] },
    heme_iron: { u: 0.44, v: 0.62, explode: [-0.22, 0.54, 0.46] },
    wbc: { u: 0.59, v: 0.49, explode: [0.64, 0.14, 0.46] },
    platelets: { u: 0.68, v: 0.56, explode: [0.58, -0.36, 0.42] },
  },
  blood_vessels: {
    adventitia: { u: 0.34, v: 0.62, explode: [-0.64, 0.38, 0.38] },
    media: { u: 0.42, v: 0.56, explode: [-0.22, 0.48, 0.48] },
    endothelium: { u: 0.50, v: 0.48, explode: [0.22, -0.45, 0.52] },
    capillaries: { u: 0.68, v: 0.74, explode: [0.68, 0.36, 0.38] },
  },
  oxygen_nutrients: {
    vessel_wall: { u: 0.42, v: 0.58, explode: [-0.64, 0.32, 0.36] },
    o2_molecules: { u: 0.64, v: 0.36, explode: [0.64, -0.28, 0.48] },
    glucose_ring: { u: 0.52, v: 0.44, explode: [0, 0.32, 0.56] },
    rbc_flow: { u: 0.74, v: 0.28, explode: [0.62, 0.34, 0.42] },
  },
  waste_co2_h2o: {
    vein_shell: { u: 0.50, v: 0.74, explode: [0, 0.58, 0.36] },
    co2_molecules: { u: 0.36, v: 0.54, explode: [-0.68, 0.20, 0.44] },
    h2o_molecules: { u: 0.64, v: 0.52, explode: [0.68, 0.20, 0.44] },
    deox_rbc: { u: 0.50, v: 0.24, explode: [0, -0.52, 0.46] },
  },
  full_body_integration: {
    lungs_layer: { u: 0.44, v: 0.56, explode: [-0.66, 0.32, 0.40] },
    heart_layer: { u: 0.51, v: 0.54, explode: [0.64, 0.30, 0.48] },
    liver_stomach: { u: 0.46, v: 0.42, explode: [-0.62, -0.32, 0.42] },
    intestines_layer: { u: 0.50, v: 0.30, explode: [0.62, -0.36, 0.42] },
  },
  respiration_exchange: {
    alveoli: { u: 0.46, v: 0.56, explode: [-0.62, 0.25, 0.46] },
    oxy_artery: { u: 0.43, v: 0.78, explode: [-0.25, 0.58, 0.42] },
    deoxy_vein: { u: 0.37, v: 0.78, explode: [-0.68, 0.48, 0.38] },
    target_organs: { u: 0.69, v: 0.64, explode: [0.68, 0.15, 0.44] },
  },
  digestion_absorption: {
    intestine_source: { u: 0.45, v: 0.58, explode: [-0.66, 0.25, 0.40] },
    blood_stream: { u: 0.55, v: 0.50, explode: [0, 0.46, 0.52] },
    nutrient_spheres: { u: 0.32, v: 0.52, explode: [-0.58, -0.38, 0.44] },
    organ_destinations: { u: 0.74, v: 0.54, explode: [0.68, -0.22, 0.42] },
  },
};

// ---------------------------------------------------------------------------
// Clean Precision 3D Molecular & Cellular Helpers (zero alien blobs)
// ---------------------------------------------------------------------------
function createRBCGeometry(radius = 0.10): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI;
    const r = Math.sin(t) * radius;
    const pinch = 0.20 + 0.80 * Math.pow(Math.sin(t), 1.9);
    const y = Math.cos(t) * radius * 0.36 * pinch;
    pts.push(new THREE.Vector2(r, y));
  }
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createCleanMolecule(kind: 'O2' | 'CO2' | 'H2O' | 'GLUCOSE' | 'ATP', scale = 1): THREE.Group {
  const g = new THREE.Group();
  const bondMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.18 });
  const oMat = new THREE.MeshPhysicalMaterial({ color: 0xef4444, clearcoat: 0.95, roughness: 0.14 });
  const cMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, clearcoat: 0.75, roughness: 0.22 });
  const hMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, clearcoat: 0.9, roughness: 0.16 });

  if (kind === 'O2') {
    const a1 = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 18, 14), oMat);
    a1.position.x = -0.07 * scale;
    const a2 = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 18, 14), oMat);
    a2.position.x = 0.07 * scale;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * scale, 0.016 * scale, 0.14 * scale, 8), bondMat);
    bar.rotation.z = Math.PI / 2;
    g.add(a1, a2, bar);
  } else if (kind === 'CO2') {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 18, 14), cMat);
    const o1 = new THREE.Mesh(new THREE.SphereGeometry(0.07 * scale, 16, 12), oMat);
    o1.position.x = -0.16 * scale;
    const o2 = new THREE.Mesh(new THREE.SphereGeometry(0.07 * scale, 16, 12), oMat);
    o2.position.x = 0.16 * scale;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.018 * scale, 0.32 * scale, 8), bondMat);
    bar.rotation.z = Math.PI / 2;
    g.add(c, o1, o2, bar);
  } else if (kind === 'H2O') {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 18, 14), new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, clearcoat: 0.95 }));
    const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.052 * scale, 14, 12), hMat);
    h1.position.set(-0.10 * scale, -0.07 * scale, 0);
    const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.052 * scale, 14, 12), hMat);
    h2.position.set(0.10 * scale, -0.07 * scale, 0);
    g.add(o, h1, h2);
  } else if (kind === 'GLUCOSE') {
    const ringMat = new THREE.MeshPhysicalMaterial({ color: 0xfacc15, clearcoat: 0.9, roughness: 0.16 });
    const r = 0.14 * scale;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.042 * scale, 14, 12), i === 0 ? oMat : ringMat);
      node.position.set(Math.cos(ang) * r, Math.sin(ang) * r, 0);
      g.add(node);
    }
  } else {
    // Crisp ATP triad
    const ad = new THREE.Mesh(new THREE.TorusGeometry(0.11 * scale, 0.025 * scale, 10, 6), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, clearcoat: 0.9 }));
    ad.position.x = -0.24 * scale;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.085 * scale, 0.022 * scale, 10, 5), new THREE.MeshPhysicalMaterial({ color: 0xa78bfa, clearcoat: 0.9 }));
    rib.position.x = -0.06 * scale;
    g.add(ad, rib);
    [0.12, 0.28, 0.44].forEach((px, idx) => {
      const ph = new THREE.Mesh(
        new THREE.SphereGeometry((idx === 2 ? 0.075 : 0.062) * scale, 16, 12),
        new THREE.MeshPhysicalMaterial({
          color: idx === 2 ? 0xef4444 : 0xf59e0b,
          clearcoat: 0.95,
          emissive: idx === 2 ? 0xdc2626 : 0x78350f,
          emissiveIntensity: idx === 2 ? 0.45 : 0.12,
        }),
      );
      ph.position.x = px * scale;
      g.add(ph);
    });
  }
  return g;
}

// ---------------------------------------------------------------------------
// Volumetric Curved Specimen Plate Geometry (smooth 3D convex relief, zero flat edges)
// ---------------------------------------------------------------------------
function createSculptedReliefGeometry(w: number, h: number, bulge: number, mirrorUV: boolean): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(w, h, 32, 24);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (w * 0.5); // -1..1
    const ny = y / (h * 0.5); // -1..1
    const r2 = nx * nx + ny * ny;
    const dome = Math.max(0, 1 - r2 * 0.85);
    pos.setZ(i, dome * dome * bulge);
    if (mirrorUV) {
      uv.setX(i, 1 - uv.getX(i));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Create a circular detail lens mesh UV-cropped around (u, v) on the organ texture */
function createZoomedLensGeometry(radius: number, u: number, v: number, zoomSpan = 0.22): THREE.CircleGeometry {
  const geo = new THREE.CircleGeometry(radius, 36);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const cu = uv.getX(i) - 0.5; // -0.5..0.5
    const cv = uv.getY(i) - 0.5;
    uv.setXY(i, THREE.MathUtils.clamp(u + cu * zoomSpan, 0.02, 0.98), THREE.MathUtils.clamp(v + cv * zoomSpan, 0.02, 0.98));
  }
  return geo;
}

// ---------------------------------------------------------------------------
// Main Builder: Photorealistic 3D Volumetric Cutout + Dissectible 3D Layers
// ---------------------------------------------------------------------------
export function buildScientificModel(hotspot: HotspotItem): BuiltScientificModel {
  const root = new THREE.Group();
  const partsMap = new Map<string, THREE.Group>();
  const modelType: ModelType = hotspot.modelType;
  const imgUrl = MODEL_REFERENCE_IMAGES[modelType];

  const cutoutEntry = getOrganCutoutEntry(imgUrl);

  // Dimensions of the holographic anatomical specimen above the book
  const specH = 1.65;
  const specW = specH * cutoutEntry.aspect;

  const specimenPivot = new THREE.Group();
  specimenPivot.position.y = 0.04;
  root.add(specimenPivot);

  const specimenMat = new THREE.MeshPhysicalMaterial({
    map: cutoutEntry.texture,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.30,
    metalness: 0.02,
    clearcoat: 0.52,
    clearcoatRoughness: 0.26,
    emissive: new THREE.Color(0x0b1622),
    emissiveIntensity: 0.14,
  });

  // Front & Back volumetric domed cutout planes (readable cleanly from full 360° orbit!)
  const frontGeo = createSculptedReliefGeometry(specW, specH, 0.10, false);
  const frontMesh = new THREE.Mesh(frontGeo, specimenMat);
  frontMesh.position.z = 0.015;

  const backGeo = createSculptedReliefGeometry(specW, specH, 0.10, true);
  const backMesh = new THREE.Mesh(backGeo, specimenMat);
  backMesh.rotation.y = Math.PI;
  backMesh.position.z = -0.015;

  specimenPivot.add(frontMesh, backMesh);

  // Dissectible 3D Anatomical Part Lenses & Anchor Pins
  const anchors = PART_ANCHORS[modelType] ?? {};
  const partEntries: Array<{
    group: THREE.Group;
    lensGroup: THREE.Group;
    anchorPos: THREE.Vector3;
    connector: THREE.Line;
    ringMat: THREE.MeshStandardMaterial;
    lensMat: THREE.MeshBasicMaterial;
  }> = [];

  hotspot.parts.forEach((part, idx) => {
    const spec = anchors[part.id] ?? {
      u: 0.35 + (idx % 2) * 0.3,
      v: 0.7 - Math.floor(idx / 2) * 0.25,
      explode: [(idx % 2 === 0 ? -1 : 1) * 0.65, 0.3 - idx * 0.18, 0.42] as [number, number, number],
    };

    const ax = (spec.u - 0.5) * specW;
    const ay = (spec.v - 0.5) * specH + 0.04;
    const az = 0.11;
    const anchorPos = new THREE.Vector3(ax, ay, az);

    // Subtle anchor pinpoint dot right on the organ
    const pinMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 14, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(part.color) }),
    );
    pinMesh.position.copy(anchorPos);
    pinMesh.userData.partId = part.id;
    specimenPivot.add(pinMesh);

    const pinHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.036, 0.052, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(part.color),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    );
    pinHalo.position.set(ax, ay, az + 0.005);
    pinHalo.userData.partId = part.id;
    specimenPivot.add(pinHalo);

    // Explodable Part Group registered in partsMap (raycasted & animated!)
    const expVec = new THREE.Vector3(spec.explode[0], spec.explode[1], spec.explode[2]);
    const partGroup = new THREE.Group();
    partGroup.position.copy(anchorPos);
    partGroup.userData.partId = part.id;
    partGroup.userData.basePos = anchorPos.clone();
    partGroup.userData.explodeVec = expVec;
    partsMap.set(part.id, partGroup);
    root.add(partGroup);

    // Circular Zoomed Anatomical Lens Slice + Beveled Metallic Frame
    const lensGroup = new THREE.Group();
    const lensR = 0.23;

    const lensBack = new THREE.Mesh(
      new THREE.CircleGeometry(lensR * 1.02, 32),
      new THREE.MeshBasicMaterial({ color: 0x0b1320, side: THREE.DoubleSide }),
    );
    lensBack.position.z = -0.006;

    const lensMat = new THREE.MeshBasicMaterial({
      map: cutoutEntry.texture,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    const lensDisc = new THREE.Mesh(createZoomedLensGeometry(lensR, spec.u, spec.v, spec.zoom ?? 0.24), lensMat);

    const ringMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(part.color),
      roughness: 0.22,
      metalness: 0.55,
      emissive: new THREE.Color(part.color),
      emissiveIntensity: 0.25,
    });
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(lensR, 0.020, 12, 36), ringMat);

    lensGroup.add(lensBack, lensDisc, lensRing);
    lensGroup.scale.setScalar(0.001); // Hidden cleanly at 0% dissect so main photorealistic organ shines
    partGroup.add(lensGroup);

    // Dynamic 3D Connector Filament from Anchor on Organ -> Exploded Detail Lens
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]);
    const lineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(part.color),
      transparent: true,
      opacity: 0.75,
    });
    const connector = new THREE.Line(lineGeo, lineMat);
    root.add(connector);

    partGroup.traverse((child) => {
      child.userData.partId = part.id;
    });

    partEntries.push({
      group: partGroup,
      lensGroup,
      anchorPos,
      connector,
      ringMat,
      lensMat,
    });
  });

  // Clean Precision 3D Physiological Overlays (NO alien deformed flesh primitives!)
  const dynamicOrbs: Array<{ obj: THREE.Object3D; curve: THREE.CatmullRomCurve3; speed: number; offset: number }> = [];
  const spinObjects: THREE.Object3D[] = [];

  if (modelType === 'cellular_atp') {
    const atpMol = createCleanMolecule('ATP', 1.15);
    atpMol.position.set(0, -0.58, 0.26);
    root.add(atpMol);
    spinObjects.push(atpMol);
  } else if (modelType === 'healthy_nutrition') {
    const gluc = createCleanMolecule('GLUCOSE', 1.1);
    gluc.position.set(-0.78, 0.52, 0.22);
    const o2 = createCleanMolecule('O2', 0.9);
    o2.position.set(0.78, 0.48, 0.22);
    root.add(gluc, o2);
    spinObjects.push(gluc, o2);
  } else if (modelType === 'waste_co2_h2o' || modelType === 'respiration_exchange') {
    const o2 = createCleanMolecule('O2', 0.95);
    o2.position.set(-0.82, 0.48, 0.22);
    const co2 = createCleanMolecule('CO2', 0.95);
    co2.position.set(0.82, -0.35, 0.22);
    const h2o = createCleanMolecule('H2O', 0.95);
    h2o.position.set(0.80, 0.44, 0.20);
    root.add(o2, co2, h2o);
    spinObjects.push(o2, co2, h2o);
  } else if (
    modelType === 'heart_pump' ||
    modelType === 'blood_vessels' ||
    modelType === 'oxygen_nutrients' ||
    modelType === 'red_blood_cells' ||
    modelType === 'digestion_absorption'
  ) {
    const rbcGeo = createRBCGeometry(0.068);
    const rbcMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, clearcoat: 0.92, roughness: 0.20 });
    const flowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.88, -0.48, 0.22),
      new THREE.Vector3(-0.35, -0.58, 0.30),
      new THREE.Vector3(0.35, -0.58, 0.30),
      new THREE.Vector3(0.88, -0.48, 0.22),
    ]);
    for (let i = 0; i < 4; i++) {
      const cell = new THREE.Mesh(rbcGeo, rbcMat);
      cell.rotation.x = 0.6;
      root.add(cell);
      dynamicOrbs.push({ obj: cell, curve: flowCurve, speed: 0.26, offset: i * 0.25 });
    }
  }

  // Sleek Holographic Specimen Emitter Base Ring
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.81, 56),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(hotspot.accentColor),
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = -0.86;
  root.add(baseRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.58, 48),
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(hotspot.accentColor),
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    }),
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = -0.86;
  root.add(innerRing);

  // Per-frame physiological motion & 3D dissection damping
  const update = (elapsed: number, dt: number, dissect: number, selectedPartId: string | null) => {
    // Physiological motion on main photorealistic organ
    if (modelType === 'heart_pump' || modelType === 'circulatory_system' || modelType === 'holistic_torso' || modelType === 'full_body_integration') {
      const phase = (elapsed * 1.2) % 1;
      const lub = Math.exp(-Math.pow((phase - 0.16) * 16, 2)) * 0.045;
      const dub = Math.exp(-Math.pow((phase - 0.34) * 18, 2)) * 0.028;
      specimenPivot.scale.setScalar(1 + lub + dub);
    } else if (modelType === 'waste_co2_h2o' || modelType === 'respiration_exchange') {
      const breath = 1 + Math.sin(elapsed * 1.7) * 0.032;
      specimenPivot.scale.set(breath, 1 + Math.sin(elapsed * 1.7) * 0.018, breath);
    }

    // Gentle specimen presentation sway
    specimenPivot.rotation.y = Math.sin(elapsed * 0.45) * 0.14;

    partEntries.forEach(({ group, lensGroup, anchorPos, connector, ringMat, lensMat }) => {
      const basePos = group.userData.basePos as THREE.Vector3;
      const expVec = group.userData.explodeVec as THREE.Vector3;
      const partId = group.userData.partId as string;
      const isSelected = selectedPartId === partId;

      const effectiveDissect = isSelected ? Math.max(dissect, 0.72) : dissect;
      const targetX = basePos.x + expVec.x * effectiveDissect;
      const targetY = basePos.y + expVec.y * effectiveDissect;
      const targetZ = basePos.z + expVec.z * effectiveDissect;

      group.position.x = THREE.MathUtils.damp(group.position.x, targetX, 8.5, dt);
      group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 8.5, dt);
      group.position.z = THREE.MathUtils.damp(group.position.z, targetZ, 8.5, dt);

      const showLens = effectiveDissect > 0.03;
      const targetLensScale = showLens ? THREE.MathUtils.clamp(effectiveDissect * 1.15, 0.35, isSelected ? 1.28 : 1.0) : 0.001;
      const curScale = THREE.MathUtils.damp(lensGroup.scale.x, targetLensScale, 10, dt);
      lensGroup.scale.setScalar(curScale);
      lensGroup.visible = curScale > 0.02;

      ringMat.emissiveIntensity = isSelected ? 0.85 + Math.sin(elapsed * 6) * 0.2 : 0.25;
      lensMat.opacity = selectedPartId && !isSelected ? 0.52 : 1.0;

      // Update dynamic 3D leader line between organ anchor & exploded lens
      connector.visible = showLens;
      if (showLens) {
        const linePos = connector.geometry.attributes.position as THREE.BufferAttribute;
        linePos.setXYZ(0, anchorPos.x, anchorPos.y, anchorPos.z);
        linePos.setXYZ(1, group.position.x, group.position.y, group.position.z);
        linePos.needsUpdate = true;
      }
    });

    dynamicOrbs.forEach((d) => {
      d.curve.getPoint((elapsed * d.speed + d.offset) % 1, _tmpVec);
      d.obj.position.copy(_tmpVec);
      d.obj.rotation.y = elapsed * 1.8 + d.offset * 6;
    });

    spinObjects.forEach((o, i) => {
      o.rotation.y = elapsed * (0.7 + i * 0.2);
      o.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.12;
    });

    baseRing.rotation.z = elapsed * 0.25;
    innerRing.rotation.z = -elapsed * 0.35;
  };

  const dispose = () => {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh || (obj as THREE.Line).isLine) {
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
  };

  return { root, partsMap, update, dispose };
}
