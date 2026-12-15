import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { CLASES } from "../src/data/clases.ts";

const DOCS = new URL("../src/content/docs/", import.meta.url);

function archivoDe(href: string): URL {
  const rel = href.replace(/^\/|\/$/g, "");
  const directo = new URL(`${rel}.mdx`, DOCS);
  return existsSync(directo) ? directo : new URL(`${rel}/index.mdx`, DOCS);
}

/** Cuenta los ítems del array `items={[...]}` del <Checklist id="..."> de la página. */
function itemsDelChecklist(mdx: string, id: string): number | null {
  const re = new RegExp(`<Checklist\\s+id="${id}"\\s+items=\\{\\[([\\s\\S]*?)\\]\\}`);
  const m = mdx.match(re);
  if (!m) return null;
  return (m[1].match(/"(?:[^"\\]|\\.)*"/g) ?? []).length;
}

describe("registro único src/data/clases.ts", () => {
  it("ids únicos", () => {
    const ids = CLASES.map((c) => c.id);
    assert.equal(new Set(ids).size, ids.length);
  });

  for (const c of CLASES) {
    describe(c.id, () => {
      it("href interno con barras y página existente en su carpeta", () => {
        assert.match(c.href, /^\/[a-z0-9-/]+\/$/);
        assert.ok(c.href.startsWith(`/${c.carpeta}/`), `href ${c.href} fuera de ${c.carpeta}`);
        assert.ok(existsSync(archivoDe(c.href)), `no existe la página de ${c.href}`);
      });

      it("total coincide con los ítems del <Checklist>", () => {
        const mdx = readFileSync(archivoDe(c.href), "utf8");
        assert.equal(itemsDelChecklist(mdx, c.id), c.total);
      });

      it("una aprobación oficial trae nota y fecha", () => {
        if (c.estadoRepo !== "Aprobada") return;
        assert.match(c.fechaAprobacion ?? "", /^\d{4}-\d{2}-\d{2}$/);
        assert.equal(typeof c.notaObtenida, "number");
        assert.equal(typeof c.notaMaxima, "number");
      });

      it("próximo repaso, si existe, cae en sábado", () => {
        if (!c.proximoRepaso) return;
        assert.equal(new Date(`${c.proximoRepaso}T00:00:00`).getDay(), 6);
      });
    });
  }
});
