// The model runtime needs its .wasm files served from our own site.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/ort", { recursive: true });
for (const name of ["ort-wasm-simd-threaded", "ort-wasm-simd-threaded.asyncify"])
  for (const ext of ["mjs", "wasm"]) copyFileSync(`node_modules/onnxruntime-web/dist/${name}.${ext}`, `public/ort/${name}.${ext}`);
