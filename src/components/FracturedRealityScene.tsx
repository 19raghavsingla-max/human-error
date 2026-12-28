import { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface FracturedRealitySceneProps {
  paused: boolean;
  onWebGLFailure: () => void;
}

interface ShardMeta {
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  driftDir: THREE.Vector3;
  phase: number;
  amp: number;
  spin: number;
}

function createSeededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.38)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an abstract, sculpted human-head-and-shoulders profile silhouette
 * built from faceted obsidian plates split along a central diagonal fracture fissure.
 */
function buildSculptureSlices(
  leftMat: THREE.MeshStandardMaterial,
  rightMat: THREE.MeshStandardMaterial,
  seamMat: THREE.MeshStandardMaterial,
  rand: () => number,
): { group: THREE.Group; shards: ShardMeta[]; geometries: THREE.BufferGeometry[] } {
  const group = new THREE.Group();
  const shards: ShardMeta[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  // Cross-section profile from upper shoulders up through neck, jaw, cheekbones, and crown
  const profile: Array<{ y: number; rx: number; rz: number; thickness: number }> = [
    { y: -1.55, rx: 1.55, rz: 0.72, thickness: 0.14 },
    { y: -1.32, rx: 1.38, rz: 0.66, thickness: 0.13 },
    { y: -1.10, rx: 1.05, rz: 0.56, thickness: 0.12 },
    { y: -0.90, rx: 0.52, rz: 0.44, thickness: 0.12 },
    { y: -0.72, rx: 0.44, rz: 0.42, thickness: 0.11 },
    { y: -0.52, rx: 0.52, rz: 0.52, thickness: 0.11 },
    { y: -0.32, rx: 0.66, rz: 0.66, thickness: 0.11 },
    { y: -0.10, rx: 0.76, rz: 0.74, thickness: 0.11 },
    { y: 0.12, rx: 0.80, rz: 0.78, thickness: 0.11 },
    { y: 0.34, rx: 0.82, rz: 0.80, thickness: 0.11 },
    { y: 0.56, rx: 0.80, rz: 0.78, thickness: 0.11 },
    { y: 0.78, rx: 0.74, rz: 0.72, thickness: 0.11 },
    { y: 0.98, rx: 0.62, rz: 0.60, thickness: 0.11 },
    { y: 1.16, rx: 0.44, rz: 0.44, thickness: 0.10 },
    { y: 1.30, rx: 0.24, rz: 0.25, thickness: 0.08 },
  ];

  // Create left & right fractured half-plates echoing the cover's diagonal split
  for (let i = 0; i < profile.length; i += 1) {
    const slice = profile[i];
    const fractureBias = (slice.y * 0.14); // diagonal fissure lean

    for (const side of [-1, 1] as const) {
      const geo = new THREE.CylinderGeometry(
        slice.rx * 0.96,
        slice.rx,
        slice.thickness,
        7,
        1,
        false,
        side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5,
        Math.PI - 0.12,
      );
      geometries.push(geo);

      const mesh = new THREE.Mesh(geo, side === -1 ? leftMat : rightMat);
      mesh.scale.set(1, 1, slice.rz / Math.max(0.01, slice.rx));

      const offsetGap = 0.055 + Math.abs(slice.y) * 0.025 + (rand() * 0.045);
      const basePos = new THREE.Vector3(
        side * offsetGap + fractureBias * 0.35 + (rand() - 0.5) * 0.03,
        slice.y,
        (rand() - 0.5) * 0.06,
      );
      const baseRot = new THREE.Euler(
        (rand() - 0.5) * 0.06,
        side * 0.06 + (rand() - 0.5) * 0.08,
        side * -0.02 + (rand() - 0.5) * 0.04,
      );
      mesh.position.copy(basePos);
      mesh.rotation.copy(baseRot);
      group.add(mesh);

      shards.push({
        mesh,
        basePos,
        baseRot,
        driftDir: new THREE.Vector3(side * 0.85, (rand() - 0.5) * 0.18, (rand() - 0.5) * 0.35).normalize(),
        phase: rand() * Math.PI * 2,
        amp: 0.022 + rand() * 0.04,
        spin: (rand() - 0.5) * 0.045,
      });
    }
  }

  // Central inner hairline fracture fissure glowing softly in muted crimson/brass
  const seamGeo = new THREE.PlaneGeometry(0.032, 2.9);
  geometries.push(seamGeo);
  const seam = new THREE.Mesh(seamGeo, seamMat);
  seam.position.set(0.01, -0.08, 0.05);
  seam.rotation.z = -0.14;
  group.add(seam);

  // Inner halo core cylinder echoing the spiral focal point behind the cover split
  const coreGeo = new THREE.TorusGeometry(0.28, 0.012, 8, 48);
  geometries.push(coreGeo);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xd96856,
    transparent: true,
    opacity: 0.55,
  });
  const coreRing = new THREE.Mesh(coreGeo, coreMat);
  coreRing.position.set(0.32, 0.38, 0.72);
  group.add(coreRing);

  const innerCoreGeo = new THREE.TorusGeometry(0.16, 0.009, 8, 36);
  geometries.push(innerCoreGeo);
  const innerCore = new THREE.Mesh(innerCoreGeo, coreMat);
  innerCore.position.set(0.32, 0.38, 0.73);
  group.add(innerCore);

  return { group, shards, geometries };
}

function buildOrbitingShards(
  glassMat: THREE.MeshPhysicalMaterial,
  edgeMat: THREE.LineBasicMaterial,
  rand: () => number,
): { group: THREE.Group; shards: ShardMeta[]; geometries: THREE.BufferGeometry[] } {
  const group = new THREE.Group();
  const shards: ShardMeta[] = [];
  const geometries: THREE.BufferGeometry[] = [];

  for (let i = 0; i < 24; i += 1) {
    const isLeft = i % 2 === 0;
    const radius = 1.4 + rand() * 1.45;
    const y = (rand() - 0.5) * 3.1;
    const angle = (isLeft ? Math.PI : 0) + (rand() - 0.5) * 1.35;

    const geo = new THREE.OctahedronGeometry(0.08 + rand() * 0.14, 0);
    geo.scale(0.35 + rand() * 0.65, 1.35 + rand() * 1.2, 0.18 + rand() * 0.16);
    geometries.push(geo);

    const mesh = new THREE.Mesh(geo, glassMat);
    const edgesGeo = new THREE.EdgesGeometry(geo);
    geometries.push(edgesGeo);
    const wire = new THREE.LineSegments(edgesGeo, edgeMat);
    mesh.add(wire);

    const basePos = new THREE.Vector3(
      Math.cos(angle) * radius,
      y,
      Math.sin(angle) * radius * 0.58 + (rand() - 0.5) * 0.5,
    );
    const baseRot = new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    mesh.position.copy(basePos);
    mesh.rotation.copy(baseRot);
    group.add(mesh);

    shards.push({
      mesh,
      basePos,
      baseRot,
      driftDir: basePos.clone().normalize(),
      phase: rand() * Math.PI * 2,
      amp: 0.05 + rand() * 0.09,
      spin: 0.08 + rand() * 0.18,
    });
  }

  return { group, shards, geometries };
}

export default function FracturedRealityScene({
  paused,
  onWebGLFailure,
}: FracturedRealitySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLFailure();
      return;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const isCompact = width < 480;
    renderer.setPixelRatio(isCompact ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onWebGLFailure();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0b0d, 0.075);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.1, 6.2);

    // Restrained cinematic lighting: crimson/ember vs deep teal/blue + subtle ivory key
    const ambient = new THREE.AmbientLight(0x1f242c, 0.75);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xeae3d5, 1.15);
    keyLight.position.set(0.6, 3.2, 4.2);
    scene.add(keyLight);

    const crimsonLight = new THREE.PointLight(0xd96856, 26, 14, 1.5);
    crimsonLight.position.set(2.9, 1.2, 2.2);
    scene.add(crimsonLight);

    const tealLight = new THREE.PointLight(0x639297, 22, 14, 1.5);
    tealLight.position.set(-2.9, -0.4, 2.5);
    scene.add(tealLight);

    const rimLight = new THREE.PointLight(0xc8a882, 10, 12, 1.6);
    rimLight.position.set(0, 2.4, -2.8);
    scene.add(rimLight);

    // Materials matching the approved cover palette
    const leftObsidian = new THREE.MeshStandardMaterial({
      color: 0x171c22,
      metalness: 0.72,
      roughness: 0.34,
      flatShading: true,
    });
    const rightObsidian = new THREE.MeshStandardMaterial({
      color: 0x1d1716,
      metalness: 0.76,
      roughness: 0.32,
      flatShading: true,
    });
    const seamMat = new THREE.MeshStandardMaterial({
      color: 0xc04a38,
      emissive: 0xc04a38,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e242c,
      metalness: 0.55,
      roughness: 0.14,
      transmission: 0.18,
      reflectivity: 0.85,
      transparent: true,
      opacity: 0.82,
      flatShading: true,
    });
    const shardEdgeMat = new THREE.LineBasicMaterial({
      color: 0xc8a882,
      transparent: true,
      opacity: 0.32,
    });

    const rand = createSeededRandom(2026115);
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const bust = buildSculptureSlices(leftObsidian, rightObsidian, seamMat, rand);
    rootGroup.add(bust.group);

    const orbiters = buildOrbitingShards(glassMat, shardEdgeMat, rand);
    rootGroup.add(orbiters.group);

    // Concentric astrolabe rings echoing the cover geometry
    const ringGeoOuter = new THREE.TorusGeometry(2.35, 0.008, 8, 96);
    const ringGeoInner = new THREE.TorusGeometry(1.92, 0.006, 8, 96);
    const ringMatBrass = new THREE.MeshBasicMaterial({
      color: 0xc8a882,
      transparent: true,
      opacity: 0.26,
    });
    const ringMatCrimson = new THREE.MeshBasicMaterial({
      color: 0xc04a38,
      transparent: true,
      opacity: 0.22,
    });
    const outerRing = new THREE.Mesh(ringGeoOuter, ringMatBrass);
    outerRing.rotation.set(Math.PI * 0.44, 0.25, 0.1);
    rootGroup.add(outerRing);

    const innerRing = new THREE.Mesh(ringGeoInner, ringMatCrimson);
    innerRing.rotation.set(-Math.PI * 0.36, 0.42, -0.2);
    rootGroup.add(innerRing);

    // Atmospheric dust particles
    const particleCount = isCompact ? 110 : 210;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const tealCol = new THREE.Color(0x87b3b8);
    const emberCol = new THREE.Color(0xd96856);
    const ivoryCol = new THREE.Color(0xeae3d5);

    for (let i = 0; i < particleCount; i += 1) {
      const px = (rand() - 0.5) * 7.6;
      const py = (rand() - 0.5) * 5.4;
      const pz = (rand() - 0.5) * 4.5;
      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      const mixCol = px < -0.4 ? tealCol : px > 0.4 ? emberCol : ivoryCol;
      colors[i * 3] = mixCol.r;
      colors[i * 3 + 1] = mixCol.g;
      colors[i * 3 + 2] = mixCol.b;
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const particleTex = createSoftParticleTexture();
    const particlesMat = new THREE.PointsMaterial({
      size: 0.085,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);

    // Pointer & scroll state (damped, never jarring)
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    let scrollFactor = 0;

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
    };

    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 0.9));
    };

    const onResize = () => {
      if (!container) return;
      const nextW = Math.max(1, container.clientWidth);
      const nextH = Math.max(1, container.clientHeight);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextW < 480 ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(nextW, nextH);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let inViewport = true;
    let tabVisible = !document.hidden;

    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              inViewport = entries.some((entry) => entry.isIntersecting);
            },
            { threshold: 0.02 },
          )
        : null;
    observer?.observe(container);

    const onVisibilityChange = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Render one immediate crisp frame
    let rafId = 0;
    let elapsed = 0;
    let lastTs = performance.now();

    const updateFrame = (dt: number) => {
      elapsed += dt;
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.05;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.05;

      // Subtle breathing & slow editorial camera drift
      rootGroup.rotation.y = elapsed * 0.08 + pointerCurrent.x * 0.24;
      rootGroup.rotation.x = pointerCurrent.y * 0.12 + scrollFactor * 0.22;
      rootGroup.position.y = Math.sin(elapsed * 0.45) * 0.06 - scrollFactor * 0.35;

      camera.position.z = 6.2 + scrollFactor * 0.85;
      camera.lookAt(0, 0.02, 0);

      outerRing.rotation.z = elapsed * 0.05;
      innerRing.rotation.z = -elapsed * 0.075;

      // Subtle pulsing of the fracture fissure & lights
      seamMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 0.9) * 0.32;
      crimsonLight.intensity = 24 + Math.sin(elapsed * 0.65) * 3.5;
      tealLight.intensity = 21 + Math.cos(elapsed * 0.55) * 3.0;

      for (const s of bust.shards) {
        const wave = Math.sin(elapsed * 0.55 + s.phase) * 0.5 + 0.5;
        s.mesh.position.copy(s.basePos).addScaledVector(s.driftDir, wave * s.amp);
        s.mesh.rotation.y = s.baseRot.y + Math.sin(elapsed * 0.4 + s.phase) * s.spin;
      }

      for (const s of orbiters.shards) {
        const wave = Math.sin(elapsed * 0.42 + s.phase);
        s.mesh.position.copy(s.basePos).addScaledVector(s.driftDir, wave * s.amp);
        s.mesh.rotation.x = s.baseRot.x + elapsed * s.spin;
        s.mesh.rotation.y = s.baseRot.y + elapsed * s.spin * 0.7;
      }

      particles.rotation.y = -elapsed * 0.022;
      renderer.render(scene, camera);
    };

    updateFrame(0.016);

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (pausedRef.current || !inViewport || !tabVisible) return;
      updateFrame(dt);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      observer?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      for (const geo of bust.geometries) geo.dispose();
      for (const geo of orbiters.geometries) geo.dispose();
      ringGeoOuter.dispose();
      ringGeoInner.dispose();
      particlesGeo.dispose();
      particleTex.dispose();

      leftObsidian.dispose();
      rightObsidian.dispose();
      seamMat.dispose();
      glassMat.dispose();
      shardEdgeMat.dispose();
      ringMatBrass.dispose();
      ringMatCrimson.dispose();
      particlesMat.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [onWebGLFailure]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      role="img"
      aria-label="Interactive 3D sculpture: The Fractured Reality, showing a dark obsidian human silhouette divided by a crimson fracture seam with orbiting shards and concentric brass rings lit in muted crimson and deep teal."
    />
  );
}
