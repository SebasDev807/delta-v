# Diagnóstico de Delta V

La revisión contrastó `AGENTS.md` y los cuatro documentos de `docs/` con la implementación de `src/`. La separación entre física y renderizado y el orden de actualización de Velocity Verlet coinciden con la arquitectura descrita. El simulador usa un paso fijo de 60 s y la cámara opera sobre el estado visual. [Arquitectura](../docs/architecture.md#orden-de-actualización) · [Ciclo principal](../src/main.ts#L819)

## Discrepancias

- **Cuerpos coincidentes.** La documentación exige que la distancia cero provoque un error. La función de gravedad devuelve un vector cero y Velocity Verlet puede completar el paso. Si los cuerpos siguen coincidiendo, el cálculo posterior de energía sí lanza un error. Se reprodujo con dos cuerpos inmóviles en la misma posición. [AGENTS.md](../AGENTS.md#L26) · [Modelo físico](../docs/physics.md#L82) · [Gravedad](../src/physics/gravity.ts#L35) · [Energía](../src/physics/diagnostics.ts#L90)
- **Masa terrestre.** El modelo físico especifica `5.9722e24 kg`. La implementación usa `5.972e24 kg` tanto para la masa terrestre de la escena como para calcular la órbita inicial. [Modelo físico](../docs/physics.md#L24) · [Constantes](../src/physics/constants.ts#L3) · [Escena inicial](../src/simulation/Simulation.ts#L31)
- **Zoom con seguimiento activo.** La documentación describe el zoom de rueda alrededor del cursor sin distinguir modos. La cámara libre conserva ese anclaje. En seguimiento, el siguiente fotograma vuelve a centrar la cámara en el cuerpo y se pierde el anclaje. Se comprobó con la simulación pausada y un Canvas simulado. [Controles](../docs/interface.md#L12) · [Rueda](../src/main.ts#L592) · [Seguimiento en cada fotograma](../src/main.ts#L837)

## Comportamientos omitidos o parcialmente documentados

- **Aceleración inicial.** Ambos cuerpos parten con aceleración cero al crear la escena o reconstruirla desde el botón **Reiniciar**. Las flechas de aceleración pueden dibujarse a partir del primer paso físico, que calcula la gravedad antes de avanzar las posiciones. El reinicio se implementa actualmente en `main.ts` creando otra instancia. [Vectores](../docs/interface.md#L31) · [Escena inicial](../src/simulation/Simulation.ts#L48) · [Integrador](../src/physics/integrator.ts#L75) · [Reinicio](../src/main.ts#L736)
- **Reloj y trayectorias.** El reloj contabiliza como máximo 0,1 s reales por fotograma, de modo que la velocidad efectiva puede quedar por debajo de la seleccionada. Las trayectorias se muestrean por fotograma incluso en pausa. Tras 600 fotogramas pausados, las posiciones repetidas reemplazan todo el historial anterior. La documentación ya indica que el muestreo depende del renderizado. [Interfaz](../docs/interface.md#L40) · [Reloj](../src/main.ts#L819) · [Muestreo](../src/rendering/Renderer.ts#L217)
- **Error energético.** La fórmula documentada exige `E₀ ≠ 0`. El HUD divide directamente por `initialEnergy`. La energía inicial del escenario Tierra–Luna actual es distinta de cero. [Modelo físico](../docs/physics.md#L70) · [HUD](../src/main.ts#L710)
- **Convenciones de documentación.** `CelestialBody` y `Vector2D` tienen descripciones en inglés. Los campos de `CelestialBody` carecen de unidades documentadas. [AGENTS.md](../AGENTS.md#L32) · [Tipos de simulación](../src/simulation/CelestialBody.ts#L1)

## Comprobaciones numéricas

Con pasos de 60 s durante 30 días simulados, la separación Tierra–Luna se desvió de la inicial como máximo **4,92 m**. El error energético relativo al final fue **1,04 × 10⁻¹² %**. Durante la ejecución, el máximo de `abs((E − E₀) / E₀)` fue **1,41 × 10⁻¹⁴** con pasos de 60 s y **3,17 × 10⁻¹⁴** con pasos de 30 s.

Frente a la solución circular analítica, el error de la posición relativa al cabo de 30 días fue **19,77 m** con pasos de 60 s y **4,94 m** con pasos de 30 s. El cociente de errores fue aproximadamente **4,00**, coherente con la convergencia de segundo orden de Velocity Verlet.

En la revisión inicial pasaron la comprobación estricta de TypeScript y la compilación de Vite en memoria.
