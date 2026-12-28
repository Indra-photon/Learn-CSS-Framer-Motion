"use client";

import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  isMotionValue,
  motion,
  type MotionValue,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  HalfFloatType,
  LinearFilter,
  type Mesh,
  Mesh as ThreeMesh,
  OrthographicCamera,
  PlaneGeometry,
  RGBAFormat,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
} from "three";
import { cn } from "@/lib/utils";
import { useDomPlane } from "../core/use-dom-plane";
import { webglTeleport } from "../core/webgl-provider";
import {
  MAX_DROPS,
  SIM_FRAGMENT,
  SIM_VERTEX,
  SURFACE_FRAGMENT,
  SURFACE_VERTEX,
} from "./shaders";

/* RippleSurface — images under real water.
 *
 * The shared primitive behind every ripple component. It renders a <div>
 * that holds the layout (and a plain <img> fallback), and teleports a
 * plane into the shared canvas that:
 *   1. steps a wave simulation in its own render targets every frame
 *   2. draws the images through that water (shaders.ts)
 *
 * Components drive it through a handle: drop() adds energy, reveal()
 * ripples in another image. Coordinates are DOM-style: x 0→1 left to
 * right, y 0→1 top to bottom.
 *
 * Performance:
 *   - Animated props (split, murk, fill, clear) take a MotionValue. Motion
 *     animates it outside React and the canvas reads it each frame, so an
 *     entrance re-renders nothing. Plain numbers still work.
 *   - Off-screen, the plane does no work at all.
 *   - Once the water has been still for a few seconds (no drops), the
 *     simulation pauses; the next drop wakes it.
 */

/* A number, or a MotionValue to animate it without re-rendering. */
type Live = number | MotionValue<number>;
const live = (v: Live) => (typeof v === "number" ? v : v.get());

/* Seconds without a drop before the simulation pauses. Damping takes the
 * water to ~0.1% of a drop's height in about 3s. */
const CALM_AFTER = 4;

export type RippleHandle = {
  /* Add a drop. radius in box heights (0.03 = small), strength ~0.2–1.5. */
  drop: (
    x: number,
    y: number,
    opts?: { radius?: number; strength?: number },
  ) => void;
  /* Ripple image `index` in from (x, y). */
  reveal: (index: number, x?: number, y?: number) => void;
};

export type RippleSurfaceProps = {
  images: string[];
  alt: string;
  /* Image shown first. */
  initial?: number;
  /* Cursor wake strength; 0 turns it off. */
  wake?: number;
  /* Splash on click. */
  splash?: boolean;
  /* Random raindrops per second while untouched; 0 = none. */
  idleDrops?: number;
  /* How far slopes bend the image, and how bright the glints are. */
  refraction?: number;
  glints?: number;
  /* 0.97 (thick, settles fast) – 0.995 (long-lived). */
  damping?: number;
  /* Before/after: a diagonal waterline. 0 = the top-left corner, 1 = the
   * line joining top-right and bottom-left, 2 = the bottom-right corner.
   * Clean water above it, tap water below. Undefined turns it off. */
  split?: Live;
  /* 0–1: how murky the tap-water side is (fade it in). */
  murk?: Live;
  /* Disturb the water along the waterline when it moves. */
  disturb?: boolean;
  /* 0–1: how full the box is. The picture rises from the bottom like
   * water poured into a glass — animate it for an entrance. */
  fill?: Live;
  /* A faint picture that turns solid inside a ring spreading from
   * `clearFrom` (DOM coordinates). `dim` is the opacity outside the ring
   * (1 turns it off); `clear` grows the ring, 0 → 1 = reaches the
   * farthest corner. Pair it with a drop() at the same point. */
  dim?: number;
  clear?: Live;
  clearFrom?: [number, number];
  /* Reveal speed in box heights per second. */
  revealSpeed?: number;
  /* Simulation rows; columns follow the box aspect. */
  resolution?: number;
  /* Where the crop centres, like CSS object-position: [x, y], 0–1,
   * y from the top. Matters when the box is a different shape from the
   * photo — e.g. a wide box cropping in on the subject. */
  focus?: [number, number];
  /* Called once the plane is drawing (texture loaded, first frame). */
  onReady?: () => void;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  ref?: Ref<RippleHandle>;
};

/* What the DOM side and the canvas side share. Plain mutable object — the
 * canvas reads it every frame, nothing here re-renders React. */
type Controller = {
  drops: Vector4[];
  pointer: { x: number; y: number; hover: boolean };
  pendingReveal: { index: number; x: number; y: number } | null;
  split: Live;
  murk: Live;
  disturb: boolean;
  fill: Live;
  dim: number;
  clear: Live;
  clearFrom: [number, number];
  focus: [number, number];
  onReady: () => void;
};

export function RippleSurface({
  images,
  alt,
  initial = 0,
  wake = 1,
  splash = true,
  idleDrops = 0,
  refraction = 0.12,
  glints = 0.6,
  damping = 0.985,
  split,
  murk = 1,
  disturb = true,
  fill = 1,
  dim = 1,
  clear = 1,
  clearFrom = [0.5, 0.5],
  revealSpeed = 0.9,
  resolution = 160,
  focus = [0.5, 0.5],
  onReady,
  className,
  style,
  children,
  ref,
}: RippleSurfaceProps) {
  const el = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [fallbackIndex, setFallbackIndex] = useState(initial);

  /* The fallback's clip follows `fill` — as a MotionValue either way, so
   * an animated fill updates the style without a render. */
  const ownFill = useMotionValue(typeof fill === "number" ? fill : 1);
  useEffect(() => {
    if (typeof fill === "number") ownFill.set(fill);
  }, [fill, ownFill]);
  const fallbackClip = useTransform(
    isMotionValue(fill) ? fill : ownFill,
    (f) => (f < 1 ? `inset(${(1 - f) * 100}% 0 0 0)` : "none"),
  );

  const controller = useMemo<Controller>(
    () => ({
      drops: [],
      pointer: { x: 0.5, y: 0.5, hover: false },
      pendingReveal: null,
      split: -1,
      murk: 1,
      disturb: true,
      fill: 1,
      dim: 1,
      clear: 1,
      clearFrom: [0.5, 0.5],
      focus: [0.5, 0.5],
      onReady: () => {},
    }),
    [],
  );
  controller.split = split ?? -1;
  controller.murk = murk;
  controller.disturb = disturb;
  controller.fill = fill;
  controller.dim = dim;
  controller.clear = clear;
  controller.clearFrom = clearFrom;
  controller.focus = focus;
  controller.onReady = () => {
    setReady(true);
    onReady?.();
  };

  useImperativeHandle(
    ref,
    () => ({
      drop(x, y, opts) {
        if (controller.drops.length >= MAX_DROPS) return;
        controller.drops.push(
          new Vector4(x, 1 - y, opts?.radius ?? 0.04, opts?.strength ?? 0.6),
        );
      },
      reveal(index, x = 0.5, y = 0.5) {
        setFallbackIndex(index);
        controller.pendingReveal = { index, x, y: 1 - y };
      },
    }),
    [controller],
  );

  /* Pointer over the box, in sim coordinates (y up). */
  useEffect(() => {
    const target = el.current;
    if (!target) return;
    const toLocal = (e: PointerEvent) => {
      const r = target.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) / r.width,
        y: 1 - (e.clientY - r.top) / r.height,
      };
    };
    const move = (e: PointerEvent) =>
      Object.assign(controller.pointer, toLocal(e));
    const enter = (e: PointerEvent) =>
      Object.assign(controller.pointer, toLocal(e), { hover: true });
    const leave = () => (controller.pointer.hover = false);
    const down = (e: PointerEvent) => {
      if (!splash || controller.drops.length >= MAX_DROPS) return;
      const p = toLocal(e);
      controller.drops.push(new Vector4(p.x, p.y, 0.05, 1.2));
    };
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerenter", enter);
    target.addEventListener("pointerleave", leave);
    target.addEventListener("pointerdown", down);
    return () => {
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerenter", enter);
      target.removeEventListener("pointerleave", leave);
      target.removeEventListener("pointerdown", down);
    };
  }, [controller, splash]);

  const webgl = !reduce;

  return (
    <div
      ref={el}
      role="img"
      aria-label={alt}
      className={cn("relative overflow-hidden", className)}
      style={style}
    >
      {/* Fallback / first paint: the real image, cross-fading on change.
       * Fades out once the water has drawn its first frame. */}
      {images.map((src, i) => (
        <motion.img
          key={src}
          src={src}
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover transition-opacity duration-500 ease-out"
          style={{
            opacity: (!webgl || !ready) && i === fallbackIndex ? 1 : 0,
            clipPath: fallbackClip,
            objectPosition: `${focus[0] * 100}% ${focus[1] * 100}%`,
          }}
        />
      ))}
      {children}
      {webgl && (
        <webglTeleport.In>
          <SurfacePlane
            target={el}
            images={images}
            initial={initial}
            controller={controller}
            wake={wake}
            idleDrops={idleDrops}
            refraction={refraction}
            glints={glints}
            damping={damping}
            revealSpeed={revealSpeed}
            resolution={resolution}
          />
        </webglTeleport.In>
      )}
    </div>
  );
}

/* ── Inside the canvas ────────────────────────────────────────────────── */

function SurfacePlane({
  target,
  images,
  initial,
  controller,
  wake,
  idleDrops,
  refraction,
  glints,
  damping,
  revealSpeed,
  resolution,
}: {
  target: RefObject<HTMLDivElement | null>;
  images: string[];
  initial: number;
  controller: Controller;
  wake: number;
  idleDrops: number;
  refraction: number;
  glints: number;
  damping: number;
  revealSpeed: number;
  resolution: number;
}) {
  const mesh = useRef<Mesh>(null);
  const gl = useThree((s) => s.gl);
  const textures = useTexture(images) as Texture[];
  const [aspect, setAspect] = useState(1);

  /* On screen (with a margin, so ripples are already moving as it
   * scrolls in)? Off screen the frame does nothing. */
  const visible = useRef(false);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => (visible.current = entry.isIntersecting),
      { rootMargin: "25% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  useDomPlane(target, mesh, (rect) => {
    const a = rect.width / rect.height;
    setAspect((prev) => (Math.abs(prev - a) > 0.01 ? a : prev));
  });

  const imageAspect = (t: Texture) => {
    const img = t.image as HTMLImageElement;
    return img.width / img.height;
  };

  /* The simulation: two render targets taking turns (read one, write the
   * other — a texture can't be read and written in the same pass). Sized
   * to the box aspect so a texel is square on screen. Rebuilt on resize. */
  const sim = useMemo(() => {
    const rows = resolution;
    const cols = Math.max(8, Math.round(resolution * aspect));
    const make = () =>
      new WebGLRenderTarget(cols, rows, {
        type: HalfFloatType,
        format: RGBAFormat,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    const material = new ShaderMaterial({
      vertexShader: SIM_VERTEX,
      fragmentShader: SIM_FRAGMENT,
      uniforms: {
        uState: { value: null },
        uTexel: { value: new Vector2(1 / cols, 1 / rows) },
        uDamping: { value: damping },
        uAspect: { value: aspect },
        uDrops: {
          value: Array.from({ length: MAX_DROPS }, () => new Vector4()),
        },
      },
    });
    const scene = new Scene();
    scene.add(new ThreeMesh(new PlaneGeometry(2, 2), material));
    return {
      read: make(),
      write: make(),
      material,
      scene,
      camera: new OrthographicCamera(),
      texel: new Vector2(1 / cols, 1 / rows),
      cleared: false,
    };
  }, [resolution, aspect, damping]);

  useEffect(
    () => () => {
      sim.read.dispose();
      sim.write.dispose();
      sim.material.dispose();
    },
    [sim],
  );

  const surface = useMemo(() => {
    for (const t of textures) t.colorSpace = SRGBColorSpace;
    return {
      uSim: { value: sim.read.texture },
      uSimTexel: { value: sim.texel },
      uTexA: { value: textures[initial] },
      uTexB: { value: textures[initial] },
      uAspect: { value: aspect },
      uAspectA: { value: imageAspect(textures[initial]) },
      uAspectB: { value: imageAspect(textures[initial]) },
      uReveal: { value: new Vector3(0, 0, -1) },
      uSplit: { value: -1 },
      uMurk: { value: 1 },
      uFill: { value: 1 },
      uClear: { value: new Vector3(0.5, 0.5, 0) },
      uDim: { value: 1 },
      uRefraction: { value: refraction },
      uGlints: { value: glints },
      uTime: { value: 0 },
      uFocus: { value: new Vector2(0.5, 0.5) },
    };
    // Built once per texture set; live values are written in useFrame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures]);

  /* Built here, not as <shaderMaterial uniforms={surface}>: R3F copies a
   * `uniforms` prop into the material, so writes to `surface` in useFrame
   * would never reach the GPU — the divider stayed off and the water
   * texture froze on whichever sim buffer it first saw. Constructed
   * directly, three keeps this exact object as material.uniforms. */
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: surface,
        vertexShader: SURFACE_VERTEX,
        fragmentShader: SURFACE_FRAGMENT,
        transparent: true, // the fill leaves the top see-through
      }),
    [surface],
  );
  useEffect(() => () => material.dispose(), [material]);

  /* Per-frame input state. */
  const state = useRef({
    last: new Vector2(0.5, 0.5),
    idleClock: 0,
    revealIndex: initial,
    revealing: false,
    readySent: false,
    lastSplit: -1,
    /* Seconds since the last drop; the sim pauses past CALM_AFTER. */
    calm: 0,
  });

  useFrame((frame, delta) => {
    /* Hidden, not just skipped: until this frame has written the uniforms
     * the material holds its defaults (full, undimmed), and drawing those
     * for even a frame flashes the finished image before the entrance. */
    const m0 = mesh.current;
    if (m0) m0.visible = visible.current;
    if (!visible.current) {
      controller.drops.length = 0; // nothing to splash into
      return;
    }
    const s = state.current;
    const u = surface;
    const p = controller.pointer;
    u.uTime.value = frame.clock.elapsedTime;
    u.uAspect.value = aspect;
    u.uRefraction.value = refraction;
    u.uGlints.value = glints;
    u.uSplit.value = live(controller.split);
    u.uMurk.value = live(controller.murk);
    u.uFill.value = live(controller.fill);
    /* Clear ring: radius in box heights (x is aspect-scaled in the
     * shader), so 1 reaches the farthest corner from the centre. */
    const [cx, cy] = controller.clearFrom;
    const far = Math.hypot(Math.max(cx, 1 - cx) * aspect, Math.max(cy, 1 - cy));
    u.uClear.value.set(cx, 1 - cy, live(controller.clear) * (far + 0.25));
    u.uDim.value = controller.dim;
    /* DOM y runs down, uv y runs up. */
    u.uFocus.value.set(controller.focus[0], 1 - controller.focus[1]);

    /* Cursor wake: a small drop where the cursor is, sized by its speed. */
    if (p.hover && wake > 0 && delta > 0) {
      const speed = Math.hypot(p.x - s.last.x, p.y - s.last.y) / delta;
      if (speed > 0.05 && controller.drops.length < MAX_DROPS) {
        controller.drops.push(
          new Vector4(p.x, p.y, 0.025, Math.min(speed, 3) * 0.08 * wake),
        );
      }
    }
    s.last.set(p.x, p.y);

    /* Idle rain. */
    if (idleDrops > 0 && !p.hover) {
      s.idleClock += delta;
      if (s.idleClock > 1 / idleDrops) {
        s.idleClock = Math.random() * (0.5 / idleDrops);
        if (controller.drops.length < MAX_DROPS) {
          controller.drops.push(
            new Vector4(
              Math.random(),
              Math.random(),
              0.02 + Math.random() * 0.025,
              0.35 + Math.random() * 0.4,
            ),
          );
        }
      }
    }

    /* Before/after: when the waterline moves, disturb the water along it.
     * The line is x + y = split (y from the top), so pick points on it. */
    const c = live(controller.split);
    if (c >= 0 && Math.abs(c - s.lastSplit) > 0.002) {
      if (controller.disturb && s.lastSplit >= 0) {
        const lo = Math.max(0, c - 1);
        const hi = Math.min(1, c);
        for (let i = 0; i < 2 && controller.drops.length < MAX_DROPS; i++) {
          const x = lo + Math.random() * (hi - lo);
          controller.drops.push(
            new Vector4(
              x,
              1 - (c - x),
              0.03,
              Math.sign(c - s.lastSplit) * 0.35,
            ),
          );
        }
      }
      s.lastSplit = c;
    }

    /* Reveal: start a ring, grow it, then make the new image the base. */
    const pending = controller.pendingReveal;
    if (pending) {
      controller.pendingReveal = null;
      if (s.revealing) u.uTexA.value = u.uTexB.value; // finish the previous one
      const tex = textures[pending.index];
      u.uTexB.value = tex;
      u.uAspectB.value = imageAspect(tex);
      u.uReveal.value.set(pending.x, pending.y, 0);
      s.revealIndex = pending.index;
      s.revealing = true;
      if (controller.drops.length < MAX_DROPS)
        controller.drops.push(new Vector4(pending.x, pending.y, 0.06, 1.6));
    }
    if (s.revealing) {
      u.uReveal.value.z += revealSpeed * delta;
      const maxR = Math.hypot(aspect, 1) + 0.1;
      if (u.uReveal.value.z > maxR) {
        u.uTexA.value = u.uTexB.value;
        u.uAspectA.value = u.uAspectB.value;
        u.uReveal.value.z = -1;
        s.revealing = false;
      }
    }

    /* Still water: skip the simulation until something lands. The last
     * height texture stays bound, and it's flat by now. */
    s.calm = controller.drops.length > 0 ? 0 : s.calm + delta;
    if (s.calm > CALM_AFTER && sim.cleared) {
      if (!s.readySent) {
        s.readySent = true;
        controller.onReady();
      }
      return;
    }

    /* Step the water: twice per frame so ripples travel at a lively pace. */
    const m = sim.material;
    m.uniforms.uAspect.value = aspect;
    if (!sim.cleared) {
      for (const rt of [sim.read, sim.write]) {
        gl.setRenderTarget(rt);
        gl.clear();
      }
      sim.cleared = true;
    }
    const drops = m.uniforms.uDrops.value as Vector4[];
    for (let step = 0; step < 2; step++) {
      for (let i = 0; i < MAX_DROPS; i++) {
        const d = step === 0 ? controller.drops[i] : undefined;
        if (d) drops[i].copy(d);
        else drops[i].set(0, 0, 0, 0);
      }
      m.uniforms.uState.value = sim.read.texture;
      gl.setRenderTarget(sim.write);
      gl.render(sim.scene, sim.camera);
      const swap = sim.read;
      sim.read = sim.write;
      sim.write = swap;
    }
    gl.setRenderTarget(null);
    controller.drops.length = 0;
    u.uSim.value = sim.read.texture;
    u.uSimTexel.value = sim.texel;

    if (!s.readySent) {
      s.readySent = true;
      controller.onReady();
    }
  });

  return (
    // Starts hidden; useFrame shows it once its uniforms are live.
    <mesh ref={mesh} material={material} visible={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
