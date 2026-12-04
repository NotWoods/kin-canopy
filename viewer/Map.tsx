import React, { useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import world from "world-atlas/countries-110m.json";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { Site } from "../src/model.ts";
const topo = world as unknown as Topology<{ countries: GeometryCollection }>;
const land = feature(topo, topo.objects.countries);
export function FamilyMap({
  data,
  onSelect,
}: {
  data: Site;
  onSelect: (id: string) => void;
}) {
  const groups = new Map<string, Site["people"]>();
  for (const p of data.people) {
    if (!p.city) continue;
    const group = groups.get(p.city) ?? [];
    group.push(p);
    groups.set(p.city, group);
  }
  const [city, setCity] = useState([...groups.keys()][0] || "");
  const points = [...groups.keys()].filter((k) =>
    Object.hasOwn(data.cities, k),
  );
  const proj = geoMercator();
  if (
    points.length > 1 &&
    new Set(points.map((k) => String(data.cities[k]))).size > 1
  ) {
    proj.fitExtent(
      [
        [95, 60],
        [505, 250],
      ],
      { type: "MultiPoint", coordinates: points.map((k) => data.cities[k]) },
    );
  } else if (points.length)
    proj.center(data.cities[points[0]]).translate([300, 150]).scale(1600);
  const path = geoPath(proj);
  return (
    <section className="mapPanel">
      {points.length > 0 && (
        <svg
          viewBox="0 0 600 310"
          aria-label="Residence locations"
          className="map"
        >
          {land.features.map((f, i) => (
            <path
              key={i}
              d={path(f) || ""}
              fill="#d6e8d8"
              stroke="#8db9ab"
              strokeWidth="1"
            />
          ))}
          {points.map((k) => {
            const [x, y] = proj(data.cities[k])!;
            return (
              <g
                key={k}
                onClick={() => setCity(k)}
                role="button"
                aria-label={k}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter") setCity(k);
                }}
                transform={`translate(${x} ${y})`}
              >
                <circle
                  r="12"
                  fill={city === k ? "#f1ca66" : "#1b4651"}
                  stroke="#173e47"
                  strokeWidth="3"
                />
                <text y="-17">{k.split(",")[0]}</text>
              </g>
            );
          })}
        </svg>
      )}
      {groups.size > 0 ? (
        <>
          <label>
            Residence{" "}
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {[...groups.keys()].sort().map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <div className="list">
            {groups.get(city)?.map((p) => (
              <button onClick={() => onSelect(p.id)} key={p.id}>
                {p.name} →
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>No residence places recorded.</p>
      )}
    </section>
  );
}
