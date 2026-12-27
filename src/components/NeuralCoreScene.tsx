import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  type SkillModeId,
  computeOrbitScrollOffset,
  dampValue,
  getSkillMode,
} from '../utils/portfolioConfig';

interface NeuralCoreSceneProps {
  activeMode: SkillModeId;
}

// Reusable scratch objects outside render loop to guarantee zero per-frame GC
const _targetAccent = new THREE.Color();
const _targetSecondary = new THREE.Color();
const _targetEmissive = new THREE.Color();
const _currentAccent = new THREE.Color('#38BDF8');
const _currentSecondary = new THREE.Color('#6366F1');
const _currentEmissive = new THREE.Color('#0EA5E9');
const _dummyObj = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererInfo = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererInfo);
  } catch {
    return true;
  }
}

function createGlowParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const center = size / 2;
    const grad = ctx.createRadialGradient(center, center, 0, center, center, center);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.24, 'rgba(224, 242, 254, 0.88)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.25)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function extractUniqueVertices(geometry: THREE.BufferGeometry): THREE.Vector3[] {
  const pos = geometry.attributes.position;
  const seen = new Set<string>();
  const vertices: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 100)}_${Math.round(y * 100)}_${Math.round(z * 100)}`;
    if (!seen.has(key)) {
      seen.add(key);
      vertices.push(new THREE.Vector3(x, y, z));
    }
  }
  return vertices;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function NeuralCoreScene({ activeMode }: NeuralCoreSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeModeRef = useRef<SkillModeId>(activeMode);
  const [webglReady, setWebglReady] = useState(false);
  const [webglFallback, setWebglFallback] = useState(false);

  // Sync React prop into ref without ever tearing down the WebGL renderer
  useEffect(() => {
    activeModeRef.current = activeMode;
  }, [activeMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    document.documentElement.dataset.softwareGl = isSoftwareGl ? 'true' : 'false';

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = false;
    renderer.setClearColor(0x050816, 0);

    const canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('data-testid', 'neural-core-canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    // Track disposable resources for clean unmount
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
      geometriesToDispose.push(geo);
      return geo;
    };
    const trackMat = <T extends THREE.Material>(mat: T): T => {
      materialsToDispose.push(mat);
      return mat;
    };

    // Scene & atmospheric depth fog matching obsidian background
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050816, 0.042);

    // Studio environment reflection for crisp crystal & metallic specular highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();
    texturesToDispose.push(envTarget.texture);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0.25, width >= 1024 ? 9.8 : 10.6);

    // Balanced 3-point + hemisphere cyber-executive lighting rig
    const hemiLight = new THREE.HemisphereLight(0x818cf8, 0x050816, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.55);
    keyLight.position.set(6, 7, 8);
    scene.add(keyLight);

    const accentPoint = new THREE.PointLight(0x38bdf8, 22, 24, 1.5);
    accentPoint.position.set(2.8, 2.2, 4.2);
    scene.add(accentPoint);

    const rimPoint = new THREE.PointLight(0x6366f1, 18, 26, 1.5);
    rimPoint.position.set(-4.5, -2.5, -3.5);
    scene.add(rimPoint);

    const coreLight = new THREE.PointLight(0x0ea5e9, 14, 14, 1.6);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // Root hero assembly
    const neuralAssembly = new THREE.Group();
    const initialIsDesktop = width >= 1024;
    neuralAssembly.position.set(initialIsDesktop ? 2.05 : 0, initialIsDesktop ? 0.2 : 0.65, 0);
    scene.add(neuralAssembly);

    // 1. AI Neural Core composite group
    const coreGroup = new THREE.Group();
    neuralAssembly.add(coreGroup);

    // Outer geodesic icosahedron wireframe cage
    const outerIcoGeo = trackGeo(new THREE.IcosahedronGeometry(1.88, 1));
    const outerIcoEdgesGeo = trackGeo(new THREE.EdgesGeometry(outerIcoGeo));
    const outerWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.62,
      })
    );
    const outerWire = new THREE.LineSegments(outerIcoEdgesGeo, outerWireMat);
    coreGroup.add(outerWire);

    // Subtle translucent outer faceted shell catching specular reflections
    const outerFacetMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b1730,
        metalness: 0.2,
        roughness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.14,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        flatShading: true,
      })
    );
    const outerFacetMesh = new THREE.Mesh(outerIcoGeo, outerFacetMat);
    coreGroup.add(outerFacetMesh);

    // Instanced luminous nodes anchored to outer icosahedron vertices
    const uniqueVerts = extractUniqueVertices(outerIcoGeo);
    const nodeGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 10));
    const nodeMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      })
    );
    const vertexNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, uniqueVerts.length);
    uniqueVerts.forEach((v, i) => {
      _dummyObj.position.copy(v);
      const scale = 0.78 + (i % 3) * 0.22;
      _dummyObj.scale.setScalar(scale);
      _dummyObj.updateMatrix();
      vertexNodes.setMatrixAt(i, _dummyObj.matrix);
    });
    vertexNodes.instanceMatrix.needsUpdate = true;
    vertexNodes.computeBoundingSphere();
    coreGroup.add(vertexNodes);

    // Secondary counter-rotating dodecahedron structural lattice
    const midGroup = new THREE.Group();
    coreGroup.add(midGroup);

    const midDodecaGeo = trackGeo(new THREE.DodecahedronGeometry(1.26, 0));
    const midEdgesGeo = trackGeo(new THREE.EdgesGeometry(midDodecaGeo));
    const midWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x6366f1,
        transparent: true,
        opacity: 0.85,
      })
    );
    const midWire = new THREE.LineSegments(midEdgesGeo, midWireMat);
    midGroup.add(midWire);

    // Precision metallic gyroscopic bracket arcs inside mid shell
    const arcGeo = trackGeo(new THREE.TorusGeometry(1.48, 0.018, 10, 48, Math.PI * 0.62));
    const arcMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.78,
        toneMapped: false,
      })
    );
    for (let i = 0; i < 3; i++) {
      const arc = new THREE.Mesh(arcGeo, arcMat);
      arc.rotation.set(i * (Math.PI / 3), i * 1.05, i * 0.6);
      midGroup.add(arc);
    }

    // Inner faceted crystal octahedron + glowing core heart
    const crystalGroup = new THREE.Group();
    coreGroup.add(crystalGroup);

    const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.86, 0));
    const crystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.62,
        metalness: 0.15,
        roughness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        flatShading: true,
        transmission: isSoftwareGl ? 0 : 0.62,
        ior: 1.85,
        thickness: 1.1,
        transparent: true,
        opacity: isSoftwareGl ? 0.68 : 0.92,
      })
    );
    const crystalMesh = new THREE.Mesh(crystalGeo, crystalMat);
    crystalMesh.scale.set(0.92, 1.16, 0.92);
    crystalGroup.add(crystalMesh);

    const crystalEdgesGeo = trackGeo(new THREE.EdgesGeometry(crystalGeo));
    const crystalEdgeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.85,
      })
    );
    const crystalEdges = new THREE.LineSegments(crystalEdgesGeo, crystalEdgeMat);
    crystalEdges.scale.set(0.935, 1.175, 0.935);
    crystalGroup.add(crystalEdges);

    const heartGeo = trackGeo(new THREE.IcosahedronGeometry(0.36, 1));
    const heartMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.95,
        toneMapped: false,
      })
    );
    const heartMesh = new THREE.Mesh(heartGeo, heartMat);
    crystalGroup.add(heartMesh);

    // Procedural volumetric glow halo sprite behind core heart
    const particleTexture = createGlowParticleTexture();
    texturesToDispose.push(particleTexture);

    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: particleTexture,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const coreHalo = new THREE.Sprite(haloMat);
    coreHalo.scale.set(4.8, 4.8, 1);
    coreGroup.add(coreHalo);

    // 2. Three tilted orbital 3D rings with glowing satellite particles
    const ringConfigs = [
      {
        radius: 2.38,
        tube: 0.013,
        tilt: new THREE.Euler(Math.PI * 0.38, 0.24, 0.12),
        satelliteCount: 4,
      },
      {
        radius: 2.86,
        tube: 0.011,
        tilt: new THREE.Euler(Math.PI * 0.62, -0.52, -0.35),
        satelliteCount: 5,
      },
      {
        radius: 3.32,
        tube: 0.009,
        tilt: new THREE.Euler(Math.PI * 0.48, 0.95, 0.68),
        satelliteCount: 6,
      },
    ];

    const ringGroups: THREE.Group[] = [];
    const ringMaterials: THREE.MeshBasicMaterial[] = [];
    const ringHairlineMaterials: THREE.LineBasicMaterial[] = [];
    const baseRingTilts: THREE.Euler[] = [];

    const satGeo = trackGeo(new THREE.SphereGeometry(0.052, 12, 12));
    const satMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.96,
        toneMapped: false,
      })
    );

    ringConfigs.forEach((cfg, idx) => {
      const pivot = new THREE.Group();
      pivot.rotation.copy(cfg.tilt);
      baseRingTilts.push(cfg.tilt.clone());

      const torusGeo = trackGeo(new THREE.TorusGeometry(cfg.radius, cfg.tube, 10, 96));
      const torusMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: idx === 1 ? 0x6366f1 : 0x38bdf8,
          transparent: true,
          opacity: 0.72 - idx * 0.14,
          toneMapped: false,
        })
      );
      ringMaterials.push(torusMat);
      const torusMesh = new THREE.Mesh(torusGeo, torusMat);
      pivot.add(torusMesh);

      // Subtle companion orbital dashed/segmented hairline
      const hairlinePoints: THREE.Vector3[] = [];
      const segs = 90;
      const rOff = cfg.radius + 0.13;
      for (let s = 0; s < segs; s++) {
        if (s % 3 === 2) continue;
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 0.75) / segs) * Math.PI * 2;
        hairlinePoints.push(
          new THREE.Vector3(Math.cos(a0) * rOff, Math.sin(a0) * rOff, 0),
          new THREE.Vector3(Math.cos(a1) * rOff, Math.sin(a1) * rOff, 0)
        );
      }
      const hairlineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(hairlinePoints));
      const hairlineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: idx === 2 ? 0xa855f7 : 0x38bdf8,
          transparent: true,
          opacity: 0.34,
        })
      );
      ringHairlineMaterials.push(hairlineMat);
      pivot.add(new THREE.LineSegments(hairlineGeo, hairlineMat));

      // Orbiting satellite nodes
      const satMesh = new THREE.InstancedMesh(satGeo, satMat, cfg.satelliteCount);
      for (let s = 0; s < cfg.satelliteCount; s++) {
        const angle = (s / cfg.satelliteCount) * Math.PI * 2;
        _dummyObj.position.set(
          Math.cos(angle) * cfg.radius,
          Math.sin(angle) * cfg.radius,
          0
        );
        _dummyObj.scale.setScalar(s === 0 ? 1.35 : 0.78);
        _dummyObj.updateMatrix();
        satMesh.setMatrixAt(s, _dummyObj.matrix);
      }
      satMesh.instanceMatrix.needsUpdate = true;
      satMesh.computeBoundingSphere();
      pivot.add(satMesh);

      neuralAssembly.add(pivot);
      ringGroups.push(pivot);
    });

    // 3. Neural Particle Space (stars + luminous depth nodes + subtle filaments)
    const rand = createSeededRandom(20070927);

    const starCount = 460;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const colorChoices = [
      new THREE.Color('#38BDF8'),
      new THREE.Color('#6366F1'),
      new THREE.Color('#A855F7'),
      new THREE.Color('#E0F2FE'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 4.6 + rand() * 14.5;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.72;
      starPositions[i * 3 + 2] = r * Math.cos(phi) - 2.0;

      const c = colorChoices[Math.floor(rand() * colorChoices.length)];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = trackGeo(new THREE.BufferGeometry());
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    const starMat = trackMat(
      new THREE.PointsMaterial({
        size: 0.19,
        map: particleTexture,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      })
    );
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Subtle nearby neural filaments around core orbit
    const constellationNodes: THREE.Vector3[] = [];
    for (let i = 0; i < 28; i++) {
      const r = 4.0 + rand() * 2.1;
      const a = (i / 28) * Math.PI * 2 + rand() * 0.3;
      const y = (rand() - 0.5) * 4.4;
      const z = (rand() - 0.5) * 3.8;
      constellationNodes.push(new THREE.Vector3(Math.cos(a) * r, y, z));
    }
    const lineCoords: number[] = [];
    for (let i = 0; i < constellationNodes.length; i++) {
      for (let j = i + 1; j < constellationNodes.length; j++) {
        const dist = constellationNodes[i].distanceTo(constellationNodes[j]);
        if (dist < 2.6) {
          lineCoords.push(
            constellationNodes[i].x,
            constellationNodes[i].y,
            constellationNodes[i].z,
            constellationNodes[j].x,
            constellationNodes[j].y,
            constellationNodes[j].z
          );
        }
      }
    }
    const filamentGeo = trackGeo(new THREE.BufferGeometry());
    filamentGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
    const filamentMat = trackMat(
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.14,
      })
    );
    const filamentLines = new THREE.LineSegments(filamentGeo, filamentMat);
    neuralAssembly.add(filamentLines);

    // Interaction state (pointer parallax, touch drag, scroll offset)
    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerX = 0;
    let pointerY = 0;
    let touchLastX: number | null = null;
    let touchLastY: number | null = null;
    let scrollTargetY = window.scrollY || 0;
    let smoothScrollY = scrollTargetY;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTargetX = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTargetY = THREE.MathUtils.clamp(ny, -1, 1);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && touchLastX !== null && touchLastY !== null) {
        const dx = (e.touches[0].clientX - touchLastX) / Math.max(1, window.innerWidth);
        const dy = (e.touches[0].clientY - touchLastY) / Math.max(1, window.innerHeight);
        pointerTargetX = THREE.MathUtils.clamp(pointerTargetX + dx * 2.2, -1, 1);
        pointerTargetY = THREE.MathUtils.clamp(pointerTargetY + dy * 1.8, -1, 1);
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
      }
    };

    const handleTouchEnd = () => {
      touchLastX = null;
      touchLastY = null;
    };

    const handleScroll = () => {
      scrollTargetY = window.scrollY || 0;
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglFallback(true);
    };

    const handleContextRestored = () => {
      setWebglFallback(false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Pre-warm shaders on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Continuous smooth animation loop with software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTimestamp = performance.now();
    let elapsed = 0;
    let currentRotSpeed = 1.0;
    let currentPulseSpeed = 1.15;
    let currentPulseAmp = 0.045;
    let currentCoreScale = 1.0;
    const currentRingSpeeds: [number, number, number] = [0.36, -0.28, 0.22];
    const currentTiltOffsets: [number, number, number] = [0, 0, 0];

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;
      const motionFactor = prefersReducedMotion ? 0.15 : 1;
      elapsed += dt * motionFactor;

      // Interpolate toward active skill mode preset
      const preset = getSkillMode(activeModeRef.current);
      _targetAccent.set(preset.accentHex);
      _targetSecondary.set(preset.secondaryHex);
      _targetEmissive.set(preset.coreEmissiveHex);

      const colorLambda = 4.2;
      const colorStep = 1 - Math.exp(-colorLambda * dt);
      _currentAccent.lerp(_targetAccent, colorStep);
      _currentSecondary.lerp(_targetSecondary, colorStep);
      _currentEmissive.lerp(_targetEmissive, colorStep);

      currentRotSpeed = dampValue(currentRotSpeed, preset.rotationSpeed, 3.8, dt);
      currentPulseSpeed = dampValue(currentPulseSpeed, preset.pulseSpeed, 3.8, dt);
      currentPulseAmp = dampValue(currentPulseAmp, preset.pulseAmplitude, 3.8, dt);
      currentCoreScale = dampValue(currentCoreScale, preset.coreScale, 3.5, dt);

      // Update synced 3D colors
      outerWireMat.color.copy(_currentAccent);
      midWireMat.color.copy(_currentSecondary);
      nodeMat.color.copy(_currentAccent);
      satMat.color.copy(_currentAccent).lerp(new THREE.Color('#FFFFFF'), 0.45);
      arcMat.color.copy(_currentAccent);
      crystalMat.color.copy(_currentAccent);
      crystalMat.emissive.copy(_currentEmissive);
      heartMat.color.copy(_currentAccent).lerp(new THREE.Color('#FFFFFF'), 0.65);
      haloMat.color.copy(_currentAccent);
      filamentMat.color.copy(_currentAccent);
      accentPoint.color.copy(_currentAccent);
      rimPoint.color.copy(_currentSecondary);
      coreLight.color.copy(_currentEmissive);

      ringMaterials[0].color.copy(_currentAccent);
      ringMaterials[1].color.copy(_currentSecondary);
      ringMaterials[2].color.copy(_currentAccent).lerp(_currentSecondary, 0.55);

      ringHairlineMaterials[0].color.copy(_currentAccent);
      ringHairlineMaterials[1].color.copy(_currentSecondary);
      ringHairlineMaterials[2].color.copy(_currentAccent);

      // Smooth pointer & scroll damping
      pointerX = dampValue(pointerX, pointerTargetX, 3.2, dt);
      pointerY = dampValue(pointerY, pointerTargetY, 3.2, dt);
      smoothScrollY = dampValue(smoothScrollY, scrollTargetY, 4.0, dt);

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const scrollState = computeOrbitScrollOffset(smoothScrollY, maxScroll);

      // Shift Neural Core subtly from right-hero showcase to centered backdrop behind 3 skill cards
      const isDesktop = window.innerWidth >= 1024;
      const desiredX = isDesktop
        ? THREE.MathUtils.lerp(2.25, 0, scrollState.progress * 1.15)
        : 0.45;
      const desiredY = isDesktop
        ? scrollState.targetY + Math.sin(elapsed * 0.55) * 0.1
        : 0.25 - scrollState.progress * 0.95 + Math.sin(elapsed * 0.55) * 0.08;
      const desiredZ = isDesktop ? THREE.MathUtils.lerp(0.05, -1.65, scrollState.progress) : -1.8;

      neuralAssembly.position.x = dampValue(neuralAssembly.position.x, desiredX, 3.4, dt);
      neuralAssembly.position.y = dampValue(neuralAssembly.position.y, desiredY, 3.4, dt);
      neuralAssembly.position.z = dampValue(neuralAssembly.position.z, desiredZ, 3.4, dt);

      // Smooth scale responsiveness on smaller screens
      const targetAssemblyScale = isDesktop ? 0.96 : 0.62;
      const nextScale = dampValue(neuralAssembly.scale.x, targetAssemblyScale, 4.0, dt);
      neuralAssembly.scale.setScalar(nextScale);

      // Continuous rotation + pulse kinematics
      const pulse = 1 + Math.sin(elapsed * currentPulseSpeed) * currentPulseAmp;
      coreGroup.rotation.y += dt * 0.28 * currentRotSpeed * motionFactor;
      coreGroup.rotation.x += dt * 0.14 * currentRotSpeed * motionFactor;
      coreGroup.scale.setScalar(currentCoreScale * (0.98 + pulse * 0.02));
      coreHalo.scale.set(4.5 * pulse, 4.5 * pulse, 1);

      midGroup.rotation.y -= dt * 0.34 * currentRotSpeed * motionFactor;
      midGroup.rotation.z += dt * 0.18 * currentRotSpeed * motionFactor;

      crystalGroup.rotation.y += dt * 0.55 * currentRotSpeed * motionFactor;
      crystalGroup.rotation.x = Math.sin(elapsed * 0.7) * 0.28;
      heartMesh.scale.setScalar(pulse * 1.08);
      coreLight.intensity = 12 + Math.sin(elapsed * currentPulseSpeed) * 5;

      // Scroll influence on overall assembly angle
      neuralAssembly.rotation.x = scrollState.scrollRotX + pointerY * 0.12;
      neuralAssembly.rotation.y = scrollState.scrollRotY + pointerX * 0.16;

      // 3 tilted orbital rings rotating on distinct axes & mode speeds
      ringGroups.forEach((ring, i) => {
        currentRingSpeeds[i] = dampValue(
          currentRingSpeeds[i],
          preset.ringSpeeds[i],
          3.2,
          dt
        );
        currentTiltOffsets[i] = dampValue(
          currentTiltOffsets[i],
          preset.orbitTiltOffset[i],
          2.6,
          dt
        );
        ring.rotation.x = baseRingTilts[i].x + currentTiltOffsets[i];
        ring.rotation.y = baseRingTilts[i].y + currentTiltOffsets[i] * 0.5;
        ring.rotation.z += dt * currentRingSpeeds[i] * motionFactor;
      });

      // Gentle neural particle field drift
      starField.rotation.y += dt * 0.022 * motionFactor;
      starField.rotation.x = pointerY * 0.045;
      filamentLines.rotation.y -= dt * 0.045 * motionFactor;

      // Smooth parallax camera tracking
      const targetCamX = pointerX * 0.85;
      const targetCamY = 0.22 - pointerY * 0.55;
      camera.position.x = dampValue(camera.position.x, targetCamX, 3.0, dt);
      camera.position.y = dampValue(camera.position.y, targetCamY, 3.0, dt);
      camera.lookAt(
        neuralAssembly.position.x * 0.22,
        neuralAssembly.position.y * 0.35,
        0
      );

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    // Draw first frame immediately and mark ready
    renderer.render(scene, camera);
    setWebglReady(true);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      scene.environment = null;
      renderer.dispose();

      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  const currentMode = getSkillMode(activeMode);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
      data-webgl-ready={webglReady ? 'true' : 'false'}
      data-webgl-fallback={webglFallback ? 'true' : 'false'}
    >
      {/* Dynamic subtle ambient CSS aura synced with active mode */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(circle at 72% 40%, rgba(${currentMode.accentRgb}, 0.16) 0%, transparent 48%), radial-gradient(circle at 18% 76%, rgba(99, 102, 241, 0.12) 0%, transparent 50%)`,
        }}
      />

      {/* Dedicated WebGL canvas mount outside React overlay state */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle CSS fallback orb only if WebGL is unavailable */}
      {webglFallback && (
        <div
          className="absolute right-[10%] top-[22%] w-[360px] h-[360px] rounded-full opacity-40"
          style={{
            background: `radial-gradient(circle, rgba(${currentMode.accentRgb}, 0.45) 0%, rgba(99, 102, 241, 0.18) 45%, transparent 72%)`,
          }}
        />
      )}

      {/* Measured contrast scrim so typography stays crisp on both desktop & mobile */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(105deg, rgba(5, 8, 22, 0.86) 0%, rgba(5, 8, 22, 0.58) 44%, rgba(5, 8, 22, 0.22) 100%)',
        }}
      />
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          background:
            'radial-gradient(ellipse 110% 60% at 30% 24%, rgba(5, 8, 22, 0.72) 0%, rgba(5, 8, 22, 0.25) 75%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-36"
        style={{
          background:
            'linear-gradient(to top, rgba(5, 8, 22, 0.85) 0%, transparent 100%)',
        }}
      />
    </div>
  );
}
