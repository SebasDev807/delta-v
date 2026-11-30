import { calculateAccelerations, velocityVerlet } from "../physics/integrator";
import { earthMoonScenario } from "./earthMoonScenario";
import type { InitialBody, Scenario, ScenarioBody } from "./Scenario";

/** Evoluciona los cuerpos de un escenario gravitacional en unidades del SI. */
export class Simulation {

    public readonly bodies: ScenarioBody[] = [];
    /** Paso fijo del escenario en segundos. */
    public readonly physicsDt: number;
    readonly #initialBodies: readonly InitialBody[];
    #simulatedSeconds = 0;

    /**
     * Crea una escena independiente con sus aceleraciones gravitatorias iniciales.
     * @param scenario - Condiciones físicas. Por defecto se usa Tierra–Luna.
     * @throws {RangeError} Si hay menos de dos cuerpos o el paso no es positivo y finito.
     * @throws {Error} Si los identificadores no son únicos y no vacíos o hay cuerpos coincidentes.
     */
    constructor(scenario: Scenario = earthMoonScenario) {
        if (scenario.bodies.length < 2) {
            throw new RangeError("El escenario debe incluir al menos dos cuerpos.");
        }
        if (!Number.isFinite(scenario.physicsDt) || scenario.physicsDt <= 0) {
            throw new RangeError("El paso del escenario debe ser positivo y finito.");
        }
        const ids = new Set(scenario.bodies.map((body) => body.id));
        if (ids.has("") || ids.size !== scenario.bodies.length) {
            throw new Error("Los identificadores de los cuerpos deben ser únicos y no vacíos.");
        }

        this.physicsDt = scenario.physicsDt;
        this.#initialBodies = scenario.bodies.map((body) => ({
            ...body,
            position: { ...body.position },
            velocity: { ...body.velocity },
        }));
        this.reset();
    }

    /** Tiempo simulado en segundos acumulado por los pasos completados. */
    public get simulatedSeconds(): number {
        return this.#simulatedSeconds;
    }

    /** Restaura las condiciones iniciales en unidades del SI y pone el reloj a cero. */
    public reset(): void {
        const bodies = this.#initialBodies.map((body): ScenarioBody => ({
            ...body,
            position: { ...body.position },
            velocity: { ...body.velocity },
            acceleration: { x: 0, y: 0 },
        }));

        calculateAccelerations(bodies).forEach((acceleration, index) => {
            bodies[index].acceleration = acceleration;
        });

        this.bodies.splice(0, this.bodies.length, ...bodies);
        this.#simulatedSeconds = 0;
    }

    /**
     * Avanza el sistema gravitacional. Si falla el paso, restaura todos los vectores
     * al estado anterior y conserva el tiempo simulado.
     *
     * @param dt - Intervalo de integración en segundos, positivo y finito. Por defecto usa el del escenario.
     * @throws El error original del integrador, incluida una distancia nula entre cuerpos.
     */
    public update(dt: number = this.physicsDt): void {
        const previousState = this.bodies.map((body) => ({
            body,
            position: { ...body.position },
            velocity: { ...body.velocity },
            acceleration: { ...body.acceleration },
        }));

        try {
            velocityVerlet(this.bodies, dt);
        } catch (error) {
            for (const { body, position, velocity, acceleration } of previousState) {
                Object.assign(body.position, position);
                Object.assign(body.velocity, velocity);
                Object.assign(body.acceleration, acceleration);
            }
            throw error;
        }

        this.#simulatedSeconds += dt;
    }
}



































