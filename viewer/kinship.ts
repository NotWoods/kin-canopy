import type { Archive } from "../src/model.ts";
export function relationship(data: Archive, from: string, to: string) {
  if (from === to) return "You";
  const parents = new Map<string, Set<string>>();
  for (const f of data.families)
    for (const child of f.children) {
      const group = parents.get(child) ?? new Set();
      f.parents.forEach((p) => group.add(p));
      parents.set(child, group);
    }
  if (
    data.families.some(
      (f) => f.parents.includes(from) && f.parents.includes(to),
    )
  )
    return "Partner";
  function ancestors(id: string) {
    const found = new Map([[id, 0]]),
      queue = [id];
    for (let i = 0; i < queue.length; i++)
      for (const p of parents.get(queue[i]) ?? []) {
        if (!found.has(p)) {
          found.set(p, found.get(queue[i])! + 1);
          queue.push(p);
        }
      }
    return found;
  }
  const a = ancestors(from),
    b = ancestors(to);
  const pair = [...a]
    .filter(([id]) => b.has(id))
    .map(([id, x]) => [x, b.get(id)!])
    .sort((u, v) => u[0] + u[1] - v[0] - v[1])[0];
  if (!pair) return "Family connection";
  const [x, y] = pair;
  if (!x || !y) {
    const gen = x || y;
    return (
      "great-".repeat(Math.max(0, gen - 2)) +
      (gen > 1 ? "grand" : "") +
      (x ? "parent" : "child")
    ).replace(/^./, (s) => s.toUpperCase());
  }
  if (x === 1 && y === 1) return "Sibling";
  if (Math.min(x, y) === 1) return "Extended family";
  const degree = Math.min(x, y) - 1,
    removed = Math.abs(x - y);
  return (
    (["", "First", "Second", "Third", "Fourth"][degree] || "Degree " + degree) +
    " cousin" +
    (removed ? ", " + removed + "× removed" : "")
  );
}
