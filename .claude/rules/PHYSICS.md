---
paths:
  - "src/physics/**/*.ts"
  - "src/simulation/**/*.ts"
---

# Reglas de física (no negociables)

Detalles en `docs/physics.md` (ecuaciones y validación) y `docs/architecture.md` (responsabilidades y orden de actualización).

- Utiliza unidades del SI en todo el código de física: m, kg, s, m/s, m/s², J.
- Integrador: Velocity Verlet (`src/physics/integrator.ts`). Actualiza **todas** las posiciones, recalcula las aceleraciones y, finalmente, actualiza las velocidades.
- El paso fijo `physicsDt` lo define cada escenario (`Scenario.physicsDt`); Tierra–Luna usa 60 s (`src/simulation/earthMoonScenario.ts`). `Simulation.update(dt?)` usa ese paso por defecto y acepta otro `dt` positivo y finito (lo usan las pruebas de convergencia).
- No modifiques el integrador, las constantes, las unidades ni las condiciones iniciales sin solicitar confirmación previa. No realices «correcciones» de forma silenciosa (sin suavizado, sin limitar distancias).
- Una distancia de cero entre cuerpos debe provocar un error de forma intencionada, ya que no existen colisiones: `gravitationalAcceleration` lanza `CoincidentBodiesError`.
- Invariantes de `Simulation`: al menos dos cuerpos con identificadores únicos y no vacíos; un paso fallido restaura posiciones, velocidades y aceleraciones y no avanza `simulatedSeconds`; `reset()` recalcula las aceleraciones iniciales y pone el reloj a cero.
- Las condiciones iniciales viven en `src/simulation/`; las escalas, colores y métricas del HUD no (van en `src/rendering/scenarioPresentation.ts`).

## Pruebas de física
- Cada funcionalidad física relevante debe contar con una prueba verificable en un `*.test.ts` junto al módulo (`src/physics/physics.test.ts`, `src/simulation/Simulation.test.ts`).
- Si una prueba física falla, aplica la regla general de `AGENTS.md`: informa de ello y no ajustes tolerancias.
