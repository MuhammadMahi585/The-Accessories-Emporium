// Headset, SSD and USB drive shapes, built in code so there are no model files to download.
// userData.out says which way a part travels when the product is opened up.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const metal = (color, roughness = 0.35, metalness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const matte = (color, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 });
const gloss = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.25 });

function mesh(geometry, material, position = [0, 0, 0], rotation = [0, 0, 0], out = null) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  item.rotation.set(...rotation);
  if (out) item.userData.out = new THREE.Vector3(...out);
  return item;
}

export function headset() {
  const group = new THREE.Group();
  const black = gloss("#202023");
  const red = metal("#d11a21", 0.35, 0.45);
  const pad = matte("#101011", 0.95);
  const steel = metal("#c3c6cc", 0.22, 0.95);
  const turn = [0, 0, Math.PI / 2];
  const face = [0, Math.PI / 2, 0];

  group.add(mesh(new THREE.TorusGeometry(1.32, 0.13, 28, 110, Math.PI), black, [0, 0.35, 0], [0, 0, 0], [0, 0.55, 0]));
  group.add(mesh(new THREE.TorusGeometry(1.16, 0.1, 22, 90, Math.PI * 0.72), pad, [0, 0.38, 0], [0, 0, Math.PI * 0.14], [0, 0.12, 0]));

  for (const side of [-1, 1]) {
    const x = (value) => side * value;
    group.add(mesh(new THREE.CapsuleGeometry(0.06, 0.62, 8, 18), steel, [x(1.32), 0.12, 0], [0, 0, 0], [x(0.1), 0.25, 0]));
    group.add(mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.34, 72), black, [x(1.3), -0.45, 0], side > 0 ? [0, 0, -Math.PI / 2] : turn, [x(0.45), 0, 0]));
    group.add(mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 64), metal("#8d9097", 0.5, 0.9), [x(1.14), -0.45, 0], turn, [x(0.12), 0, 0]));
    group.add(mesh(new THREE.TorusGeometry(0.34, 0.03, 12, 60), matte("#ffd21f", 0.5), [x(1.11), -0.45, 0], face, [x(0.12), 0, 0]));
    group.add(mesh(new THREE.TorusGeometry(0.47, 0.17, 26, 72), pad, [x(1.08), -0.45, 0], face, [x(-0.3), 0, 0]));
    group.add(mesh(new THREE.TorusGeometry(0.5, 0.035, 16, 72), red, [x(1.48), -0.45, 0], face, [x(0.75), 0, 0]));
    group.add(mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.05, 64), black, [x(1.485), -0.45, 0], side > 0 ? [0, 0, -Math.PI / 2] : turn, [x(0.95), 0, 0]));
    group.add(mesh(new THREE.TorusGeometry(0.2, 0.022, 12, 48), steel, [x(1.515), -0.45, 0], face, [x(0.95), 0, 0]));
  }

  const boom = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, -0.85, 0.3),
    new THREE.Vector3(-1.2, -1.2, 0.8),
    new THREE.Vector3(-0.75, -1.3, 1.2),
    new THREE.Vector3(-0.3, -1.25, 1.35),
  ]);
  const away = [-0.2, -0.45, 0.4];
  group.add(mesh(new THREE.TubeGeometry(boom, 60, 0.035, 14), black, [0, 0, 0], [0, 0, 0], away));
  group.add(mesh(new THREE.CapsuleGeometry(0.1, 0.16, 12, 24), pad, [-0.24, -1.24, 1.37], turn, away));
  group.add(mesh(new THREE.TorusGeometry(0.1, 0.014, 10, 36), red, [-0.32, -1.24, 1.37], face, away));
  group.position.y = 0.15;
  return group;
}

export function ssd() {
  const group = new THREE.Group();
  const shell = metal("#6b6f77", 0.32, 0.85);
  const lid = [0, 0, 0.95];
  const base = [0, 0, -0.85];
  group.add(mesh(new RoundedBoxGeometry(1.75, 2.35, 0.15, 8, 0.07), shell, [0, 0, 0.09], [0, 0, 0], lid));
  group.add(mesh(new RoundedBoxGeometry(1.75, 2.35, 0.15, 8, 0.07), shell, [0, 0, -0.09], [0, 0, 0], base));
  group.add(mesh(new RoundedBoxGeometry(1.81, 2.41, 0.13, 6, 0.06), matte("#161618", 0.6), [0, 0, 0], [0, 0, 0], [0, 0, -0.45]));
  for (let i = 0; i < 9; i += 1) {
    group.add(mesh(new RoundedBoxGeometry(1.36, 0.045, 0.03, 2, 0.012), matte("#2b2e33"), [0, 0.8 - i * 0.15, 0.17], [0, 0, 0], lid));
  }
  group.add(mesh(new THREE.BoxGeometry(0.42, 0.075, 0.02), matte("#ffd21f"), [-0.47, -0.88, 0.168], [0, 0, 0], lid));
  // The board and its memory chips stay inside the shell until it opens.
  const inside = [0, 0, 0.18];
  group.add(mesh(new THREE.BoxGeometry(1.4, 1.95, 0.03), matte("#0f5a3c", 0.55), [0, 0, 0.02], [0, 0, 0], inside));
  for (const [x, y, w, h] of [[-0.32, 0.5, 0.5, 0.62], [0.34, 0.5, 0.5, 0.62], [-0.32, -0.25, 0.5, 0.5], [0.36, -0.22, 0.38, 0.38]]) {
    group.add(mesh(new RoundedBoxGeometry(w, h, 0.05, 2, 0.015), gloss("#111113"), [x, y, 0.045], [0, 0, 0], inside));
  }
  for (let i = 0; i < 7; i += 1) {
    group.add(mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), metal("#d9b04a", 0.3, 1), [-0.45 + i * 0.15, -0.7, 0.045], [0, 0, 0], inside));
  }
  group.add(mesh(new RoundedBoxGeometry(0.34, 0.14, 0.11, 4, 0.04), metal("#c3c6cc", 0.25, 0.95), [0, -1.17, 0], [0, 0, 0], inside));
  group.add(mesh(new RoundedBoxGeometry(0.26, 0.03, 0.045, 2, 0.01), matte("#020202"), [0, -1.235, 0], [0, 0, 0], inside));
  return group;
}

export function usb() {
  const group = new THREE.Group();
  const steel = metal("#d5d8dc", 0.2, 0.95);
  const body = gloss("#1c1c1f");
  const up = [0, 0.75, 0];
  const front = [0, 0, 0.6];
  group.add(mesh(new RoundedBoxGeometry(0.86, 1.75, 0.16, 6, 0.075), body, [0, -0.45, 0.075], [0, 0, 0], front));
  group.add(mesh(new RoundedBoxGeometry(0.86, 1.75, 0.16, 6, 0.075), body, [0, -0.45, -0.075], [0, 0, 0], [0, 0, -0.6]));
  group.add(mesh(new RoundedBoxGeometry(0.62, 0.74, 0.22, 4, 0.03), steel, [0, 0.76, 0], [0, 0, 0], up));
  group.add(mesh(new THREE.BoxGeometry(0.54, 0.02, 0.08), matte("#1746a2"), [0, 1.127, -0.03], [0, 0, 0], up));
  for (const side of [-1, 1]) {
    group.add(mesh(new THREE.BoxGeometry(0.13, 0.13, 0.02), matte("#060606"), [side * 0.15, 0.9, 0.104], [0, 0, 0], up));
  }
  group.add(mesh(new THREE.BoxGeometry(0.6, 1.4, 0.03), matte("#0f5a3c", 0.55), [0, -0.4, 0]));
  group.add(mesh(new RoundedBoxGeometry(0.46, 0.6, 0.05, 2, 0.015), gloss("#111113"), [0, -0.62, 0.03]));
  group.add(mesh(new RoundedBoxGeometry(0.28, 0.28, 0.05, 2, 0.015), gloss("#111113"), [0, 0, 0.03]));
  group.add(mesh(new THREE.TorusGeometry(0.24, 0.07, 20, 60), metal("#d11a21", 0.4, 0.4), [0, -1.5, 0], [0, 0, 0], [0, -0.35, 0]));
  group.add(mesh(new THREE.BoxGeometry(0.46, 0.09, 0.02), matte("#ffd21f"), [0, -0.1, 0.16], [0, 0, 0], front));
  return group;
}

export function keyboard() {
  const group = new THREE.Group();
  const caps = [0, 0, 0.7];
  group.add(mesh(new RoundedBoxGeometry(3.3, 1.25, 0.2, 6, 0.08), gloss("#202023")));
  group.add(mesh(new THREE.BoxGeometry(3.05, 1.02, 0.03), matte("#0b0b0c"), [0, 0, 0.1]));
  const key = matte("#34353a", 0.55);
  const accent = metal("#d11a21", 0.4, 0.3);
  const small = new RoundedBoxGeometry(0.19, 0.17, 0.13, 3, 0.03);
  for (let row = 0; row < 5; row += 1) {
    for (let column = 0; column < 14; column += 1) {
      if (row === 4 && column > 3 && column < 10) continue;
      const marked = (row === 0 && column === 0) || (row === 1 && column === 2) || (row === 2 && column > 0 && column < 4);
      group.add(mesh(small, marked ? accent : key, [-1.4 + column * 0.215, 0.4 - row * 0.2, 0.17], [0, 0, 0], caps));
    }
  }
  group.add(mesh(new RoundedBoxGeometry(1.27, 0.17, 0.13, 3, 0.03), key, [-0.002, -0.4, 0.17], [0, 0, 0], caps));
  group.add(mesh(new THREE.BoxGeometry(3.2, 0.025, 0.02), matte("#ffd21f"), [0, -0.57, 0.105]));
  return group;
}

export function mouse() {
  const group = new THREE.Group();
  const shell = new THREE.SphereGeometry(0.95, 64, 48);
  shell.scale(0.78, 1.32, 0.62);
  group.add(mesh(shell, gloss("#202023"), [0, 0, 0], [0, 0, 0], [0, 0, 0.5]));
  group.add(mesh(new RoundedBoxGeometry(1.2, 2.1, 0.16, 6, 0.08), matte("#0e0e0f"), [0, 0, -0.42], [0, 0, 0], [0, 0, -0.5]));
  group.add(mesh(new THREE.BoxGeometry(0.025, 1.0, 0.5), matte("#050505"), [0, 0.72, 0.28], [0, 0, 0], [0, 0, 0.5]));
  group.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.15, 40), metal("#d11a21", 0.4, 0.4), [0, 0.62, 0.42], [0, 0, Math.PI / 2], [0, 0.2, 0.95]));
  group.add(mesh(new THREE.TorusGeometry(0.19, 0.02, 10, 40), matte("#ffd21f"), [0, 0.62, 0.42], [0, Math.PI / 2, 0], [0, 0.2, 0.95]));
  const cable = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.2, -0.2), new THREE.Vector3(0.05, 1.6, -0.2), new THREE.Vector3(0.35, 1.8, -0.35), new THREE.Vector3(0.7, 1.75, -0.7)]);
  group.add(mesh(new THREE.TubeGeometry(cable, 40, 0.04, 12), matte("#161618"), [0, 0, 0], [0, 0, 0], [0, 0.3, -0.3]));
  return group;
}

// A lit screen, painted once.
function screen(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = Math.round((512 * height) / width);
  const brush = canvas.getContext("2d");
  brush.fillStyle = "#101014";
  brush.fillRect(0, 0, canvas.width, canvas.height);
  for (const [color, x, y, r] of [["#ffd21f", 0.72, 0.55, 0.32], ["#d11a21", 0.5, 0.75, 0.25], ["#f3f3f1", 0.3, 0.42, 0.14]]) {
    brush.fillStyle = color;
    brush.beginPath();
    brush.arc(canvas.width * x, canvas.height * y, canvas.height * r, 0, Math.PI * 2);
    brush.fill();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
}

export function laptop() {
  const group = new THREE.Group();
  const shell = metal("#8d9097", 0.32, 0.85);
  const base = new THREE.Group();
  base.add(mesh(new RoundedBoxGeometry(2.9, 0.12, 1.9, 6, 0.05), shell));
  base.add(mesh(new THREE.BoxGeometry(2.5, 0.02, 0.85), matte("#161618"), [0, 0.065, -0.3]));
  base.add(mesh(new THREE.BoxGeometry(0.85, 0.015, 0.5), metal("#a7aab1", 0.4, 0.8), [0, 0.065, 0.55]));
  const key = matte("#33343a");
  const cap = new THREE.BoxGeometry(0.17, 0.03, 0.14);
  for (let row = 0; row < 4; row += 1) for (let column = 0; column < 12; column += 1) base.add(mesh(cap, key, [-1.12 + column * 0.203, 0.085, -0.6 + row * 0.2]));
  base.position.set(0, -0.8, 0.2);
  base.userData.out = new THREE.Vector3(0, -0.4, 0.2);
  const lid = new THREE.Group();
  lid.add(mesh(new RoundedBoxGeometry(2.9, 1.9, 0.09, 6, 0.04), shell, [0, 0.95, 0]));
  const glass = screen(2.7, 1.68);
  glass.position.set(0, 0.96, 0.05);
  lid.add(glass);
  lid.position.set(0, -0.76, -0.74);
  lid.rotation.x = -0.28;
  lid.userData.out = new THREE.Vector3(0, 0.45, -0.2);
  group.add(base, lid);
  return group;
}

export function monitor() {
  const group = new THREE.Group();
  const black = gloss("#1c1c1f");
  group.add(mesh(new RoundedBoxGeometry(3.2, 1.95, 0.14, 6, 0.05), black, [0, 0.4, 0], [0, 0, 0], [0, 0.2, -0.3]));
  const glass = screen(3.04, 1.74);
  glass.position.set(0, 0.43, 0.075);
  glass.userData.out = new THREE.Vector3(0, 0.2, 0.7);
  group.add(glass);
  group.add(mesh(new RoundedBoxGeometry(1.2, 0.7, 0.18, 4, 0.05), matte("#121214"), [0, 0.35, -0.13], [0, 0, 0], [0, 0.2, -0.75]));
  group.add(mesh(new RoundedBoxGeometry(0.34, 1.1, 0.1, 4, 0.03), metal("#8d9097", 0.35, 0.85), [0, -0.75, -0.16], [0, 0, 0], [0, -0.3, -0.4]));
  group.add(mesh(new RoundedBoxGeometry(1.35, 0.08, 0.8, 4, 0.03), metal("#8d9097", 0.35, 0.85), [0, -1.3, 0], [0, 0, 0], [0, -0.5, 0]));
  return group;
}

export function speaker() {
  const group = new THREE.Group();
  const turn = [Math.PI / 2, 0, 0];
  group.add(mesh(new RoundedBoxGeometry(1.5, 2.5, 1.1, 8, 0.12), gloss("#202023"), [0, 0, -0.1], [0, 0, 0], [0, 0, -0.5]));
  for (const [y, size] of [[-0.45, 0.56], [0.7, 0.3]]) {
    group.add(mesh(new THREE.TorusGeometry(size, 0.06, 20, 72), metal("#c3c6cc", 0.25, 0.95), [0, y, 0.46], [0, 0, 0], [0, 0, 0.35]));
    group.add(mesh(new THREE.CylinderGeometry(size, size * 0.45, 0.14, 56, 1, true), new THREE.MeshStandardMaterial({ color: "#2b2c30", roughness: 0.8, side: THREE.DoubleSide }), [0, y, 0.42], turn, [0, 0, 0.7]));
    group.add(mesh(new THREE.SphereGeometry(size * 0.42, 32, 24, 0, Math.PI * 2, 0, Math.PI / 2), metal("#d11a21", 0.4, 0.4), [0, y, 0.38], turn, [0, 0, 1]));
  }
  group.add(mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), matte("#ffd21f"), [0, -1.12, 0.455]));
  return group;
}

const words = (text, width, height, color, ink) => {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = Math.round((768 * height) / width);
  const brush = canvas.getContext("2d");
  brush.fillStyle = color;
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.fillStyle = ink;
  brush.textBaseline = "middle";
  brush.textAlign = "center";
  let size = canvas.height * 0.34;
  const font = () => { brush.font = `800 ${size}px Archivo, Arial, sans-serif`; };
  font();
  while (size > 18 && brush.measureText(text).width > canvas.width * 0.88) { size -= 3; font(); }
  brush.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.9);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6 });
};

// Any product without its own model: a retail box with the real photo on the front.
// photo is a canvas or image that has finished loading, or null.
export function box({ photo = null, back = null, name = "", tone = "#ffd21f" } = {}) {
  const group = new THREE.Group();
  const shape = photo ? photo.width / photo.height : 1;
  const height = shape > 1.25 ? 1.95 : 2.4;
  const width = Math.min(2.7, Math.max(1.6, (height - 0.3) * shape + 0.3));
  const depth = 0.72;
  const ink = tone === "#e0242b" ? "#ffffff" : "#111111";
  const card = matte("#ffffff", 0.55);
  const color = matte(tone, 0.55);
  // Order of box sides in three.js: right, left, top, bottom, front, back.
  const spine = words(name, height, depth, tone, ink);
  spine.map.center.set(0.5, 0.5);
  spine.map.rotation = Math.PI / 2;
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), [spine, spine, color, color, card, back ? card : words(name, width, height, "#1b1b1e", "#ffffff")]);
  group.add(body);
  for (const [picture, side] of [[photo, 1], [back, -1]]) {
    if (!picture) continue;
    const ratio = picture.width / picture.height;
    const map = new THREE.CanvasTexture(picture);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const fit = Math.min((width - 0.24) / ratio, height - 0.24);
    const print = new THREE.Mesh(new THREE.PlaneGeometry(fit * ratio, fit), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    print.position.z = side * (depth / 2 + 0.004);
    if (side < 0) print.rotation.y = Math.PI;
    group.add(print);
  }
  return group;
}

export function disposeAll(root) {
  root.traverse((item) => {
    item.geometry?.dispose();
    for (const material of [item.material].flat()) {
      material?.map?.dispose();
      material?.dispose();
    }
  });
}
