/**
 * historial.js
 * Logica de la pagina de Historial / Dashboard
 *
 * Responsabilidades:
 *  - Calcular y mostrar estadisticas globales
 *  - Renderizar el analisis de rentabilidad (nivel 2)
 *  - Listar trabajos con filtros y busqueda
 *  - Abrir el modal de detalle de un trabajo
 *  - Listar cotizaciones guardadas
 *  - Gestionar confirmacion y eliminacion de registros
 */

'use strict';

// Estado del modal y confirmacion
let currentDetailId  = null;
let confirmCallback  = null;

// ─────────────────────────────────────────────────────────
// DASHBOARD PRINCIPAL
// ─────────────────────────────────────────────────────────

/** Calcula los KPIs globales y actualiza las tarjetas de stats */
function renderDashboard() {
  const n          = trabajosDB.length;
  const ganancia   = trabajosDB.reduce((s, t) => s + t.ganancia, 0);
  const factura    = trabajosDB.reduce((s, t) => s + t.cobrado, 0);
  const margenProm = n > 0
    ? trabajosDB.reduce((s, t) => s + t.margenReal, 0) / n
    : 0;
  const rentables  = trabajosDB.filter(t => t.margenReal >= 25).length;

  document.getElementById('ds-ganancia').textContent  = fmtShort(ganancia);
  document.getElementById('ds-factura').textContent   = fmtShort(factura);
  document.getElementById('ds-margen').textContent    = margenProm.toFixed(1) + '%';
  document.getElementById('ds-margen-sub').textContent =
    margenProm >= 25 ? 'saludable' :
    margenProm >= 10 ? 'zona gris'  :
    n > 0 ? 'critico' : 'sin datos';
  document.getElementById('ds-count').textContent     = n;
  document.getElementById('ds-count-sub').textContent =
    `${rentables} rentables · ${cotizacionesDB.length} cotizaciones`;

  _renderAnalysis(n);
  renderHistorial();
  renderCotizacionesList();
}

// ─────────────────────────────────────────────────────────
// ANALISIS DE RENTABILIDAD
// ─────────────────────────────────────────────────────────

/** Renderiza el bloque de analisis nivel 2 si hay suficientes datos */
function _renderAnalysis(n) {
  const block = document.getElementById('analysis-block');

  if (n < 2) {
    block.style.display = 'none';
    return;
  }

  block.style.display = 'block';
  const sorted = [...trabajosDB].sort((a, b) => b.margenReal - a.margenReal);
  _renderRank('top-rentables', sorted.slice(0, 3));
  _renderRank('top-perdidas',  sorted.slice(-3).reverse());
}

/**
 * Renderiza una lista de trabajos ordenados por margen.
 * @param {string}   containerId
 * @param {Array}    items
 */
function _renderRank(containerId, items) {
  const el = document.getElementById(containerId);
  if (!items.length) {
    el.innerHTML = '<div style="font-size:10px;color:var(--muted);padding:8px 0;">Sin datos suficientes</div>';
    return;
  }

  el.innerHTML = items.map((t, i) => {
    const mc      = margenClass(t.margenReal);
    const mpClass = mc === 'rentable' ? 'pos' : mc === 'warning' ? 'mid' : 'neg';
    return `
      <div class="rank-item">
        <div class="rank-num">${i + 1}</div>
        <div class="rank-info">
          <div class="rank-name">${t.vehiculo}</div>
          <div class="rank-client">${t.tipo} · ${t.cliente}</div>
        </div>
        <div class="rank-margen ${mpClass}">${t.margenReal.toFixed(0)}%</div>
      </div>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// LISTA DE TRABAJOS
// ─────────────────────────────────────────────────────────

/** Renderiza la lista de trabajos aplicando filtros */
function renderHistorial() {
  const el     = document.getElementById('lista-trabajos');
  const query  = (document.getElementById('h-search')?.value || '').toLowerCase();
  const filtro = document.getElementById('h-filter')?.value || 'todos';

  const lista = trabajosDB.filter(t => {
    const str = `${t.vehiculo} ${t.cliente} ${t.tipo} ${t.folio}`.toLowerCase();
    if (!str.includes(query)) return false;
    const mc = margenClass(t.margenReal);
    if (filtro !== 'todos' && mc !== filtro) return false;
    return true;
  });

  if (!lista.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-text">Sin resultados para esa busqueda</div></div>`;
    return;
  }

  el.innerHTML = lista.map((t, idx) => {
    const mc      = margenClass(t.margenReal);
    const mpClass = mc === 'rentable' ? 'pos' : mc === 'warning' ? 'mid' : 'neg';
    const delay   = Math.min(idx * 0.04, 0.3);

    return `
      <button
        class="h-item ${mc} fade-up"
        style="animation-delay: ${delay}s;"
        onclick="openDetail(${t.id})"
        aria-label="Ver detalle de ${t.vehiculo}"
      >
        <div class="h-item-top">
          <div>
            <div class="h-vehiculo">${t.vehiculo}</div>
            <div class="h-meta">${t.tipo} · ${t.cliente}</div>
          </div>
          <div class="h-margen-pill ${mpClass}">${t.margenReal.toFixed(1)}%</div>
        </div>
        <div class="h-item-bottom">
          <div>Cobrado: <span>${fmt(t.cobrado)}</span></div>
          <div>Ganancia: <span style="color:${t.ganancia >= 0 ? 'var(--green)' : 'var(--red)'};">${fmt(t.ganancia)}</span></div>
          <div>${t.fecha || '—'}</div>
        </div>
      </button>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// LISTA DE COTIZACIONES
// ─────────────────────────────────────────────────────────

/** Renderiza la lista de cotizaciones guardadas */
function renderCotizacionesList() {
  const el = document.getElementById('lista-cotizaciones');

  if (!cotizacionesDB.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-text">No hay cotizaciones guardadas</div></div>`;
    return;
  }

  el.innerHTML = cotizacionesDB.map((c, idx) => {
    const delay = Math.min(idx * 0.04, 0.3);
    return `
      <div
        class="h-item fade-up"
        style="cursor:default; border-left-color:var(--blue); animation-delay:${delay}s;"
      >
        <div class="h-item-top">
          <div>
            <div class="h-vehiculo" style="color:var(--blue);">${c.numero}</div>
            <div class="h-meta">${c.vehiculo} · ${c.cliente}</div>
          </div>
          <div style="font-family:var(--font-display); font-size:18px; color:var(--ink);">${fmt(c.total)}</div>
        </div>
        <div class="h-item-bottom" style="justify-content:space-between;">
          <div>${c.fecha || '—'}</div>
          <button
            class="btn-danger"
            style="padding:4px 10px; font-size:10px;"
            onclick="confirmDelete('cot', ${c.id})"
          >ELIMINAR</button>
        </div>
      </div>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────
// MODAL DE DETALLE
// ─────────────────────────────────────────────────────────

/**
 * Abre el modal de detalle de un trabajo.
 * @param {number} id  El id del trabajo (timestamp)
 */
function openDetail(id) {
  const t = trabajosDB.find(x => x.id === id);
  if (!t) return;
  currentDetailId = id;

  const mc          = margenClass(t.margenReal);
  const statusLabel = margenLabel(t.margenReal);

  document.getElementById('modal-title').textContent = t.vehiculo;

  // Porcentajes de desglose (evitar division por cero)
  const pMat = t.costoTotal > 0 ? Math.round(t.mat / t.costoTotal * 100) : 0;
  const pMO  = t.costoTotal > 0 ? Math.round(t.mo  / t.costoTotal * 100) : 0;
  const pInd = t.costoTotal > 0 ? Math.round(t.ind / t.costoTotal * 100) : 0;

  const margenColor = mc === 'rentable' ? 'var(--green)' :
                      mc === 'warning'  ? 'var(--yellow)' : 'var(--red)';

  document.getElementById('modal-body').innerHTML = `

    <!-- Margen en grande — metrica principal -->
    <div class="big-margen ${mc}">
      <div class="big-margen-num">${t.margenReal.toFixed(1)}%</div>
      <div class="big-margen-label">Margen sobre precio cobrado</div>
      <div class="big-margen-status">${statusLabel}</div>
    </div>

    <!-- Resumen del trabajo -->
    <div class="result-block">
      <div class="section-title" style="font-size:14px;">Resumen del Trabajo</div>
      <div class="detail-row">
        <div class="dr-label">Vehiculo</div>
        <div class="dr-value">${t.vehiculo}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Tipo de trabajo</div>
        <div class="dr-value">${t.tipo}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Cliente</div>
        <div class="dr-value">${t.cliente}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Folio</div>
        <div class="dr-value" style="font-size:11px; color:var(--muted);">${t.folio}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Fecha</div>
        <div class="dr-value" style="font-size:12px;">${t.fecha || '—'}</div>
      </div>
    </div>

    <!-- Datos financieros -->
    <div class="result-block">
      <div class="section-title" style="font-size:14px;">Financiero</div>
      <div class="detail-row">
        <div class="dr-label">Ingresos (cobrado)</div>
        <div class="dr-value" style="color:var(--blue);">${fmt(t.cobrado)}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Costo total real</div>
        <div class="dr-value" style="color:var(--muted);">${fmt(t.costoTotal)}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Utilidad / Ganancia</div>
        <div class="dr-value" style="color:${t.ganancia >= 0 ? 'var(--green)' : 'var(--red)'};">
          ${fmt(t.ganancia)}
        </div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Margen</div>
        <div class="dr-value" style="font-size:22px; font-family:var(--font-display); color:${margenColor};">
          ${t.margenReal.toFixed(1)}%
        </div>
      </div>
    </div>

    <!-- Desglose de costos -->
    <div class="result-block">
      <div class="section-title" style="font-size:14px;">Desglose de Costos</div>

      <div class="detail-row">
        <div class="dr-label">Materiales</div>
        <div class="dr-value">${fmt(t.mat)}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Mano de obra</div>
        <div class="dr-value">${fmt(t.mo)}</div>
      </div>
      <div class="detail-row">
        <div class="dr-label">Indirectos / Extras</div>
        <div class="dr-value">${fmt(t.ind)}</div>
      </div>

      ${t.costoTotal > 0 ? `
        <div style="margin-top:12px;">
          <div class="desglose-row">
            <div class="d-color" style="background:var(--accent);"></div>
            <div class="d-name">Materiales</div>
            <div class="d-pct">${pMat}%</div>
          </div>
          <div class="mini-bar">
            <div class="mini-fill" style="width:${pMat}%; background:var(--accent);"></div>
          </div>

          <div class="desglose-row">
            <div class="d-color" style="background:var(--blue);"></div>
            <div class="d-name">Mano de obra</div>
            <div class="d-pct">${pMO}%</div>
          </div>
          <div class="mini-bar">
            <div class="mini-fill" style="width:${pMO}%; background:var(--blue);"></div>
          </div>

          <div class="desglose-row">
            <div class="d-color" style="background:var(--muted);"></div>
            <div class="d-name">Indirectos</div>
            <div class="d-pct">${pInd}%</div>
          </div>
          <div class="mini-bar">
            <div class="mini-fill" style="width:${pInd}%; background:var(--muted);"></div>
          </div>
        </div>
      ` : ''}
    </div>

    <!-- Notas (solo si existen) -->
    ${t.notas ? `
      <div style="background:var(--surface2); border-left:3px solid var(--accent);
                  padding:10px 12px; font-size:11px; color:var(--muted); margin-bottom:12px;">
        <div style="font-size:8px; text-transform:uppercase; letter-spacing:1px;
                    color:var(--ink); margin-bottom:4px;">Notas del trabajo</div>
        ${t.notas}
      </div>` : ''}

    <!-- Timestamp -->
    <div style="font-size:8px; text-transform:uppercase; letter-spacing:1px;
                color:var(--muted); margin-bottom:16px;">
      Guardado: ${t.ts}
    </div>

    <!-- Accion de eliminar -->
    <button
      class="btn-danger"
      style="width:100%; padding:12px; font-size:13px;"
      onclick="confirmDelete('trabajo', ${t.id})"
    >
      ELIMINAR ESTE TRABAJO
    </button>
  `;

  document.getElementById('detailModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

/** Cierra el modal de detalle */
function closeDetail() {
  document.getElementById('detailModal').classList.remove('open');
  document.body.style.overflow = '';
  currentDetailId = null;
}

/**
 * Cierra el modal si el usuario toca el overlay (fuera del sheet).
 * @param {MouseEvent} e
 */
function closeDetailOnOverlay(e) {
  if (e.target === document.getElementById('detailModal')) closeDetail();
}

// ─────────────────────────────────────────────────────────
// CONFIRMACION Y ELIMINACION
// ─────────────────────────────────────────────────────────

/**
 * Muestra el dialogo de confirmacion antes de eliminar.
 * @param {'trabajo'|'cot'} type
 * @param {number}          id
 */
function confirmDelete(type, id) {
  const labels = {
    trabajo: 'Eliminar trabajo',
    cot:     'Eliminar cotizacion',
  };
  document.getElementById('confirm-title').textContent = labels[type] || 'Confirmar eliminacion';
  document.getElementById('confirm-desc').textContent  =
    'Esta accion no se puede deshacer. El registro se eliminara permanentemente.';

  confirmCallback = () => _doDelete(type, id);
  document.getElementById('confirmOverlay').classList.add('open');
}

/** Cierra el dialogo de confirmacion sin eliminar */
function closeConfirm() {
  document.getElementById('confirmOverlay').classList.remove('open');
  confirmCallback = null;
}

/** Ejecuta la eliminacion confirmada */
function executeConfirm() {
  if (confirmCallback) confirmCallback();
  closeConfirm();
}

/**
 * Realiza la eliminacion efectiva del registro.
 * @param {'trabajo'|'cot'} type
 * @param {number}          id
 */
function _doDelete(type, id) {
  if (type === 'trabajo') {
    dbDeleteTrabajo(id);
    closeDetail();
  } else if (type === 'cot') {
    dbDeleteCotizacion(id);
  }
  renderDashboard();
}
