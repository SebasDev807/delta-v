import {
    G,
    EARTH_MASS,
    EARTH_MOON_DISTANCE,
    EARTH_RADIUS, MOON_MASS,
    MOON_RADIUS
} from "../physics/constants";

import { calculateAccelerations, velocityVerlet } from "../physics/integrator";
import type { CelestialBody } from "./CelestialBody";

/**
 * Representa el sistema gravitacional de la Tierra y la Luna.
 * 
 * @remarks
 * Inicializa ambos cuerpos en una orbita circular
 * idealizada alrededor de su baricentro.
 * 
 * 
 * No considera la influencia gravitacional del Sol ni de otros cuerpos celestes.
 * 
 */
export class Simulation {

    public readonly bodies: CelestialBody[] = [];
    #simulatedSeconds = 0;

    /**
     * Crea el escenario baricéntrico con sus aceleraciones gravitatorias iniciales.
     */
    constructor() {
        this.reset();
    }

    /** Tiempo simulado en segundos acumulado por los pasos completados. */
    public get simulatedSeconds(): number {
        return this.#simulatedSeconds;
    }

    /** Restaura las condiciones iniciales en unidades del SI y pone el reloj a cero. */
    public reset(): void {
        const totalMass = EARTH_MASS + MOON_MASS;
        const distance = EARTH_MOON_DISTANCE;

        //Distancias al baricentro
        const earthDistance = (MOON_MASS / totalMass) * distance;
        const moonDistance = (EARTH_MASS / totalMass) * distance;

        // Velocidad angular de la orbita circular
        const omega = Math.sqrt(
            (G * totalMass) / (distance ** 3)
        )

        console.log("Velocidad angular:", omega);
        console.log("Velocidad Tierra:", omega * earthDistance);
        console.log("Velocidad Luna:", omega * moonDistance);

        const earth: CelestialBody = {
            name: "Tierra",
            mass: EARTH_MASS,
            radius: EARTH_RADIUS,
            position: { x: -earthDistance, y: 0 },
            velocity: { x: 0, y: -omega * earthDistance },
            acceleration: { x: 0, y: 0 },
            color: "#3b82f6",
        }

        const moon: CelestialBody = {
            name: "Luna",
            mass: MOON_MASS,
            radius: MOON_RADIUS,
            position: { x: moonDistance, y: 0 },
            velocity: { x: 0, y: omega * moonDistance },
            acceleration: { x: 0, y: 0 },
            color: "#d1d5db",
        }

        const bodies = [earth, moon];
        calculateAccelerations(bodies).forEach((acceleration, index) => {
            bodies[index].acceleration = acceleration;
        });

        this.bodies.splice(0, this.bodies.length, ...bodies);
        this.#simulatedSeconds = 0;
    }

    /**
     * Avanza el sistema Tierra–Luna. Si falla el paso, restaura todos los vectores
     * al estado anterior y conserva el tiempo simulado.
     *
     * @param dt - Intervalo de integración en segundos, positivo y finito.
     * @throws El error original del integrador, incluida una distancia nula entre cuerpos.
     */
    public update(dt: number): void {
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



































