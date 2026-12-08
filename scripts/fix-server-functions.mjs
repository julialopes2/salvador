import fs from "node:fs";
import path from "node:path";

const dir = path.resolve(".output/server");

function walk(folder) {
  return fs.readdirSync(folder, { withFileTypes: true })
    .flatMap(e => {
      const p = path.join(folder, e.name);
      return e.isDirectory() ? walk(p) : [p];
    });
}

const files = walk(dir).filter(f => f.endsWith(".mjs"));

const resolvers = files.filter(f =>
  f.includes("server-fn-resolver") &&
  fs.readFileSync(f, "utf8").includes("getPaymentMode_createServerFn_handler")
);

if (resolvers.length !== 1) {
  throw new Error("Resolvedor de producao nao identificado.");
}

const resolver = resolvers[0];
const resolverCode = fs.readFileSync(resolver, "utf8");

const exported = resolverCode.match(
  /export\s*\{\s*getServerFnById(?:\s+as\s+(\w+))?\s*\}/
);

if (!exported) {
  throw new Error("Exportacao do resolvedor nao identificada.");
}

const exportName = exported[1] || "getServerFnById";

const targets = files.filter(f => {
  const code = fs.readFileSync(f, "utf8");
  return code.includes("handleServerAction") &&
         code.includes("action.method");
});

const pattern =
  /(\b(?:const|let|var)\s+action\s*=\s*await\s+)(getServerFnById[\w$]*)(\s*\()/g;

let patches = 0;

for (const file of targets) {
  let code = fs.readFileSync(file, "utf8");

  const matches = [...code.matchAll(pattern)];

  if (matches.length !== 1) continue;

  let relative = path.relative(
    path.dirname(file), resolver
  ).replaceAll("\\", "/");

  if (!relative.startsWith(".")) {
    relative = "./" + relative;
  }

  code = code.replace(
    pattern,
    "$1salvadorResolveServerFn$3"
  );

  code = `import { ${exportName} as salvadorResolveServerFn } from ${JSON.stringify(relative)};\n` + code;

  fs.writeFileSync(file, code);
  patches++;
  console.log("Servidor corrigido:", path.basename(file));
}

if (patches < 1 || patches > 2) {
  throw new Error("Correcao interrompida: estrutura inesperada.");
}

console.log("Resolvedor de producao conectado.");
