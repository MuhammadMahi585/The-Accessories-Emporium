export const SPIN_FRAMES = 24;
const MAX_SIDE = 900;

// Gives up after 15 seconds so the form never hangs.
const wait = (target, name) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => { clean(); reject(new Error("The video took too long to read. Keep this page open, or try a shorter MP4.")); }, 15000);
    const done = () => { clean(); resolve(); };
    const fail = () => { clean(); reject(new Error("This video can't be read. Try an MP4 file.")); };
    const clean = () => { clearTimeout(timer); target.removeEventListener(name, done); target.removeEventListener("error", fail); };
    target.addEventListener(name, done);
    target.addEventListener("error", fail);
  });

const toFile = (canvas, index) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(new File([blob], `spin-${String(index).padStart(2, "0")}.jpg`, { type: "image/jpeg" })) : reject(new Error("A frame could not be saved."))), "image/jpeg", 0.85);
  });

// Takes evenly spaced pictures from a video of one full turn.
export async function framesFromVideo(file, count = SPIN_FRAMES) {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  // Browsers can pause loading for a video that is not on the page.
  video.style.cssText = "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:0;pointer-events:none";
  document.body.append(video);
  video.src = URL.createObjectURL(file);
  try {
    await wait(video, "loadeddata");
    if (!Number.isFinite(video.duration)) {
      // Some browser recordings only report their length after seeking past the end.
      video.currentTime = 1e6;
      await wait(video, "seeked");
    }
    const length = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d");
    const frames = [];
    for (let index = 0; index < count; index += 1) {
      const target = (index / count) * length + 0.001;
      if (Math.abs(video.currentTime - target) > 0.0005) {
        video.currentTime = target;
        await wait(video, "seeked");
      }
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(await toFile(canvas, index));
    }
    return frames;
  } finally {
    URL.revokeObjectURL(video.src);
    video.remove();
  }
}
