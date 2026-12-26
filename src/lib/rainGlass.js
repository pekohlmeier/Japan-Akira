// Rain on a window, drawn over the city photo with plain WebGL2 (no library).
// The photo behind the glass is in soft focus. Drops act as small lenses that show
// it sharp and upside down; sliding drops wipe a clear trail. A mid layer of haze
// drifts between the city and the glass, and each layer takes its own parallax shift.

const VERT = `#version 300 es
in vec2 a;
out vec2 vUv;
void main() { vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;      // canvas size, device px
uniform vec2 uImg;      // photo size, px
uniform vec2 uFocus;    // point of the photo to keep centered (uv, y up)
uniform float uZoom;    // > 1 crops in past object-fit: cover
uniform vec2 uPar;      // parallax, -1..1 on each axis
uniform float uScale;   // device px per CSS px
uniform float uTime;
uniform float uMode;    // 0 = live scene; for baking stills: 1 = drops only (alpha), 2 = scene without drops
in vec2 vUv;
out vec4 o;

float h1(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
vec3 h3(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yxz + 33.33);
  return fract((q.xxy + q.yzz) * q.zyx);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h3(i).x, h3(i + vec2(1, 0)).x, f.x), mix(h3(i + vec2(0, 1)).x, h3(i + vec2(1, 1)).x, f.x), f.y);
}
float fbm(vec2 p) { return .55 * vnoise(p) + .3 * vnoise(p * 2.1 + 7.) + .15 * vnoise(p * 4.3 + 3.); }

// Map screen uv to photo uv like CSS object-fit: cover, zoomed in for framing and parallax room.
vec2 cover(vec2 uv, vec2 shift) {
  float ra = uRes.x / uRes.y, ia = uImg.x / uImg.y;
  vec2 vis = (ra > ia ? vec2(1., ia / ra) : vec2(ra / ia, 1.)) / uZoom;
  vec2 c = clamp(uFocus + shift, vis * .5, 1. - vis * .5);
  return c + (uv - .5) * vis;
}

// Beaded drops that sit still and slowly evaporate. q in CSS px. Returns lens normal and mask.
vec3 beads(vec2 q, float cell, float rMax, float t, float seed) {
  vec2 g = q / cell, id = floor(g);
  vec2 f = (fract(g) - .5) * cell;
  vec3 n = h3(id + seed);
  vec2 c = (n.xy - .5) * cell * .55;
  float life = fract(t * (.025 + .03 * n.z) + n.x * 5.3);
  float r = rMax * (.4 + .6 * n.z) * smoothstep(0., .12, life) * smoothstep(1., .65, life) * step(.25, h1(n.y * 91.7 + seed));
  vec2 d = f - c;
  float m = smoothstep(r, r - 1.3, length(d));
  return vec3(d / max(r, .001) * m, m);
}

// Drops that slide down in stops and starts, leaving a trail of droplets and a clear streak.
vec4 runs(vec2 q, float t, float seed) {
  vec2 cell = vec2(96., 320.);
  float col = floor(q.x / cell.x);
  q.y += h1(col * 13.1 + seed) * cell.y;
  vec2 g = q / cell, id = floor(g), f = fract(g);
  vec3 n = h3(id * vec2(1., 7.31) + seed);
  if (n.z < .35) return vec4(0.);                          // not every cell has a runner
  float ph = fract(t * (.035 + .05 * n.x) + n.y * 3.7);
  float y = 1. - (ph + .045 * sin(ph * 37.7));             // jerky descent, top to bottom of the cell
  float wig = .035 * sin(f.y * 17. + n.x * 40.) + .02 * sin(f.y * 41. + n.y * 9.);
  float x = .25 + .5 * n.y;
  float xd = x + .035 * sin(y * 17. + n.x * 40.) + .02 * sin(y * 41. + n.y * 9.);
  float edge = smoothstep(0., .08, y) * smoothstep(1., .9, y);
  float r = (5.5 + 5. * n.x) * edge;
  vec2 d = (f - vec2(xd, y)) * cell;
  d.y *= d.y < 0. ? .8 : 1.25;                             // round belly below, narrower above
  float m = smoothstep(r, r - 1.3, length(d));
  vec2 nrm = d / max(r, .001) * m;

  float above = (f.y - y) * cell.y;                        // px above the drop's center
  float len = 150. * edge;
  float tr = smoothstep(0., 6., above) * (1. - smoothstep(0., len, above));
  float dx = (f.x - x - wig) * cell.x;
  float w = r * .6 * (1. - above / max(len, 1.));
  float clear = tr * smoothstep(w, w * .3, abs(dx));
  float k = 19.;
  vec2 td = vec2(dx, mod(above, k) - k * .5);
  float tr2 = 1.6 + 1.4 * (1. - above / max(len, 1.));
  float tm = smoothstep(tr2, tr2 - 1., length(td)) * tr * step(18., above) * step(.4, h1(floor(above / k) + n.x * 50.));
  nrm += td / tr2 * tm;
  return vec4(nrm, max(m, tm), max(clear, m));
}

// Soft focus behind the glass: a rotated disc of taps a couple of mip levels down.
vec3 frosted(vec2 uv) {
  vec3 c = vec3(0.);
  vec2 rad = vec2(.0075 * uRes.y / uRes.x, .0075);
  float spin = h1(gl_FragCoord.x * .37 + gl_FragCoord.y * 1.13) * 6.283;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.39996 + spin, s = sqrt((float(i) + .5) / 8.);
    c += textureLod(uTex, uv + vec2(cos(a), sin(a)) * s * rad, 1.9).rgb;
  }
  return c / 8.;
}

void main() {
  vec2 q = gl_FragCoord.xy / uScale;
  float t = uTime;
  vec4 run = runs(q, t, 3.);
  vec4 run2 = runs(q + vec2(48., 137.), t * .8, 11.);
  float wipe = max(run.w, run2.w);
  vec3 b1 = beads(q, 22., 4.4, t, 1.) * (1. - wipe);
  vec3 b2 = beads(q + 9., 50., 8.5, t * .7, 7.) * (1. - wipe);
  float on = uMode > 1.5 ? 0. : 1.;
  vec2 nrm = (b1.xy + b2.xy + run.xy + run2.xy) * on;
  float mask = clamp(b1.z + b2.z + run.z + run2.z, 0., 1.) * on;
  float clear = clamp(max(mask, wipe), 0., 1.) * on;

  vec2 base = cover(vUv, uPar * vec2(.016, .012));
  vec2 lens = -nrm * vec2(uRes.y / uRes.x, 1.) * .05;
  vec3 sharp = textureLod(uTex, base + lens, .6).rgb;
  // Light from above catches the top rim of each drop; the underside sits in shadow.
  float l = length(nrm);
  float rim = smoothstep(.6, 1., l) * mask;
  sharp += rim * (.05 + .12 * clamp(nrm.y, 0., 1.));
  sharp = sharp * .94 + vec3(.012, .02, .032) * mask; // the drop is still on fogged glass

  if (uMode > .5 && uMode < 1.5) { o = vec4(sharp, mask); return; }

  vec3 col = mix(frosted(base), sharp, clear);

  // Haze drifting between the city and the glass: amber at street level, cyan up high.
  vec2 fu = vUv + uPar * vec2(.008, .006);
  float fg = fbm(vec2(fu.x * 2.6 + t * .012, fu.y * 5. - t * .003));
  float band = exp(-pow((fu.y - .3) * 3., 2.));
  col += (vec3(1., .4, .12) * .2 * band + vec3(.2, .7, 1.) * .06 * smoothstep(.35, 1., fu.y)) * fg;
  col += vec3(1., .35, .1) * .05 * band;
  // Condensation lifts the blacks wherever the glass has not been wiped.
  col = mix(col, col * .85 + vec3(.016, .028, .046), (1. - clear) * .45);
  vec2 v = vUv - .5;
  col *= 1. - dot(v, v) * .85;
  o = vec4(col, 1.);
}`

function shader(gl, type, src) {
  const s = gl.createShader(type)
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null }
  return s
}

// Returns null when WebGL2 is unavailable, so the caller can keep the static background.
// bake: 'drops' or 'far' renders one layer of a still (see uMode) instead of the live scene.
export function createRainGlass(canvas, image, { focus = [0.6, 0.5], zoom = 1.07, bake = null } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: bake === 'drops', premultipliedAlpha: false, antialias: false, depth: false, preserveDrawingBuffer: !!bake, powerPreference: 'low-power' })
  if (!gl) return null
  const vs = shader(gl, gl.VERTEX_SHADER, VERT), fs = shader(gl, gl.FRAGMENT_SHADER, FRAG)
  if (!vs || !fs) return null
  const prog = gl.createProgram()
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(prog, 'a')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const u = n => gl.getUniformLocation(prog, n)
  const U = { res: u('uRes'), img: u('uImg'), focus: u('uFocus'), zoom: u('uZoom'), par: u('uPar'), scale: u('uScale'), time: u('uTime'), mode: u('uMode') }
  gl.uniform2f(U.img, image.naturalWidth || image.width, image.naturalHeight || image.height)
  gl.uniform2f(U.focus, focus[0], focus[1])
  gl.uniform1f(U.zoom, zoom)
  gl.uniform1f(U.mode, bake === 'drops' ? 1 : bake === 'far' ? 2 : 0)
  let scale = 1

  return {
    resize(cssW, cssH, s) {
      scale = s
      canvas.width = Math.max(1, Math.round(cssW * s))
      canvas.height = Math.max(1, Math.round(cssH * s))
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    draw(time, px = 0, py = 0) {
      gl.uniform2f(U.res, canvas.width, canvas.height)
      gl.uniform1f(U.scale, scale)
      gl.uniform1f(U.time, time)
      gl.uniform2f(U.par, px, py)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    destroy() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
