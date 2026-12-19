import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const pins = {
  Recipes: "b17fe0c8ce98e77a0e0f7242551fd8ce762c1b33f56c670303a450f56ef68bf4",
  Sources: "840cac1a584ff24a8b2ed4864c9e23d8af13b342f890dc90d8f434aba83cb45d",
  Distribution:
    "ca99d1a9477f0a4330de1da9ac1eed3a25e4ccd28e216a05caa8536c94442793",
  Population:
    "7c5c4dc37b1bd80d4c26331254158b873e0ce3a06e885c4faf056d5c44b9bb5d",
};
const data = {};
for (const [name, pin] of Object.entries(pins)) {
  const bytes = fs.readFileSync(path.resolve(process.argv[2], name + ".json"));
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    pin,
    "Unexpected crafting input " + name,
  );
  data[name] = JSON.parse(bytes);
}
const original = JSON.parse(
  fs.readFileSync(new URL("../game/content/recipes.json", import.meta.url)),
);
assert.equal(original.length, 41);
for (const entry of original) {
  const current = data.Recipes.find((x) => x.id === entry.id);
  for (const key in entry) assert.deepEqual(current[key], entry[key]);
}
const target = new URL("../game/src/workshop.private.json", import.meta.url);
const payload = JSON.stringify(data);
if (fs.existsSync(target)) {
  assert.ok(fs.lstatSync(target).isFile());
  assert.equal(fs.readFileSync(target, "utf8"), payload);
} else fs.writeFileSync(target, payload, { flag: "wx" });
console.log("Verified v2 inputs and 41 original recipes");
