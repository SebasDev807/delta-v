# AGENTS.md — Delta V

Simulador de órbitas newtonianas en 2D (prototipo Tierra-Luna) desarrollado con Vite y TypeScript puro (*vanilla*), renderizado mediante Canvas 2D.

Este archivo es la fuente única de las reglas generales. Las reglas específicas por módulo están en `.claude/rules/`:
- `.claude/rules/PHYSICS.md` — `src/physics/` y `src/simulation/`.
- `.claude/rules/RENDERING.md` — `src/rendering/`, `src/main.ts`, `src/style.css` e `index.html`.

## Lectura obligatoria antes de comenzar a trabajar
- `docs/architecture.md` — módulos, responsabilidades y orden de actualización.
- `docs/physics.md` — ecuaciones, unidades, condiciones iniciales y validación.
- `docs/interface.md` — controles, HUD y convenciones visuales.
- `docs/roadmap.md` — tareas completadas, próximos pasos y elementos actualmente **aplazados**.
## Comandos
- Instalación: `pnpm install` (utiliza siempre `pnpm`; no emplees `npm` ni `yarn`)
- Desarrollo: `pnpm dev`
- Construcción (*build*) y verificación de tipos: `pnpm build` (ejecuta `tsc && vite build`; `tsc` no emite archivos, solo comprueba tipos)
- Pruebas: `pnpm test` (ejecuta `vitest run` sobre los `*.test.ts` situados junto a cada módulo)
Antes de marcar una tarea como completada: `pnpm build` y `pnpm test` deben ejecutarse sin errores.

## Estructura
- `src/physics/` — constantes, gravedad, integrador, diagnósticos. Física pura.
- `src/simulation/` — `CelestialBody` (estado), `Scenario` y escenarios concretos (condiciones iniciales), `Simulation` (escena y progresión).
- `src/rendering/` — `Renderer` (cámara, coordenadas, dibujo), HUD y configuración de presentación por escenario.
- `src/main.ts` — composición, eventos, reloj y HUD en el DOM.
- `dist/` — resultado de la compilación. No editar manualmente.
La tabla completa de responsabilidades por archivo está en `docs/architecture.md`.
## Reglas de arquitectura
- Dirección de dependencias: `main.ts` → `rendering/` → `simulation/` → `physics/`; cada capa solo importa de las que están a su derecha. Única excepción: `physics/` importa tipos (`import type`) de `simulation/CelestialBody`.
- `src/physics/` y `src/simulation/` no deben importar nada de `rendering/`, ni interactuar con el DOM o el Canvas.
- La cámara (seguimiento, desplazamiento, zoom) nunca debe modificar el estado físico.
- Distingue siempre entre escalas físicas y escalas gráficas (píxeles por unidad).
- Coordenadas del mundo: metros, con +Y hacia arriba. Coordenadas de pantalla: píxeles CSS, con +Y hacia abajo.
## Estilo de código
- Utiliza TypeScript en modo estricto; evita el uso de `any`.
- Respeta las opciones de `tsconfig.json`: `erasableSyntaxOnly` (sin *parameter properties*, `enum` ni `namespace`), `verbatimModuleSyntax` (usa `import type` para importar solo tipos) y `noUnusedLocals`/`noUnusedParameters`.
- Emplea TSDoc para funciones, clases e interfaces relevantes: describe unidades, invariantes, excepciones y límites. No incluyas comentarios sobre lo evidente.
- Los comentarios y la documentación deben estar en español.
## Pruebas
- Si una prueba falla, **informa de ello**; no modifiques las tolerancias ni la propia prueba para que pase sin una explicación. Podría tratarse de un error real en el simulador.
## Alcance
- Trabaja únicamente en lo que se ha solicitado. No implementes funcionalidades marcadas para una «versión futura» o el «largo plazo» en la hoja de ruta, a menos que se te pida explícitamente.
- No añadas dependencias sin aprobación previa (ya se ha concedido una excepción para Vitest como dependencia de desarrollo).
- Si un cambio afecta a la arquitectura o a la física descritas en `docs/`, actualiza la documentación correspondiente como parte del mismo cambio.
