"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

function createSoftBokehTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.32, "rgba(255,255,255,0.72)");
  grad.addColorStop(0.7, "rgba(255,255,255,0.16)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Clean, lightweight 3D spatial background without any large central foreground objects:
 * renders an interactive glowing bokeh starfield and subtle purple/beige neural constellation
 * that responds smoothly to pointer movement, click pulses, and scroll depth.
 */
export function LandingScene3D({ iceTheme = false }: { iceTheme?: boolean }) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth < 640) return;

    const container = hostRef.current;
    if (!container) return;

    const isDesktop = window.innerWidth >= 1024;
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: isDesktop, powerPreference: "low-power" });
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(0, 0, 10.5);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const world = new THREE.Group();
    scene.add(world);

    const bokehTex = createSoftBokehTexture();

    // Layer 1: Warm Beige drifting starfield bokeh
    const nodeCount = isDesktop ? 38 : 22;
    const nodeCoords = new Float32Array(nodeCount * 3);
    const nodeBase: Array<{ x: number; y: number; z: number; sx: number; sy: number; phase: number }> = [];
    for (let i = 0; i < nodeCount; i++) {
      const x = (Math.random() - 0.5) * 19;
      const y = (Math.random() - 0.5) * 11;
      const z = (Math.random() - 0.5) * 5 - 1;
      nodeBase.push({
        x,
        y,
        z,
        sx: 0.22 + Math.random() * 0.35,
        sy: 0.18 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
      nodeCoords[i * 3] = x;
      nodeCoords[i * 3 + 1] = y;
      nodeCoords[i * 3 + 2] = z;
    }

    const nodesGeo = new THREE.BufferGeometry();
    nodesGeo.setAttribute("position", new THREE.BufferAttribute(nodeCoords, 3));
    const nodesMat = new THREE.PointsMaterial({
      color: new THREE.Color(iceTheme ? "#7C3AED" : "#F3DFC5"),
      map: bokehTex ?? undefined,
      size: 0.42,
      transparent: true,
      depthWrite: false,
      blending: iceTheme ? THREE.NormalBlending : THREE.AdditiveBlending,
      opacity: iceTheme ? 0.52 : 0.78,
    });
    const nodesPoints = new THREE.Points(nodesGeo, nodesMat);
    world.add(nodesPoints);

    // Layer 2: Ambient secondary violet micro-dust field
    const dustCount = isDesktop ? 56 : 30;
    const dustCoords = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustCoords[i * 3] = (Math.random() - 0.5) * 22;
      dustCoords[i * 3 + 1] = (Math.random() - 0.5) * 13;
      dustCoords[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1.5;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustCoords, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color(iceTheme ? "#9333EA" : "#C084FC"),
      map: bokehTex ?? undefined,
      size: 0.24,
      transparent: true,
      depthWrite: false,
      blending: iceTheme ? THREE.NormalBlending : THREE.AdditiveBlending,
      opacity: iceTheme ? 0.4 : 0.62,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    world.add(dustPoints);

    // Layer 3: Subtle dynamic neural constellation links between drifting stars
    const maxLines = nodeCount * 3;
    const lineCoords = new Float32Array(maxLines * 6);
    const linesGeo = new THREE.BufferGeometry();
    linesGeo.setAttribute("position", new THREE.BufferAttribute(lineCoords, 3));
    linesGeo.setDrawRange(0, 0);
    const linesMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(iceTheme ? "#7C3AED" : "#A855F7"),
      transparent: true,
      opacity: iceTheme ? 0.22 : 0.3,
    });
    const constellationLines = new THREE.LineSegments(linesGeo, linesMat);
    world.add(constellationLines);

    let px = 0;
    let py = 0;
    let scrollFactor = 0;
    let pulseEnergy = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      py = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    };
    const onPointerDown = () => {
      pulseEnergy = 1;
    };
    const onScroll = () => {
      scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight));
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const ro = new ResizeObserver(() => {
      if (!container || !renderer) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let raf = 0;
    let t = 0;
    let inView = true;
    let lastRender = 0;

    const tick = (now: number) => {
      if (!inView || document.hidden) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
      // Cap WebGL background loop to ~36fps for ultra-low GPU overhead
      if (now - lastRender < 28) return;
      lastRender = now;
      t += 0.022;
      pulseEnergy *= 0.94;

      const speedMul = 1 + pulseEnergy * 1.4;
      const nArr = (nodesGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < nodeCount; i++) {
        const b = nodeBase[i];
        nArr[i * 3] = b.x + Math.sin(t * b.sx * speedMul + b.phase) * 0.42;
        nArr[i * 3 + 1] = b.y + Math.cos(t * b.sy * speedMul + b.phase) * 0.34;
        nArr[i * 3 + 2] = b.z;
      }
      (nodesGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      let segIdx = 0;
      const lArr = (linesGeo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      const maxDistSq = 3.4 * 3.4;
      for (let i = 0; i < nodeCount && segIdx < maxLines; i++) {
        for (let j = i + 1; j < nodeCount && segIdx < maxLines; j++) {
          const dx = nArr[i * 3] - nArr[j * 3];
          const dy = nArr[i * 3 + 1] - nArr[j * 3 + 1];
          const dz = nArr[i * 3 + 2] - nArr[j * 3 + 2];
          if (dx * dx + dy * dy + dz * dz < maxDistSq) {
            const off = segIdx * 6;
            lArr[off] = nArr[i * 3];
            lArr[off + 1] = nArr[i * 3 + 1];
            lArr[off + 2] = nArr[i * 3 + 2];
            lArr[off + 3] = nArr[j * 3];
            lArr[off + 4] = nArr[j * 3 + 1];
            lArr[off + 5] = nArr[j * 3 + 2];
            segIdx++;
          }
        }
      }
      linesGeo.setDrawRange(0, segIdx * 2);
      (linesGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;

      dustPoints.rotation.y += 0.0005;
      world.rotation.y += (px * 0.22 - world.rotation.y) * 0.045;
      world.rotation.x += (-py * 0.16 - world.rotation.x) * 0.045;
      camera.position.y += (-scrollFactor * 0.8 - camera.position.y) * 0.05;

      renderer?.render(scene, camera);
    };

    const startLoop = () => {
      if (!raf && inView && !document.hidden) {
        raf = requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) startLoop();
      },
      { threshold: 0.02 }
    );
    io.observe(container);

    const onVisibility = () => {
      if (!document.hidden) startLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    startLoop();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("scroll", onScroll);

      nodesGeo.dispose();
      nodesMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      linesGeo.dispose();
      linesMat.dispose();
      bokehTex?.dispose();

      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [iceTheme]);

  return (
    <div
      ref={hostRef}
      className="pointer-events-none absolute inset-0 opacity-95 transition-opacity duration-700"
      aria-hidden="true"
    />
  );
}
