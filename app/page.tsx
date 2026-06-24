"use client";

import React, { useRef, useState, useEffect, Suspense } from "react";
import dynamic from "next/dynamic";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Float, ContactShadows, Environment, useTexture, RoundedBox, Html, useProgress } from "@react-three/drei";
import * as THREE from "three";

/* ==========================================
   1. 3D ASSETS & CANVAS
========================================== */

function Loader() {   
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="text-white/40 text-xs tracking-[0.3em] font-mono whitespace-nowrap">
        LOADING {progress.toFixed(0)}%
      </div>
    </Html>
  );
}

function CardMesh() {
  const [frontTex, backTex] = useTexture(["/card-front.png", "/card-back.png"]);
  const groupRef = useRef<THREE.Group>(null);
  const parallaxRef = useRef<THREE.Group>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const { gl } = useThree(); // <--- ADDED: To get max anisotropy for crisp textures

  useEffect(() => {
    const maxAnisotropy = gl.capabilities.getMaxAnisotropy();

    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.minFilter = THREE.LinearMipmapLinearFilter;
    frontTex.anisotropy = maxAnisotropy; // <--- FIX: Makes texture extremely crisp at sharp angles
    frontTex.needsUpdate = true; 
    
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.minFilter = THREE.LinearMipmapLinearFilter;
    backTex.anisotropy = maxAnisotropy; // <--- FIX: Makes texture extremely crisp at sharp angles
    
    // CRITICAL FIX: Flips the back texture horizontally
    backTex.wrapS = THREE.RepeatWrapping;
    backTex.repeat.x = -1;
    backTex.offset.x = 1; 
    backTex.needsUpdate = true; // <--- FIX: Forces the GPU to apply the flip, solving the mirrored text!
  }, [frontTex, backTex, gl]);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        isFlipped ? Math.PI : 0,
        5, 
        delta
      );
    }

    if (parallaxRef.current) {
      const mouseX = (state.pointer.x * Math.PI) / 20;
      const mouseY = (state.pointer.y * Math.PI) / 20;
      
      parallaxRef.current.rotation.x = THREE.MathUtils.damp(parallaxRef.current.rotation.x, -mouseY, 4, delta);
      parallaxRef.current.rotation.y = THREE.MathUtils.damp(parallaxRef.current.rotation.y, mouseX, 4, delta);
    }
  });

  return (
    <group ref={parallaxRef}>
      {/* <group ref={groupRef} onClick={(e) => { e.stopPropagation(); setIsFlipped(!isFlipped); }}> */}
    <group ref={groupRef}>
        {/* Core physical card with rounded edges */}
        <RoundedBox args={[3.5, 2, 0.02]} radius={0.03} smoothness={4}>
          <meshStandardMaterial color="#0a0a0a" roughness={0.9} metalness={0.1} envMapIntensity={0.2}/>
        </RoundedBox>

        {/* Front Texture Layer */}
        <mesh position={[0, 0, 0.0105]}>
          <planeGeometry args={[3.5, 2]} />
          <meshStandardMaterial map={frontTex} roughness={0.85} metalness={0.1} envMapIntensity={0.2} />
        </mesh>

        {/* Back Texture Layer */}
        <mesh position={[0, 0, -0.0105]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[3.5, 2]} />
          <meshStandardMaterial map={backTex} roughness={0.85} metalness={0.1} envMapIntensity={0.2}/>
        </mesh>
      </group>
    </group>
  );
}

function Scene() {
  const { viewport } = useThree();
  const [autoRotate, setAutoRotate] = useState(false);// toggle this to turn on and off auto-rotate after user interaction

  const scale = Math.min(1.4, viewport.width / 3.5);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[2, 5, 2]} intensity={0.5} castShadow />
      <spotLight position={[-5, 5, 5]} intensity={0.2} penumbra={1} />
      
      <Environment preset="city" />

      <group scale={scale}>
        <Float speed={2} rotationIntensity={0.1} floatIntensity={0.2}>
          <CardMesh />
        </Float>
      </group>

      <ContactShadows position={[0, -1.8, 0]} opacity={0.6} scale={6} blur={2.5} far={4} color="#000000" />

      <OrbitControls
        enableZoom={true}
        enablePan={false}
        autoRotate={autoRotate}
        autoRotateSpeed={0}
        minPolarAngle={Math.PI / 2.5}
        maxPolarAngle={Math.PI / 1.5}
        rotateSpeed={0.5}
      />
    </>
  );
}

function BusinessCard3DComponent() {
  return (
    <Canvas camera={{ position: [0, 0, 6], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }} className="pt-20">
      <Suspense fallback={<Loader />}>
        <Scene />
      </Suspense>
    </Canvas>
  );
}

/* ==========================================
   2. UI COMPONENTS
========================================== */

function ContactActions() {
  const handleSaveContact = () => {
    const vcard = `BEGIN:VCARD\nVERSION:3.0\nN:Senthil;Yogesh;;;\nFN:Yogesh Senthil\nORG:Enhanzers\nTITLE:Founder\nTEL;type=CELL:+919080133878\nEMAIL:contact@enhanzers.com\nURL:https://www.enhanzers.com\nEND:VCARD`;
    const blob = new Blob([vcard], { type: "text/vcard" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Yogesh - Enhanzers Agency.vcf";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full flex flex-col gap-4 max-w-[280px] mx-auto pb-10">
      
      <button onClick={handleSaveContact} className="w-full py-4 rounded-2xl bg-white text-black font-semibold text-sm tracking-wide hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_40px_rgba(255,255,255,0.1)] flex items-center justify-center gap-2">
        <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
        Save Contact
      </button>

      <a 
        href="tel:+919080133878" 
        className="group flex items-center justify-center gap-3 w-full py-4 px-6 rounded-2xl bg-gradient-to-b from-neutral-800 to-neutral-900 border border-neutral-700/50 text-white font-medium text-sm tracking-wide transition-all duration-300 ease-out hover:bg-neutral-800 hover:border-neutral-500 hover:scale-[1.02] active:scale-[0.98] shadow-lg backdrop-blur-md"
      >
        <svg className="transition-transform duration-300 group-hover:scale-110 text-neutral-400 group-hover:text-white" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
        </svg>
        Call Us
      </a>
      
    </div>
  );
}

/* ==========================================
   3. NEXT.JS PAGE EXPORT
========================================== */

const BusinessCard3D = dynamic(() => Promise.resolve(BusinessCard3DComponent), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-white/10 border-t-white rounded-full animate-spin" />
    </div>
  ),
});

export default function CardPage() {
  return (
    // {/* FIX: Added select-none and touch prevention classes to stop mobile highlighting/selection */}



    <main className="min-h-screen bg-neutral-300 text-white flex flex-col items-center overflow-x-hidden font-sans select-none [-webkit-user-select:none] [-webkit-touch-callout:none] [-webkit-tap-highlight-color:transparent] pt-12">
      
      <section className="relative w-full h-[55vh] md:h-[65vh] flex-shrink-0 cursor-grab active:cursor-grabbing pt-10">
        <BusinessCard3D />
      </section>

      <section className="w-full max-w-2xl px-6 flex flex-col items-center text-center z-10 relative mt-4 md:-mt-6">
         <ContactActions />
      </section>
      
    </main>
  );
}