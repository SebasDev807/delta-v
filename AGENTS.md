# AGENTS.md — Delta V

Simulador de órbitas newtonianas en 2D (prototipo Tierra-Luna) desarrollado con Vite y TypeScript puro (*vanilla*), renderizado mediante Canvas 2D.

## Lectura obligatoria antes de comenzar a trabajar
- `docs/architecture.md` — módulos, responsabilidades y orden de actualización.
- `docs/physics.md` — ecuaciones, unidades, condiciones iniciales y validación.
- `docs/interface.md` — controles, HUD y convenciones visuales.
- `docs/roadmap.md` — tareas completadas, próximos pasos y elementos actualmente **aplazados**.
## Comandos
- Instalación: `pnpm install` (utiliza siempre `pnpm`; no emplees `npm` ni `yarn`)
- Desarrollo: `pnpm dev`
- Construcción (*build*) y verificación de tipos: `pnpm build`
- Pruebas: `pnpm test` (pendiente de configuración con Vitest)
Antes de marcar una tarea como completada: el comando `pnpm build` debe ejecutarse sin errores; si existen pruebas, `pnpm test` también debe superarse correctamente.

## Estructura
- `src/physics/` — constantes, gravedad, integrador, diagnósticos. Física pura.
- `src/simulation/` — `CelestialBody` (estado) y `Simulation` (escena y progresión).
- `src/rendering/` — `Renderer` (cámara, coordenadas, dibujo).
- `src/main.ts` — composición, eventos, reloj y HUD.
- `dist/` — resultado de la compilación. No editar manualmente.
## Reglas de física (no negociables)
- Utiliza unidades del SI en todo el código de física: m, kg, s, m/s, m/s², J.
- Integrador: Velocity Verlet con un paso de tiempo fijo de `physicsDt = 60 s`. Actualiza **todas** las posiciones, recalcula las aceleraciones y, finalmente, actualiza las velocidades.
- No modifiques el integrador, las constantes, las unidades ni las condiciones iniciales sin solicitar confirmación previa. Una distancia de cero entre cuerpos debe provocar un error de forma intencionada (ya que no existen colisiones). No realices «correcciones» de forma silenciosa.
## Reglas de arquitectura
- `src/physics/` y `src/simulation/` no deben importar nada de `rendering/`, ni interactuar con el DOM o el Canvas.
- La cámara (seguimiento, desplazamiento, zoom) nunca debe modificar el estado físico.
- Distingue siempre entre escalas físicas y escalas gráficas (píxeles por unidad).
- Coordenadas del mundo: metros, con +Y hacia arriba. Coordenadas de pantalla: píxeles CSS, con +Y hacia abajo.
## Estilo de código
- Utiliza TypeScript en modo estricto; evita el uso de `any`.
- Emplea TSDoc para funciones, clases e interfaces relevantes: describe unidades, invariantes, excepciones y límites. No incluyas comentarios sobre lo evidente.
- Los comentarios y la documentación deben estar en español.
## Pruebas
- Cada funcionalidad física relevante debe contar con una prueba verificable.
- Si una prueba física falla, **informa de ello**; no modifiques las tolerancias ni la propia prueba para que pase sin una explicación. Podría tratarse de un error real en el simulador.
## Alcance
- Trabaja únicamente en lo que se ha solicitado. No implementes funcionalidades marcadas para una «versión futura» o el «largo plazo» en la hoja de ruta, a menos que se te pida explícitamente.
- No añadas dependencias sin aprobación previa (ya se ha concedido una excepción para Vitest como dependencia de desarrollo).
- Si un cambio afecta a la arquitectura o a la física descritas en `docs/`, actualiza la documentación correspondiente como parte del mismo cambio.