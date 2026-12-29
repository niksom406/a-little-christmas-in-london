// Renders films/ornaments/bake.html to public/ornaments/*.webp: ornaments, stockings and the tree in the room.
// Run `node films/ornaments/bake.mjs`, open http://localhost:3900 in a browser; it stops by itself when all are saved.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join, normalize } from "node:path";
import sharp from "sharp";
const root = new URL("../../", import.meta.url).pathname;
const ALL = 11 + 24 + 1;
const saved = new Set();
createServer(async (q, s) => {
  const save = q.method === "POST" && q.url.match(/^\/save\/([a-z0-9-]+)$/);
  if (save) {
    const parts = [];
    for await (const c of q) parts.push(c);
    const i = sharp(Buffer.concat(parts));
    await (save[1] === "tree" ? i : i.resize(320)).webp({ quality: 88 }).toFile(join(root, "public/ornaments", save[1] + ".webp"));
    saved.add(save[1]);
    s.end();
    if (saved.size === ALL) setTimeout(() => process.exit(), 500);
    return;
  }
  let p = q.url === "/" ? "films/ornaments/bake.html" : normalize(q.url.split("?")[0]).replace(/^\/+/, "");
  if (p !== "films/ornaments/bake.html" && !p.startsWith("node_modules/three/") && !p.startsWith("src/film/")) return s.writeHead(404).end();
  if (p.startsWith("src/film/") && !p.endsWith(".ts")) p += ".ts";
  s.setHeader("content-type", p.endsWith(".html") ? "text/html" : "text/javascript");
  readFile(join(root, p), "utf8").then((b) => s.end(p.endsWith(".ts") ? stripTypeScriptTypes(b, { mode: "transform" }) : b), () => s.writeHead(404).end());
}).listen(3900, "127.0.0.1");
