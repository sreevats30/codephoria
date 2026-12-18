import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Box, Sparkles } from 'lucide-react';
import type { CodephoriaEvent } from '../../../shared/types';
import { useSystem } from '../../context/SystemContext';
import { CountdownTicker } from '../ui/CountdownTicker';

export type MonolithRenderMode = 'circuit' | 'wireframe' | 'halftone';

function SculptedCScene({
  mode,
  scrollRef,
  reducedMotion,
}: {
  mode: MonolithRenderMode;
  scrollRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringOuterRef = useRef<THREE.Mesh>(null);
  const ringInnerRef = useRef<THREE.Mesh>(null);

  const { cGeom, edgesGeom } = useMemo(() => {
    const outerR = 1.48;
    const innerR = 0.84;
    const startAngle = 0.52;
    const endAngle = Math.PI * 2 - 0.52;
    const segs = 48;

    const shape = new THREE.Shape();
    for (let i = 0; i <= segs; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / segs;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    for (let i = segs; i >= 0; i--) {
      const a = startAngle + ((endAngle - startAngle) * i) / segs;
      shape.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
    }
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 32,
    });
    extrude.center();
    const edges = new THREE.EdgesGeometry(extrude, 22);
    return { cGeom: extrude, edgesGeom: edges };
  }, []);

  const dustPoints = useMemo(() => {
    const count = 180;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useFrame((state, delta) => {
    const s = reducedMotion ? 0 : scrollRef.current;
    if (groupRef.current && !reducedMotion) {
      const t = state.clock.getElapsedTime();
      const targetY = -0.35 + state.pointer.x * 0.28 + Math.sin(t * 0.4) * 0.08 + s * 0.5;
      const targetX = 0.22 - state.pointer.y * 0.18;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, 0.06);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetX, 0.06);
    }
    if (ringOuterRef.current && !reducedMotion) {
      ringOuterRef.current.rotation.z += delta * 0.22;
    }
    if (ringInnerRef.current && !reducedMotion) {
      ringInnerRef.current.rotation.z -= delta * 0.18;
    }
  });

  const isWire = mode === 'wireframe';

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#EC4899" />
      <pointLight position={[-4, -2, 3]} intensity={2.0} color="#22D3EE" />
      <pointLight position={[2, 3, -2]} intensity={1.6} color="#8B5CF6" />

      <group ref={groupRef} rotation={[0.22, -0.35, 0]}>
        <mesh geometry={cGeom}>
          <meshPhysicalMaterial
            color={isWire ? '#1e1038' : '#110722'}
            metalness={0.88}
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.12}
            transparent={isWire}
            opacity={isWire ? 0.3 : 1}
          />
        </mesh>
        <lineSegments geometry={edgesGeom}>
          <lineBasicMaterial
            color={isWire ? '#22D3EE' : '#D946EF'}
            transparent
            opacity={isWire ? 0.9 : 0.65}
          />
        </lineSegments>

        {/* Dual Cyan & Magenta Orbital Rings */}
        <mesh ref={ringOuterRef} rotation={[Math.PI / 2.35, 0.25, 0]}>
          <torusGeometry args={[2.05, 0.014, 12, 96]} />
          <meshBasicMaterial color="#22D3EE" transparent opacity={0.55} />
        </mesh>
        <mesh ref={ringInnerRef} rotation={[Math.PI / 1.85, -0.3, 0]}>
          <torusGeometry args={[1.82, 0.012, 12, 96]} />
          <meshBasicMaterial color="#EC4899" transparent opacity={0.45} />
        </mesh>
      </group>

      <points geometry={dustPoints}>
        <pointsMaterial size={0.028} color="#22D3EE" transparent opacity={0.4} />
      </points>

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        rotateSpeed={0.55}
      />
    </>
  );
}

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function CodephoriaMonolithCanvas({
  mode = 'circuit',
  scrollRef,
  featuredEvent,
}: {
  mode?: MonolithRenderMode;
  scrollRef: React.MutableRefObject<number>;
  featuredEvent?: CodephoriaEvent | null;
}) {
  const { reducedMotion } = useSystem();
  const [view, setView] = useState<'artwork' | '3d'>('artwork');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) setTilt({ rx: 0, ry: 0 });
  }, [reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || view !== 'artwork') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 10).toFixed(2)),
      ry: Number((px * 12).toFixed(2)),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0 });

  const fallbackImg = (
    <img
      src="/codephoria-logo.jpg"
      alt="Codephoria Isometric Emblem"
      className="h-80 w-80 object-contain mix-blend-lighten"
    />
  );

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      className="relative flex h-full w-full flex-col items-center justify-center"
    >
      {/* Codephoria Cyan + Violet + Hot Magenta Backlight Nebula */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 60% 34%, rgba(236, 72, 153, 0.28) 0%, transparent 46%), radial-gradient(circle at 38% 58%, rgba(34, 211, 238, 0.22) 0%, transparent 44%), radial-gradient(circle at 50% 48%, rgba(139, 92, 246, 0.26) 0%, transparent 65%)',
          filter: 'blur(26px)',
        }}
      />

      {/* Subtle Orbital Ring Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[320px] w-[320px] rounded-full border border-violet-400/15 sm:h-[400px] sm:w-[400px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[250px] w-[250px] rounded-full border border-dashed border-cyan-400/15 sm:h-[320px] sm:w-[320px]"
      />

      {/* Compact Artwork / 3D Mesh Switcher */}
      <div className="absolute top-2 right-2 z-20 inline-flex rounded-full border border-violet-400/25 bg-[#0A0516]/85 p-1 text-[11px] backdrop-blur-xl">
        <button
          type="button"
          onClick={() => setView('artwork')}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition ${
            view === 'artwork'
              ? 'bg-gradient-to-r from-violet-600/50 to-fuchsia-600/50 text-white'
              : 'text-[var(--text-muted)] hover:text-white'
          }`}
        >
          <Sparkles className="h-3 w-3 text-cyan-300" />
          Logo
        </button>
        <button
          type="button"
          onClick={() => setView('3d')}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-medium transition ${
            view === '3d'
              ? 'bg-gradient-to-r from-violet-600/50 to-fuchsia-600/50 text-white'
              : 'text-[var(--text-muted)] hover:text-white'
          }`}
        >
          <Box className="h-3 w-3 text-fuchsia-300" />
          3D Mesh
        </button>
      </div>

      {view === 'artwork' ? (
        <div
          className="relative z-10 flex -translate-y-6 items-center justify-center transition-transform duration-300 ease-out"
          style={{
            transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <img
            src="/codephoria-logo.jpg"
            alt="Codephoria Isometric Emblem"
            className="h-72 w-72 select-none object-contain mix-blend-lighten sm:h-92 sm:w-92 lg:h-[410px] lg:w-[410px]"
            style={{
              maskImage: 'radial-gradient(circle at center, black 58%, transparent 88%)',
              WebkitMaskImage: 'radial-gradient(circle at center, black 58%, transparent 88%)',
              filter: 'drop-shadow(0 28px 60px rgba(217, 70, 239, 0.35))',
            }}
            draggable={false}
          />
        </div>
      ) : (
        <div className="relative z-10 h-full w-full">
          <CanvasErrorBoundary fallback={fallbackImg}>
            <Canvas
              dpr={[1, 2]}
              camera={{ position: [0, 0.1, 4.9], fov: 40 }}
              gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            >
              <SculptedCScene
                mode={mode}
                scrollRef={scrollRef}
                reducedMotion={reducedMotion}
              />
            </Canvas>
          </CanvasErrorBoundary>
        </div>
      )}

      {/* Floating Featured Event Pill */}
      {featuredEvent && (
        <Link
          to={`/events/${featuredEvent.slug}`}
          className="group absolute right-2 bottom-2 left-2 z-20 flex items-center justify-between gap-4 overflow-hidden rounded-2xl border border-fuchsia-400/30 bg-[#0A0517]/88 px-4 py-3.5 shadow-[0_18px_45px_-14px_rgba(217,70,239,0.45)] backdrop-blur-2xl transition hover:border-cyan-400/55 sm:left-auto sm:min-w-[320px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-cyan-400/70 via-violet-500/70 to-fuchsia-500/70"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-mono font-medium text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                NEXT EVENT
              </span>
              <span className="text-white/25">·</span>
              <span className="font-mono text-[var(--text-muted)]">{featuredEvent.format}</span>
            </div>
            <div className="mt-1 truncate font-display text-sm font-semibold text-white">
              {featuredEvent.title}
            </div>
            <div className="mt-1">
              <CountdownTicker
                targetIso={
                  Date.parse(featuredEvent.starts_at) > Date.now()
                    ? featuredEvent.starts_at
                    : featuredEvent.ends_at
                }
                status={featuredEvent.status}
                compact
              />
            </div>
          </div>
          <span className="btn-codephoria inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>
      )}
    </div>
  );
}
