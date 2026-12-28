/* Shaders for the ripple components. No imports, so a plain Node script
 * can load this file and compile-check every program.
 *
 * Two programs:
 *   SIM     — the water itself: a wave equation stepped on the GPU
 *   SURFACE — draws the images *through* that water
 */

/* ── Simulation ─────────────────────────────────────────────────────────
 * The water's height lives in a texture, one texel per patch of surface:
 *   r = height now, g = height one step ago.
 *
 * Each step, every texel looks at its four neighbours (the discrete wave
 * equation):
 *   next = (left + right + up + down) / 2 − previous
 * A bump spreads into a ring; rings pass through each other and bounce off
 * the edges, because that's what the equation does. × damping makes the
 * water lose a little energy each step, so it settles back to glass.
 *
 * Drops are impulses: for one step, add a soft bump to the height. */
export const SIM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    // A 2×2 plane already spans clip space — no camera needed.
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const MAX_DROPS = 8;

export const SIM_FRAGMENT = /* glsl */ `
  uniform sampler2D uState;
  uniform vec2  uTexel;           // 1 / resolution
  uniform float uDamping;         // 0.97–0.995: how fast the water calms
  uniform float uAspect;          // width / height, so drops are round
  uniform vec4  uDrops[${MAX_DROPS}];   // xy = centre (uv), z = radius, w = strength
  varying vec2  vUv;

  void main() {
    vec4 s = texture2D(uState, vUv);
    float sum = texture2D(uState, vUv + vec2(uTexel.x, 0.0)).r
              + texture2D(uState, vUv - vec2(uTexel.x, 0.0)).r
              + texture2D(uState, vUv + vec2(0.0, uTexel.y)).r
              + texture2D(uState, vUv - vec2(0.0, uTexel.y)).r;
    float next = (sum * 0.5 - s.g) * uDamping;

    for (int i = 0; i < ${MAX_DROPS}; i++) {
      vec4 d = uDrops[i];
      if (d.w != 0.0) {
        vec2 dd = vUv - d.xy;
        dd.x *= uAspect;
        next += d.w * (1.0 - smoothstep(0.0, d.z, length(dd)));
      }
    }

    // r = new height, g = the height we just replaced (next step's "previous").
    gl_FragColor = vec4(next, s.r, 0.0, 1.0);
  }
`;

/* ── Surface ────────────────────────────────────────────────────────────
 * Reads the water's slope to bend the image (refraction) and catch light
 * (specular glints). Optional extras, each off unless its uniform is set:
 *   reveal — a second image grows in a ring from a point
 *   split  — before/after: left of a waterline is murky, right is clear
 *   fill   — the picture rises in from the bottom
 *   clear  — a faint picture turns solid inside a spreading ring
 * Every image is cropped like object-fit: cover, here in the shader. */
export const SURFACE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const SURFACE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSim;
  uniform vec2  uSimTexel;
  uniform sampler2D uTexA;        // the image on show
  uniform sampler2D uTexB;        // the image being revealed
  uniform float uAspect;          // box width / height
  uniform float uAspectA;         // image A width / height
  uniform float uAspectB;
  uniform vec3  uReveal;          // xy = centre (box uv), z = radius; z < 0 = off
  uniform float uSplit;           // diagonal waterline position, 0–2; < 0 = off
  uniform float uMurk;            // 0–1: how murky the tap-water side is
  uniform float uRefraction;      // how far the slope bends the image
  uniform float uGlints;          // specular strength
  uniform float uTime;
  uniform vec2  uFocus;           // object-position, in uv (y up); 0.5 = centre
  uniform float uFill;            // 0–1: how full the box is, rising from the bottom
  uniform vec3  uClear;           // xy = centre (box uv), z = radius of the clear ring
  uniform float uDim;             // opacity outside that ring; 1 = off
  varying vec2  vUv;

  // object-fit: cover for one image, in the shader. The cropped window
  // slides toward uFocus, like CSS object-position.
  vec2 cover(vec2 b, float imageAspect) {
    vec2 r = vec2(1.0);
    if (uAspect > imageAspect) r.y = imageAspect / uAspect;
    else r.x = uAspect / imageAspect;
    return (b - 0.5) * r + 0.5 + (uFocus - 0.5) * (1.0 - r);
  }

  float height(vec2 b) { return texture2D(uSim, b).r; }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  // Tap water: the SAME scene, still readable — a little greyer, a warm
  // cast, a milky haze lifting the darks, and specks of sediment drifting
  // slowly upward. (An earlier version flattened it to plain grey.)
  vec3 murk(vec3 c, vec2 b) {
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 g = mix(c, vec3(l), 0.35);
    g = mix(g, vec3(0.8, 0.71, 0.5), 0.22);
    g = mix(g, vec3(0.88, 0.86, 0.8), 0.12);
    float n = noise(vec2(b.x * uAspect, b.y) * 40.0 + vec2(uTime * 0.12, uTime * 0.04));
    g *= 0.95 + n * 0.05;
    vec2 q = vec2(b.x * uAspect, b.y - uTime * 0.02) * 150.0;
    float speck = step(0.993, hash(floor(q)));
    g = mix(g, vec3(0.45, 0.38, 0.27), speck * 0.55);
    return g;
  }

  void main() {
    vec2 b = vUv;

    // Slope of the water from its neighbours.
    float h  = height(b);
    float hl = height(b - vec2(uSimTexel.x, 0.0));
    float hr = height(b + vec2(uSimTexel.x, 0.0));
    float hd = height(b - vec2(0.0, uSimTexel.y));
    float hu = height(b + vec2(0.0, uSimTexel.y));
    vec2 slope = vec2(hr - hl, hu - hd);

    // Refraction: look through the tilted surface.
    vec2 rb = b + slope * uRefraction;
    vec3 col = texture2D(uTexA, cover(rb, uAspectA)).rgb;

    if (uReveal.z >= 0.0) {
      vec3 next = texture2D(uTexB, cover(rb, uAspectB)).rgb;
      vec2 d = b - uReveal.xy;
      d.x *= uAspect;
      float r = length(d);
      float edge = uReveal.z + h * 0.05;          // the front wobbles with the water
      float inside = 1.0 - smoothstep(edge - 0.012, edge + 0.012, r);
      col = mix(col, next, inside);
      float x = (r - edge) / 0.014;
      col += exp(-x * x) * 0.14 * step(0.001, uReveal.z);   // bright meniscus on the front
    }

    if (uSplit >= 0.0) {
      // A diagonal waterline: s = x + y(from the top) runs 0 at the
      // top-left corner to 2 at the bottom-right. The line is s = uSplit:
      // at 1.0 it joins the top-right and bottom-left corners on any box.
      float s = b.x + (1.0 - b.y);
      float line = uSplit + h * 0.03;             // the waterline wobbles too
      float dirty = smoothstep(line - 0.003, line + 0.003, s) * uMurk;
      col = mix(col, murk(col, b), dirty);
      float x = (s - line) / 0.005;
      col += exp(-x * x) * 0.35 * step(0.0001, uSplit);
    }

    // Light: a soft directional shade plus specular glints on the slopes.
    vec3 n = normalize(vec3(-slope * 6.0, 1.0));
    vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
    float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
    float shade = dot(n.xy, vec2(-0.35, 0.55));
    col += shade * 0.18 + spec * uGlints;

    // Fill: the picture rises from the bottom like water poured into a
    // glass. Above the surface it's transparent; the surface itself sways
    // and catches a thin bright edge. -0.02..1.02 so 0 and 1 are exact.
    float alpha = 1.0;
    if (uFill < 1.0) {
      float sway = sin(b.x * uAspect * 7.0 + uTime * 2.6) * 0.008
                 + sin(b.x * uAspect * 13.0 - uTime * 1.7) * 0.004;
      float surf = uFill * 1.04 - 0.02 + sway * (1.0 - uFill) + h * 0.04;
      alpha = 1.0 - smoothstep(surf - 0.002, surf + 0.002, b.y);
      float x = (b.y - surf) / 0.006;
      col += exp(-x * x) * 0.3;
    }

    // Clear: the picture starts faint (uDim) and turns fully opaque inside
    // a ring that spreads with the ripple, its front wobbling with the water.
    if (uDim < 1.0) {
      vec2 d = b - uClear.xy;
      d.x *= uAspect;
      float r = length(d);
      float edge = uClear.z + h * 0.06;
      // A wide, soft front — the clearing feathers in rather than cutting.
      float inside = 1.0 - smoothstep(edge - 0.22, edge, r);
      alpha *= mix(uDim, 1.0, inside);
      // Just a breath of light on the front, spread wide so it never
      // reads as a white line.
      float x = (r - edge + 0.06) / 0.05;
      col += exp(-x * x) * 0.025 * step(0.001, uClear.z);
    }

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`;
