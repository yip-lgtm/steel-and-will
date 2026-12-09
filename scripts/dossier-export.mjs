import { copyFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INPUT_DIR = join(ROOT, "serial-pilot", "novels");
const MANIFEST_PATH = join(ROOT, "serial-pilot", "role-manifest-235.json");
const OUTPUT_DIR = join(ROOT, "public", "characters");
const MIN_HAN_CHARACTERS = Number(process.env.MIN_HAN_CHARACTERS ?? 7000);

const exists = async (path) => {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
};
const normalizeKey = (value) => value.trim().toLowerCase().replace(/\s+/g, " ");
const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
if (!Array.isArray(manifest.roles)) throw new Error("role manifest has no roles array");
await mkdir(OUTPUT_DIR, { recursive: true });

const items = [];
const seenKeys = new Set();
const held = [];

for (const role of manifest.roles) {
  const filename = `${role.slug}.json`;
  const candidates = [
    { path: join(INPUT_DIR, filename), isNew: true },
    { path: join(OUTPUT_DIR, filename), isNew: false },
  ];
  const availableCandidates = [];
  for (const candidate of candidates) {
    if (await exists(candidate.path)) availableCandidates.push(candidate);
  }

  let published = false;
  let lastReason = "not produced yet";
  for (const candidate of availableCandidates) {
    let dossier;
    try {
      dossier = JSON.parse(await readFile(candidate.path, "utf8"));
    } catch (error) {
      lastReason = `invalid JSON (${error.message})`;
      continue;
    }

    const novelText = dossier?.novel?.text;
    const galleryKey = typeof role.gallery_key === "string" ? normalizeKey(role.gallery_key) : "";
    const reasons = [];
    if (dossier.slug !== role.slug) reasons.push("slug mismatch");
    if (!galleryKey) reasons.push("missing gallery key");
    if (!dossier.name || !dossier.technical_profile) reasons.push("missing role/specification");
    if (typeof novelText !== "string" || !novelText.trim()) reasons.push("missing novel text");
    if (!Number.isFinite(dossier.han_character_count) || dossier.han_character_count < MIN_HAN_CHARACTERS) {
      reasons.push(`Han character count below ${MIN_HAN_CHARACTERS}`);
    }
    if (!Array.isArray(dossier.references) || dossier.references.length === 0) reasons.push("missing references");
    if (typeof dossier.fiction_notice !== "string" || !dossier.fiction_notice.trim()) reasons.push("missing fiction notice");
    if (reasons.length) {
      lastReason = reasons.join(", ");
      continue;
    }

    if (seenKeys.has(galleryKey)) throw new Error(`duplicate gallery key: ${galleryKey}`);
    seenKeys.add(galleryKey);
    if (candidate.isNew) await copyFile(candidate.path, join(OUTPUT_DIR, filename));
    items.push({ key: galleryKey, path: `characters/${filename}` });
    published = true;
    break;
  }
  if (!published) held.push(`${role.slug}: ${lastReason}`);
}

const index = {
  source: "role-manifest-235.json",
  min_han_character_count: MIN_HAN_CHARACTERS,
  count: items.length,
  items,
};
await writeFile(join(OUTPUT_DIR, "index.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");
console.log(`dossier export: ${items.length}/${manifest.roles.length} publishable; ${held.length} held back; index -> public/characters/index.json`);
if (held.length) console.log(held.map((line) => `- ${line}`).join("\n"));
