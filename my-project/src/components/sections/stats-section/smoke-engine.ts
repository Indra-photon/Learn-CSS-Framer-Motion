import {
  HOME,
  REACH,
  REVEAL,
  SMOKE,
  SPAN_MAX,
  TRAIL,
  WANDER,
} from "./smoke-config";
import type { SmokeSettings } from "./smoke-config";

/* ─────────────────────────────────────────────────────────────────────────
 * SMOKE · ENGINE · plain WebGL, no library, no React.
 *
 * One full-frame triangle and one fragment shader. The cloud is four soft
 * puffs in a chain: the first follows the pointer, each of the others
 * follows the one ahead, slower and wider. Their places are worked out
 * here, on the CPU; the shader only adds them up.
 *
 * What makes it smoke and not four blurred discs is that the shader does
 * not look the puffs up where the pixel is. It first pushes the pixel
 * about with two slow fields of noise (a "domain warp"), so every puff's
 * round edge is drawn out into curls, and the curls turn over as the
 * noise drifts. A third field thins the cloud into sheets, and where that
 * field crosses its middle a sheet shows its edge as a thin bright line.
 *
 * Two looks share the shader. `cloud` lays the colour on the box's own
 * colour where the smoke is. `flood` fills the box with the colour and
 * the smoke clears it back toward the box's colour. All colours are mixed
 * in OKLab, so a red thins to pink and never to grey.
 *
 * The pointer is read on the box, not the canvas, so everything inside
 * the box stays clickable.
 *
 * What keeps it cheap:
 *   - with `reveal="hover"` it draws nothing at all until a pointer (or
 *     focus) arrives, and stops again once it has faded out
 *   - it draws only while on screen, in a visible tab, with motion allowed
 *   - at most 2 device pixels per CSS pixel, and never past 2560 × 1440
 *   - the noise drifts round a circle whose angle is wrapped here, so the
 *     shader's numbers never grow, however long the page stays open
 *
 * Read DESIGN.md (same folder) before changing a value.
 * ───────────────────────────────────────────────────────────────────────── */

/** What the canvas is showing: nothing yet, the shader, or no WebGL. */
export type SmokeState = "idle" | "off" | "on";

export interface SmokeEngine {
  /** New settings: the next frame uses them. */
  update: (settings: SmokeSettings) => void;
  /** Stops the loop and frees everything. */
  destroy: () => void;
}

/** The most device pixels drawn per CSS pixel. */
const DPR_MAX = 2;
/** The most pixels drawn at all: past it the canvas is drawn smaller and scaled up. */
const PIXELS_MAX = 2560 * 1440;
/** The longest step one frame may take, in seconds: a stalled tab never jumps. */
const STEP_MAX = 0.1;
/** After the theme changes, the colours are read again this much later, in ms. */
const THEME_SETTLE = 400;
/** Below this it counts as gone, and the loop stops. */
const GONE = 0.002;
const TURN = Math.PI * 2;

const COUNT = TRAIL.length;

const VERTEX = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

/*
 * `main` pushes the pixel about with noise, adds up the four puffs there,
 * thins the sum into sheets, and mixes the colours by it in OKLab. The
 * last step dithers the picture, so its soft shading never bands.
 */
const FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define PUFFS ${COUNT}
uniform vec2 uRes;
uniform vec3 uPuff[PUFFS]; // x, y, radius, in frame heights from the middle
uniform float uWeight[PUFFS];
uniform vec4 uDrift; // where the two noise fields have drifted to
uniform vec3 uPaper; // OKLab
uniform vec3 uColor; // OKLab
uniform vec3 uAccent; // OKLab
uniform float uFlood;
uniform float uShown;
uniform float uStrength;
uniform float uGrain;
uniform float uFrame;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/* Smooth noise, 0 → 1, one feature per unit. */
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

/* Three layers of it, each finer, fainter and turned. */
float layers(vec2 p) {
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  float sum = 0.5 * noise(p);
  p = turn * p * 2.03 + 11.7;
  sum += 0.25 * noise(p);
  p = turn * p * 2.01 + 5.3;
  sum += 0.125 * noise(p);
  return sum / 0.875;
}

/* An OKLab colour as display RGB. */
vec3 fromLab(vec3 c) {
  vec3 lms = vec3(
    c.x + 0.3963377774 * c.y + 0.2158037573 * c.z,
    c.x - 0.1055613458 * c.y - 0.0638541728 * c.z,
    c.x - 0.0894841775 * c.y - 1.2914855480 * c.z
  );
  lms = lms * lms * lms;
  vec3 rgb = clamp(vec3(
    4.0767416621 * lms.x - 3.3077115913 * lms.y + 0.2309699292 * lms.z,
    -1.2684380046 * lms.x + 2.6097574011 * lms.y - 0.3413193965 * lms.z,
    -0.0041960863 * lms.x - 0.7034186147 * lms.y + 1.7076147010 * lms.z
  ), 0.0, 1.0);
  return mix(rgb * 12.92, 1.055 * pow(rgb, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, rgb));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 p = (px - 0.5 * uRes) / uRes.y;

  // Push the pixel about: two slow fields, one for each direction.
  vec2 s = p * ${SMOKE.scale.toFixed(2)};
  vec2 push = vec2(
    layers(s + uDrift.xy),
    layers(s + uDrift.zw + vec2(5.2, 1.3))
  ) - 0.5;
  vec2 q = p + push * ${SMOKE.warp.toFixed(2)};

  // The four puffs, added up where the pixel was pushed to.
  float mass = 0.0;
  for (int i = 0; i < PUFFS; i++) {
    vec3 P = uPuff[i];
    vec2 d = q - P.xy;
    mass += uWeight[i] * exp(-dot(d, d) / (P.z * P.z));
  }
  mass = 1.0 - exp(-1.5 * mass);

  // Sheets: a third field thins the cloud, and shows a sheet's edge as a
  // thin line where it crosses its middle.
  float sheet = layers(q * ${(SMOKE.scale * 1.7).toFixed(2)} - uDrift.xy * 1.6 + push * 1.3);
  float body = mass * mix(0.4, 1.0, smoothstep(0.3, 0.7, sheet));
  float edge = 1.0 - abs(2.0 * sheet - 1.0);
  edge = edge * edge * edge;
  float smoke = clamp(body + 0.22 * edge * mass, 0.0, 1.0) * uStrength;

  // A flood is never quite flat: a few thin veils hang in it, away from
  // the pointer too.
  float veil = smoothstep(0.52, 0.9, layers(p * 1.15 + uDrift.zw * 1.2 + 9.0));
  smoke = 1.0 - (1.0 - smoke) * (1.0 - 0.2 * veil * uFlood * uStrength);

  // The warm patch: the middle of the first puff, broken up by the sheets.
  vec2 h = q - uPuff[0].xy;
  float r = uPuff[0].z * 0.55;
  float warm = exp(-dot(h, h) / (r * r)) * smoothstep(0.3, 0.75, sheet) * smoke;

  vec3 from = mix(uPaper, uColor, uFlood);
  vec3 to = mix(uColor, uPaper, uFlood);
  vec3 lab = mix(from, to, smoke * mix(1.0, ${SMOKE.clear.toFixed(2)}, uFlood));
  lab = mix(lab, uAccent, 0.55 * warm);
  lab = mix(uPaper, lab, uShown);

  vec3 col = fromLab(lab);
  float n = hash(px + uFrame * vec2(17.0, 31.0));
  float there = uShown * mix(smoke, 1.0, uFlood);
  col += (n - 0.5) * (1.5 / 255.0 + uGrain * 0.05) * there;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/* ----------------------------------------------------------------- colours */

type Rgb = [number, number, number];

/** A 1 × 1 canvas that turns any CSS colour into display RGB. */
const createColorReader = () => {
  const ctx = document
    .createElement("canvas")
    .getContext("2d", { willReadFrequently: true });
  /** The colour as RGB 0 → 1, or null when it is clear or not a colour. */
  return (color: string): Rgb | null => {
    if (!ctx) {
      return null;
    }
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0, 0, 0, 0)";
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a === undefined || a < 250) {
      return null;
    }
    return [(r ?? 0) / 255, (g ?? 0) / 255, (b ?? 0) / 255];
  };
};

type ColorReader = ReturnType<typeof createColorReader>;

/**
 * The colour behind the canvas: its parent's background, or the nearest
 * solid one above it. The shader paints the whole canvas, so it starts
 * from the same colour the box has.
 */
const stageColor = (canvas: HTMLCanvasElement, read: ColorReader): Rgb => {
  let element: Element | null = canvas.parentElement;
  while (element) {
    const color = read(getComputedStyle(element).backgroundColor);
    if (color) {
      return color;
    }
    element = element.parentElement;
  }
  return [1, 1, 1];
};

/**
 * Any CSS colour, var(--token) included, as RGB. A canvas cannot read a
 * custom property, so the colour is first set on a hidden element inside
 * the box, where the browser works the token out.
 */
const cssColor = (
  box: Element | null,
  color: string,
  read: ColorReader
): Rgb | null => {
  if (!(box && color.includes("var("))) {
    return read(color);
  }
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = color;
  if (!probe.style.color) {
    return null;
  }
  box.append(probe);
  const worked = getComputedStyle(probe).color;
  probe.remove();
  return read(worked);
};

const toLinear = (value: number) =>
  value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

/** Display RGB as OKLab: the space the shader mixes colours in. */
const toLab = (color: Rgb): Rgb => {
  const [r, g, b] = color.map(toLinear) as Rgb;
  const l = Math.cbrt(
    0.412_221_470_8 * r + 0.536_332_536_3 * g + 0.051_445_992_9 * b
  );
  const m = Math.cbrt(
    0.211_903_498_2 * r + 0.680_699_545_1 * g + 0.107_396_956_6 * b
  );
  const n = Math.cbrt(
    0.088_302_461_9 * r + 0.281_718_837_6 * g + 0.629_978_700_5 * b
  );
  return [
    0.210_454_255_3 * l + 0.793_617_785 * m - 0.004_072_046_8 * n,
    1.977_998_495_1 * l - 2.428_592_205 * m + 0.450_593_709_9 * n,
    0.025_904_037_1 * l + 0.782_771_766_2 * m - 0.808_675_766 * n,
  ];
};

/** How far the made accent's hue is turned from the colour's, in radians. */
const ACCENT_TURN = 0.85;
/** How much lighter it is, in OKLab lightness, and the most it may reach. */
const ACCENT_LIFT = 0.16;
const ACCENT_LIGHT_MAX = 0.92;

/** The accent when none is given: the colour, lighter, its hue turned a little. */
const accentOf = ([l, a, b]: Rgb): Rgb => {
  const cos = Math.cos(ACCENT_TURN);
  const sin = Math.sin(ACCENT_TURN);
  return [
    Math.min(ACCENT_LIGHT_MAX, l + ACCENT_LIFT),
    a * cos - b * sin,
    a * sin + b * cos,
  ];
};

/* ------------------------------------------------------------------ webgl */

const UNIFORMS = [
  "uRes",
  "uPuff[0]",
  "uWeight[0]",
  "uDrift",
  "uPaper",
  "uColor",
  "uAccent",
  "uFlood",
  "uShown",
  "uStrength",
  "uGrain",
  "uFrame",
] as const;

type UniformName = (typeof UNIFORMS)[number];
type Locations = Record<UniformName, WebGLUniformLocation | null>;

const compile = (gl: WebGLRenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
};

/** The program, its one triangle and its uniforms; null if any step fails. */
const createProgram = (gl: WebGLRenderingContext) => {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!(vertex && fragment && program)) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.bindAttribLocation(program, 0, "aPosition");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  // One triangle that covers the frame: no diagonal seam, one less vertex.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  const locations = Object.fromEntries(
    UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])
  ) as Locations;
  return { buffer, locations, program };
};

type Program = NonNullable<ReturnType<typeof createProgram>>;

/* ------------------------------------------------------------------ frame */

interface Clock {
  /** The two noise fields' angles round their circles, wrapped. */
  a: number;
  b: number;
  /** The wander's two angles, wrapped. */
  wx: number;
  wy: number;
  /** Frames drawn, wrapped: the grain changes with it. */
  frame: number;
}

interface Pointer {
  /** A pointer is over the box. */
  inside: boolean;
  /** A pointer has been over the box: `x` and `y` mean something. */
  known: boolean;
  /** Something inside the box has keyboard focus. */
  focused: boolean;
  /** Where the pointer is, in frame heights from the middle. */
  x: number;
  y: number;
}

/** The canvas's size in device pixels, within the caps. */
const pixelSize = (canvas: HTMLCanvasElement) => {
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
  const width = canvas.clientWidth * dpr;
  const height = canvas.clientHeight * dpr;
  const fit = Math.min(1, Math.sqrt(PIXELS_MAX / Math.max(1, width * height)));
  return {
    height: Math.max(1, Math.round(height * fit)),
    width: Math.max(1, Math.round(width * fit)),
  };
};

/* ----------------------------------------------------------------- engine */

/**
 * Starts the background on a canvas. `onState` hears "on" once the first
 * frame is drawn and "off" when WebGL is not there (or is lost for good),
 * so the page can show the plain CSS picture instead.
 */
export const createSmokeEngine = (
  canvas: HTMLCanvasElement,
  initial: SmokeSettings,
  onState: (state: SmokeState) => void
): SmokeEngine | null => {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
    stencil: false,
  });
  if (!gl) {
    onState("off");
    return null;
  }

  let settings = initial;
  let program: Program | null = createProgram(gl);
  const read = createColorReader();
  const clock: Clock = { a: 0.6, b: 2.1, frame: 0, wx: 0, wy: 0 };
  const box = canvas.parentElement;
  /**
   * What is pointed at: the box, or with `within` the nearest thing
   * round it that matches (a link with the box as its icon).
   */
  const ears: HTMLElement | null =
    (initial.within ? box?.closest<HTMLElement>(initial.within) : null) ?? box;
  const pointer: Pointer = {
    focused: false,
    inside: false,
    known: false,
    x: 0,
    y: 0,
  };
  /** The four puffs as the shader takes them: x, y, radius. */
  const puffs = new Float32Array(COUNT * 3);
  const weights = new Float32Array(TRAIL.map((puff) => puff.weight));
  /** How far in it is: 0 nothing shows, 1 all of it. */
  let shown = 0;
  /** The puffs have a place yet: until then they start where they are sent. */
  let placed = false;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  /** A touch screen: nothing hovers, so `hover` shows it all the time. */
  const noHover = window.matchMedia("(hover: none)");
  let visible = false;
  let raf = 0;
  let last = 0;
  let settle = 0;
  let drawn = false;

  const aspect = () => canvas.width / Math.max(1, canvas.height);

  /** Where `shown` is heading. */
  const wanted = () =>
    settings.reveal === "always" ||
    noHover.matches ||
    pointer.inside ||
    pointer.focused
      ? 1
      : 0;

  /** Where the cloud rests with no pointer, in frame heights from the middle. */
  const home = () => {
    const rest = HOME[settings.variant];
    return { x: rest.x * 0.5 * aspect(), y: rest.y * 0.5 };
  };

  /** It shows with no pointer over it: always on, a touch screen, or focus inside. */
  const unattended = () =>
    settings.reveal === "always" || noHover.matches || pointer.focused;

  /**
   * Where the first puff is heading: the pointer; where the pointer left,
   * while it fades out; or a slow wander round home.
   */
  const target = () => {
    const rest = home();
    if (reduced.matches) {
      return rest;
    }
    if (pointer.inside || (pointer.known && !unattended())) {
      return pointer;
    }
    return {
      x: rest.x + WANDER.x * 0.5 * aspect() * Math.sin(clock.wx),
      y: rest.y + WANDER.y * 0.5 * Math.cos(clock.wy),
    };
  };

  /** Puts every puff on one spot. */
  const gather = (x: number, y: number) => {
    for (let i = 0; i < COUNT; i += 1) {
      puffs[i * 3] = x;
      puffs[i * 3 + 1] = y;
    }
    placed = true;
  };

  /** Moves the chain one step: the first puff to the target, each other to the one ahead. */
  const follow = (step: number) => {
    let { x, y } = target();
    if (!placed) {
      gather(x, y);
    }
    for (const [i, puff] of TRAIL.entries()) {
      const near = 1 - Math.exp(-puff.rate * step);
      const px = (puffs[i * 3] ?? 0) + (x - (puffs[i * 3] ?? 0)) * near;
      const py = (puffs[i * 3 + 1] ?? 0) + (y - (puffs[i * 3 + 1] ?? 0)) * near;
      puffs[i * 3] = px;
      puffs[i * 3 + 1] = py;
      x = px;
      y = py;
    }
    const want = wanted();
    const rate = want > shown ? REVEAL.inRate : REVEAL.outRate;
    shown += (want - shown) * (1 - Math.exp(-rate * step));
  };

  /** The puffs' sizes: they follow the box, `size`, and (a cloud) how far in it is. */
  const sizePuffs = () => {
    // Past SPAN_MAX the cloud keeps its size in pixels, not its share of the box.
    const span = Math.min(1, SPAN_MAX / Math.max(1, canvas.clientHeight));
    const unit =
      Math.sqrt(Math.min(1, aspect())) *
      settings.size *
      REACH[settings.variant] *
      span;
    // A cloud grows in where the pointer is; a flood fades in whole.
    const grown = settings.variant === "cloud" ? 0.45 + 0.55 * shown : 1;
    for (const [i, puff] of TRAIL.entries()) {
      puffs[i * 3 + 2] = puff.radius * unit * grown;
    }
  };

  /** The colours: sent when they change, not per frame. */
  const sendColors = () => {
    if (!program) {
      return;
    }
    const { locations } = program;
    const paper = settings.paper ? cssColor(box, settings.paper, read) : null;
    const stage = paper ?? stageColor(canvas, read);
    const color = toLab(cssColor(box, settings.color, read) ?? stage);
    const given = settings.accent ? cssColor(box, settings.accent, read) : null;
    gl.uniform3fv(locations.uPaper, toLab(stage));
    gl.uniform3fv(locations.uColor, color);
    gl.uniform3fv(locations.uAccent, given ? toLab(given) : accentOf(color));
    gl.uniform1fv(locations["uWeight[0]"], weights);
  };

  const draw = () => {
    if (!program || gl.isContextLost()) {
      return;
    }
    const { locations } = program;
    sizePuffs();
    gl.uniform2f(locations.uRes, canvas.width, canvas.height);
    gl.uniform3fv(locations["uPuff[0]"], puffs);
    gl.uniform4f(
      locations.uDrift,
      1.4 * Math.cos(clock.a),
      1.4 * Math.sin(clock.a),
      1.9 * Math.cos(clock.b),
      1.9 * Math.sin(clock.b)
    );
    gl.uniform1f(locations.uFlood, settings.variant === "flood" ? 1 : 0);
    gl.uniform1f(locations.uShown, shown);
    gl.uniform1f(locations.uStrength, settings.strength);
    gl.uniform1f(locations.uGrain, settings.grain);
    gl.uniform1f(locations.uFrame, clock.frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!drawn) {
      drawn = true;
      onState("on");
    }
  };

  /** May move at all: on screen, in a visible tab, motion allowed, not paused. */
  const awake = () =>
    visible && !document.hidden && !reduced.matches && !settings.paused;

  /** Has something to draw: it is showing, or on its way in. */
  const live = () => wanted() > 0 || shown > GONE;

  const tick = (now: number) => {
    raf = 0;
    if (!awake()) {
      return;
    }
    const step = Math.min(STEP_MAX, Math.max(0, (now - last) / 1000));
    last = now;
    const turn = SMOKE.turn * settings.speed * step;
    clock.a = (clock.a + turn) % TURN;
    clock.b = (clock.b - turn * 0.63 + TURN) % TURN;
    clock.wx = (clock.wx + WANDER.rx * settings.speed * step) % TURN;
    clock.wy = (clock.wy + WANDER.ry * settings.speed * step) % TURN;
    clock.frame = (clock.frame + 1) % 256;
    follow(step);
    if (!live()) {
      // Faded right out: one clear frame, then no more until it is wanted.
      shown = 0;
      draw();
      return;
    }
    draw();
    raf = requestAnimationFrame(tick);
  };

  /**
   * Tells the box whether it is showing, as `data-shown`, so what is
   * inside can change with it (white text over a flood). Hover alone
   * cannot say: on a touch screen and with focus it shows unhovered.
   */
  const mark = () => {
    const value = wanted() > 0 ? "true" : "false";
    if (box instanceof HTMLElement && box.dataset.shown !== value) {
      box.dataset.shown = value;
    }
  };

  /** Starts the loop if it should run; otherwise draws the frame it rests on. */
  const refresh = () => {
    mark();
    if (awake()) {
      if (raf) {
        return;
      }
      if (live()) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else {
        // Nothing to show yet: one clear frame, so the canvas is ready.
        draw();
      }
      return;
    }
    cancelAnimationFrame(raf);
    raf = 0;
    if (reduced.matches || !placed) {
      // Nothing moves: it is there or it is not, with the cloud at rest.
      const rest = home();
      gather(rest.x, rest.y);
      shown = wanted();
    }
    draw();
  };

  // Read on the box (or what is round it), not the canvas: the canvas
  // takes no pointer input, so everything inside the box stays clickable.
  const onMove = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.height <= 0) {
      return;
    }
    // Kept inside the box: with `within` the pointer may be beside it,
    // and the cloud then leans to that side.
    const reach = rect.width / rect.height / 2;
    pointer.x = Math.min(
      reach,
      Math.max(
        -reach,
        (event.clientX - rect.left - rect.width / 2) / rect.height
      )
    );
    pointer.y = Math.min(
      0.5,
      Math.max(-0.5, (rect.top + rect.height / 2 - event.clientY) / rect.height)
    );
    if (!pointer.inside) {
      pointer.inside = true;
      // Arriving at a cloud that is not showing: it grows where the
      // pointer is, it does not fly in. A flood's cloud comes over from
      // where it rests.
      if (settings.variant === "cloud" && shown < 0.02) {
        gather(pointer.x, pointer.y);
      } else if (!placed) {
        const rest = home();
        gather(rest.x, rest.y);
      }
    }
    pointer.known = true;
    refresh();
  };

  const onLeave = () => {
    pointer.inside = false;
    refresh();
  };

  const onFocusIn = () => {
    pointer.focused = true;
    refresh();
  };

  const onFocusOut = (event: FocusEvent) => {
    if (
      !(
        event.relatedTarget instanceof Node &&
        ears?.contains(event.relatedTarget)
      )
    ) {
      pointer.focused = false;
      refresh();
    }
  };

  const resize = () => {
    const size = pixelSize(canvas);
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
      gl.viewport(0, 0, size.width, size.height);
    }
    // Setting a canvas's size clears it: draw again before the next paint.
    draw();
  };

  const onTheme = () => {
    sendColors();
    draw();
    // A page may fade its colour on a theme change: read it once more
    // when the fade is over.
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      sendColors();
      draw();
    }, THEME_SETTLE);
  };

  const onLost = (event: Event) => {
    // Allows the browser to hand the context back.
    event.preventDefault();
    cancelAnimationFrame(raf);
    raf = 0;
    program = null;
  };

  const onRestored = () => {
    program = createProgram(gl);
    sendColors();
    resize();
    refresh();
  };

  const resizes = new ResizeObserver(resize);
  const views = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? false;
    refresh();
  });
  // The theme: a class or attribute on <html> or <body> (next-themes,
  // shadcn), or the system setting.
  const themes = new MutationObserver(onTheme);
  const themeAttributes = {
    attributeFilter: ["class", "data-theme", "style"],
    attributes: true,
  };

  if (program) {
    sendColors();
    resizes.observe(canvas);
    views.observe(canvas);
    themes.observe(document.documentElement, themeAttributes);
    themes.observe(document.body, themeAttributes);
    scheme.addEventListener("change", onTheme);
    reduced.addEventListener("change", refresh);
    noHover.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    canvas.addEventListener("webglcontextlost", onLost);
    canvas.addEventListener("webglcontextrestored", onRestored);
    ears?.addEventListener("pointermove", onMove, { passive: true });
    ears?.addEventListener("pointerleave", onLeave);
    ears?.addEventListener("focusin", onFocusIn);
    ears?.addEventListener("focusout", onFocusOut);
  } else {
    onState("off");
  }

  return {
    destroy: () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      resizes.disconnect();
      views.disconnect();
      themes.disconnect();
      scheme.removeEventListener("change", onTheme);
      reduced.removeEventListener("change", refresh);
      noHover.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      ears?.removeEventListener("pointermove", onMove);
      ears?.removeEventListener("pointerleave", onLeave);
      ears?.removeEventListener("focusin", onFocusIn);
      ears?.removeEventListener("focusout", onFocusOut);
      if (program) {
        gl.deleteBuffer(program.buffer);
        gl.deleteProgram(program.program);
      }
    },
    update: (next) => {
      settings = next;
      sendColors();
      refresh();
      if (!raf) {
        draw();
      }
    },
  };
};
