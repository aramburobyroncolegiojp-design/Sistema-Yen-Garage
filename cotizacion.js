/**
 * cotizacion.js
 * Logica del modulo de Cotizacion
 *
 * Responsabilidades:
 *  - Renderizar la vista previa del documento en tiempo real
 *  - Gestionar partidas (agregar / eliminar)
 *  - Controlar la validez de la cotizacion
 *  - Guardar la cotizacion en la base de datos
 *  - Generar numero automatico de cotizacion
 */

'use strict';

// Validez seleccionada (valor por defecto)
let validezSel = '7 dias';

// ─────────────────────────────────────────────────────────
// NUMERO AUTOMATICO
// ─────────────────────────────────────────────────────────

/**
 * Genera y asigna el siguiente numero de cotizacion
 * basado en el total de cotizaciones existentes.
 */
function autoCotNum() {
  const siguiente = cotizacionesDB.length + 1;
  const ano       = new Date().getFullYear();
  const numero    = `COT-${ano}-${String(siguiente).padStart(3, '0')}`;
  document.getElementById('c-numero').value = numero;
}

// ─────────────────────────────────────────────────────────
// VALIDEZ
// ─────────────────────────────────────────────────────────

/**
 * Actualiza la validez seleccionada y re-renderiza.
 * @param {HTMLButtonElement} btn   El boton pulsado
 * @param {string}            val   El texto de validez
 */
function setValidity(btn, val) {
  document.querySelectorAll('.val-pill').forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
  validezSel = val;
  renderCot();
}

// ─────────────────────────────────────────────────────────
// PARTIDAS
// ─────────────────────────────────────────────────────────

/** Agrega una partida de servicio vacia */
function addPartida() {
  const container = document.getElementById('cot-partidas');
  const row = document.createElement('div');
  row.className = 'partida-row fade-up';
  row.innerHTML = `
    <input class="cost-input cost-input--desc" placeholder="Descripcion del servicio..." oninput="renderCot()">
    <input class="cost-input" placeholder="1" value="1" oninput="renderCot()">
    <input class="cost-input" placeholder="0.00" oninput="renderCot()">
    <button class="del-btn" onclick="delPartida(this)" aria-label="Eliminar partida">x</button>
  `;
  container.appendChild(row);
  renderCot();
}

/** Elimina una partida de servicio */
function delPartida(btn) {
  btn.closest('.partida-row').remove();
  renderCot();
}

// ─────────────────────────────────────────────────────────
// RENDER DE VISTA PREVIA
// ─────────────────────────────────────────────────────────

/**
 * Lee todos los campos del formulario y actualiza
 * la vista previa del documento de cotizacion en tiempo real.
 */
function renderCot() {
  const numero   = document.getElementById('c-numero').value    || 'COT-001';
  const fecha    = document.getElementById('c-fecha').value;
  const cliente  = document.getElementById('c-cliente').value;
  const tel      = document.getElementById('c-tel').value;
  const vehiculo = document.getElementById('c-vehiculo').value;
  const color    = document.getElementById('c-color').value;
  const iva      = document.getElementById('c-iva').checked;
  const anticipo = parseInt(document.getElementById('c-anticipo').value) || 0;
  const tiempo   = document.getElementById('c-tiempo').value;
  const notas    = document.getElementById('c-notas').value;

  // Datos de cabecera
  document.getElementById('cd-numero').textContent    = numero;
  document.getElementById('cd-footer-num').textContent = numero;
  document.getElementById('cd-validez').textContent   = validezSel;
  document.getElementById('cd-fecha').textContent     = fmtFecha(fecha);

  // Datos del cliente
  document.getElementById('cd-cliente').textContent  = cliente  || '—';
  document.getElementById('cd-tel').textContent      = tel;
  document.getElementById('cd-vehiculo').textContent = vehiculo || '—';
  document.getElementById('cd-color').textContent    = color ? 'Color: ' + color : '';

  // Leer partidas
  const rows     = document.getElementById('cot-partidas').querySelectorAll('.partida-row');
  let subtotal   = 0;
  const partidas = [];

  rows.forEach(row => {
    const ins  = row.querySelectorAll('.cost-input');
    const desc = ins[0]?.value || '';
    const cant = parseFloat(ins[1]?.value) || 1;
    const unit = parseFloat(ins[2]?.value) || 0;
    if (desc || unit > 0) {
      partidas.push({ desc, cant, unit, total: cant * unit });
      subtotal += cant * unit;
    }
  });

  const tableEl  = document.getElementById('cd-table');
  const totalsEl = document.getElementById('cd-totals');

  // Sin partidas
  if (!partidas.length) {
    tableEl.innerHTML = `
      <div style="text-align:center; padding:20px; font-size:9px;
                  text-transform:uppercase; letter-spacing:1px; color:var(--muted);">
        Agrega partidas al formulario
      </div>`;
    totalsEl.style.display = 'none';
    return;
  }

  // Tabla de partidas
  tableEl.innerHTML = `
    <table class="cot-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Servicio</th>
          <th>Cant</th>
          <th>Precio unit</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        ${partidas.map((p, i) => `
          <tr>
            <td style="color:var(--muted);">${i + 1}</td>
            <td>${p.desc || '—'}</td>
            <td>${p.cant}</td>
            <td>${fmt(p.unit)}</td>
            <td>${fmt(p.total)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>`;

  // Totales
  totalsEl.style.display = 'block';

  const ivaAmt = iva ? subtotal * 0.16 : 0;
  const total  = subtotal + ivaAmt;
  const antAmt = anticipo > 0 ? total * (anticipo / 100) : 0;

  document.getElementById('cd-subtotal').textContent  = fmt(subtotal);
  document.getElementById('cd-iva-row').style.display = iva ? 'flex' : 'none';
  document.getElementById('cd-iva').textContent       = fmt(ivaAmt);
  document.getElementById('cd-ant-row').style.display = anticipo > 0 ? 'flex' : 'none';
  document.getElementById('cd-ant').textContent       = `${fmt(antAmt)} (${anticipo}%)`;
  document.getElementById('cd-total').textContent     = fmt(total);

  // Tiempo estimado
  const tEl = document.getElementById('cd-tiempo');
  tEl.style.display = tiempo ? 'block' : 'none';
  document.getElementById('cd-tiempo-val').textContent = tiempo;

  // Notas
  const nEl = document.getElementById('cd-notas-wrap');
  nEl.style.display = notas ? 'block' : 'none';
  document.getElementById('cd-notas').textContent = notas;
}

// ─────────────────────────────────────────────────────────
// GUARDAR COTIZACION
// ─────────────────────────────────────────────────────────

/** Persiste la cotizacion actual y genera el siguiente numero */
function guardarCotizacion() {
  const rows = document.getElementById('cot-partidas').querySelectorAll('.partida-row');
  let subtotal = 0;
  rows.forEach(row => {
    const ins = row.querySelectorAll('.cost-input');
    subtotal += (parseFloat(ins[1]?.value) || 1) * (parseFloat(ins[2]?.value) || 0);
  });

  const iva   = document.getElementById('c-iva').checked ? subtotal * 0.16 : 0;
  const total = subtotal + iva;

  const cotizacion = {
    id:       Date.now(),
    ts:       new Date().toLocaleString('es-MX'),
    numero:   document.getElementById('c-numero').value    || 'COT-001',
    cliente:  document.getElementById('c-cliente').value   || '—',
    vehiculo: document.getElementById('c-vehiculo').value  || '—',
    fecha:    document.getElementById('c-fecha').value,
    total,
  };

  dbAddCotizacion(cotizacion);
  autoCotNum();
  alert(`Cotizacion guardada correctamente.\n${cotizacion.numero} — Total: ${fmt(total)}`);
}
