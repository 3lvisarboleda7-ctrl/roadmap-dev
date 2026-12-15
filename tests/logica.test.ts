import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  avanzarRepaso,
  calcularRacha,
  calcularSabadoEtapa,
  diferenciaDias,
  filtrarRespaldo,
  nuevoRepaso,
  sanitizarRutaInterna,
  type ItemRepasoSabado,
} from "../src/scripts/logica.ts";

const P = "roadmap-dev:";

describe("calcularSabadoEtapa", () => {
  it("desde un martes da el sábado de esa semana", () => {
    assert.equal(calcularSabadoEtapa("2026-12-15", 1), "2026-12-19");
  });
  it("desde un sábado da el sábado siguiente (estrictamente posterior)", () => {
    assert.equal(calcularSabadoEtapa("2026-12-19", 1), "2026-12-26");
  });
  it("tres sábados después de un sábado son +21 días", () => {
    assert.equal(calcularSabadoEtapa("2026-12-26", 3), "2027-01-16");
  });
  it("cruza fin de año y meses", () => {
    assert.equal(calcularSabadoEtapa("2026-12-31", 1), "2027-01-02");
  });
});

describe("diferenciaDias", () => {
  it("cuenta días enteros con signo", () => {
    assert.equal(diferenciaDias("2026-12-19", "2026-12-26"), 7);
    assert.equal(diferenciaDias("2026-12-26", "2026-12-19"), -7);
  });
});

describe("calcularRacha", () => {
  it("sin actividad es cero", () => {
    assert.deepEqual(calcularRacha([], "2026-12-20"), { actual: 0, mejor: 0, activoHoy: false });
  });
  it("una racha que termina ayer sigue viva", () => {
    const r = calcularRacha(["2026-12-17", "2026-12-18", "2026-12-19"], "2026-12-20");
    assert.equal(r.actual, 3);
    assert.equal(r.activoHoy, false);
  });
  it("un día sin actividad antes de ayer corta la racha actual pero no la mejor", () => {
    const r = calcularRacha(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-20"], "2026-12-20");
    assert.equal(r.actual, 1);
    assert.equal(r.mejor, 3);
    assert.equal(r.activoHoy, true);
  });
  it("ignora fechas duplicadas y desordenadas", () => {
    const r = calcularRacha(["2026-12-20", "2026-12-19", "2026-12-20"], "2026-12-20");
    assert.equal(r.actual, 2);
  });
});

describe("ciclo de repasos 1.º → 2.º → +3 sábados", () => {
  const base = nuevoRepaso(
    {
      id: "c01-tipoDe",
      titulo: "tipoDe",
      clase: "Clase 01",
      href: "/roadmap-dev/fase-1/clase-01/",
    },
    "2026-12-22",
  );

  it("nuevo repaso arranca en etapa 1 el primer sábado tras el fallo", () => {
    assert.equal(base.etapa, 1);
    assert.equal(base.proximoSabado, "2026-12-26");
    assert.equal(base.dominado, false);
  });

  it("éxito avanza 1 → 2 (sábado siguiente) → 3 (+3 sábados) → dominado", () => {
    const e2 = avanzarRepaso(base, true, "2026-12-26");
    assert.equal(e2.etapa, 2);
    assert.equal(e2.proximoSabado, "2027-01-02");
    const e3 = avanzarRepaso(e2, true, "2027-01-02");
    assert.equal(e3.etapa, 3);
    assert.equal(e3.proximoSabado, "2027-01-23");
    const fin = avanzarRepaso(e3, true, "2027-01-23");
    assert.equal(fin.dominado, true);
  });

  it("un fallo en cualquier etapa reinicia en etapa 1", () => {
    const e3: ItemRepasoSabado = { ...base, etapa: 3, proximoSabado: "2027-01-23" };
    const r = avanzarRepaso(e3, false, "2027-01-23");
    assert.equal(r.etapa, 1);
    assert.equal(r.proximoSabado, "2027-01-30");
    assert.equal(r.ultimoResultado, "fallo");
  });

  it("no muta el ítem original", () => {
    avanzarRepaso(base, true, "2026-12-26");
    assert.equal(base.etapa, 1);
  });
});

describe("sanitizarRutaInterna", () => {
  it("acepta rutas internas", () => {
    assert.equal(
      sanitizarRutaInterna("/roadmap-dev/fase-1/clase-01/"),
      "/roadmap-dev/fase-1/clase-01/",
    );
  });
  for (const malo of [
    "javascript:alert(1)",
    "//evil.com/x",
    "https://evil.com",
    "/\\evil.com",
    "/a\nb",
    42,
  ]) {
    it(`bloquea ${JSON.stringify(malo)}`, () => {
      assert.equal(sanitizarRutaInterna(malo), "/roadmap-dev/");
    });
  }
});

describe("filtrarRespaldo (importar JSON)", () => {
  it("acepta solo claves con prefijo y en lista blanca", () => {
    const r = filtrarRespaldo(
      {
        [`${P}check:clase-01:0`]: "1",
        [`${P}crono:c01-tipoDe`]: "300",
        "otra-app:token": "x",
        [`${P}desconocida`]: "1",
      },
      P,
    );
    assert.deepEqual(r.map(([k]) => k).sort(), [`${P}check:clase-01:0`, `${P}crono:c01-tipoDe`]);
  });
  it("nunca importa aprobaciones manuales (cero autocalificación)", () => {
    assert.deepEqual(filtrarRespaldo({ [`${P}aprobada:clase-01`]: "1" }, P), []);
  });
  it("descarta valores que no son texto o son enormes", () => {
    const r = filtrarRespaldo({ [`${P}check:a:0`]: 1, [`${P}pred-txt:x`]: "a".repeat(100_001) }, P);
    assert.deepEqual(r, []);
  });
  it("rechaza arrays y valores no objeto", () => {
    assert.throws(() => filtrarRespaldo([], P));
    assert.throws(() => filtrarRespaldo(null, P));
  });
  it("una subclave con dos puntos necesita contenido tras el prefijo", () => {
    assert.deepEqual(filtrarRespaldo({ [`${P}check:`]: "1" }, P), []);
  });
});
