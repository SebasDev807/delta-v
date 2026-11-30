import { distanceBetween, relativeSpeed, totalMechanicalEnergy } from "../physics/diagnostics";
import type { ScenarioBody } from "../simulation/Scenario";

/** Métrica y etiqueta visibles, con un ID único entre las filas del escenario. */
export type HudMetric = {
    readonly id: string;
    readonly label: string;
} & (
    | { readonly kind: "elapsed" | "energy" | "energyError" }
    | { readonly kind: "distance" | "relativeSpeed"; readonly pair: readonly [string, string] }
);

/** Estado físico en SI utilizado para calcular las filas del HUD. */
export interface HudState {
    readonly bodies: readonly ScenarioBody[];
    readonly simulatedSeconds: number;
    readonly initialEnergy: number;
}

/** Fila lista para mostrarse, con el valor y su unidad en un mismo texto. */
export interface HudRow {
    readonly id: string;
    readonly label: string;
    readonly value: string;
}

/**
 * Calcula y formatea las filas en el orden de la configuración, sin acceder al DOM.
 * @throws {Error} Si una pareja hace referencia a un cuerpo ausente.
 */
export function formatHudRows(metrics: readonly HudMetric[], state: HudState): HudRow[] {
    let energy: number | undefined;
    const getEnergy = (): number => (energy ??= totalMechanicalEnergy(state.bodies));

    const formatValue = (metric: HudMetric): string => {
        switch (metric.kind) {
            case "elapsed":
                return `${(state.simulatedSeconds / 86400).toFixed(2)} días`;
            case "energy":
                return `${getEnergy().toExponential(4)} J`;
            case "energyError": {
                if (state.initialEnergy === 0) return "—";
                const error = Math.abs((getEnergy() - state.initialEnergy) / state.initialEnergy) * 100;
                return `${error.toExponential(3)} %`;
            }
            case "distance":
            case "relativeSpeed": {
                const [firstId, secondId] = metric.pair;
                const first = state.bodies.find((body) => body.id === firstId);
                const second = state.bodies.find((body) => body.id === secondId);
                if (!first || !second) {
                    throw new Error(`La métrica ${metric.id} requiere los cuerpos ${firstId} y ${secondId}.`);
                }
                if (metric.kind === "relativeSpeed") {
                    return `${(relativeSpeed(first, second) / 1000).toFixed(4)} km/s`;
                }
                const distance = (distanceBetween(first, second) / 1000).toLocaleString("es-CO", {
                    maximumFractionDigits: 2,
                });
                return `${distance} km`;
            }
        }
    };

    return metrics.map((metric) => ({
        id: metric.id,
        label: metric.label,
        value: formatValue(metric),
    }));
}
