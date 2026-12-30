'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ANATOMY_CASES } from '@/lib/cases-data';
import { useAnatomyStore } from '@/store/useAnatomyStore';
import { AnatomyPart, ModelVariant } from '@/lib/types';

export interface AnatomyCanvasHandle {
  zoomBy: (factor: number) => void;
  rotateStep: () => void;
  reset: () => void;
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-on-viewport bg-viewport-bg">
          <p className="font-headline text-title-md mb-2">3D Model Unavailable</p>
          <p className="font-body text-body-sm text-secondary max-w-sm">
            {this.state.message || 'Unable to load the WebGL anatomy model. Ensure your browser supports WebGL.'}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

/** Headless R3F Suspense fallback — toggles pure DOM loading indicator outside <Canvas>. */
function LoadingSignal({ onChange }: { onChange: (loading: boolean) => void }) {
  useEffect(() => {
    onChange(true);
    return () => onChange(false);
  }, [onChange]);
  return null;
}

function LoadedVariantMeshes({
  variant,
  xrayMode,
  isolateMode,
  selectedPart,
  onOrganClick,
}: {
  variant: ModelVariant;
  xrayMode: boolean;
  isolateMode: boolean;
  selectedPart: AnatomyPart | null;
  onOrganClick: () => void;
}) {
  const urls = variant.files.map((f) => f.url);
  const gltfs = useGLTF(urls);
  const gltfList = (Array.isArray(gltfs) ? gltfs : [gltfs]) as Array<{ scene: THREE.Group }>;

  // Shared bounding box across all aligned files so multi-part models stay locked together
  const { normalizedItems, scale, offset } = useMemo(() => {
    const items = variant.files.map((spec, idx) => {
      const cloned = gltfList[idx].scene.clone(true);
      return { spec, scene: cloned };
    });

    const box = new THREE.Box3();
    for (const item of items) {
      item.scene.updateMatrixWorld(true);
      box.expandByObject(item.scene);
    }

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const normScale = 2.05 / maxDim;

    return {
      normalizedItems: items,
      scale: normScale,
      offset: center.negate(),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant.id, urls.join('|')]);

  useEffect(() => {
    const createdMats: THREE.Material[] = [];
    for (const { spec, scene } of normalizedItems) {
      const isInner = spec.role === 'inner';
      const dimForIsolate = isolateMode && Boolean(selectedPart?.isPathology);
      const makeTranslucent = xrayMode && !isInner;
      const opacity = dimForIsolate
        ? isInner
          ? 0.5
          : 0.15
        : makeTranslucent
          ? 0.22
          : isInner
            ? 0.96
            : 1;

      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(makeTranslucent ? '#8fb0af' : spec.color),
        roughness: makeTranslucent ? 0.25 : (spec.roughness ?? 0.55),
        metalness: makeTranslucent ? 0.08 : (spec.metalness ?? 0.05),
        clearcoat: makeTranslucent ? 0.5 : 0.14,
        clearcoatRoughness: 0.32,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity >= 0.85,
        side: makeTranslucent ? THREE.DoubleSide : THREE.FrontSide,
        emissive: makeTranslucent ? new THREE.Color('#174c4f') : new THREE.Color('#000000'),
        emissiveIntensity: makeTranslucent ? 0.18 : 0,
      });
      createdMats.push(mat);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry && !mesh.geometry.attributes.normal) {
            mesh.geometry.computeVertexNormals();
          }
          mesh.material = mat;
          mesh.castShadow = !makeTranslucent;
          mesh.receiveShadow = true;
        }
      });
    }
    return () => {
      createdMats.forEach((m) => m.dispose());
    };
  }, [normalizedItems, xrayMode, isolateMode, selectedPart?.isPathology]);

  return (
    <group rotation={variant.rotation} onClick={(e) => { e.stopPropagation(); onOrganClick(); }}>
      <group scale={scale}>
        <group position={[offset.x, offset.y, offset.z]}>
          {normalizedItems.map(({ spec, scene }) => (
            <primitive key={spec.url} object={scene} />
          ))}
        </group>
      </group>
    </group>
  );
}

function PathologyVolume({
  part,
  selected,
  hovered,
  xrayMode,
  onSelect,
  onHover,
}: {
  part: AnatomyPart;
  selected: boolean;
  hovered: boolean;
  xrayMode: boolean;
  onSelect: () => void;
  onHover: (v: boolean) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const radius = part.pathologyRadius ?? 0.18;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 2.8) * (selected ? 0.08 : 0.04);
    if (meshRef.current) {
      meshRef.current.scale.setScalar(pulse);
    }
    if (haloRef.current) {
      haloRef.current.scale.setScalar(1.38 + Math.sin(t * 2.2) * 0.12);
    }
  });

  return (
    <group position={[part.pinPosition.x, part.pinPosition.y, part.pinPosition.z]}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <icosahedronGeometry args={[radius, 3]} />
        <meshStandardMaterial
          color="#C94A38"
          emissive="#C94A38"
          emissiveIntensity={selected ? 0.95 : hovered ? 0.75 : xrayMode ? 0.85 : 0.5}
          roughness={0.35}
          metalness={0.1}
          transparent
          opacity={xrayMode || selected ? 0.92 : 0.78}
          depthTest={!xrayMode}
        />
      </mesh>
      <mesh ref={haloRef}>
        <sphereGeometry args={[radius, 24, 24]} />
        <meshBasicMaterial
          color="#C94A38"
          transparent
          opacity={selected ? 0.22 : 0.12}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function SlicePlaneOverlay() {
  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const mriSliceIndex = useAnatomyStore((s) => s.mriSliceIndex);
  const slicePlaneVisible = useAnatomyStore((s) => s.slicePlaneVisible);
  const activeCase = ANATOMY_CASES[activeCaseSlug];

  if (!slicePlaneVisible) return null;

  const t = (mriSliceIndex - 1) / Math.max(1, activeCase.totalSlices - 1);
  const pos = activeCase.scanAxis === 'y' ? 0.78 - t * 1.56 : -0.78 + t * 1.56;
  const rotation: [number, number, number] =
    activeCase.scanAxis === 'y'
      ? [-Math.PI / 2, 0, 0]
      : activeCase.scanAxis === 'x'
        ? [0, Math.PI / 2, 0]
        : [0, 0, 0];
  const position: [number, number, number] =
    activeCase.scanAxis === 'y'
      ? [0, pos, 0]
      : activeCase.scanAxis === 'x'
        ? [pos, 0, 0]
        : [0, 0, pos];

  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={[2.15, 2.15]} />
        <meshBasicMaterial
          color="#91A99A"
          transparent
          opacity={0.07}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <lineLoop>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[
              new Float32Array([
                -1.075, -1.075, 0,
                1.075, -1.075, 0,
                1.075, 1.075, 0,
                -1.075, 1.075, 0,
              ]),
              3,
            ]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#91A99A" transparent opacity={0.55} />
      </lineLoop>
    </group>
  );
}

/** Projects 3D anatomical pin positions directly onto DOM overlay buttons (zero nested React roots). */
function PinProjector({
  parts,
  pinElsRef,
}: {
  parts: AnatomyPart[];
  pinElsRef: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
}) {
  const { camera, size } = useThree();
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    for (const part of parts) {
      const el = pinElsRef.current[part.meshName];
      if (!el) continue;

      projected.set(part.pinPosition.x, part.pinPosition.y, part.pinPosition.z);
      projected.project(camera);

      // Hide pins clipped behind the camera
      if (projected.z > 1 || projected.z < -1) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      const x = (projected.x * 0.5 + 0.5) * size.width;
      const y = (-projected.y * 0.5 + 0.5) * size.height;

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  });

  return null;
}

function CameraRig({
  controlsRef,
  userCommandRef,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  userCommandRef: React.MutableRefObject<{ zoomFactor: number | null; rotateDelta: number | null }>;
}) {
  const { camera } = useThree();
  const cameraTarget = useAnatomyStore((s) => s.cameraTarget);
  const cameraResetToken = useAnatomyStore((s) => s.cameraResetToken);
  const desiredPos = useRef(new THREE.Vector3(cameraTarget.x, cameraTarget.y, cameraTarget.z));
  const animating = useRef(true);

  useEffect(() => {
    desiredPos.current.set(cameraTarget.x, cameraTarget.y, cameraTarget.z);
    animating.current = true;
  }, [cameraTarget.x, cameraTarget.y, cameraTarget.z, cameraResetToken]);

  useFrame((_, delta) => {
    const cmd = userCommandRef.current;
    if (cmd.zoomFactor !== null && controlsRef.current) {
      const dir = camera.position.clone().sub(controlsRef.current.target);
      dir.multiplyScalar(cmd.zoomFactor);
      const len = THREE.MathUtils.clamp(dir.length(), 1.35, 6.2);
      dir.setLength(len);
      desiredPos.current.copy(controlsRef.current.target).add(dir);
      animating.current = true;
      cmd.zoomFactor = null;
    }
    if (cmd.rotateDelta !== null && controlsRef.current) {
      const offset = camera.position.clone().sub(controlsRef.current.target);
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), cmd.rotateDelta);
      desiredPos.current.copy(controlsRef.current.target).add(offset);
      animating.current = true;
      cmd.rotateDelta = null;
    }

    if (!animating.current) return;
    const step = 1 - Math.exp(-5.5 * Math.min(delta, 0.05));
    camera.position.lerp(desiredPos.current, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(new THREE.Vector3(0, 0, 0), step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos.current) < 0.015) {
      animating.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={1.35}
      maxDistance={6.2}
      onStart={() => {
        animating.current = false;
      }}
    />
  );
}

function SceneContent({
  controlsRef,
  userCommandRef,
  pinElsRef,
  visibleParts,
  onLoadingChange,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
  userCommandRef: React.MutableRefObject<{ zoomFactor: number | null; rotateDelta: number | null }>;
  pinElsRef: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  visibleParts: AnatomyPart[];
  onLoadingChange: (loading: boolean) => void;
}) {
  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const activeVariantId = useAnatomyStore((s) => s.activeVariantId);
  const selectedMesh = useAnatomyStore((s) => s.selectedMesh);
  const hoveredMesh = useAnatomyStore((s) => s.hoveredMesh);
  const xrayMode = useAnatomyStore((s) => s.xrayMode);
  const isolateMode = useAnatomyStore((s) => s.isolateMode);
  const selectMesh = useAnatomyStore((s) => s.selectMesh);
  const setHoveredMesh = useAnatomyStore((s) => s.setHoveredMesh);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const variant = activeCase.variants.find((v) => v.id === activeVariantId) ?? activeCase.variants[0];
  const selectedPart = activeCase.parts.find((p) => p.meshName === selectedMesh) ?? null;

  return (
    <>
      <color attach="background" args={['#151D1D']} />
      <ambientLight intensity={0.48} />
      <directionalLight position={[4, 6, 5]} intensity={1.65} color="#fff7ee" castShadow />
      <directionalLight position={[-4, 2, -4]} intensity={0.7} color="#bcd4d2" />
      <pointLight position={[0, -3, 2]} intensity={0.35} color="#91a99a" />

      <Environment resolution={256} frames={1}>
        <Lightformer intensity={2.2} position={[0, 6, 3]} scale={[10, 4, 1]} color="#fffaf2" />
        <Lightformer intensity={1.2} position={[-6, 2, 0]} rotation={[0, Math.PI / 2, 0]} scale={[8, 6, 1]} color="#cfe3e2" />
        <Lightformer intensity={1.0} position={[6, 1, -2]} rotation={[0, -Math.PI / 2, 0]} scale={[8, 6, 1]} color="#f5e6dc" />
      </Environment>

      <group>
        <Suspense fallback={<LoadingSignal onChange={onLoadingChange} />}>
          <LoadedVariantMeshes
            key={variant.id}
            variant={variant}
            xrayMode={xrayMode}
            isolateMode={isolateMode}
            selectedPart={selectedPart}
            onOrganClick={() => {
              const pathPart = activeCase.parts.find((p) => p.isPathology);
              if (pathPart && !selectedMesh) selectMesh(pathPart.meshName);
            }}
          />
        </Suspense>

        {activeCase.parts
          .filter((p) => p.isPathology)
          .map((part) => (
            <PathologyVolume
              key={part.meshName}
              part={part}
              selected={selectedMesh === part.meshName}
              hovered={hoveredMesh === part.meshName}
              xrayMode={xrayMode}
              onSelect={() => selectMesh(part.meshName)}
              onHover={(v) => setHoveredMesh(v ? part.meshName : null)}
            />
          ))}

        <SlicePlaneOverlay />
      </group>

      <PinProjector parts={visibleParts} pinElsRef={pinElsRef} />
      <ContactShadows position={[0, -1.25, 0]} opacity={0.35} scale={5} blur={2.4} far={3} color="#0a1010" />
      <CameraRig controlsRef={controlsRef} userCommandRef={userCommandRef} />
    </>
  );
}

export const AnatomyCanvas = React.forwardRef<
  AnatomyCanvasHandle,
  { compactPins?: boolean; className?: string }
>(function AnatomyCanvas({ compactPins = false, className = '' }, ref) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const userCommandRef = useRef<{ zoomFactor: number | null; rotateDelta: number | null }>({
    zoomFactor: null,
    rotateDelta: null,
  });
  const pinElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const activeCaseSlug = useAnatomyStore((s) => s.activeCaseSlug);
  const selectedMesh = useAnatomyStore((s) => s.selectedMesh);
  const hoveredMesh = useAnatomyStore((s) => s.hoveredMesh);
  const labelsVisible = useAnatomyStore((s) => s.labelsVisible);
  const selectMesh = useAnatomyStore((s) => s.selectMesh);
  const setHoveredMesh = useAnatomyStore((s) => s.setHoveredMesh);
  const resetCamera = useAnatomyStore((s) => s.resetCamera);

  const [webglReady, setWebglReady] = useState(true);
  const [isLoadingMesh, setIsLoadingMesh] = useState(false);

  const activeCase = ANATOMY_CASES[activeCaseSlug];
  const visibleParts = useMemo(() => {
    if (!labelsVisible) return [];
    if (!compactPins) return activeCase.parts;
    return activeCase.parts.filter((p) => p.meshName === selectedMesh || p.isPathology);
  }, [activeCase.parts, compactPins, labelsVisible, selectedMesh]);

  React.useImperativeHandle(ref, () => ({
    zoomBy: (factor: number) => {
      userCommandRef.current.zoomFactor = factor;
    },
    rotateStep: () => {
      userCommandRef.current.rotateDelta = Math.PI / 6;
    },
    reset: () => {
      resetCamera();
    },
  }));

  if (!webglReady) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-viewport-bg text-on-viewport font-body text-body-sm">
        WebGL context unavailable in this browser.
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <CanvasErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [2.8, 1.2, 3.0], fov: 38, near: 0.1, far: 100 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setWebglReady(false);
            });
          }}
        >
          <SceneContent
            controlsRef={controlsRef}
            userCommandRef={userCommandRef}
            pinElsRef={pinElsRef}
            visibleParts={visibleParts}
            onLoadingChange={setIsLoadingMesh}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Pure DOM loading indicator (replaces <Html> Suspense fallback) */}
      {isLoadingMesh && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="px-4 py-2.5 rounded-md bg-viewport-surface border border-slate-grey text-on-viewport font-mono text-mono-sm whitespace-nowrap flex items-center gap-2.5 shadow-ambient">
            <span className="w-2.5 h-2.5 rounded-full bg-secondary animate-pulse" />
            Loading 3D organ mesh…
          </div>
        </div>
      )}

      {/* Projected 3D anatomical pins rendered outside R3F (React 19 safe, crisp 60fps) */}
      {labelsVisible && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {visibleParts.map((part) => {
            const isSelected = selectedMesh === part.meshName;
            const isHovered = hoveredMesh === part.meshName;
            const cls = part.isPathology
              ? isSelected
                ? 'bg-pathology text-on-pathology border-on-pathology font-semibold'
                : 'bg-pathology/90 text-on-pathology border-on-pathology/70 hover:bg-pathology'
              : isSelected
                ? 'bg-primary text-on-primary border-on-primary font-semibold'
                : isHovered
                  ? 'bg-primary/90 text-on-primary border-secondary'
                  : 'bg-viewport-surface/95 text-on-viewport border-slate-grey/80 hover:border-secondary';

            return (
              <button
                key={part.meshName}
                ref={(el) => {
                  pinElsRef.current[part.meshName] = el;
                }}
                type="button"
                style={{ position: 'absolute', top: 0, left: 0, opacity: 0, willChange: 'transform' }}
                onClick={(e) => {
                  e.stopPropagation();
                  selectMesh(part.meshName);
                }}
                onMouseEnter={() => setHoveredMesh(part.meshName)}
                onMouseLeave={() => setHoveredMesh(null)}
                className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-label text-[11px] leading-tight whitespace-nowrap shadow-sm transition-colors duration-state-change ${cls}`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    part.isPathology ? 'bg-on-pathology' : isSelected ? 'bg-primary-container' : 'bg-secondary'
                  }`}
                />
                <span>{part.displayName}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
