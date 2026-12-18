import { Component, type ReactNode, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { ShaderPreset } from '../../../shared/types';
import { useSystem } from '../../context/SystemContext';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec3 uAccent;
  uniform float uGlitch;
  uniform int uPreset; // 0: wireframe, 1: crt, 2: particle_grid, 3: fluid

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.02;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    vec3 bg = vec3(0.027, 0.020, 0.051);
    vec3 cyan = vec3(0.133, 0.827, 0.933);
    vec3 col = bg;

    float mDist = distance(uv, uMouse);
    float mouseGlow = smoothstep(0.45, 0.0, mDist) * 0.16;

    // Optional subtle glitch scan tear
    float tear = step(0.985 - uGlitch * 0.04, hash(vec2(floor(uv.y * 42.0), floor(uTime * 8.0))));
    vec2 guv = uv + vec2(tear * (hash(vec2(uTime, uv.y)) - 0.5) * 0.03 * uGlitch, 0.0);

    if (uPreset == 3) {
      // Fluid curl advection
      vec2 p = guv * 3.0;
      float q = fbm(p + uTime * 0.12);
      float r = fbm(p + q + vec2(1.7, 9.2) - uTime * 0.08 + (uMouse - 0.5) * 0.5);
      float f = fbm(p + r);
      col = mix(bg, uAccent * 0.36, smoothstep(0.25, 0.88, f));
      col += cyan * smoothstep(0.72, 0.96, r) * 0.16;
    } else if (uPreset == 1) {
      // CRT tactical radar + scanlines
      vec2 grid = abs(fract(guv * vec2(18.0, 10.0) - 0.5) - 0.5) / fwidth(guv * vec2(18.0, 10.0));
      float line = 1.0 - min(min(grid.x, grid.y), 1.0);
      float scan = sin(guv.y * 180.0 + uTime * 3.0) * 0.5 + 0.5;
      float pulse = smoothstep(0.06, 0.0, abs(fract(guv.y - uTime * 0.12) - 0.5));
      col += uAccent * line * 0.12;
      col += mix(uAccent, cyan, 0.45) * pulse * 0.24;
      col *= (0.90 + 0.10 * scan);
    } else if (uPreset == 2) {
      // Particle dot matrix wave
      vec2 st = guv * vec2(32.0, 18.0);
      vec2 cell = fract(st) - 0.5;
      vec2 id = floor(st);
      float wave = sin(id.x * 0.35 + uTime * 1.4) * cos(id.y * 0.4 - uTime * 1.1);
      float radius = 0.08 + 0.11 * (wave * 0.5 + 0.5);
      float dotMask = smoothstep(radius, radius - 0.04, length(cell));
      col += mix(uAccent, cyan, wave * 0.5 + 0.5) * dotMask * 0.42;
    } else {
      // Wireframe contour elevation waves
      float elev = fbm(guv * 3.4 + vec2(uTime * 0.05, -uTime * 0.04));
      float contour = abs(fract(elev * 12.0) - 0.5) / fwidth(elev * 12.0);
      float line = 1.0 - min(contour, 1.0);
      col += mix(uAccent, cyan, elev) * line * 0.30;
    }

    col += uAccent * mouseGlow;
    float vig = smoothstep(1.15, 0.25, distance(uv, vec2(0.5)));
    col *= mix(0.65, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function ShaderQuad({
  preset,
  accentHex,
  glitchIntensity,
  reducedMotion,
}: {
  preset: ShaderPreset;
  accentHex: string;
  glitchIntensity: number;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null);
  const mouseRef = useRef(new THREE.Vector2(0.5, 0.5));

  const presetIndex = useMemo(() => {
    if (preset === 'wireframe') return 0;
    if (preset === 'crt') return 1;
    if (preset === 'particle_grid') return 2;
    return 3;
  }, [preset]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uAccent: { value: new THREE.Color(accentHex) },
      uGlitch: { value: glitchIntensity },
      uPreset: { value: presetIndex },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uAccent.value.set(accentHex);
    matRef.current.uniforms.uGlitch.value = glitchIntensity;
    matRef.current.uniforms.uPreset.value = presetIndex;
  }, [accentHex, glitchIntensity, presetIndex]);

  useFrame((state, delta) => {
    if (!matRef.current) return;
    mouseRef.current.lerp(
      new THREE.Vector2((state.pointer.x + 1) * 0.5, (state.pointer.y + 1) * 0.5),
      0.08
    );
    matRef.current.uniforms.uMouse.value.copy(mouseRef.current);
    if (!reducedMotion) {
      matRef.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <mesh>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
      />
    </mesh>
  );
}

class ShaderErrorBoundary extends Component<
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

export function ShaderBackdropCanvas({
  preset,
  accentHex = '#8B5CF6',
  glitchIntensity = 0.3,
  className = '',
}: {
  preset: ShaderPreset;
  accentHex?: string;
  glitchIntensity?: number;
  className?: string;
}) {
  const { reducedMotion } = useSystem();

  const fallback = (
    <div
      className={`h-full w-full ${className}`}
      style={{
        background: `radial-gradient(circle at 25% 25%, ${accentHex}26, transparent 60%), #07050D`,
      }}
    />
  );

  return (
    <div className={`pointer-events-none h-full w-full overflow-hidden ${className}`}>
      <ShaderErrorBoundary fallback={fallback}>
        <Canvas
          dpr={[1, 1.5]}
          gl={{ antialias: false, alpha: false, powerPreference: 'low-power' }}
          orthographic
          camera={{ position: [0, 0, 1], zoom: 1 }}
        >
          <ShaderQuad
            preset={preset}
            accentHex={accentHex}
            glitchIntensity={glitchIntensity}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </ShaderErrorBoundary>
    </div>
  );
}
