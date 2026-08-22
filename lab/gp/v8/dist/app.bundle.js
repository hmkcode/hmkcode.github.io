(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // js/data.js
  var data_export = {};
  __export(data_exports, {
    addIncomingPoints: () => addIncomingPoints,
    addManualPoint: () => addManualPoint,
    closeDataLoadModal: () => closeDataLoadModal,
    initData: () => initData,
    loadPointsFromJsonFile: () => loadPointsFromJsonFile,
    loadPointsFromService: () => loadPointsFromService,
    normalizeIncomingPoint: () => normalizeIncomingPoint,
    openDataLoadModal: () => openDataLoadModal,
    refreshPointsAfterDataChange: () => refreshPointsAfterDataChange,
    setDataLoadMessage: () => setDataLoadMessage,
    setDataSourceMode: () => setDataSourceMode,
    transformIncomingData: () => transformIncomingData,
    updateSelectedJsonFileName: () => updateSelectedJsonFileName
  });
  var state;
  var els;
  var normalizeType;
  var applyFilters;
  var drawPoints;
  var renderClustersOnMap;
  var renderCenterSummary;
  var renderDrawer;
  function initData(context2) {
    ({ state, els } = context2);
    ({ normalizeType, applyFilters, drawPoints, renderClustersOnMap, renderCenterSummary, renderDrawer } = context2.services);
  }
  function openDataLoadModal() {
    els.dataLoadModal.classList.add("open");
    els.dataLoadModal.setAttribute("aria-hidden", "false");
    els.dataLoadButton.classList.add("active");
    setDataLoadMessage("");
  }
  function closeDataLoadModal() {
    els.dataLoadModal.classList.remove("open");
    els.dataLoadModal.setAttribute("aria-hidden", "true");
    els.dataLoadButton.classList.remove("active");
  }
  function setDataSourceMode(mode) {
    document.querySelectorAll(".data-source-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.sourceMode === mode);
    });
    document.querySelectorAll(".data-source-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.sourcePanel === mode);
    });
    setDataLoadMessage("");
  }
  function setDataLoadMessage(message, kind) {
    els.dataLoadMessage.textContent = message || "";
    els.dataLoadMessage.classList.remove("error", "success");
    if (kind) {
      els.dataLoadMessage.classList.add(kind);
    }
  }
  function updateSelectedJsonFileName() {
    const file = els.jsonFileInput.files && els.jsonFileInput.files[0];
    els.selectedJsonFile.textContent = file ? file.name : "No file selected";
    setDataLoadMessage("");
  }
  async function loadPointsFromJsonFile() {
    const file = els.jsonFileInput.files && els.jsonFileInput.files[0];
    if (!file) {
      setDataLoadMessage("Choose a JSON file first.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setDataLoadMessage("JSON file must be 5 MB or smaller.", "error");
      return;
    }
    try {
      const raw = JSON.parse(await file.text());
      const transformed = transformIncomingData(
        raw,
        els.fileMassageEnabled.checked,
        els.fileMassageCode.value
      );
      const added = addIncomingPoints(transformed);
      setDataLoadMessage(`${added} point${added === 1 ? "" : "s"} loaded from JSON.`, "success");
    } catch (error) {
      setDataLoadMessage(error.message || "Could not load the JSON file.", "error");
    }
  }
  async function loadPointsFromService() {
    const url = els.serviceUrlInput.value.trim();
    if (!url) {
      setDataLoadMessage("Enter a service URL first.", "error");
      return;
    }
    els.loadServiceButton.disabled = true;
    els.loadServiceButton.textContent = "Loading\u2026";
    try {
      const response = await fetch(url, { headers: { Accept: "application/json" } });
      if (!response.ok) {
        throw new Error(`Service returned HTTP ${response.status}.`);
      }
      const raw = await response.json();
      const transformed = transformIncomingData(
        raw,
        els.serviceMassageEnabled.checked,
        els.serviceMassageCode.value
      );
      const added = addIncomingPoints(transformed);
      setDataLoadMessage(`${added} point${added === 1 ? "" : "s"} loaded from service.`, "success");
    } catch (error) {
      const hint = error instanceof TypeError ? " The browser may also be blocking the request because of CORS." : "";
      setDataLoadMessage((error.message || "Could not call the service.") + hint, "error");
    } finally {
      els.loadServiceButton.disabled = false;
      els.loadServiceButton.textContent = "Call Service";
    }
  }
  function transformIncomingData(data, enabled, code) {
    if (!enabled) {
      return data;
    }
    if (!code.trim()) {
      throw new Error("Enter a transformation function body or disable data massage.");
    }
    let transformed;
    try {
      transformed = new Function("data", `"use strict";
${code}`)(data);
    } catch (error) {
      throw new Error(`Transformation failed: ${error.message}`);
    }
    return transformed;
  }
  function addIncomingPoints(rawPoints) {
    if (!Array.isArray(rawPoints)) {
      throw new Error("Loaded data must be an array of point objects.");
    }
    const existingIds = new Set(state.points.map((point) => String(point.id)));
    const prepared = rawPoints.map((point, index) => normalizeIncomingPoint(point, index));
    for (const point of prepared) {
      if (existingIds.has(String(point.id))) {
        throw new Error(`Duplicate point ID: ${point.id}.`);
      }
      existingIds.add(String(point.id));
    }
    state.points.push(...prepared);
    refreshPointsAfterDataChange();
    return prepared.length;
  }
  function normalizeIncomingPoint(point, index) {
    if (!point || typeof point !== "object" || Array.isArray(point)) {
      throw new Error(`Point ${index + 1} is not a valid object.`);
    }
    const id = String(point.id ?? "").trim();
    const name = String(point.name ?? "").trim();
    const x = Number(point.x);
    const y = Number(point.y);
    if (!id) {
      throw new Error(`Point ${index + 1} is missing id.`);
    }
    if (!name) {
      throw new Error(`Point ${id} is missing name.`);
    }
    if (!Number.isFinite(x) || x < -180 || x > 180) {
      throw new Error(`Point ${id} has an invalid longitude (x).`);
    }
    if (!Number.isFinite(y) || y < -90 || y > 90) {
      throw new Error(`Point ${id} has an invalid latitude (y).`);
    }
    return {
      id,
      name,
      status: String(point.status ?? "Active").trim() || "Active",
      type: normalizeType(point.type),
      date: String(point.date ?? "").trim(),
      x,
      y
    };
  }
  function addManualPoint() {
    try {
      const point = {
        id: els.manualId.value,
        name: els.manualName.value,
        status: els.manualStatus.value || "Active",
        type: els.manualType.value,
        date: els.manualDate.value,
        x: els.manualX.value,
        y: els.manualY.value
      };
      const added = addIncomingPoints([point]);
      setDataLoadMessage(`${added} point added.`, "success");
      [els.manualId, els.manualName, els.manualStatus, els.manualDate, els.manualX, els.manualY].forEach((input) => {
        input.value = "";
      });
      els.manualType.value = "E";
    } catch (error) {
      setDataLoadMessage(error.message || "Could not add the point.", "error");
    }
  }
  function refreshPointsAfterDataChange() {
    state.selectedPointId = null;
    state.selectedClusterId = null;
    state.clusters = [];
    state.selectedCenterIds = new Set(
      Array.from(state.selectedCenterIds).filter(
        (id) => state.points.some((point) => String(point.id) === String(id))
      )
    );
    drawPoints();
    renderCenterSummary();
    renderDrawer();
    renderClustersOnMap();
    applyFilters();
  }

  // js/map.js
  var map_exports = {};
  __export(map_exports, {
    applyClusteredPointHighlight: () => applyClusteredPointHighlight,
    calculateBounds: () => calculateBounds,
    centerOnPoint: () => centerOnPoint,
    clearClusterMemberHighlight: () => clearClusterMemberHighlight,
    continueMapPan: () => continueMapPan,
    drawCountry: () => drawCountry,
    drawPoints: () => drawPoints2,
    endMapPan: () => endMapPan,
    extractAllRings: () => extractAllRings,
    extractGeometryRings: () => extractGeometryRings,
    getSvgRadiusForMeters: () => getSvgRadiusForMeters,
    handleWheel: () => handleWheel,
    hideTooltip: () => hideTooltip,
    highlightClusterMembers: () => highlightClusterMembers,
    initMap: () => initMap,
    moveTooltip: () => moveTooltip,
    project: () => project,
    renderClustersOnMap: () => renderClustersOnMap2,
    resetView: () => resetView,
    selectPoint: () => selectPoint,
    showClusterTooltip: () => showClusterTooltip,
    showPointTooltip: () => showPointTooltip,
    startMapPan: () => startMapPan,
    updateMarkerSizes: () => updateMarkerSizes,
    updateViewport: () => updateViewport,
    zoomAtCenter: () => zoomAtCenter
  });
  var state2;
  var els2;
  var TYPE_COLORS;
  var SVG_NS;
  var MAP_WIDTH;
  var MAP_HEIGHT;
  var PADDING;
  var MIN_ZOOM;
  var MAX_ZOOM;
  var MARKER_RADIUS;
  var DIM_OPACITY;
  var normalizeType2;
  var escapeHtml;
  var selectCluster;
  var radiusToLatitudeDelta;
  var updateHighlightedLegend;
  var renderPointList;
  var formatClusterName;
  function initMap(context2) {
    ({ state: state2, els: els2 } = context2);
    ({ TYPE_COLORS, SVG_NS, MAP_WIDTH, MAP_HEIGHT, PADDING, MIN_ZOOM, MAX_ZOOM, MARKER_RADIUS, DIM_OPACITY } = context2.constants);
    ({ normalizeType: normalizeType2, escapeHtml, selectCluster, radiusToLatitudeDelta, updateHighlightedLegend, renderPointList, formatClusterName } = context2.services);
  }
  function extractAllRings(geojson) {
    const rings = [];
    if (geojson.type === "FeatureCollection") {
      geojson.features.forEach((feature) => {
        extractGeometryRings(feature.geometry, rings);
      });
    } else if (geojson.type === "Feature") {
      extractGeometryRings(geojson.geometry, rings);
    } else {
      extractGeometryRings(geojson, rings);
    }
    return rings;
  }
  function extractGeometryRings(geometry, output) {
    if (!geometry) {
      return;
    }
    if (geometry.type === "Polygon") {
      geometry.coordinates.forEach((ring) => output.push(ring));
      return;
    }
    if (geometry.type === "MultiPolygon") {
      geometry.coordinates.forEach((polygon) => {
        polygon.forEach((ring) => output.push(ring));
      });
      return;
    }
    if (geometry.type === "GeometryCollection") {
      geometry.geometries.forEach((item) => {
        extractGeometryRings(item, output);
      });
    }
  }
  function calculateBounds(rings) {
    let minLon = Infinity;
    let maxLon = -Infinity;
    let minLat = Infinity;
    let maxLat = -Infinity;
    rings.forEach((ring) => {
      ring.forEach(([lon, lat]) => {
        minLon = Math.min(minLon, Number(lon));
        maxLon = Math.max(maxLon, Number(lon));
        minLat = Math.min(minLat, Number(lat));
        maxLat = Math.max(maxLat, Number(lat));
      });
    });
    return {
      minLon,
      maxLon,
      minLat,
      maxLat
    };
  }
  function project(lat, lon) {
    const bounds = state2.bounds;
    const lonRange = bounds.maxLon - bounds.minLon;
    const latRange = bounds.maxLat - bounds.minLat;
    const usableWidth = MAP_WIDTH - PADDING * 2;
    const usableHeight = MAP_HEIGHT - PADDING * 2;
    const centerLat = (bounds.minLat + bounds.maxLat) / 2;
    const longitudeScale = Math.cos(centerLat * Math.PI / 180);
    const geographicWidth = lonRange * longitudeScale;
    const geographicHeight = latRange;
    const scale = Math.min(
      usableWidth / geographicWidth,
      usableHeight / geographicHeight
    );
    const renderedWidth = geographicWidth * scale;
    const renderedHeight = geographicHeight * scale;
    const startX = (MAP_WIDTH - renderedWidth) / 2;
    const startY = (MAP_HEIGHT - renderedHeight) / 2;
    return {
      x: startX + (lon - bounds.minLon) * longitudeScale * scale,
      y: startY + (bounds.maxLat - lat) * scale
    };
  }
  function drawCountry() {
    els2.countryLayer.innerHTML = "";
    state2.geoRings.forEach((ring) => {
      const pathData = ring.map(([lon, lat], index) => {
        const p = project(Number(lat), Number(lon));
        return `${index === 0 ? "M" : "L"} ${p.x} ${p.y}`;
      }).join(" ") + " Z";
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", pathData);
      path.setAttribute("class", "country");
      els2.countryLayer.appendChild(path);
    });
  }
  function drawPoints2() {
    els2.pointsLayer.innerHTML = "";
    state2.points.forEach((point) => {
      const projected = project(Number(point.y), Number(point.x));
      const type = normalizeType2(point.type);
      const circle = document.createElementNS(SVG_NS, "circle");
      circle.setAttribute("cx", projected.x);
      circle.setAttribute("cy", projected.y);
      circle.setAttribute("r", MARKER_RADIUS / state2.zoom);
      circle.setAttribute("fill", TYPE_COLORS[type]);
      circle.setAttribute("class", "point");
      circle.dataset.pointId = point.id;
      circle.addEventListener("mouseenter", (event) => {
        showPointTooltip(event, point);
      });
      circle.addEventListener("mousemove", moveTooltip);
      circle.addEventListener("mouseleave", hideTooltip);
      circle.addEventListener("click", (event) => {
        event.stopPropagation();
        selectPoint(point.id);
      });
      els2.pointsLayer.appendChild(circle);
    });
  }
  function renderClustersOnMap2() {
    els2.clusterLayer.innerHTML = "";
    els2.clusterRadiusLayer.innerHTML = "";
    clearClusterMemberHighlight();
    if (!state2.clustering.showClusters) {
      return;
    }
    state2.clusters.forEach((cluster) => {
      const center = cluster.center;
      const projected = project(Number(center.y), Number(center.x));
      const type = normalizeType2(center.type);
      const color = TYPE_COLORS[type];
      const radius = getSvgRadiusForMeters(
        center,
        cluster.radiusMeters
      );
      const radiusCircle = document.createElementNS(SVG_NS, "circle");
      radiusCircle.setAttribute("cx", projected.x);
      radiusCircle.setAttribute("cy", projected.y);
      radiusCircle.setAttribute("r", radius);
      radiusCircle.setAttribute("fill", color);
      radiusCircle.setAttribute("stroke", color);
      radiusCircle.setAttribute("class", "cluster-radius");
      els2.clusterRadiusLayer.appendChild(radiusCircle);
      [28, 20].forEach((size) => {
        const halo = document.createElementNS(SVG_NS, "circle");
        halo.setAttribute("cx", projected.x);
        halo.setAttribute("cy", projected.y);
        halo.setAttribute("r", size / state2.zoom);
        halo.setAttribute("fill", color);
        halo.setAttribute("class", "cluster-halo");
        els2.clusterLayer.appendChild(halo);
      });
      const marker = document.createElementNS(SVG_NS, "circle");
      marker.setAttribute("cx", projected.x);
      marker.setAttribute("cy", projected.y);
      marker.setAttribute("r", 14 / state2.zoom);
      marker.setAttribute("fill", color);
      marker.setAttribute("class", "cluster-marker");
      marker.addEventListener("click", (event) => {
        event.stopPropagation();
        selectCluster(cluster.id);
      });
      marker.addEventListener("mouseenter", (event) => {
        showClusterTooltip(event, cluster);
      });
      marker.addEventListener("mousemove", moveTooltip);
      marker.addEventListener("mouseleave", hideTooltip);
      els2.clusterLayer.appendChild(marker);
      if (state2.clustering.showCount) {
        const text = document.createElementNS(SVG_NS, "text");
        text.setAttribute("x", projected.x);
        text.setAttribute("y", projected.y);
        text.setAttribute("class", "cluster-count-text");
        text.setAttribute("font-size", 14 / state2.zoom);
        text.textContent = cluster.members.length;
        els2.clusterLayer.appendChild(text);
      }
    });
    if (state2.clustering.showClusteredPoints) {
      applyClusteredPointHighlight();
    }
  }
  function getSvgRadiusForMeters(center, meters) {
    const deltaLat = radiusToLatitudeDelta(meters);
    const p1 = project(
      Number(center.y),
      Number(center.x)
    );
    const p2 = project(
      Number(center.y) + deltaLat,
      Number(center.x)
    );
    return Math.max(2, Math.abs(p2.y - p1.y));
  }
  function highlightClusterMembers(clusterId) {
    clearClusterMemberHighlight();
    const cluster = state2.clusters.find((item) => item.id === clusterId);
    if (!cluster) {
      return;
    }
    const ids = new Set(
      cluster.members.map((point) => String(point.id))
    );
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      marker.classList.toggle(
        "cluster-member",
        ids.has(String(marker.dataset.pointId))
      );
    });
  }
  function clearClusterMemberHighlight() {
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      marker.classList.remove("cluster-member");
    });
  }
  function applyClusteredPointHighlight() {
    const clusteredIds = /* @__PURE__ */ new Set();
    state2.clusters.forEach((cluster) => {
      cluster.members.forEach((point) => clusteredIds.add(String(point.id)));
    });
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      const isClustered = clusteredIds.has(String(marker.dataset.pointId));
      marker.classList.toggle("cluster-member", isClustered);
      marker.classList.toggle("highlighted", isClustered);
      marker.classList.toggle("dimmed", !isClustered);
      marker.style.opacity = isClustered ? "1" : String(DIM_OPACITY);
    });
    const clusteredPoints = state2.points.filter((point) => clusteredIds.has(String(point.id)));
    updateHighlightedLegend(clusteredPoints);
  }
  function selectPoint(pointId) {
    state2.selectedPointId = pointId;
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      marker.classList.toggle(
        "selected",
        String(marker.dataset.pointId) === String(pointId)
      );
    });
    const point = state2.points.find((item) => {
      return String(item.id) === String(pointId);
    });
    if (point) {
      centerOnPoint(point);
    }
    renderPointList();
  }
  function centerOnPoint(point) {
    const projected = project(
      Number(point.y),
      Number(point.x)
    );
    state2.zoom = Math.min(
      MAX_ZOOM,
      Math.max(state2.zoom, 2.2)
    );
    state2.panX = MAP_WIDTH / 2 - projected.x * state2.zoom;
    state2.panY = MAP_HEIGHT / 2 - projected.y * state2.zoom;
    updateViewport();
    updateMarkerSizes();
    renderClustersOnMap2();
  }
  function showPointTooltip(event, point) {
    const type = normalizeType2(point.type);
    els2.tooltip.innerHTML = `
    <div class="tooltip-title">
      <span
        class="dot"
        style="background:${TYPE_COLORS[type]}"
      ></span>
      ${escapeHtml(point.name)}
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">ID</span>
      <span>${escapeHtml(point.id)}</span>
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">Name</span>
      <span>${escapeHtml(point.name)}</span>
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">Status</span>
      <span>${escapeHtml(point.status)}</span>
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">Type</span>
      <span>${type}</span>
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">Date</span>
      <span>${escapeHtml(point.date)}</span>
    </div>

    <div class="tooltip-divider"></div>

    <div class="tooltip-row">
      <span class="tooltip-label">Longitude</span>
      <span>${Number(point.x).toFixed(5)}</span>
    </div>

    <div class="tooltip-row">
      <span class="tooltip-label">Latitude</span>
      <span>${Number(point.y).toFixed(5)}</span>
    </div>
  `;
    els2.tooltip.style.display = "block";
    moveTooltip(event);
  }
  function showClusterTooltip(event, cluster) {
    const members = cluster.members.map((point) => {
      const type = normalizeType2(point.type);
      return `
      <div class="tooltip-member-row">
        <span class="dot type-${type.toLowerCase()}"></span>
        <span>${escapeHtml(point.name)}</span>
      </div>
    `;
    }).join("");
    els2.tooltip.innerHTML = `
    <div class="tooltip-title">
      ${escapeHtml(formatClusterName(cluster))}
    </div>
    <div class="tooltip-cluster-members">
      ${members}
    </div>
  `;
    els2.tooltip.style.display = "block";
    moveTooltip(event);
  }
  function moveTooltip(event) {
    const offset = 18;
    const width = els2.tooltip.offsetWidth;
    const height = els2.tooltip.offsetHeight;
    let left = event.clientX + offset;
    let top = event.clientY - height - offset;
    if (left + width > window.innerWidth) {
      left = event.clientX - width - offset;
    }
    if (top < 8) {
      top = event.clientY + offset;
    }
    els2.tooltip.style.left = `${left}px`;
    els2.tooltip.style.top = `${top}px`;
  }
  function hideTooltip() {
    els2.tooltip.style.display = "none";
  }
  function updateViewport() {
    els2.viewport.setAttribute(
      "transform",
      `translate(${state2.panX} ${state2.panY}) scale(${state2.zoom})`
    );
  }
  function updateMarkerSizes() {
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      marker.setAttribute(
        "r",
        MARKER_RADIUS / state2.zoom
      );
    });
  }
  function zoomAtCenter(factor) {
    const centerX = MAP_WIDTH / 2;
    const centerY = MAP_HEIGHT / 2;
    const worldX = (centerX - state2.panX) / state2.zoom;
    const worldY = (centerY - state2.panY) / state2.zoom;
    state2.zoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        state2.zoom * factor
      )
    );
    state2.panX = centerX - worldX * state2.zoom;
    state2.panY = centerY - worldY * state2.zoom;
    updateViewport();
    updateMarkerSizes();
    renderClustersOnMap2();
  }
  function resetView() {
    state2.zoom = 1;
    state2.panX = 0;
    state2.panY = 0;
    state2.selectedPointId = null;
    updateViewport();
    updateMarkerSizes();
    renderClustersOnMap2();
    els2.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      marker.classList.remove("selected");
    });
  }
  function handleWheel(event) {
    event.preventDefault();
    const rect = els2.map.getBoundingClientRect();
    const mouseX = (event.clientX - rect.left) / rect.width * MAP_WIDTH;
    const mouseY = (event.clientY - rect.top) / rect.height * MAP_HEIGHT;
    const worldX = (mouseX - state2.panX) / state2.zoom;
    const worldY = (mouseY - state2.panY) / state2.zoom;
    const factor = event.deltaY < 0 ? 1.15 : 0.87;
    state2.zoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        state2.zoom * factor
      )
    );
    state2.panX = mouseX - worldX * state2.zoom;
    state2.panY = mouseY - worldY * state2.zoom;
    updateViewport();
    updateMarkerSizes();
    renderClustersOnMap2();
  }
  function startMapPan(event) {
    if (event.button !== 0) {
      return;
    }
    state2.draggingMap = true;
    state2.lastMouseX = event.clientX;
    state2.lastMouseY = event.clientY;
    els2.mapContainer.classList.add("dragging");
  }
  function continueMapPan(event) {
    if (!state2.draggingMap) {
      return;
    }
    const rect = els2.map.getBoundingClientRect();
    const dx = (event.clientX - state2.lastMouseX) / rect.width * MAP_WIDTH;
    const dy = (event.clientY - state2.lastMouseY) / rect.height * MAP_HEIGHT;
    state2.panX += dx;
    state2.panY += dy;
    state2.lastMouseX = event.clientX;
    state2.lastMouseY = event.clientY;
    updateViewport();
  }
  function endMapPan() {
    state2.draggingMap = false;
    els2.mapContainer.classList.remove("dragging");
  }

  // js/clustering.js
  var clustering_exports = {};
  __export(clustering_exports, {
    addCenterPoints: () => addCenterPoints,
    applyClustering: () => applyClustering,
    calculateClusters: () => calculateClusters,
    canonicalClusterKey: () => canonicalClusterKey,
    clearCenterPoints: () => clearCenterPoints,
    distanceMeters: () => distanceMeters,
    formatClusterName: () => formatClusterName2,
    getSelectedCenters: () => getSelectedCenters,
    handleDragEnd: () => handleDragEnd,
    handleDragStart: () => handleDragStart,
    initClustering: () => initClustering,
    radiusToLatitudeDelta: () => radiusToLatitudeDelta2,
    removeCenterPoint: () => removeCenterPoint,
    removeCenterType: () => removeCenterType,
    renderCenterPoints: () => renderCenterPoints,
    renderCenterSummary: () => renderCenterSummary2,
    renderClusterMemberRows: () => renderClusterMemberRows,
    renderClustersList: () => renderClustersList,
    renderDrawer: () => renderDrawer2,
    resetClustering: () => resetClustering,
    resolveDraggedPoints: () => resolveDraggedPoints,
    selectCluster: () => selectCluster2,
    selectMembers: () => selectMembers,
    setDrawerMode: () => setDrawerMode,
    setupDropTarget: () => setupDropTarget,
    syncRadiusFromInput: () => syncRadiusFromInput,
    syncRadiusFromSlider: () => syncRadiusFromSlider,
    toRadians: () => toRadians,
    updateClusteringOptions: () => updateClusteringOptions,
    updateRadiusOverflowLabel: () => updateRadiusOverflowLabel
  });
  var state3;
  var els3;
  var TYPE_COLORS2;
  var normalizeType3;
  var escapeHtml2;
  var matchesSearch;
  var countTypes;
  var renderClustersOnMap3;
  var clearClusterMemberHighlight2;
  var centerOnPoint2;
  var applyFilters2;
  var applyClusteredPointHighlight2;
  function initClustering(context2) {
    ({ state: state3, els: els3 } = context2);
    ({ TYPE_COLORS: TYPE_COLORS2 } = context2.constants);
    ({ normalizeType: normalizeType3, escapeHtml: escapeHtml2, matchesSearch, countTypes, renderClustersOnMap: renderClustersOnMap3, clearClusterMemberHighlight: clearClusterMemberHighlight2, centerOnPoint: centerOnPoint2, applyFilters: applyFilters2, applyClusteredPointHighlight: applyClusteredPointHighlight2 } = context2.services);
  }
  var EARTH_RADIUS_METERS = 63710088e-1;
  function toRadians(value) {
    return value * Math.PI / 180;
  }
  function distanceMeters(pointA, pointB) {
    const lat1 = toRadians(Number(pointA.y));
    const lat2 = toRadians(Number(pointB.y));
    const deltaLat = lat2 - lat1;
    const deltaLon = toRadians(Number(pointB.x) - Number(pointA.x));
    const haversine = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
    return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(haversine)));
  }
  function canonicalClusterKey(memberIds) {
    return memberIds.map(String).sort().join("|");
  }
  function selectMembers(center, points, radiusMeters, excludeSameType) {
    const candidates = points.map((point) => ({
      point,
      distance: distanceMeters(center, point)
    })).filter((item) => item.distance <= radiusMeters).sort((a, b) => a.distance - b.distance);
    if (!excludeSameType) {
      return candidates.map((item) => item.point);
    }
    const centerType = String(center.type || "U").toUpperCase();
    return candidates.map((item) => item.point).filter((point) => {
      if (String(point.id) === String(center.id)) {
        return true;
      }
      const pointType = String(point.type || "U").toUpperCase();
      return pointType !== centerType;
    });
  }
  function calculateClusters(points, selectedCenterIds, radiusMeters, excludeSameType) {
    const pointById = new Map(
      points.map((point) => [String(point.id), point])
    );
    const centers = Array.from(selectedCenterIds).map((id) => pointById.get(String(id))).filter(Boolean);
    const seen = /* @__PURE__ */ new Set();
    const clusters = [];
    for (const center of centers) {
      const members = selectMembers(
        center,
        points,
        radiusMeters,
        excludeSameType
      );
      if (members.length < 2) {
        continue;
      }
      const key = canonicalClusterKey(
        members.map((point) => point.id)
      );
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      clusters.push({
        id: `C${String(clusters.length + 1).padStart(3, "0")}`,
        center,
        members,
        radiusMeters,
        key
      });
    }
    return clusters;
  }
  function radiusToLatitudeDelta2(radiusMeters) {
    return radiusMeters / 111320;
  }
  function setDrawerMode(mode) {
    state3.drawerMode = mode;
    const tabs = [
      els3.clusterPointsTab,
      els3.centerPointsTab,
      els3.clustersTab
    ];
    tabs.forEach((tab) => {
      tab.classList.toggle(
        "active",
        tab.dataset.drawerMode === mode
      );
    });
    renderDrawer2();
  }
  function renderDrawer2() {
    els3.drawerPointsPanel.classList.toggle(
      "active",
      state3.drawerMode === "POINTS"
    );
    els3.drawerCenterPanel.classList.toggle(
      "active",
      state3.drawerMode === "CENTER_POINTS"
    );
    els3.drawerClustersPanel.classList.toggle(
      "active",
      state3.drawerMode === "CLUSTERS"
    );
    renderCenterPoints();
    renderClustersList();
  }
  function renderCenterPoints() {
    const centers = getSelectedCenters();
    els3.drawerCenterCount.textContent = centers.length;
    els3.centerPointsTabCount.textContent = centers.length;
    els3.drawerCenterList.innerHTML = "";
    if (!centers.length) {
      els3.drawerCenterList.innerHTML = `
      <div class="empty-list">
        No center points selected.
      </div>
    `;
      return;
    }
    centers.forEach((point) => {
      const type = normalizeType3(point.type);
      const row = document.createElement("div");
      row.className = "center-point-row";
      row.innerHTML = `
      <span class="dot type-${type.toLowerCase()}"></span>

      <span class="center-point-name">
        ${escapeHtml2(point.name)}
      </span>

      <span class="point-type-badge badge-${type.toLowerCase()}">
        ${type}
      </span>

      <span class="center-point-selected">\u2713</span>

      <button
        class="center-point-remove"
        type="button"
        aria-label="Remove center point"
      >
        \xD7
      </button>
    `;
      row.querySelector(".center-point-remove").addEventListener("click", () => {
        removeCenterPoint(point.id);
      });
      els3.drawerCenterList.appendChild(row);
    });
  }
  function formatClusterName2(cluster) {
    return `${cluster.center.name} (${Math.round(cluster.radiusMeters)} m)`;
  }
  function renderClusterMemberRows(cluster) {
    return cluster.members.map((point) => {
      const type = normalizeType3(point.type);
      return `
      <div class="cluster-member-row">
        <span class="dot type-${type.toLowerCase()}"></span>
        <span>${escapeHtml2(point.name)}</span>
      </div>
    `;
    }).join("");
  }
  function renderClustersList() {
    els3.drawerClusterCount.textContent = state3.clusters.length;
    els3.clustersTabCount.textContent = state3.clusters.length;
    els3.drawerClusterList.innerHTML = "";
    if (!state3.clusters.length) {
      els3.drawerClusterList.innerHTML = `
      <div class="empty-list">
        No clusters generated yet.
      </div>
    `;
      return;
    }
    state3.clusters.forEach((cluster) => {
      const card = document.createElement("div");
      card.className = "cluster-card";
      if (cluster.id === state3.selectedClusterId) {
        card.classList.add("selected");
      }
      card.innerHTML = `
      <div class="cluster-card-header">
        <span class="cluster-name">
          ${escapeHtml2(formatClusterName2(cluster))}
        </span>
        <span class="cluster-count">
          ${cluster.members.length} points
        </span>
      </div>
      <div class="cluster-members-list">
        ${renderClusterMemberRows(cluster)}
      </div>
    `;
      card.addEventListener("click", () => {
        selectCluster2(cluster.id);
      });
      els3.drawerClusterList.appendChild(card);
    });
  }
  function handleDragStart(event) {
    const source = event.currentTarget;
    const kind = source.dataset.dragKind;
    let payload;
    if (kind === "point") {
      payload = {
        kind: "point",
        pointId: source.dataset.pointId
      };
    } else {
      payload = {
        kind: "type",
        type: source.dataset.type
      };
    }
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData(
      "application/json",
      JSON.stringify(payload)
    );
    source.classList.add("dragging");
  }
  function handleDragEnd(event) {
    event.currentTarget.classList.remove("dragging");
  }
  function setupDropTarget(target) {
    target.addEventListener("dragover", (event) => {
      event.preventDefault();
      target.classList.add("drag-over");
      event.dataTransfer.dropEffect = "copy";
    });
    target.addEventListener("dragleave", () => {
      target.classList.remove("drag-over");
    });
    target.addEventListener("drop", (event) => {
      event.preventDefault();
      target.classList.remove("drag-over");
      let payload;
      try {
        payload = JSON.parse(
          event.dataTransfer.getData("application/json")
        );
      } catch {
        return;
      }
      addCenterPoints(resolveDraggedPoints(payload));
    });
  }
  function resolveDraggedPoints(payload) {
    if (payload.kind === "point") {
      const point = state3.points.find((item) => {
        return String(item.id) === String(payload.pointId);
      });
      return point ? [point] : [];
    }
    const base = state3.points.filter((point) => {
      return matchesSearch(point, state3.sidebarSearchText);
    });
    if (payload.type === "ALL") {
      return base;
    }
    return base.filter((point) => {
      return normalizeType3(point.type) === payload.type;
    });
  }
  function addCenterPoints(points) {
    points.forEach((point) => {
      state3.selectedCenterIds.add(String(point.id));
    });
    renderCenterSummary2();
    renderDrawer2();
  }
  function getSelectedCenters() {
    return state3.points.filter((point) => {
      return state3.selectedCenterIds.has(String(point.id));
    });
  }
  function removeCenterPoint(pointId) {
    state3.selectedCenterIds.delete(String(pointId));
    renderCenterSummary2();
    renderDrawer2();
  }
  function removeCenterType(type) {
    state3.points.forEach((point) => {
      if (normalizeType3(point.type) === type) {
        state3.selectedCenterIds.delete(String(point.id));
      }
    });
    renderCenterSummary2();
    renderDrawer2();
  }
  function clearCenterPoints() {
    state3.selectedCenterIds.clear();
    renderCenterSummary2();
    renderDrawer2();
  }
  function renderCenterSummary2() {
    const centers = getSelectedCenters();
    const counts = countTypes(centers);
    els3.selectedCenterTotal.textContent = centers.length;
    els3.centerPointsTabCount.textContent = centers.length;
    els3.selectedCenterSummary.innerHTML = "";
    ["E", "D", "A", "U"].forEach((type) => {
      if (!counts[type]) {
        return;
      }
      const chip = document.createElement("div");
      chip.className = "selected-type-chip";
      chip.innerHTML = `
      <span
        class="type-label"
        style="color:${TYPE_COLORS2[type]}"
      >
        ${type}
      </span>

      <span class="selected-type-count">
        ${counts[type]}
      </span>

      <button
        class="selected-type-remove"
        type="button"
        aria-label="Remove ${type} center points"
      >
        \xD7
      </button>
    `;
      chip.querySelector(".selected-type-remove").addEventListener("click", () => {
        removeCenterType(type);
      });
      els3.selectedCenterSummary.appendChild(chip);
    });
    els3.removeAllCentersButton.disabled = centers.length === 0;
  }
  function updateRadiusOverflowLabel() {
    els3.radiusScaleMax.textContent = state3.clustering.radiusMeters > 5e4 ? "50 km+" : "50 km";
    els3.radiusSlider.classList.toggle(
      "overflow",
      state3.clustering.radiusMeters > 5e4
    );
  }
  function syncRadiusFromInput() {
    const number = Number(els3.radiusInput.value);
    if (!Number.isFinite(number) || number <= 0) {
      return;
    }
    const factor = els3.radiusUnit.value === "KILOMETERS" ? 1e3 : 1;
    state3.clustering.radiusMeters = number * factor;
    els3.radiusSlider.value = Math.min(
      5e4,
      Math.max(0, state3.clustering.radiusMeters)
    );
    updateRadiusOverflowLabel();
  }
  function syncRadiusFromSlider() {
    const meters = Number(els3.radiusSlider.value);
    state3.clustering.radiusMeters = meters;
    if (els3.radiusUnit.value === "KILOMETERS") {
      els3.radiusInput.value = (meters / 1e3).toFixed(
        meters % 1e3 === 0 ? 0 : 2
      );
    } else {
      els3.radiusInput.value = meters;
    }
    updateRadiusOverflowLabel();
  }
  function updateClusteringOptions() {
    state3.clustering.showClusters = els3.showClustersOption.checked;
    state3.clustering.showCount = els3.showClusterCountOption.checked;
    state3.clustering.excludeSameType = els3.excludeSameTypeOption.checked;
    state3.clustering.showClusteredPoints = els3.showMembersOption.checked;
    renderClustersOnMap3();
  }
  function applyClustering() {
    syncRadiusFromInput();
    els3.clusteringMessage.textContent = "";
    if (!state3.selectedCenterIds.size) {
      els3.clusteringMessage.textContent = "Select at least one center point.";
      return;
    }
    state3.clusters = calculateClusters(
      state3.points,
      state3.selectedCenterIds,
      state3.clustering.radiusMeters,
      state3.clustering.excludeSameType
    );
    renderCenterSummary2();
    setDrawerMode("CLUSTERS");
    renderClustersOnMap3();
    if (state3.clustering.showClusteredPoints) {
      applyClusteredPointHighlight2();
    }
  }
  function resetClustering() {
    state3.selectedCenterIds.clear();
    state3.clusters = [];
    state3.selectedClusterId = null;
    state3.clustering = {
      radiusMeters: 1e3,
      excludeSameType: true,
      showClusters: true,
      showCount: true,
      showClusteredPoints: false
    };
    els3.radiusInput.value = "1000";
    els3.radiusUnit.value = "METERS";
    els3.radiusSlider.value = "1000";
    els3.excludeSameTypeOption.checked = true;
    els3.showClustersOption.checked = true;
    els3.showClusterCountOption.checked = true;
    els3.showMembersOption.checked = false;
    updateRadiusOverflowLabel();
    els3.clusteringMessage.textContent = "";
    els3.clusterLayer.innerHTML = "";
    els3.clusterRadiusLayer.innerHTML = "";
    renderCenterSummary2();
    renderDrawer2();
    clearClusterMemberHighlight2();
    applyFilters2();
  }
  function selectCluster2(clusterId) {
    state3.selectedClusterId = clusterId;
    setDrawerMode("CLUSTERS");
    const cluster = state3.clusters.find((item) => item.id === clusterId);
    if (!cluster) {
      return;
    }
    centerOnPoint2(cluster.center);
    renderDrawer2();
    if (state3.clustering.showClusteredPoints) {
      applyClusteredPointHighlight2();
    }
  }

  // js/ui.js
  var ui_exports = {};
  __export(ui_exports, {
    applyFilters: () => applyFilters3,
    bindEvents: () => bindEvents,
    countTypes: () => countTypes2,
    escapeHtml: () => escapeHtml3,
    getHighlightedPoints: () => getHighlightedPoints,
    getSidebarPoints: () => getSidebarPoints,
    initUI: () => initUI,
    matchesSearch: () => matchesSearch2,
    matchesType: () => matchesType,
    normalizeType: () => normalizeType4,
    renderPointList: () => renderPointList2,
    toggleClusteringDrawer: () => toggleClusteringDrawer,
    toggleSidebar: () => toggleSidebar,
    toggleTheme: () => toggleTheme,
    updateFixedCounts: () => updateFixedCounts,
    updateHighlightedLegend: () => updateHighlightedLegend2
  });
  var state4;
  var els4;
  var TYPE_COLORS3;
  var DIM_OPACITY2;
  var openDataLoadModal2;
  var closeDataLoadModal2;
  var setDataSourceMode2;
  var setDataLoadMessage2;
  var updateSelectedJsonFileName2;
  var loadPointsFromJsonFile2;
  var loadPointsFromService2;
  var addManualPoint2;
  var selectPoint2;
  var resetView2;
  var zoomAtCenter2;
  var handleWheel2;
  var startMapPan2;
  var continueMapPan2;
  var endMapPan2;
  var applyClusteredPointHighlight3;
  var clearClusterMemberHighlight3;
  var handleDragStart2;
  var handleDragEnd2;
  var setupDropTarget2;
  var setDrawerMode2;
  var clearCenterPoints2;
  var syncRadiusFromInput2;
  var syncRadiusFromSlider2;
  var updateClusteringOptions2;
  var applyClustering2;
  var resetClustering2;
  function initUI(context2) {
    ({ state: state4, els: els4 } = context2);
    ({ TYPE_COLORS: TYPE_COLORS3, DIM_OPACITY: DIM_OPACITY2 } = context2.constants);
    ({ openDataLoadModal: openDataLoadModal2, closeDataLoadModal: closeDataLoadModal2, setDataSourceMode: setDataSourceMode2, setDataLoadMessage: setDataLoadMessage2, updateSelectedJsonFileName: updateSelectedJsonFileName2, loadPointsFromJsonFile: loadPointsFromJsonFile2, loadPointsFromService: loadPointsFromService2, addManualPoint: addManualPoint2, selectPoint: selectPoint2, resetView: resetView2, zoomAtCenter: zoomAtCenter2, handleWheel: handleWheel2, startMapPan: startMapPan2, continueMapPan: continueMapPan2, endMapPan: endMapPan2, applyClusteredPointHighlight: applyClusteredPointHighlight3, clearClusterMemberHighlight: clearClusterMemberHighlight3, handleDragStart: handleDragStart2, handleDragEnd: handleDragEnd2, setupDropTarget: setupDropTarget2, setDrawerMode: setDrawerMode2, clearCenterPoints: clearCenterPoints2, syncRadiusFromInput: syncRadiusFromInput2, syncRadiusFromSlider: syncRadiusFromSlider2, updateClusteringOptions: updateClusteringOptions2, applyClustering: applyClustering2, resetClustering: resetClustering2 } = context2.services);
  }
  function bindEvents() {
    els4.sidebarSearchInput.addEventListener("input", () => {
      state4.sidebarSearchText = els4.sidebarSearchInput.value.trim().toLowerCase();
      applyFilters3();
    });
    document.querySelectorAll(".type-filter").forEach((button) => {
      button.addEventListener("click", () => {
        state4.activeType = button.dataset.type;
        document.querySelectorAll(".type-filter").forEach((item) => {
          item.classList.remove("active");
        });
        button.classList.add("active");
        applyFilters3();
      });
      button.addEventListener("dragstart", handleDragStart2);
      button.addEventListener("dragend", handleDragEnd2);
    });
    setupDropTarget2(els4.centerDropZone);
    setupDropTarget2(els4.centerPointsTab);
    [
      els4.clusterPointsTab,
      els4.centerPointsTab,
      els4.clustersTab
    ].forEach((tab) => {
      tab.addEventListener("click", () => {
        setDrawerMode2(tab.dataset.drawerMode);
      });
    });
    els4.mainMenuButton.addEventListener("click", toggleSidebar);
    els4.sidebarClose.addEventListener("click", toggleSidebar);
    els4.sidebarToggle.addEventListener("click", toggleSidebar);
    els4.clusteringButton.addEventListener("click", toggleClusteringDrawer);
    els4.closeClusteringButton.addEventListener("click", toggleClusteringDrawer);
    els4.themeButton.addEventListener("click", toggleTheme);
    els4.dataLoadButton.addEventListener("click", openDataLoadModal2);
    els4.closeDataLoadButton.addEventListener("click", closeDataLoadModal2);
    els4.dataLoadModal.addEventListener("click", (event) => {
      if (event.target === els4.dataLoadModal) {
        closeDataLoadModal2();
      }
    });
    document.querySelectorAll(".data-source-tab").forEach((tab) => {
      tab.addEventListener("click", () => setDataSourceMode2(tab.dataset.sourceMode));
    });
    document.querySelectorAll(".data-cancel-button").forEach((button) => {
      button.addEventListener("click", closeDataLoadModal2);
    });
    els4.browseJsonButton.addEventListener("click", () => els4.jsonFileInput.click());
    els4.jsonFileInput.addEventListener("change", updateSelectedJsonFileName2);
    els4.jsonDropZone.addEventListener("dragover", (event) => {
      event.preventDefault();
      els4.jsonDropZone.classList.add("drag-over");
    });
    els4.jsonDropZone.addEventListener("dragleave", () => els4.jsonDropZone.classList.remove("drag-over"));
    els4.jsonDropZone.addEventListener("drop", (event) => {
      event.preventDefault();
      els4.jsonDropZone.classList.remove("drag-over");
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".json")) {
        setDataLoadMessage2("Please drop a JSON file.", "error");
        return;
      }
      const transfer = new DataTransfer();
      transfer.items.add(file);
      els4.jsonFileInput.files = transfer.files;
      updateSelectedJsonFileName2();
    });
    els4.fileMassageEnabled.addEventListener("change", () => {
      els4.fileMassageWrap.hidden = !els4.fileMassageEnabled.checked;
    });
    els4.serviceMassageEnabled.addEventListener("change", () => {
      els4.serviceMassageWrap.hidden = !els4.serviceMassageEnabled.checked;
    });
    els4.loadJsonButton.addEventListener("click", loadPointsFromJsonFile2);
    els4.loadServiceButton.addEventListener("click", loadPointsFromService2);
    els4.addManualPointButton.addEventListener("click", addManualPoint2);
    els4.recenterButton.addEventListener("click", resetView2);
    els4.zoomInButton.addEventListener("click", () => zoomAtCenter2(1.25));
    els4.zoomOutButton.addEventListener("click", () => zoomAtCenter2(0.8));
    els4.removeAllCentersButton.addEventListener("click", clearCenterPoints2);
    els4.radiusInput.addEventListener("input", syncRadiusFromInput2);
    els4.radiusUnit.addEventListener("change", syncRadiusFromInput2);
    els4.radiusSlider.addEventListener("input", syncRadiusFromSlider2);
    els4.showClustersOption.addEventListener("change", updateClusteringOptions2);
    els4.showClusterCountOption.addEventListener("change", updateClusteringOptions2);
    els4.excludeSameTypeOption.addEventListener("change", updateClusteringOptions2);
    els4.showMembersOption.addEventListener("change", () => {
      updateClusteringOptions2();
      if (state4.clustering.showClusteredPoints) {
        applyClusteredPointHighlight3();
      } else {
        clearClusterMemberHighlight3();
        applyFilters3();
      }
    });
    els4.resetClusteringButton.addEventListener("click", resetClustering2);
    els4.applyClusteringButton.addEventListener("click", applyClustering2);
    els4.map.addEventListener("wheel", handleWheel2, { passive: false });
    els4.map.addEventListener("mousedown", startMapPan2);
    window.addEventListener("mousemove", continueMapPan2);
    window.addEventListener("mouseup", endMapPan2);
  }
  function getHighlightedPoints() {
    return state4.points.filter((point) => {
      return matchesType(point) && matchesSearch2(point, state4.sidebarSearchText);
    });
  }
  function getSidebarPoints() {
    return getHighlightedPoints();
  }
  function matchesType(point) {
    return state4.activeType === "ALL" || normalizeType4(point.type) === state4.activeType;
  }
  function matchesSearch2(point, searchText) {
    if (!searchText) {
      return true;
    }
    return [
      point.id,
      point.name,
      point.status,
      point.type,
      point.date,
      point.x,
      point.y
    ].some((value) => {
      return String(value ?? "").toLowerCase().includes(searchText);
    });
  }
  function applyFilters3() {
    if (state4.clustering.showClusteredPoints) {
      applyClusteredPointHighlight3();
      renderPointList2();
      updateFixedCounts();
      return;
    }
    const highlighted = getHighlightedPoints();
    const highlightedIds = new Set(
      highlighted.map((point) => String(point.id))
    );
    els4.pointsLayer.querySelectorAll(".point").forEach((marker) => {
      const active = highlightedIds.has(String(marker.dataset.pointId));
      marker.classList.toggle("highlighted", active);
      marker.classList.toggle("dimmed", !active);
      marker.style.opacity = active ? "1" : String(DIM_OPACITY2);
    });
    updateHighlightedLegend2(highlighted);
    updateFixedCounts();
    renderPointList2();
  }
  function renderPointList2() {
    const points = getSidebarPoints();
    els4.pointList.innerHTML = "";
    els4.sidebarCount.textContent = `(${points.length})`;
    els4.visibleListCount.textContent = points.length;
    els4.allPointCount.textContent = state4.points.length;
    if (!points.length) {
      els4.pointList.innerHTML = `
      <div class="empty-list">
        No points match the current filter.
      </div>
    `;
      return;
    }
    points.forEach((point) => {
      const type = normalizeType4(point.type);
      const card = document.createElement("div");
      card.className = "point-card";
      card.dataset.pointId = point.id;
      card.dataset.dragKind = "point";
      card.draggable = true;
      if (String(point.id) === String(state4.selectedPointId)) {
        card.classList.add("selected");
      }
      card.innerHTML = `
      <div class="point-card-top">
        <span class="dot type-${type.toLowerCase()}"></span>

        <span class="point-name">
          ${escapeHtml3(point.name)}
        </span>

        <span class="point-type-badge badge-${type.toLowerCase()}">
          ${type}
        </span>
      </div>

      <div class="point-meta">
        <span>${escapeHtml3(point.id)}</span>
        <span>|</span>
        <span>${escapeHtml3(point.status)}</span>
        <span>|</span>
        <span>${escapeHtml3(point.date)}</span>

        <span class="point-coordinates">
          ${Number(point.x).toFixed(2)},
          ${Number(point.y).toFixed(2)}
        </span>
      </div>
    `;
      card.addEventListener("click", () => {
        selectPoint2(point.id);
      });
      card.addEventListener("dragstart", handleDragStart2);
      card.addEventListener("dragend", handleDragEnd2);
      els4.pointList.appendChild(card);
    });
  }
  function updateFixedCounts() {
    const searchMatched = state4.points.filter((point) => {
      return matchesSearch2(point, state4.sidebarSearchText);
    });
    const counts = countTypes2(searchMatched);
    els4.leftAll.textContent = searchMatched.length;
    els4.leftE.textContent = counts.E;
    els4.leftD.textContent = counts.D;
    els4.leftA.textContent = counts.A;
    els4.leftU.textContent = counts.U;
  }
  function updateHighlightedLegend2(points) {
    const counts = countTypes2(points);
    els4.legendE.textContent = counts.E;
    els4.legendD.textContent = counts.D;
    els4.legendA.textContent = counts.A;
    els4.legendU.textContent = counts.U;
  }
  function countTypes2(points) {
    const counts = {
      E: 0,
      D: 0,
      A: 0,
      U: 0
    };
    points.forEach((point) => {
      counts[normalizeType4(point.type)]++;
    });
    return counts;
  }
  function normalizeType4(type) {
    const value = String(type || "U").toUpperCase();
    return Object.hasOwn(TYPE_COLORS3, value) ? value : "U";
  }
  function toggleSidebar() {
    const collapsed = els4.sidebar.classList.toggle("collapsed");
    els4.sidebarToggle.textContent = collapsed ? "\u203A" : "\u2039";
  }
  function toggleClusteringDrawer() {
    state4.clusteringOpen = !state4.clusteringOpen;
    els4.clusteringDrawer.classList.toggle(
      "open",
      state4.clusteringOpen
    );
    els4.clusteringDrawer.setAttribute(
      "aria-hidden",
      String(!state4.clusteringOpen)
    );
    els4.clusteringButton.classList.toggle(
      "active",
      state4.clusteringOpen
    );
    els4.clusteringButton.setAttribute(
      "aria-expanded",
      String(state4.clusteringOpen)
    );
    els4.mapArea.classList.toggle("clustering-open", state4.clusteringOpen);
    window.setTimeout(() => resetView2(), 230);
  }
  function toggleTheme() {
    const dark = document.body.classList.toggle("dark");
    els4.themeButton.textContent = dark ? "\u2600" : "\u263E";
  }
  function escapeHtml3(value) {
    const div = document.createElement("div");
    div.textContent = value === void 0 || value === null ? "" : String(value);
    return div.innerHTML;
  }

  // js/app.js
  var SVG_NS2 = "http://www.w3.org/2000/svg";
  var MAP_WIDTH2 = 1e3;
  var MAP_HEIGHT2 = 800;
  var PADDING2 = 50;
  var MIN_ZOOM2 = 1;
  var MAX_ZOOM2 = 30;
  var MARKER_RADIUS2 = 6;
  var DIM_OPACITY3 = 0.12;
  var TYPE_COLORS4 = {
    E: "#e53935",
    D: "#1e88e5",
    A: "#43a047",
    U: "#f9a825"
  };
  var state5 = {
    points: [],
    geoRings: [],
    bounds: null,
    activeType: "ALL",
    sidebarSearchText: "",
    selectedCenterIds: /* @__PURE__ */ new Set(),
    clusters: [],
    selectedPointId: null,
    selectedClusterId: null,
    drawerMode: "POINTS",
    clusteringOpen: false,
    zoom: 1,
    panX: 0,
    panY: 0,
    draggingMap: false,
    lastMouseX: 0,
    lastMouseY: 0,
    clustering: {
      radiusMeters: 1e3,
      excludeSameType: true,
      showClusters: true,
      showCount: true,
      showClusteredPoints: false
    }
  };
  var els5 = {};
  var constants = { SVG_NS: SVG_NS2, MAP_WIDTH: MAP_WIDTH2, MAP_HEIGHT: MAP_HEIGHT2, PADDING: PADDING2, MIN_ZOOM: MIN_ZOOM2, MAX_ZOOM: MAX_ZOOM2, MARKER_RADIUS: MARKER_RADIUS2, DIM_OPACITY: DIM_OPACITY3, TYPE_COLORS: TYPE_COLORS4 };
  var services = { ...data_exports, ...map_exports, ...clustering_exports, ...ui_exports };
  var context = { state: state5, els: els5, constants, services };
  initData(context);
  initMap(context);
  initClustering(context);
  initUI(context);
  document.addEventListener("DOMContentLoaded", initialize);
  async function initialize() {
    cacheElements();
    bindEvents();
    try {
      const geoResponse = await fetch("sa-geo.geojson");
      if (!geoResponse.ok) throw new Error("Could not load sa-geo.geojson");
      const geojson = await geoResponse.json();
      state5.points = [];
      state5.geoRings = extractAllRings(geojson);
      state5.bounds = calculateBounds(state5.geoRings);
      drawCountry();
      drawPoints2();
      updateFixedCounts();
      renderCenterSummary2();
      renderDrawer2();
      applyFilters3();
      resetView();
    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  }
  function cacheElements() {
    [
      "mainMenuButton",
      "dataLoadButton",
      "clusteringButton",
      "themeButton",
      "sidebar",
      "sidebarClose",
      "sidebarToggle",
      "sidebarCount",
      "sidebarSearchInput",
      "pointList",
      "visibleListCount",
      "allPointCount",
      "leftAll",
      "leftE",
      "leftD",
      "leftA",
      "leftU",
      "mapArea",
      "mapContainer",
      "map",
      "viewport",
      "countryLayer",
      "clusterRadiusLayer",
      "pointsLayer",
      "clusterLayer",
      "zoomInButton",
      "zoomOutButton",
      "recenterButton",
      "legendE",
      "legendD",
      "legendA",
      "legendU",
      "clusteringDrawer",
      "closeClusteringButton",
      "clusterPointsTab",
      "centerPointsTab",
      "centerPointsTabCount",
      "clustersTab",
      "clustersTabCount",
      "drawerPointsPanel",
      "drawerCenterPanel",
      "drawerClustersPanel",
      "centerDropZone",
      "selectedCenterTotal",
      "selectedCenterSummary",
      "removeAllCentersButton",
      "drawerCenterCount",
      "drawerCenterList",
      "drawerClusterCount",
      "drawerClusterList",
      "radiusInput",
      "radiusUnit",
      "radiusSlider",
      "showClustersOption",
      "showClusterCountOption",
      "excludeSameTypeOption",
      "showMembersOption",
      "radiusScaleMax",
      "resetClusteringButton",
      "applyClusteringButton",
      "clusteringMessage",
      "dataLoadModal",
      "closeDataLoadButton",
      "dataLoadMessage",
      "jsonDropZone",
      "browseJsonButton",
      "jsonFileInput",
      "selectedJsonFile",
      "fileMassageEnabled",
      "fileMassageWrap",
      "fileMassageCode",
      "loadJsonButton",
      "serviceUrlInput",
      "serviceMassageEnabled",
      "serviceMassageWrap",
      "serviceMassageCode",
      "loadServiceButton",
      "manualId",
      "manualName",
      "manualStatus",
      "manualType",
      "manualDate",
      "manualX",
      "manualY",
      "addManualPointButton",
      "tooltip"
    ].forEach((id) => {
      els5[id] = document.getElementById(id);
    });
  }
})();
