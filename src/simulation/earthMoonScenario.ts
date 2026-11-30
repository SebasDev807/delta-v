import {
    EARTH_MASS,
    EARTH_MOON_DISTANCE,
    EARTH_RADIUS,
    G,
    MOON_MASS,
    MOON_RADIUS,
} from "../physics/constants";
import type { Scenario } from "./Scenario";

const totalMass = EARTH_MASS + MOON_MASS;
const earthDistance = (MOON_MASS / totalMass) * EARTH_MOON_DISTANCE;
const moonDistance = (EARTH_MASS / totalMass) * EARTH_MOON_DISTANCE;
const omega = Math.sqrt((G * totalMass) / EARTH_MOON_DISTANCE ** 3);

/** Órbita circular idealizada Tierra–Luna en el sistema baricéntrico. */
export const earthMoonScenario: Scenario = {
    physicsDt: 60,
    bodies: [
        {
            id: "earth",
            name: "Tierra",
            mass: EARTH_MASS,
            radius: EARTH_RADIUS,
            position: { x: -earthDistance, y: 0 },
            velocity: { x: 0, y: -omega * earthDistance },
        },
        {
            id: "moon",
            name: "Luna",
            mass: MOON_MASS,
            radius: MOON_RADIUS,
            position: { x: moonDistance, y: 0 },
            velocity: { x: 0, y: omega * moonDistance },
        },
    ],
};
