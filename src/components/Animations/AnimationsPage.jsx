import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Container, Row, Col } from "react-bootstrap";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Float,
  MeshDistortMaterial,
  OrbitControls,
  Sparkles,
  Stars,
} from "@react-three/drei";
import * as THREE from "three";
import { motion } from "framer-motion";
import Particle from "../Particle";
import "./Animations.css";

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

// Original scene: wireframe icosahedron inside a glowing torus knot.
function MotionScene({ accent, secondary }) {
  const groupRef = useRef();

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.4;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.8) * 0.55;
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.4} rotationIntensity={1.7} floatIntensity={2.1}>
        <mesh>
          <icosahedronGeometry args={[1.55, 1]} />
          <meshStandardMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.8}
            metalness={0.75}
            roughness={0.18}
            wireframe
          />
        </mesh>
      </Float>

      <Float speed={2.1} rotationIntensity={2.1} floatIntensity={2.5}>
        <mesh rotation={[0.9, 0.6, 0.3]}>
          <torusKnotGeometry args={[2.2, 0.26, 220, 28]} />
          <meshStandardMaterial
            color={secondary}
            emissive={secondary}
            emissiveIntensity={0.7}
            metalness={1}
            roughness={0.2}
          />
        </mesh>
      </Float>

      <Sparkles count={100} scale={[7, 7, 7]} size={3} speed={0.7} color={secondary} />
    </group>
  );
}

// Spiral galaxy: ~16k additive points in 5 arms; camera follows the pointer.
function GalaxyScene({ accent, secondary }) {
  const pointsRef = useRef();

  const { positions, colors } = useMemo(() => {
    const count = 16000;
    const branches = 5;
    const radius = 5.4;
    const spin = 1.15;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const inside = new THREE.Color(accent);
    const outside = new THREE.Color(secondary);
    const c = new THREE.Color();
    const jitter = (r) => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.38 * r;

    for (let i = 0; i < count; i++) {
      const r = Math.pow(Math.random(), 1.5) * radius;
      const branch = ((i % branches) / branches) * Math.PI * 2;
      const angle = branch + r * spin;
      pos[i * 3] = Math.cos(angle) * r + jitter(r);
      pos[i * 3 + 1] = jitter(r) * 0.35;
      pos[i * 3 + 2] = Math.sin(angle) * r + jitter(r);
      c.copy(inside).lerp(outside, Math.min(1, r / radius));
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    return { positions: pos, colors: col };
  }, [accent, secondary]);

  useFrame((state, delta) => {
    if (pointsRef.current) pointsRef.current.rotation.y += delta * 0.07;
    const { camera, pointer } = state;
    camera.position.x += (pointer.x * 1.6 - camera.position.x) * 0.03;
    camera.position.y += (2.6 + pointer.y * 1.1 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, 0);
  });

  return (
    <group rotation={[0.32, 0, 0.14]}>
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.04}
          sizeAttenuation
          vertexColors
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
      {/* glowing core: a bright centre plus two faint additive halos */}
      <mesh>
        <sphereGeometry args={[0.16, 32, 32]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {[0.45, 0.9].map((r, i) => (
        <mesh key={r}>
          <sphereGeometry args={[r, 32, 32]} />
          <meshBasicMaterial
            color={accent}
            transparent
            opacity={i === 0 ? 0.22 : 0.08}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      ))}
      <Sparkles count={60} scale={[9, 2, 9]} size={4} speed={0.3} color={secondary} />
    </group>
  );
}

// Wave field: 26 x 26 instanced columns driven by two interfering waves.
function WaveGridScene({ accent, secondary }) {
  const N = 26;
  const meshRef = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const low = useMemo(() => new THREE.Color(accent), [accent]);
  const high = useMemo(() => new THREE.Color(secondary), [secondary]);
  const tmp = useMemo(() => new THREE.Color(), []);
  // Create the per-instance colour buffer up front so the material compiles with it.
  const instanceColors = useMemo(() => new Float32Array(N * N * 3).fill(1), []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = clock.elapsedTime;
    let i = 0;
    for (let x = 0; x < N; x++) {
      for (let z = 0; z < N; z++) {
        const px = (x - N / 2 + 0.5) * 0.3;
        const pz = (z - N / 2 + 0.5) * 0.3;
        const d = Math.hypot(px, pz);
        const h =
          (Math.sin(d * 1.7 - t * 2.2) * 0.5 + 0.5) * 0.8 +
          (Math.sin(px * 1.1 + t * 1.3) * 0.5 + 0.5) * 0.2;
        const sy = 0.25 + h * 7;
        dummy.position.set(px, (sy * 0.22) / 2 - 1, pz);
        dummy.scale.set(1, sy, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, tmp.copy(low).lerp(high, h));
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, N * N]}>
      <boxGeometry args={[0.22, 0.22, 0.22]} />
      <instancedBufferAttribute attach="instanceColor" args={[instanceColors, 3]} />
      <meshStandardMaterial roughness={0.25} metalness={0.35} />
    </instancedMesh>
  );
}

// Liquid chrome: a distorting blob with three orbiting rings.
function LiquidScene({ accent, secondary }) {
  const ringsRef = useRef();
  const lightRef = useRef();

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringsRef.current) {
      ringsRef.current.children.forEach((ring, i) => {
        ring.rotation.x = t * (0.3 + i * 0.15) + i;
        ring.rotation.y = t * (0.5 - i * 0.1);
      });
    }
    if (lightRef.current) lightRef.current.position.set(Math.cos(t) * 4, Math.sin(t * 0.7) * 2, Math.sin(t) * 4);
  });

  return (
    <group>
      <pointLight ref={lightRef} color={secondary} intensity={40} distance={12} />
      <Float speed={1.6} rotationIntensity={0.6} floatIntensity={1.2}>
        <mesh>
          <icosahedronGeometry args={[1.35, 32]} />
          <MeshDistortMaterial
            color={accent}
            emissive={accent}
            emissiveIntensity={0.18}
            roughness={0.08}
            metalness={0.55}
            distort={0.42}
            speed={2.2}
          />
        </mesh>
      </Float>
      <group ref={ringsRef}>
        {[2.1, 2.5, 2.9].map((r) => (
          <mesh key={r}>
            <torusGeometry args={[r, 0.018, 16, 160]} />
            <meshBasicMaterial color={secondary} transparent opacity={0.75} />
          </mesh>
        ))}
      </group>
      <Sparkles count={80} scale={[7, 5, 7]} size={2.5} speed={0.5} color={secondary} />
    </group>
  );
}

// Synthwave drive: endless wireframe terrain with a flat "road" and a striped sun.
function makeSunTexture(top, bottom) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, top);
  grad.addColorStop(1, bottom);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 7; i++) {
    const y = size * (0.55 + i * 0.065);
    ctx.fillRect(0, y, size, 4 + i * 2.2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function SynthwaveScene({ accent, secondary }) {
  const W = 34;
  const D = 44;
  const SEG_X = 56;
  const SEG_Y = 70;

  const geometry = useMemo(() => new THREE.PlaneGeometry(W, D, SEG_X, SEG_Y), []);
  const base = useMemo(() => Float32Array.from(geometry.attributes.position.array), [geometry]);
  const sun = useMemo(() => makeSunTexture(secondary, accent), [accent, secondary]);

  useEffect(() => () => {
    geometry.dispose();
    sun.dispose();
  }, [geometry, sun]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 2.4;
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1] + t;
      const edge = Math.min(1, Math.max(0, (Math.abs(x) - 1.4) / 5));
      const h =
        (Math.sin(x * 0.45 + y * 0.32) * Math.cos(y * 0.5 - x * 0.2) +
          Math.sin(y * 0.9 + x * 0.7) * 0.35) *
        edge * edge * 2.6;
      pos.array[i * 3 + 2] = Math.max(0, h + edge * 0.6);
    }
    pos.needsUpdate = true;
  });

  return (
    <group>
      <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -D / 2 + 6]}>
        <mesh geometry={geometry}>
          <meshBasicMaterial color="#050816" polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
        </mesh>
        <mesh geometry={geometry}>
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 3.2, -30]}>
        <planeGeometry args={[16, 16]} />
        <meshBasicMaterial map={sun} transparent fog={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Only animate a canvas while it is on screen.
function useInView(ref) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: "120px" });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return inView;
}

function ThreeShowcaseCard({ anim, featured }) {
  const { title, description, accent, secondary, badge, Scene, camera, fog, controls, stars } = anim;
  const shellRef = useRef();
  const inView = useInView(shellRef);
  const frameloop = prefersReducedMotion() ? "demand" : inView ? "always" : "never";

  return (
    <div className="animation-showcase" style={{ "--accent": accent, "--secondary": secondary }}>
      <div ref={shellRef} className={"scene-shell" + (featured ? " scene-shell--hero" : "")}>
        <Canvas camera={camera || { position: [0, 0, 6], fov: 42 }} dpr={[1, 1.75]} frameloop={frameloop}>
          <color attach="background" args={["#050816"]} />
          <fog attach="fog" args={["#050816", ...(fog || [8, 18])]} />
          <ambientLight intensity={0.9} />
          <directionalLight position={[4, 5, 4]} intensity={1.5} />
          <pointLight position={[-4, -2, 2]} color={accent} intensity={26} />
          <Suspense fallback={null}>
            <Scene accent={accent} secondary={secondary} />
          </Suspense>
          {stars !== false && <Stars radius={36} depth={26} count={2200} factor={4} fade speed={0.8} />}
          {controls !== false && (
            <OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={0.9} />
          )}
        </Canvas>
      </div>
      <div className="animation-copy">
        <span className="animation-badge">{badge}</span>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const HERO = {
  title: "Spiral Galaxy",
  badge: "Particles",
  accent: "#fde68a",
  secondary: "#8b5cf6",
  Scene: GalaxyScene,
  camera: { position: [0, 2.6, 7.2], fov: 50 },
  fog: [14, 30],
  controls: false,
  description:
    "Sixteen thousand stars generated along five logarithmic arms, blended additively. Move your mouse over it to fly the camera around the core.",
};

const GRID = [
  {
    title: "Realtime Motion Lab",
    badge: "Realtime",
    accent: "#8b5cf6",
    secondary: "#67e8f9",
    Scene: MotionScene,
    description:
      "Procedural geometry, glowing materials and camera motion designed to feel cinematic in a portfolio setting.",
  },
  {
    title: "Cinematic VFX Playground",
    badge: "VFX",
    accent: "#f472b6",
    secondary: "#fbbf24",
    Scene: MotionScene,
    description:
      "Layered lighting and orbital motion brings a polished, product-showcase energy to the animation section.",
  },
  {
    title: "Wave Field",
    badge: "Instancing",
    accent: "#2563eb",
    secondary: "#5eead4",
    Scene: WaveGridScene,
    camera: { position: [7.4, 5.6, 7.4], fov: 45 },
    fog: [12, 26],
    description:
      "676 columns drawn in a single instanced draw call, each one rising and recolouring every frame as two waves interfere.",
  },
  {
    title: "Liquid Chrome",
    badge: "Shaders",
    accent: "#a78bfa",
    secondary: "#f0abfc",
    Scene: LiquidScene,
    description:
      "A noise-distorted surface that melts and reforms in real time, circled by orbiting rings and a moving light.",
  },
];

const FINALE = {
  title: "Synthwave Drive",
  badge: "Procedural",
  accent: "#ec4899",
  secondary: "#fde047",
  Scene: SynthwaveScene,
  camera: { position: [0, 1.1, 6], fov: 60 },
  fog: [10, 34],
  controls: false,
  description:
    "An endless retro landscape. The terrain is regenerated from layered sine waves every frame, with a flat road carved down the middle.",
};

const reveal = (i) => ({
  initial: { opacity: 0, y: 26 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.5, delay: i * 0.08 },
});

function AnimationsPage() {
  return (
    <Container fluid className="animations-section">
      <Particle />
      <Container>
        <div className="text-center">
          <span className="section-eyebrow">~/ motion</span>
          <h1 className="animations-heading">
            3D <span className="purple">Animation</span> Showcase
          </h1>
          <p className="section-subtitle">
            Experiments in motion, rendering and real-time graphics.
          </p>
        </div>

        <Row className="animations-grid-row">
          <Col xs={12} className="animation-card">
            <motion.div {...reveal(0)}>
              <div className="animation-card-view">
                <ThreeShowcaseCard anim={HERO} featured />
              </div>
            </motion.div>
          </Col>

          {GRID.map((anim, index) => (
            <Col md={6} className="animation-card" key={anim.title}>
              <motion.div {...reveal(index % 2)}>
                <div className="animation-card-view">
                  <ThreeShowcaseCard anim={anim} />
                </div>
              </motion.div>
            </Col>
          ))}

          <Col xs={12} className="animation-card">
            <motion.div {...reveal(0)}>
              <div className="animation-card-view">
                <ThreeShowcaseCard anim={FINALE} featured />
              </div>
            </motion.div>
          </Col>
        </Row>
      </Container>
    </Container>
  );
}

export default AnimationsPage;
