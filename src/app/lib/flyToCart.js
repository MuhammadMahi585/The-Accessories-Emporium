// Sends a small copy of the product photo into the cart icon.
export function flyToCart(id) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cart = document.querySelector("[data-cart-icon]");
  const photo = [...document.querySelectorAll(`[data-photo="${id}"]`)].find((item) => {
    const box = item.getBoundingClientRect();
    return box.width && box.bottom > 0 && box.top < window.innerHeight;
  });
  if (!cart || !photo) return;
  const from = photo.getBoundingClientRect();
  const to = cart.getBoundingClientRect();
  const copy = photo.cloneNode();
  copy.removeAttribute("data-photo");
  copy.className = "";
  copy.style.cssText = `position:fixed;left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px;object-fit:contain;z-index:120;pointer-events:none;border-radius:12px;background:#fff`;
  document.body.append(copy);
  const x = to.left + to.width / 2 - (from.left + from.width / 2);
  const y = to.top + to.height / 2 - (from.top + from.height / 2);
  const done = () => copy.remove();
  copy.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${x * 0.45}px, ${y * 0.45 - 90}px) scale(0.55) rotate(-10deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(14deg)`, opacity: 0.4 },
    ],
    { duration: 750, easing: "cubic-bezier(0.5, 0, 0.3, 1)" },
  ).finished.then(() => {
    done();
    cart.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], 280);
  }, done);
}
