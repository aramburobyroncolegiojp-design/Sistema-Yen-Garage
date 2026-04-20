/**
 * registro.js
 * Logica de la pagina de Registro / Rentabilidad
 *
 * Responsabilidades:
 *  - Calcular costos en tiempo real (calcular)
 *  - Actualizar el veredicto y barra de margen
 *  - Guardar el snapshot del trabajo
 *  - Limpiar el formulario
 *  - Transferir datos a la pagina de Cotizacion
 */

'use strict';

// ─────────────────────────────────────────────────────────
// CALCULO PRINCIPAL
// ─────────────────────────────────────────────────────────

/**
 * Recalcula todos los totales y actualiza la UI.
 * Llamada por cada cambio en los inputs de costo.
 */
function calcular() {
  const mat = sumSection('mat-pintura')
            + sumSection('mat-prep')
            + sumSection('mat-otros');
  const mo  = sumSection('mano-obra');
  const ind = sumSection('indirectos');
  const total = mat + mo + ind;

  // Factor de prioridad (Normal / Urgente / Express)
  const prio = parseFloat(document.getElementById('r-prioridad').value) || 1;
  document.getElementById('r-factorPrio').textContent = 'x' + prio.toFixed(2);

  // Margen objetivo del slider
  const margen = parseInt(document.getElementById('r-margenSlider').value) / 100;

  // Precio sugerido: costos / (1 - margen) * factor prioridad
  const precioSug = total > 0 ? (total / (1 - margen)) * prio : 0;

  // Actualizar valores en pantalla
  document.getElementById('r-costoTotal').textContent = fmt(total);
  document.getElementById('r-precioSug').textContent  = precioSug > 0
    ? precioSug.toLocaleString('es-MX', { minimumFractionDigits: 2 })
    : '0.00';

  // Actualizar barras de desglose
  if (total > 0) {
    const pM  = Math.round(mat / total * 100);
    const pMO = Math.round(mo  / total * 100);
    const pI  = Math.round(ind / total * 100);

    document.getElementById('r-pctMat').textContent = pM  + '%';
    document.getElementById('r-pctMO').textContent  = pMO + '%';
    document.getElementById('r-pctInd').textContent = pI  + '%';

    document.getElementById('r-barMat').style.width = pM  + '%';
    document.getElementById('r-barMO').style.width  = pMO + '%';
    document.getElementById('r-barInd').style.width = pI  + '%';
  } else {
    ['r-pctMat','r-pctMO','r-pctInd'].forEach(id => {
      document.getElementById(id).textContent = '0%';
    });
    ['r-barMat','r-barMO','r-barInd'].forEach(id => {
      document.getElementById(id).style.width = '0%';
    });
  }

  document.getElementById('r-amtMat').textContent = fmt(mat);
  document.getElementById('r-amtMO').textContent  = fmt(mo);
  document.getElementById('r-amtInd').textContent = fmt(ind);

  // Actualizar veredicto con el precio actualmente ingresado
  calcularVeredicto();
}

// ─────────────────────────────────────────────────────────
// SLIDER DE MARGEN
// ─────────────────────────────────────────────────────────

/** Actualiza el label del slider al mover */
function updateMargen() {
  const val = document.getElementById('r-margenSlider').value;
  document.getElementById('r-margenDisplay').textContent = val + '%';
}

// ─────────────────────────────────────────────────────────
// VEREDICTO
// ─────────────────────────────────────────────────────────

/**
 * Calcula la ganancia real y actualiza el veredicto
 * segun el precio que el usuario ingresa como cobrado.
 */
function calcularVeredicto() {
  const costoRaw = document.getElementById('r-costoTotal').textContent.replace(/[$,]/g, '');
  const costo    = parseFloat(costoRaw) || 0;
  const cobrado  = parseFloat(document.getElementById('r-precioCobrado').value) || 0;
  const ganancia = cobrado - costo;
  const margen   = cobrado > 0 ? (ganancia / cobrado) * 100 : 0;

  // Ganancia
  const gananciaEl = document.getElementById('r-gananciaReal');
  gananciaEl.textContent  = fmt(ganancia);
  gananciaEl.style.color  = ganancia >= 0 ? 'var(--green)' : 'var(--red)';

  // Barra de margen real
  const bar = document.getElementById('r-margenBar');
  bar.style.width  = Math.max(0, Math.min(100, margen)) + '%';
  bar.className    = 'margen-bar' + (
    margen >= 25 ? '' :
    margen >= 10 ? ' w' : ' d'
  );
  document.getElementById('r-margenPct').textContent = margen.toFixed(1) + '%';

  // Veredicto
  const v = document.getElementById('r-veredicto');

  if (!costo && !cobrado) {
    v.className   = 'veredicto';
    v.innerHTML   = `<div class="v-title">INGRESA LOS DATOS</div>
                     <div class="v-sub">Completa materiales, mano de obra y precio cobrado</div>`;
    return;
  }

  if (!cobrado) {
    v.className   = 'veredicto warning';
    v.innerHTML   = `<div class="v-title">PRECIO SUGERIDO LISTO</div>
                     <div class="v-sub">Ingresa el precio que cobras al cliente para ver el veredicto</div>`;
    return;
  }

  const cls    = margenClass(margen);
  const titles = {
    rentable: 'TRABAJO RENTABLE',
    warning:  'MARGEN BAJO',
    perdida:  margen >= 0 ? 'RIESGO DE PERDIDA' : 'TRABAJO EN PERDIDA',
  };
  const subs = {
    rentable: `Margen ${margen.toFixed(1)}% — Ganancia real: ${fmt(ganancia)}`,
    warning:  `Margen ${margen.toFixed(1)}% — Considera ajustar el precio`,
    perdida:  margen >= 0
      ? `Margen ${margen.toFixed(1)}% — Casi sin ganancia real`
      : `Perdida de ${fmt(Math.abs(ganancia))} en este trabajo`,
  };

  v.className = 'veredicto ' + cls;
  v.innerHTML = `<div class="v-title">${titles[cls]}</div>
                 <div class="v-sub">${subs[cls]}</div>`;
}

// ─────────────────────────────────────────────────────────
// GUARDAR TRABAJO
// ─────────────────────────────────────────────────────────

/**
 * Valida el formulario, construye el snapshot completo
 * y lo persiste en la base de datos local.
 */
function guardarTrabajo() {
  const vehiculo = document.getElementById('r-vehiculo').value.trim();
  const tipo     = document.getElementById('r-tipo').value;

  if (!vehiculo || !tipo) {
    alert('Por favor completa los campos obligatorios: Vehiculo y Tipo de trabajo.');
    return;
  }

  const mat      = sumSection('mat-pintura') + sumSection('mat-prep') + sumSection('mat-otros');
  const mo       = sumSection('mano-obra');
  const ind      = sumSection('indirectos');
  const costoTotal = mat + mo + ind;
  const cobrado  = parseFloat(document.getElementById('r-precioCobrado').value) || 0;
  const ganancia = cobrado - costoTotal;
  const margenReal = cobrado > 0 ? (ganancia / cobrado) * 100 : 0;

  /**
   * SNAPSHOT — datos fijos al momento de guardar.
   * Estos valores NO cambian aunque se modifiquen
   * parametros futuros del sistema.
   */
  const snapshot = {
    id:          Date.now(),
    ts:          new Date().toLocaleString('es-MX'),
    // Identidad del trabajo
    vehiculo,
    tipo,
    cliente:     document.getElementById('r-cliente').value.trim() || '—',
    folio:       document.getElementById('r-folio').value.trim() || ('OT-' + Date.now()),
    fecha:       document.getElementById('r-fecha').value,
    notas:       document.getElementById('r-notas').value,
    // Financiero (snapshot inmutable)
    mat,
    mo,
    ind,
    costoTotal,
    cobrado,
    ganancia,
    margenReal,
    prio:        parseFloat(document.getElementById('r-prioridad').value) || 1,
  };

  dbAddTrabajo(snapshot);
  alert(`Trabajo guardado correctamente.\n${vehiculo} — Ganancia: ${fmt(ganancia)} (${margenReal.toFixed(1)}%)`);
}

// ─────────────────────────────────────────────────────────
// LIMPIAR FORMULARIO
// ─────────────────────────────────────────────────────────

/** Resetea todos los campos del formulario de registro */
function limpiarRegistro() {
  if (!confirm('Limpiar todos los datos del formulario?')) return;

  // Campos de texto
  ['r-vehiculo', 'r-cliente', 'r-folio', 'r-notas', 'r-precioCobrado'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

  // Selects
  document.getElementById('r-tipo').value      = '';
  document.getElementById('r-prioridad').value = '1';

  // Fecha de hoy
  document.getElementById('r-fecha').value = new Date().toISOString().split('T')[0];

  // Inputs de costo
  document.querySelectorAll('#page-registro .cost-input').forEach(i => {
    i.value = '';
  });

  // Recalcular para resetear UI
  calcular();
}

// ─────────────────────────────────────────────────────────
// TRANSFERIR A COTIZACION
// ─────────────────────────────────────────────────────────

/**
 * Copia los datos relevantes del registro
 * al formulario de cotizacion y cambia de pagina.
 */
function irACotizacion() {
  const vehiculo = document.getElementById('r-vehiculo').value;
  const cliente  = document.getElementById('r-cliente').value;
  const tipo     = document.getElementById('r-tipo').value;
  const cobrado  = document.getElementById('r-precioCobrado').value;
  const precioSug = document.getElementById('r-precioSug').textContent.replace(/[,$]/g, '');

  if (vehiculo) document.getElementById('c-vehiculo').value = vehiculo;
  if (cliente)  document.getElementById('c-cliente').value  = cliente;

  // Llena la primera partida con el tipo de trabajo y el precio
  if (tipo) {
    const precio = cobrado || precioSug;
    const container = document.getElementById('cot-partidas');
    const firstRow  = container.querySelector('.partida-row');
    if (firstRow) {
      const ins = firstRow.querySelectorAll('.cost-input');
      if (ins[0]) ins[0].value = tipo;
      if (ins[1]) ins[1].value = '1';
      if (ins[2]) ins[2].value = precio;
    }
  }

  renderCot();

  // Navegar a la pagina de cotizacion
  const cotBtn = document.querySelector('[onclick*="cotizacion"]');
  if (cotBtn) goPage('cotizacion', cotBtn);
}
