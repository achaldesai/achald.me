"use client";

import { useEffect, useRef } from "react";
import { RULES, type NodeName, type Snapshot, type Token } from "@/lib/simulator";
import { cn } from "@/lib/utils";
import { legPoints, pointAt, toPath, type BoardLayout } from "./geometry";

const ORDER_SLOTS = 8;
const PRICE_SLOTS = 8;

const rupees = (n: number, digits = 0) =>
  `₹${n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

type Readout = { name: string; value: string; bad?: boolean };

/** What each station shows. Also listed as text for screen readers. */
export function getReadouts(snapshot: Snapshot): Record<Exclude<NodeName, "gate">, Readout> {
  const { feedUp, brokerUp, tradingOn, limitHit } = snapshot;
  return {
    feed: {
      name: "Price feed",
      value: feedUp ? rupees(snapshot.price, 2) : `Silent for ${snapshot.secondsSincePrice}s`,
      bad: !feedUp,
    },
    strategy: {
      name: "Strategy",
      value: !tradingOn ? "Stopped" : brokerUp ? "Trading" : "Waiting for broker",
      bad: !tradingOn || !brokerUp,
    },
    risk: {
      name: "Risk check",
      value: limitHit
        ? "Blocking orders"
        : `${rupees(snapshot.lossToday)} of ${rupees(RULES.maxDailyLoss)} lost today`,
      bad: limitHit,
    },
    broker: { name: "Broker", value: brokerUp ? "Connected" : "Disconnected", bad: !brokerUp },
    ledger: { name: "Ledger", value: `${snapshot.shares} shares held` },
    stop: {
      name: "Stop-loss",
      value: snapshot.stopPrice === null ? "Nothing to protect" : `Sells at ${rupees(snapshot.stopPrice)}`,
    },
  };
}

/**
 * The signalling board. React draws the track, signals and readouts. Moving
 * tokens live in a fixed pool of SVG nodes that the frame callback positions
 * directly, so movement never re-renders anything.
 */
export function Board({
  layout,
  snapshot,
  onFrame,
  className,
}: {
  layout: BoardLayout;
  snapshot: Snapshot;
  /** Registers a callback to run after every simulation step. */
  onFrame: (draw: (tokens: Token[]) => void) => () => void;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const ordersRef = useRef<SVGGElement>(null);
  const pricesRef = useRef<SVGGElement>(null);

  useEffect(() => {
    return onFrame((tokens) => {
      const orders = ordersRef.current;
      const prices = pricesRef.current;
      // Only one of the two layouts is visible at a time.
      if (!orders || !prices || !svgRef.current?.getClientRects().length) return;
      place(prices, tokens.filter((t) => t.kind === "price"), layout);
      place(orders, tokens.filter((t) => t.kind !== "price"), layout);
    });
  }, [layout, onFrame]);

  const { feedUp, brokerUp, tradingOn, limitHit } = snapshot;
  const readouts = getReadouts(snapshot);
  const segments: { from: NodeName; to: NodeName; on: boolean }[] = [
    { from: "feed", to: "strategy", on: feedUp && tradingOn },
    { from: "strategy", to: "risk", on: tradingOn && brokerUp },
    { from: "risk", to: "gate", on: tradingOn && brokerUp && !limitHit },
    { from: "feed", to: "stop", on: feedUp },
    { from: "stop", to: "gate", on: feedUp },
    { from: "gate", to: "broker", on: brokerUp },
    { from: "broker", to: "ledger", on: brokerUp },
  ];
  // Lit track is drawn last so it stays whole where two segments meet.
  segments.sort((a, b) => Number(a.on) - Number(b.on));

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className={cn("type-board block h-auto w-full select-none", className)}
      role="img"
      aria-label="Order path: price feed, strategy, risk check, broker, ledger. A second track runs from the price feed through the stop-loss to the broker, because the risk check never blocks a stop-loss."
    >
      {segments.map(({ from, to, on }) => (
        <path
          key={`${from}${to}`}
          d={toPath(legPoints(layout, from, to))}
          fill="none"
          stroke={on ? "var(--track)" : "var(--track-off)"}
          strokeWidth={layout.stroke}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="transition-[stroke] duration-300"
        />
      ))}

      <g ref={pricesRef}>
        {Array.from({ length: PRICE_SLOTS }, (_, i) => (
          <circle key={i} r={layout.stroke * 0.95} fill="var(--panel)" stroke="var(--track)" strokeWidth={3} visibility="hidden" />
        ))}
      </g>

      {(Object.keys(layout.labels) as (keyof typeof layout.labels)[]).map((node) => {
        const [x, y] = layout.nodes[node];
        const label = layout.labels[node];
        const { name, value, bad } = readouts[node];
        return (
          <g key={node}>
            <rect
              x={x - layout.station.width / 2}
              y={y - layout.station.height / 2}
              width={layout.station.width}
              height={layout.station.height}
              rx={3}
              fill="var(--panel)"
              stroke="var(--track)"
              strokeWidth={4}
            />
            <text x={label.name[0]} y={label.name[1]} textAnchor={label.anchor} fontSize={17} fontWeight={650} fill="var(--foreground)">
              {name}
            </text>
            <text
              x={label.value[0]}
              y={label.value[1]}
              textAnchor={label.anchor}
              fontSize={15.5}
              fontWeight={bad ? 600 : 400}
              fill={bad ? "var(--stop)" : "var(--muted-foreground)"}
            >
              {value}
            </text>
          </g>
        );
      })}

      <Signal at={layout.signals.feed} clear={tradingOn} />
      <Signal at={layout.signals.risk} clear={!limitHit} />
      <Signal at={layout.signals.broker} clear={brokerUp} />

      <g ref={ordersRef}>
        {Array.from({ length: ORDER_SLOTS }, (_, i) => (
          <g key={i} visibility="hidden">
            <rect
              x={-layout.token.width / 2}
              y={-layout.token.height / 2}
              width={layout.token.width}
              height={layout.token.height}
              rx={4}
              stroke="var(--panel)"
              strokeWidth={3}
            />
            <text textAnchor="middle" dominantBaseline="central" y={1} fontSize={14.5} fontWeight={700} fill="var(--panel)" />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Two lamps, red above green, so position tells you the state as well as colour. */
function Signal({ at: [x, y], clear }: { at: readonly [number, number]; clear: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-9} y={-18} width={18} height={36} rx={9} fill="var(--background)" stroke="var(--track)" strokeWidth={2} />
      <circle cy={-8.5} r={5.5} fill={clear ? "var(--lamp-off)" : "var(--stop)"} />
      <circle cy={8.5} r={5.5} fill={clear ? "var(--clear)" : "var(--lamp-off)"} />
    </g>
  );
}

function place(pool: SVGGElement, tokens: Token[], layout: BoardLayout) {
  for (let i = 0; i < pool.children.length; i++) {
    const node = pool.children[i] as SVGElement;
    const token = tokens[i];
    if (!token) {
      node.setAttribute("visibility", "hidden");
      continue;
    }
    const [x, y] = pointAt(layout, token.track, token.position);
    node.setAttribute("visibility", "visible");
    node.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
    if (token.kind === "price") continue;

    const rejected = token.fade !== null;
    node.setAttribute("opacity", rejected ? String(Math.min(1, token.fade! * 2)) : "1");
    const [box, text] = node.children;
    box.setAttribute(
      "fill",
      rejected ? "var(--stop)" : token.kind === "stop-loss" ? "var(--caution)" : "var(--track)",
    );
    const onLight = token.kind === "stop-loss" && !rejected;
    text.setAttribute("fill", onLight ? "var(--primary-foreground)" : "var(--panel)");
    const label = rejected ? "Stopped" : `${token.side === "BUY" ? "Buy" : "Sell"} ${token.quantity}`;
    if (text.textContent !== label) text.textContent = label;
  }
}
