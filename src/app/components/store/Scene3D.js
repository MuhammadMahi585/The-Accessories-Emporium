"use client";
import { useEffect, useRef, useState } from "react";
import { loadPhoto } from "@/app/lib/trimPhoto";

// kind: a model name from models3d.js, or a list of up to three to show side by side.
// "box" draws the given product photo on a retail box.
export default function Scene3D({ kind, box = {}, className = "", label }) {
  const kinds = [kind].flat();
  const names = `${kinds.join()}|${box.photo || ""}`;
  const host = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    let stop = () => {};
    let cancelled = false;

    const start = async () => {
      const [THREE, models, { RoomEnvironment }, photo] = await Promise.all([
        import("three"),
        import("./models3d"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        kinds.includes("box") ? loadPhoto(box.photo) : null,
      ]);
      if (cancelled) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const canvas = renderer.domElement;
      canvas.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
      element.appendChild(canvas);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = environment;
      const key = new THREE.DirectionalLight("#ffffff", 2.2);
      key.position.set(3, 5, 6);
      scene.add(key);

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
      const root = new THREE.Group();
      scene.add(root);
      const floats = [];
      const place = (model, x, y, z, scale, tilt) => {
        const holder = new THREE.Group();
        holder.position.set(x, y, z);
        holder.scale.setScalar(scale);
        model.rotation.x += tilt[0];
        model.rotation.z += tilt[1];
        holder.add(model);
        root.add(holder);
        floats.push({ holder, y, phase: floats.length * 1.9 });
      };

      const make = (name) => models[name]({ ...box, photo });
      const trio = kinds.length > 1;
      if (trio) {
        const middle = (kinds.length - 1) / 2;
        kinds.forEach((name, index) => {
          const x = (index - middle) * (kinds.length === 2 ? 3.4 : 2.8);
          place(make(name), x, 0, 0, index === 1 && kinds.length === 3 ? 0.9 : 0.74, [0.15, x === 0 || ["laptop", "monitor", "speaker"].includes(name) ? 0 : -0.1 * Math.sign(x)]);
        });
      } else {
        place(make(kinds[0]), 0, 0, 0, 1, [0.15, ["ssd", "usb", "mouse"].includes(kinds[0]) ? 0.28 : 0]);
      }

      const still = window.matchMedia("(prefers-reduced-motion: reduce)");
      const spin = { y: -0.6, x: 0.08, velocity: 0 };
      let drag = null;
      let frame = 0;
      let last = 0;
      let seconds = 0;
      let visible = false;

      const draw = (now) => {
        const step = Math.min((now - (last || now)) / 1000, 0.05);
        last = now;
        if (!still.matches) {
          seconds += step;
          if (!drag) {
            spin.y += (0.35 + spin.velocity) * step;
            spin.velocity *= 0.95;
          }
        }
        for (const item of floats) {
          item.holder.rotation.set(spin.x, spin.y + item.phase * 0.35, 0);
          item.holder.position.y = item.y + Math.sin(seconds * 1.1 + item.phase) * 0.09;
        }
        renderer.render(scene, camera);
      };
      const loop = (now) => {
        draw(now);
        frame = visible && !still.matches ? requestAnimationFrame(loop) : 0;
      };
      const wake = () => {
        if (visible && !frame) {
          last = 0;
          frame = requestAnimationFrame(loop);
        }
      };

      const resize = () => {
        const { clientWidth: width, clientHeight: height } = element;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        const tall = 4;
        const across = trio ? 7.6 : 4;
        const half = Math.tan((camera.fov * Math.PI) / 360);
        camera.position.z = Math.max(tall / 2 / half, across / 2 / half / camera.aspect) + 1;
        camera.updateProjectionMatrix();
        draw(performance.now());
      };
      const sizes = new ResizeObserver(resize);
      sizes.observe(element);
      const views = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
      });
      views.observe(element);

      const down = (event) => {
        drag = { x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
      };
      const move = (event) => {
        if (!drag) return;
        const dx = event.clientX - drag.x;
        spin.y += dx * 0.01;
        spin.velocity = dx * 0.12;
        spin.x = Math.max(-0.7, Math.min(0.7, spin.x + (event.clientY - drag.y) * 0.006));
        drag = { x: event.clientX, y: event.clientY };
        if (still.matches) draw(performance.now());
      };
      const up = () => {
        drag = null;
      };
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointermove", move);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);

      stop = () => {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        views.disconnect();
        models.disposeAll(scene);
        environment.dispose();
        pmrem.dispose();
        renderer.dispose();
        canvas.remove();
      };
    };

    start().catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      stop();
    };
  }, [names]);

  if (failed) return null;
  return <div ref={host} role="img" aria-label={label} className={`cursor-grab active:cursor-grabbing ${className}`} />;
}
