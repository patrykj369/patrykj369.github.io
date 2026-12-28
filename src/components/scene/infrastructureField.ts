import {
  cellNoise,
  isoProject,
  isoUnproject,
  type IsoPoint,
} from "../../lib/iso";

type Rgb = [number, number, number];

interface Cell {
  x: number;
  y: number;
  distance: number;
  base: number;
  accent: number;
  height: number;
  shade: number;
}

interface Packet {
  axis: "x" | "y";
  lane: number;
  position: number;
  speed: number;
  color: string;
}

export interface FieldOptions {
  /** Scene origin in canvas pixels. */
  originX: number;
  originY: number;
  /** Half of a tile width in pixels, chosen from the canvas width by default. */
  halfTile?: number;
  /** Tiles whose surroundings stay empty. */
  clearings?: IsoPoint[];
  /** Rows above this line are invisible and never created. */
  top?: number;
  /** Traffic and waves that keep the scene moving without the visitor. */
  ambient: boolean;
}

const SHADES = 24;
/** Differs from every real shade, so a new block is painted at least once. */
const NEVER_PAINTED = -2;
/** Radius of a clearing in tiles. */
const CLEARING = 3.6;
const AZURE: Rgb = [47, 140, 255];
const CYAN: Rgb = [45, 212, 191];
const PACKET_COLORS = ["#2f8cff", "#2dd4bf", "#a3ff73"];
const BUILD_SPEED = 15;
const SWEEP_PERIOD = 7;

const mix = (from: Rgb, to: Rgb, amount: number, light = 1): string => {
  const channel = (index: number) =>
    Math.round((from[index] + (to[index] - from[index]) * amount) * light);
  return `rgb(${channel(0)},${channel(1)},${channel(2)})`;
};

const buildPalette = (accent: Rgb) =>
  Array.from({ length: SHADES }, (_, index) => {
    const amount = index / (SHADES - 1);
    return {
      top: mix([15, 31, 52], accent, amount * 0.92),
      left: mix([10, 22, 39], accent, amount * 0.52, 0.92),
      right: mix([6, 14, 26], accent, amount * 0.3, 0.86),
    };
  });

const PALETTES = [buildPalette(AZURE), buildPalette(CYAN)];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Lightweight Canvas 2D scene: a field of isometric resource blocks that is
 * raised outwards from the origin, reacts to the pointer and carries traffic.
 */
export class InfrastructureField {
  private cells: Cell[] = [];
  private packets: Packet[] = [];
  private width = 0;
  private height = 0;
  private halfTile = 34;
  private ratio = 1;
  private options: FieldOptions = { originX: 0, originY: 0, ambient: false };
  private pointer: { x: number; y: number } | null = null;
  private ripples: { x: number; y: number; startedAt: number }[] = [];

  constructor(private readonly context: CanvasRenderingContext2D) {}

  resize(width: number, height: number, ratio: number, options: FieldOptions) {
    this.width = width;
    this.height = height;
    this.options = options;
    this.ratio = ratio;
    this.halfTile = options.halfTile ?? (width < 640 ? 24 : 34);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const { halfTile } = this;
    const previous = new Map(
      this.cells.map((cell) => [`${cell.x}:${cell.y}`, cell.height]),
    );
    const reach = Math.ceil((width + height * 2) / halfTile);
    this.cells = [];

    for (let depth = -reach; depth <= reach; depth += 1) {
      const screenY = options.originY + (depth * halfTile) / 2;
      if (screenY < (options.top ?? -halfTile) || screenY > height + 90) {
        continue;
      }
      for (let side = -reach; side <= reach; side += 1) {
        const screenX = options.originX + side * halfTile;
        if (
          (depth + side) % 2 !== 0 ||
          screenX < -halfTile ||
          screenX > width + halfTile
        ) {
          continue;
        }
        const x = (depth + side) / 2;
        const y = (depth - side) / 2;
        // Every fourth row and column stays empty: these are the routes.
        if (x % 4 === 0 || y % 4 === 0) {
          continue;
        }
        if (
          options.clearings?.some(
            (point) => Math.hypot(x - point.x, y - point.y) < CLEARING,
          )
        ) {
          continue;
        }
        const distance = Math.hypot(x, y);
        const noise = cellNoise(x, y);
        const district = cellNoise(Math.floor(x / 4), Math.floor(y / 4) + 9);
        this.cells.push({
          x,
          y,
          distance,
          base: 5 + noise * noise * 34 * (0.35 + district),
          accent: noise > 0.9 ? 1 : 0,
          height: previous.get(`${x}:${y}`) ?? 0,
          shade: NEVER_PAINTED,
        });
      }
    }

    const lanes = Math.max(2, Math.round(width / 300));
    this.packets = Array.from({ length: lanes * 4 }, (_, index) => ({
      axis: index % 2 === 0 ? "x" : "y",
      lane: (Math.floor(index / 2) - lanes) * 4,
      position: (cellNoise(index, 3) - 0.5) * reach,
      speed: (2.2 + cellNoise(index, 7) * 3) * (index % 3 === 0 ? -1 : 1),
      color: PACKET_COLORS[index % PACKET_COLORS.length],
    }));
  }

  setPointer(position: { x: number; y: number } | null) {
    this.pointer = position && this.toTile(position.x, position.y);
  }

  addRipple(x: number, y: number, time: number) {
    const tile = this.toTile(x, y);
    this.ripples = [...this.ripples.slice(-2), { ...tile, startedAt: time }];
  }

  /**
   * `time` is counted in seconds from the moment the build starts. Returns
   * false when every block rests and the next frame would look the same.
   */
  draw(time: number, delta: number, settle = false): boolean {
    const easing = settle ? 1 : 1 - Math.exp(-delta * 7);
    const { ambient } = this.options;
    this.ripples = this.ripples.filter((ripple) => time - ripple.startedAt < 3);

    let moving = this.ripples.length > 0;
    const dirty = { left: Infinity, top: Infinity, right: 0, bottom: 0 };

    for (const cell of this.cells) {
      const built = settle
        ? 1
        : clamp01((time * BUILD_SPEED - cell.distance) / 5);
      if (built < 1) {
        moving = true;
      }
      const { target, energy } = this.excite(cell, time, built, settle);
      const shade = built === 0 ? -1 : Math.round(energy * (SHADES - 1));
      const difference = target - cell.height;
      const isResting = Math.abs(difference) < 0.15;

      if (isResting && shade === cell.shade) {
        continue;
      }
      if (!isResting) {
        moving = true;
      }
      const previous = cell.height;
      cell.height = isResting ? target : previous + difference * easing;
      cell.shade = shade;
      this.extend(dirty, cell, Math.max(previous, cell.height));
    }

    if (settle || ambient) {
      this.paint(0, 0, this.width, this.height, settle ? 0 : delta);
      return ambient && !settle;
    }
    if (dirty.right > dirty.left) {
      // Whole device pixels, otherwise the soft clip edge would leave seams.
      const { ratio } = this;
      const left = Math.floor(dirty.left * ratio) / ratio;
      const top = Math.floor(dirty.top * ratio) / ratio;
      this.paint(
        left,
        top,
        Math.ceil(dirty.right * ratio) / ratio - left,
        Math.ceil(dirty.bottom * ratio) / ratio - top,
        0,
      );
    }
    return moving;
  }

  /** Height and glow a block is heading for at the given moment. */
  private excite(cell: Cell, time: number, built: number, settle: boolean) {
    let energy = cell.accent * 0.72;
    let lift = 0;

    // The build front overshoots before it settles.
    const front = built > 0 && built < 1 ? Math.sin(built * Math.PI) : 0;
    lift += front * 34;
    energy += front * 0.8;

    if (this.options.ambient && !settle && time > 3) {
      const sweep = ((time % SWEEP_PERIOD) - 1) * 11;
      const wave = clamp01(1 - Math.abs(cell.distance - sweep) / 2.2);
      lift += wave * 9;
      energy += wave * 0.3;
    }

    if (this.pointer) {
      const near = clamp01(
        1 - Math.hypot(cell.x - this.pointer.x, cell.y - this.pointer.y) / 4.2,
      );
      lift += near * near * 58;
      energy += near * near * 1.1;
    }

    for (const ripple of this.ripples) {
      const age = time - ripple.startedAt;
      const offset = Math.abs(
        Math.hypot(cell.x - ripple.x, cell.y - ripple.y) - age * 13,
      );
      const strength = clamp01(1 - offset / 2.4) * (1 - age / 3);
      lift += strength * 46;
      energy += strength;
    }

    return { target: cell.base * built + lift, energy: clamp01(energy) };
  }

  private place(cell: Cell) {
    const center = isoProject(cell.x, cell.y, 0, this.halfTile);
    return {
      x: this.options.originX + center.x,
      y: this.options.originY + center.y,
    };
  }

  private extend(
    area: { left: number; top: number; right: number; bottom: number },
    cell: Cell,
    height: number,
  ) {
    const { x, y } = this.place(cell);
    const { halfTile } = this;
    area.left = Math.min(area.left, Math.floor(x - halfTile));
    area.right = Math.max(area.right, Math.ceil(x + halfTile));
    area.top = Math.min(area.top, Math.floor(y - height - halfTile / 2));
    area.bottom = Math.max(area.bottom, Math.ceil(y + halfTile / 2));
  }

  /** Repaints one rectangle, from the rear blocks to the front ones. */
  private paint(
    left: number,
    top: number,
    width: number,
    height: number,
    delta: number,
  ) {
    const { context, halfTile } = this;
    const packets =
      this.options.ambient && delta > 0 ? this.movePackets(delta) : [];
    let packetIndex = 0;

    context.save();
    context.beginPath();
    context.rect(left, top, width, height);
    context.clip();
    context.clearRect(left, top, width, height);

    for (const cell of this.cells) {
      const depth = cell.x + cell.y;
      while (
        packetIndex < packets.length &&
        packets[packetIndex].depth <= depth
      ) {
        this.drawPacket(packets[packetIndex].packet);
        packetIndex += 1;
      }
      if (cell.shade < 0) {
        continue;
      }
      const { x, y } = this.place(cell);
      if (
        x + halfTile > left &&
        x - halfTile < left + width &&
        y + halfTile / 2 > top &&
        y - cell.height - halfTile / 2 < top + height
      ) {
        this.drawBlock(cell, x, y);
      }
    }
    context.restore();
  }

  private toTile(x: number, y: number) {
    return isoUnproject(
      x - this.options.originX,
      y - this.options.originY,
      this.halfTile,
    );
  }

  private movePackets(delta: number) {
    const limit = (this.width + this.height) / this.halfTile;
    return this.packets
      .map((packet) => {
        packet.position += packet.speed * delta;
        if (Math.abs(packet.position) > limit) {
          packet.position = -Math.sign(packet.speed) * limit;
        }
        return { packet, depth: packet.lane + packet.position };
      })
      .sort((a, b) => a.depth - b.depth);
  }

  private drawPacket({ axis, lane, position, speed, color }: Packet) {
    const { context, halfTile, options } = this;
    const tail = position - Math.sign(speed) * 1.7;
    const head =
      axis === "x"
        ? isoProject(position, lane, 0, halfTile)
        : isoProject(lane, position, 0, halfTile);
    const end =
      axis === "x"
        ? isoProject(tail, lane, 0, halfTile)
        : isoProject(lane, tail, 0, halfTile);

    context.strokeStyle = color;
    context.lineCap = "round";
    context.lineWidth = 2;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.moveTo(options.originX + end.x, options.originY + end.y);
    context.lineTo(options.originX + head.x, options.originY + head.y);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.beginPath();
    context.arc(
      options.originX + head.x,
      options.originY + head.y,
      2.4,
      0,
      Math.PI * 2,
    );
    context.fill();
  }

  private drawBlock(cell: Cell, x: number, y: number) {
    const { context, halfTile } = this;
    const w = halfTile * 0.8;
    const h = w / 2;
    const top = y - cell.height;
    const palette = PALETTES[(cell.x + cell.y) % 3 === 0 ? 1 : 0];
    const shade = palette[cell.shade];

    context.fillStyle = shade.left;
    context.beginPath();
    context.moveTo(x - w, top);
    context.lineTo(x, top + h);
    context.lineTo(x, y + h);
    context.lineTo(x - w, y);
    context.fill();

    context.fillStyle = shade.right;
    context.beginPath();
    context.moveTo(x + w, top);
    context.lineTo(x, top + h);
    context.lineTo(x, y + h);
    context.lineTo(x + w, y);
    context.fill();

    context.fillStyle = shade.top;
    context.beginPath();
    context.moveTo(x, top - h);
    context.lineTo(x + w, top);
    context.lineTo(x, top + h);
    context.lineTo(x - w, top);
    context.fill();
  }
}
