import { EARTH_MOON_DISTANCE } from "../physics/constants";
import type { HudMetric } from "./hud";

/** Configuración visual que se combina con la definición física de un escenario. */
export interface ScenarioPresentation {
    /** Metros visibles en el lado más corto del canvas al restablecer la cámara. */
    readonly initialCameraSpan: number;
    readonly hudMetrics: readonly HudMetric[];
    /** Etiquetas personalizadas del selector, por ID de cuerpo. */
    readonly followLabels?: ReadonlyMap<string, string>;
    /** Colores de relleno opcionales, por ID de cuerpo. */
    readonly bodyColors?: ReadonlyMap<string, string>;
}

/** Conserva el encuadre, las etiquetas y las métricas del prototipo Tierra–Luna. */
export const earthMoonPresentation: ScenarioPresentation = {
    initialCameraSpan: 2.5 * EARTH_MOON_DISTANCE,
    followLabels: new Map([
        ["earth", "Seguir la Tierra"],
        ["moon", "Seguir la Luna"],
    ]),
    bodyColors: new Map([
        ["earth", "#3b82f6"],
        ["moon", "#d1d5db"],
    ]),
    hudMetrics: [
        { id: "elapsed", label: "Tiempo transcurrido", kind: "elapsed" },
        { id: "distance", label: "Distancia Tierra-Luna", kind: "distance", pair: ["earth", "moon"] },
        { id: "speed", label: "Velocidad relativa", kind: "relativeSpeed", pair: ["earth", "moon"] },
        { id: "energy", label: "Energía mecánica", kind: "energy" },
        { id: "energy-error", label: "Variación de energía", kind: "energyError" },
    ],
};
