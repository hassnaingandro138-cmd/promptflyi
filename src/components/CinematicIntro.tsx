import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Play, SkipForward } from "lucide-react";

interface CinematicIntroProps {
  onComplete: () => void;
}

export default function CinematicIntro({ onComplete }: CinematicIntroProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef<boolean>(false);
  const onCompleteRef = useRef(onComplete);
  const [phase, setPhase] = useState<number>(0); // 0: Dark cosmos, 1: Prism rings align, 2: Logo reveal, 3: Transition out
  const [progress, setProgress] = useState<number>(0);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement("canvas");
        const gl = probe.getContext("webgl2");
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
      onCompleteRef.current();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x030305, 1);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030305, 0.035);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 12);

    // Studio Environment & Cyan/Violet/Platinum Lighting
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const cyanKeyLight = new THREE.DirectionalLight(0x38bdf8, 3.4);
    cyanKeyLight.position.set(6, 5, 8);
    scene.add(cyanKeyLight);

    const violetRimLight = new THREE.DirectionalLight(0x8b5cf6, 3.0);
    violetRimLight.position.set(-6, -4, -6);
    scene.add(violetRimLight);

    const centerPointLight = new THREE.PointLight(0x67e8f9, 5, 15);
    centerPointLight.position.set(0, 0, 0);
    scene.add(centerPointLight);

    // 3D Cinematic Objects Group
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Central 3D Brand Monolith / Gemstone
    const gemGeo = new THREE.OctahedronGeometry(1.4, 0);
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      metalness: 0.92,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 0.8,
      iridescenceIOR: 1.5,
      emissive: 0x6366f1,
      emissiveIntensity: 0.4,
    });
    const gemMesh = new THREE.Mesh(gemGeo, gemMat);
    masterGroup.add(gemMesh);
    disposables.push(gemGeo, gemMat);

    // 2. Rotating Metallic Gyroscope Rings (Cyan, Platinum & Violet)
    const ringSpecs = [
      { radius: 2.3, tube: 0.03, color: 0x38bdf8, metalness: 0.95, roughness: 0.14, rx: 1.2, ry: 0.4 },
      { radius: 2.8, tube: 0.025, color: 0xe2e8f0, metalness: 0.92, roughness: 0.18, rx: -0.8, ry: 1.1 },
      { radius: 3.4, tube: 0.02, color: 0x8b5cf6, metalness: 0.95, roughness: 0.12, rx: 0.5, ry: -1.4 },
    ];

    const ringMeshes: THREE.Mesh[] = [];
    for (const spec of ringSpecs) {
      const rGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 24, 120);
      const rMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        metalness: spec.metalness,
        roughness: spec.roughness,
        emissive: spec.color,
        emissiveIntensity: 0.25,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.rotation.set(spec.rx, spec.ry, 0);
      masterGroup.add(rMesh);
      ringMeshes.push(rMesh);
      disposables.push(rGeo, rMat);
    }

    // 3. Floating Cyan & Platinum Starfield Particles
    const PART_COUNT = 600;
    const pPositions = new Float32Array(PART_COUNT * 3);
    const pColors = new Float32Array(PART_COUNT * 3);
    const colCyan = new THREE.Color(0x38bdf8);
    const colSilver = new THREE.Color(0xe2e8f0);

    for (let i = 0; i < PART_COUNT; i++) {
      const u = Math.random();
      const r = 3 + u * 12;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPositions[i * 3 + 2] = r * Math.cos(phi);

      const c = Math.random() > 0.45 ? colCyan : colSilver;
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pColors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.07,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const starField = new THREE.Points(pGeo, pMat);
    scene.add(starField);
    disposables.push(pGeo, pMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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

    window.addEventListener("resize", handleResize);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const clock = new THREE.Clock();
    let animTime = 0;
    const totalDuration = prefersReducedMotion ? 1.8 : 7.5;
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

    function tick() {
      if (disposed || completedRef.current) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      animTime += delta;
      const p = Math.min(1, animTime / totalDuration);
      setProgress(p * 100);

      if (p < 0.3) {
        setPhase(0);
      } else if (p < 0.7) {
        setPhase(1);
      } else if (p < 0.95) {
        setPhase(2);
      } else {
        setPhase(3);
      }

      if (!prefersReducedMotion) {
        camera.position.x = Math.sin(animTime * 0.4) * 3.5;
        camera.position.y = Math.cos(animTime * 0.3) * 1.8;
        camera.position.z = THREE.MathUtils.lerp(14, 6.5, p);
        camera.lookAt(0, 0, 0);

        gemMesh.rotation.x += delta * 0.6;
        gemMesh.rotation.y += delta * 0.9;

        ringMeshes[0].rotation.z += delta * 0.7;
        ringMeshes[1].rotation.x -= delta * 0.5;
        ringMeshes[2].rotation.y += delta * 0.6;

        starField.rotation.y += delta * 0.04;
      } else {
        camera.position.set(0, 0, 8);
        camera.lookAt(0, 0, 0);
      }

      renderer.render(scene, camera);

      if (p >= 1) {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current();
        }
        return;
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
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);
      for (const d of disposables) {
        d.dispose();
      }
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleSkip = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#030305] text-white select-none overflow-hidden"
    >
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 z-0 h-full w-full" />

      {/* Cinematic Top Vignette & Brand Header */}
      <div className="relative z-10 w-full max-w-7xl px-6 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="luxury-logo-frame relative h-9 w-9 overflow-hidden rounded-lg border border-sky-400/50 bg-[#0b0e1a] shrink-0">
            <img
              src="/assets/aistudio/image_0f94b569.png"
              alt="Promptify AI Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="font-display text-lg font-bold tracking-wider uppercase text-grad-animated text-grad-brand">
            Promptify AI
          </span>
        </div>

        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#0c0e18]/85 px-5 py-2 text-xs font-semibold text-slate-200 transition-all hover:border-sky-400/50 hover:bg-[#171b2d] hover:text-sky-200"
        >
          <span>Skip Intro</span>
          <SkipForward className="h-3.5 w-3.5 text-sky-400" />
        </button>
      </div>

      {/* Center Dynamic Cinematic Text Reveal */}
      <div className="relative z-10 pointer-events-none text-center px-6 max-w-2xl my-auto">
        <AnimatePresence mode="wait">
          {phase === 0 && (
            <motion.div
              key="phase0"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.6 }}
            >
              <p className="text-xs font-semibold tracking-[0.3em] uppercase text-grad-animated text-grad-accent">
                Next-Generation Visual Intelligence
              </p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-grad-animated text-grad-platinum">
                Engineering the Future of AI Prompts
              </h2>
            </motion.div>
          )}

          {phase === 1 && (
            <motion.div
              key="phase1"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.6 }}
            >
              <p className="text-xs font-semibold tracking-[0.3em] uppercase text-grad-animated text-grad-cosmos">
                Precision Computer Vision
              </p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-grad-animated text-grad-prism">
                Upload Any Image. Discover Its Perfect Prompt.
              </h2>
            </motion.div>
          )}

          {(phase === 2 || phase === 3) && (
            <motion.div
              key="phase2"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-sky-500/10 px-4 py-1.5 text-xs font-semibold text-sky-200 shadow-[0_0_30px_rgba(56,189,248,0.3)] mb-4">
                <Play className="h-3.5 w-3.5 fill-sky-300 text-sky-300" />
                <span>Experience Unlocked</span>
              </div>
              <h1 className="font-display text-5xl sm:text-7xl font-black tracking-tight text-grad-animated text-grad-brand">
                Promptify AI
              </h1>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Cinematic Progress Bar & Footer */}
      <div className="relative z-10 w-full max-w-7xl px-6 pb-8 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="tracking-widest uppercase font-mono">Cinematic Sequence</span>
          <span className="tabular-nums font-mono">{Math.round(progress)}%</span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full bg-gradient-to-r from-violet-500 via-blue-500 to-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.8)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </motion.div>
  );
}
