// Manda el post del día al Telegram PERSONAL del dueño con el botón «❌ No publicar».
// Se publica solo por la noche, salvo que él toque ese botón (lo revisa publicar.cjs).
// Uso: node pedir-aprobacion.cjs [--fecha=AAAA-MM-DD]
const fs = require('fs');
const path = require('path');
const { enviarAlbum, enviarTexto } = require('./telegram.cjs');

const arg = process.argv.find((a) => a.startsWith('--fecha='));
const fecha = arg ? arg.split('=')[1] : new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
const carpeta = path.join(__dirname, 'salida', fecha);
const admin = process.env.TELEGRAM_ADMIN_CHAT_ID;

(async () => {
  if (!admin) throw new Error('Falta TELEGRAM_ADMIN_CHAT_ID');
  const archivo = path.join(carpeta, 'post.json');
  const post = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  await enviarAlbum(admin, carpeta, post.imagenes, post.textos.instagram);
  await enviarTexto(admin,
    `📅 Post del ${fecha} (${post.tipo})\n«${post.titulo}»\n\nSe publicará solo esta noche. Si no lo quieres, toca el botón.`,
    [[{ text: '❌ No publicar', callback_data: `saltar:${fecha}` }]]);
  // Sin esta marca, publicar.cjs no lo publica
  post.avisadoEn = new Date().toISOString();
  fs.writeFileSync(archivo, JSON.stringify(post, null, 1));
  console.log('Aviso enviado:', fecha);
})().catch((e) => { console.error('Error:', e.message); process.exit(1); });
