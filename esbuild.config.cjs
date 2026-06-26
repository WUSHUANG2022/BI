const esbuild = require("esbuild");
const process = require("process");
const prod = process.argv[2] === "production";
esbuild.build({
  entryPoints: ["main.ts"],
  outfile: "main.js",
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  target: "es2018",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  minify: prod,
}).catch(() => process.exit(1));
