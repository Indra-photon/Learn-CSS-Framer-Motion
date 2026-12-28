/* Effect library — 24 image effects, each built on a physics or optics idea.
 *
 * Every effect is just GLSL:
 *   fragment: `vec4 effect(vec2 uv)`  → the pixel colour (required)
 *   vertex:   `vec3 displace(vec3 p)` → move the plane's points (optional)
 * The shared chunks below give them the same inputs and helpers, and
 * `buildShaders` wraps them into complete vertex + fragment programs.
 *
 * This file imports nothing, so a plain Node script can load it to
 * compile-check every shader.
 */

export type Effect = {
  id: string;
  name: string;
  /* The principle it borrows, in one line. */
  physics: string;
  /* What it looks like before you hover, when that isn't the plain image. */
  rest?: string;
  fragment: string;
  vertex?: string;
  /* Plane subdivisions — only effects with a vertex shader need many. */
  segments?: number;
};

/* ── Shared uniforms (set every frame by EffectMaterial) ─────────────── */
const UNIFORMS = /* glsl */ `
  uniform float uTime;       // seconds
  uniform float uHover;      // 0 → 1, eased
  uniform float uHoverTime;  // seconds since the cursor entered
  uniform vec2  uMouse;      // cursor, texture UV, eased
  uniform vec2  uVelocity;   // cursor velocity, texture UV per second, eased
  uniform vec2  uRepeat;     // cover crop (Step 5)
  uniform float uAspect;     // box width / height
  varying vec2  vUv;
  varying float vShade;      // optional: vertex → fragment shading
`;

/* ── Fragment helpers ──────────────────────────────────────────────── */
const FRAGMENT_COMMON = /* glsl */ `
  uniform sampler2D uTexture;
  ${UNIFORMS}

  vec4 tex(vec2 uv) { return texture2D(uTexture, uv); }
  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

  // Texture UV ↔ box UV (undo / apply the cover crop).
  vec2 boxUv(vec2 uv) { return (uv - 0.5) / uRepeat + 0.5; }
  vec2 toTex(vec2 b)  { return (b - 0.5) * uRepeat + 0.5; }

  // Offset from the cursor in box space, x scaled by aspect so a
  // distance of 0.2 is a true circle on screen.
  vec2 toMouse(vec2 uv) { vec2 d = (uv - uMouse) / uRepeat; d.x *= uAspect; return d; }
  // Back from that space to a texture-UV offset.
  vec2 fromBox(vec2 d) { d.x /= uAspect; return d * uRepeat; }

  // 1 at r = 0, easing to 0 at r = R.
  float falloff(float r, float R) { return 1.0 - smoothstep(0.0, R, r); }

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.0; a *= 0.5; }
    return v;
  }

  // Disc blur: 16 taps on a golden-angle spiral, radius in box units.
  vec3 discBlur(vec2 uv, float radius) {
    vec3 acc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float a = fi * 2.39996;
      float r = sqrt((fi + 0.5) / 16.0) * radius;
      acc += tex(uv + fromBox(vec2(cos(a), sin(a)) * r)).rgb;
    }
    return acc / 16.0;
  }

  // Height map from brightness → surface normal (for lighting).
  vec3 bumpNormal(vec2 uv, float strength) {
    vec2 e = vec2(0.002, 0.0);
    float l = luma(tex(uv - e.xy).rgb);
    float r = luma(tex(uv + e.xy).rgb);
    float d = luma(tex(uv - e.yx).rgb);
    float u = luma(tex(uv + e.yx).rgb);
    return normalize(vec3((l - r) * strength, (d - u) * strength, 1.0));
  }

  vec3 hue(float h) {
    return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  }
`;

const VERTEX_COMMON = /* glsl */ `
  ${UNIFORMS}
  // Cursor in box space (0..1), for vertex effects.
  vec2 mouseBox() { return (uMouse - 0.5) / uRepeat + 0.5; }
`;

const DEFAULT_DISPLACE = /* glsl */ `
  vec3 displace(vec3 p) { return p; }
`;

export function buildShaders(effect: Effect) {
  const vertexShader = /* glsl */ `
    ${VERTEX_COMMON}
    ${effect.vertex ?? DEFAULT_DISPLACE}
    void main() {
      vUv = uv;
      vShade = 0.0;
      vec3 p = displace(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }
  `;
  const fragmentShader = /* glsl */ `
    ${FRAGMENT_COMMON}
    ${effect.fragment}
    void main() {
      gl_FragColor = effect(vUv);
      #include <colorspace_fragment>
    }
  `;
  return { vertexShader, fragmentShader };
}

/* ═════════════════════════════ THE EFFECTS ═════════════════════════════ */

export const EFFECTS: Effect[] = [
  /* ── Refraction & lenses ─────────────────────────────────────────── */
  {
    id: "prism",
    name: "Prism",
    physics:
      "Dispersion: glass bends red, green and blue by different amounts, so white light fans into colour.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float f = uHover * falloff(length(d), 0.45);
        vec2 dir = fromBox(normalize(d + 0.00001));
        float s = 0.04 * f;
        vec3 c;
        c.r = tex(uv - dir * s).r;
        c.g = tex(uv - dir * s * 0.66).g;
        c.b = tex(uv - dir * s * 0.33).b;
        return vec4(c, 1.0);
      }
    `,
  },
  {
    id: "glass-lens",
    name: "Glass Lens",
    physics:
      "A glass sphere magnifies by refraction, catches a specular highlight, and its rim brightens with Fresnel.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float r = length(d);
        float R = 0.2 * uHover + 0.0001;
        vec3 col = tex(uv).rgb;
        if (r < R) {
          vec2 l = d / R;
          float k = 1.0 - dot(l, l);
          vec3 n = normalize(vec3(l, sqrt(k)));
          vec2 s = d * mix(1.0, 0.5, k);
          vec3 refr;
          refr.r = tex(uMouse + fromBox(s * 1.03)).r;
          refr.g = tex(uMouse + fromBox(s)).g;
          refr.b = tex(uMouse + fromBox(s * 0.97)).b;
          vec3 L = normalize(vec3(-0.4, 0.5, 0.8));
          float spec = pow(max(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0), 60.0);
          float rim = pow(1.0 - n.z, 3.0);
          col = refr + spec * 0.9 + rim * 0.25;
        }
        float outside = step(R, r);
        col *= 1.0 - outside * (1.0 - smoothstep(R, R * 1.3, r)) * 0.35 * uHover;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "water",
    name: "Water Ripple",
    physics:
      "A damped wave: the slope of each ring refracts the image beneath, and crests focus light into caustics.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float r = length(d);
        float k = 42.0;
        float env = exp(-r * 6.0) * uHover;
        float phase = r * k - uTime * 6.0;
        float slope = (k * cos(phase) - 6.0 * sin(phase)) * env;
        vec2 dir = fromBox(normalize(d + 0.00001));
        vec3 col = tex(uv + dir * slope * 0.0011).rgb;
        col += slope * 0.005;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "heat-haze",
    name: "Heat Haze",
    physics:
      "Hot air rises in turbulent cells; its changing refractive index makes the world shimmer — strongest near the ground.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 b = boxUv(uv);
        float n1 = fbm(vec2(b.x * 6.0, b.y * 4.0 - uTime * 1.6));
        float n2 = fbm(vec2(b.x * 9.0 + 3.0, b.y * 6.0 - uTime * 2.3));
        float heat = uHover * (0.35 + 0.65 * (1.0 - b.y));
        vec2 offs = vec2(n1 - 0.5, n2 - 0.5) * 0.035 * heat;
        vec3 col = tex(uv + offs).rgb;
        col += vec3(0.05, 0.02, 0.0) * heat;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "gravity-lens",
    name: "Gravitational Lens",
    physics:
      "Mass bends light by about 1/r: the background smears into an Einstein ring around a black event horizon.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float r = length(d) + 0.0001;
        float rs = 0.06 * uHover + 0.0001;
        vec2 bend = d / r * (rs * rs * 2.5) / r;
        vec3 col = tex(uv - fromBox(bend)).rgb;
        float horizon = 1.0 - smoothstep(rs * 0.9, rs, r);
        float x = (r - rs * 1.5) / (rs * 0.18);
        float ring = exp(-x * x) * uHover;
        col = col * (1.0 - horizon * uHover) + ring * vec3(1.0, 0.85, 0.6) * 0.7;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "rain",
    name: "Rain on Glass",
    physics:
      "Every droplet is a tiny convex lens — it flips and magnifies what's behind it as it slides down the pane.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 b = boxUv(uv);
        b.x *= uAspect;
        vec2 grid = vec2(16.0, 8.0);
        vec2 st = b * grid;
        st.y += uTime * 0.6;
        vec2 id = floor(st);
        vec2 f = fract(st) - 0.5;
        float h = hash(id);
        vec2 c = vec2(h - 0.5, fract(h * 13.7) - 0.5) * 0.6;
        vec2 dd = (f - c) * vec2(1.0, 0.75);
        float drop = (1.0 - smoothstep(0.07, 0.11, length(dd))) * step(0.35, h) * uHover;
        vec3 col = tex(uv + fromBox(-dd / grid * 0.9) * drop).rgb;
        col += drop * 0.07;
        return vec4(col, 1.0);
      }
    `,
  },

  /* ── Light & surfaces ────────────────────────────────────────────── */
  {
    id: "point-light",
    name: "Point Light",
    physics:
      "Brightness becomes a height map; your cursor is a lamp above it — Lambert diffuse, Blinn specular, inverse-square falloff.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        vec3 n = bumpNormal(uv, 6.0);
        vec2 d = toMouse(uv);
        vec3 L = normalize(vec3(-d, 0.25));
        float diff = max(dot(n, L), 0.0);
        vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
        float spec = pow(max(dot(n, H), 0.0), 48.0);
        float atten = 1.0 / (1.0 + dot(d, d) * 18.0);
        vec3 lit = base * (0.15 + diff * atten * 1.4) + spec * atten * 0.8;
        return vec4(mix(base, lit, uHover), 1.0);
      }
    `,
  },
  {
    id: "thin-film",
    name: "Thin Film",
    physics:
      "Soap-bubble interference: light reflecting off both faces of a thin film cancels some wavelengths, leaving swirling colour.",
    fragment: /* glsl */ `
      vec3 film(float thicknessNm) {
        vec3 lambda = vec3(650.0, 532.0, 450.0);
        return 0.5 + 0.5 * cos(12.566 * 1.33 * thicknessNm / lambda);
      }
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        float t = 250.0 + 500.0 * fbm(boxUv(uv) * 2.5 + uTime * 0.05) + length(toMouse(uv)) * 300.0;
        float mask = uHover * (0.35 + 0.65 * luma(base));
        vec3 col = mix(base, base * 0.6 + film(t) * 0.7, mask * 0.85);
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "holo-foil",
    name: "Holographic Foil",
    physics:
      "A diffraction grating splits light by angle — tilt it (move the cursor) and the rainbow bands slide, with glints.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        vec2 b = boxUv(uv);
        vec2 d = toMouse(uv);
        float angle = dot(b, vec2(0.7, 0.7)) * 3.0 + d.x * 2.0 - d.y * 1.5;
        vec3 rainbow = hue(fract(angle));
        float sparkle = step(0.985, hash(floor(b * 220.0) + floor(uTime * 8.0)));
        float m = uHover * falloff(length(d), 0.9);
        vec3 col = base + (rainbow - 0.35) * 0.45 * m * (0.4 + luma(base)) + sparkle * m * 0.8;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "god-rays",
    name: "God Rays",
    physics:
      "Volumetric scattering: bright areas leak light along rays toward the source, like sun through haze.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        vec2 delta = (uv - uMouse) / 24.0;
        vec2 p = uv;
        float decay = 1.0;
        vec3 rays = vec3(0.0);
        for (int i = 0; i < 24; i++) {
          p -= delta;
          vec3 s = tex(p).rgb;
          rays += s * smoothstep(0.5, 1.0, luma(s)) * decay;
          decay *= 0.93;
        }
        return vec4(base + rays * 0.22 * uHover, 1.0);
      }
    `,
  },
  {
    id: "bloom",
    name: "Bloom",
    physics:
      "Lenses and eyes scatter very bright light into a glow around highlights.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        vec3 glow = vec3(0.0);
        for (int i = 0; i < 16; i++) {
          float fi = float(i);
          float a = fi * 2.39996;
          float r = sqrt((fi + 0.5) / 16.0) * 0.05;
          vec3 s = tex(uv + fromBox(vec2(cos(a), sin(a)) * r)).rgb;
          glow += s * smoothstep(0.45, 0.9, luma(s));
        }
        glow /= 16.0;
        return vec4(base + glow * 1.8 * uHover, 1.0);
      }
    `,
  },
  {
    id: "thermal",
    name: "Thermal Camera",
    physics:
      "Infrared imaging maps emitted heat to a false-colour palette — here, brightness stands in for temperature.",
    fragment: /* glsl */ `
      vec3 heat(float t) {
        vec3 c = mix(vec3(0.0, 0.0, 0.1), vec3(0.3, 0.0, 0.6), smoothstep(0.0, 0.25, t));
        c = mix(c, vec3(0.9, 0.1, 0.3), smoothstep(0.25, 0.5, t));
        c = mix(c, vec3(1.0, 0.6, 0.0), smoothstep(0.5, 0.75, t));
        c = mix(c, vec3(1.0, 1.0, 0.8), smoothstep(0.75, 1.0, t));
        return c;
      }
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        float t = luma(base) + (noise(boxUv(uv) * 40.0 + uTime * 2.0) - 0.5) * 0.05;
        float m = uHover * falloff(length(toMouse(uv)), 0.32);
        return vec4(mix(base, heat(t), smoothstep(0.0, 0.6, m)), 1.0);
      }
    `,
  },

  /* ── Optics of the camera & eye ──────────────────────────────────── */
  {
    id: "depth-of-field",
    name: "Depth of Field",
    physics:
      "A lens focuses one distance sharply; away from it the circle of confusion grows and detail melts.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        float r = length(toMouse(uv));
        float coc = smoothstep(0.08, 0.6, r) * 0.03 * uHover;
        return vec4(discBlur(uv, coc), 1.0);
      }
    `,
  },
  {
    id: "motion-blur",
    name: "Motion Blur",
    physics:
      "A shutter open while things move integrates light along the path — swipe fast across the image.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 v = clamp(uVelocity, vec2(-3.0), vec2(3.0)) * 0.025 * uHover;
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 12; i++) {
          float t = float(i) / 11.0 - 0.5;
          acc += tex(uv - v * t).rgb;
        }
        return vec4(acc / 12.0, 1.0);
      }
    `,
  },
  {
    id: "frosted",
    name: "Frosted Glass",
    physics:
      "A rough surface scatters light in random directions; where it's wiped smooth, light passes straight through.",
    rest: "Frosted",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        float clear = falloff(length(toMouse(uv)), 0.22) * uHover;
        vec2 j = (vec2(hash(uv * 900.0), hash(uv * 900.0 + 17.0)) - 0.5) * 0.025;
        vec3 frost = (tex(uv + j).rgb + tex(uv - j * 0.7).rgb + tex(uv + j.yx).rgb) / 3.0;
        frost = mix(frost, vec3(1.0), 0.14);
        return vec4(mix(frost, tex(uv).rgb, smoothstep(0.0, 1.0, clear)), 1.0);
      }
    `,
  },
  {
    id: "crt",
    name: "CRT Phosphor",
    physics:
      "Curved glass barrel-distorts the picture; red, green and blue phosphor stripes and scanlines build each pixel.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 b = boxUv(uv) * 2.0 - 1.0;
        b *= 1.0 + dot(b, b) * 0.08 * uHover;
        vec2 bb = b * 0.5 + 0.5;
        if (bb.x < 0.0 || bb.x > 1.0 || bb.y < 0.0 || bb.y > 1.0) return vec4(vec3(0.0), 1.0);
        vec3 col = tex(toTex(bb)).rgb;
        float m3 = mod(floor(gl_FragCoord.x), 3.0);
        vec3 mask = vec3(m3 == 0.0 ? 1.0 : 0.55, m3 == 1.0 ? 1.0 : 0.55, m3 == 2.0 ? 1.0 : 0.55);
        float scan = 0.82 + 0.18 * sin(gl_FragCoord.y * 3.14159);
        float vignette = 1.0 - dot(b, b) * 0.25;
        vec3 crt = col * mask * scan * vignette * 1.25;
        return vec4(mix(col, crt, uHover), 1.0);
      }
    `,
  },
  {
    id: "parallax",
    name: "Parallax Depth",
    physics:
      "Near things shift more than far things as your eye moves — brightness is read as depth.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 look = (uMouse - 0.5) * uHover;
        vec2 p = uv;
        for (int i = 0; i < 8; i++) {
          float h = 1.0 - luma(tex(p).rgb);
          p = uv - look * 0.05 * h;
        }
        return vec4(tex(p).rgb, 1.0);
      }
    `,
  },
  {
    id: "kaleidoscope",
    name: "Kaleidoscope",
    physics:
      "Two mirrors at 60° reflect the scene into six-fold symmetry around the cursor.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float r = length(d);
        float a = atan(d.y, d.x + 0.00001);
        float seg = 6.2831853 / 6.0;
        float fa = abs(mod(a, seg) - seg * 0.5);
        vec2 kuv = uMouse + fromBox(vec2(cos(fa), sin(fa)) * r);
        float m = uHover * falloff(r, 0.35);
        return vec4(mix(tex(uv).rgb, tex(kuv).rgb, smoothstep(0.0, 0.5, m)), 1.0);
      }
    `,
  },

  /* ── Sampling & print ────────────────────────────────────────────── */
  {
    id: "halftone",
    name: "Halftone",
    physics:
      "Print makes greys from ink dots: darker areas get bigger dots. The photo shows through a lens at the cursor.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        vec2 b = boxUv(uv);
        b.x *= uAspect;
        mat2 rot = mat2(0.7071, -0.7071, 0.7071, 0.7071);
        vec2 cell = fract(rot * b * 90.0) - 0.5;
        float dotR = sqrt(1.0 - luma(base)) * 0.62;
        float inked = 1.0 - smoothstep(dotR - 0.08, dotR + 0.08, length(cell));
        vec3 printed = mix(vec3(0.96, 0.94, 0.9), base * 0.35, inked);
        float m = uHover * (1.0 - falloff(length(toMouse(uv)), 0.25));
        return vec4(mix(base, printed, m), 1.0);
      }
    `,
  },
  {
    id: "pixel-resolve",
    name: "Pixel Resolve",
    physics:
      "Sampling resolution: fewer samples, bigger pixels. Detail resolves only where you look.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        float r = length(toMouse(uv));
        float cells = mix(400.0, mix(18.0, 400.0, falloff(r, 0.3)), uHover);
        vec2 grid = vec2(cells * uAspect, cells);
        vec2 q = (floor(boxUv(uv) * grid) + 0.5) / grid;
        return vec4(tex(toTex(q)).rgb, 1.0);
      }
    `,
  },

  /* ── Energy & matter ─────────────────────────────────────────────── */
  {
    id: "burn",
    name: "Burn",
    physics:
      "Combustion spreads through fuel unevenly; a glowing ember front separates paper from ash.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 base = tex(uv).rgb;
        float field = fbm(boxUv(uv) * 4.0) * 0.6 + length(toMouse(uv)) * 0.8;
        float edge = uHover * 0.9;
        float burnt = 1.0 - smoothstep(edge - 0.02, edge, field);
        float glow = smoothstep(edge - 0.08, edge, field) * (1.0 - smoothstep(edge, edge + 0.04, field));
        vec3 col = mix(base, vec3(0.05, 0.04, 0.035), burnt);
        col += glow * vec3(1.6, 0.6, 0.1) * step(0.001, uHover);
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "shockwave",
    name: "Shockwave",
    physics:
      "A pressure front races outward from where you enter, compressing the air and refracting light at its edge.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec2 d = toMouse(uv);
        float r = length(d);
        float t = uHoverTime;
        float x = (r - t * 0.7) / 0.06;
        float wave = exp(-x * x) * exp(-t * 1.5) * uHover;
        vec2 dir = fromBox(normalize(d + 0.00001));
        vec3 col;
        col.r = tex(uv - dir * wave * 0.03).r;
        col.g = tex(uv - dir * wave * 0.024).g;
        col.b = tex(uv - dir * wave * 0.018).b;
        col += wave * 0.15;
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "viscous",
    name: "Viscous Smear",
    physics:
      "A thick fluid resists motion: paint drags behind the cursor along its velocity, then slowly settles.",
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        float f = uHover * falloff(length(toMouse(uv)), 0.35);
        vec2 v = clamp(uVelocity, vec2(-3.0), vec2(3.0)) * 0.03 * f;
        float n = fbm(boxUv(uv) * 5.0 + uTime * 0.3) - 0.5;
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 8; i++) {
          acc += tex(uv - v * float(i) / 7.0 + n * 0.01 * f).rgb;
        }
        return vec4(acc / 8.0, 1.0);
      }
    `,
  },

  /* ── Deforming the surface (vertex shaders) ──────────────────────── */
  {
    id: "cloth",
    name: "Cloth in Wind",
    physics:
      "Pinned on one edge, fabric carries travelling waves that grow toward the free edge; folds catch light.",
    segments: 64,
    vertex: /* glsl */ `
      vec3 displace(vec3 p) {
        vec2 b = p.xy + 0.5;
        float pin = b.x;
        float w = sin(b.x * 7.0 - uTime * 4.0) * 0.6 + sin(b.y * 5.0 + b.x * 3.0 - uTime * 2.6) * 0.4;
        p.z += w * 0.12 * pin * uHover;
        p.y += sin(b.x * 5.0 - uTime * 3.0) * 0.015 * pin * uHover;
        vShade = w * pin * uHover;
        return p;
      }
    `,
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        vec3 col = tex(uv).rgb * (1.0 + vShade * 0.25);
        return vec4(col, 1.0);
      }
    `,
  },
  {
    id: "jelly",
    name: "Jelly Inertia",
    physics:
      "Newton's first law: the part under the cursor follows it; the rest lags behind and wobbles back.",
    segments: 48,
    vertex: /* glsl */ `
      vec3 displace(vec3 p) {
        vec2 b = p.xy + 0.5;
        float infl = 1.0 - smoothstep(0.0, 0.8, distance(b, mouseBox()));
        vec2 v = clamp(uVelocity, vec2(-3.0), vec2(3.0));
        p.xy -= v * 0.04 * (1.0 - infl) * uHover;
        p.z += infl * 0.08 * uHover;
        vShade = infl * uHover;
        return p;
      }
    `,
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        return vec4(tex(uv).rgb + vShade * 0.05, 1.0);
      }
    `,
  },
  {
    id: "magnet",
    name: "Magnetic Pull",
    physics:
      "A field strongest at the pole: the surface rises and is drawn toward the cursor, falling off like a Gaussian.",
    segments: 64,
    vertex: /* glsl */ `
      vec3 displace(vec3 p) {
        vec2 b = p.xy + 0.5;
        vec2 d = b - mouseBox();
        d.x *= uAspect;
        float g = exp(-dot(d, d) * 18.0) * uHover;
        p.z += g * 0.35;
        p.xy -= vec2(d.x / uAspect, d.y) * g * 0.15;
        vShade = g;
        return p;
      }
    `,
    fragment: /* glsl */ `
      vec4 effect(vec2 uv) {
        return vec4(tex(uv).rgb * (1.0 + vShade * 0.35), 1.0);
      }
    `,
  },
];
