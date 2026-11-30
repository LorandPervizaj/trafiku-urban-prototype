// Keep the desktop demonstration at the same proportions as the design frame.
// Scale the whole app so text and controls retain their mobile layout together.
const touchPointer = matchMedia("(pointer: coarse)");

function fitPreview() {
  const fullScreen = innerWidth <= 520 || (touchPointer.matches && innerHeight <= 520);
  const scale = Math.min(1, Math.max(0.1, (innerHeight - 48) / 844));
  document.body.dataset.previewMode = fullScreen ? "fullscreen" : "phone";
  document.documentElement.style.setProperty("--preview-scale", String(scale));
}

fitPreview();
window.addEventListener("resize", fitPreview);
touchPointer.addEventListener("change", fitPreview);
