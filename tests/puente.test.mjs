import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { verificarPeticion } from "../scripts/puente-entrega-local.mjs";

const TOKEN = Buffer.from("a".repeat(64), "utf8");

function req({ ip = "127.0.0.1", headers = {} } = {}) {
  return {
    socket: { remoteAddress: ip },
    headers: { host: "localhost:4321", "sec-fetch-site": "same-origin", ...headers },
  };
}

const postOk = {
  origin: "http://localhost:4321",
  "content-type": "application/json",
  "x-roadmap-bridge-token": "a".repeat(64),
};

describe("verificarPeticion (barreras del puente local)", () => {
  it("deja pasar un GET same-origin desde loopback", () => {
    assert.equal(verificarPeticion(req(), TOKEN, false), null);
  });
  it("deja pasar un POST completo", () => {
    assert.equal(verificarPeticion(req({ headers: postOk }), TOKEN, true), null);
  });
  it("bloquea IPs que no son loopback (otra máquina de la red)", () => {
    assert.match(verificarPeticion(req({ ip: "192.168.1.20" }), TOKEN), /loopback/);
  });
  it("bloquea Host ajeno (DNS rebinding)", () => {
    assert.match(verificarPeticion(req({ headers: { host: "evil.com:4321" } }), TOKEN), /Host/);
  });
  it("bloquea otro puerto aunque sea localhost", () => {
    assert.match(verificarPeticion(req({ headers: { host: "localhost:4322" } }), TOKEN), /Host/);
  });
  it("exige Sec-Fetch-Site: same-origin (también si falta)", () => {
    assert.match(
      verificarPeticion(req({ headers: { "sec-fetch-site": "cross-site" } }), TOKEN),
      /Sec-Fetch-Site/,
    );
    const sinCabecera = req();
    delete sinCabecera.headers["sec-fetch-site"];
    assert.match(verificarPeticion(sinCabecera, TOKEN), /Sec-Fetch-Site/);
  });
  it("en POST exige Origin local", () => {
    const r = req({ headers: { ...postOk, origin: "http://evil.com" } });
    assert.match(verificarPeticion(r, TOKEN, true), /Origin/);
  });
  it("en POST exige JSON", () => {
    const r = req({ headers: { ...postOk, "content-type": "text/plain" } });
    assert.match(verificarPeticion(r, TOKEN, true), /Content-Type/);
  });
  it("en POST exige el token CSRF exacto", () => {
    const r = req({ headers: { ...postOk, "x-roadmap-bridge-token": "b".repeat(64) } });
    assert.match(verificarPeticion(r, TOKEN, true), /CSRF/);
    const corto = req({ headers: { ...postOk, "x-roadmap-bridge-token": "a" } });
    assert.match(verificarPeticion(corto, TOKEN, true), /CSRF/);
  });
});
