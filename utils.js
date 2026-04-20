/**
 * utils.js
 * Funciones utilitarias compartidas entre modulos
 */

'use strict';

// ─────────────────────────────────────────────────────────
// FORMATO DE MONEDA
// ─────────────────────────────────────────────────────────

/**
 * Formatea un numero como moneda MXN con 2 decimales.
 * @param {number} n
 * @returns {string}  Ej: "$1,234.56"
 */
function fmt(n) {
  return '$' + (parseFloat(n) || 0).toLocaleString('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formato compacto para numeros grandes (stats del dashboard).
 * @param {number} n
 * @returns {string}  Ej: "$12.4k" o "$1.2M"
 */
function fmtShort(n) {
  const v = parseFloat(n) || 0;
  if (v >= 1_000_000) return '$' + (v / 1_000_000).toFixed(1) + 'M';
  if (v >= 1_000)     return '$' + (v / 1_000).toFixed(1) + 'k';
  return fmt(v);
}

// ─────────────────────────────────────────────────────────
// CLASIFICACION DE MARGEN
// ─────────────────────────────────────────────────────────

/**
 * Devuelve la clase CSS segun el margen del trabajo.
 * @param {number} m  Margen en porcentaje
 * @returns {'rentable'|'warning'|'perdida'}
 */
function margenClass(m) {
  if (m >= 25) return 'rentable';
  if (m >= 10) return 'warning';
  return 'perdida';
}

/**
 * Devuelve la etiqueta de texto segun el margen.
 * @param {number} m
 * @returns {string}
 */
function margenLabel(m) {
  if (m >= 25) return 'RENTABLE';
  if (m >= 10) return 'MARGEN BAJO';
  return 'PERDIDA';
}

// ─────────────────────────────────────────────────────────
// FILAS DE COSTO
// ─────────────────────────────────────────────────────────

/**
 * Recalcula el subtotal de una fila de costo al cambiar un input.
 * @param {HTMLInputElement} input  El input que disparo el evento
 */
function calcRow(input) {
  const row  = input.closest('.cost-row');
  const ins  = row.querySelectorAll('.cost-input');
  const p    = parseFloat(ins[0]?.value) || 0;
  const q    = parseFloat(ins[1]?.value) || 0;
  const sub  = row.querySelector('.cost-subtotal');
  if (sub) sub.textContent = fmt(p * q);
}

/**
 * Suma todos los valores de las filas dentro de un contenedor.
 * @param {string} containerId
 * @returns {number}
 */
function sumSection(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return 0;
  let total = 0;
  el.querySelectorAll('.cost-row').forEach(row => {
    const ins = row.querySelectorAll('.cost-input');
    total += (parseFloat(ins[0]?.value) || 0) * (parseFloat(ins[1]?.value) || 1);
  });
  return total;
}

/**
 * Agrega una fila de costo vacia a un contenedor.
 * @param {string} containerId
 */
function addRow(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const row = document.createElement('div');
  row.className = 'cost-row fade-up';
  row.innerHTML = `
    <input class="cost-input" placeholder="Nombre del insumo" style="text-align:left; font-size:11px;">
    <input class="cost-input" placeholder="0" oninput="calcRow(this); calcular()">
    <input class="cost-input" placeholder="1" value="1" oninput="calcRow(this); calcular()">
    <button class="del-btn" onclick="delRow(this)" aria-label="Eliminar fila">x</button>
  `;
  el.appendChild(row);
}

/**
 * Elimina la fila de costo donde se hizo click.
 * @param {HTMLButtonElement} btn
 */
function delRow(btn) {
  btn.closest('.cost-row').remove();
  calcular();
}

// ─────────────────────────────────────────────────────────
// FECHA LEGIBLE
// ─────────────────────────────────────────────────────────

/**
 * Convierte un string de fecha ISO a formato legible en espanol.
 * @param {string} dateStr  Ej: "2024-06-15"
 * @returns {string}        Ej: "15 jun 2024"
 */
function fmtFecha(dateStr) {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('es-MX', {
      day:   '2-digit',
      month: 'short',
      year:  'numeric',
    });
  } catch {
    return dateStr;
  }
}
