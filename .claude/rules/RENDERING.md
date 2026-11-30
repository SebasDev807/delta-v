---
paths:
  - "src/rendering/**/*.ts"
  - "src/main.ts"
  - "src/style.css"
  - "index.html"
---

# Reglas de renderizado e interfaz

Detalles en `docs/interface.md` (controles, HUD, vectores) y `docs/architecture.md` (coordenadas, sistemas de referencia y orden de actualización).

- El renderizado y la interfaz solo leen el estado físico: la cámara, el seguimiento, el desplazamiento, el zoom y los deslizadores de vectores nunca escriben en los cuerpos.
- Escalas gráficas separadas de las físicas: `camera.metersPerPixel` (m/px), `velocityScale` (px por m/s), `accelerationScale` (px por m/s²) y el radio mínimo visible son convenciones de dibujo.
- `worldToScreen` y `screenToWorld` deben seguir siendo inversas exactas; el eje Y se invierte entre mundo y pantalla.
- Los vectores relativos al cuerpo seguido son solo una resta al dibujar; las trayectorias se guardan en coordenadas del mundo.
- `scenarioPresentation.ts` contiene únicamente configuración visual (encuadre inicial, colores, etiquetas, métricas del HUD), nunca condiciones iniciales.
- `hud.ts` calcula y formatea filas sin acceder al DOM; mantén esa pureza y su prueba en `hud.test.ts`.
- `main.ts` compone los módulos y programa los pasos con un acumulador sobre `simulation.physicsDt`; no reimplementa gravedad ni integración. Ante `CoincidentBodiesError` pausa y pide reiniciar.
