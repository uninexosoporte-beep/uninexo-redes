// Publica el último post avisado al dueño, SALVO que haya tocado «❌ No publicar» en Telegram (botón de pedir-aprobacion.cjs).
// Redes activas: las que tengan sus secretos configurados. Canal de Telegram, Instagram y página de Facebook.
// Si Telegram no responde, no publica: no se puede saber si el dueño lo saltó.
// Uso: node publicar.cjs
const fs = require('fs');
const path = require('path');
const { enviarAlbum, enviarTexto, leerRespuestas, responderBoton } = require('./telegram.cjs');
const { metaConfigurado, publicarEnMeta } = require('./meta.cjs');
const { fechasSaltadas, elegirPost } = require('./decidir.cjs');

const SALIDA = path.join(__dirname, 'salida');
const admin = String(process.env.TELEGRAM_ADMIN_CHAT_ID || '');
const archivoDe = (fecha) => path.join(SALIDA, fecha, 'post.json');
const guardar = (post) => fs.writeFileSync(archivoDe(post.fecha), JSON.stringify(post, null, 1));

(async () => {
  if (!admin) throw new Error('Falta TELEGRAM_ADMIN_CHAT_ID');
  const posts = fs.readdirSync(SALIDA).filter((f) => fs.existsSync(archivoDe(f)))
    .map((f) => JSON.parse(fs.readFileSync(archivoDe(f), 'utf8')));

  const respuestas = await leerRespuestas();
  const saltadas = fechasSaltadas(respuestas, admin);
  for (const post of posts.filter((p) => p.estado === 'pendiente' && saltadas.has(p.fecha))) {
    post.estado = 'saltado';
    guardar(post);
    await enviarTexto(admin, `❌ Listo, el post del ${post.fecha} no se publicará.`);
  }
  for (const u of respuestas) {
    if (u.callback_query && String(u.callback_query.from?.id) === admin) await responderBoton(u.callback_query.id, 'Recibido 👍');
  }
  // Marca las respuestas como leídas
  if (respuestas.length) await leerRespuestas(Math.max(...respuestas.map((u) => u.update_id)) + 1);

  const post = elegirPost(posts);
  if (!post) return console.log('No hay ningún post por publicar');
  const { fecha } = post;
  const carpeta = path.join(SALIDA, fecha);

  const hechos = [], fallos = [];
  // 1) Canal de Telegram
  if (process.env.TELEGRAM_CANAL) {
    try { await enviarAlbum(process.env.TELEGRAM_CANAL, carpeta, post.imagenes, post.textos.telegram); hechos.push('Telegram'); }
    catch (e) { fallos.push(`Telegram: ${e.message}`); }
  }
  // 2) Instagram y página de Facebook (si están los secretos META_*)
  if (metaConfigurado()) {
    const r = await publicarEnMeta(fecha, post);
    hechos.push(...r.hechos);
    fallos.push(...r.fallos);
  }

  post.estado = hechos.length ? 'publicado' : 'error';
  post.publicadoEn = hechos;
  guardar(post);
  await enviarTexto(admin, [
    hechos.length ? `✅ Publicado en: ${hechos.join(', ')}` : '⚠️ No se pudo publicar en ninguna red.',
    ...fallos.map((f) => `❗ ${f}`),
  ].join('\n'));
  console.log('Resultado:', post.estado, hechos, fallos);
  if (!hechos.length) process.exit(1);
})().catch((e) => { console.error('Error:', e.message); process.exit(1); });
