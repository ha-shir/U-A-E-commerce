import { Suspense, useMemo, useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Environment, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { FABRIC_MATERIAL_PRESETS } from '../../data/fabricShowcaseDefaults';

function useProceduralWeaveTexture(fabricType) {
  return useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    if (fabricType === 'embroidered') {
      ctx.strokeStyle = '#c8c8c8';
      ctx.lineWidth = 2;
      for (let y = 16; y < size; y += 32) {
        for (let x = 16; x < size; x += 32) {
          ctx.beginPath();
          ctx.ellipse(x, y, 8, 4, Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(x, y, 8, 4, -Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else {
      const step = fabricType === 'cotton' || fabricType === 'georgette' ? 4 : 3;
      for (let y = 0; y < size; y += step) {
        ctx.fillStyle = y % (step * 2) === 0 ? '#8e8e8e' : '#727272';
        ctx.fillRect(0, y, size, 1);
      }
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = x % (step * 2) === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
        ctx.fillRect(x, 0, 1, size);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(6, 8);
    return texture;
  }, [fabricType]);
}

function CustomGltfMannequin({ modelUrl, colorHex, fabricType }) {
  const { scene } = useGLTF(modelUrl);
  const preset = FABRIC_MATERIAL_PRESETS[fabricType] || FABRIC_MATERIAL_PRESETS.silk;
  const bumpTex = useProceduralWeaveTexture(fabricType);

  const cloned = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((child) => {
      if (child.isMesh && child.material) {
        const mat = child.material.clone();
        if (child.name.toLowerCase().includes('fabric') || child.name.toLowerCase().includes('drape') || !child.name.toLowerCase().includes('stand')) {
          mat.color = new THREE.Color(colorHex);
          mat.roughness = preset.roughness;
          mat.metalness = preset.metalness;
          if ('sheen' in mat) mat.sheen = preset.sheen;
          mat.bumpMap = bumpTex;
          mat.bumpScale = preset.bumpScale;
          mat.transparent = preset.opacity < 1;
          mat.opacity = preset.opacity;
        }
        child.material = mat;
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene, colorHex, preset, bumpTex]);

  return <primitive object={cloned} position={[0, -1.05, 0]} scale={1} />;
}

function SculptedCoutureMannequin({ colorHex, fabricType }) {
  const preset = FABRIC_MATERIAL_PRESETS[fabricType] || FABRIC_MATERIAL_PRESETS.silk;
  const bumpTex = useProceduralWeaveTexture(fabricType);
  const targetColor = useMemo(() => new THREE.Color(colorHex), [colorHex]);
  const fabricMatRef = useRef();

  // Smoothly interpolate fabric color on swatch change
  useFrame((_, delta) => {
    if (fabricMatRef.current) {
      fabricMatRef.current.color.lerp(targetColor, Math.min(1, delta * 8));
    }
  });

  // Sculpted pleated skirt geometry with subtle organic drape waves
  const skirtGeometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.24, 0.72, 1.38, 72, 24, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const normY = (0.69 - y) / 1.38; // 0 at waist, 1 at hem
      const pleat = Math.sin(angle * 10 + normY * 1.4) * 0.042 * normY;
      const secondaryFold = Math.cos(angle * 5 - normY * 2.0) * 0.025 * normY;
      const radius = Math.sqrt(x * x + z * z) + pleat + secondaryFold;
      pos.setX(i, Math.cos(angle) * radius);
      pos.setZ(i, Math.sin(angle) * radius);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Draped bodice wrap geometry
  const sashGeometry = useMemo(() => {
    const geo = new THREE.CylinderGeometry(0.285, 0.255, 0.62, 48, 12, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = Math.atan2(z, x);
      const wave = Math.sin(angle * 6 + y * 9) * 0.014;
      const r = Math.sqrt(x * x + z * z) + wave;
      pos.setX(i, Math.cos(angle) * r);
      pos.setZ(i, Math.sin(angle) * r);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <group position={[0, -0.15, 0]}>
      {/* Linen Dress Form Neck & Upper Bust */}
      <mesh position={[0, 0.88, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.13, 0.18, 32]} />
        <meshStandardMaterial color="#DFD3C2" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.29, 0.34, 48]} />
        <meshStandardMaterial color="#DFD3C2" roughness={0.88} />
      </mesh>

      {/* Brushed Brass Neck Finial */}
      <mesh position={[0, 1.01, 0]} castShadow>
        <sphereGeometry args={[0.072, 32, 32]} />
        <meshStandardMaterial color="#AD9065" roughness={0.28} metalness={0.82} />
      </mesh>
      <mesh position={[0, 0.96, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.03, 32]} />
        <meshStandardMaterial color="#AD9065" roughness={0.3} metalness={0.8} />
      </mesh>

      {/* Draped Fabric Bodice */}
      <mesh geometry={sashGeometry} position={[0, 0.44, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          ref={fabricMatRef}
          color={colorHex}
          roughness={preset.roughness}
          metalness={preset.metalness}
          sheen={preset.sheen}
          sheenRoughness={preset.sheenRoughness}
          sheenColor="#FFFFFF"
          bumpMap={bumpTex}
          bumpScale={preset.bumpScale}
          side={THREE.DoubleSide}
          transparent={preset.opacity < 1}
          opacity={preset.opacity}
        />
      </mesh>

      {/* Flowing Shoulder Drape Sash */}
      <mesh position={[-0.14, 0.64, 0.04]} rotation={[0.18, 0.3, -0.45]} castShadow>
        <torusGeometry args={[0.22, 0.045, 20, 48, Math.PI * 1.15]} />
        <meshPhysicalMaterial
          color={colorHex}
          roughness={preset.roughness}
          metalness={preset.metalness}
          sheen={preset.sheen}
          sheenRoughness={preset.sheenRoughness}
          sheenColor="#FFFFFF"
          bumpMap={bumpTex}
          bumpScale={preset.bumpScale}
          transparent={preset.opacity < 1}
          opacity={preset.opacity}
        />
      </mesh>

      {/* Pleated Draped Skirt */}
      <mesh geometry={skirtGeometry} position={[0, -0.52, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={colorHex}
          roughness={preset.roughness}
          metalness={preset.metalness}
          sheen={preset.sheen}
          sheenRoughness={preset.sheenRoughness}
          sheenColor="#FFFFFF"
          bumpMap={bumpTex}
          bumpScale={preset.bumpScale}
          side={THREE.DoubleSide}
          transparent={preset.opacity < 1}
          opacity={preset.opacity}
        />
      </mesh>

      {/* Minimalist Brass Pole & Stationary Wooden Circular Display Platform */}
      <mesh position={[0, -1.05, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.65, 24]} />
        <meshStandardMaterial color="#AD9065" roughness={0.35} metalness={0.75} />
      </mesh>
      <mesh position={[0, -1.39, 0]} receiveShadow>
        <cylinderGeometry args={[0.42, 0.46, 0.06, 64]} />
        <meshStandardMaterial color="#8A6848" roughness={0.55} metalness={0.08} />
      </mesh>
      <mesh position={[0, -1.36, 0]}>
        <torusGeometry args={[0.42, 0.008, 12, 64]} />
        <meshStandardMaterial color="#AD9065" roughness={0.3} metalness={0.8} />
      </mesh>
    </group>
  );
}

export default function MannequinCanvas({
  modelUrl,
  colorHex,
  fabricType,
  autoRotate,
  rotationSpeed,
  isInView,
  controlsRef,
  prefersReducedMotion,
}) {
  const [isInteracting, setIsInteracting] = useState(false);
  const resumeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const handleInteractionStart = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    setIsInteracting(true);
  };

  const handleInteractionEnd = () => {
    resumeTimerRef.current = setTimeout(() => {
      setIsInteracting(false);
    }, 2000);
  };

  const shouldAutoRotate = Boolean(autoRotate && !isInteracting && isInView && !prefersReducedMotion);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={isInView ? 'always' : 'demand'}
      camera={{ position: [0, 0.15, 4.15], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      className="w-full h-full touch-pan-y cursor-grab active:cursor-grabbing"
    >
      <ambientLight intensity={0.68} color="#FFFDF9" />
      <directionalLight
        position={[3.5, 5, 4]}
        intensity={1.35}
        color="#FFF8EE"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-3.5, 2, -2.5]} intensity={0.45} color="#E4D7C5" />

      <Suspense fallback={null}>
        <Environment preset="studio" environmentIntensity={0.45} />
        {modelUrl ? (
          <CustomGltfMannequin modelUrl={modelUrl} colorHex={colorHex} fabricType={fabricType} />
        ) : (
          <SculptedCoutureMannequin colorHex={colorHex} fabricType={fabricType} />
        )}
        <ContactShadows
          position={[0, -1.55, 0]}
          opacity={0.32}
          scale={3.8}
          blur={2.4}
          far={2.5}
          color="#282521"
        />
      </Suspense>

      <OrbitControls
        ref={controlsRef}
        enableZoom={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        autoRotate={shouldAutoRotate}
        autoRotateSpeed={rotationSpeed * 2.2}
        minPolarAngle={Math.PI / 2 - 0.08}
        maxPolarAngle={Math.PI / 2 + 0.08}
        onStart={handleInteractionStart}
        onEnd={handleInteractionEnd}
      />
    </Canvas>
  );
}
