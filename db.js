/**
 * db.js
 * Capa de persistencia de datos — localStorage
 *
 * Centraliza toda lectura/escritura para que sea facil
 * migrar a Supabase u otro backend en el futuro.
 */

'use strict';

// ─────────────────────────────────────────────────────────
// CLAVES DE ALMACENAMIENTO
// ─────────────────────────────────────────────────────────
const KEYS = {
  trabajos:      'yg_trabajos',
  cotizaciones:  'yg_cotizaciones',
};

// ─────────────────────────────────────────────────────────
// ESTADO EN MEMORIA
// ─────────────────────────────────────────────────────────
let trabajosDB     = _load(KEYS.trabajos);
let cotizacionesDB = _load(KEYS.cotizaciones);

// ─────────────────────────────────────────────────────────
// HELPERS INTERNOS
// ─────────────────────────────────────────────────────────

/**
 * Carga un array desde localStorage.
 * Devuelve [] si no existe o el JSON es invalido.
 */
function _load(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

/**
 * Persiste el estado en memoria a localStorage
 * y actualiza los badges del nav.
 */
function saveDB() {
  try {
    localStorage.setItem(KEYS.trabajos,     JSON.stringify(trabajosDB));
    localStorage.setItem(KEYS.cotizaciones, JSON.stringify(cotizacionesDB));
  } catch (e) {
    console.warn('No se pudo guardar en localStorage:', e);
  }
  updateBadges();
}

// ─────────────────────────────────────────────────────────
// API PUBLICA
// ─────────────────────────────────────────────────────────

/** Agrega un trabajo al inicio del array y persiste */
function dbAddTrabajo(snapshot) {
  trabajosDB.unshift(snapshot);
  saveDB();
}

/** Elimina un trabajo por id y persiste */
function dbDeleteTrabajo(id) {
  trabajosDB = trabajosDB.filter(t => t.id !== id);
  saveDB();
}

/** Agrega una cotizacion y persiste */
function dbAddCotizacion(cotizacion) {
  cotizacionesDB.unshift(cotizacion);
  saveDB();
}

/** Elimina una cotizacion por id y persiste */
function dbDeleteCotizacion(id) {
  cotizacionesDB = cotizacionesDB.filter(c => c.id !== id);
  saveDB();
}

/** Actualiza los badges del nav inferior */
function updateBadges() {
  const bh = document.getElementById('badge-hist');
  const bc = document.getElementById('badge-cot');

  if (bh) {
    bh.textContent  = trabajosDB.length;
    bh.style.display = trabajosDB.length > 0 ? 'block' : 'none';
  }

  if (bc) {
    bc.textContent  = cotizacionesDB.length;
    bc.style.display = cotizacionesDB.length > 0 ? 'block' : 'none';
  }
}
