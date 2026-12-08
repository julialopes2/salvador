import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const dir = path.resolve(".output/server");
const files = fs.readdirSync(dir);
const wrong = "_tanstack-start-manifest_v.mjs";
const dev = "tanstack-start-dev-client-entry";

const target = path.join(dir, wrong);

if (!fs.existsSync(target)) {
  throw new Error("Manifesto nao encontrado.");
}

const original = fs.readFileSync(target, "utf8");

if (original.includes(dev)) {
  const candidates = files.filter(f =>
    f.startsWith("_tanstack-start-manifest_v-") &&
    f.endsWith(".mjs")
  ).filter(f => {
    const content = fs.readFileSync(path.join(dir, f), "utf8");
    return content.includes("/assets/") && !content.includes(dev);
  });

  if (candidates.length !== 1) {
    throw new Error("Manifesto de producao nao identificado com seguranca.");
  }

  const good = candidates[0];

  const oldExports = Object.keys(
    await import(pathToFileURL(target).href)
  );

  const newExports = Object.keys(
    await import(pathToFileURL(path.join(dir, good)).href)
  );

  let mapping;

  if (oldExports.every(k => newExports.includes(k))) {
    mapping = oldExports.join(", ");
  } else if (oldExports.length === 1 && newExports.length === 1) {
    mapping = `${newExports[0]} as ${oldExports[0]}`;
  } else {
    throw new Error("Exportacoes incompatíveis.");
  }

  fs.writeFileSync(
    target,
    `export { ${mapping} } from "./${good}";\n`
  );

  console.log("Manifesto corrigido:", good);
} else {
  console.log("Manifesto sem referencia de desenvolvimento.");
}
