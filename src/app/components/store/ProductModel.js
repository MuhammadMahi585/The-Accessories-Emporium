"use client";
import { useEffect, useRef, useState } from "react";
import { cutout } from "@/app/lib/cutout";
import { modelFor, photoOf, toneFor } from "@/app/lib/format";
import ProductBox from "./ProductBox";

// The product is only seen from the side the photo shows, so it turns this far each way and no further.
const FAR = 0.62;

// The product itself in 3D, shaped from its own photo. Photos that can't be cut out keep the 3D box.
export default function ProductModel({ product, photo, className = "" }) {
  const host = useRef(null);
  const turn = useRef(null);
  const [state, setState] = useState("loading");
  const url = photo || photoOf(product);
  const kind = modelFor(product.category);
  const tone = toneFor(product.category);

  useEffect(() => {
    let cancelled = false;
    let stop = () => {};
    setState("loading");

    const start = async () => {
      const [THREE, shape] = await Promise.all([import("three"), cutout(url, kind)]);
      if (cancelled) return;
      if (!shape) return setState("box");
      const element = host.current;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const canvas = renderer.domElement;
      canvas.style.cssText = "display:block;width:100%;height:100%";
      element.appendChild(canvas);

      const { columns, rows, cell, wide, tall, heights, filled } = shape;
      const places = new Float32Array(columns * rows * 3);
      const spots = new Float32Array(columns * rows * 2);
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const at = row * columns + column;
          const x = (column - 1) * cell;
          const y = (row - 1) * cell;
          places.set([x - wide / 2, tall / 2 - y, heights[at]], at * 3);
          spots.set([x / wide, 1 - y / tall], at * 2);
        }
      }
      const faces = [];
      for (let row = 0; row < rows - 1; row += 1) {
        for (let column = 0; column < columns - 1; column += 1) {
          const a = row * columns + column;
          const [b, c, d] = [a + 1, a + columns, a + columns + 1];
          if (filled[a] || filled[b] || filled[c] || filled[d]) faces.push(a, c, b, b, c, d);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(places, 3));
      geometry.setAttribute("uv", new THREE.BufferAttribute(spots, 2));
      geometry.setIndex(faces);
      geometry.computeVertexNormals();
      const map = new THREE.CanvasTexture(shape.picture);
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const front = new THREE.MeshStandardMaterial({ map, alphaTest: 0.05, alphaToCoverage: true, roughness: 0.62, side: THREE.DoubleSide });
      const back = new THREE.MeshStandardMaterial({ map, color: "#777777", alphaTest: 0.05, alphaToCoverage: true, roughness: 0.9, side: THREE.DoubleSide });

      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight("#ffffff", "#d8d8d4", 2.5));
      const lamp = new THREE.DirectionalLight("#ffffff", 1.5);
      lamp.position.set(-1.5, 2.2, 3);
      scene.add(lamp);
      const model = new THREE.Group();
      const behind = new THREE.Mesh(geometry, back);
      behind.scale.z = -0.6;
      model.add(new THREE.Mesh(geometry, front), behind);
      scene.add(model);
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);

      const still = window.matchMedia("(prefers-reduced-motion: reduce)");
      const move = { y: still.matches ? -0.45 : -0.7, x: 0.1, toY: -0.45, toX: 0.1, drag: null, touched: false };
      turn.current = move;
      let frame = 0;
      let last = 0;
      let seconds = 0;
      const draw = (now) => {
        const step = Math.min((now - (last || now)) / 1000, 0.05);
        last = now;
        // It sways slowly until someone takes hold of it.
        if (!move.touched && !still.matches) {
          seconds += step;
          move.toY = -Math.cos(seconds * 0.75) * 0.45;
        }
        const rate = still.matches ? 1 : 1 - Math.exp(-(move.drag ? 20 : 6) * step);
        move.y += (move.toY - move.y) * rate;
        move.x += (move.toX - move.x) * rate;
        model.rotation.set(move.x, move.y, 0);
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      };
      const resize = () => {
        const { clientWidth, clientHeight } = element;
        if (!clientWidth || !clientHeight) return;
        renderer.setSize(clientWidth, clientHeight, false);
        camera.aspect = clientWidth / clientHeight;
        const half = Math.tan((camera.fov * Math.PI) / 360);
        camera.position.z = Math.max(tall * 1.42, (wide * 1.24) / camera.aspect) / 2 / half + 0.15;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      };
      const sizes = new ResizeObserver(resize);
      sizes.observe(element);
      const views = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        last = 0;
        if (entry.isIntersecting) frame = requestAnimationFrame(draw);
      });
      views.observe(element);
      stop = () => {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        views.disconnect();
        geometry.dispose();
        map.dispose();
        front.dispose();
        back.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
      setState("ready");
    };

    start().catch(() => !cancelled && setState("box"));
    return () => {
      cancelled = true;
      turn.current = null;
      stop();
    };
  }, [url, kind]);

  if (state === "box") return <ProductBox product={product} photo={photo} className={className} />;

  const limit = (value, most) => Math.max(-most, Math.min(most, value));
  const down = (event) => {
    if (!turn.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    turn.current.drag = { x: event.clientX, y: event.clientY };
    turn.current.touched = true;
    turn.current.toY = turn.current.y;
  };
  const drag = (event) => {
    const move = turn.current;
    if (!move?.drag) return;
    move.toY = limit(move.toY + (event.clientX - move.drag.x) * 0.009, FAR);
    move.toX = limit(move.toX + (event.clientY - move.drag.y) * 0.006, 0.45);
    move.drag = { x: event.clientX, y: event.clientY };
  };
  const up = () => {
    if (turn.current) turn.current.drag = null;
  };
  const key = (event) => {
    const [y, x] = { ArrowRight: [0.3, 0], ArrowLeft: [-0.3, 0], ArrowDown: [0, 0.2], ArrowUp: [0, -0.2] }[event.key] || [];
    if (y === undefined || !turn.current) return;
    event.preventDefault();
    turn.current.touched = true;
    turn.current.toY = limit(turn.current.toY + y, FAR);
    turn.current.toX = limit(turn.current.toX + x, 0.45);
  };

  return (
    <div className={`model-stage relative overflow-hidden ${className}`} style={{ "--tone": tone === "#f3f3f1" ? "#bdbdb7" : tone }}>
      <div className="box-ring" aria-hidden="true" />
      <div
        role="group" tabIndex={0} aria-label={`${product.name} in 3D. Use the arrow keys to turn it.`}
        onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      >
        {/* The flat photo shows until the 3D one is ready. */}
        <img src={url} data-photo={product._id} alt={product.name} draggable={false} className={`absolute inset-0 m-auto max-h-[62%] max-w-[72%] object-contain mix-blend-multiply transition-opacity duration-300 ${state === "ready" ? "opacity-0" : ""}`} />
        <div ref={host} aria-hidden="true" className="absolute inset-0" />
      </div>
    </div>
  );
}
