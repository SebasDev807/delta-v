import { describe, expect, it } from "vitest";
import { EARTH_MASS, EARTH_MOON_DISTANCE, G } from "../physics/constants";
import { distanceBetween, relativeSpeed, totalMechanicalEnergy } from "../physics/diagnostics";
import { CoincidentBodiesError } from "../physics/gravity";
import type { CelestialBody } from "./CelestialBody";
import { Simulation } from "./Simulation";

const DURACION = 30 * 86_400;

/** Compara la aceleración en m/s² con la solución newtoniana de dos cuerpos separados. */
function comprobarAceleracion(cuerpo: CelestialBody, atractor: CelestialBody): void {
  const dx = atractor.position.x - cuerpo.position.x;
  const dy = atractor.position.y - cuerpo.position.y;
  const distancia = Math.hypot(dx, dy);
  const magnitudEsperada = (G * atractor.mass) / distancia ** 2;
  const error = Math.hypot(
    cuerpo.acceleration.x - magnitudEsperada * (dx / distancia),
    cuerpo.acceleration.y - magnitudEsperada * (dy / distancia),
  );

  expect.soft(error / magnitudEsperada, cuerpo.name).toBeLessThanOrEqual(1e-10);
}

/** Mide en metros el error final de posición relativa frente a la órbita circular analítica. */
function errorOrbital(dt: number): number {
  const simulacion = new Simulation();
  const [tierra, luna] = simulacion.bodies;
  const xInicial = luna.position.x - tierra.position.x;
  const yInicial = luna.position.y - tierra.position.y;
  const vxInicial = luna.velocity.x - tierra.velocity.x;
  const vyInicial = luna.velocity.y - tierra.velocity.y;
  const separacion = Math.hypot(xInicial, yInicial);
  const omega = Math.sqrt((G * (tierra.mass + luna.mass)) / separacion ** 3);
  const coseno = Math.cos(omega * DURACION);
  const seno = Math.sin(omega * DURACION);
  const xEsperada = xInicial * coseno + (vxInicial / omega) * seno;
  const yEsperada = yInicial * coseno + (vyInicial / omega) * seno;

  for (let tiempo = 0; tiempo < DURACION; tiempo += dt) {
    simulacion.update(dt);
  }

  return Math.hypot(
    luna.position.x - tierra.position.x - xEsperada,
    luna.position.y - tierra.position.y - yEsperada,
  );
}

describe("Simulación Tierra–Luna", () => {
  it("usa EARTH_MASS como masa de la Tierra en la escena", () => {
    const [tierra] = new Simulation().bodies;

    expect(tierra.name).toBe("Tierra");
    expect(tierra.mass).toBe(EARTH_MASS);
  });

  it("inicializa una órbita circular en el sistema baricéntrico", () => {
    const [tierra, luna] = new Simulation().bodies;
    const masaTotal = tierra.mass + luna.mass;
    const distancia = distanceBetween(tierra, luna);

    expect(distancia).toBeCloseTo(EARTH_MOON_DISTANCE, 5);
    expect(relativeSpeed(tierra, luna)).toBeCloseTo(Math.sqrt((G * masaTotal) / distancia), 8);

    for (const cuerpo of [tierra, luna]) {
      const productoEscalar =
        cuerpo.position.x * cuerpo.velocity.x + cuerpo.position.y * cuerpo.velocity.y;
      expect(productoEscalar).toBeCloseTo(0, 8);
    }

    for (const eje of ["x", "y"] as const) {
      const baricentro =
        (tierra.mass * tierra.position[eje] + luna.mass * luna.position[eje]) / masaTotal;
      const velocidadBaricentrica =
        (tierra.mass * tierra.velocity[eje] + luna.mass * luna.velocity[eje]) / masaTotal;
      expect(baricentro).toBeCloseTo(0, 6);
      expect(velocidadBaricentrica).toBeCloseTo(0, 8);
    }
  });

  it("inicializa las aceleraciones gravitatorias de ambos cuerpos al crear la escena", () => {
    const [tierra, luna] = new Simulation().bodies;

    comprobarAceleracion(tierra, luna);
    comprobarAceleracion(luna, tierra);
  });

  it("restaura el estado inicial y las aceleraciones al reiniciar la simulación", () => {
    const simulacion = new Simulation();
    const estadoInicial = new Simulation().bodies;
    simulacion.update(60);

    simulacion.reset();

    expect(simulacion.bodies.map(({ position, velocity }) => ({ position, velocity }))).toEqual(
      estadoInicial.map(({ position, velocity }) => ({ position, velocity })),
    );
    const [tierra, luna] = simulacion.bodies;
    comprobarAceleracion(tierra, luna);
    comprobarAceleracion(luna, tierra);
  });

  it("conserva el estado y el tiempo si los cuerpos ya coinciden al comenzar el paso", () => {
    const simulacion = new Simulation();
    simulacion.update(60);
    const [tierra, luna] = simulacion.bodies;
    luna.position = { ...tierra.position };
    const estadoAnterior = structuredClone(simulacion.bodies);

    expect(() => simulacion.update(60)).toThrow(CoincidentBodiesError);

    expect(simulacion.bodies).toStrictEqual(estadoAnterior);
    expect(simulacion.simulatedSeconds).toBe(60);
  });

  it("restaura el estado completo y conserva el tiempo si los cuerpos coinciden durante el paso", () => {
    const simulacion = new Simulation();
    simulacion.update(60);
    const [tierra, luna] = simulacion.bodies;
    tierra.position = { x: -2, y: 0 };
    luna.position = { x: 2, y: 0 };
    tierra.velocity = { x: 1, y: 0 };
    luna.velocity = { x: -1, y: 0 };
    // Con 2 m/s² hacia el centro, cada cuerpo llega al origen en un paso de 1 s.
    tierra.mass = luna.mass = 32 / G;
    const estadoAnterior = structuredClone(simulacion.bodies);

    expect(() => simulacion.update(1)).toThrow(CoincidentBodiesError);

    expect(simulacion.bodies).toStrictEqual(estadoAnterior);
    expect(simulacion.simulatedSeconds).toBe(60);
  });

  it("tras un fallo, el reinicio pone el reloj a cero y permite avanzar normalmente", () => {
    const simulacion = new Simulation();
    simulacion.update(60);
    const [tierra, luna] = simulacion.bodies;
    luna.position = { ...tierra.position };
    expect(() => simulacion.update(60)).toThrow(CoincidentBodiesError);

    simulacion.reset();
    expect(simulacion.simulatedSeconds).toBe(0);
    simulacion.update(60);

    const referencia = new Simulation();
    referencia.update(60);
    expect(simulacion.bodies).toStrictEqual(referencia.bodies);
    expect(simulacion.simulatedSeconds).toBe(60);
  });

  it.each([60, 30])("conserva la energía durante 30 días con un paso de %i s", (dt) => {
    const simulacion = new Simulation();
    const energiaInicial = totalMechanicalEnergy(simulacion.bodies);
    let errorMaximo = 0;

    for (let tiempo = 0; tiempo < DURACION; tiempo += dt) {
      simulacion.update(dt);
      const energia = totalMechanicalEnergy(simulacion.bodies);
      const errorRelativo = Math.abs((energia - energiaInicial) / energiaInicial);
      errorMaximo = Math.max(errorMaximo, errorRelativo);
    }

    expect(errorMaximo).toBeLessThanOrEqual(1e-12);
  });

  it("reduce el error de posición aproximadamente por cuatro al pasar de 60 s a 30 s", () => {
    const error60 = errorOrbital(60);
    const error30 = errorOrbital(30);
    const cociente = error60 / error30;

    expect(error60).toBeLessThanOrEqual(25);
    expect(error30).toBeLessThanOrEqual(6.25);
    expect(cociente).toBeGreaterThanOrEqual(3.8);
    expect(cociente).toBeLessThanOrEqual(4.2);
  });

  it.each([3, 48])("avanza y reinicia un escenario de %i cuerpos con su propio paso", (cantidad) => {
    const cuerpos = Array.from({ length: cantidad }, (_, indice) => ({
      id: `cuerpo-${indice}`,
      name: `Cuerpo ${indice}`,
      mass: (indice + 1) * 1e12,
      radius: 1,
      position: { x: indice * 10_000, y: 0 },
      velocity: { x: 0, y: indice + 1 },
    }));
    const escenario = { bodies: cuerpos, physicsDt: 12 };
    const simulacion = new Simulation(escenario);
    const independiente = new Simulation(escenario);
    const inicial = structuredClone(simulacion.bodies);

    simulacion.update();

    expect(simulacion.simulatedSeconds).toBe(12);
    expect(simulacion.bodies).toHaveLength(cantidad);
    expect(simulacion.bodies.every((cuerpo) => cuerpo.position.y !== 0)).toBe(true);
    expect(independiente.bodies).toStrictEqual(inicial);
    expect(independiente.simulatedSeconds).toBe(0);

    cuerpos[0].position.x = -50_000;
    simulacion.reset();

    expect(simulacion.simulatedSeconds).toBe(0);
    expect(simulacion.bodies).toStrictEqual(inicial);
  });
});
