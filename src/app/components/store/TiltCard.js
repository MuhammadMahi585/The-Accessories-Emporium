"use client";

// Leans towards the mouse. Touch input is ignored so scrolling stays smooth.
export default function TiltCard({ className = "", innerClassName = "", strength = 7, children }) {
  const move = (event) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--ry", `${x * strength * 2}deg`);
    event.currentTarget.style.setProperty("--rx", `${-y * strength * 2}deg`);
  };
  const reset = (event) => {
    event.currentTarget.style.setProperty("--ry", "0deg");
    event.currentTarget.style.setProperty("--rx", "0deg");
  };

  return (
    <div className={`tilt ${className}`} onPointerMove={move} onPointerLeave={reset}>
      <div className={`tilt-inner ${innerClassName}`}>{children}</div>
    </div>
  );
}
