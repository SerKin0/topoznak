(() => {
  "use strict";

  const STORAGE_KEY = "topoznak.progress.v1";
  const MODE_KEY = "topoznak.mode.v1";
  const COLORS = { black: "#1b1b16", red: "#b3261e" };
  const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((category) => [category.id, category]));
  const FILTER_GROUPS = {
    control: ["control", "communication"],
    weapons: ["weapons", "armor", "transport", "artillery", "air-defense", "aviation"],
    engineering: ["engineering"],
  };
  const SYMBOL_BY_ID = new Map(SYMBOLS.map((symbol) => [symbol.id, symbol]));
  const ROUTES = ["trainer", "atlas", "photos", "progress"];
  const TOTAL = SYMBOLS.length;

  const state = {
    progress: {},
    storageError: false,
    currentId: null,
    revealed: false,
    graded: false,
    result: null,
    selfAssessment: null,
    mode: "manual",
    filter: "all",
    query: "",
    route: "trainer",
    tool: "brush",
    color: "black",
    overlayEnabled: true,
    overlayOpacity: 35,
    drawing: false,
    hasInk: false,
    lastPoint: null,
    photoPage: 0,
    atlasDraft: null,
    photoItems: [],
    photosLoaded: false,
    photoDraft: null,
    photoLoading: false,
  };

  let els = {};
  let ctx = null;
  let history = [];
  let historyIndex = -1;
  let atlasCards = new Map();
  let atlasPage = 0;
  let announceTimer = 0;
  let boardResizeObserver = null;
  let atlasResizeTimer = 0;
  let atlasPhotoUrls = [];
  let selfAdvanceTimer = 0;
  let photoObjectUrls = [];
  let photoDraftUrl = null;
  let photoDialogUrl = null;
  let photoNotice = "";
  let photoRenderToken = 0;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    cacheElements();
    state.progress = readProgress();
    state.mode = readMode();
    state.currentId = firstUnmasteredId();

    bindEvents();
    setupCanvas();
    setCurrentSymbol(state.currentId);
    renderAtlas();
    updateGlobalProgress();
    applyRoute({ initial: true });
    setupBoardSizing();
  }

  function cacheElements() {
    els = {
      views: {
        trainer: document.getElementById("trainer"),
        atlas: document.getElementById("atlas"),
        photos: document.getElementById("photos"),
        progress: document.getElementById("progress"),
      },
      navLinks: Array.from(document.querySelectorAll(".main-nav a[data-route]")),
      topbarProgress: document.querySelector(".topbar-progress"),
      headerMastered: document.getElementById("header-mastered"),
      headerTotal: document.getElementById("header-total"),
      headerMeterFill: document.getElementById("header-meter-fill"),
      taskIndex: document.getElementById("task-index"),
      taskTitle: document.getElementById("task-title"),
      taskCategory: document.getElementById("task-category"),
      taskPage: document.getElementById("task-page"),
      taskColor: document.getElementById("task-color"),
      taskBriefText: document.getElementById("task-brief-text"),
      checkMode: document.getElementById("check-mode"),
      checkLead: document.getElementById("check-lead"),
      selfCheck: document.getElementById("self-check"),
      selfCheckLead: document.getElementById("self-check-lead"),
      markGood: document.getElementById("mark-good"),
      markReview: document.getElementById("mark-review"),
      brushTool: document.getElementById("brush-tool"),
      eraserTool: document.getElementById("eraser-tool"),
      colorButtons: Array.from(document.querySelectorAll(".color-button")),
      undoButton: document.getElementById("undo-button"),
      redoButton: document.getElementById("redo-button"),
      clearButton: document.getElementById("clear-button"),
      canvas: document.getElementById("drawing-canvas"),
      boardFrame: document.querySelector(".board-frame"),
      boardStage: document.getElementById("board-stage"),
      boardHint: document.getElementById("board-hint"),
      boardNote: document.getElementById("board-note"),
      overlay: document.getElementById("reference-overlay"),
      referenceThumb: document.getElementById("reference-thumb"),
      checkBefore: document.getElementById("check-before"),
      checkAfter: document.getElementById("check-after"),
      stageNumber: document.getElementById("stage-number"),
      revealButton: document.getElementById("reveal-button"),
      revealHelp: document.getElementById("reveal-help"),
      referenceColor: document.getElementById("reference-color"),
      overlayToggle: document.getElementById("overlay-toggle"),
      overlayOpacity: document.getElementById("overlay-opacity"),
      colorCheck: document.getElementById("color-check"),
      resultCard: document.getElementById("result-card"),
      resultBadge: document.getElementById("result-badge"),
      resultScore: document.getElementById("result-score"),
      resultReason: document.getElementById("result-reason"),
      nextButton: document.getElementById("next-button"),
      retryButton: document.getElementById("retry-button"),
      panelMastered: document.getElementById("panel-mastered"),
      panelMeterFill: document.getElementById("panel-meter-fill"),
      atlasSearch: document.getElementById("atlas-search"),
      filterButtons: Array.from(document.querySelectorAll(".filter-button")),
      atlasGrid: document.getElementById("atlas-grid"),
      atlasCount: document.getElementById("atlas-count"),
      atlasEmpty: document.getElementById("atlas-empty"),
      atlasReset: document.getElementById("atlas-reset"),
      atlasPager: document.getElementById("atlas-pager"),
      atlasPrev: document.getElementById("atlas-prev"),
      atlasNext: document.getElementById("atlas-next"),
      atlasPageInfo: document.getElementById("atlas-page-info"),
      atlasAddForm: document.getElementById("atlas-add-form"),
      atlasAddPicker: document.getElementById("atlas-add-picker"),
      atlasAddFile: document.getElementById("atlas-add-file"),
      atlasAddName: document.getElementById("atlas-add-name"),
      atlasAddSubmit: document.getElementById("atlas-add-submit"),
      atlasAddStatus: document.getElementById("atlas-add-status"),
      atlasAllCount: document.getElementById("atlas-all-count"),
      atlasCustomCount: document.getElementById("atlas-custom-count"),
      photoForm: document.getElementById("photo-form"),
      photoFile: document.getElementById("photo-file"),
      photoName: document.getElementById("photo-name"),
      photoSubmit: document.getElementById("photo-submit"),
      photoPicker: document.getElementById("photo-picker"),
      photoPickerButton: document.getElementById("photo-picker-button"),
      photoPickerText: document.getElementById("photo-picker-text"),
      photoPreview: document.getElementById("photo-preview"),
      photoStatus: document.getElementById("photo-status"),
      photoGrid: document.getElementById("photo-grid"),
      photoCount: document.getElementById("photo-count"),
      photoEmpty: document.getElementById("photo-empty"),
      photoPager: document.getElementById("photo-pager"),
      photoPrev: document.getElementById("photo-prev"),
      photoNext: document.getElementById("photo-next"),
      photoPageInfo: document.getElementById("photo-page-info"),
      photoDialog: document.getElementById("photo-dialog"),
      photoDialogTitle: document.getElementById("photo-dialog-title"),
      photoDialogImage: document.getElementById("photo-dialog-image"),
      photoDialogDate: document.getElementById("photo-dialog-date"),
      photoDialogClose: document.getElementById("photo-dialog-close"),
      progressHeroCount: document.getElementById("progress-hero-count"),
      progressLead: document.getElementById("progress-lead"),
      statMastered: document.getElementById("stat-mastered"),
      statReview: document.getElementById("stat-review"),
      statWrong: document.getElementById("stat-wrong"),
      statNew: document.getElementById("stat-new"),
      bigMeterFill: document.getElementById("big-meter-fill"),
      reviewCount: document.getElementById("review-count"),
      reviewList: document.getElementById("review-list"),
      reviewMore: document.getElementById("review-more"),
      reviewEmpty: document.getElementById("review-empty"),
      categoryProgress: document.getElementById("category-progress"),
      resetProgress: document.getElementById("reset-progress"),
      resetDialog: document.getElementById("reset-dialog"),
      continueButton: document.getElementById("continue-button"),
      liveRegion: document.getElementById("live-region"),
    };
  }

  function bindEvents() {
    window.addEventListener("popstate", () => applyRoute({ initial: false }));
    window.addEventListener("hashchange", () => {
      if (state.route !== routeFromHash()) applyRoute({ initial: false });
    });
    document.addEventListener("click", handleRouteLinkClick);

    els.brushTool.addEventListener("click", () => setTool("brush"));
    els.eraserTool.addEventListener("click", () => setTool("eraser"));

    els.colorButtons.forEach((button) => {
      button.addEventListener("click", () => setColor(button.dataset.color));
    });

    els.undoButton.addEventListener("click", undo);
    els.redoButton.addEventListener("click", redo);
    els.clearButton.addEventListener("click", clearCanvas);

    els.revealButton.addEventListener("click", checkDrawing);
    els.checkMode.addEventListener("change", () => setMode(els.checkMode.value));
    els.markGood.addEventListener("click", () => selectSelfAssessment("good"));
    els.markReview.addEventListener("click", () => selectSelfAssessment("review"));

    els.overlayToggle.addEventListener("change", () => {
      state.overlayEnabled = els.overlayToggle.checked;
      updateOverlay();
    });

    els.overlayOpacity.addEventListener("input", () => {
      state.overlayOpacity = Number(els.overlayOpacity.value);
      updateOverlay();
    });

    els.nextButton.addEventListener("click", goToNextSymbol);
    els.retryButton.addEventListener("click", retryCurrentSymbol);

    els.atlasSearch.addEventListener("input", () => {
      state.query = els.atlasSearch.value;
      applyAtlasFilter();
    });

    els.filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.filter;
        updateFilterButtons();
        applyAtlasFilter();
      });
    });

    els.atlasReset.addEventListener("click", resetAtlasFilters);
    els.atlasPrev.addEventListener("click", () => changeAtlasPage(-1));
    els.atlasNext.addEventListener("click", () => changeAtlasPage(1));
    els.atlasAddPicker.addEventListener("click", () => {
      els.atlasAddFile.click();
    });
    els.atlasAddFile.addEventListener("change", () => {
      const file = els.atlasAddFile.files && els.atlasAddFile.files[0];
      if (file) setAtlasDraft(file);
    });
    els.atlasAddForm.addEventListener("submit", uploadAtlasPhoto);
    els.atlasGrid.addEventListener("click", handleAtlasGridClick);

    els.photoPickerButton.addEventListener("click", () => {
      els.photoFile.click();
    });
    els.photoFile.addEventListener("change", () => {
      const file = els.photoFile.files && els.photoFile.files[0];
      if (file) setPhotoDraft(file);
    });
    els.photoForm.addEventListener("submit", uploadPhoto);
    els.photoPicker.addEventListener("dragover", (event) => {
      event.preventDefault();
      els.photoPicker.classList.add("is-dragging");
    });
    els.photoPicker.addEventListener("dragleave", () => {
      els.photoPicker.classList.remove("is-dragging");
    });
    els.photoPicker.addEventListener("drop", (event) => {
      event.preventDefault();
      els.photoPicker.classList.remove("is-dragging");
      const file = event.dataTransfer?.files?.[0];
      if (file) setPhotoDraft(file);
    });
    els.photoPrev.addEventListener("click", () => changePhotoPage(-1));
    els.photoNext.addEventListener("click", () => changePhotoPage(1));
    els.photoGrid.addEventListener("click", handlePhotoGridClick);
    els.photoDialogClose.addEventListener("click", closePhotoDialog);
    els.photoDialog.addEventListener("close", () => {
      if (photoDialogUrl) {
        URL.revokeObjectURL(photoDialogUrl);
        photoDialogUrl = null;
      }
    });
    els.photoDialog.addEventListener("click", (event) => {
      if (event.target === els.photoDialog) closePhotoDialog();
    });

    window.addEventListener("resize", handleViewportResize);
    els.resetProgress.addEventListener("click", openResetDialog);
    els.resetDialog.addEventListener("close", handleResetDialogClose);
    els.continueButton.addEventListener("click", () => {
      setCurrentSymbol(firstUnmasteredId());
    });

    document.addEventListener("click", handleTrainClick);
    document.addEventListener("keydown", handleKeyboard);
    els.canvas.addEventListener("pointerdown", startStroke);
    els.canvas.addEventListener("pointermove", moveStroke);
    els.canvas.addEventListener("pointerup", endStroke);
    els.canvas.addEventListener("pointercancel", endStroke);
    els.canvas.addEventListener("lostpointercapture", endStroke);

    els.referenceThumb.addEventListener("error", () => showReferenceError());
  }

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  function readProgress() {
    try {
      const raw = storageGet(STORAGE_KEY);
      if (!raw) return {};

      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

      const sanitized = {};
      SYMBOLS.forEach((symbol) => {
        const entry = parsed[symbol.id];
        if (!entry || typeof entry !== "object") return;

        const status = entry.status === "mastered" || entry.status === "review" ? entry.status : null;
        if (!status) return;

        sanitized[symbol.id] = {
          status,
          attempts: Number.isFinite(entry.attempts) && entry.attempts > 0 ? Math.floor(entry.attempts) : 1,
          correct: Number.isFinite(entry.correct) && entry.correct > 0 ? Math.floor(entry.correct) : 0,
          lastSeen: Number.isFinite(entry.lastSeen) ? entry.lastSeen : 0,
        };
      });
      return sanitized;
    } catch (error) {
      state.storageError = true;
      return {};
    }
  }

  function readMode() {
    return storageGet(MODE_KEY) === "auto" ? "auto" : "manual";
  }

  function saveMode() {
    /* With storage blocked the session still works, the mode simply will not persist. */
    storageSet(MODE_KEY, state.mode);
  }

  function saveProgress() {
    if (!storageSet(STORAGE_KEY, JSON.stringify(state.progress))) {
      state.storageError = true;
      updateProgressLead();
      announce("Браузер не разрешает сохранение прогресса в этой сессии.");
    }
  }

  function getCounts() {
    let mastered = 0;
    let review = 0;
    let wrong = 0;

    SYMBOLS.forEach((symbol) => {
      const entry = state.progress[symbol.id];
      if (!entry) return;

      if (entry.status === "mastered") mastered += 1;
      else if (entry.status === "review") review += 1;
      wrong += Math.max(0, (entry.attempts || 0) - (entry.correct || 0));
    });

    return {
      total: TOTAL,
      mastered,
      review,
      wrong,
      untouched: TOTAL - mastered - review,
    };
  }

  function statusFor(id) {
    const status = state.progress[id]?.status;
    if (status === "mastered") return { key: "mastered", label: "Освоен" };
    if (status === "review") return { key: "review", label: "На повторении" };
    return { key: "new", label: "Не начат" };
  }

  function randomSymbolId(excludeId = null) {
    const pool = SYMBOLS.filter((symbol) => symbol.id !== excludeId);
    const source = pool.length ? pool : SYMBOLS;
    return source[Math.floor(Math.random() * source.length)].id;
  }

  function firstUnmasteredId() {
    const candidates = SYMBOLS.filter((symbol) => state.progress[symbol.id]?.status !== "mastered");
    const source = candidates.length ? candidates : SYMBOLS;
    return source[Math.floor(Math.random() * source.length)].id;
  }

  function nextSymbolId() {
    const candidates = SYMBOLS.filter(
      (symbol) => symbol.id !== state.currentId && state.progress[symbol.id]?.status !== "mastered",
    );
    if (candidates.length) return candidates[Math.floor(Math.random() * candidates.length)].id;
    return randomSymbolId(state.currentId);
  }

  function setCurrentSymbol(id) {
    const symbol = SYMBOL_BY_ID.get(id);
    if (!symbol) return;

    state.currentId = symbol.id;
    state.revealed = false;
    state.graded = false;
    state.result = null;
    state.selfAssessment = null;
    state.overlayEnabled = true;
    state.overlayOpacity = 35;

    els.taskIndex.textContent = formatIndex(symbol.index);
    els.taskTitle.textContent = symbol.title;
    els.taskCategory.textContent = CATEGORY_BY_ID[symbol.category].label;
    els.taskPage.textContent = String(symbol.sourcePage);
    appendColorInline(els.taskColor, symbol.color, "Цвет: ");
    appendColorInline(els.boardNote, symbol.color, "Цвет: ");

    els.overlay.src = symbol.target;
    els.overlay.alt = "";
    els.overlay.hidden = true;
    els.referenceThumb.src = symbol.target;
    els.referenceThumb.alt = `Эталон: ${symbol.title}`;
    els.referenceThumb.hidden = false;
    removeReferenceError();
    els.referenceColor.textContent = COLOR_LABELS[symbol.color];

    els.checkBefore.hidden = false;
    els.checkAfter.hidden = true;
    els.stageNumber.textContent = "01";
    els.overlayToggle.checked = true;
    els.overlayOpacity.value = "35";
    els.overlayOpacity.setAttribute("aria-valuetext", "35 процентов");
    els.colorCheck.textContent = "";
    delete els.colorCheck.dataset.state;
    els.resultCard.hidden = true;
    delete els.resultCard.dataset.result;
    els.resultBadge.textContent = "Верно";
    els.resultScore.textContent = "0%";
    els.resultReason.textContent = "";
    scheduleSelfCheckAdvance(0);
    els.selfCheck.hidden = true;
    els.selfCheckLead.textContent = "Сравните рисунок с эталоном и отметьте результат сами.";
    els.markGood.setAttribute("aria-pressed", "false");
    els.markReview.setAttribute("aria-pressed", "false");
    els.nextButton.hidden = true;
    els.retryButton.hidden = true;
    updateModeUi();
    setDrawingControlsEnabled(true);
    resetCanvas();

    updateDocumentTitle();
    preloadTarget(symbol.target);
    window.requestAnimationFrame(fitBoardStage);
  }

  function preloadTarget(src) {
    const image = new Image();
    image.src = src;
  }

  function updateModeUi() {
    const manual = state.mode === "manual";
    els.checkMode.value = state.mode;
    els.taskBriefText.textContent = manual
      ? "Сверьте рисунок с эталоном и оцените себя сами."
      : "Нарисуйте знак по памяти. Приложение сравнит контур с эталоном. Подписи в проверке не участвуют.";
    els.checkLead.textContent = manual
      ? "Сначала рисунок, потом эталон. Сравните его сами и отметьте результат."
      : "Сначала рисунок, потом проверка. Приложение сравнит контур, пропорции и цвет.";
    if (!state.revealed) {
      els.revealButton.textContent = manual ? "Сверить с эталоном" : "Проверить рисунок";
    }
    els.selfCheck.hidden = !manual || !state.revealed;
    if (!manual) {
      els.markGood.setAttribute("aria-pressed", "false");
      els.markReview.setAttribute("aria-pressed", "false");
    }
  }

  function setMode(mode) {
    if (mode !== "auto" && mode !== "manual") return;
    if (mode === state.mode) {
      updateModeUi();
      return;
    }

    const needsReset = state.revealed || state.graded;
    state.mode = mode;
    saveMode();
    updateModeUi();

    if (needsReset) {
      setCurrentSymbol(state.currentId);
    } else {
      updateCanvasControls();
    }

    const modeName = mode === "manual" ? "самопроверка" : "автопроверка";
    announce(`Режим: ${modeName}.${needsReset ? " Лист очищен." : ""}`);
  }

  function updateDocumentTitle() {
    if (state.route === "atlas") {
      document.title = "Атлас знаков | Топознак";
      return;
    }
    if (state.route === "photos") {
      document.title = "Фото | Топознак";
      return;
    }
    if (state.route === "progress") {
      document.title = "Прогресс | Топознак";
      return;
    }

    const symbol = SYMBOL_BY_ID.get(state.currentId);
    document.title = symbol ? `${symbol.title} | Топознак` : "Топознак";
  }

  function appendColorInline(container, color, prefix) {
    container.replaceChildren();
    if (prefix) container.append(document.createTextNode(prefix));

    const keys = color === "mixed" ? ["black", "red"] : [color];
    keys.forEach((key, index) => {
      if (index > 0) container.append(document.createTextNode(" и "));
      const swatch = document.createElement("span");
      swatch.className = `inline-swatch is-${key}`;
      swatch.setAttribute("aria-hidden", "true");
      container.append(swatch, document.createTextNode(COLOR_LABELS[key]));
    });
  }

  function setupCanvas() {
    ctx = els.canvas.getContext("2d", { willReadFrequently: true });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.imageSmoothingEnabled = true;
  }

  function setupBoardSizing() {
    fitBoardStage();
    if (typeof ResizeObserver === "function") {
      boardResizeObserver = new ResizeObserver(fitBoardStage);
      boardResizeObserver.observe(els.boardFrame);
    }
    window.addEventListener("resize", handleViewportResize);
  }

  function boardRatio() {
    return window.innerHeight > window.innerWidth * 1.15 ? 3 / 4 : 4 / 3;
  }

  function updateBoardRatio() {
    const ratio = boardRatio();
    if (els.boardStage) els.boardStage.style.setProperty("aspect-ratio", String(ratio));
    if (els.boardFrame) els.boardFrame.style.aspectRatio = "auto";
  }

  function fitBoardStage() {
    if (!els.boardFrame || !els.boardStage || els.views.trainer.hidden) return;

    updateBoardRatio();
    els.boardStage.style.width = "100%";
    els.boardStage.style.height = "auto";
    const rect = els.boardFrame.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const ratio = boardRatio();
    let width = rect.width;
    let height = width / ratio;
    if (height > rect.height) {
      height = rect.height;
      width = height * ratio;
    }

    els.boardStage.style.width = `${Math.max(1, Math.floor(width))}px`;
    els.boardStage.style.height = `${Math.max(1, Math.floor(height))}px`;
  }

  function handleViewportResize() {
    window.clearTimeout(atlasResizeTimer);
    atlasResizeTimer = window.setTimeout(() => {
      fitBoardStage();
      if (state.route === "atlas") {
        atlasPage = 0;
        renderAtlasPage();
      } else if (state.route === "photos") {
        state.photoPage = 0;
        renderPhotoGallery();
      }
    }, 120);
  }

  function resetCanvas() {
    if (!ctx) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
    state.drawing = false;
    state.lastPoint = null;
    state.hasInk = false;
    history = [takeSnapshot()];
    historyIndex = 0;
    els.boardHint.hidden = false;
    updateCanvasControls();
  }

  function takeSnapshot() {
    return ctx.getImageData(0, 0, els.canvas.width, els.canvas.height);
  }

  function pushHistory() {
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }

    history.push(takeSnapshot());
    if (history.length > 14) history.shift();
    historyIndex = history.length - 1;
    updateCanvasControls();
  }

  function restoreHistory(index) {
    if (state.graded || index < 0 || index >= history.length) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
    ctx.putImageData(history[index], 0, 0);
    historyIndex = index;
    state.hasInk = detectInk();
    updateCanvasControls();
  }

  function undo() {
    if (state.graded || historyIndex <= 0) return;
    restoreHistory(historyIndex - 1);
    announce("Последнее действие отменено.");
  }

  function redo() {
    if (state.graded || historyIndex >= history.length - 1) return;
    restoreHistory(historyIndex + 1);
    announce("Действие возвращено.");
  }

  function clearCanvas() {
    if (state.graded || !state.hasInk) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, els.canvas.width, els.canvas.height);
    state.hasInk = false;
    pushHistory();
    updateCanvasControls();
    announce("Лист очищен. Отмена вернёт рисунок.");
  }

  function setDrawingControlsEnabled(enabled) {
    els.brushTool.disabled = !enabled;
    els.eraserTool.disabled = !enabled;
    els.colorButtons.forEach((button) => {
      button.disabled = !enabled;
    });
    if (!enabled) {
      els.undoButton.disabled = true;
      els.redoButton.disabled = true;
      els.clearButton.disabled = true;
    }
    els.canvas.classList.toggle("is-locked", !enabled);
  }

  function updateCanvasControls() {
    const manual = state.mode === "manual";
    const locked = state.graded;
    els.undoButton.disabled = locked || historyIndex <= 0;
    els.redoButton.disabled = locked || historyIndex >= history.length - 1;
    els.clearButton.disabled = locked || !state.hasInk;
    els.revealButton.disabled = locked || !state.hasInk;
    els.revealHelp.textContent = locked
      ? manual
        ? "Оцените рисунок по эталону и перейдите к следующему знаку."
        : "Рисунок проверен. Перейдите к следующему знаку."
      : state.hasInk
        ? manual
          ? "Эталон откроется поверх рисунка."
          : "Приложение сравнит контур и пропорции с эталоном."
        : "Нарисуйте хотя бы одну линию.";
    els.boardHint.hidden = state.hasInk || state.revealed;
    els.canvas.setAttribute("aria-disabled", String(locked));
  }

  function setTool(tool) {
    state.tool = tool;
    const isBrush = tool === "brush";
    els.brushTool.classList.toggle("is-active", isBrush);
    els.eraserTool.classList.toggle("is-active", !isBrush);
    els.brushTool.setAttribute("aria-pressed", String(isBrush));
    els.eraserTool.setAttribute("aria-pressed", String(!isBrush));
    els.canvas.classList.toggle("is-eraser", !isBrush);
  }

  function setColor(color) {
    if (!COLORS[color]) return;
    state.color = color;
    if (state.tool !== "brush") setTool("brush");

    els.colorButtons.forEach((button) => {
      const active = button.dataset.color === color;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function startStroke(event) {
    if (state.graded) return;
    if (!event.isPrimary) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;

    event.preventDefault();
    state.drawing = true;
    state.lastPoint = getPoint(event);
    state.hasInk = true;
    els.boardHint.hidden = true;
    els.clearButton.disabled = false;

    if (event.pointerId !== undefined) {
      try {
        els.canvas.setPointerCapture(event.pointerId);
      } catch (error) {
        // Pointer capture is optional on older touch browsers.
      }
    }

    applyStrokeStyle();
    drawDot(state.lastPoint);
    updateCanvasControls();
  }

  function moveStroke(event) {
    if (!state.drawing) return;
    event.preventDefault();

    const events = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [event];
    events.forEach((pointerEvent) => {
      const point = getPoint(pointerEvent);
      drawSegment(state.lastPoint, point);
      state.lastPoint = point;
    });
  }

  function endStroke(event) {
    if (!state.drawing) return;
    if (event.pointerId !== undefined && els.canvas.hasPointerCapture?.(event.pointerId)) {
      try {
        els.canvas.releasePointerCapture(event.pointerId);
      } catch (error) {
        // Capture may already be released by the browser.
      }
    }

    state.drawing = false;
    ctx.globalCompositeOperation = "source-over";
    pushHistory();
    state.hasInk = detectInk();
    updateCanvasControls();
  }

  function applyStrokeStyle() {
    const isEraser = state.tool === "eraser";
    ctx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
    ctx.strokeStyle = isEraser ? "rgba(0, 0, 0, 1)" : COLORS[state.color];
    ctx.fillStyle = isEraser ? "rgba(0, 0, 0, 1)" : COLORS[state.color];
    ctx.lineWidth = isEraser ? 28 : 12;
  }

  function drawDot(point) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSegment(from, to) {
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
  }

  function getPoint(event) {
    const rect = els.canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * els.canvas.width;
    const y = ((event.clientY - rect.top) / rect.height) * els.canvas.height;
    return {
      x: Math.max(0, Math.min(els.canvas.width, x)),
      y: Math.max(0, Math.min(els.canvas.height, y)),
    };
  }

  function detectInk() {
    const data = ctx.getImageData(0, 0, els.canvas.width, els.canvas.height).data;
    for (let index = 3; index < data.length; index += 16) {
      if (data[index] > 12) return true;
    }
    return false;
  }

  function sampleColors() {
    const data = ctx.getImageData(0, 0, els.canvas.width, els.canvas.height).data;
    let black = 0;
    let red = 0;

    for (let index = 0; index < data.length; index += 16) {
      if (data[index + 3] < 40) continue;
      const r = data[index];
      const g = data[index + 1];
      const b = data[index + 2];

      if (r > 120 && g < 95 && b < 85 && r - g > 45) {
        red += 1;
      } else if (r < 85 && g < 85 && b < 85) {
        black += 1;
      }
    }

    return { red, black };
  }

  function colorResultFor(symbol) {
    const labels = COLOR_LABELS;
    const counts = sampleColors();
    const hasBlack = counts.black > 10;
    const hasRed = counts.red > 10;

    if (symbol.color === "mixed") {
      const hasAny = hasBlack || hasRed;
      return {
        ok: hasAny,
        message: hasAny
          ? "В эталоне используются чёрный и красный, любой из них допустим."
          : "В рисунке не найден ни чёрный, ни красный цвет.",
        state: hasAny ? "good" : "bad",
      };
    }

    const required = symbol.color;
    const present = required === "red" ? hasRed : hasBlack;
    return {
      ok: present,
      message: present
        ? `Цвет совпал: ${labels[required]}.`
        : `Цвет не совпал: в эталоне ${labels[required]}.`,
      state: present ? "good" : "bad",
    };
  }

  function resultReason(shape, color) {
    if (shape.shapeCorrect && !shape.looksLikeOther && color.ok) return "Контур, пропорции и цвет совпали.";
    if (shape.shapeCorrect && shape.looksLikeOther) return "Похоже на другой знак из набора. Проверьте внутренние детали.";
    if (shape.shapeCorrect && !color.ok) return "Контур совпал, но цвет не тот.";

    if (shape.recall < 0.6) return "Не хватает заметной части контура.";
    if (shape.precision < 0.45) return "Есть линии далеко за пределами контура.";
    if (shape.aspect < 0.6) return "Сильно нарушены пропорции знака.";
    return "Контур пока не совпадает с эталоном.";
  }

  function applyCheckResult(shape, color) {
    const correct = shape.shapeCorrect && !shape.looksLikeOther && color.ok;
    const previous = state.progress[state.currentId] || {};

    state.graded = true;
    state.selfAssessment = null;
    state.result = { ...shape, ...color, correct };
    setDrawingControlsEnabled(false);
    updateCanvasControls();

    els.selfCheck.hidden = true;
    els.markGood.setAttribute("aria-pressed", "false");
    els.markReview.setAttribute("aria-pressed", "false");
    els.resultCard.hidden = false;
    els.resultCard.dataset.result = correct ? "correct" : "wrong";
    els.resultBadge.textContent = correct ? "Верно" : "Неверно";
    els.resultScore.textContent = `${shape.score}%`;
    els.resultReason.textContent = resultReason(shape, color);
    els.colorCheck.textContent = color.message;
    els.colorCheck.dataset.state = color.state;
    els.nextButton.hidden = false;
    els.retryButton.hidden = correct;

    state.progress[state.currentId] = {
      status: correct ? "mastered" : "review",
      attempts: (previous.attempts || 0) + 1,
      correct: (previous.correct || 0) + (correct ? 1 : 0),
      lastSeen: Date.now(),
    };

    saveProgress();
    updateGlobalProgress();
    refreshAtlasStatuses();
    if (state.route === "progress") renderProgress();

    announce(
      correct
        ? `Верно. Совпадение контура ${shape.score} процентов.`
        : `Неверно. Совпадение контура ${shape.score} процентов. ${resultReason(shape, color)}`,
    );
  }

  async function checkDrawing() {
    if (!state.hasInk || state.graded) return;
    if (state.mode === "manual") {
      revealManual();
      return;
    }

    const symbol = SYMBOL_BY_ID.get(state.currentId);
    const requestedId = symbol.id;
    state.revealed = true;
    els.checkBefore.hidden = true;
    els.checkAfter.hidden = false;
    els.stageNumber.textContent = "02";
    els.revealButton.disabled = true;
    els.revealButton.textContent = "Проверяю...";
    els.resultCard.hidden = false;
    delete els.resultCard.dataset.result;
    els.resultBadge.textContent = "Проверка";
    els.resultScore.textContent = "...";
    els.resultReason.textContent = "Сравниваю контур с эталоном.";
    els.nextButton.hidden = true;
    els.retryButton.hidden = true;
    updateOverlay();
    updateCanvasControls();

    try {
      const shape = await window.TopoznakGrade.grade(els.canvas, symbol, SYMBOLS);
      if (state.currentId !== requestedId || state.mode !== "auto") return;
      if (!shape) {
        throw new Error("Не удалось выделить рисунок");
      }

      const color = colorResultFor(symbol);
      applyCheckResult(shape, color);
    } catch (error) {
      if (state.currentId !== requestedId || state.mode !== "auto") return;
      state.graded = false;
      setDrawingControlsEnabled(true);
      els.resultCard.hidden = false;
      els.resultCard.dataset.result = "wrong";
      els.resultBadge.textContent = "Ошибка";
      els.resultScore.textContent = "";
      els.resultReason.textContent = "Не удалось проверить рисунок. Попробуйте ещё раз.";
      els.colorCheck.textContent = "";
      delete els.colorCheck.dataset.state;
      els.retryButton.hidden = false;
      els.nextButton.hidden = false;
      els.revealButton.textContent = "Проверить рисунок";
      announce("Не удалось проверить рисунок.");
    } finally {
      if (state.currentId === requestedId && state.mode === "auto") {
        els.revealButton.textContent = "Проверить рисунок";
        updateCanvasControls();
      }
    }
  }

  function revealManual() {
    const symbol = SYMBOL_BY_ID.get(state.currentId);
    if (!symbol) return;

    const color = colorResultFor(symbol);
    const requestedId = symbol.id;
    state.revealed = true;
    state.graded = true;
    state.selfAssessment = null;
    state.result = null;

    els.checkBefore.hidden = true;
    els.checkAfter.hidden = false;
    els.stageNumber.textContent = "02";
    els.resultCard.hidden = true;
    els.selfCheck.hidden = false;
    els.selfCheckLead.textContent = "Совпадение: считается...";
    els.markGood.setAttribute("aria-pressed", "false");
    els.markReview.setAttribute("aria-pressed", "false");
    els.nextButton.textContent = "Дальше сразу";
    els.nextButton.hidden = false;
    els.retryButton.hidden = true;
    els.colorCheck.textContent = color.message;
    els.colorCheck.dataset.state = color.state;

    setDrawingControlsEnabled(false);
    updateOverlay();
    updateCanvasControls();
    announce("Эталон открыт. Оцените рисунок сами.");

    window.TopoznakGrade.grade(els.canvas, symbol, SYMBOLS)
      .then((shape) => {
        if (state.currentId !== requestedId || state.mode !== "manual" || !state.revealed) return;
        if (!shape) {
          els.selfCheckLead.textContent = "Совпадение: не удалось оценить. Оцените себя.";
          return;
        }
        els.selfCheckLead.textContent = `Совпадение: ${shape.score}%. Оцените себя.`;
      })
      .catch(() => {
        if (state.currentId !== requestedId || state.mode !== "manual" || !state.revealed) return;
        els.selfCheckLead.textContent = "Совпадение: не удалось оценить. Оцените себя.";
      });
  }

  function selectSelfAssessment(verdict) {
    if (state.mode !== "manual" || !state.revealed) return;
    if (verdict !== "good" && verdict !== "review") return;
    if (state.selfAssessment === verdict) return;

    const isGood = verdict === "good";
    const wasGood = state.selfAssessment === "good";
    const firstChoice = state.selfAssessment === null;
    const previous = state.progress[state.currentId] || {};

    let correct = previous.correct || 0;
    if (firstChoice) {
      correct += isGood ? 1 : 0;
    } else if (isGood && !wasGood) {
      correct += 1;
    } else if (!isGood && wasGood) {
      correct = Math.max(0, correct - 1);
    }

    state.selfAssessment = verdict;
    els.markGood.setAttribute("aria-pressed", String(isGood));
    els.markReview.setAttribute("aria-pressed", String(!isGood));
    /* Both verdicts move on to the next card; the timer is in scheduleSelfCheckAdvance. */
    els.nextButton.hidden = false;
    els.retryButton.hidden = false;

    state.progress[state.currentId] = {
      status: isGood ? "mastered" : "review",
      attempts: (previous.attempts || 0) + (firstChoice ? 1 : 0),
      correct,
      lastSeen: Date.now(),
    };

    saveProgress();
    updateGlobalProgress();
    refreshAtlasStatuses();
    if (state.route === "progress") renderProgress();

    announce(isGood ? "Отмечено: совпало. Следующий знак." : "Отмечено: есть ошибки. Следующий знак.");
    scheduleSelfCheckAdvance(650);
  }

  function scheduleSelfCheckAdvance(delay) {
    if (selfAdvanceTimer) window.clearTimeout(selfAdvanceTimer);
    selfAdvanceTimer = window.setTimeout(() => {
      selfAdvanceTimer = 0;
      if (state.mode !== "manual" || !state.graded || els.nextButton.hidden) return;
      goToNextSymbol();
    }, delay);
  }

  function updateOverlay() {
    els.overlay.hidden = !state.revealed || !state.overlayEnabled;
    els.overlay.style.opacity = String(state.overlayOpacity / 100);
    els.overlayOpacity.setAttribute("aria-valuetext", `${state.overlayOpacity} процентов`);
  }

  function retryCurrentSymbol() {
    if (els.checkAfter.hidden) return;
    state.revealed = false;
    state.graded = false;
    state.result = null;
    state.selfAssessment = null;
    setDrawingControlsEnabled(true);
    els.checkBefore.hidden = false;
    els.checkAfter.hidden = true;
    els.stageNumber.textContent = "01";
    els.resultCard.hidden = true;
    els.selfCheck.hidden = true;
    els.selfCheckLead.textContent = "Сравните рисунок с эталоном и отметьте результат сами.";
    els.markGood.setAttribute("aria-pressed", "false");
    els.markReview.setAttribute("aria-pressed", "false");
    els.retryButton.hidden = true;
    els.nextButton.hidden = true;
    els.nextButton.textContent = "Следующий знак";
    els.colorCheck.textContent = "";
    delete els.colorCheck.dataset.state;
    els.overlay.hidden = true;
    updateModeUi();
    resetCanvas();
    announce("Можно попробовать ещё раз.");
  }

  function goToNextSymbol() {
    const nextId = nextSymbolId();
    setCurrentSymbol(nextId);
    const nextSymbol = SYMBOL_BY_ID.get(nextId);
    announce(`Следующий знак: ${nextSymbol.title}.`);
  }

  function updateGlobalProgress() {
    const counts = getCounts();
    const percent = counts.total ? (counts.mastered / counts.total) * 100 : 0;

    document.querySelectorAll(".js-total").forEach((node) => {
      node.textContent = String(counts.total);
    });
    els.headerMastered.textContent = String(counts.mastered);
    els.headerTotal.textContent = String(counts.total);
    els.panelMastered.textContent = String(counts.mastered);
    els.headerMeterFill.style.width = `${percent}%`;
    els.panelMeterFill.style.width = `${percent}%`;
    els.topbarProgress.setAttribute("aria-label", `Освоено ${counts.mastered} из ${counts.total}`);
  }

  function refreshAtlasStatuses() {
    atlasCards.forEach((card, id) => {
      const status = statusFor(id);
      card.status.dataset.state = status.key;
      card.statusText.textContent = status.label;
    });
  }

  function getAtlasPageSize() {
    const width = window.innerWidth;
    if (width <= 380) return 2;
    if (width <= 760) return 4;
    if (width <= 980) return 6;
    if (width <= 1180) return 8;
    return 12;
  }

  function filteredAtlasEntries() {
    const tokens = normalizeText(state.query).split(" ").filter(Boolean);
    const entries = [];

    state.photoItems.forEach((photo) => {
      if (state.filter !== "all" && state.filter !== "custom") return;
      const searchText = normalizeText([photo.name, "свой знак", "фото"].join(" "));
      if (!tokens.every((token) => searchText.includes(token))) return;
      entries.push({ kind: "photo", photo });
    });

    if (state.filter !== "custom") {
      SYMBOLS.forEach((symbol) => {
        if (state.filter !== "all" && !FILTER_GROUPS[state.filter]?.includes(symbol.category)) return;
        const category = CATEGORY_BY_ID[symbol.category];
        const searchText = normalizeText([symbol.title, category.label].join(" "));
        if (!tokens.every((token) => searchText.includes(token))) return;
        entries.push({ kind: "symbol", symbol });
      });
    }

    return entries;
  }

  function buildAtlasCard(symbol) {
    const category = CATEGORY_BY_ID[symbol.category];
    const card = document.createElement("article");
    card.className = "atlas-card";
    card.dataset.symbolId = symbol.id;
    card.dataset.category = symbol.category;

    const head = document.createElement("div");
    head.className = "card-head";
    const number = document.createElement("span");
    number.textContent = `№ ${formatIndex(symbol.index)}`;
    const page = document.createElement("span");
    page.textContent = `с. ${symbol.sourcePage}`;
    head.append(number, page);

    const figure = document.createElement("figure");
    figure.className = "card-figure";
    const image = document.createElement("img");
    image.src = symbol.target;
    image.alt = `Эталон: ${symbol.title}`;
    image.width = 240;
    image.height = 122;
    image.loading = "eager";
    image.decoding = "async";
    image.addEventListener("error", () => {
      image.hidden = true;
      const error = document.createElement("span");
      error.className = "image-error";
      error.textContent = "Не удалось загрузить эталон";
      figure.append(error);
    });
    figure.append(image);

    const body = document.createElement("div");
    body.className = "card-body";

    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = symbol.title;

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const color = document.createElement("span");
    color.className = "card-color";
    appendColorInline(color, symbol.color, "");

    const status = document.createElement("span");
    status.className = "status";
    status.dataset.state = "new";
    const statusMark = document.createElement("span");
    statusMark.className = "status-mark";
    statusMark.setAttribute("aria-hidden", "true");
    const statusText = document.createElement("span");
    statusText.textContent = "Не начат";
    status.append(statusMark, statusText);

    meta.append(color, status);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "card-action";
    action.dataset.trainId = symbol.id;
    action.textContent = "Тренировать";

    body.append(title, meta, action);
    card.append(head, figure, body);
    return { card, status, statusText };
  }

  function buildAtlasPhotoCard(photo) {
    const url = URL.createObjectURL(window.TopoznakPhotos.blobFor(photo));
    atlasPhotoUrls.push(url);

    const card = document.createElement("article");
    card.className = "atlas-card is-photo";
    card.dataset.category = "custom";

    const head = document.createElement("div");
    head.className = "card-head";
    const label = document.createElement("span");
    label.textContent = "Фото";
    const date = document.createElement("span");
    date.textContent = photoDate(photo.createdAt);
    head.append(label, date);

    const figure = document.createElement("figure");
    figure.className = "card-figure";
    const image = document.createElement("img");
    image.src = url;
    image.alt = `Фото: ${photo.name}`;
    image.width = 400;
    image.height = 300;
    image.loading = "eager";
    image.decoding = "async";
    figure.append(image);

    const body = document.createElement("div");
    body.className = "card-body";
    const title = document.createElement("h2");
    title.className = "card-title";
    title.textContent = photo.name;
    const meta = document.createElement("div");
    meta.className = "card-meta";
    const mark = document.createElement("span");
    mark.className = "card-color";
    mark.textContent = "Свой знак";
    meta.append(mark);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "card-action";
    action.dataset.photoOpen = photo.id;
    action.textContent = "Открыть";

    body.append(title, meta, action);
    card.append(head, figure, body);
    return card;
  }

  function renderAtlasPage() {
    const filtered = filteredAtlasEntries();
    const pageSize = getAtlasPageSize();
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    atlasPage = Math.min(Math.max(0, atlasPage), pages - 1);
    const start = atlasPage * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);

    atlasPhotoUrls.forEach((url) => URL.revokeObjectURL(url));
    atlasPhotoUrls = [];
    els.atlasGrid.replaceChildren();
    atlasCards = new Map();

    const fragment = document.createDocumentFragment();
    pageItems.forEach((entry) => {
      if (entry.kind === "symbol") {
        const built = buildAtlasCard(entry.symbol);
        fragment.append(built.card);
        atlasCards.set(entry.symbol.id, built);
      } else {
        fragment.append(buildAtlasPhotoCard(entry.photo));
      }
    });
    els.atlasGrid.append(fragment);
    refreshAtlasStatuses();

    const photoCount = state.photoItems.length;
    els.atlasAllCount.textContent = String(SYMBOLS.length + photoCount);
    els.atlasCustomCount.textContent = String(photoCount);
    els.filterButtons.forEach((button) => {
      const filter = button.dataset.filter;
      const count = button.querySelector("span");
      if (!count || filter === "all" || filter === "custom") return;
      count.textContent = String(
        SYMBOLS.filter((symbol) => FILTER_GROUPS[filter]?.includes(symbol.category)).length,
      );
    });
    const customButton = els.filterButtons.find((button) => button.dataset.filter === "custom");
    if (customButton) {
      customButton.hidden = photoCount === 0;
      if (photoCount === 0 && state.filter === "custom") {
        state.filter = "all";
        updateFilterButtons();
        renderAtlasPage();
        return;
      }
    }

    const hasResults = filtered.length > 0;
    els.atlasCount.textContent = hasResults
      ? `Показано ${pageItems.length} из ${filtered.length}.`
      : "Ничего не найдено.";
    els.atlasEmpty.hidden = hasResults;
    els.atlasPager.hidden = !hasResults || pages <= 1;
    els.atlasPageInfo.textContent = `${atlasPage + 1} / ${pages}`;
    els.atlasPrev.disabled = atlasPage <= 0;
    els.atlasNext.disabled = atlasPage >= pages - 1;
  }

  function renderAtlas() {
    if (!els.atlasGrid) return;
    atlasPage = 0;
    renderAtlasPage();
    refreshAtlasPhotos();
  }

  async function refreshAtlasPhotos() {
    try {
      const items = await window.TopoznakPhotos.list();
      state.photoItems = items;
      if (state.route === "atlas") renderAtlasPage();
    } catch (error) {
      if (els.atlasAddStatus) {
        els.atlasAddStatus.textContent = "Не удалось прочитать фото.";
        els.atlasAddStatus.classList.add("is-error");
      }
    }
  }

  function setAtlasDraft(file) {
    const supported = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!file || !supported.includes(file.type)) {
      els.atlasAddStatus.textContent = "Нужен файл JPG, PNG или WebP.";
      els.atlasAddStatus.classList.add("is-error");
      return;
    }
    state.atlasDraft = file;
    els.atlasAddPicker.textContent = file.name;
    els.atlasAddSubmit.disabled = false;
    els.atlasAddStatus.textContent = "";
    els.atlasAddStatus.classList.remove("is-error");
    if (!els.atlasAddName.value.trim()) {
      els.atlasAddName.value = file.name.replace(/\.[^.]+$/, "").slice(0, 80);
    }
  }

  function resetAtlasDraft() {
    state.atlasDraft = null;
    els.atlasAddFile.value = "";
    els.atlasAddName.value = "";
    els.atlasAddPicker.textContent = "Выбрать фото";
    els.atlasAddSubmit.disabled = true;
  }

  async function uploadAtlasPhoto(event) {
    event.preventDefault();
    if (!state.atlasDraft || els.atlasAddSubmit.disabled) return;

    const file = state.atlasDraft;
    const title = els.atlasAddName.value.trim();
    els.atlasAddSubmit.disabled = true;
    els.atlasAddSubmit.textContent = "Добавляю...";
    els.atlasAddStatus.textContent = "Сохраняю фото...";
    els.atlasAddStatus.classList.remove("is-error");

    try {
      await window.TopoznakPhotos.addFromFile(file, title);
      resetAtlasDraft();
      state.photoItems = await window.TopoznakPhotos.list();
      state.filter = "all";
      updateFilterButtons();
      atlasPage = 0;
      renderAtlasPage();
      els.atlasAddStatus.textContent = "Знак добавлен в атлас.";
    } catch (error) {
      els.atlasAddStatus.textContent = error?.message || "Не удалось добавить знак.";
      els.atlasAddStatus.classList.add("is-error");
    } finally {
      els.atlasAddSubmit.textContent = "Добавить";
      els.atlasAddSubmit.disabled = !state.atlasDraft;
    }
  }

  function handleAtlasGridClick(event) {
    const open = event.target.closest("[data-photo-open]");
    if (open) openPhotoDialog(open.dataset.photoOpen);
  }

  function updateFilterButtons() {
    els.filterButtons.forEach((button) => {
      const active = button.dataset.filter === state.filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function applyAtlasFilter() {
    atlasPage = 0;
    renderAtlasPage();
  }

  function changeAtlasPage(delta) {
    atlasPage += delta;
    renderAtlasPage();
    els.atlasGrid.scrollTop = 0;
  }

  function resetAtlasFilters() {
    state.query = "";
    state.filter = "all";
    els.atlasSearch.value = "";
    updateFilterButtons();
    applyAtlasFilter();
    els.atlasSearch.focus();
  }


  function setPhotoStatus(message, isError = false) {
    els.photoStatus.textContent = message;
    els.photoStatus.classList.toggle("is-error", isError);
  }

  function resetPhotoDraft() {
    if (photoDraftUrl) {
      URL.revokeObjectURL(photoDraftUrl);
      photoDraftUrl = null;
    }
    state.photoDraft = null;
    els.photoFile.value = "";
    els.photoName.value = "";
    els.photoPreview.hidden = true;
    els.photoPreview.removeAttribute("src");
    els.photoPicker.classList.remove("has-photo");
    els.photoPickerText.textContent = "Выберите фото или перетащите файл";
    els.photoSubmit.disabled = true;
  }

  function setPhotoDraft(file) {
    if (!file) return;
    try {
      if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
        setPhotoStatus("Нужен файл JPG, PNG или WebP.", true);
        return;
      }

      if (photoDraftUrl) URL.revokeObjectURL(photoDraftUrl);
      state.photoDraft = file;
      photoDraftUrl = URL.createObjectURL(file);
      els.photoPreview.src = photoDraftUrl;
      els.photoPreview.hidden = false;
      els.photoPicker.classList.add("has-photo");
      els.photoPickerText.textContent = file.name;
      els.photoSubmit.disabled = false;
      setPhotoStatus("");
      if (!els.photoName.value.trim()) {
        els.photoName.value = file.name.replace(/\.[^.]+$/, "").slice(0, 80);
      }
    } catch (error) {
      setPhotoStatus(error?.message || "Не удалось подготовить фото.", true);
    }
  }

  async function uploadPhoto(event) {
    event.preventDefault();
    if (!state.photoDraft || els.photoSubmit.disabled) return;

    const file = state.photoDraft;
    const title = els.photoName.value.trim();
    els.photoSubmit.disabled = true;
    els.photoSubmit.textContent = "Загружаю...";
    setPhotoStatus("Сохраняю фото...");

    try {
      await window.TopoznakPhotos.addFromFile(file, title);
      resetPhotoDraft();
      state.photosLoaded = false;
      photoNotice = "Фото добавлено в архив.";
      await renderPhotosPage();
    } catch (error) {
      setPhotoStatus(error?.message || "Не удалось загрузить фото.", true);
    } finally {
      els.photoSubmit.textContent = "Загрузить";
      els.photoSubmit.disabled = !state.photoDraft;
    }
  }

  function photoPageSize() {
    if (window.innerWidth <= 480) return 2;
    if (window.innerWidth <= 760) return 4;
    if (window.innerWidth <= 1180) return 6;
    return 8;
  }

  function photoDate(timestamp) {
    try {
      return new Intl.DateTimeFormat("ru-RU", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(timestamp));
    } catch (error) {
      return "";
    }
  }

  function renderPhotoGallery() {
    photoObjectUrls.forEach((url) => URL.revokeObjectURL(url));
    photoObjectUrls = [];

    const items = state.photoItems;
    const pageSize = photoPageSize();
    const pages = Math.max(1, Math.ceil(items.length / pageSize));
    state.photoPage = Math.min(Math.max(0, state.photoPage), pages - 1);
    const start = state.photoPage * pageSize;
    const pageItems = items.slice(start, start + pageSize);

    els.photoGrid.replaceChildren();
    els.photoGrid.hidden = items.length === 0;
    els.photoCount.textContent = String(items.length);
    els.photoEmpty.hidden = items.length > 0;
    els.photoPager.hidden = items.length <= pageSize;
    els.photoPageInfo.textContent = `${state.photoPage + 1} / ${pages}`;
    els.photoPrev.disabled = state.photoPage <= 0;
    els.photoNext.disabled = state.photoPage >= pages - 1;

    const fragment = document.createDocumentFragment();
    pageItems.forEach((photo) => {
      const url = URL.createObjectURL(window.TopoznakPhotos.blobFor(photo));
      photoObjectUrls.push(url);

      const card = document.createElement("article");
      card.className = "photo-card";

      const open = document.createElement("button");
      open.type = "button";
      open.className = "photo-open";
      open.dataset.photoOpen = photo.id;
      open.setAttribute("aria-label", `Открыть фото: ${photo.name}`);
      const image = document.createElement("img");
      image.src = url;
      image.alt = `Фото: ${photo.name}`;
      image.width = photo.width || 400;
      image.height = photo.height || 300;
      image.loading = "lazy";
      image.decoding = "async";
      open.append(image);

      const body = document.createElement("div");
      body.className = "photo-card-body";
      const copy = document.createElement("div");
      copy.className = "photo-card-copy";
      const title = document.createElement("h2");
      title.className = "photo-card-title";
      title.textContent = photo.name;
      const date = document.createElement("p");
      date.className = "photo-card-date";
      date.textContent = photoDate(photo.createdAt);
      copy.append(title, date);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "photo-delete";
      remove.dataset.photoDelete = photo.id;
      remove.textContent = "Удалить";

      body.append(copy, remove);
      card.append(open, body);
      fragment.append(card);
    });

    els.photoGrid.append(fragment);
  }

  async function renderPhotosPage() {
    if (!els.photoGrid) return;
    const token = ++photoRenderToken;
    state.photoLoading = true;

    try {
      setPhotoStatus("Загружаю фотографии...");
      const items = await window.TopoznakPhotos.list();
      if (token !== photoRenderToken) return;
      state.photoItems = items;
      state.photosLoaded = true;
      renderPhotoGallery();
      if (photoNotice) {
        setPhotoStatus(photoNotice);
        photoNotice = "";
      } else {
        setPhotoStatus("");
      }
    } catch (error) {
      if (token !== photoRenderToken) return;
      setPhotoStatus(error?.message || "Не удалось прочитать архив фотографий.", true);
    } finally {
      if (token === photoRenderToken) state.photoLoading = false;
    }
  }

  function handlePhotoGridClick(event) {
    const open = event.target.closest("[data-photo-open]");
    if (open) {
      openPhotoDialog(open.dataset.photoOpen);
      return;
    }
    const remove = event.target.closest("[data-photo-delete]");
    if (remove) {
      deletePhoto(remove.dataset.photoDelete);
    }
  }

  function openPhotoDialog(id) {
    const photo = state.photoItems.find((item) => item.id === id);
    if (!photo) return;
    if (photoDialogUrl) URL.revokeObjectURL(photoDialogUrl);
    photoDialogUrl = URL.createObjectURL(window.TopoznakPhotos.blobFor(photo));
    els.photoDialogTitle.textContent = photo.name;
    els.photoDialogImage.src = photoDialogUrl;
    els.photoDialogImage.alt = `Фото: ${photo.name}`;
    els.photoDialogDate.textContent = photoDate(photo.createdAt);
    if (typeof els.photoDialog.showModal === "function") {
      els.photoDialog.showModal();
    }
  }

  function closePhotoDialog() {
    if (els.photoDialog.open) els.photoDialog.close();
    if (photoDialogUrl) {
      URL.revokeObjectURL(photoDialogUrl);
      photoDialogUrl = null;
    }
    els.photoDialogImage.removeAttribute("src");
  }

  async function deletePhoto(id) {
    const photo = state.photoItems.find((item) => item.id === id);
    if (!photo) return;
    if (!window.confirm(`Удалить фото «${photo.name}»?`)) return;

    try {
      await window.TopoznakPhotos.remove(id);
      if (els.photoDialog.open) closePhotoDialog();
      state.photosLoaded = false;
      photoNotice = "Фото удалено.";
      await renderPhotosPage();
    } catch (error) {
      setPhotoStatus(error?.message || "Не удалось удалить фото.", true);
    }
  }

  function changePhotoPage(delta) {
    state.photoPage += delta;
    renderPhotoGallery();
  }

  function renderProgress() {
    const counts = getCounts();
    const percent = counts.total ? (counts.mastered / counts.total) * 100 : 0;

    els.progressHeroCount.textContent = String(counts.mastered);
    els.statMastered.textContent = String(counts.mastered);
    els.statReview.textContent = String(counts.review);
    els.statWrong.textContent = String(counts.wrong);
    els.statNew.textContent = String(counts.untouched);
    els.bigMeterFill.style.width = `${percent}%`;
    updateProgressLead();

    const reviewItems = SYMBOLS.filter((symbol) => state.progress[symbol.id]?.status === "review");
    els.reviewCount.textContent = String(reviewItems.length);
    els.reviewList.replaceChildren();
    els.reviewEmpty.hidden = reviewItems.length > 0;
    els.reviewList.hidden = reviewItems.length === 0;
    els.reviewMore.hidden = reviewItems.length <= 3;
    els.reviewMore.textContent = reviewItems.length > 3
      ? `Ещё ${reviewItems.length - 3} ${plural(reviewItems.length - 3, ["знак", "знака", "знаков"])} в очереди на повторение.`
      : "";

    reviewItems.slice(0, 3).forEach((symbol) => {
      const item = document.createElement("div");
      item.className = "review-item";

      const copy = document.createElement("div");
      const title = document.createElement("p");
      title.textContent = symbol.title;
      const meta = document.createElement("span");
      meta.textContent = `Сборник, с. ${symbol.sourcePage}`;
      copy.append(title, meta);

      const button = document.createElement("button");
      button.type = "button";
      button.dataset.trainId = symbol.id;
      button.textContent = "Повторить";

      item.append(copy, button);
      els.reviewList.append(item);
    });

    renderCategoryProgress();
    els.resetProgress.disabled = !hasProgress();

    const allMastered = counts.mastered === counts.total;
    els.continueButton.textContent = allMastered ? "Повторить весь набор" : "Продолжить тренировку";
  }

  function updateProgressLead() {
    if (!els.progressLead) return;
    if (state.storageError) {
      els.progressLead.textContent = "Браузер не разрешает сохранение прогресса. Отметки действуют только до перезагрузки страницы.";
      els.progressLead.classList.add("is-warning");
    } else {
      els.progressLead.textContent = "Отметки сохраняются в этом браузере. Рисунки не сохраняются: тренировка всегда начинается с чистого листа.";
      els.progressLead.classList.remove("is-warning");
    }
  }

  function renderCategoryProgress() {
    els.categoryProgress.replaceChildren();

    CATEGORIES.forEach((category) => {
      const symbols = SYMBOLS.filter((symbol) => symbol.category === category.id);
      const mastered = symbols.filter((symbol) => state.progress[symbol.id]?.status === "mastered").length;
      const review = symbols.filter((symbol) => state.progress[symbol.id]?.status === "review").length;
      const percent = symbols.length ? (mastered / symbols.length) * 100 : 0;

      const card = document.createElement("article");
      card.className = "category-card";

      const title = document.createElement("h3");
      title.textContent = category.label;

      const count = document.createElement("p");
      count.className = "category-count";
      count.textContent = `${mastered} из ${symbols.length} освоено${review ? `, ${review} на повторении` : ""}`;

      const meter = document.createElement("div");
      meter.className = "category-meter";
      meter.setAttribute("aria-hidden", "true");
      const fill = document.createElement("span");
      fill.style.width = `${percent}%`;
      meter.append(fill);

      card.append(title, count, meter);
      els.categoryProgress.append(card);
    });
  }

  function hasProgress() {
    return Object.keys(state.progress).length > 0;
  }

  function openResetDialog() {
    if (!hasProgress()) return;
    if (typeof els.resetDialog.showModal !== "function") {
      if (window.confirm("Сбросить весь прогресс по знакам?")) resetAllProgress();
      return;
    }
    els.resetDialog.showModal();
  }

  function handleResetDialogClose() {
    if (els.resetDialog.returnValue !== "confirm") return;
    resetAllProgress();
  }

  function resetAllProgress() {
    state.progress = {};
    saveProgress();
    setCurrentSymbol(firstUnmasteredId());
    updateGlobalProgress();
    refreshAtlasStatuses();
    renderProgress();
    announce("Прогресс сброшен.");
  }

  function handleTrainClick(event) {
    const trigger = event.target.closest("[data-train-id]");
    if (!trigger) return;

    const symbol = SYMBOL_BY_ID.get(trigger.dataset.trainId);
    if (!symbol) return;

    setCurrentSymbol(symbol.id);
    navigate("trainer");
  }

  function routeFromHash() {
    const hashRoute = location.hash.replace(/^#/, "").split("?")[0];
    return ROUTES.includes(hashRoute) ? hashRoute : "trainer";
  }

  function navigate(route) {
    if (!ROUTES.includes(route)) return;
    const next = `#${route}`;
    if (location.hash !== next) {
      try {
        location.hash = route;
      } catch (error) {
        location.hash = route;
      }
    }
    applyRoute({ initial: false });
  }

  function handleRouteLinkClick(event) {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;

    const hash = link.getAttribute("href");
    if (hash === "#main" || hash === "#") return;

    const route = hash.slice(1);
    if (!ROUTES.includes(route)) return;

    event.preventDefault();
    navigate(route);
  }

  function applyRoute({ initial }) {
    const route = routeFromHash();
    state.route = route;

    Object.entries(els.views).forEach(([name, view]) => {
      view.hidden = name !== route;
    });

    els.navLinks.forEach((link) => {
      if (link.dataset.route === route) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    if (route === "atlas") {
      renderAtlas();
    } else if (route === "photos") {
      renderPhotosPage();
    } else if (route === "progress") {
      renderProgress();
    } else {
      window.requestAnimationFrame(fitBoardStage);
    }

    updateDocumentTitle();
    window.scrollTo({ top: 0, behavior: "auto" });

    if (!initial) {
      const heading = els.views[route].querySelector("h1");
      window.requestAnimationFrame(() => {
        if (!heading) return;
        heading.setAttribute("tabindex", "-1");
        heading.focus({ preventScroll: true });
      });
    }
  }

  function handleKeyboard(event) {
    if (els.resetDialog.open) return;
    if (event.repeat) return;

    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']")) {
      return;
    }

    const key = event.key.toLowerCase();
    const command = event.ctrlKey || event.metaKey;

    if (command && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
      return;
    }

    if (command && key === "y") {
      event.preventDefault();
      redo();
      return;
    }

    if (command || event.altKey || state.graded) return;

    if (key === "b") {
      event.preventDefault();
      setTool("brush");
    } else if (key === "e") {
      event.preventDefault();
      setTool("eraser");
    } else if (event.key === "1") {
      event.preventDefault();
      setColor("black");
    } else if (event.key === "2") {
      event.preventDefault();
      setColor("red");
    }
  }

  function showReferenceError() {
    const card = els.referenceThumb.closest(".reference-card");
    if (!card) return;
    removeReferenceError();
    const message = document.createElement("p");
    message.className = "image-error";
    message.id = "reference-error";
    message.textContent = "Не удалось загрузить эталон. Проверьте папку assets.";
    card.append(message);
    els.referenceThumb.hidden = true;
    announce("Не удалось загрузить изображение эталона.");
  }

  function removeReferenceError() {
    const error = document.getElementById("reference-error");
    if (error) error.remove();
    if (els.referenceThumb) els.referenceThumb.hidden = false;
  }

  function announce(message) {
    if (!els.liveRegion) return;
    window.clearTimeout(announceTimer);
    els.liveRegion.textContent = "";
    announceTimer = window.setTimeout(() => {
      els.liveRegion.textContent = message;
    }, 40);
  }

  function normalizeText(value) {
    return String(value).toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
  }

  function formatIndex(index) {
    return String(index).padStart(2, "0");
  }

  function plural(count, forms) {
    const tail = count % 100;
    const last = count % 10;
    if (last === 1 && tail !== 11) return forms[0];
    if (last >= 2 && last <= 4 && (tail < 12 || tail > 14)) return forms[1];
    return forms[2];
  }
})();
