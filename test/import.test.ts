import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parseGedcom } from "../src/gedcom.ts";
import { layout } from "../src/layout.ts";
import { relationship } from "../viewer/kinship.ts";
const archive = parseGedcom(
  await readFile(new URL("../sample/ellis.ged", import.meta.url), "utf8"),
);
test("same names keep separate identities and partnerships", () => {
  assert.equal(archive.people.filter((p) => p.name === "Jo Ellis").length, 2);
  assert.equal(
    archive.families.filter((f) => f.parents.includes("I11")).length,
    2,
  );
  assert.equal(relationship(archive, "I11", "I9"), "First cousin");
});
test("BOM, CRLF, linked photos and individual-side links", () => {
  const data = parseGedcom(
    "\uFEFF0 @A@ INDI\r\n1 NAME Ana /Lee/\r\n1 FAMS @F@\r\n1 OBJE @M@\r\n0 @B@ INDI\r\n1 FAMC @F@\r\n0 @F@ FAM\r\n0 @M@ OBJE\r\n1 FILE portrait.jpg",
  );
  assert.equal(data.people[0].photo, "portrait.jpg");
  assert.deepEqual(data.families[0], {
    id: "F",
    parents: ["A"],
    children: ["B"],
  });
});
test("reject empty archives and ambiguous IDs", () => {
  assert.throws(() => parseGedcom("0 HEAD"), /No people/);
  assert.throws(() => parseGedcom("0 @A@ INDI\n0 @A@ INDI"), /Duplicate/);
});
test("wide families have distinct stable positions and paths", async () => {
  const d = await layout(archive);
  assert.equal(Object.keys(d.positions).length, archive.people.length);
  assert.equal(
    new Set(Object.values(d.positions).map((p) => p.x + "," + p.y)).size,
    archive.people.length,
  );
  assert.ok(d.paths.length && d.width > 0 && d.height > 0);
  assert.deepEqual(await layout(archive), d);
});
