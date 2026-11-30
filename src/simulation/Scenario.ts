import type { CelestialBody, Vector2D } from "./CelestialBody";

/** Cuerpo simulado con un identificador estable dentro del escenario. */
export interface ScenarioBody extends CelestialBody {
    readonly id: string;
}

/** Condiciones iniciales en SI. La simulación calcula la aceleración. */
export type InitialBody = Readonly<Omit<ScenarioBody, "position" | "velocity" | "acceleration">> & {
    readonly position: Readonly<Vector2D>;
    readonly velocity: Readonly<Vector2D>;
};

/** Definición física de al menos dos cuerpos con identificadores únicos y no vacíos. */
export interface Scenario {
    readonly bodies: readonly InitialBody[];
    /** Paso fijo en segundos, positivo y finito. */
    readonly physicsDt: number;
}
