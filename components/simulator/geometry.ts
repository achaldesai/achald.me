import { TRACKS, type NodeName, type TrackName } from "@/lib/simulator";

type Point = readonly [x: number, y: number];

export type BoardLayout = {
  width: number;
  height: number;
  nodes: Record<NodeName, Point>;
  /** Points a leg passes through between its two nodes, keyed "from>to". */
  bends: Record<string, Point[]>;
  stroke: number;
  station: { width: number; height: number };
  token: { width: number; height: number };
  /** Signal head centres. */
  signals: { feed: Point; risk: Point; broker: Point };
  labels: Record<
    Exclude<NodeName, "gate">,
    { name: Point; value: Point; anchor: "start" | "middle" | "end" }
  >;
};

export const WIDE: BoardLayout = {
  width: 1120,
  height: 264,
  nodes: {
    feed: [52, 92],
    strategy: [300, 92],
    risk: [536, 92],
    gate: [780, 92],
    broker: [872, 92],
    ledger: [1068, 92],
    stop: [424, 200],
  },
  bends: {
    "feed>stop": [[112, 92], [220, 200]],
    "stop>gate": [[630, 200], [738, 92]],
  },
  stroke: 9,
  station: { width: 40, height: 22 },
  token: { width: 74, height: 26 },
  signals: { feed: [196, 56], risk: [628, 56], broker: [780, 56] },
  labels: {
    feed: { name: [32, 54], value: [32, 132], anchor: "start" },
    strategy: { name: [300, 54], value: [300, 132], anchor: "middle" },
    risk: { name: [536, 54], value: [536, 132], anchor: "middle" },
    broker: { name: [872, 54], value: [872, 132], anchor: "middle" },
    ledger: { name: [1088, 54], value: [1088, 132], anchor: "end" },
    stop: { name: [424, 174], value: [424, 238], anchor: "middle" },
  },
};

export const TALL: BoardLayout = {
  width: 350,
  height: 470,
  nodes: {
    feed: [44, 32],
    strategy: [44, 142],
    risk: [44, 232],
    gate: [44, 336],
    broker: [44, 378],
    ledger: [44, 442],
    stop: [222, 196],
  },
  bends: {
    "feed>stop": [[44, 64], [64, 84], [202, 84], [222, 104]],
    "stop>gate": [[222, 272], [202, 292], [64, 292], [44, 312]],
  },
  stroke: 8,
  station: { width: 26, height: 22 },
  token: { width: 66, height: 24 },
  signals: { feed: [14, 108], risk: [14, 264], broker: [14, 336] },
  labels: {
    feed: { name: [72, 28], value: [72, 48], anchor: "start" },
    strategy: { name: [72, 138], value: [72, 158], anchor: "start" },
    risk: { name: [72, 228], value: [72, 248], anchor: "start" },
    broker: { name: [72, 374], value: [72, 394], anchor: "start" },
    ledger: { name: [72, 438], value: [72, 458], anchor: "start" },
    stop: { name: [246, 192], value: [246, 212], anchor: "start" },
  },
};

export function legPoints(layout: BoardLayout, from: NodeName, to: NodeName): Point[] {
  return [layout.nodes[from], ...(layout.bends[`${from}>${to}`] ?? []), layout.nodes[to]];
}

export const toPath = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

/** Where a token at `position` (see TRACKS) sits on the board. */
export function pointAt(layout: BoardLayout, track: TrackName, position: number): Point {
  const nodes = TRACKS[track];
  const leg = Math.min(Math.floor(position), nodes.length - 2);
  const points = legPoints(layout, nodes[leg], nodes[leg + 1]);
  const lengths = points
    .slice(1)
    .map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = Math.min(1, position - leg) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i] || i === lengths.length - 1) {
      const t = lengths[i] ? Math.min(1, left / lengths[i]) : 0;
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    }
    left -= lengths[i];
  }
  return points[points.length - 1];
}
