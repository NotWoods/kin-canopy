import ELK from "elkjs/lib/elk.bundled.js";
import type { ElkNode } from "elkjs/lib/elk-api";
import type { Archive, Diagram } from "./model.ts";
import { canopyNodeWidth } from "./model.ts";
export async function layout(archive: Archive): Promise<Diagram> {
  const nodes = archive.people.map((p) => ({
    id: "p:" + p.id,
    width: canopyNodeWidth(p),
    height: 100,
  }));
  const edges: { id: string; sources: string[]; targets: string[] }[] = [];
  function connect(a: string, b: string) {
    edges.push({ id: "e" + edges.length, sources: [a], targets: [b] });
  }
  for (const [i, family] of archive.families.entries()) {
    if (
      !family.parents.length ||
      family.parents.length + family.children.length < 2
    )
      continue;
    const junction = "f:" + i;
    nodes.push({ id: junction, width: 2, height: 2 });
    for (const id of family.parents) connect("p:" + id, junction);
    for (const id of family.children) connect(junction, "p:" + id);
  }
  const graph: ElkNode = await new ELK().layout({
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": "DOWN",
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.spacing.nodeNode": "6",
      "elk.layered.spacing.nodeNodeBetweenLayers": "24",
      "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
      "elk.spacing.componentComponent": "55",
    },
    children: nodes,
    edges,
  });
  const positions = Object.fromEntries(
    graph
      .children!.filter((n) => n.id.startsWith("p:"))
      .map((n) => [n.id.slice(2), { x: n.x! + n.width! / 2, y: n.y! + 50 }]),
  );
  const paths = (graph.edges ?? []).flatMap((e) =>
    (e.sections ?? []).map((s) =>
      [s.startPoint, ...(s.bendPoints ?? []), s.endPoint]
        .map((p, i) => (i ? "L" : "M") + p.x + " " + p.y)
        .join(" "),
    ),
  );
  return { positions, paths, width: graph.width!, height: graph.height! };
}
