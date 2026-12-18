import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TAROT_CARDS, TAROT_CARD_BACK, resolveTarotArtwork } from '../lib/tarotDeck';
import { useAppContext } from '../store';
import type { LusionScenePreset } from './LusionStageContext';

export const LUSION_SHOWCASE_INDICES = [17, 0, 2, 19, 18, 10, 1] as const;

export const LUSION_ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
] as const;

interface LusionWebGLStageProps {
  preset?: LusionScenePreset;
  activeSlot?: number;
  onSlotChange?: (slot: number) => void;
  flipSignal?: number;
  burstSignal?: number;
  scrollProgress?: number;
  desktopArcOffsetX?: number;
}

interface SculptBody {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  phase: number;
  orbitSpeed: number;
  index: number;
}

interface WorldVisualSpec {
  darkBase: [number, number, number];
  darkMid: [number, number, number];
  darkAccent: [number, number, number];
  lightBase: [number, number, number];
  lightMid: [number, number, number];
  lightAccent: [number, number, number];
  accentHex: string;
  ringHex: string;
  camPos: [number, number, number];
  speedMult: number;
  accentIntensity: number;
}

/**
 * Distinct per-route visual worlds (linear RGB for ACES Filmic + sRGB output).
 * Every route smoothly cross-fades shader palette, HDR rim color, glossy sculpture tint,
 * 3D formation geometry, and camera vantage point — zero identical static backgrounds.
 */
const WORLD_SPECS: Record<LusionScenePreset, WorldVisualSpec> = {
  landing: {
    darkBase: [0.0025, 0.0032, 0.008],
    darkMid: [0.008, 0.013, 0.044],
    darkAccent: [0.025, 0.07, 0.84],
    lightBase: [0.84, 0.86, 0.96],
    lightMid: [0.68, 0.73, 0.93],
    lightAccent: [0.03, 0.08, 0.9],
    accentHex: '#1a2ffb',
    ringHex: '#2e49ff',
    camPos: [0, 0, 11.4],
    speedMult: 1.0,
    accentIntensity: 1.0,
  },
  oracle: {
    darkBase: [0.0024, 0.0032, 0.0078],
    darkMid: [0.0075, 0.012, 0.04],
    darkAccent: [0.024, 0.068, 0.82],
    lightBase: [0.84, 0.86, 0.95],
    lightMid: [0.7, 0.74, 0.92],
    lightAccent: [0.03, 0.08, 0.88],
    accentHex: '#1a2ffb',
    ringHex: '#3350ff',
    camPos: [0, 0, 11.4],
    speedMult: 1.0,
    accentIntensity: 1.0,
  },
  reading: {
    darkBase: [0.002, 0.0035, 0.009],
    darkMid: [0.006, 0.012, 0.032],
    darkAccent: [0.016, 0.055, 0.42],
    lightBase: [0.87, 0.89, 0.96],
    lightMid: [0.77, 0.81, 0.94],
    lightAccent: [0.04, 0.12, 0.65],
    accentHex: '#2542b8',
    ringHex: '#3c5ec7',
    camPos: [0, -0.5, 13.6],
    speedMult: 0.48,
    accentIntensity: 0.65,
  },
  deck: {
    darkBase: [0.004, 0.005, 0.0095],
    darkMid: [0.014, 0.018, 0.032],
    darkAccent: [0.09, 0.17, 0.46],
    lightBase: [0.88, 0.89, 0.94],
    lightMid: [0.76, 0.79, 0.88],
    lightAccent: [0.1, 0.2, 0.62],
    accentHex: '#5c78c8',
    ringHex: '#9cb0e8',
    camPos: [0.4, 1.35, 12.8],
    speedMult: 0.75,
    accentIntensity: 0.85,
  },
  explore: {
    darkBase: [0.005, 0.0025, 0.011],
    darkMid: [0.02, 0.009, 0.052],
    darkAccent: [0.18, 0.045, 0.86],
    lightBase: [0.87, 0.85, 0.96],
    lightMid: [0.76, 0.7, 0.94],
    lightAccent: [0.22, 0.06, 0.85],
    accentHex: '#6336ff',
    ringHex: '#8458ff',
    camPos: [-1.1, 0.35, 12.2],
    speedMult: 1.25,
    accentIntensity: 1.1,
  },
  diary: {
    darkBase: [0.0022, 0.006, 0.0085],
    darkMid: [0.006, 0.022, 0.032],
    darkAccent: [0.018, 0.24, 0.32],
    lightBase: [0.85, 0.91, 0.92],
    lightMid: [0.72, 0.84, 0.86],
    lightAccent: [0.03, 0.3, 0.38],
    accentHex: '#128596',
    ringHex: '#2ca9bc',
    camPos: [0, -1.0, 13.5],
    speedMult: 0.58,
    accentIntensity: 0.88,
  },
  collection: {
    darkBase: [0.002, 0.007, 0.009],
    darkMid: [0.006, 0.028, 0.038],
    darkAccent: [0.02, 0.42, 0.48],
    lightBase: [0.84, 0.93, 0.93],
    lightMid: [0.68, 0.86, 0.88],
    lightAccent: [0.02, 0.42, 0.5],
    accentHex: '#14b8b8',
    ringHex: '#38dce0',
    camPos: [0.7, 0.25, 12.0],
    speedMult: 0.9,
    accentIntensity: 1.05,
  },
  profile: {
    darkBase: [0.0035, 0.004, 0.0065],
    darkMid: [0.011, 0.013, 0.021],
    darkAccent: [0.055, 0.07, 0.16],
    lightBase: [0.89, 0.9, 0.93],
    lightMid: [0.8, 0.82, 0.88],
    lightAccent: [0.1, 0.13, 0.28],
    accentHex: '#505b7c',
    ringHex: '#7d88a8',
    camPos: [0, 0, 14.2],
    speedMult: 0.42,
    accentIntensity: 0.55,
  },
};

const FLUID_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uShock;
  uniform vec2 uShockPos;
  uniform float uTransition;
  uniform float uWaveScale;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.42 + uTime * 0.55) * cos(pos.y * 0.36 - uTime * 0.42) * 0.48 * uWaveScale;
    float w2 = sin((pos.x * 0.25 - pos.y * 0.32) + uTime * 0.34) * 0.36 * uWaveScale;
    vec2 pWorld = (uPointer - 0.5) * vec2(18.0, 11.0);
    float dPtr = length(pos.xy - pWorld);
    float wake = exp(-dPtr * 0.32) * 0.72;

    vec2 sWorld = (uShockPos - 0.5) * vec2(18.0, 11.0);
    float dShock = length(pos.xy - sWorld);
    float ring = sin((dShock - (1.0 - uShock) * 14.0) * 2.4) * exp(-dShock * 0.24) * uShock * 1.15;

    float tWave = sin((pos.x * 0.55 - (1.0 - uTransition) * 16.0)) * uTransition * 0.85;

    float elev = w1 + w2 + wake + ring + tWave;
    pos.z += elev;
    vElev = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLUID_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform vec3 uColorBase;
  uniform vec3 uColorMid;
  uniform vec3 uColorAccent;
  uniform vec2 uPointer;
  uniform float uShock;
  uniform float uTransition;
  uniform float uAccentStrength;

  void main() {
    float wave = smoothstep(-0.85, 1.25, vElev);
    float ribbon = smoothstep(0.36, 0.92, sin(vUv.x * 9.0 + vElev * 2.4 - uTime * 0.45) * 0.5 + 0.5);
    float distPtr = length(vUv - uPointer);
    float ptrGlow = exp(-distPtr * 3.1);

    // Sweeping horizontal cross-fade veil during route/scene transitions
    float sweepBand = exp(-abs(vUv.x - (1.0 - uTransition)) * 6.5) * uTransition * 0.38;

    vec3 col = mix(uColorBase, uColorMid, wave * 0.8);
    col = mix(
      col,
      uColorAccent,
      clamp((ribbon * 0.14 + ptrGlow * 0.20 + uShock * 0.16 + sweepBand) * uAccentStrength, 0.0, 0.85)
    );
    gl_FragColor = vec4(col, 1.0);
  }
`;

function dispatchCursorLabel(label: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('lusion-cursor-label', { detail: label }));
}

function createRoundedRectShape(w: number, h: number, r: number) {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.48, hh * 0.48);
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

function createRoundedRectHoleCW(w: number, h: number, r: number) {
  const path = new THREE.Path();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.48, hh * 0.48);
  path.moveTo(-hw + cr, -hh);
  path.quadraticCurveTo(-hw, -hh, -hw, -hh + cr);
  path.lineTo(-hw, hh - cr);
  path.quadraticCurveTo(-hw, hh, -hw + cr, hh);
  path.lineTo(hw - cr, hh);
  path.quadraticCurveTo(hw, hh, hw, hh - cr);
  path.lineTo(hw, -hh + cr);
  path.quadraticCurveTo(hw, -hh, hw - cr, -hh);
  path.lineTo(-hw + cr, -hh);
  return path;
}

function createRoundedArtPlateGeo(w: number, h: number, r: number, curveSegments = 22) {
  const geo = new THREE.ShapeGeometry(createRoundedRectShape(w, h, r), curveSegments);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i += 1) {
    const u = (pos.getX(i) + w / 2) / w;
    const v = (pos.getY(i) + h / 2) / h;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return geo;
}

function resolveHitSlot(obj: THREE.Object3D | null): number | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (typeof cur.userData?.slotIdx === 'number') {
      return cur.userData.slotIdx as number;
    }
    cur = cur.parent;
  }
  return null;
}

function computeFormationHome(
  preset: LusionScenePreset,
  i: number,
  total: number,
  t: number,
  scrollProgress: number,
  out: THREE.Vector3,
) {
  const frac = i / total;
  const angle = frac * Math.PI * 2 + (i % 3) * 0.25;

  // On Landing, smoothly morph between Oracle Halo -> Diagonal Vortex -> Finale Burst as user scrolls!
  if (preset === 'landing') {
    const s = Math.max(0, Math.min(1, scrollProgress));
    const haloX = Math.cos(angle) * (4.4 + (i % 4) * 1.1) + 0.8;
    const haloY = Math.sin(angle) * (2.6 + ((i + 1) % 3) * 1.05);
    const haloZ = (haloX < -0.6 ? -3.4 : -2.2) + (i % 4) * 0.65;

    const vortexAngle = angle * 1.6 + t * 0.35 + s * 3.2;
    const vortexR = 2.6 + (i % 5) * 0.75;
    const vortexX = Math.cos(vortexAngle) * vortexR * 1.45;
    const vortexY = (frac - 0.5) * 6.2 + Math.sin(vortexAngle) * 0.9;
    const vortexZ = -1.6 + Math.sin(vortexAngle) * 2.2;

    const burstR = 5.4 + (i % 4) * 0.8;
    const burstX = Math.cos(angle + t * 0.12) * burstR;
    const burstY = Math.sin(angle + t * 0.12) * (burstR * 0.62);
    const burstZ = -2.2 + (i % 3) * 0.85;

    if (s < 0.6) {
      const k = s / 0.6;
      const e = k * k * (3 - 2 * k);
      out.set(
        THREE.MathUtils.lerp(haloX, vortexX, e),
        THREE.MathUtils.lerp(haloY, vortexY, e),
        THREE.MathUtils.lerp(haloZ, vortexZ, e),
      );
    } else {
      const k = (s - 0.6) / 0.4;
      const e = k * k * (3 - 2 * k);
      out.set(
        THREE.MathUtils.lerp(vortexX, burstX, e),
        THREE.MathUtils.lerp(vortexY, burstY, e),
        THREE.MathUtils.lerp(vortexZ, burstZ, e),
      );
    }
    return out;
  }

  switch (preset) {
    case 'deck': {
      // Architectural double-helix gallery corridor flanking left & right
      const side = i % 2 === 0 ? 1 : -1;
      const row = Math.floor(i / 2);
      const helixA = row * 0.55 + t * 0.22;
      out.set(
        side * (4.3 + Math.cos(helixA) * 1.15),
        (row - total / 4) * 0.72,
        -2.6 + Math.sin(helixA) * 1.9,
      );
      return out;
    }
    case 'explore': {
      // Dynamic 3D Mobius spiral vortex
      const vA = angle * 1.5 + t * 0.36;
      const r = 3.2 + Math.sin(angle * 3.0) * 1.4;
      out.set(
        Math.cos(vA) * r * 1.35,
        Math.sin(vA) * r * 0.78,
        -2.2 + Math.cos(vA * 2.0) * 1.6,
      );
      return out;
    }
    case 'diary': {
      // Calm low horizon wave so upper 70% writing surface stays serene
      const spreadX = (frac - 0.5) * 12.6;
      const waveY = -2.75 + Math.sin(frac * Math.PI * 3.0 + t * 0.45) * 0.68;
      const z = -2.6 + (i % 3) * 0.65;
      out.set(spreadX, waveY, z);
      return out;
    }
    case 'collection': {
      // Geodesic prism crystal dome slowly rotating
      const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i + t * 0.24;
      const r = 4.9;
      out.set(
        r * Math.sin(phi) * Math.cos(theta) * 1.25,
        r * Math.cos(phi) * 0.82,
        -2.8 + r * Math.sin(phi) * Math.sin(theta) * 0.55,
      );
      return out;
    }
    case 'reading': {
      // Wide peaceful perimeter frame tucked deep in Z
      const rx = 6.2 + (i % 3) * 0.9;
      const ry = 3.6 + (i % 2) * 0.8;
      out.set(Math.cos(angle) * rx, Math.sin(angle) * ry, -4.4 + (i % 3) * 0.4);
      return out;
    }
    case 'profile': {
      // Ultra-minimal deep graphite perimeter
      const rx = 6.4 + (i % 3) * 1.1;
      const ry = 3.8 + (i % 2) * 0.9;
      out.set(Math.cos(angle + t * 0.05) * rx, Math.sin(angle + t * 0.05) * ry, -5.0);
      return out;
    }
    case 'oracle':
    default: {
      const rx = 4.3 + (i % 4) * 0.95;
      const ry = 2.9 + ((i + 1) % 3) * 1.0;
      const hx = Math.cos(angle) * rx + 0.65;
      const hy = Math.sin(angle) * ry;
      const hz = (hx < -0.6 ? -3.1 : -2.2) - (i % 3) * 0.42;
      out.set(hx, hy, hz);
      return out;
    }
  }
}

export default function LusionWebGLStage({
  preset = 'oracle',
  activeSlot = 0,
  onSlotChange,
  flipSignal = 0,
  burstSignal = 0,
  scrollProgress = 0,
  desktopArcOffsetX = 2.28,
}: LusionWebGLStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { theme } = useAppContext();
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({
    preset,
    activeSlot,
    onSlotChange,
    theme,
    scrollProgress,
    desktopArcOffsetX,
  });
  propsRef.current = {
    preset,
    activeSlot,
    onSlotChange,
    theme,
    scrollProgress,
    desktopArcOffsetX,
  };

  const flipTargetRef = useRef(0);
  const triggerShockRef = useRef<((nx?: number, ny?: number, gentle?: boolean) => void) | null>(null);
  const transitionWaveRef = useRef(0);
  const prevFlipSignal = useRef(flipSignal);
  const prevBurstSignal = useRef(burstSignal);
  const prevActiveSlot = useRef(activeSlot);
  const prevPresetRef = useRef<LusionScenePreset>(preset);

  useEffect(() => {
    if (flipSignal !== prevFlipSignal.current) {
      prevFlipSignal.current = flipSignal;
      flipTargetRef.current = flipTargetRef.current === 0 ? Math.PI : 0;
    }
  }, [flipSignal]);

  useEffect(() => {
    if (activeSlot !== prevActiveSlot.current) {
      prevActiveSlot.current = activeSlot;
      flipTargetRef.current = 0;
    }
  }, [activeSlot]);

  useEffect(() => {
    if (burstSignal !== prevBurstSignal.current) {
      prevBurstSignal.current = burstSignal;
      triggerShockRef.current?.(0.58, 0.48, false);
    }
  }, [burstSignal]);

  // Trigger a smooth choreographed transition wave + orbital swirl whenever the route/preset changes!
  useEffect(() => {
    if (preset !== prevPresetRef.current) {
      prevPresetRef.current = preset;
      transitionWaveRef.current = 1.0;
      triggerShockRef.current?.(0.5, 0.5, true);
    }
  }, [preset]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 0, 11.4);

    // Procedural Studio HDR Reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    // Balanced Studio Lighting Rig (angled key prevents direct glare washout on tarot art)
    const ambient = new THREE.AmbientLight('#dce2ff', 0.46);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.45);
    keyLight.position.set(-5.8, 6.8, 6.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#2340ff', 2.4);
    rimLight.position.set(7, -3.5, 4);
    scene.add(rimLight);

    const ptrLight = new THREE.PointLight('#4c67ff', 8, 16, 1.7);
    ptrLight.position.set(2.4, 1.2, 4.8);
    scene.add(ptrLight);

    // 1. Custom GLSL Multi-World Fluid Silk-Plasma Backplane
    const initSpec = WORLD_SPECS[propsRef.current.preset] ?? WORLD_SPECS.oracle;
    const initDark = propsRef.current.theme === 'dark';
    const fluidGeo = new THREE.PlaneGeometry(36, 24, 64, 42);
    const fluidUniforms = {
      uTime: { value: 0 },
      uColorBase: { value: new THREE.Vector3(...(initDark ? initSpec.darkBase : initSpec.lightBase)) },
      uColorMid: { value: new THREE.Vector3(...(initDark ? initSpec.darkMid : initSpec.lightMid)) },
      uColorAccent: { value: new THREE.Vector3(...(initDark ? initSpec.darkAccent : initSpec.lightAccent)) },
      uPointer: { value: new THREE.Vector2(0.62, 0.5) },
      uShock: { value: 0.0 },
      uShockPos: { value: new THREE.Vector2(0.55, 0.5) },
      uTransition: { value: 0.0 },
      uWaveScale: { value: 1.0 },
      uAccentStrength: { value: initSpec.accentIntensity },
    };
    const fluidMat = new THREE.ShaderMaterial({
      vertexShader: FLUID_VERT,
      fragmentShader: FLUID_FRAG,
      uniforms: fluidUniforms,
      depthWrite: false,
    });
    const fluidMesh = new THREE.Mesh(fluidGeo, fluidMat);
    fluidMesh.position.set(0, 0, -6.8);
    scene.add(fluidMesh);

    // 2. Sculptural Orbital Wire Rings
    const orbitalGroup = new THREE.Group();
    const ringGeo1 = new THREE.TorusGeometry(4.3, 0.014, 12, 120);
    const ringGeo2 = new THREE.TorusGeometry(3.25, 0.011, 12, 100);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: initSpec.ringHex,
      metalness: 0.85,
      roughness: 0.15,
      transparent: true,
      opacity: 0.55,
    });
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: '#cfd5f2',
      metalness: 0.9,
      roughness: 0.12,
      transparent: true,
      opacity: 0.4,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(1.12, 0.34, 0.15);
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-0.88, 0.52, -0.35);
    orbitalGroup.add(ring1, ring2);
    orbitalGroup.position.z =
      propsRef.current.preset === 'oracle' || propsRef.current.preset === 'landing' ? -4.8 : -0.6;
    scene.add(orbitalGroup);

    // 3. 22 Glossy 3D Sculptural Physics Bodies (dynamically tinted per chapter world)
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: '#edf1ff',
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5,
    });
    const accentSculptMat = new THREE.MeshPhysicalMaterial({
      color: initSpec.accentHex,
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.58,
      iridescenceIOR: 1.35,
      envMapIntensity: 1.4,
    });
    const obsidianChromeMat = new THREE.MeshPhysicalMaterial({
      color: '#121524',
      metalness: 0.92,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.6,
    });
    const crystalGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#dde4ff',
      metalness: 0.08,
      roughness: 0.04,
      transmission: 0.82,
      ior: 1.48,
      thickness: 1.2,
      iridescence: 0.92,
      iridescenceIOR: 1.32,
      clearcoat: 1.0,
    });

    const sculptGeos = [
      new THREE.SphereGeometry(0.42, 32, 32),
      new THREE.TorusKnotGeometry(0.36, 0.12, 96, 20),
      new THREE.CapsuleGeometry(0.24, 0.52, 14, 24),
      new THREE.TorusGeometry(0.42, 0.14, 22, 64),
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.IcosahedronGeometry(0.38, 1),
    ];
    const sculptMats = [chromeMat, accentSculptMat, obsidianChromeMat, crystalGlassMat];

    const bodies: SculptBody[] = [];
    const sculptGroup = new THREE.Group();
    const BODY_COUNT = 22;
    const initHome = new THREE.Vector3();

    const initAspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    const initXScale = Math.min(1, Math.max(0.42, initAspect / 1.15));
    const initYScale = initAspect < 0.85 ? 1.15 : 1.0;

    for (let i = 0; i < BODY_COUNT; i += 1) {
      computeFormationHome(propsRef.current.preset, i, BODY_COUNT, 0, propsRef.current.scrollProgress, initHome);
      if (initAspect < 0.85) {
        initHome.x = (initHome.x - 0.65) * initXScale;
      } else {
        initHome.x *= initXScale;
      }
      initHome.y *= initYScale;
      const geo = sculptGeos[i % sculptGeos.length];
      const mat = sculptMats[i % sculptMats.length];
      const mesh = new THREE.Mesh(geo, mat);
      const scale = (initAspect < 0.85 ? 0.56 : 0.62) + ((i * 37) % 100) / 145;
      mesh.scale.setScalar(scale);
      mesh.position.copy(initHome);
      mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      sculptGroup.add(mesh);

      bodies.push({
        mesh,
        pos: initHome.clone(),
        vel: new THREE.Vector3(0, 0, 0),
        rotVel: new THREE.Vector3(
          (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 5) * 0.08),
          (i % 3 === 0 ? -1 : 1) * (0.34 + (i % 4) * 0.07),
          0.16,
        ),
        radius: 0.46 * scale,
        phase: i * 0.65,
        orbitSpeed: 0.22 + (i % 4) * 0.06,
        index: i,
      });
    }
    scene.add(sculptGroup);

    // 4. Rounded-Corner Luxury 3D Tarot Monoliths with Chamfered Metallic Inlay Bezel & Anti-Glare Art
    const cardGroup = new THREE.Group();
    const cardRoots: THREE.Group[] = [];

    const CARD_W = 2.52;
    const CARD_H = 3.78;
    const CARD_R = 0.24;
    const ART_W = 2.24;
    const ART_H = 3.5;
    const ART_R = 0.145;

    // Solid chamfered rounded-rectangle metallic body
    const cardChassisGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(CARD_W, CARD_H, CARD_R), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 22,
    });
    cardChassisGeo.translate(0, 0, -0.028);

    // Raised dual-side metallic bezel frame with rounded cutout window
    const bezelShape = createRoundedRectShape(CARD_W - 0.012, CARD_H - 0.012, CARD_R - 0.006);
    bezelShape.holes.push(createRoundedRectHoleCW(ART_W - 0.018, ART_H - 0.018, ART_R - 0.008));
    const cardBezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 3,
      curveSegments: 22,
    });

    // Luminous recessed inner hairline accent trim around the artwork window
    const trimShape = createRoundedRectShape(ART_W + 0.036, ART_H + 0.036, ART_R + 0.014);
    trimShape.holes.push(createRoundedRectHoleCW(ART_W - 0.016, ART_H - 0.016, ART_R - 0.008));
    const cardTrimGeo = new THREE.ExtrudeGeometry(trimShape, {
      depth: 0.008,
      bevelEnabled: false,
      curveSegments: 22,
    });

    // Rounded-corner UV-normalized artwork plates tucked snugly inside the raised bezel
    const artPlateGeo = createRoundedArtPlateGeo(ART_W + 0.024, ART_H + 0.024, ART_R + 0.006, 22);

    const cardChassisMat = new THREE.MeshPhysicalMaterial({
      color: initDark ? '#32417d' : '#1b2242',
      metalness: 0.9,
      roughness: 0.22,
      clearcoat: 0.65,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.45,
      transparent: true,
      opacity: 1,
    });
    const cardBezelMat = new THREE.MeshPhysicalMaterial({
      color: initDark ? '#8e9ed4' : '#242e57',
      metalness: 0.86,
      roughness: 0.2,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.5,
      transparent: true,
      opacity: 1,
    });
    const cardTrimMat = new THREE.MeshStandardMaterial({
      color: initDark ? '#7d92ff' : '#435bff',
      metalness: 0.75,
      roughness: 0.2,
      envMapIntensity: 1.35,
      transparent: true,
      opacity: 1,
    });

    const loader = new THREE.TextureLoader();
    const loadedTextures: THREE.Texture[] = [];

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const loadCardTex = (src: string) => {
      const tex = loader.load(src);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      loadedTextures.push(tex);
      return tex;
    };

    const backTex = loadCardTex(resolveTarotArtwork(TAROT_CARD_BACK, 640));
    const cardBackMat = new THREE.MeshStandardMaterial({
      map: backTex,
      color: '#eceef6',
      roughness: 0.82,
      metalness: 0.04,
      envMapIntensity: 0.14,
      emissiveMap: backTex,
      emissive: '#ffffff',
      emissiveIntensity: initDark ? 0.14 : 0.04,
      transparent: true,
      opacity: 1,
    });

    const cardFrontMats: THREE.MeshStandardMaterial[] = [];

    LUSION_SHOWCASE_INDICES.forEach((cardIndex, slotIdx) => {
      const cardData = TAROT_CARDS[cardIndex] ?? TAROT_CARDS[17];
      const frontTex = loadCardTex(resolveTarotArtwork(cardData.image, 640));
      // Museum matte archival fine-art surface: zero mirror glare hotspot on load!
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        color: '#e8ebf3',
        roughness: 0.94,
        metalness: 0.0,
        envMapIntensity: 0.08,
        emissiveMap: frontTex,
        emissive: '#ffffff',
        emissiveIntensity: initDark ? 0.16 : 0.05,
        transparent: true,
        opacity: 1,
      });
      cardFrontMats.push(frontMat);

      const cardRoot = new THREE.Group();
      cardRoot.userData = { slotIdx, cardIndex };

      const chassis = new THREE.Mesh(cardChassisGeo, cardChassisMat);
      const frontBezel = new THREE.Mesh(cardBezelGeo, cardBezelMat);
      frontBezel.position.z = 0.042;
      const backBezel = new THREE.Mesh(cardBezelGeo, cardBezelMat);
      backBezel.rotation.y = Math.PI;
      backBezel.position.z = -0.042;

      const frontTrim = new THREE.Mesh(cardTrimGeo, cardTrimMat);
      frontTrim.position.z = 0.052;
      const backTrim = new THREE.Mesh(cardTrimGeo, cardTrimMat);
      backTrim.rotation.y = Math.PI;
      backTrim.position.z = -0.052;

      const frontArt = new THREE.Mesh(artPlateGeo, frontMat);
      frontArt.position.z = 0.054;
      const backArt = new THREE.Mesh(artPlateGeo, cardBackMat);
      backArt.rotation.y = Math.PI;
      backArt.position.z = -0.054;

      cardRoot.add(chassis, frontBezel, backBezel, frontTrim, backTrim, frontArt, backArt);
      cardGroup.add(cardRoot);
      cardRoots.push(cardRoot);
    });
    scene.add(cardGroup);

    // Interactive Pointer, Drag Orbit, Raycasting & Shockwave State
    const pointerNdc = new THREE.Vector2(0.18, 0);
    const pointerUv = new THREE.Vector2(0.59, 0.5);
    const pointerWorld = new THREE.Vector3(1.5, 0, 1.5);
    const raycaster = new THREE.Raycaster();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

    let shockStrength = 0;
    let currentArcSlot = propsRef.current.activeSlot;
    let dragOffset = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragMoved = false;
    let hoveredSlot = -1;
    let currentFlip = 0;
    let cardPresence = propsRef.current.preset === 'oracle' || propsRef.current.preset === 'landing' ? 1 : 0;

    const triggerShock = (nx = pointerUv.x, ny = pointerUv.y, gentle = false) => {
      shockStrength = gentle ? 0.55 : 1.0;
      fluidUniforms.uShockPos.value.set(nx, 1 - ny);
      const origin = new THREE.Vector3((nx - 0.5) * 12, (0.5 - ny) * 7, 0.5);
      const impulse = gentle ? 0.16 : 0.34;
      for (const b of bodies) {
        const dir = b.pos.clone().sub(origin);
        const dist = Math.max(0.6, dir.length());
        dir.normalize();
        b.vel.addScaledVector(dir, impulse / Math.sqrt(dist));
        b.rotVel.x += (Math.random() - 0.5) * (gentle ? 1.3 : 2.4);
        b.rotVel.y += (Math.random() - 0.5) * (gentle ? 1.3 : 2.4);
      }
    };
    triggerShockRef.current = triggerShock;

    const isInteractiveDomTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(
        el?.closest?.(
          'button, a, input, textarea, select, summary, [role="dialog"], [data-pet-interactive], .lusion-spatial-hud-left, .lusion-spatial-dock, .lusion-topbar, .rail-mobile-nav, .rail-panel, .rail-explore-card, .rail-profile-card, .rail-diary-intro',
        ),
      );
    };

    const isCardStageInteractive = () => {
      const p = propsRef.current.preset;
      if (p === 'oracle') return true;
      if (p === 'landing') return propsRef.current.scrollProgress < 0.36;
      return false;
    };

    const updatePointerFromEvent = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      pointerUv.set(Math.max(0, Math.min(1, nx)), Math.max(0, Math.min(1, ny)));
      pointerNdc.set(nx * 2 - 1, -(ny * 2 - 1));
      raycaster.setFromCamera(pointerNdc, camera);
      raycaster.ray.intersectPlane(dragPlane, pointerWorld);
      return true;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!updatePointerFromEvent(event)) return;

      if (isDragging && isCardStageInteractive()) {
        const dx = event.clientX - dragStartX;
        if (Math.abs(dx) > 6) dragMoved = true;
        dragOffset = -dx / 240;
      }

      if (isCardStageInteractive() && !isInteractiveDomTarget(event.target)) {
        const hits = raycaster.intersectObjects(cardRoots, true);
        const hitSlot = hits.length > 0 ? resolveHitSlot(hits[0].object) : null;
        if (hitSlot !== null) {
          hoveredSlot = hitSlot;
          dispatchCursorLabel(hitSlot === propsRef.current.activeSlot ? 'FLIP 3D' : 'SELECT');
        } else {
          hoveredSlot = -1;
          dispatchCursorLabel(isDragging ? 'ORBIT' : 'DRAG');
        }
      } else {
        hoveredSlot = -1;
        dispatchCursorLabel('');
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      if (isInteractiveDomTarget(event.target)) return;
      updatePointerFromEvent(event);
      if (!isCardStageInteractive()) {
        triggerShock(pointerUv.x, pointerUv.y, false);
        return;
      }
      isDragging = true;
      dragMoved = false;
      dragStartX = event.clientX;
      dragOffset = 0;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      updatePointerFromEvent(event);
      const total = LUSION_SHOWCASE_INDICES.length;
      if (dragMoved && Math.abs(dragOffset) > 0.22) {
        const step = dragOffset > 0 ? 1 : -1;
        const next = (propsRef.current.activeSlot + step + total) % total;
        propsRef.current.onSlotChange?.(next);
      } else if (!dragMoved && !isInteractiveDomTarget(event.target)) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(cardRoots, true);
        const hitSlot = hits.length > 0 ? resolveHitSlot(hits[0].object) : null;
        if (hitSlot !== null) {
          if (hitSlot === propsRef.current.activeSlot) {
            flipTargetRef.current = flipTargetRef.current === 0 ? Math.PI : 0;
            triggerShock(pointerUv.x, pointerUv.y, false);
          } else {
            propsRef.current.onSlotChange?.(hitSlot);
          }
        } else {
          triggerShock(pointerUv.x, pointerUv.y, false);
        }
      }
      dragOffset = 0;
    };

    const onResize = () => {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      camera.aspect = width / Math.max(1, height);
      camera.fov = width < 768 ? 50 : 40;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };

    onResize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    const tmpDelta = new THREE.Vector3();
    const tmpTargetHome = new THREE.Vector3();
    const targetBaseVec = new THREE.Vector3();
    const targetMidVec = new THREE.Vector3();
    const targetAccentVec = new THREE.Vector3();
    const targetAccentColor = new THREE.Color();
    const targetRingColor = new THREE.Color();
    const targetChassisColor = new THREE.Color();
    const targetBezelColor = new THREE.Color();
    const targetTrimColor = new THREE.Color();
    const targetCam = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const { preset: curPreset, theme: curTheme, scrollProgress: curScroll, desktopArcOffsetX: offsetX } = propsRef.current;
      const isDark = curTheme === 'dark';
      const isWide = (container.clientWidth || window.innerWidth) >= 1024;

      // Resolve world visual targets (on Landing, blend smoothly into Explore violet mid-scroll!)
      const baseSpec = WORLD_SPECS[curPreset] ?? WORLD_SPECS.oracle;
      const midScrollBlend = curPreset === 'landing' ? Math.sin(Math.min(1, curScroll) * Math.PI) : 0;
      const altSpec = WORLD_SPECS.explore;

      const pickTriple = (
        a: [number, number, number],
        b: [number, number, number],
        out: THREE.Vector3,
      ) => {
        out.set(
          THREE.MathUtils.lerp(a[0], b[0], midScrollBlend),
          THREE.MathUtils.lerp(a[1], b[1], midScrollBlend),
          THREE.MathUtils.lerp(a[2], b[2], midScrollBlend),
        );
      };

      pickTriple(isDark ? baseSpec.darkBase : baseSpec.lightBase, isDark ? altSpec.darkBase : altSpec.lightBase, targetBaseVec);
      pickTriple(isDark ? baseSpec.darkMid : baseSpec.lightMid, isDark ? altSpec.darkMid : altSpec.lightMid, targetMidVec);
      pickTriple(isDark ? baseSpec.darkAccent : baseSpec.lightAccent, isDark ? altSpec.darkAccent : altSpec.lightAccent, targetAccentVec);

      // Framerate-independent silky Lusion cross-fade (~0.55s across 30/60/120Hz!)
      const colorLerp = 1 - Math.exp(-5.0 * dt);
      const lightLerp = 1 - Math.exp(-6.2 * dt);
      fluidUniforms.uColorBase.value.lerp(targetBaseVec, colorLerp);
      fluidUniforms.uColorMid.value.lerp(targetMidVec, colorLerp);
      fluidUniforms.uColorAccent.value.lerp(targetAccentVec, colorLerp);
      fluidUniforms.uAccentStrength.value += (baseSpec.accentIntensity - fluidUniforms.uAccentStrength.value) * colorLerp;
      fluidUniforms.uWaveScale.value += (baseSpec.speedMult - fluidUniforms.uWaveScale.value) * colorLerp;
      fluidUniforms.uTime.value = t;
      fluidUniforms.uPointer.value.lerp(new THREE.Vector2(pointerUv.x, 1 - pointerUv.y), lightLerp);

      shockStrength = Math.max(0, shockStrength - dt * 1.45);
      fluidUniforms.uShock.value = shockStrength;

      transitionWaveRef.current = Math.max(0, transitionWaveRef.current - dt * 1.35);
      fluidUniforms.uTransition.value = transitionWaveRef.current;

      // Cross-fade 3D glossy sculpture tint, orbital rings, and dynamic rim lights per chapter
      targetAccentColor.set(baseSpec.accentHex).lerp(new THREE.Color(altSpec.accentHex), midScrollBlend);
      targetRingColor.set(baseSpec.ringHex).lerp(new THREE.Color(altSpec.ringHex), midScrollBlend);
      accentSculptMat.color.lerp(targetAccentColor, colorLerp);
      ringMat1.color.lerp(targetRingColor, colorLerp);
      rimLight.color.lerp(targetAccentColor, colorLerp);
      ptrLight.color.lerp(targetRingColor, lightLerp);

      // Adapt rounded metallic card bezel & anti-glare backlight cleanly between Light & Dark Studio
      targetChassisColor.set(isDark ? '#32417d' : '#1b2242');
      targetBezelColor.set(isDark ? '#98a8dd' : '#242e57');
      targetTrimColor.set(isDark ? '#7d92ff' : '#435bff');
      cardChassisMat.color.lerp(targetChassisColor, lightLerp);
      cardBezelMat.color.lerp(targetBezelColor, lightLerp);
      cardTrimMat.color.lerp(targetTrimColor, lightLerp);

      ambient.intensity += ((isDark ? 0.42 : 0.48) - ambient.intensity) * lightLerp;
      keyLight.intensity += ((isDark ? 1.62 : 1.38) - keyLight.intensity) * lightLerp;
      rimLight.intensity += ((isDark ? 2.9 : 1.5) * baseSpec.accentIntensity - rimLight.intensity) * lightLerp;
      ptrLight.position.lerp(new THREE.Vector3(pointerWorld.x, pointerWorld.y, 4.6), lightLerp);
      ptrLight.intensity = (isDark ? 12 : 5.2) * baseSpec.accentIntensity + shockStrength * 10;

      // Smooth 3D camera choreography across scenes & Landing scroll
      const scrollCamZ = curPreset === 'landing' ? Math.sin(curScroll * Math.PI) * 1.6 : 0;
      const scrollCamY = curPreset === 'landing' ? -curScroll * 1.25 : 0;
      targetCam.set(
        baseSpec.camPos[0] + pointerNdc.x * 0.44,
        baseSpec.camPos[1] + scrollCamY + pointerNdc.y * 0.3,
        baseSpec.camPos[2] + scrollCamZ,
      );
      camera.position.lerp(targetCam, colorLerp);
      camera.lookAt(0, scrollCamY * 0.35, 0);

      // Rotate sculptural orbital rings & tuck well behind cards so wires never cross tarot art
      const showCardsTarget =
        curPreset === 'oracle'
          ? 1
          : curPreset === 'landing'
            ? Math.max(0, 1 - curScroll * 2.55)
            : 0;
      cardPresence += (showCardsTarget - cardPresence) * lightLerp;

      const arcCenterX = showCardsTarget > 0.25 && isWide ? offsetX : 0;
      const orbitalTargetZ = showCardsTarget > 0.25 ? -4.8 : -0.6;
      orbitalGroup.position.x += (arcCenterX - orbitalGroup.position.x) * colorLerp;
      orbitalGroup.position.z += (orbitalTargetZ - orbitalGroup.position.z) * colorLerp;
      orbitalGroup.rotation.y += dt * 0.09 * baseSpec.speedMult;
      ring1.rotation.z = 0.15 + t * 0.08 * baseSpec.speedMult;
      ring1.rotation.x = 1.12 + pointerNdc.y * 0.18 + midScrollBlend * 0.4;
      ring2.rotation.z = -0.35 - t * 0.11 * baseSpec.speedMult;
      ring2.rotation.y = 0.52 + pointerNdc.x * 0.22;

      // Update 22 Glossy 3D Sculptural Physics Bodies morphing smoothly into active chapter formation
      // Aspect-aware horizontal compression keeps all 22 3D spheres visibly framed on narrow mobile portrait screens!
      const isPortrait = camera.aspect < 0.85;
      const xSpreadScale = Math.min(1, Math.max(0.42, camera.aspect / 1.15));
      const ySpreadScale = isPortrait ? 1.15 : 1.0;
      const count = bodies.length;
      for (let i = 0; i < count; i += 1) {
        const b = bodies[i];
        computeFormationHome(curPreset, i, count, t, curScroll, tmpTargetHome);
        if (isPortrait) {
          tmpTargetHome.x = (tmpTargetHome.x - (curPreset === 'oracle' || curPreset === 'landing' ? 0.65 : 0)) * xSpreadScale;
        } else {
          tmpTargetHome.x *= xSpreadScale;
        }
        tmpTargetHome.y *= ySpreadScale;

        const driftAmp = baseSpec.speedMult;
        const driftX = Math.cos(t * b.orbitSpeed * driftAmp + b.phase) * (isPortrait ? 0.22 : 0.36);
        const driftY = Math.sin(t * b.orbitSpeed * 1.15 * driftAmp + b.phase) * 0.3;
        const driftZ = Math.sin(t * 0.35 + b.phase) * 0.34;

        // Smooth spring morph toward the active page's 3D formation
        b.vel.x += (tmpTargetHome.x + driftX - b.pos.x) * 0.024;
        b.vel.y += (tmpTargetHome.y + driftY - b.pos.y) * 0.024;
        b.vel.z += (tmpTargetHome.z + driftZ - b.pos.z) * 0.024;

        // Real 3D Pointer Repulsion Field
        tmpDelta.copy(b.pos).sub(pointerWorld);
        tmpDelta.z *= 0.45;
        const dist = tmpDelta.length();
        const repulseRadius = 2.65;
        if (dist < repulseRadius && dist > 0.001) {
          const force = ((repulseRadius - dist) / repulseRadius) * 0.14;
          tmpDelta.normalize();
          b.vel.addScaledVector(tmpDelta, force);
          b.rotVel.x += tmpDelta.y * force * 4.2;
          b.rotVel.y -= tmpDelta.x * force * 4.2;
        }

        // Pairwise Sphere Collision
        for (let j = i + 1; j < count; j += 1) {
          const other = bodies[j];
          tmpDelta.copy(b.pos).sub(other.pos);
          const d = tmpDelta.length();
          const minDist = b.radius + other.radius + 0.14;
          if (d < minDist && d > 0.001) {
            const push = (minDist - d) * 0.055;
            tmpDelta.normalize();
            b.vel.addScaledVector(tmpDelta, push);
            other.vel.addScaledVector(tmpDelta, -push);
          }
        }

        b.vel.multiplyScalar(0.9);
        b.pos.add(b.vel);
        b.mesh.position.copy(b.pos);

        b.rotVel.multiplyScalar(0.975);
        b.mesh.rotation.x += (b.rotVel.x + 0.24 * baseSpec.speedMult) * dt;
        b.mesh.rotation.y += (b.rotVel.y + 0.3 * baseSpec.speedMult) * dt;
        b.mesh.rotation.z += b.rotVel.z * dt;
      }

      // Smooth fade/scale/glide for the 7 Rounded Metallic-Bezel 3D Tarot Monoliths
      const cardsVisible = cardPresence > 0.015;
      cardGroup.visible = cardsVisible;
      if (cardsVisible) {
        const total = cardRoots.length;
        let diff = propsRef.current.activeSlot - currentArcSlot;
        while (diff > total / 2) diff -= total;
        while (diff < -total / 2) diff += total;
        currentArcSlot += (diff + dragOffset) * 0.11;
        currentFlip += (flipTargetRef.current - currentFlip) * 0.12;

        const baseScale = (isWide ? 0.96 : 0.64) * (0.55 + 0.45 * cardPresence);
        const exitLiftY = (1 - cardPresence) * 2.4;
        const exitBackZ = -(1 - cardPresence) * 3.8;
        const arcOffsetY = (isWide ? 0.16 : 1.78) + exitLiftY;

        cardGroup.position.x += (arcCenterX - cardGroup.position.x) * 0.1;
        cardGroup.position.y += (arcOffsetY - cardGroup.position.y) * 0.12;
        cardGroup.position.z += (exitBackZ - cardGroup.position.z) * 0.12;

        // Smooth material fade-in / fade-out + theme-adaptive art luminance
        const solidDepth = cardPresence > 0.88;
        const targetArtEmissive = isDark ? 0.16 : 0.05;
        cardChassisMat.opacity = cardPresence;
        cardChassisMat.depthWrite = solidDepth;
        cardBezelMat.opacity = cardPresence;
        cardBezelMat.depthWrite = solidDepth;
        cardTrimMat.opacity = cardPresence;
        cardTrimMat.depthWrite = solidDepth;
        cardBackMat.opacity = cardPresence;
        cardBackMat.depthWrite = solidDepth;
        cardBackMat.emissiveIntensity += ((isDark ? 0.14 : 0.04) - cardBackMat.emissiveIntensity) * 0.08;

        for (let i = 0; i < total; i += 1) {
          cardFrontMats[i].opacity = cardPresence;
          cardFrontMats[i].depthWrite = solidDepth;
          cardFrontMats[i].emissiveIntensity += (targetArtEmissive - cardFrontMats[i].emissiveIntensity) * 0.08;
          const cardObj = cardRoots[i];
          let rel = i - currentArcSlot;
          while (rel > total / 2) rel -= total;
          while (rel < -total / 2) rel += total;

          const absRel = Math.abs(rel);
          const isCenter = absRel < 0.45;
          const isHovered = hoveredSlot === i && cardPresence > 0.6;

          const tx = rel * (isWide ? 1.84 : 1.42);
          const ty = -absRel * absRel * 0.16 + Math.sin(t * 1.45 + i) * 0.07 + (isHovered ? 0.14 : 0);
          const tz = 1.45 - absRel * 1.55 + (isHovered ? 0.38 : 0) + (isCenter ? Math.sin(currentFlip) * 0.55 : 0);

          cardObj.position.x += (tx - cardObj.position.x) * 0.16;
          cardObj.position.y += (ty - cardObj.position.y) * 0.16;
          cardObj.position.z += (tz - cardObj.position.z) * 0.16;

          const targetRotY =
            -rel * 0.52 +
            (1 - cardPresence) * 0.65 +
            (isCenter ? currentFlip + pointerNdc.x * 0.22 : pointerNdc.x * 0.08);
          const targetRotX = isCenter ? -pointerNdc.y * 0.16 : -pointerNdc.y * 0.06;
          const targetRotZ = -rel * 0.08;

          cardObj.rotation.x += (targetRotX - cardObj.rotation.x) * 0.14;
          cardObj.rotation.y += (targetRotY - cardObj.rotation.y) * 0.14;
          cardObj.rotation.z += (targetRotZ - cardObj.rotation.z) * 0.14;

          const s = baseScale * Math.max(0.68, 1 - absRel * 0.16) * (isHovered ? 1.04 : 1);
          cardObj.scale.setScalar(s);
          cardObj.visible = absRel < 1.62;
        }
      }

      renderer.render(scene, camera);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    if (reducedMotion) {
      animate(performance.now());
    } else {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      dispatchCursorLabel('');
      ro?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);

      fluidGeo.dispose();
      fluidMat.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      sculptGeos.forEach((g) => g.dispose());
      sculptMats.forEach((m) => m.dispose());
      cardChassisGeo.dispose();
      cardBezelGeo.dispose();
      cardTrimGeo.dispose();
      artPlateGeo.dispose();
      cardChassisMat.dispose();
      cardBezelMat.dispose();
      cardTrimMat.dispose();
      cardBackMat.dispose();
      cardFrontMats.forEach((m) => m.dispose());
      loadedTextures.forEach((t) => t.dispose());
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_68%_46%,rgba(26,47,251,0.18),transparent_55%)]"
      />
    );
  }

  const interactiveStage = preset === 'oracle' || (preset === 'landing' && scrollProgress < 0.36);

  return (
    <div
      ref={hostRef}
      aria-label={interactiveStage ? '三维交互雕塑塔罗画布，可拖拽旋转或点击翻转' : undefined}
      aria-hidden={!interactiveStage ? true : undefined}
      className={`fixed inset-0 z-0 h-full w-full ${interactiveStage ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
    />
  );
}
