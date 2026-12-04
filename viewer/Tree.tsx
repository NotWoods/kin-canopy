import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { select } from "d3-selection";
import { zoom, zoomIdentity, type ZoomBehavior } from "d3-zoom";
import type { Site } from "../src/model.ts";
export function Tree({
  data,
  selected,
  focus,
  onSelect,
}: {
  data: Site;
  selected: string;
  focus: number;
  onSelect: (id: string) => void;
}) {
  const svg = useRef<SVGSVGElement>(null),
    behavior = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [view, setView] = useState(zoomIdentity);
  const { diagram } = data;
  function fit() {
    const el = svg.current,
      b = behavior.current;
    if (!el || !b) return;
    const w = el.clientWidth,
      h = el.clientHeight;
    const k = Math.min(
      (w - 30) / diagram.width,
      (h - 52) / diagram.height,
      1.55,
    );
    select(el).call(
      b.transform,
      zoomIdentity
        .translate((w - diagram.width * k) / 2, (h - diagram.height * k) / 2)
        .scale(k),
    );
  }
  function scale(factor: number) {
    if (svg.current && behavior.current)
      select(svg.current).call(behavior.current.scaleBy, factor);
  }
  useLayoutEffect(() => {
    const el = svg.current!;
    const b = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.003, 5])
      .clickDistance(5)
      .on("zoom", (e) => setView(e.transform));
    behavior.current = b;
    select(el).call(b);
    let previousWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (previousWidth !== el.clientWidth) {
        previousWidth = el.clientWidth;
        fit();
      }
    });
    observer.observe(el);
    fit();
    return () => {
      observer.disconnect();
      select(el).on(".zoom", null);
    };
  }, [diagram]);
  useEffect(() => {
    if (!selected || !focus || !svg.current || !behavior.current) return;
    const el = svg.current,
      p = diagram.positions[selected];
    if (p)
      select(el).call(
        behavior.current.transform,
        zoomIdentity
          .translate(
            el.clientWidth / 2 - p.x * 1.8,
            el.clientHeight / 2 - p.y * 1.8,
          )
          .scale(1.8),
      );
  }, [selected, focus, diagram]);
  const level = view.k < 0.6 ? "overview" : view.k < 1.3 ? "family" : "detail";
  return (
    <section className="canvas">
      <div className="tools">
        <button onClick={fit}>Fit tree</button>
        <button aria-label="Zoom out" onClick={() => scale(0.72)}>
          −
        </button>
        <button aria-label="Zoom in" onClick={() => scale(1.4)}>
          +
        </button>
      </div>
      <svg
        ref={svg}
        className="canopy"
        tabIndex={0}
        aria-label="Family canopy. Arrow keys pan, plus and minus zoom, zero fits the tree."
        onKeyDown={(e) => {
          if (e.key === "+" || e.key === "=") scale(1.4);
          else if (e.key === "-") scale(0.72);
          else if (e.key === "0") fit();
          else if (
            ["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(
              e.key,
            ) &&
            behavior.current
          ) {
            select(svg.current!).call(
              behavior.current.translateBy,
              ({ ArrowLeft: 50, ArrowRight: -50 }[e.key] ?? 0) / view.k,
              ({ ArrowUp: 50, ArrowDown: -50 }[e.key] ?? 0) / view.k,
            );
          } else return;
          e.preventDefault();
        }}
      >
        <defs>
          <clipPath id="avatar">
            <circle r="24" />
          </clipPath>
        </defs>
        <g transform={view.toString()}>
          {diagram.paths.map((d, i) => (
            <path key={i} d={d} fill="none" stroke="#529079" strokeWidth={2} />
          ))}
          {data.people.map((p, i) => {
            const loc = diagram.positions[p.id],
              active = p.id === selected;
            return (
              <g
                className="person"
                key={p.id}
                role="button"
                aria-label={p.name}
                tabIndex={0}
                onClick={() => onSelect(p.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(p.id);
                  }
                }}
                transform={`translate(${loc.x} ${loc.y})`}
              >
                <title>{p.name}</title>
                <rect
                  x="-38"
                  y="-50"
                  width="76"
                  height="100"
                  fill="transparent"
                />
                <path
                  d="M0 -50V-24 M0 24V50"
                  stroke="#529079"
                  strokeWidth="2"
                />
                <circle
                  r={active ? 28 : 25}
                  fill={active ? "#f2cc66" : "white"}
                />
                <circle r="24" fill={i % 2 ? "#c7e0eb" : "#cde6d8"} />
                {p.photo ? (
                  <image
                    href={p.photo}
                    x="-24"
                    y="-24"
                    width="48"
                    height="48"
                    clipPath="url(#avatar)"
                  />
                ) : (
                  <text className="initial" y="7">
                    {p.initials}
                  </text>
                )}
                {(level !== "overview" || active || i < 2) && (
                  <text
                    className="label"
                    y="38"
                    textLength={
                      (level === "detail" ? p.name : p.given).length > 12
                        ? 74
                        : undefined
                    }
                    lengthAdjust="spacingAndGlyphs"
                  >
                    {level === "detail" ? p.name : p.given.split(" ")[0]}
                  </text>
                )}
                {level === "detail" && (p.birth || p.death) && (
                  <text className="dates" y="50">
                    {[p.birth, p.death].filter(Boolean).join(" – ")}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </section>
  );
}
