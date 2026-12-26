import { loadPhoto } from "./trimPhoto";

const SIZE = 720;
const SECONDS = 6;
const TYPES = ["video/mp4;codecs=avc1.42E01F", "video/mp4", "video/webm;codecs=vp9", "video/webm"];

export const canMakeVideo = () => typeof MediaRecorder !== "undefined" && TYPES.some((type) => MediaRecorder.isTypeSupported(type));

// Films one full turn of the product photo on a 3D box and returns it as a video file.
export async function makeProductVideo({ photo, backPhoto, name, tone, stage, onProgress }) {
  const type = TYPES.find((item) => MediaRecorder.isTypeSupported(item));
  const [THREE, models, { RoomEnvironment }, front, back] = await Promise.all([
    import("three"),
    import("@/app/components/store/models3d"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    loadPhoto(photo),
    loadPhoto(backPhoto),
  ]);
  if (!front) throw new Error("The product photo could not be loaded. Upload the photo again, then retry.");

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.style.cssText = "display:block;width:100%;height:100%";
  stage?.replaceChildren(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0c0c0d");
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  const lamp = new THREE.DirectionalLight("#ffffff", 2);
  lamp.position.set(3, 5, 6);
  scene.add(lamp);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.03, 14, 140), new THREE.MeshBasicMaterial({ color: tone, toneMapped: false }));
  ring.position.z = -1.9;
  const box = models.box({ photo: front, back, name, tone });
  scene.add(ring, box);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 7.4);

  const draw = (share) => {
    box.rotation.set(0.12, -0.45 + share * Math.PI * 2, 0);
    renderer.render(scene, camera);
  };

  let recorder;
  let frame = 0;
  const hidden = () => document.hidden && recorder?.state === "recording" && recorder.stop();
  try {
    draw(0);
    const parts = [];
    const stream = canvas.captureStream(30);
    recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000 });
    recorder.ondataavailable = (event) => event.data.size && parts.push(event.data);
    document.addEventListener("visibilitychange", hidden);
    let finished = false;
    await new Promise((resolve, reject) => {
      recorder.onstop = resolve;
      recorder.onerror = () => reject(new Error("This browser could not record the video."));
      recorder.start();
      const began = performance.now();
      const tick = (now) => {
        const share = Math.min(1, Math.max(0, (now - began) / 1000 / SECONDS));
        draw(share);
        onProgress?.(Math.round(share * 100));
        if (share < 1) frame = requestAnimationFrame(tick);
        else {
          finished = true;
          recorder.stop();
        }
      };
      frame = requestAnimationFrame(tick);
    });
    stream.getTracks().forEach((track) => track.stop());
    if (!finished) throw new Error("Keep this page open and in front while the video is made, then try again.");
    const plain = type.split(";")[0];
    return new File(parts, `product.${plain === "video/mp4" ? "mp4" : "webm"}`, { type: plain });
  } finally {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", hidden);
    models.disposeAll(scene);
    environment.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
}
