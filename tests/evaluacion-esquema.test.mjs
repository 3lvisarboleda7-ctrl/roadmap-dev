import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  construirEvaluacion,
  normalizarEvaluacion,
  fusionarItems,
  validarBorrador,
  validarItem,
} from "../scripts/evaluacion-esquema.mjs";

const item = (extra = {}) => ({
  titulo: "tipoDe",
  puntaje: 1,
  maximo: 2,
  aciertos: "ok",
  porMejorar: "casos borde",
  ...extra,
});

describe("validarItem", () => {
  it("normaliza un ítem válido y fuerza maximo 2", () => {
    const r = validarItem(item({ maximo: 99, ejercicioId: "c01-tipoDe", indice: 0 }));
    assert.equal(r.maximo, 2);
    assert.equal(r.ejercicioId, "c01-tipoDe");
    assert.equal(r.indice, 0);
  });
  for (const puntaje of [3, -1, "2", 1.5, null]) {
    it(`rechaza puntaje ${JSON.stringify(puntaje)}`, () => {
      assert.equal(validarItem(item({ puntaje })), null);
    });
  }
  it("rechaza ítems sin título", () => {
    assert.equal(validarItem(item({ titulo: "   " })), null);
  });
  it("descarta ejercicioId con caracteres raros en vez de propagarlo", () => {
    assert.equal(validarItem(item({ ejercicioId: "../../etc" })).ejercicioId, undefined);
  });
  it("recorta textos largos y quita caracteres de control", () => {
    const r = validarItem(item({ aciertos: "a\u0000b" + "x".repeat(5000) }));
    assert.ok(r.aciertos.startsWith("ab"));
    assert.ok(r.aciertos.length <= 1500);
  });
});

describe("validarBorrador", () => {
  it("rechaza un borrador sin ítems", () => {
    assert.equal(validarBorrador({ items: [] }).ok, false);
    assert.equal(validarBorrador("texto").ok, false);
  });
  it("rechaza el borrador entero si un ítem es inválido", () => {
    assert.equal(validarBorrador({ items: [item(), item({ puntaje: 7 })] }).ok, false);
  });
  it("acepta un borrador correcto", () => {
    const r = validarBorrador({ resumenGeneral: "bien", items: [item()] });
    assert.equal(r.ok, true);
    assert.equal(r.items.length, 1);
  });
});

describe("fusionarItems", () => {
  it("reemplaza por indice y conserva los demás, ordenados", () => {
    const previos = [
      item({ indice: 0, titulo: "viejo 0" }),
      item({ indice: 1, titulo: "viejo 1" }),
    ];
    const r = fusionarItems(previos, [validarItem(item({ indice: 0, titulo: "nuevo 0" }))]);
    assert.deepEqual(
      r.map((x) => x.titulo),
      ["nuevo 0", "viejo 1"],
    );
  });
  it("reemplaza por ejercicioId", () => {
    const previos = [item({ ejercicioId: "c01-total", titulo: "viejo" })];
    const r = fusionarItems(previos, [
      validarItem(item({ ejercicioId: "c01-total", titulo: "nuevo" })),
    ]);
    assert.deepEqual(
      r.map((x) => x.titulo),
      ["nuevo"],
    );
  });
  it("descarta ítems previos corruptos", () => {
    const r = fusionarItems([{ basura: true }], [validarItem(item())]);
    assert.equal(r.length, 1);
  });
});

describe("construirEvaluacion", () => {
  const borradorValidado = validarBorrador({ resumenGeneral: "x", items: [item()] });
  it("esPrueba lo decide la fecha, no el modelo", () => {
    const antes = construirEvaluacion({
      claseId: "clase-01",
      borradorValidado,
      previa: null,
      fechaInicioOficial: "2026-12-19",
      ahora: new Date(2026, 11, 18, 10, 0, 0),
    });
    const despues = construirEvaluacion({
      claseId: "clase-01",
      borradorValidado,
      previa: null,
      fechaInicioOficial: "2026-12-19",
      ahora: new Date(2026, 11, 19, 10, 0, 0),
    });
    assert.equal(antes.esPrueba, true);
    assert.equal(despues.esPrueba, false);
    assert.equal(despues.evaluadoEn, "2026-12-19 10:00:00");
    assert.equal(despues.claseId, "clase-01");
  });
});

describe("normalizarEvaluacion (lectura)", () => {
  it("filtra ítems inválidos y fuerza el claseId de la ruta", () => {
    const r = normalizarEvaluacion(
      { claseId: "otra", evaluadoEn: "2026-12-20 10:00", items: [item(), { puntaje: 9 }] },
      "clase-01",
    );
    assert.equal(r.claseId, "clase-01");
    assert.equal(r.items.length, 1);
    assert.equal(r.esPrueba, true);
  });
  it("devuelve null si no hay ítems utilizables", () => {
    assert.equal(normalizarEvaluacion({ items: [{}] }, "clase-01"), null);
    assert.equal(normalizarEvaluacion("x", "clase-01"), null);
  });
});
