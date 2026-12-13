/* The real Earth (NASA Blue Marble: satellite colours, relief and sea depth) painted on
   the globe with WebGL, under the canvas that draws borders. It follows the d3 projection
   exactly, so what she sees matches what she taps (tapping stays in app.js).
   window.GeoBubaRelief.init(canvas, onReady) -> renderer or null (no WebGL2: the old flat look). */
(() => {
  "use strict";
  const TEXTURES = ["img/earth-4k.jpg"];

  const VS = `#version 300 es
    in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  const FS = `#version 300 es
    precision highp float;
    uniform sampler2D tex;
    uniform vec2 center;    // CSS px
    uniform float radius;   // CSS px
    uniform float dpr, hdev;
    uniform mat3 rot;       // view -> world
    out vec4 color;
    const float PI = 3.141592653589793;
    void main() {
      vec2 css = vec2(gl_FragCoord.x, hdev - gl_FragCoord.y) / dpr;
      vec2 s = (css - center) / radius; s.y = -s.y;
      float d2 = dot(s, s);
      float edge = (1.0 - sqrt(d2)) * radius * dpr;     // device px inside the rim
      if (edge <= -1.0) discard;
      vec3 v = vec3(sqrt(max(0.0, 1.0 - d2)), s.x, s.y);
      vec3 w = rot * v;
      float lon = atan(w.y, w.x), lat = asin(clamp(w.z, -1.0, 1.0));
      vec2 uv = vec2(lon / (2.0 * PI) + 0.5, 0.5 - lat / PI);
      // no seam at the date line: take the slope of a copy of u that does not jump there
      float u2 = fract(uv.x + 0.5);
      vec2 dx = dFdx(uv), dy = dFdy(uv);
      vec2 dx2 = vec2(dFdx(u2), dx.y), dy2 = vec2(dFdy(u2), dy.y);
      if (abs(dx2.x) + abs(dy2.x) < abs(dx.x) + abs(dy.x)) { dx = dx2; dy = dy2; }
      vec3 c = textureGrad(tex, uv, dx, dy).rgb;
      // a little brighter and friendlier than the photo: the deep sea is very dark
      c = pow(c, vec3(0.8)) * 1.06;
      c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.12);
      color = vec4(clamp(c, 0.0, 1.0), clamp(edge + 0.5, 0.0, 1.0));
      color.rgb *= color.a;
    }`;

  function init(canvas, onReady) {
    let gl;
    try { gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: true }); } catch (e) {}
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    try {
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn("relief", e); return null; }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    for (const n of ["tex", "center", "radius", "dpr", "hdev", "rot"]) U[n] = gl.getUniformLocation(prog, n);

    const tex = gl.createTexture();
    let ready = false, lost = false;
    canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); lost = true; });
    function upload(img) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      ready = true;
      onReady && onReady();
    }
    function load(i) {
      if (i >= TEXTURES.length) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => { upload(img); load(i + 1); }); };
      img.onerror = () => load(i + 1);
      img.src = TEXTURES[i];
    }
    load(0);

    // The view -> world rotation for a d3 rotate([λ, φ, γ]), as a matrix.
    const toXYZ = ([lon, lat]) => {
      const a = lon * Math.PI / 180, b = lat * Math.PI / 180;
      return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
    };
    function matrix(rotate) {
      const inv = d3.geoRotation(rotate).invert;
      const c0 = toXYZ(inv([0, 0])), c1 = toXYZ(inv([90, 0])), c2 = toXYZ(inv([0, 90]));
      return new Float32Array([...c0, ...c1, ...c2]); // column-major
    }

    return {
      get ready() { return ready && !lost; },
      resize(w, h, dpr) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); },
      render(projection, dpr, visible) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        if (!ready || lost || !visible) return;
        const [cx, cy] = projection.translate();
        gl.uniform1i(U.tex, 0);
        gl.uniform2f(U.center, cx, cy);
        gl.uniform1f(U.radius, projection.scale());
        gl.uniform1f(U.dpr, dpr);
        gl.uniform1f(U.hdev, canvas.height);
        gl.uniformMatrix3fv(U.rot, false, matrix(projection.rotate()));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }
  window.GeoBubaRelief = { init };
})();
