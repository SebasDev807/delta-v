# Arquitectura del simulador

## Objetivo

Separar **modelo físico**, **estado de simulación**, **representación** e **interacción** para poder ampliar el simulador sin acoplarlo a una interfaz específica.

## Flujo general

```mermaid
flowchart TD
    UI[Interfaz y eventos - main.ts] --> CLOCK[Reloj de simulación]
    CLOCK --> SIM[Simulation.ts]
    SCENE[Definición física del escenario] --> SIM
    PRESENTATION[Configuración de presentación] --> UI
    SIM --> INT[integrator.ts - Velocity Verlet]
    INT --> GRAV[gravity.ts - aceleración gravitacional]
    SIM --> BODY[CelestialBody.ts - estado de cuerpos]
    BODY --> RENDER[Renderer.ts - Canvas y cámara]
    BODY --> DIAG[diagnostics.ts - magnitudes]
    RENDER --> UI
    DIAG --> UI
```

## Responsabilidades

| Módulo | Función | No debería hacer |
|---|---|---|
| `physics/constants.ts` | Definir constantes en SI | Leer el DOM |
| `physics/gravity.ts` | Calcular aceleración entre cuerpos | Dibujar flechas |
| `physics/integrator.ts` | Actualizar posiciones y velocidades con paso fijo | Gestionar botones |
| `physics/diagnostics.ts` | Calcular distancia, rapidez relativa y energía | Modificar la escena |
| `simulation/CelestialBody.ts` | Declarar propiedades y vectores de un cuerpo | Ejecutar física por sí mismo |
| `simulation/Scenario.ts` | Definir cuerpos y condiciones iniciales en SI, y el paso fijo en segundos | Definir métricas o escalas gráficas |
| `simulation/Simulation.ts` | Construir y actualizar los cuerpos del escenario y registrar el tiempo de los pasos completados | Manejar Canvas |
| `rendering/scenarioPresentation.ts` | Configurar escala inicial, colores, seguimiento y métricas del HUD por escenario | Configurar condiciones iniciales |
| `rendering/hud.ts` | Calcular y formatear las filas solicitadas a partir del estado físico | Modificar la escena o el DOM |
| `rendering/Renderer.ts` | Transformar coordenadas, renderizar, cámara, selección y trayectorias | Cambiar masas o fuerzas |
| `main.ts` | Componer módulos, eventos y panel, y programar pasos a partir del tiempo real | Reimplementar la gravedad |
| `style.css` | Diseño flotante y estados visuales | Calcular órbitas |

## Orden de actualización

1. Medir delta de tiempo real mediante `requestAnimationFrame`.
2. Acumular el tiempo físico según `timeScale`.
3. Ejecutar pasos fijos `physicsDt` definidos por el escenario mediante Velocity Verlet. En Tierra–Luna son de 60 s.
4. Sincronizar la cámara con el cuerpo seguido si corresponde.
5. Renderizar cuerpos, trayectorias, rejilla, baricentro y vectores.
6. Actualizar los indicadores científicos.

## Coordenadas

- **Mundo:** metros, con +Y hacia arriba.
- **Pantalla:** píxeles CSS, con +Y hacia abajo.
- `worldToScreen`: centro de cámara y escala de metros/píxel.
- `screenToWorld`: transformación inversa usada para zoom al cursor.
- `pan`: cambia el centro de la cámara; no modifica posiciones físicas.
- La configuración visual expresa la escala inicial como los metros visibles a lo largo del lado más corto del lienzo. Para Tierra–Luna se usan 2,5 veces la separación inicial.

## Sistemas de referencia

- Tierra–Luna, el escenario incluido, usa posiciones y velocidades iniciales baricéntricas.
- Seguir un cuerpo **solo traslada la cámara**.
- Las flechas de velocidad/aceleración pueden dibujarse relativas al cuerpo seguido restando sus vectores.
- El historial de trayectorias se guarda en coordenadas del mundo: no constituye una trayectoria relativa recalculada en cada instante.
- Las métricas de distancia y rapidez relativa identifican los dos cuerpos por ID. La energía se calcula sobre todo el escenario.

## Convención documental

Aplicar TSDoc a las funciones, clases, interfaces y componentes relevantes. Describir unidades, invariantes, excepciones y límites del método; evitar comentar únicamente lo que ya dice el código.
