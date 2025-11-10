let centerInput, ringInput;
let centerWord = "WWM";
let ringWord = "DEMO";
let angle = 0;
let time = 0;
let helvetica;
let canvas;
let sidebarNode;
let stageNode;
let canvasWrapper;
let zoomInButton, zoomOutButton, zoomValueLabel;

// Sliders
let centerSizeSlider, ringSizeSlider;
let radiusSlider, circleCountSlider, speedSlider, repeatSlider, spacingSlider;

// Boutons export
let exportButton;
let gifButton;
let gifButton10;
let gifStatusP;

let alignPeriod = 600;
let baseSpeed;
let phases = [];

// Couleurs
let bgColor = "#02060F";
let ringColor = "#DBFF55";
let centerColor = "#211FFE";

// ✅ Palette étendue avec blanc et noir
const palette = ["#211FFE", "#DBFF55", "#D7D6FE", "#02060F", "#FFFFFF", "#000000"];
let controlUid = 0;
const BASE_CANVAS_WIDTH = 1920;
const BASE_CANVAS_HEIGHT = 1080;
const CANVAS_ASPECT_RATIO = BASE_CANVAS_WIDTH / BASE_CANVAS_HEIGHT;
let zoomLevel = 1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;

function preload() {
  helvetica = loadFont("Helvetica.ttf");
}

function setup() {
  injectStyles();
  baseSpeed = TWO_PI / alignPeriod;

  const appShell = createDiv();
  appShell.id("app-shell");

  const sidebar = createDiv();
  sidebar.id("app-sidebar");
  sidebar.parent(appShell);
  sidebarNode = sidebar;

  const stage = createDiv();
  stage.id("app-stage");
  stage.parent(appShell);
  stageNode = stage;

  canvasWrapper = createDiv();
  canvasWrapper.id("canvas-wrapper");
  canvasWrapper.parent(stage);

  canvas = createCanvas(BASE_CANVAS_WIDTH, BASE_CANVAS_HEIGHT);
  canvas.id("app-canvas");
  canvas.parent(canvasWrapper);

  const canvasControls = createDiv();
  canvasControls.id("canvas-controls");
  canvasControls.parent(canvasWrapper);
  canvasControls.addClass("canvas-controls");

  zoomOutButton = createButton("−");
  zoomOutButton.parent(canvasControls);
  zoomOutButton.addClass("zoom-button");
  zoomOutButton.attribute("aria-label", "Dézoomer");
  zoomOutButton.attribute("title", "Dézoomer");
  zoomOutButton.mousePressed(() => adjustZoom(-ZOOM_STEP));

  zoomValueLabel = createSpan("");
  zoomValueLabel.parent(canvasControls);
  zoomValueLabel.addClass("zoom-value");

  zoomInButton = createButton("+");
  zoomInButton.parent(canvasControls);
  zoomInButton.addClass("zoom-button");
  zoomInButton.attribute("aria-label", "Zoomer");
  zoomInButton.attribute("title", "Zoomer");
  zoomInButton.mousePressed(() => adjustZoom(ZOOM_STEP));

  textAlign(CENTER, CENTER);
  textFont(helvetica);

  const headerBlock = createDiv();
  headerBlock.addClass("sidebar-header");
  headerBlock.parent(sidebar);

  createElement("h1", "Creative Rings").parent(headerBlock);
  createElement("p", "Composez vos anneaux typographiques et exportez-les en un clic.")
    .addClass("sidebar-helper")
    .parent(headerBlock);

  const textSection = createSection(sidebar, "Texte central");
  centerInput = createTextControl(textSection, "Mot au centre", centerWord, (value) => {
    centerWord = value;
  });

  centerSizeSlider = createSliderControl(
    textSection,
    "Taille du mot central",
    1,
    1000,
    120,
    1,
    (v) => `${v}px`
  );

  addColorPalette(textSection, "Couleur du mot central", centerColor, (col) => (centerColor = col));

  const orbitSection = createSection(sidebar, "Anneaux typographiques");
  ringInput = createTextControl(orbitSection, "Mot des cercles tournants", ringWord, (value) => {
    ringWord = value;
    computePhases();
  });

  ringSizeSlider = createSliderControl(
    orbitSection,
    "Taille des lettres des cercles",
    1,
    1000,
    80,
    1,
    (v) => `${v}px`
  );

  radiusSlider = createSliderControl(
    orbitSection,
    "Rayon de base",
    50,
    500,
    250,
    1,
    (v) => `${v}px`
  );

  circleCountSlider = createSliderControl(
    orbitSection,
    "Nombre de cercles",
    1,
    20,
    7,
    1,
    (v) => `${v}`
  );

  speedSlider = createSliderControl(
    orbitSection,
    "Vitesse de rotation",
    0,
    200,
    100,
    1,
    (v) => `${(v / 100).toFixed(2)}×`
  );

  repeatSlider = createSliderControl(
    orbitSection,
    "Lettres par cercle",
    1,
    100,
    7,
    1,
    (v) => `${v}`
  );

  spacingSlider = createSliderControl(
    orbitSection,
    "Espacement entre cercles",
    0.5,
    3.0,
    1.5,
    0.1,
    (v) => `${v.toFixed(1)}×`
  );

  addColorPalette(
    orbitSection,
    "Couleur des lettres circulaires",
    ringColor,
    (col) => (ringColor = col)
  );

  addColorPalette(orbitSection, "Couleur du fond", bgColor, (col) => (bgColor = col));

  const exportSection = createSection(sidebar, "Exports");

  exportButton = createButton("Exporter en PNG Ultra HD");
  exportButton.parent(exportSection);
  exportButton.addClass("primary-action");
  exportButton.mousePressed(exportHighRes);

  gifButton = createButton("Enregistrer un GIF 5 s");
  gifButton.parent(exportSection);
  gifButton.addClass("ghost-action");
  gifButton.mousePressed(startGifRecording);

  gifButton10 = createButton("Enregistrer un GIF 10 s");
  gifButton10.parent(exportSection);
  gifButton10.addClass("ghost-action");
  gifButton10.mousePressed(startGifRecording10);

  gifStatusP = createP("").parent(exportSection);
  gifStatusP.id("gif-status");
  gifStatusP.hide();

  canvas.elt.setAttribute("role", "img");
  canvas.elt.setAttribute("aria-label", "Visualisation des anneaux typographiques");

  computePhases();
  updateZoomUI();
  updateCanvasSize();
  setTimeout(updateCanvasSize, 0);
}

// === Palette helper ===
function addColorPalette(parent, labelText, activeColor, callback) {
  const wrapper = createDiv();
  wrapper.parent(parent);
  wrapper.addClass("control-group");

  const labelRow = createDiv();
  labelRow.parent(wrapper);
  labelRow.addClass("control-label-row");
  const label = createElement("label", labelText);
  label.parent(labelRow);
  label.addClass("control-label");

  const paletteDiv = createDiv();
  paletteDiv.parent(wrapper);
  paletteDiv.addClass("palette-group");

  palette.forEach((col) => {
    const btn = createButton("");
    btn.parent(paletteDiv);
    btn.addClass("palette-swatch");
    btn.style("background-color", col);
    btn.attribute("aria-label", `Choisir la couleur ${col}`);
    btn.attribute("title", col);

    if (col === activeColor) {
      btn.addClass("is-active");
    }

    btn.mousePressed(() => {
      const allButtons = paletteDiv.elt.querySelectorAll("button");
      allButtons.forEach((node) => node.classList.remove("is-active"));
      btn.addClass("is-active");
      callback(col);
    });
  });
}

function createSection(parent, title, description) {
  const section = createDiv();
  section.parent(parent);
  section.addClass("section");

  const heading = createElement("h2", title);
  heading.parent(section);
  heading.addClass("section-title");

  if (description) {
    createElement("p", description).parent(section).addClass("section-description");
  }

  return section;
}

function createTextControl(parent, labelText, initialValue, onInput) {
  const group = createDiv();
  group.parent(parent);
  group.addClass("control-group");

  const label = createElement("label", labelText);
  label.parent(group);
  label.addClass("control-label");

  const input = createInput(initialValue);
  input.parent(group);
  input.addClass("text-input");
  input.attribute("aria-label", labelText);

  const controlId = nextControlId("input");
  input.attribute("id", controlId);
  label.attribute("for", controlId);
  input.attribute("autocomplete", "off");

  input.input(() => {
    if (onInput) {
      onInput(input.value());
    }
  });

  return input;
}

function createSliderControl(parent, labelText, min, max, value, step, formatFn) {
  const group = createDiv();
  group.parent(parent);
  group.addClass("control-group");

  const labelRow = createDiv();
  labelRow.parent(group);
  labelRow.addClass("control-label-row");

  const label = createElement("label", labelText);
  label.parent(labelRow);
  label.addClass("control-label");

  const valueBadge = createSpan(formatFn ? formatFn(value) : value);
  valueBadge.parent(labelRow);
  valueBadge.addClass("value-badge");

  const slider = createSlider(min, max, value, step);
  slider.parent(group);
  slider.addClass("control-slider");
  slider.attribute("aria-label", labelText);
  slider.attribute("step", step);
  slider.elt.step = step;

  const controlId = nextControlId("slider");
  slider.attribute("id", controlId);
  label.attribute("for", controlId);

  slider.input(() => {
    const sliderValue = parseFloat(slider.value());
    valueBadge.html(formatFn ? formatFn(sliderValue) : sliderValue);
  });

  return slider;
}

function injectStyles() {
  if (document.getElementById("app-styles")) return;

  const style = document.createElement("style");
  style.id = "app-styles";
  style.innerHTML = `
    :root {
      color-scheme: dark;
    }

    body {
      margin: 0;
      background: #050505;
      font-family: "Inter", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
      color: #E4E4E8;
    }

    #app-shell {
      display: flex;
      min-height: 100vh;
    }

    #app-sidebar {
      width: 360px;
      padding: 32px 28px 40px;
      background: #09090F;
      border-right: 1px solid #161620;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    .sidebar-header h1 {
      margin: 0;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #F4F4F5;
    }

    .sidebar-header .sidebar-helper {
      margin: 8px 0 0;
      color: #848492;
      font-size: 13px;
      line-height: 1.4;
    }

    .section {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .section-title {
      margin: 0;
      font-size: 12px;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #6E6E7A;
    }

    .section-description {
      margin: 2px 0 0;
      font-size: 12px;
      color: #7A7A85;
      line-height: 1.5;
    }

    .control-group {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .control-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
    }

    .control-label {
      font-size: 13px;
      font-weight: 500;
      color: #DEDEE6;
    }

    .value-badge {
      background: rgba(219, 255, 85, 0.12);
      color: #DBFF55;
      border-radius: 999px;
      padding: 2px 10px;
      font-size: 11px;
      letter-spacing: 0.08em;
      white-space: nowrap;
    }

    .text-input {
      width: 100%;
      background: #101014;
      border: 1px solid #1F1F29;
      border-radius: 12px;
      padding: 12px 14px;
      color: #F5F5F7;
      font-size: 14px;
      transition: border 0.2s ease, box-shadow 0.2s ease;
    }

    .text-input:focus {
      outline: none;
      border-color: rgba(219, 255, 85, 0.45);
      box-shadow: 0 0 0 2px rgba(219, 255, 85, 0.18);
    }

    .control-slider {
      width: 100%;
    }

    .control-slider:focus-visible {
      outline: none;
      box-shadow: 0 0 0 2px rgba(219, 255, 85, 0.35);
      border-radius: 999px;
    }

    input[type="range"] {
      accent-color: #DBFF55;
    }

    .palette-group {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }

    .palette-swatch {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      border: 1px solid #252530;
      background: transparent;
      cursor: pointer;
      transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .palette-swatch:hover {
      transform: translateY(-2px);
    }

    .palette-swatch.is-active {
      border-color: #DBFF55;
      box-shadow: 0 0 0 3px rgba(219, 255, 85, 0.18);
    }

    .primary-action,
    .ghost-action {
      width: 100%;
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 0.04em;
      cursor: pointer;
      border: none;
      transition: transform 0.15s ease, box-shadow 0.2s ease, border 0.2s ease, color 0.2s ease, background 0.2s ease;
    }

    .primary-action {
      background: #DBFF55;
      color: #121216;
      box-shadow: 0 14px 32px rgba(219, 255, 85, 0.18);
    }

    .primary-action:hover {
      transform: translateY(-1px);
      box-shadow: 0 20px 44px rgba(219, 255, 85, 0.24);
    }

    .ghost-action {
      background: #111116;
      color: #E4E4EB;
      border: 1px solid rgba(80, 80, 92, 0.6);
    }

    .ghost-action:hover {
      border-color: #DBFF55;
      color: #DBFF55;
    }

    .primary-action:focus-visible,
    .ghost-action:focus-visible {
      outline: 2px solid #DBFF55;
      outline-offset: 2px;
    }

    #gif-status {
      margin: 6px 0 0;
      color: #DBFF55;
      font-size: 12px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    #app-stage {
      flex: 1;
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 24px 32px 32px;
      min-height: 100vh;
      box-sizing: border-box;
      background: #050505;
    }

    #canvas-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      max-width: 100%;
      max-height: 100%;
      flex: 0 1 auto;
    }

    .canvas-controls {
      position: absolute;
      top: 24px;
      right: 24px;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(12, 12, 16, 0.7);
      border: 1px solid rgba(36, 36, 46, 0.9);
      border-radius: 999px;
      padding: 6px 10px;
      backdrop-filter: blur(16px);
    }

    .zoom-button {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(86, 86, 98, 0.45);
      background: rgba(18, 18, 24, 0.9);
      color: #F5F5F7;
      font-size: 18px;
      font-weight: 600;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: border 0.2s ease, color 0.2s ease, transform 0.15s ease;
    }

    .zoom-button:hover:not([disabled]) {
      border-color: #DBFF55;
      color: #DBFF55;
      transform: translateY(-1px);
    }

    .zoom-button[disabled] {
      cursor: default;
      opacity: 0.4;
      transform: none;
    }

    .zoom-value {
      color: #DADAE2;
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0.08em;
      min-width: 48px;
      text-align: center;
    }

    #app-canvas {
      border-radius: 0;
      border: none;
      box-shadow: none;
      background: #050505;
      display: block;
      width: auto !important;
      height: auto !important;
      max-width: 100%;
      max-height: 100%;
      margin: 0;
    }

    button {
      font-family: inherit;
    }

    @media (max-width: 1100px) {
      #app-shell {
        flex-direction: column;
      }

      #app-sidebar {
        width: 100%;
        border-right: none;
        border-bottom: 1px solid #161620;
        padding: 28px 24px 32px;
      }

      #app-stage {
        min-height: auto;
        height: auto;
        padding: 24px 16px 32px;
      }
    }
  `;

  document.head.appendChild(style);
}

function nextControlId(prefix) {
  controlUid += 1;
  return `${prefix}-${controlUid}`;
}

function updateCanvasSize() {
  if (!canvas || !canvasWrapper) return;

  const wrapperEl = canvasWrapper.elt;
  let wrapperWidth = wrapperEl.clientWidth;
  let wrapperHeight = wrapperEl.clientHeight;

  if (!wrapperWidth || !wrapperHeight) {
    if (stageNode) {
      const rect = stageNode.elt.getBoundingClientRect();
      wrapperWidth = rect.width;
      wrapperHeight = rect.height;
    } else {
      wrapperWidth = BASE_CANVAS_WIDTH;
      wrapperHeight = BASE_CANVAS_HEIGHT;
    }
  }

  wrapperWidth = Math.max(320, wrapperWidth);
  wrapperHeight = Math.max(320, wrapperHeight);

  let targetWidth = wrapperWidth;
  let targetHeight = targetWidth / CANVAS_ASPECT_RATIO;

  if (targetHeight > wrapperHeight) {
    targetHeight = wrapperHeight;
    targetWidth = targetHeight * CANVAS_ASPECT_RATIO;
  }

  targetWidth = Math.floor(targetWidth);
  targetHeight = Math.floor(targetHeight);

  resizeCanvas(targetWidth, targetHeight);
  canvas.style("width", `${targetWidth}px`);
  canvas.style("height", `${targetHeight}px`);
}

function windowResized() {
  updateCanvasSize();
}

function adjustZoom(delta) {
  setZoom(zoomLevel + delta);
}

function setZoom(value) {
  const rounded = Math.round(value * 100) / 100;
  zoomLevel = constrain(rounded, MIN_ZOOM, MAX_ZOOM);
  updateZoomUI();
}

function updateZoomUI() {
  if (zoomValueLabel) {
    zoomValueLabel.html(`${Math.round(zoomLevel * 100)}%`);
  }

  if (zoomOutButton) {
    if (zoomLevel <= MIN_ZOOM) {
      zoomOutButton.attribute("disabled", true);
    } else {
      zoomOutButton.removeAttribute("disabled");
    }
  }

  if (zoomInButton) {
    if (zoomLevel >= MAX_ZOOM) {
      zoomInButton.attribute("disabled", true);
    } else {
      zoomInButton.removeAttribute("disabled");
    }
  }
}

// === ✅ Protection pour éviter le chargement infini ===
function computePhases() {
  if (!ringInput) return;
  ringWord = ringInput.value().toUpperCase();
  ringInput.value(ringWord);
  phases = [];
  for (let j = 0; j < ringWord.length; j++) {
    let phase = map(j, 0, ringWord.length - 1, 0, TWO_PI);
    phases.push(phase);
  }
}

function draw() {
  drawScene(this, width, height, 1, true);
}

function drawScene(pg, w, h, scaleFactor, applyZoom = false) {
  pg.background(bgColor);
  pg.noStroke();
  pg.push();
  pg.translate(w / 2, h / 2);

  if (applyZoom) {
    pg.scale(zoomLevel);
  }

  let centerTxtSize = centerSizeSlider.value() * scaleFactor;
  let ringTxtSize = ringSizeSlider.value() * scaleFactor;
  let baseRadius = radiusSlider.value() * scaleFactor;
  let nCircles = circleCountSlider.value();
  let repeats = repeatSlider.value();
  let spacing = spacingSlider.value();

  pg.textAlign(CENTER, CENTER);
  pg.textFont(helvetica);

  // === 🔵 Lettres circulaires ===
  pg.textSize(ringTxtSize);
  pg.fill(ringColor);
  let syncMode = nCircles === ringWord.length;

  for (let j = 0; j < nCircles; j++) {
    let letterIndex = ringWord.length - 1 - (j % ringWord.length);
    let letter = ringWord[letterIndex];
    let r = baseRadius + j * (ringTxtSize * 1.5 * spacing);

    let currentAngle;
    if (syncMode) {
      currentAngle = baseSpeed * time * (j + 1) + phases[j % phases.length];
    } else {
      currentAngle = angle * (0.01 + j * 0.002);
    }

    pg.push();
    pg.rotate(currentAngle);

    for (let i = 0; i < repeats; i++) {
      let theta = TWO_PI * i / repeats;
      let x = r * cos(theta);
      let y = r * sin(theta);
      pg.push();
      pg.translate(x, y);
      pg.rotate(theta + PI / 2);
      pg.text(letter, 0, 0);
      pg.pop();
    }

    pg.pop();
  }

  // === 🟡 Mot central ===
  pg.textSize(centerTxtSize);
  pg.fill(centerColor);
  pg.text(centerWord, 0, 0);

  pg.pop();

  if (pg === this) {
    time += speedSlider.value() / 100.0;
    angle += 0.01 * (speedSlider.value() / 100.0);
  }
}

// === EXPORT PNG ULTRA HD ===
function exportHighRes() {
  let exportW = 7680;
  let exportH = 4320;
  let scaleFactor = exportW / width;
  let pg = createGraphics(exportW, exportH);
  drawScene(pg, exportW, exportH, scaleFactor, false);
  save(pg, "creative_circles_ultraHD.png");
}

// === 🎞️ EXPORT GIF 5s ===
function startGifRecording() {
  gifStatusP.html("Enregistrement du GIF (5s)…");
  gifStatusP.show();

  let totalFrames = 150;
  let framesCaptured = 0;

  saveGif('creative_circles_5s', 5, {
    delay: 0,
    units: 'seconds',
    onProgress: (frame) => {
      framesCaptured++;
      gifStatusP.html(`Enregistrement : ${framesCaptured} / ${totalFrames} frames`);
    },
    onFinish: () => {
      gifStatusP.html("✅ GIF 5s terminé et téléchargé !");
      setTimeout(() => gifStatusP.hide(), 4000);
    }
  });
}

// === 🎞️ EXPORT GIF 10s ===
function startGifRecording10() {
  gifStatusP.html("Enregistrement du GIF (10s)…");
  gifStatusP.show();

  let totalFrames = 300;
  let framesCaptured = 0;

  saveGif('creative_circles_10s', 10, {
    delay: 0,
    units: 'seconds',
    onProgress: (frame) => {
      framesCaptured++;
      gifStatusP.html(`Enregistrement : ${framesCaptured} / ${totalFrames} frames`);
    },
    onFinish: () => {
      gifStatusP.html("✅ GIF 10s terminé et téléchargé !");
      setTimeout(() => gifStatusP.hide(), 4000);
    }
  });
}
