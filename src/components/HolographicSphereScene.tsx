import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

interface HolographicSphereSceneProps {
  isAnalyzing?: boolean;
  className?: string;
}

// Reusable math objects outside render loop to avoid GC pressure
const _dummy = new THREE.Object3D();
const _targetColor = new THREE.Color();

function createParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.28, "rgba(196, 181, 253, 0.85)");
    grad.addColorStop(0.65, "rgba(56, 189, 248, 0.25)");
    grad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function HolographicSphereScene({
  isAnalyzing = false,
  className = "",
}: HolographicSphereSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isAnalyzingRef = useRef(isAnalyzing);
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    isAnalyzingRef.current = isAnalyzing;
  }, [isAnalyzing]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement("canvas");
        const gl = probeCanvas.getContext("webgl2");
        if (!gl) return true;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05060b, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.2);

    // Procedural Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Neon Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x1e1b4b, 0.7);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xa78bfa, 2.2);
    keyLight.position.set(4, 4, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.4);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const pointerLight = new THREE.PointLight(0x8b5cf6, 3.5, 14, 2);
    pointerLight.position.set(2, 1.5, 3.5);
    scene.add(pointerLight);

    // Composite 3D Holographic AI Sphere Group (multi-part hierarchy)
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Inner glowing core
    const coreGeo = new THREE.IcosahedronGeometry(0.76, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x7c3aed,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      metalness: 0.35,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    heroGroup.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    // 2. Faceted dark crystal shell (with metallic/iridescent sheen)
    const shellGeo = new THREE.IcosahedronGeometry(1.16, 2);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      emissive: 0x1e1b4b,
      emissiveIntensity: 0.35,
      metalness: 0.85,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.9,
      iridescenceIOR: 1.45,
      transparent: true,
      opacity: 0.82,
    });
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    heroGroup.add(shellMesh);
    disposables.push(shellGeo, shellMat);

    // 3. Geodesic holographic wireframe lattice
    const latticeGeo = new THREE.IcosahedronGeometry(1.38, 2);
    const edgesGeo = new THREE.EdgesGeometry(latticeGeo);
    const edgesMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
    });
    const latticeLines = new THREE.LineSegments(edgesGeo, edgesMat);
    heroGroup.add(latticeLines);
    latticeGeo.dispose();
    disposables.push(edgesGeo, edgesMat);

    // 4. Three interlocking gyroscope orbital rings
    const ringConfigs = [
      { radius: 1.72, tube: 0.022, color: 0x8b5cf6, emissive: 0x6d28d9, rotX: 1.15, rotY: 0.4, roughness: 0.22 },
      { radius: 1.98, tube: 0.018, color: 0x38bdf8, emissive: 0x0284c7, rotX: -0.75, rotY: 0.8, roughness: 0.32 },
      { radius: 2.22, tube: 0.014, color: 0xc084fc, emissive: 0x7e22ce, rotX: 0.35, rotY: -1.1, roughness: 0.45 },
    ];
    const rings: THREE.Mesh[] = [];
    for (const cfg of ringConfigs) {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 96);
      const rMat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.emissive,
        emissiveIntensity: 1.15,
        metalness: 0.9,
        roughness: cfg.roughness,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.set(cfg.rotX, cfg.rotY, 0);
      heroGroup.add(rMesh);
      rings.push(rMesh);
      disposables.push(rGeo, rMat);
    }

    // 5. Orbiting prism satellite nodes via InstancedMesh
    const SATELLITE_COUNT = 16;
    const satGeo = new THREE.OctahedronGeometry(0.068, 0);
    const satMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.15,
    });
    const satellites = new THREE.InstancedMesh(satGeo, satMat, SATELLITE_COUNT);
    satellites.frustumCulled = false;
    const satPalette = [0xa78bfa, 0x38bdf8, 0x818cf8, 0xc084fc];
    const satOrbits = Array.from({ length: SATELLITE_COUNT }, (_, i) => ({
      radius: 1.65 + (i % 3) * 0.34,
      speed: (0.28 + (i % 5) * 0.09) * (i % 2 === 0 ? 1 : -1),
      phase: (i / SATELLITE_COUNT) * Math.PI * 2,
      tiltX: ((i * 37) % 180) * (Math.PI / 180),
      tiltZ: ((i * 73) % 180) * (Math.PI / 180),
      scale: 0.78 + (i % 4) * 0.15,
    }));

    for (let i = 0; i < SATELLITE_COUNT; i++) {
      _targetColor.setHex(satPalette[i % satPalette.length]);
      satellites.setColorAt(i, _targetColor);
    }
    if (satellites.instanceColor) satellites.instanceColor.needsUpdate = true;
    heroGroup.add(satellites);
    disposables.push(satGeo, satMat);

    // 6. Glowing Ambient Particle Halo
    const PARTICLE_COUNT = 360;
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const cPurple = new THREE.Color(0xa855f7);
    const cBlue = new THREE.Color(0x38bdf8);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const r = 2.0 + Math.random() * 2.4;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);

      const mix = Math.random();
      const c = cPurple.clone().lerp(cBlue, mix);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const particleTex = createParticleTexture();
    const particleMat = new THREE.PointsMaterial({
      size: 0.11,
      map: particleTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    disposables.push(particleGeo, particleMat, particleTex);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Event handlers
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current = { x: nx, y: ny, active: true };
    };

    const handlePointerLeave = () => {
      pointerRef.current.active = false;
    };

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    };

    const handleContextRestored = () => {
      tick();
    };

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const clock = new THREE.Clock();
    let elapsedTotal = 0;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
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
    }

    function updateScene(delta: number) {
      const analyzing = isAnalyzingRef.current;
      const speedMult = analyzing ? 2.6 : 1.0;
      elapsedTotal += delta * speedMult;

      // Floating motion & smooth pointer damping
      const targetRotY = pointerRef.current.active ? pointerRef.current.x * 0.45 : 0;
      const targetRotX = pointerRef.current.active ? -pointerRef.current.y * 0.32 : 0;

      heroGroup.position.y = Math.sin(elapsedTotal * 1.1) * 0.1;
      heroGroup.rotation.y = THREE.MathUtils.damp(
        heroGroup.rotation.y,
        targetRotY + elapsedTotal * 0.18,
        3.5,
        delta,
      );
      heroGroup.rotation.x = THREE.MathUtils.damp(
        heroGroup.rotation.x,
        targetRotX + Math.sin(elapsedTotal * 0.6) * 0.08,
        3.5,
        delta,
      );

      // Core energy pulse
      const targetIntensity = analyzing ? 2.5 : 1.45 + Math.sin(elapsedTotal * 2.2) * 0.3;
      coreMat.emissiveIntensity = THREE.MathUtils.damp(
        coreMat.emissiveIntensity,
        targetIntensity,
        5,
        delta,
      );
      coreMesh.rotation.y -= delta * 0.4 * speedMult;
      latticeLines.rotation.y += delta * 0.22 * speedMult;
      latticeLines.rotation.z += delta * 0.12 * speedMult;

      // Gyroscope rings
      rings[0].rotation.z += delta * 0.42 * speedMult;
      rings[1].rotation.x -= delta * 0.35 * speedMult;
      rings[2].rotation.y += delta * 0.3 * speedMult;

      // Pointer light follows cursor
      const lightTargetX = pointerRef.current.active ? pointerRef.current.x * 4.2 : Math.cos(elapsedTotal * 0.6) * 2.5;
      const lightTargetY = pointerRef.current.active ? pointerRef.current.y * 3.2 : Math.sin(elapsedTotal * 0.8) * 1.8;
      pointerLight.position.x = THREE.MathUtils.damp(pointerLight.position.x, lightTargetX, 5, delta);
      pointerLight.position.y = THREE.MathUtils.damp(pointerLight.position.y, lightTargetY, 5, delta);

      // Update satellite positions
      for (let i = 0; i < SATELLITE_COUNT; i++) {
        const orbit = satOrbits[i];
        const angle = elapsedTotal * orbit.speed + orbit.phase;
        const x = Math.cos(angle) * orbit.radius;
        const z = Math.sin(angle) * orbit.radius;
        const y = Math.sin(angle * 1.5 + orbit.tiltX) * 0.48;
        _dummy.position.set(x, y, z);
        _dummy.rotation.set(elapsedTotal + i, elapsedTotal * 0.8, 0);
        _dummy.scale.setScalar(orbit.scale);
        _dummy.updateMatrix();
        satellites.setMatrixAt(i, _dummy.matrix);
      }
      satellites.instanceMatrix.needsUpdate = true;

      particles.rotation.y += delta * 0.06 * speedMult;
      particles.rotation.x = Math.sin(elapsedTotal * 0.25) * 0.08;
    }

    function tick() {
      if (disposed) return;
      const rawDelta = clock.getDelta();
      const delta = Math.min(rawDelta, 0.05);

      if (!prefersReducedMotion) {
        updateScene(delta);
      } else {
        updateScene(0.001);
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) {
        return; // Single crisp frame when reduced motion is preferred
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);

      for (const item of disposables) {
        item.dispose();
      }
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        className={`relative flex items-center justify-center rounded-3xl border border-violet-500/20 bg-gradient-to-br from-violet-950/40 via-slate-950/80 to-sky-950/40 ${className}`}
      >
        <div className="relative h-48 w-48 rounded-full bg-gradient-to-tr from-violet-600/40 via-indigo-500/30 to-sky-400/40 blur-xl" />
        <div className="absolute h-36 w-36 rounded-full border border-sky-400/40 shadow-[0_0_60px_rgba(139,92,246,0.45)]" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D Holographic AI Sphere"
      className={`relative h-full w-full cursor-grab active:cursor-grabbing select-none ${className}`}
    />
  );
}
