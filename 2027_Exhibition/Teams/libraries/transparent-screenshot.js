// TRANSPARENT SCREENSHOT
// Press S: saves the poster as a PNG with a transparent background.
// Black becomes fully transparent, white stays fully opaque, and everything in
// between becomes semi-transparent, so a dark glow or a fading trail keeps
// its softness. Laid over black, the PNG looks exactly like the poster;
// laid over anything else, only the drawing shows.
//
// Use: load this file after p5 in a team's index.html:
//   <script src="../libraries/transparent-screenshot.js"></script>
// Pressing S then saves the transparent PNG instead of the sketch's own
// screenshot. From a sketch you can also call saveTransparent('name').

(function () {
  // the poster's canvas, as a PNG with black turned into transparency
  function saveTransparent(name) {
    // the sketch's own canvas (not the tracking library's debug overlay)
    const src = (window.drawingContext && window.drawingContext.canvas)
      || document.getElementById('defaultCanvas0')
      || document.querySelector('canvas');
    if (!src) return;

    // copy it onto a plain 2D canvas (works for WEBGL sketches too)
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, out.width, out.height);
    const px = img.data;

    // "unmultiply" black: the brightest channel becomes the alpha, and the
    // colour is brightened by the same amount, so over black nothing changes
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const a = Math.max(r, g, b);
      if (a === 0) {
        px[i + 3] = 0;
        continue;
      }
      const k = 255 / a;
      px[i] = Math.round(r * k);
      px[i + 1] = Math.round(g * k);
      px[i + 2] = Math.round(b * k);
      px[i + 3] = Math.round((a * px[i + 3]) / 255);
    }
    ctx.putImageData(img, 0, 0);

    // file name: the team's folder and the time, e.g. Team1-2026-12-09-15-40-12.png
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length && /\.html?$/i.test(parts[parts.length - 1])) parts.pop();
    const folder = parts.length ? decodeURIComponent(parts[parts.length - 1]).replace(/\s+/g, '-') : 'poster';
    const d = new Date();
    const two = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
    const file = `${name || folder}-${stamp}.png`;

    out.toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  window.saveTransparent = saveTransparent;

  // S (without Shift, Ctrl or Cmd: Shift-S belongs to the recorder) saves it.
  // Caught before the sketch sees the key, so only the transparent PNG is saved.
  window.addEventListener('keydown', (e) => {
    if (e.key !== 's' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    saveTransparent();
  }, true);
})();
