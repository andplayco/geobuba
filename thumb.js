// Round "profile picture" thumbnails.
// A crop is [x, y, w, h]: the square to show, as fractions of the photo's width and height.
// Animals carry their crop in data/animals.js; character photos keep theirs on the device
// (key "crop:character:<id>"). Without a crop we guess: a centred square, a bit above the middle
// on tall photos, where heads usually are. The full photo is still used everywhere else.
(function () {
  function autoCrop(W, H) {
    const s = Math.min(W, H);
    const l = (W - s) / 2;
    const t = H > W ? (H - s) * 0.2 : (H - s) / 2;
    return [l / W, t / H, s / W, s / H];
  }
  function place(img, crop) {
    const [x, y, w, h] = crop;
    const s = img.style;
    s.width = 100 / w + "%"; s.height = 100 / h + "%";
    s.left = -x / w * 100 + "%"; s.top = -y / h * 100 + "%";
  }
  function apply(img, crop) {
    img.onload = null;
    if (crop) { place(img, crop); img.style.visibility = ""; return; }
    const fit = () => { if (img.naturalWidth) place(img, autoCrop(img.naturalWidth, img.naturalHeight)); img.style.visibility = ""; };
    if (img.complete && img.naturalWidth) fit();
    else { img.style.visibility = "hidden"; img.onload = fit; }
  }
  // Make <span class="thumb"><img></span> that fills its parent (or give it a size in CSS).
  function make(src, crop, opts = {}) {
    const box = document.createElement("span");
    box.className = "thumb" + (opts.className ? " " + opts.className : "");
    const img = document.createElement("img");
    img.alt = "";
    if (opts.lazy) img.loading = "lazy";
    if (opts.noReferrer) img.referrerPolicy = "no-referrer";
    box.appendChild(img);
    set(box, src, crop);
    return box;
  }
  function set(box, src, crop) {
    const img = box.querySelector("img");
    img.removeAttribute("style");
    if (src && img.getAttribute("src") !== src) img.src = src;
    apply(img, crop);
  }
  window.GeoBubaThumb = { make, set, autoCrop };
})();
