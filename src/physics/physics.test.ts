import { describe, expect, it } from "vitest";
import type { CelestialBody } from "../simulation/CelestialBody";
import { EARTH_MASS } from "./constants";
import { distanceBetween, relativeSpeed, totalMechanicalEnergy } from "./diagnostics";
import { gravitationalAcceleration } from "./gravity";
import { velocityVerlet } from "./integrator";

/** Crea un cuerpo de prueba con masa en kg y vectores en unidades del SI. */
function cuerpo(propiedades: Partial<CelestialBody> = {}): CelestialBody {
  return {
    name: "Cuerpo de prueba",
    mass: 2e6,
    radius: 1,
    position: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    acceleration: { x: 0, y: 0 },
    color: "#fff",
    ...propiedades,
  };
}

describe("Constantes físicas", () => {
  it("define la masa terrestre documentada en kg", () => {
    expect(EARTH_MASS).toBe(5.9722e24);
  });
});

describe("Gravedad", () => {
  it("acelera hacia el cuerpo atractor con la magnitud newtoniana", () => {
    const atraido = cuerpo();
    const atractor = cuerpo({ mass: 1e12, position: { x: 3, y: -4 } });

    const aceleracion = gravitationalAcceleration(atraido, atractor);

    expect(aceleracion.x).toBeCloseTo(1.601832, 12);
    expect(aceleracion.y).toBeCloseTo(-2.135776, 12);
  });

  it("lanza un error cuando dos cuerpos distintos están a distancia cero", () => {
    const primero = cuerpo({ name: "Primero" });
    const segundo = cuerpo({ name: "Segundo" });

    expect(() => gravitationalAcceleration(primero, segundo)).toThrow(Error);
  });
});

describe("Diagnósticos", () => {
  it("mide la distancia en m y la rapidez relativa en m/s", () => {
    const primero = cuerpo({ velocity: { x: 6, y: 0 } });
    const segundo = cuerpo({
      position: { x: 3, y: 4 },
      velocity: { x: 3, y: 4 },
    });

    expect(distanceBetween(primero, segundo)).toBe(5);
    expect(relativeSpeed(primero, segundo)).toBe(5);
  });

  it("suma la energía cinética y cuenta una sola vez la energía potencial de la pareja", () => {
    const primero = cuerpo({ velocity: { x: 3, y: 4 } });
    const segundo = cuerpo({ mass: 3e6, position: { x: 3, y: 4 } });
    const energiaCinetica = 25e6;
    const energiaPotencial = -80.0916;

    expect(totalMechanicalEnergy([primero, segundo])).toBeCloseTo(
      energiaCinetica + energiaPotencial,
      8,
    );
  });

  it("lanza un error al calcular la energía potencial a distancia cero", () => {
    expect(() => totalMechanicalEnergy([cuerpo(), cuerpo()])).toThrow(Error);
  });
});

describe("Velocity Verlet", () => {
  it("mantiene el movimiento uniforme en ausencia de fuerzas", () => {
    const aislado = cuerpo({
      position: { x: 3, y: 4 },
      velocity: { x: 2, y: -3 },
    });

    velocityVerlet([aislado], 60);

    expect(aislado.position).toEqual({ x: 123, y: -176 });
    expect(aislado.velocity).toEqual({ x: 2, y: -3 });
    expect(aislado.acceleration).toEqual({ x: 0, y: 0 });
  });

  it.each([0, -1, NaN, Infinity, -Infinity])("rechaza el paso inválido %s", (dt) => {
    expect(() => velocityVerlet([cuerpo()], dt)).toThrow(Error);
  });
});
