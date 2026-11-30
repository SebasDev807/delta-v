import { expect, it } from "vitest";
import { G } from "../physics/constants";
import { totalMechanicalEnergy } from "../physics/diagnostics";
import { Simulation } from "../simulation/Simulation";
import { formatHudRows } from "./hud";
import { earthMoonPresentation } from "./scenarioPresentation";

it("mantiene las cinco filas iniciales de Tierra–Luna con sus etiquetas, unidades y formato", () => {
    const simulation = new Simulation();
    const rows = formatHudRows(earthMoonPresentation.hudMetrics, {
        bodies: simulation.bodies,
        simulatedSeconds: simulation.simulatedSeconds,
        initialEnergy: totalMechanicalEnergy(simulation.bodies),
    });

    expect(rows).toEqual([
        { id: "elapsed", label: "Tiempo transcurrido", value: "0.00 días" },
        { id: "distance", label: "Distancia Tierra-Luna", value: "384.400 km" },
        { id: "speed", label: "Velocidad relativa", value: "1.0245 km/s" },
        { id: "energy", label: "Energía mecánica", value: "-3.8066e+28 J" },
        { id: "energy-error", label: "Variación de energía", value: "0.000e+0 %" },
    ]);
});

it("resuelve las parejas por ID y usa la energía de todos los cuerpos", () => {
    const datosComunes = { radius: 1, name: "Cuerpo" };
    const simulation = new Simulation({
        physicsDt: 10,
        bodies: [
            { ...datosComunes, id: "a", mass: 2e18, position: { x: 0, y: 0 }, velocity: { x: 0, y: 0 } },
            { ...datosComunes, id: "b", mass: 3e18, position: { x: 3000, y: 0 }, velocity: { x: 0, y: 0 } },
            { ...datosComunes, id: "c", mass: 5e18, position: { x: 0, y: 4000 }, velocity: { x: 3000, y: 4000 } },
        ],
    });
    const potencial = -G * (6e36 / 3000 + 10e36 / 4000 + 15e36 / 5000);
    const energia = 0.5 * 5e18 * 5000 ** 2 + potencial;

    const rows = formatHudRows([
        { id: "ac", label: "Distancia A–C", kind: "distance", pair: ["a", "c"] },
        { id: "bc", label: "Rapidez B–C", kind: "relativeSpeed", pair: ["b", "c"] },
        { id: "e", label: "Energía", kind: "energy" },
        { id: "error", label: "Variación", kind: "energyError" },
    ], {
        bodies: [...simulation.bodies].reverse(),
        simulatedSeconds: 0,
        initialEnergy: 2 * energia,
    });

    expect(rows.map(({ value }) => value)).toEqual([
        "4 km",
        "5.0000 km/s",
        `${energia.toExponential(4)} J`,
        "5.000e+1 %",
    ]);
});

it("muestra un guion cuando la energía de referencia es cero", () => {
    const simulation = new Simulation();
    const rows = formatHudRows([{ id: "error", label: "Variación", kind: "energyError" }], {
        bodies: simulation.bodies,
        simulatedSeconds: 0,
        initialEnergy: 0,
    });

    expect(rows).toEqual([{ id: "error", label: "Variación", value: "—" }]);
});
