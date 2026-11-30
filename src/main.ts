
import "./style.css";

import { totalMechanicalEnergy } from "./physics/diagnostics";
import { CoincidentBodiesError } from "./physics/gravity";

import type { VectorReference } from "./rendering/interfaces";
import { formatHudRows } from "./rendering/hud";
import { earthMoonPresentation, type ScenarioPresentation } from "./rendering/scenarioPresentation";
import { earthMoonScenario } from "./simulation/earthMoonScenario";
import type { Scenario } from "./simulation/Scenario";
import { Simulation } from "./simulation/Simulation";
import { Renderer } from "./rendering/Renderer";

/**
 * Recupera un elemento HTML obligatorio de la interfaz.
 *
 * @typeParam T - Tipo concreto del elemento esperado.
 * @param selector - Selector CSS del elemento.
 * @returns Elemento encontrado.
 * @throws {Error} Si el selector no encuentra un elemento.
 */
function requireElement<T extends HTMLElement>(
  selector: string
): T {
  const element = document.querySelector<T>(selector);

  if (!element) {
    throw new Error(`Elemento no encontrado: ${selector}`);
  }

  return element;
}

/**
 * Consulta de medios que define una pantalla estrecha (coincide con `style.css`).
 * Incluye los móviles en horizontal, que superan los 768 px de ancho pero tienen poco alto.
 */
const NARROW_SCREEN_QUERY = "(max-width: 768px), (max-height: 500px)";

/** Textos del botón que muestra u oculta un panel. */
interface PanelToggleLabels {
  /** Texto cuando el panel está abierto (la acción es ocultarlo). */
  hide: string;
  /** Texto cuando el panel está cerrado (la acción es mostrarlo). */
  show: string;
}

/** Control programático de un panel plegable. */
interface PanelToggle {
  /** Abre el panel sin contarlo como elección del usuario. */
  open(): void;
}

/**
 * Hace que un panel flotante se pueda mostrar u ocultar con uno o varios botones externos.
 *
 * @param toggles - Botones fuera del panel; su `aria-controls` debe apuntar al `id` del panel.
 * Todos alternan el mismo estado y lo reflejan (p. ej. el del encabezado en escritorio
 * y el de la barra inferior en móvil).
 * @param panel - Panel que se muestra u oculta.
 * @param labels - Textos del botón en cada estado.
 * @param initialOpen - Decide el estado inicial según si la pantalla es estrecha.
 * @returns Control para abrir el panel desde el código.
 *
 * @remarks
 * Mientras el usuario no pulse el botón, el panel sigue a `initialOpen` cuando
 * se cruza el punto de corte; tras su primera elección, redimensionar ya no lo cambia.
 *
 * Ocultar usa el atributo `hidden`, que saca el contenido del orden de
 * tabulación sin destruirlo: valores de controles, pausa y cámara se conservan.
 */
function setupPanelToggle(
  toggles: readonly HTMLButtonElement[],
  panel: HTMLElement,
  labels: PanelToggleLabels,
  initialOpen: (isNarrow: boolean) => boolean
): PanelToggle {
  const narrowScreen = window.matchMedia(NARROW_SCREEN_QUERY);
  let userHasChosen = false;
  let isOpen = true;

  const setOpen = (open: boolean): void => {
    isOpen = open;
    panel.hidden = !open;
    for (const toggle of toggles) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? labels.hide : labels.show;
    }
  };

  for (const toggle of toggles) {
    toggle.addEventListener("click", () => {
      userHasChosen = true;
      setOpen(!isOpen);
    });
  }

  narrowScreen.addEventListener("change", (event) => {
    if (!userHasChosen) setOpen(initialOpen(event.matches));
  });

  setOpen(initialOpen(narrowScreen.matches));

  return { open: () => setOpen(true) };
}

/**
 * Inicializa el simulador orbital y sus controles.
 *
 * @param scenario - Definición física del escenario.
 * @param presentation - Configuración del HUD y de la cámara.
 *
 * @remarks
 * Mantiene separado el tiempo físico del tiempo real
 * y utiliza un acumulador de tiempo con paso fijo.
 */
function main(scenario: Scenario, presentation: ScenarioPresentation): void {
  const app = requireElement<HTMLDivElement>("#app");
  const simulation = new Simulation(scenario);

  app.innerHTML = `
  <div class="app-shell">

    <!-- Lienzo principal -->
    <canvas id="orbital-canvas"></canvas>

    <!-- Capa de interfaz superpuesta al lienzo -->
    <div class="overlay-layer">

    <!-- Encabezado flotante -->
    <header class="floating-header">
      <div>
        <h1>Delta V</h1>
        <p>Laboratorio de mecánica orbital</p>
      </div>

      <div class="header-actions">
        <span id="status" class="status-badge">
          En ejecución
        </span>

        <!-- Botones fuera de los paneles para que siempre estén disponibles -->
        <button
          id="data-toggle"
          class="panel-toggle"
          type="button"
          aria-controls="orbital-data"
          aria-expanded="true"
        >
          Ocultar datos
        </button>

        <button
          id="controls-toggle"
          class="panel-toggle"
          type="button"
          aria-controls="simulation-controls"
          aria-expanded="true"
        >
          Ocultar controles
        </button>
      </div>
    </header>

    <!-- Contenedor de paneles flotantes -->
    <div class="floating-sidebar">

      <!-- Panel de información orbital -->
      <aside id="orbital-data" class="floating-panel" aria-label="Datos orbitales">
        <h2>Datos orbitales</h2>
        <div id="simulation-error" class="simulation-error" role="alert"></div>
      </aside>

      <!--
        Dock de controles: en escritorio no genera caja (display: contents);
        en móvil es una barra inferior fija que se expande hacia arriba.
      -->
      <div class="controls-dock">

      <!-- Panel de controles -->
      <section id="simulation-controls" class="floating-controls" aria-label="Controles">
        <h2>Controles</h2>

        <!-- Control de simulación -->
        <div class="controls-grid">
          <button id="pause" type="button">
            Pausar
          </button>

          <button id="reset" type="button">
            Reiniciar
          </button>
        </div>

        <!-- Velocidad temporal -->
        <label for="time-scale">
          Velocidad temporal
        </label>

        <select id="time-scale">
          <option value="3600">
            1 hora/s
          </option>

          <option value="21600">
            6 horas/s
          </option>

          <option value="86400" selected>
            1 día/s
          </option>

          <option value="172800">
            2 días/s
          </option>
        </select>

        <!-- Zoom de cámara -->
        <label>Zoom de cámara</label>

        <div class="controls-grid">
          <button id="zoom-in" type="button">
            Acercar +
          </button>

          <button id="zoom-out" type="button">
            Alejar −
          </button>
        </div>

        <button id="reset-camera" type="button">
          Restablecer cámara
        </button>

        <!-- Seguimiento de cámara -->
        <label for="camera-target">
          Seguimiento de cámara
        </label>

        <select id="camera-target">
          <option value="">
            Cámara libre
          </option>
        </select>

        <!-- Controles de vectores físicos -->
        <div class="vector-section">
          <h2>Vectores físicos</h2>

          <!-- Vector de velocidad -->
          <label class="vector-toggle">
            <input
              type="checkbox"
              id="show-velocity"
              checked
            />

            <span
              class="vector-dot velocity-dot"
              aria-hidden="true"
            ></span>

            Mostrar velocidad
          </label>

          <!-- Vector de aceleración -->
          <label class="vector-toggle">
            <input
              type="checkbox"
              id="show-acceleration"
              checked
            />

            <span
              class="vector-dot acceleration-dot"
              aria-hidden="true"
            ></span>

            Mostrar aceleración
          </label>

          <!-- Escala del vector de velocidad -->
          <label for="velocity-scale">
            Escala de velocidad
          </label>

          <input
            id="velocity-scale"
            type="range"
            min="0.01"
            max="0.25"
            step="0.01"
            value="0.07"
          />

          <!-- Escala del vector de aceleración -->
          <label for="acceleration-scale">
            Escala de aceleración
          </label>

          <input
            id="acceleration-scale"
            type="range"
            min="5000"
            max="100000"
            step="5000"
            value="20000"
          />

          <!-- Sistema de referencia vectorial -->
          <p
            id="vector-reference-label"
            class="vector-note"
          >
            Referencia: baricentro
          </p>
        </div>
      </section>

      <!-- Barra compacta inferior, solo visible en móvil -->
      <div class="dock-bar">
        <button
          id="dock-controls-toggle"
          class="panel-toggle"
          type="button"
          aria-controls="simulation-controls"
          aria-expanded="true"
        >
          Ocultar controles
        </button>

        <button id="dock-pause" class="panel-toggle" type="button">
          Pausar
        </button>
      </div>

      </div>

    </div>
    </div>
  </div>
`;

  const canvas =
    requireElement<HTMLCanvasElement>("#orbital-canvas");

  const pauseButton =
    requireElement<HTMLButtonElement>("#pause");

  // Acceso directo a la pausa en la barra inferior móvil.
  const dockPauseButton =
    requireElement<HTMLButtonElement>("#dock-pause");

  const resetButton =
    requireElement<HTMLButtonElement>("#reset");

  const timeScaleSelect =
    requireElement<HTMLSelectElement>("#time-scale");

  const renderer = new Renderer(canvas, presentation.bodyColors);

  const hud = requireElement<HTMLElement>("#orbital-data");
  const hudValues = presentation.hudMetrics.map(({ id, label }) => {
    const row = document.createElement("div");
    row.className = "metric";
    const caption = document.createElement("span");
    caption.textContent = label;
    const value = document.createElement("strong");
    value.id = id;
    row.append(caption, value);
    hud.append(row);
    return value;
  });

  const velocityCheckbox =
    requireElement<HTMLInputElement>("#show-velocity");

  const accelerationCheckbox =
    requireElement<HTMLInputElement>("#show-acceleration");

  const velocityScaleInput =
    requireElement<HTMLInputElement>("#velocity-scale");

  const accelerationScaleInput =
    requireElement<HTMLInputElement>("#acceleration-scale");

  /**
   * Sincroniza las opciones visuales del renderizador
   * con los controles de la interfaz.
   *
   * @remarks
   * Únicamente modifica opciones de presentación;
   * no modifica valores físicos de los cuerpos.
   */
  const updateVectorOptions = (): void => {
    renderer.vectorOptions.showVelocity =
      velocityCheckbox.checked;

    renderer.vectorOptions.showAcceleration =
      accelerationCheckbox.checked;

    renderer.vectorOptions.velocityScale =
      Number(velocityScaleInput.value);

    renderer.vectorOptions.accelerationScale =
      Number(accelerationScaleInput.value);
  };

  velocityCheckbox.addEventListener(
    "change",
    updateVectorOptions
  );

  accelerationCheckbox.addEventListener(
    "change",
    updateVectorOptions
  );

  velocityScaleInput.addEventListener(
    "input",
    updateVectorOptions
  );

  accelerationScaleInput.addEventListener(
    "input",
    updateVectorOptions
  );

  updateVectorOptions();



  let cameraTargetId: string | null = null;
  const cameraTarget =
    requireElement<HTMLSelectElement>("#camera-target");
  const vectorReferenceLabel = requireElement<HTMLElement>("#vector-reference-label");

  for (const { id, name } of simulation.bodies) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = presentation.followLabels?.get(id) ?? `Seguir ${name}`;
    cameraTarget.append(option);
  }

  const getTrackedBody = () => simulation.bodies.find((body) => body.id === cameraTargetId);

  /**
   * Cambia el cuerpo seguido, o activa la cámara libre si el ID es nulo.
   */
  const setCameraTarget = (id: string | null): void => {
    cameraTargetId = id;
    cameraTarget.value = id ?? "";
    vectorReferenceLabel.textContent = `Referencia: ${getTrackedBody()?.name ?? "baricentro"}`;
  };

  /**
   * Sincroniza el centro de la cámara con el cuerpo seguido.
   *
   * @remarks
   * Debe ejecutarse después de actualizar la física
   * y antes de renderizar el fotograma.
   *
   * En modo libre no modifica el centro de cámara.
   */
  const updateCameraTracking = (): void => {
    const target = getTrackedBody();
    if (target) renderer.setCameraCenter(target.position);
  };

  cameraTarget.addEventListener("change", () => {
    setCameraTarget(cameraTarget.value || null);
    updateCameraTracking();
  });


  /**
   * Obtiene los vectores de referencia correspondientes
   * al modo de cámara seleccionado.
   *
   * @returns Velocidad y aceleración de referencia,
   * expresadas en m/s y m/s² respectivamente.
   *
   * @remarks
   * En modo libre se utilizan los vectores del sistema
   * baricéntrico inicial.
   *
   * Al seguir un cuerpo se restan sus vectores a los
   * demás para visualizar el movimiento relativo.
   */
  const getVectorReference = (): VectorReference => {
    const target = getTrackedBody();
    if (!target) {
      return {
        velocity: { x: 0, y: 0 },
        acceleration: { x: 0, y: 0 },
      };
    }

    return {
      velocity: { ...target.velocity },
      acceleration: { ...target.acceleration },
    };
  };

  let activePointerId: number | null = null;
  let isDragging = false;

  let pointerStart = { x: 0, y: 0 };
  let lastPointerPosition = { x: 0, y: 0 };
  const DRAG_THRESHOLD = 5;

  /**
   * Obtiene la posición del puntero relativa al canvas.
   *
   * @param event - Evento de puntero del navegador.
   * @returns Coordenadas del puntero en píxeles CSS.
   */
  /**
  * Obtiene las coordenadas del puntero relativas al canvas.
  *
  * @param event - Evento del puntero o de la rueda.
  * @returns Posición en píxeles CSS.
  */
  const getPointerPosition = (
    event: PointerEvent | WheelEvent
  ): { x: number; y: number } => {
    const rect = canvas.getBoundingClientRect();

    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  };
  /**
   * Inicia el desplazamiento manual de la cámara
   * al presionar el botón izquierdo del ratón.
   *
   * @param event - Evento de puntero.
   */
  const handlePointerDown = (
    event: PointerEvent
  ): void => {
    if (event.button !== 0 || activePointerId !== null) {
      return;
    }

    activePointerId = event.pointerId;
    pointerStart = getPointerPosition(event);
    lastPointerPosition = { ...pointerStart };

    isDragging = false;

    canvas.setPointerCapture(event.pointerId);
  };

  /**
   * Desplaza la cámara siguiendo el movimiento del puntero.
   *
   * @param event - Evento de movimiento del puntero.
   */
  /**
 * Detecta un arrastre y desplaza la cámara.
 *
 * @param event - Evento de movimiento del puntero.
 *
 * @remarks
 * Si el usuario desplaza el lienzo mientras seguía
 * un cuerpo, la cámara vuelve al modo libre.
 */
  const handlePointerMove = (
    event: PointerEvent
  ): void => {
    if (event.pointerId !== activePointerId) return;

    const current = getPointerPosition(event);

    const totalDistance = Math.hypot(
      current.x - pointerStart.x,
      current.y - pointerStart.y
    );

    if (
      !isDragging &&
      totalDistance >= DRAG_THRESHOLD
    ) {
      isDragging = true;
      setCameraTarget(null);
      canvas.classList.add("dragging");
    }

    if (isDragging) {
      renderer.pan(
        current.x - lastPointerPosition.x,
        current.y - lastPointerPosition.y
      );
    }

    lastPointerPosition = current;
  };
  /**
   * Finaliza la operación de arrastre del lienzo.
   */

  /**
   * Finaliza la interacción y selecciona un cuerpo
   * si el movimiento no fue un arrastre.
   *
   * @param event - Evento de liberación del puntero.
   */
  const handlePointerUp = (
    event: PointerEvent
  ): void => {
    if (event.pointerId !== activePointerId) return;

    if (!isDragging) {
      const position = getPointerPosition(event);

      const selected = renderer.pickBody(
        position,
        simulation.bodies
      );

      if (selected) setCameraTarget(selected.id);
    }

    activePointerId = null;
    isDragging = false;

    canvas.classList.remove("dragging");

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    updateCameraTracking();
  };

  /**
 * Cancela una interacción sin seleccionar cuerpos.
 */
  const cancelPointerInteraction = (): void => {
    activePointerId = null;
    isDragging = false;
    canvas.classList.remove("dragging");
  };


  /**
   * Controla el acercamiento y alejamiento mediante
   * la rueda del ratón.
   *
   * @param event - Evento de desplazamiento de rueda.
   *
   * @remarks
   * La posición del cursor se utiliza como ancla del zoom.
   */
  const handleWheel = (
    event: WheelEvent
  ): void => {
    event.preventDefault();

    const position = getPointerPosition(event);

    const factor = Math.exp(-event.deltaY * 0.001);

    renderer.zoomAt(factor, position);
  };


  /**
   * Restablece la cámara al modo libre, centrada
   * en el origen del sistema de coordenadas.
   */
  const resetCamera = (): void => {
    setCameraTarget(null);

    renderer.setCameraCenter({
      x: 0,
      y: 0,
    });

    resetCameraScale();
  };

  canvas.addEventListener("pointerdown", handlePointerDown);
  canvas.addEventListener("pointermove", handlePointerMove);
  canvas.addEventListener("pointerup", handlePointerUp);

  canvas.addEventListener(
    "pointercancel",
    cancelPointerInteraction
  );

  canvas.addEventListener(
    "lostpointercapture",
    cancelPointerInteraction
  );

  canvas.addEventListener(
    "wheel",
    handleWheel,
    { passive: false }
  );


  const { physicsDt } = simulation;
  let timeScale = Number(timeScaleSelect.value);
  let isPaused = false;
  let simulationError: CoincidentBodiesError | null = null;
  const errorMessage = requireElement<HTMLElement>("#simulation-error");
  const status = requireElement<HTMLElement>("#status");

  let accumulator = 0;
  let lastFrameTime = performance.now();

  let initialEnergy = totalMechanicalEnergy(
    simulation.bodies
  );

  /**
   * Ajusta la resolución y la escala de visualización.
   *
   * @remarks
   * La escala base se calcula según la dimensión más
   * pequeña del canvas para mantener la órbita visible.
   */

  /** Convierte la extensión inicial del escenario en metros por píxel. */
  const resetCameraScale = (): void => {
    const smallestDimension = Math.max(
      1,
      Math.min(canvas.clientWidth, canvas.clientHeight)
    );

    renderer.setScale(presentation.initialCameraSpan / smallestDimension);
  };

  /**
   * Actualiza el tamaño del lienzo conservando
   * el nivel actual de acercamiento.
   *
   * @returns No retorna valor.
   */
  const resize = (): void => {
    renderer.resize();
  };


  /**
   * Actualiza los indicadores científicos del panel.
   */
  const updateHud = (): void => {
    const rows = formatHudRows(presentation.hudMetrics, {
      bodies: simulation.bodies,
      simulatedSeconds: simulation.simulatedSeconds,
      initialEnergy,
    });
    rows.forEach(({ value }, index) => {
      hudValues[index].textContent = value;
    });
  };

  /** Refleja la pausa y muestra el aviso cuando es necesario reiniciar. */
  const updatePauseControls = (): void => {
    for (const button of [pauseButton, dockPauseButton]) {
      button.textContent = isPaused ? "Reanudar" : "Pausar";
      button.disabled = simulationError !== null;
    }
    status.textContent = isPaused ? "En pausa" : "En ejecución";
    errorMessage.textContent = simulationError
      ? `Simulación pausada: ${simulationError.message} Pulsa Reiniciar.`
      : "";
  };

  /** Reinicia el sistema a sus condiciones iniciales y limpia el aviso del HUD. */
  const reset = (): void => {
    simulation.reset();

    accumulator = 0;
    simulationError = null;

    initialEnergy = totalMechanicalEnergy(
      simulation.bodies
    );

    // Reconstruir el historial visual.
    renderer.clearTrails();

    updatePauseControls();
    updateHud();
  };

  /**
   * Modifica el nivel de acercamiento de la cámara.
   *
   * @param factor - Multiplicador del nivel de zoom.
   */

  /**
   * Modifica el zoom utilizando el centro del canvas como ancla.
   *
   * @param factor - Factor de acercamiento o alejamiento.
   * @returns No retorna valor.
   */
  const changeZoom = (factor: number): void => {
    renderer.zoomAt(factor, {
      x: canvas.width / 2,
      y: canvas.height / 2,
    });
  };


  /** Alterna la pausa desde el panel o desde la barra inferior móvil. */
  const togglePause = (): void => {
    if (simulationError) return;
    isPaused = !isPaused;
    updatePauseControls();
  };

  pauseButton.addEventListener("click", togglePause);
  dockPauseButton.addEventListener("click", togglePause);

  resetButton.addEventListener("click", reset);

  timeScaleSelect.addEventListener("change", () => {
    timeScale = Number(timeScaleSelect.value);
    accumulator = 0;
  });

  requireElement<HTMLButtonElement>(
    "#zoom-in"
  ).addEventListener("click", () => changeZoom(1.25));

  requireElement<HTMLButtonElement>(
    "#zoom-out"
  ).addEventListener("click", () => changeZoom(0.8));


  requireElement<HTMLButtonElement>(
    "#reset-camera"
  ).addEventListener("click", resetCamera);


  window.addEventListener("resize", resize);

  setupPanelToggle(
    [
      requireElement<HTMLButtonElement>("#controls-toggle"),
      requireElement<HTMLButtonElement>("#dock-controls-toggle"),
    ],
    requireElement<HTMLElement>("#simulation-controls"),
    { hide: "Ocultar controles", show: "Mostrar controles" },
    (isNarrow) => !isNarrow
  );

  // Los datos empiezan visibles siempre; en móvil se muestran como barra superior.
  const dataPanel = setupPanelToggle(
    [requireElement<HTMLButtonElement>("#data-toggle")],
    hud,
    { hide: "Ocultar datos", show: "Mostrar datos" },
    () => true
  );

  resize();
  resetCameraScale();
  updateHud();
  /**
   * Ejecuta el ciclo principal de simulación y renderizado.
   *
   * @param now - Marca temporal del navegador en milisegundos.
   *
   * @remarks
   * Usa el paso físico fijo del escenario y limita el
   * tiempo real por cuadro para evitar acumulaciones enormes
   * cuando la pestaña ha estado inactiva.
   */
  const frame = (now: number): void => {
    const delta = Math.min(
      (now - lastFrameTime) / 1000,
      0.1
    );

    lastFrameTime = now;

    if (!isPaused) {
      accumulator += delta * timeScale;

      while (accumulator >= physicsDt) {
        try {
          simulation.update();
        } catch (error) {
          if (!(error instanceof CoincidentBodiesError)) throw error;

          simulationError = error;
          isPaused = true;
          // El aviso vive en el panel de datos: debe quedar visible.
          dataPanel.open();
          accumulator = 0;
          updatePauseControls();
          break;
        }
        accumulator -= physicsDt;
      }
    }

    // Sincronizar la cámara con el cuerpo seleccionado.
    updateCameraTracking();

    // Renderizar desde la posición actual de la cámara.
    renderer.render(
      simulation.bodies,
      getVectorReference()
    );

    if (!simulationError) updateHud();

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

main(earthMoonScenario, earthMoonPresentation);
