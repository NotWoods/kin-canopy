import {
  readFile,
  writeFile,
  mkdir,
  mkdtemp,
  rename,
  rm,
  realpath,
  lstat,
} from "node:fs/promises";
import {
  join,
  dirname,
  resolve,
  relative,
  isAbsolute,
  basename,
} from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { build } from "vite";
import sharp from "sharp";
import { parseGedcom } from "./gedcom.ts";
import { layout } from "./layout.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const { values: args } = parseArgs({
  options: Object.fromEntries(
    ["gedcom", "media", "out", "title", "cities"].map((key) => [
      key,
      { type: "string" as const },
    ]),
  ),
});
const sample = !args.gedcom;
const input = resolve(String(args.gedcom || join(root, "sample/ellis.ged")));
const out = resolve(String(args.out || "dist"));
const media = await realpath(
  String(args.media || (sample ? join(root, "sample/photos") : dirname(input))),
);
const archive = parseGedcom(await readFile(input, "utf8"));
const citiesFile =
  args.cities || (sample ? join(root, "sample/cities.json") : undefined);
const cities = citiesFile
  ? JSON.parse(await readFile(String(citiesFile), "utf8"))
  : {};
for (const [name, coords] of Object.entries(cities)) {
  if (
    !Array.isArray(coords) ||
    coords.length !== 2 ||
    !coords.every(Number.isFinite) ||
    Math.abs(coords[0]) > 180 ||
    Math.abs(coords[1]) > 90
  )
    throw Error("Invalid longitude/latitude for " + name);
}
const title = String(
  args.title || (sample ? "Ellis family" : "Family archive"),
);
const marker = ".kin-canopy-output";
const previous = await lstat(out).catch((err: NodeJS.ErrnoException) => {
  if (err.code !== "ENOENT") throw err;
});
if (
  previous &&
  (!previous.isDirectory() ||
    (await readFile(join(out, marker), "utf8").catch(() => "")) !==
      "kin-canopy v1\n")
)
  throw Error("Choose a new folder or an existing Kin Canopy output folder.");
await mkdir(dirname(out), { recursive: true });
const work = await mkdtemp(join(dirname(out), ".kin-build-"));
const stage = join(work, "site"),
  backup = join(work, "previous");
try {
  await build({
    root: join(root, "viewer"),
    base: "./",
    configFile: false,
    build: { outDir: stage, emptyOutDir: true },
    logLevel: "warn",
  });
  await mkdir(join(stage, "media"));
  for (const [i, p] of archive.people.entries()) {
    if (!p.photo) continue;
    const source = p.photo;
    delete p.photo;
    try {
      const file = await realpath(resolve(media, source.replaceAll("\\", "/")));
      const rel = relative(media, file);
      if (rel.startsWith("..") || isAbsolute(rel))
        throw Error("outside media directory");
      await sharp(file)
        .rotate()
        .resize(320, 320, { fit: "cover" })
        .webp({ quality: 84 })
        .toFile(join(stage, "media", i + ".webp"));
      p.photo = "media/" + i + ".webp";
    } catch {
      console.warn("Using initials for", p.name, "(" + basename(source) + ")");
    }
  }
  await writeFile(
    join(stage, "archive.json"),
    JSON.stringify({
      ...archive,
      title,
      cities,
      diagram: await layout(archive),
    }),
  );
  await writeFile(join(stage, marker), "kin-canopy v1\n");
  if (previous) await rename(out, backup);
  try {
    await rename(stage, out);
  } catch (error) {
    if (previous) await rename(backup, out);
    throw error;
  }
  await rm(work, { recursive: true });
  console.log(
    "Built",
    archive.people.length,
    "people and",
    archive.families.length,
    "families in",
    out,
  );
} catch (error) {
  await rm(stage, { recursive: true, force: true });
  throw error;
}
