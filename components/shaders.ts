// Die floorplan and thin-film colour, shared by the flat die and the bars that rise from it.
// The colours are not a palette: they are the interference of white light in an oxide film a few hundred nm thick,
// which is what makes real silicon shimmer.
const DIE = /* glsl */ `
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// Recursive splits: x = block id, y = distance to the block's edge.
vec2 floorplan(vec2 uv) {
  vec2 lo = vec2(0.), hi = vec2(1.);
  float id = 7.31;
  for (int i = 0; i < 6; i++) {
    float r = hash(vec2(id, float(i) * 3.7));
    vec2 s = (hi - lo) * vec2(1.25, 1.);
    if (i > 3 && r < .4) break;
    float t = mix(.34, .66, r);
    if (s.x > s.y) { float m = mix(lo.x, hi.x, t); if (uv.x < m) { hi.x = m; id += 1.7; } else { lo.x = m; id += 5.3; } }
    else { float m = mix(lo.y, hi.y, t); if (uv.y < m) { hi.y = m; id += 2.9; } else { lo.y = m; id += 7.1; } }
  }
  vec2 e = min(uv - lo, hi - uv) * vec2(1.25, 1.);
  return vec2(hash(vec2(id, id * .37)), min(e.x, e.y));
}

vec3 film(float nm, float cosI) {
  float cosT = sqrt(1. - (1. - cosI * cosI) / 2.13);
  vec3 s = sin(3.14159 * 2.92 * nm * cosT / vec3(640., 535., 450.));
  return s * s;
}

vec3 dieColor(vec2 uv, vec2 block, float cosI, float t) {
  float slope = .5 + .5 * sin(uv.x * 3.4 + uv.y * 2.3 + .6);
  float nm = mix(195., 335., block.x * .42 + slope * .58) + 10. * sin(t * .35 + uv.x * 5.);
  vec3 c = film(nm, cosI);
  return mix(vec3(dot(c, vec3(.3, .5, .2))), c, .85);
}
`;

export const dieVert = /* glsl */ `
varying vec2 vUv; varying vec3 vW;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
`;

export const dieFrag = /* glsl */ `
uniform float uTime, uGlow, uRise;
varying vec2 vUv; varying vec3 vW;
${DIE}
void main() {
  vec3 V = normalize(cameraPosition - vW);
  vec2 b = floorplan(vUv);
  vec3 c = dieColor(vUv, b, max(V.y, 0.), uTime);
  float px = fwidth(b.y);
  float gutter = smoothstep(.0015, .0015 + px + .001, b.y);
  // Rows of circuitry inside each block, faded out once they are finer than a pixel.
  vec2 g = b.x > .5 ? vUv : vUv.yx;
  float f = mix(60., 220., fract(b.x * 9.)), w = fwidth(g.x * f);
  float rows = mix(1., .62 + .38 * smoothstep(.2, .2 + w, abs(fract(g.x * f) - .5)), clamp(1. - w * 1.6, 0., 1.));
  float sweep = pow(max(0., 1. - abs(vUv.x + vUv.y * .5 - .75 - .7 * sin(uTime * .18))), 5.);
  vec3 o = c * rows * mix(.2, 1., gutter) * (.2 + .22 * b.x + .2 * sweep) * uGlow;
  gl_FragColor = vec4(o * mix(1., .06, uRise), 1.);
}
`;

export const barVert = /* glsl */ `
attribute vec2 aCell;
uniform float uTime, uRise; uniform vec2 uSize, uPointer;
varying vec3 vC; varying float vH, vFar;
${DIE}
void main() {
  vec2 uv = (aCell + .5) / vec2(250., 200.);
  vec2 b = floorplan(uv);
  float n = hash(aCell);
  float wave = .5 + .5 * sin(uv.x * 9. + sin(uv.y * 7. + uTime * .3) * 1.6 - uTime * .55);
  float beat = pow(.5 + .5 * sin(uTime * (.4 + n) + n * 40.), 6.);
  float near = exp(-dot(uv - uPointer, uv - uPointer) * 190.);
  float h = (.006 + .05 * wave * wave * (.35 + .65 * n) + .03 * beat * n + .05 * near) * smoothstep(0., .012, b.y);
  h *= smoothstep(n * .5, .5 + n * .5, uRise);
  vec3 p = position;
  p.xz *= vec2(uSize.x / 250., uSize.y / 200.) * .74;
  p.y = (p.y + .5) * h;
  p.xz += (uv - .5) * vec2(uSize.x, -uSize.y);
  vec4 w = modelMatrix * vec4(p, 1.);
  vec3 V = normalize(cameraPosition - w.xyz);
  float side = abs(normal.x) > .5 ? .5 : (abs(normal.z) > .5 ? .72 : 1.);
  vec3 c = dieColor(uv, b, clamp(V.y + .35, 0., 1.), uTime);
  float lit = step(.93, hash(aCell + 17.)) * beat;
  vC = (c * (.03 + 150. * h * h) + vec3(1., .95, .88) * lit * .85) * side;
  vH = position.y + .5;
  vFar = distance(cameraPosition, w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const barFrag = /* glsl */ `
varying vec3 vC; varying float vH, vFar;
// Clamped: on slivers thinner than a pixel MSAA extrapolates vH far past 1, and bloom turns that into a sun.
void main() { float v = clamp(vH, 0., 1.); gl_FragColor = vec4(vC * mix(.04, 1., v * v) * exp(-vFar * .75) * 2.1, 1.); }
`;

// Traces are drawn once into a texture: r = coverage, g = r * position along the trace, b = r * a random phase.
export const traceFrag = /* glsl */ `
uniform sampler2D uTraces; uniform float uTime, uPulse;
varying vec2 vUv;
void main() {
  vec3 t = texture2D(uTraces, vUv).rgb;
  if (t.r < .02) discard;
  float along = t.g / t.r, phase = t.b / t.r;
  float head = fract(phase + uTime * (.14 + .1 * phase)) * 1.5 - .25;
  float d = head - along;
  float pulse = smoothstep(-.02, 0., d) * exp(-max(d, 0.) * 14.);
  gl_FragColor = vec4(mix(vec3(.45, .72, 1.), vec3(1., .82, .62), phase) * pulse * uPulse * t.r, 1.);
}
`;

// Last pass: lens falloff, grain against banding, and the redraw in keyboard characters.
export const finalFrag = /* glsl */ `
uniform sampler2D tDiffuse, uGlyphs;
uniform vec2 uRes, uCell; uniform float uTime, uAscii, uLight;
varying vec2 vUv;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  if (uAscii > .001) {
    vec2 px = vUv * uRes, id = floor(px / uCell), q = uCell / uRes;
    vec2 mid = (id + .5) * q;
    vec3 s = (texture2D(tDiffuse, mid + q * vec2(.25, .25)).rgb + texture2D(tDiffuse, mid + q * vec2(-.25, .25)).rgb
            + texture2D(tDiffuse, mid + q * vec2(.25, -.25)).rgb + texture2D(tDiffuse, mid - q * .25).rgb) * .25;
    s = max(s - .035, 0.);
    float l = dot(s, vec3(.3, .55, .15)), top = max(s.r, max(s.g, s.b));
    float front = uAscii * 1.5 - (mid.x * .7 + (1. - mid.y) * .3) - hash(id) * .22;
    float on = step(0., front);
    float busy = on * (1. - smoothstep(0., .14, front));
    float glyph = floor(clamp(pow(l, .55) * 1.25, 0., .999) * 16.);
    if (busy > .05) glyph = floor(hash(id + floor(uTime * 14.)) * 15.) * step(.02, l) + step(.02, l);
    vec2 f = fract(px / uCell);
    float ink = texture2D(uGlyphs, vec2((glyph + f.x) / 16., f.y)).r;
    vec3 tint = s / max(top, .001) * clamp(pow(top, .5) * 1.15, 0., 1.);
    c = mix(c, tint * ink + s * .1 + busy * ink * .35, on);
  }
  vec2 d = vUv - vec2(.5, .42);
  c += vec3(.028, .031, .038) * uLight * exp(-dot(d, d) * 5.);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .016;
  gl_FragColor = vec4(c, 1.);
}
`;
