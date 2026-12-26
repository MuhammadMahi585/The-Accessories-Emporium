// The host refuses uploads over 4.5 MB, so a large photo is made smaller first.
const LIMIT = 4 * 1024 * 1024;

export async function fitFile(file) {
  if (file.size <= LIMIT) return file;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Choose a file under 4 MB.");
  let picture;
  try {
    picture = await createImageBitmap(file);
  } catch {
    throw new Error("That photo could not be read. Choose a different one.");
  }
  const scale = Math.min(1, 2400 / Math.max(picture.width, picture.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const brush = canvas.getContext("2d");
  brush.fillStyle = "#fff";
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const small = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86));
  if (!small || small.size > LIMIT) throw new Error("Choose a photo under 4 MB.");
  return new File([small], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}
