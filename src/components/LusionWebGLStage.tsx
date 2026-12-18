import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TAROT_CARDS, TAROT_CARD_BACK, resolveTarotArtwork } from '../lib/tarotDeck';
import { useAppContext } from '../store';

export const LUSION_SHOWCASE_INDICES = [17, 0, 2, 19, 18, 10, 1] as const;

export const LUSION_ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
] as const;

interface LusionWebGLStageProps {
  /** 'stage' renders full interactive 3D tarot monolith arc + 24 glossy physics sculptures;
   *  'ambient' keeps the fluid GLSL shader + drifting 3D physics sculptures behind subpages. */
  mode?: 'stage' | 'ambient';
  activeSlot?: number;
  onSlotChange?: (slot: number) => void;
  flipSignal?: number;
  burstSignal?: number;
  /** Offset center of the 3D tarot arc horizontally on wide desktop screens (default 1.55) */
  desktopArcOffsetX?: number;
}

interface SculptBody {
  mesh: THREE.Mesh;
  home: THREE.Vector3;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  radius: number;
  phase: number;
  orbitSpeed: number;
}

const FLUID_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uShock;
  uniform vec2 uShockPos;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float w1 = sin(pos.x * 0.42 + uTime * 0.55) * cos(pos.y * 0.36 - uTime * 0.42) * 0.48;
    float w2 = sin((pos.x * 0.25 - pos.y * 0.32) + uTime * 0.34) * 0.36;
    vec2 pWorld = (uPointer - 0.5) * vec2(18.0, 11.0);
    float dPtr = length(pos.xy - pWorld);
    float wake = exp(-dPtr * 0.32) * 0.72;

    vec2 sWorld = (uShockPos - 0.5) * vec2(18.0, 11.0);
    float dShock = length(pos.xy - sWorld);
    float ring = sin((dShock - (1.0 - uShock) * 14.0) * 2.4) * exp(-dShock * 0.24) * uShock * 1.1;

    float elev = w1 + w2 + wake + ring;
    pos.z += elev;
    vElev = elev;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLUID_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vElev;
  uniform float uTime;
  uniform float uDark;
  uniform vec2 uPointer;
  uniform float uShock;

  void main() {
    float wave = smoothstep(-0.85, 1.25, vElev);
    float ribbon = smoothstep(0.38, 0.92, sin(vUv.x * 9.0 + vElev * 2.4 - uTime * 0.45) * 0.5 + 0.5);
    float distPtr = length(vUv - uPointer);
    float ptrGlow = exp(-distPtr * 3.2);

    // Light Lusion Ice-Alabaster palette (linear RGB for ACES + sRGB output)
    vec3 lBase = vec3(0.84, 0.86, 0.95);
    vec3 lMid  = vec3(0.70, 0.74, 0.92);
    vec3 lCob  = vec3(0.03, 0.08, 0.88);
    vec3 lightCol = mix(lBase, lMid, wave * 0.55);
    lightCol = mix(lightCol, lCob, ribbon * 0.08 + ptrGlow * 0.10 + uShock * 0.08);

    // Dark Lusion Deep Velvet Obsidian palette (true deep #060812 in linear RGB)
    vec3 dBase = vec3(0.0025, 0.0032, 0.0075);
    vec3 dMid  = vec3(0.0075, 0.0115, 0.038);
    vec3 dCob  = vec3(0.025, 0.065, 0.78);
    vec3 dIce  = vec3(0.16, 0.24, 0.72);
    vec3 darkCol = mix(dBase, dMid, wave * 0.85);
    darkCol = mix(darkCol, dCob, ribbon * 0.14 + ptrGlow * 0.22 + uShock * 0.16);
    darkCol += dIce * pow(wave, 3.2) * 0.08;

    vec3 col = mix(lightCol, darkCol, uDark);
    gl_FragColor = vec4(col, 1.0);
  }
`;

function dispatchCursorLabel(label: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('lusion-cursor-label', { detail: label }));
}

export default function LusionWebGLStage({
  mode = 'stage',
  activeSlot = 0,
  onSlotChange,
  flipSignal = 0,
  burstSignal = 0,
  desktopArcOffsetX = 1.62,
}: LusionWebGLStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { theme } = useAppContext();
  const [webglFailed, setWebglFailed] = useState(false);

  const propsRef = useRef({
    mode,
    activeSlot,
    onSlotChange,
    theme,
    desktopArcOffsetX,
  });
  propsRef.current = { mode, activeSlot, onSlotChange, theme, desktopArcOffsetX };

  const flipTargetRef = useRef(0);
  const triggerShockRef = useRef<((nx?: number, ny?: number) => void) | null>(null);
  const prevFlipSignal = useRef(flipSignal);
  const prevBurstSignal = useRef(burstSignal);
  const prevActiveSlot = useRef(activeSlot);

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
      triggerShockRef.current?.(0.58, 0.48);
    }
  }, [burstSignal]);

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
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 0, 11.4);

    // Procedural Studio HDR Reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    // Studio Lighting Rig
    const ambient = new THREE.AmbientLight('#dce2ff', 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.2);
    keyLight.position.set(5, 7, 9);
    scene.add(keyLight);

    const cobaltRim = new THREE.DirectionalLight('#2340ff', 2.4);
    cobaltRim.position.set(-7, -3, 4);
    scene.add(cobaltRim);

    const ptrLight = new THREE.PointLight('#4c67ff', 14, 18, 1.5);
    ptrLight.position.set(2, 1, 6);
    scene.add(ptrLight);

    // 1. Custom GLSL Liquid Silk-Plasma Backplane
    const fluidGeo = new THREE.PlaneGeometry(34, 22, 64, 42);
    const fluidUniforms = {
      uTime: { value: 0 },
      uDark: { value: propsRef.current.theme === 'dark' ? 1.0 : 0.0 },
      uPointer: { value: new THREE.Vector2(0.62, 0.5) },
      uShock: { value: 0.0 },
      uShockPos: { value: new THREE.Vector2(0.55, 0.5) },
    };
    const fluidMat = new THREE.ShaderMaterial({
      vertexShader: FLUID_VERT,
      fragmentShader: FLUID_FRAG,
      uniforms: fluidUniforms,
      depthWrite: false,
    });
    const fluidMesh = new THREE.Mesh(fluidGeo, fluidMat);
    fluidMesh.position.set(0, 0, -6.5);
    scene.add(fluidMesh);

    // 2. Sculptural Orbital Wire Rings
    const orbitalGroup = new THREE.Group();
    const ringGeo1 = new THREE.TorusGeometry(4.3, 0.014, 12, 120);
    const ringGeo2 = new THREE.TorusGeometry(3.25, 0.011, 12, 100);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: '#1a2ffb',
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
    scene.add(orbitalGroup);

    // 3. Lusion Signature 24 Glossy 3D Sculptural Physics Bodies
    const chromeMat = new THREE.MeshPhysicalMaterial({
      color: '#edf1ff',
      metalness: 0.98,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.5,
    });
    const cobaltMat = new THREE.MeshPhysicalMaterial({
      color: '#1a2ffb',
      metalness: 0.25,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      iridescence: 0.55,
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
      iridescence: 0.9,
      iridescenceIOR: 1.3,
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
    const sculptMats = [chromeMat, cobaltMat, obsidianChromeMat, crystalGlassMat];

    const bodies: SculptBody[] = [];
    const sculptGroup = new THREE.Group();
    const BODY_COUNT = 22;

    for (let i = 0; i < BODY_COUNT; i += 1) {
      const angle = (i / BODY_COUNT) * Math.PI * 2 + (i % 3) * 0.25;
      const ringRadiusX = 4.4 + (i % 4) * 1.1;
      const ringRadiusY = 2.6 + ((i + 1) % 3) * 1.05;
      const hx = Math.cos(angle) * ringRadiusX + 0.8;
      const hy = Math.sin(angle) * ringRadiusY;
      // Keep shapes on the left text zone further back in Z so typography stays razor legible
      const z = (hx < -0.6 ? -3.4 : -2.2) + (i % 4) * 0.65;

      const geo = sculptGeos[i % sculptGeos.length];
      const mat = sculptMats[i % sculptMats.length];
      const mesh = new THREE.Mesh(geo, mat);
      const scale = 0.62 + ((i * 37) % 100) / 145;
      mesh.scale.setScalar(scale);
      mesh.position.set(hx, hy, z);
      mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
      sculptGroup.add(mesh);

      bodies.push({
        mesh,
        home: new THREE.Vector3(hx, hy, z),
        pos: new THREE.Vector3(hx, hy, z),
        vel: new THREE.Vector3(0, 0, 0),
        rotVel: new THREE.Vector3(
          (i % 2 === 0 ? 1 : -1) * (0.28 + (i % 5) * 0.08),
          (i % 3 === 0 ? -1 : 1) * (0.34 + (i % 4) * 0.07),
          0.16,
        ),
        radius: 0.46 * scale,
        phase: i * 0.65,
        orbitSpeed: 0.22 + (i % 4) * 0.06,
      });
    }
    scene.add(sculptGroup);

    // 4. Real 3D Extruded Physical Tarot Monolith Gallery Arc
    const cardGroup = new THREE.Group();
    const cardMeshes: THREE.Mesh[] = [];
    const cardEdgeMat = new THREE.MeshPhysicalMaterial({
      color: '#2d3f9e',
      metalness: 0.92,
      roughness: 0.16,
      clearcoat: 0.8,
      envMapIntensity: 1.4,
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
    const cardBackMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.28,
      metalness: 0.18,
      clearcoat: 0.75,
      clearcoatRoughness: 0.14,
    });

    const cardGeo = new THREE.BoxGeometry(2.52, 3.78, 0.085);
    const cardFrontMats: THREE.MeshPhysicalMaterial[] = [];

    LUSION_SHOWCASE_INDICES.forEach((cardIndex, slotIdx) => {
      const cardData = TAROT_CARDS[cardIndex] ?? TAROT_CARDS[17];
      const frontTex = loadCardTex(resolveTarotArtwork(cardData.image, 640));
      const frontMat = new THREE.MeshPhysicalMaterial({
        map: frontTex,
        roughness: 0.22,
        metalness: 0.08,
        clearcoat: 0.85,
        clearcoatRoughness: 0.1,
        envMapIntensity: 1.15,
      });
      cardFrontMats.push(frontMat);

      // BoxGeometry faces: +x, -x, +y, -y, +z (front), -z (back)
      const mesh = new THREE.Mesh(cardGeo, [
        cardEdgeMat,
        cardEdgeMat,
        cardEdgeMat,
        cardEdgeMat,
        frontMat,
        cardBackMat,
      ]);
      mesh.userData = { slotIdx, cardIndex };
      cardGroup.add(mesh);
      cardMeshes.push(mesh);
    });
    scene.add(cardGroup);

    // Interactive State (Pointer, Drag Orbit, Raycasting, Shockwave)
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

    const triggerShock = (nx = pointerUv.x, ny = pointerUv.y) => {
      shockStrength = 1.0;
      fluidUniforms.uShockPos.value.set(nx, 1 - ny);
      const origin = new THREE.Vector3((nx - 0.5) * 12, (0.5 - ny) * 7, 0.5);
      for (const b of bodies) {
        const dir = b.pos.clone().sub(origin);
        const dist = Math.max(0.6, dir.length());
        dir.normalize();
        b.vel.addScaledVector(dir, 0.34 / Math.sqrt(dist));
        b.rotVel.x += (Math.random() - 0.5) * 2.4;
        b.rotVel.y += (Math.random() - 0.5) * 2.4;
      }
    };
    triggerShockRef.current = triggerShock;

    const isInteractiveDomTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(el?.closest?.('button, a, input, textarea, select, summary, [role="dialog"], [data-pet-interactive]'));
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (event.clientX - rect.left) / rect.width;
      const ny = (event.clientY - rect.top) / rect.height;
      pointerUv.set(Math.max(0, Math.min(1, nx)), Math.max(0, Math.min(1, ny)));
      pointerNdc.set(nx * 2 - 1, -(ny * 2 - 1));

      raycaster.setFromCamera(pointerNdc, camera);
      raycaster.ray.intersectPlane(dragPlane, pointerWorld);

      if (isDragging && propsRef.current.mode === 'stage') {
        const dx = event.clientX - dragStartX;
        if (Math.abs(dx) > 6) dragMoved = true;
        dragOffset = -dx / 240;
      }

      if (propsRef.current.mode === 'stage' && !isInteractiveDomTarget(event.target)) {
        const hits = raycaster.intersectObjects(cardMeshes, false);
        if (hits.length > 0) {
          const hitSlot = hits[0].object.userData.slotIdx as number;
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
      if (propsRef.current.mode !== 'stage') {
        triggerShock(pointerUv.x, pointerUv.y);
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
      const total = LUSION_SHOWCASE_INDICES.length;
      if (dragMoved && Math.abs(dragOffset) > 0.22) {
        const step = dragOffset > 0 ? 1 : -1;
        const next = (propsRef.current.activeSlot + step + total) % total;
        propsRef.current.onSlotChange?.(next);
      } else if (!dragMoved && !isInteractiveDomTarget(event.target)) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(cardMeshes, false);
        if (hits.length > 0) {
          const hitSlot = hits[0].object.userData.slotIdx as number;
          if (hitSlot === propsRef.current.activeSlot) {
            flipTargetRef.current = flipTargetRef.current === 0 ? Math.PI : 0;
            triggerShock(pointerUv.x, pointerUv.y);
          } else {
            propsRef.current.onSlotChange?.(hitSlot);
          }
        } else {
          triggerShock(pointerUv.x, pointerUv.y);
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

    const animate = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;
      const isDark = propsRef.current.theme === 'dark';
      const isStage = propsRef.current.mode === 'stage';
      const isWide = (container.clientWidth || window.innerWidth) >= 1024;

      // Smooth theme interpolation for GLSL fluid shader & studio rig
      const targetDark = isDark ? 1.0 : 0.0;
      fluidUniforms.uDark.value += (targetDark - fluidUniforms.uDark.value) * 0.08;
      fluidUniforms.uTime.value = t;
      fluidUniforms.uPointer.value.lerp(new THREE.Vector2(pointerUv.x, 1 - pointerUv.y), 0.08);
      shockStrength = Math.max(0, shockStrength - dt * 1.45);
      fluidUniforms.uShock.value = shockStrength;

      // Dynamic lighting tuning
      ambient.intensity = isDark ? 0.52 : 0.92;
      keyLight.intensity = isDark ? 2.15 : 2.55;
      cobaltRim.intensity = isDark ? 3.2 : 1.7;
      ptrLight.position.lerp(new THREE.Vector3(pointerWorld.x, pointerWorld.y, 5.2), 0.1);
      ptrLight.intensity = isDark ? 18 + shockStrength * 14 : 9 + shockStrength * 10;

      // Subtle camera parallax following pointer
      const targetCamX = pointerNdc.x * 0.42;
      const targetCamY = pointerNdc.y * 0.28;
      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      // Rotate sculptural orbital rings
      const arcCenterX = isStage && isWide ? propsRef.current.desktopArcOffsetX : 0;
      orbitalGroup.position.x += (arcCenterX - orbitalGroup.position.x) * 0.06;
      ring1.rotation.z = 0.15 + t * 0.08;
      ring1.rotation.x = 1.12 + pointerNdc.y * 0.18;
      ring2.rotation.z = -0.35 - t * 0.11;
      ring2.rotation.y = 0.52 + pointerNdc.x * 0.22;

      // Update 22 Glossy 3D Sculptural Physics Bodies
      const count = bodies.length;
      for (let i = 0; i < count; i += 1) {
        const b = bodies[i];
        const driftX = Math.cos(t * b.orbitSpeed + b.phase) * 0.45;
        const driftY = Math.sin(t * (b.orbitSpeed * 1.15) + b.phase) * 0.38;
        const driftZ = Math.sin(t * 0.35 + b.phase) * 0.4;

        // Spring pull back to organic orbital anchor
        b.vel.x += (b.home.x + driftX - b.pos.x) * 0.022;
        b.vel.y += (b.home.y + driftY - b.pos.y) * 0.022;
        b.vel.z += (b.home.z + driftZ - b.pos.z) * 0.022;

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
            const push = (minDist - d) * 0.06;
            tmpDelta.normalize();
            b.vel.addScaledVector(tmpDelta, push);
            other.vel.addScaledVector(tmpDelta, -push);
          }
        }

        // Damping & integration
        b.vel.multiplyScalar(0.91);
        b.pos.add(b.vel);
        b.mesh.position.copy(b.pos);

        b.rotVel.multiplyScalar(0.975);
        b.mesh.rotation.x += (b.rotVel.x + 0.25) * dt;
        b.mesh.rotation.y += (b.rotVel.y + 0.32) * dt;
        b.mesh.rotation.z += b.rotVel.z * dt;
      }

      // Update 7 Real 3D Physical Tarot Monolith Cards
      cardGroup.visible = isStage;
      if (isStage) {
        const total = cardMeshes.length;
        // Shortest circular interpolation toward target slot
        let diff = propsRef.current.activeSlot - currentArcSlot;
        while (diff > total / 2) diff -= total;
        while (diff < -total / 2) diff += total;
        currentArcSlot += (diff + dragOffset) * 0.11;
        currentFlip += (flipTargetRef.current - currentFlip) * 0.12;

        const baseScale = isWide ? 0.96 : 0.64;
        const arcOffsetY = isWide ? 0.16 : 1.78;
        cardGroup.position.x += (arcCenterX - cardGroup.position.x) * 0.1;
        cardGroup.position.y += (arcOffsetY - cardGroup.position.y) * 0.1;

        for (let i = 0; i < total; i += 1) {
          const mesh = cardMeshes[i];
          let rel = i - currentArcSlot;
          while (rel > total / 2) rel -= total;
          while (rel < -total / 2) rel += total;

          const absRel = Math.abs(rel);
          const isCenter = absRel < 0.45;
          const isHovered = hoveredSlot === i;

          const tx = rel * (isWide ? 1.78 : 1.38);
          const ty = -absRel * absRel * 0.16 + Math.sin(t * 1.45 + i) * 0.07 + (isHovered ? 0.14 : 0);
          const tz = 1.45 - absRel * 1.55 + (isHovered ? 0.38 : 0) + (isCenter ? Math.sin(currentFlip) * 0.55 : 0);

          mesh.position.x += (tx - mesh.position.x) * 0.16;
          mesh.position.y += (ty - mesh.position.y) * 0.16;
          mesh.position.z += (tz - mesh.position.z) * 0.16;

          const targetRotY =
            -rel * 0.52 +
            (isCenter ? currentFlip + pointerNdc.x * 0.22 : pointerNdc.x * 0.08);
          const targetRotX = isCenter ? -pointerNdc.y * 0.16 : -pointerNdc.y * 0.06;
          const targetRotZ = -rel * 0.08;

          mesh.rotation.x += (targetRotX - mesh.rotation.x) * 0.14;
          mesh.rotation.y += (targetRotY - mesh.rotation.y) * 0.14;
          mesh.rotation.z += (targetRotZ - mesh.rotation.z) * 0.14;

          const s = baseScale * Math.max(0.68, 1 - absRel * 0.16) * (isHovered ? 1.04 : 1);
          mesh.scale.setScalar(s);
          mesh.visible = absRel < 1.62;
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
      cardGeo.dispose();
      cardEdgeMat.dispose();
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

  return (
    <div
      ref={hostRef}
      aria-label={mode === 'stage' ? '三维交互雕塑塔罗画布，可拖拽旋转或点击翻转' : undefined}
      aria-hidden={mode === 'ambient' ? true : undefined}
      className={`fixed inset-0 h-full w-full ${mode === 'stage' ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'}`}
    />
  );
}
