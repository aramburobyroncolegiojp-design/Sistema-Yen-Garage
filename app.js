/**
 * app.js
 * Punto de entrada principal de la aplicacion
 *
 * Responsabilidades:
 *  - Inicializar el estado al cargar la pagina
 *  - Controlar la navegacion entre paginas
 */

'use strict';

// ─────────────────────────────────────────────────────────
// INICIALIZACION
// ─────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
  // Fecha de hoy en los campos de fecha
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('r-fecha').value = today;
  document.getElementById('c-fecha').value = today;

  // Numero inicial de cotizacion
  autoCotNum();

  // Actualizar badges del nav
  updateBadges();

  // Renderizar preview de cotizacion vacia
  renderCot();

  console.log('Yen Garage v4 — Sistema iniciado correctamente.');
});

// ─────────────────────────────────────────────────────────
// NAVEGACION
// ─────────────────────────────────────────────────────────

/**
 * Cambia la pagina activa y actualiza el estado del nav.
 * @param {string}          pageId  El id sin el prefijo "page-"
 * @param {HTMLButtonElement} btn   El boton del nav que fue pulsado
 */
function goPage(pageId, btn) {
  // Ocultar todas las paginas
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Desactivar todos los botones del nav
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  // Activar la pagina y el boton correspondientes
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');
  if (btn)  btn.classList.add('active');

  // Scroll al inicio del area de contenido
  const scrollArea = document.getElementById('scrollArea');
  if (scrollArea) scrollArea.scrollTop = 0;

  // Acciones especificas por pagina
  if (pageId === 'historial') renderDashboard();
}
