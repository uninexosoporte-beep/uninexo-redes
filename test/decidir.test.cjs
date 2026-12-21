const test = require('node:test');
const assert = require('node:assert');
const { fechasSaltadas, elegirPost } = require('../decidir.cjs');

const post = (fecha, avisadoEn, estado = 'pendiente') => ({ fecha, avisadoEn, estado });
const ahora = Date.parse('2026-12-21T05:30:00Z'); // 00:30 de Perú: la tarea de las 7 p. m. llegó tarde

test('publica el post de ayer aunque la tarea corra después de medianoche', () => {
  assert.equal(elegirPost([post('2026-12-20', '2026-12-20T17:38:00Z')], ahora).fecha, '2026-12-20');
});
test('sin aviso enviado no publica (los 57 posts viejos)', () => {
  assert.equal(elegirPost([post('2026-12-20', undefined)], ahora), null);
});
test('no publica si el aviso salió hace menos de 2 horas o más de 30', () => {
  assert.equal(elegirPost([post('2026-12-21', '2026-12-21T04:30:00Z'), post('2026-12-19', '2026-12-19T17:00:00Z')], ahora), null);
});
test('no repite los ya publicados o saltados', () => {
  assert.equal(elegirPost([post('2026-12-20', '2026-12-20T17:38:00Z', 'publicado'), post('2026-12-20', '2026-12-20T17:38:00Z', 'saltado')], ahora), null);
});
test('solo el dueño puede saltar un post', () => {
  const r = [{ callback_query: { from: { id: 1 }, data: 'saltar:2026-12-20' } }, { callback_query: { from: { id: 9 }, data: 'saltar:2026-12-19' } }, { message: {} }];
  assert.deepEqual([...fechasSaltadas(r, '1')], ['2026-12-20']);
});
