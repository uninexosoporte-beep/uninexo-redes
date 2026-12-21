// Reglas para decidir qué post se publica (sin red ni archivos, para poder probarlas: node --test).
const HORA = 3600e3;
const MIN_HORAS = 2;  // tiempo mínimo que tiene el dueño para tocar ❌
const MAX_HORAS = 30; // un post más viejo ya no se publica

/** Fechas que el dueño pidió no publicar. Solo cuentan los toques de SU cuenta. */
function fechasSaltadas(respuestas, admin) {
  return new Set(respuestas
    .map((u) => u.callback_query)
    .filter((cb) => cb && String(cb.from?.id) === admin && String(cb.data).startsWith('saltar:'))
    .map((cb) => cb.data.slice('saltar:'.length)));
}

/**
 * El post pendiente más reciente que el dueño ya recibió hace entre 2 y 30 horas.
 * No depende de la fecha de hoy: GitHub puede correr la tarea varias horas tarde, incluso después de medianoche.
 * Sin aviso enviado (`avisadoEn`) no se publica nada.
 */
function elegirPost(posts, ahora = Date.now()) {
  return posts
    .filter((p) => p.estado === 'pendiente' && p.avisadoEn)
    .filter((p) => { const h = (ahora - Date.parse(p.avisadoEn)) / HORA; return h >= MIN_HORAS && h <= MAX_HORAS; })
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] || null;
}

module.exports = { fechasSaltadas, elegirPost };
