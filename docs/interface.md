# Interfaz y controles

## Diseño actual

La interfaz utiliza un canvas de pantalla completa y paneles flotantes translúcidos para no ocultar el espacio de simulación. El HUD informa datos físicos y los controles modifican el reloj o la cámara.

### Paneles plegables

- En el encabezado, fuera de los paneles para que siempre estén disponibles, hay dos botones: «Ocultar datos» / «Mostrar datos» y «Ocultar controles» / «Mostrar controles». Exponen su estado con `aria-expanded` y apuntan a su panel con `aria-controls` (`orbital-data` y `simulation-controls`). Ambos usan `setupPanelToggle` en `main.ts`, que admite varios botones para un mismo panel: todos alternan y reflejan el mismo estado.
- Pantalla estrecha = `(max-width: 768px), (max-height: 500px)` (constante `NARROW_SCREEN_QUERY`, repetida en `style.css`); incluye los móviles en horizontal.
- Estado inicial: los controles se abren en escritorio y empiezan cerrados en pantallas estrechas; los datos orbitales empiezan siempre visibles. Mientras el usuario no pulse un botón, su panel sigue al punto de corte; tras su elección, redimensionar la ventana ya no lo cambia.
- Ocultar usa el atributo `hidden`: el contenido sale del orden de tabulación, pero no se destruye, así que los controles conservan sus valores. La pausa, la cámara y la simulación no se ven afectadas.
- Si la simulación se detiene por `CoincidentBodiesError`, el panel de datos se abre automáticamente, porque contiene el aviso que pide reiniciar.
- Encabezado y paneles viven en una capa en columna (`.overlay-layer`). Los paneles ocupan como máximo la altura restante y se desplazan en vertical, sin scroll horizontal.
- En pantallas estrechas los controles viven en una barra inferior fija (`.controls-dock`), que sustituye al botón de controles del encabezado. La barra compacta (`.dock-bar`) contiene «Mostrar/Ocultar controles» y un acceso directo a «Pausar» / «Reanudar», que comparte manejador y estado con el botón del panel. Al abrir, el panel crece hacia arriba sobre la barra: el dock completo mide como máximo el 40 % del alto visible (`40dvh`) y el panel se desplaza internamente, así que el canvas sigue visible y el botón para ocultar queda siempre a mano. Respeta el área segura (`env(safe-area-inset-*)`, con `viewport-fit=cover` en `index.html`). En escritorio `.controls-dock` usa `display: contents` y la barra no se muestra.
- En pantallas estrechas los paneles usan todo el ancho y los datos orbitales se muestran como barra superior compacta: rejilla de métricas, fondo opaco y `position: sticky`, para que sigan visibles mientras los controles se desplazan por debajo. El título «Datos orbitales» queda solo para lectores de pantalla.
- En móvil (≤ 560 px) el encabezado se compacta en dos filas (título y estado; debajo, el botón de datos a todo el ancho) y oculta el subtítulo. Con poco alto (≤ 500 px, móvil horizontal) el encabezado también oculta el subtítulo y reduce su relleno.

## Interacciones

| Control | Efecto |
|---|---|
| Arrastrar el canvas | Mueve el centro de la cámara en coordenadas físicas |
| Rueda del ratón | Zoom alrededor del cursor |
| Clic en Tierra/Luna | Activa seguimiento del cuerpo seleccionado |
| Selector de cámara | Libre / Tierra / Luna |
| Ocultar / Mostrar datos | Pliega o despliega el panel de datos orbitales sin alterar la simulación |
| Ocultar / Mostrar controles | Pliega o despliega el panel de controles sin alterar la simulación |
| Pausar | Detiene la integración física, no la cámara |
| Reiniciar | Restaura condiciones iniciales y limpia trayectorias |
| Velocidad temporal | Cambia segundos simulados por segundo real |
| Acercar / Alejar | Zoom alrededor del centro del canvas |
| Restablecer cámara | Vuelve al origen baricéntrico y a la escala inicial |
| Interruptores de vectores | Activa u oculta velocidad y aceleración |
| Deslizadores vectoriales | Cambian exclusivamente la longitud visual de las flechas |

## Datos del HUD

- Tiempo simulado en días.
- Distancia entre centros de Tierra y Luna en kilómetros.
- Rapidez relativa Tierra–Luna en km/s.
- Energía mecánica total en julios.
- Error relativo porcentual de energía respecto al estado inicial.

## Visualización de vectores

- Verde: velocidad (`m/s`).
- Naranja: aceleración (`m/s²`).
- En cámara libre, los vectores corresponden al sistema baricéntrico.
- En seguimiento, las flechas representan diferencias respecto al cuerpo seleccionado.

**Importante:** las longitudes de flechas no tienen la misma escala porque velocidad y aceleración tienen distintas dimensiones físicas.

## Mejoras visuales conocidas

- Las trayectorias se actualizan desde el render; sería preferible muestrearlas a intervalos fijos de tiempo simulado.
- La rejilla no tiene aún rotulación de escala física.
- Los controles necesitan aún refinamiento para dispositivos táctiles (tamaño de objetivos, gestos de zoom).
- El canvas puede mejorarse para pantallas de alta densidad de píxeles (`devicePixelRatio`).
- Conviene separar progresivamente el controlador de cámara y el HUD del archivo `main.ts`.
