import type { Archive, Person, Family } from "./model.ts";
interface Entry {
  tag: string;
  id: string;
  value: string;
  children: Entry[];
}
const fields = (e: Entry, tag: string) =>
  e.children.filter((c) => c.tag === tag);
const field = (e: Entry | undefined, tag: string) =>
  e?.children.find((c) => c.tag === tag);
const value = (e: Entry | undefined, tag: string) => field(e, tag)?.value || "";
const ref = (s: string) => s.replace(/^@|@$/g, "");
export function parseGedcom(input: string): Archive {
  const records: Entry[] = [],
    stack: Entry[] = [];
  for (const [i, line] of input
    .replace(/^\uFEFF/, "")
    .split(/\r\n?|\n/)
    .entries()) {
    if (!line.trim()) continue;
    const match = /^(\d+)\s+(?:(@[^@]+@)\s+)?([\w_]+)(?:\s+(.*))?$/.exec(
      line.trimEnd(),
    );
    if (!match || Number(match[1]) > stack.length)
      throw Error("Invalid GEDCOM at line " + (i + 1));
    const depth = Number(match[1]);
    const entry = {
      tag: match[3],
      id: ref(match[2] || ""),
      value: match[4] || "",
      children: [],
    };
    (depth ? stack[depth - 1].children : records).push(entry);
    stack.length = depth;
    stack.push(entry);
  }
  const ids = new Map<string, Entry>();
  for (const entry of records.filter((e) => e.id)) {
    if (ids.has(entry.id)) throw Error("Duplicate GEDCOM ID " + entry.id);
    ids.set(entry.id, entry);
  }
  const people: Person[] = records
    .filter((e) => e.tag === "INDI")
    .map((e) => {
      if (!e.id) throw Error("Person missing GEDCOM ID");
      const n = field(e, "NAME"),
        raw = n?.value || "";
      const given = value(n, "GIVN") || raw.split("/")[0].trim();
      const surname = value(n, "SURN") || raw.split("/")[1] || "";
      const name =
        raw.replaceAll("/", "").trim() ||
        [given, surname].filter(Boolean).join(" ") ||
        "Unnamed person";
      const parts = name.split(/\s+/);
      const initials = (
        Array.from(parts[0])[0] +
        (parts.length > 1 ? Array.from(parts.at(-1)!)[0] : "")
      ).toLocaleUpperCase();
      const media = field(e, "OBJE");
      const object = media?.value.startsWith("@")
        ? ids.get(ref(media.value))
        : media;
      return {
        id: e.id,
        name,
        given: given || name,
        initials,
        birth: value(field(e, "BIRT"), "DATE"),
        death: value(field(e, "DEAT"), "DATE"),
        city: value(fields(e, "RESI").at(-1), "PLAC"),
        photo: value(object, "FILE") || undefined,
      };
    });
  if (!people.length) throw Error("No people found in GEDCOM");
  const known = new Set(people.map((p) => p.id));
  const families: Family[] = records
    .filter((e) => e.tag === "FAM")
    .map((e) => {
      const members = (tags: string[]) => [
        ...new Set(
          e.children
            .filter((c) => tags.includes(c.tag))
            .map((c) => ref(c.value))
            .filter((id) => known.has(id)),
        ),
      ];
      return {
        id: e.id,
        parents: members(["HUSB", "WIFE"]),
        children: members(["CHIL"]),
      };
    });
  const byFamily = new Map(families.map((f) => [f.id, f]));
  for (const e of records.filter((e) => e.tag === "INDI")) {
    for (const c of e.children.filter(
      (c) => c.tag === "FAMS" || c.tag === "FAMC",
    )) {
      const family = byFamily.get(ref(c.value));
      const list = c.tag === "FAMS" ? family?.parents : family?.children;
      if (list && !list.includes(e.id)) list.push(e.id);
    }
  }
  return { people, families };
}
