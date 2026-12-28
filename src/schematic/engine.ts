import {
  clamp,
  flight,
  lerp,
  matrixOf,
  project,
  radians,
  smoothstep,
  type Camera,
  type Frame,
} from "./camera";
import { blendLooks, settled } from "./look";
import { groupAt, render, solidAt } from "./render";
import {
  initialSelection,
  poseOf,
  type Pose,
  type Selection,
  type StepId,
} from "./steps";
import { ROW_WIDTH, type GroupId, type World } from "./world";

const HEADER = 76;
const REVEAL_MS = 2100;
/** Camera drift across a step, so the drawing answers every scroll. */
const DRIFT = radians(5);
const PARALLAX = radians(3.2);

interface StepBox {
  id: StepId;
  top: number;
  bottom: number;
  band: boolean;
  /** Right edge of the text column or height of the text band. */
  text: number;
}

interface EngineOptions {
  canvas: HTMLCanvasElement;
  /** Name lettered on the ground, a real heading moved by the camera. */
  name: HTMLElement;
  world: World;
  reducedMotion: boolean;
  onFrame: (camera: Camera, width: number, height: number) => void;
  /** Weights of the two text layouts and the height of the text band. */
  onLayout: (layout: {
    side: number;
    band: number;
    bandHeight: number;
    start: number;
  }) => void;
  onPickPart: (id: string) => void;
  onPickGroup: (group: GroupId) => void;
}

/**
 * Moves the camera with the page scroll. Frames are drawn only while something
 * changes, a page at rest costs nothing.
 */
export class SchematicEngine {
  private readonly options: EngineOptions;
  private readonly context: CanvasRenderingContext2D | null;
  private world: World;
  private selection: Selection = initialSelection;
  private course: string | null = null;
  private steps: StepBox[] = [];
  private width = 0;
  private height = 0;
  private ratio = 1;
  private nameSize = { width: 1, height: 1 };

  private pose: Pose | null = null;
  private scroll = 0;
  private lastScroll = 0;
  private pointer = { x: 0, y: 0 };
  private tilt = { x: 0, y: 0 };
  private jump: { from: Pose; start: number; duration: number } | null = null;
  private revealStart: number | null = null;
  private reveal = 1;
  private frame = 0;
  private lastTime = 0;
  private readonly cleanup: (() => void)[] = [];

  constructor(options: EngineOptions) {
    this.options = options;
    this.world = options.world;
    this.context = options.canvas.getContext("2d");
    this.scroll = this.lastScroll = window.scrollY;

    this.measure();
    if (!options.reducedMotion && window.scrollY < 40) {
      this.reveal = 0;
      this.revealStart = performance.now();
    }

    const listen = (
      target: EventTarget,
      type: string,
      handler: (event: never) => void,
    ) => {
      target.addEventListener(type, handler as EventListener, {
        passive: true,
      });
      this.cleanup.push(() =>
        target.removeEventListener(type, handler as EventListener),
      );
    };
    listen(window, "scroll", this.handleScroll);
    listen(window, "resize", this.handleResize);
    listen(window, "pointermove", this.handlePointer);
    listen(options.canvas, "click", this.handleClick);
    const observer = new ResizeObserver(this.handleResize);
    observer.observe(document.body);
    this.cleanup.push(() => observer.disconnect());
    void document.fonts?.ready.then(this.handleResize);

    this.request();
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.cleanup.forEach((run) => run());
    this.options.name.removeAttribute("style");
  }

  setWorld(world: World) {
    this.world = world;
    this.handleResize();
  }

  setSelection(selection: Selection) {
    if (selection === this.selection) return;
    this.selection = selection;
    this.fly();
  }

  setCourse(course: string | null) {
    if (course === this.course) return;
    this.course = course;
    this.fly();
  }

  private readonly handleResize = () => {
    this.measure();
    this.request();
  };

  private readonly handleScroll = () => {
    const next = window.scrollY;
    // Following a link crosses many steps at once: fly there directly.
    if (Math.abs(next - this.lastScroll) > this.height * 1.6) {
      this.scroll = next;
      this.fly();
    }
    this.lastScroll = next;
    this.request();
  };

  private readonly handlePointer = (event: PointerEvent) => {
    if (event.pointerType !== "mouse" || this.options.reducedMotion) return;
    this.pointer = {
      x: (event.clientX / this.width) * 2 - 1,
      y: (event.clientY / this.height) * 2 - 1,
    };
    if (event.target === this.options.canvas) {
      this.options.canvas.style.cursor = this.targetAt(event) ? "pointer" : "";
    }
    this.request();
  };

  private readonly handleClick = (event: MouseEvent) => {
    const target = this.targetAt(event);
    if (target?.part) this.options.onPickPart(target.part);
    else if (target?.group) this.options.onPickGroup(target.group);
  };

  private targetAt({ clientX, clientY }: MouseEvent) {
    if (!this.pose) return undefined;
    const scene = { world: this.world, ...this.pose };
    const step = this.currentStep();
    const solid = solidAt(scene, clientX, clientY);
    if (solid && step.endsWith("-parts") && step.startsWith(solid.group)) {
      return { part: solid.id };
    }
    const group = solid?.group ?? groupAt(scene, clientX, clientY);
    return group && group !== step ? { group } : undefined;
  }

  private currentStep(): StepId {
    const centre = window.scrollY + this.height / 2;
    return (
      this.steps.find(({ bottom }) => centre < bottom)?.id ??
      this.steps[this.steps.length - 1].id
    );
  }

  private measure() {
    const { canvas, name } = this.options;
    this.width = document.documentElement.clientWidth;
    this.height = window.innerHeight;
    this.ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = [this.width * this.ratio, this.height * this.ratio].map(
      Math.round,
    );
    if (canvas.width !== pixels[0] || canvas.height !== pixels[1]) {
      [canvas.width, canvas.height] = pixels;
    }
    this.nameSize = { width: name.offsetWidth, height: name.offsetHeight };
    this.steps = [...document.querySelectorAll<HTMLElement>("[data-step]")].map(
      (element) => {
        const box = element.getBoundingClientRect();
        const text = element.querySelector<HTMLElement>("[data-step-text]");
        const band = element.dataset.layout === "band";
        return {
          id: element.dataset.step as StepId,
          top: box.top + window.scrollY,
          bottom: box.bottom + window.scrollY,
          band,
          text: band
            ? (text?.offsetHeight ?? 0)
            : (text?.getBoundingClientRect().right ?? 0),
        };
      },
    );
  }

  private request = () => {
    if (!this.frame) {
      this.lastTime = 0;
      this.frame = requestAnimationFrame(this.tick);
    }
  };

  /** Starts a flight from what is on the screen now to where it should be. */
  private fly() {
    if (this.pose && !this.options.reducedMotion) {
      this.jump = { from: this.pose, start: performance.now(), duration: 0 };
    }
    this.request();
  }

  private poseAtStep(index: number, centre: number): Pose {
    const step = this.steps[index];
    const frame: Frame = step.band
      ? {
          left: 40,
          right: this.width - 40,
          top: HEADER + 8,
          bottom: this.height - step.text - 28,
        }
      : {
          left: step.text + (step.id === "contact" ? 130 : 56),
          right: this.width - 56,
          top: HEADER + 20,
          bottom: this.height - 72,
        };
    const pose = poseOf(step.id, {
      world: this.world,
      selection: this.selection,
      course: this.course,
      frame,
    });
    if (this.options.reducedMotion || step.id === "home") return pose;
    const local = clamp((centre - step.top) / (step.bottom - step.top));
    return {
      ...pose,
      camera: { ...pose.camera, yaw: pose.camera.yaw + (local - 0.5) * DRIFT },
    };
  }

  private poseAtScroll(): Pose {
    const centre = this.scroll + this.height / 2;
    const last = this.steps.length - 1;
    let index = this.steps.findIndex(({ bottom }) => centre < bottom);
    if (index < 0) index = last;
    if (this.options.reducedMotion) return this.poseAtStep(index, centre);

    // Travel happens around the border between two steps.
    const reach = this.height * 0.46;
    const { top, bottom } = this.steps[index];
    if (index < last && bottom - centre < reach) {
      return this.between(index, (centre - bottom) / reach, centre);
    }
    if (index > 0 && centre - top < reach) {
      return this.between(index - 1, (centre - top) / reach, centre);
    }
    return this.poseAtStep(index, centre);
  }

  private between(index: number, offset: number, centre: number): Pose {
    const t = smoothstep((offset + 1) / 2);
    const from = this.poseAtStep(index, centre);
    const to = this.poseAtStep(index + 1, centre);
    return {
      camera: flight(from.camera, to.camera, this.width).at(t),
      look: blendLooks(from.look, to.look, t),
    };
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    if (this.steps.length === 0) return;
    const elapsed = this.lastTime ? Math.min(now - this.lastTime, 64) : 16;
    this.lastTime = now;
    let moving = false;

    // A short lag turns wheel steps into one continuous movement.
    const target = window.scrollY;
    if (this.options.reducedMotion || Math.abs(target - this.scroll) < 0.4) {
      this.scroll = target;
    } else {
      this.scroll = lerp(this.scroll, target, 1 - Math.exp(-elapsed / 85));
      moving = true;
    }
    (["x", "y"] as const).forEach((axis) => {
      const distance = this.pointer[axis] - this.tilt[axis];
      if (Math.abs(distance) < 0.004) return;
      this.tilt[axis] += distance * (1 - Math.exp(-elapsed / 220));
      moving = true;
    });
    if (this.revealStart !== null) {
      this.reveal = clamp((now - this.revealStart) / REVEAL_MS);
      if (this.reveal >= 1) this.revealStart = null;
      moving = true;
    }

    let pose = this.poseAtScroll();
    if (this.reveal < 1) {
      // The visit starts with a flat plan that rises into a model.
      const flat = radians(90);
      const rise = smoothstep((this.reveal - 0.35) / 0.65);
      pose = {
        ...pose,
        camera: {
          ...pose.camera,
          pitch: lerp(flat, pose.camera.pitch, rise),
        },
      };
    }
    if (this.jump) {
      const path = flight(this.jump.from.camera, pose.camera, this.width);
      this.jump.duration ||= clamp(path.length * 420, 450, 1500);
      const t = (now - this.jump.start) / this.jump.duration;
      if (t >= 1) {
        this.jump = null;
      } else {
        const eased = smoothstep(t);
        pose = {
          camera: path.at(eased),
          look: blendLooks(this.jump.from.look, pose.look, eased),
        };
      }
      moving = true;
    }
    this.pose = pose;

    const camera = {
      ...pose.camera,
      yaw: pose.camera.yaw + this.tilt.x * PARALLAX,
      pitch: clamp(
        pose.camera.pitch - this.tilt.y * PARALLAX * 0.6 * this.reveal,
        0.2,
        radians(90),
      ),
    };
    if (this.context) {
      render(this.context, this.ratio, {
        world: this.world,
        camera,
        look: pose.look,
        width: this.width,
        height: this.height,
        reveal: this.reveal,
      });
    }
    this.placeName(camera);
    this.placeScrims();
    this.options.onFrame(camera, this.width, this.height);

    if (moving) this.frame = requestAnimationFrame(this.tick);
  };

  private placeName(camera: Camera) {
    const { name } = this.options;
    const m = matrixOf(camera);
    const k = ROW_WIDTH / this.nameSize.width;
    const tall = this.nameSize.height * k;
    const [x, y] = project(m, 0, 17 - tall);
    const [, end] = project(m, ROW_WIDTH, 17);
    const near = settled(this.pose?.look.name);
    const hidden = near <= 0 || end < -80 || y > this.height * 2;
    name.style.visibility = hidden ? "hidden" : "visible";
    if (hidden) return;
    name.style.opacity = String(near * smoothstep(this.reveal * 3));
    name.style.transform = `matrix(${m.a * k},${m.b * k},${m.c * k},${m.d * k},${x},${y})`;
  }

  /** The drawing fades behind text, more to the side or more at the bottom. */
  private placeScrims() {
    const centre = this.scroll + this.height / 2;
    const reach = this.height * 0.5;
    let side = 0;
    let total = 0;
    let band = 0;
    let bandHeight = 0;
    this.steps.forEach((step) => {
      const inside = Math.min(centre - step.top, step.bottom - centre);
      const weight = clamp((inside + reach * 0.5) / reach);
      if (step.band) {
        bandHeight += step.text * weight;
        total += weight;
        band = Math.max(band, weight);
      } // Two neighbours share the column, so their weights add up.
      else side = clamp(side + weight);
    });
    this.options.onLayout({
      side,
      band,
      bandHeight: total > 0 ? bandHeight / total : 0,
      start: clamp((this.steps[0].bottom - centre) / reach),
    });
  }
}
