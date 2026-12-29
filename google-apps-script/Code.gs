/**
 * Formulario de marcosbustamantemateo.com: apunta cada lead en la hoja, crea el contacto en Google,
 * avisa por correo (y por Telegram, si se quiere) y contesta a quien escribe con una plantilla.
 * El navegador llama aquí directamente, así que no hay ninguna clave: todo lo que llega se comprueba y tiene un límite.
 * Instalación paso a paso: README.md de esta carpeta.
 */
var WEB = 'https://www.marcosbustamantemateo.com';
var ZONA = 'Europe/Madrid';
var HOJA = 'Leads';
var HOJA_PLANTILLAS = 'Plantillas';
var COLUMNAS = ['Fecha', 'Estado', 'Nombre', 'Email', 'Qué necesita', 'Mensaje', 'Idioma', 'Contacto', 'Avisos'];
var ESTADOS = { // Fondo y texto de cada estado.
  'Nueva': ['#ffc21a', '#171437'], 'Respondida': ['#d5deff', '#1c3fc4'], 'Propuesta enviada': ['#2b59ff', '#ffffff'], 'Ganada': ['#17c98b', '#171437'], 'Descartada': ['#e9e9ef', '#625f80']
};
var NECESITA = { web: 'Una web', api: 'Una API', factory: 'Software de fábrica', automate: 'Automatizar algo', hire: 'Contratarme', other: 'Otra cosa' };
var PLANTILLAS = [ // Textos de partida de la respuesta. Se cambian en la pestaña «Plantillas», no aquí.
  ['Idioma', 'Asunto', 'Título', 'Texto', 'Despedida'],
  ['es', 'He recibido tu mensaje', 'Pedido recibido', 'Gracias por escribirme. Leo todos los mensajes y te contestaré lo antes posible.\n\nSi quieres añadir algo, responde a este correo.', 'Marcos Bustamante'],
  ['en', 'I have received your message', 'Order received', 'Thank you for writing. I read every message and will reply as soon as I can.\n\nIf you want to add anything, just reply to this email.', 'Marcos Bustamante']
];
// Gmail gratuito permite 100 destinatarios al día: los avisos tienen sitio aunque se agoten las respuestas.
var MAX_HORA = 15, MAX_DIA = 50, MAX_ACUSES_DIA = 40;

/** Ejecutar una vez a mano: crea las pestañas, programa el recordatorio y pide los permisos. */
function configurar() {
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('AVISAR_A')) props.setProperty('AVISAR_A', Session.getEffectiveUser().getEmail());
  if (!props.getProperty('LIBRO')) { // Si el script no está dentro de una hoja, la crea. Queda en tu Drive y solo la ves tú.
    var libro = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('Portfolio: leads');
    props.setProperty('LIBRO', libro.getId()); // La web no puede pedir la hoja «activa»: hay que abrirla por su identificador.
  }
  hoja_();
  plantillas_();
  People.People.Connections.list('people/me', { pageSize: 1, personFields: 'names' });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'recordar') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('recordar').timeBased().everyDays(1).atHour(9).inTimezone(ZONA).create();
  Logger.log('Tu hoja de leads: ' + enlaceLibro_());
  Logger.log('Listo. Ahora: Implementar > Nueva implementación > Aplicación web.');
}

/** Ejecutar a mano para comprobar que llega todo: fila, contacto, aviso, respuesta y Telegram. */
function probar() {
  Logger.log(JSON.stringify(procesar_({ kind: 'web', lang: 'es', name: 'Prueba de la web', email: prop_('AVISAR_A'), message: 'Esto es una prueba, se puede borrar.' })));
}

/** Ejecutar a mano para ver los correos sin tocar la hoja ni los contactos. Llegan a AVISAR_A. */
function verCorreos() {
  var d = { kind: 'factory', lang: 'es', name: 'Persona de ejemplo', email: prop_('AVISAR_A'), message: 'Hola:\n\nEsto es un ejemplo para ver el diseño del correo.' };
  [correoAviso_(d, []), correoAcuse_(d), correoAcuse_({ lang: 'en', email: d.email })].forEach(function (c) { c.to = d.email; c.subject = '[Ejemplo] ' + c.subject; MailApp.sendEmail(c); });
  Logger.log('Enviados tres correos de ejemplo.');
}

/** Opcional. Ejecutar a mano después de guardar TELEGRAM_TOKEN y escribirle algo al bot. */
function conectarTelegram() {
  var mensajes = llamarTelegram_('getUpdates', {}).filter(function (u) { return u.message; });
  if (!mensajes.length) throw new Error('El bot no tiene mensajes. Escríbele «hola» en Telegram y vuelve a ejecutar esta función.');
  var chat = mensajes[mensajes.length - 1].message.chat;
  PropertiesService.getScriptProperties().setProperty('TELEGRAM_CHAT', String(chat.id));
  llamarTelegram_('sendMessage', { chat_id: String(chat.id), text: 'Conectado. Aquí llegarán los mensajes del portfolio.' });
}

/** La ejecuta el activador cada mañana: avisa de los leads que siguen en «Nueva» pasado un día. */
function recordar() {
  var h = hoja_(), limite = Date.now() - 86400000;
  if (h.getLastRow() < 2) return;
  var filas = h.getRange(2, 1, h.getLastRow() - 1, COLUMNAS.length).getValues().filter(function (f) { return f[1] === 'Nueva' && f[0] && f[0].getTime && f[0].getTime() < limite; });
  if (!filas.length) return;
  var titulo = filas.length === 1 ? 'Tienes 1 lead sin responder' : 'Tienes ' + filas.length + ' leads sin responder';
  MailApp.sendEmail({
    to: prop_('AVISAR_A'), name: 'Portfolio', subject: '⏰ ' + titulo,
    body: [titulo, ''].concat(filas.map(function (f) { return '- ' + f[2] + ' (' + f[3] + '): ' + f[4]; }), ['', enlaceLibro_()]).join('\n'),
    htmlBody: plantilla_({ lang: 'es', previa: titulo, cuerpo: titulo_(titulo) + datos_(filas.map(function (f) { return ['👤', esc_(f[2]) + '<br><span style="font-weight:400">' + esc_(f[4]) + ', ' + esc_(f[3]) + '</span>']; })) + boton_('📋 Abrir la hoja', enlaceLibro_()), pie: 'Cambia el estado en la hoja y dejará de salir aquí.' })
  });
}

function doPost(e) {
  try {
    var texto = e && e.postData ? e.postData.contents : '';
    if (!texto || texto.length > 20000) return responder_({ ok: false, error: 'datos' });
    var d = JSON.parse(texto);
    if (!d || typeof d !== 'object') return responder_({ ok: false, error: 'datos' });
    if (d.website) return responder_({ ok: true }); // Campo oculto: solo lo rellenan los robots.
    if (!(Number(d.seconds) >= 3)) return responder_({ ok: false, error: 'rapido' });
    d = limpiar_(d);
    if (!d) return responder_({ ok: false, error: 'datos' });
    var paso = admitir_(d);
    if (paso === 'repetido') return responder_({ ok: true });
    if (paso !== 'ok') return responder_({ ok: false, error: paso });
    var r = procesar_(d);
    if (!r.ok) CacheService.getScriptCache().remove(huella_(d)); // Para que pueda intentarlo otra vez.
    return responder_(r);
  } catch (err) {
    console.error(err);
    return responder_({ ok: false, error: 'interno' });
  }
}

/** Abrir la dirección en el navegador sirve para saber si está publicada. */
function doGet() { return responder_({ ok: true, servicio: 'formulario' }); }

/** Solo pasan los campos conocidos, con su tipo y su tamaño. */
function limpiar_(d) {
  var t = function (v, max) { return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : ''; };
  var r = { kind: t(d.kind, 20), name: t(d.name, 100).replace(/\s+/g, ' '), email: t(d.email, 200), message: t(d.message, 5000), lang: d.lang === 'en' ? 'en' : 'es' };
  var bien = Object.prototype.hasOwnProperty.call(NECESITA, r.kind) && r.name.length >= 2 && r.message.length >= 10 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]{2,}$/.test(r.email);
  return bien ? r : null;
}

function huella_(d) { return 'lead:' + resumen_(d.email.toLowerCase() + '|' + d.message); }
function resumen_(v) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8)); }

/** Frena los envíos repetidos y las avalanchas. Al llegar al límite, la web ofrece escribir por correo. */
function admitir_(d) {
  return conBloqueo_(function () {
    var cache = CacheService.getScriptCache(), hora = 'hora:' + Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd HH');
    if (cache.get(huella_(d))) return 'repetido';
    var n = Number(cache.get(hora) || 0);
    if (n >= MAX_HORA || !contar_('leads', MAX_DIA)) return 'limite';
    cache.put(hora, String(n + 1), 3600);
    cache.put(huella_(d), '1', 600);
    return 'ok';
  });
}

/** Suma uno al contador del día, si queda sitio. Va en las propiedades porque la caché puede vaciarse. */
function contar_(que, max) {
  var props = PropertiesService.getScriptProperties(), hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd');
  var c = JSON.parse(props.getProperty('CONTADOR') || '{}');
  if (c.dia !== hoy) c = { dia: hoy };
  if ((c[que] || 0) >= max) return false;
  c[que] = (c[que] || 0) + 1;
  props.setProperty('CONTADOR', JSON.stringify(c));
  return true;
}

/** Cada paso va por separado: si uno falla, los demás siguen y el fallo queda anotado en la fila. */
function procesar_(d) {
  var fallos = [];
  var intentar = function (nombre, fn) {
    try { return fn(); } catch (err) { console.error(nombre, err); fallos.push(nombre); return null; }
  };
  var marca = intentar('hoja', function () { return guardar_(d); });
  var contacto = intentar('contacto', function () { return contacto_(d); });
  var avisado = intentar('aviso', function () { var c = correoAviso_(d, fallos); c.to = prop_('AVISAR_A'); MailApp.sendEmail(c); return true; });
  var telegram = intentar('telegram', function () { return telegram_(d); });
  intentar('respuesta', function () { acuse_(d); });
  if (marca) intentar('hoja', function () { anotar_(marca, d.email, contacto || 'No', fallos.length ? 'Falló: ' + fallos.join(', ') : ''); });
  // Solo es un éxito si te has enterado: por la hoja, por correo o por Telegram.
  return marca || avisado || telegram ? { ok: true } : { ok: false, error: 'aviso' };
}

// ---- Hoja ----

function libro_() { return SpreadsheetApp.openById(prop_('LIBRO')); }
function enlaceLibro_() { return 'https://docs.google.com/spreadsheets/d/' + encodeURIComponent(prop_('LIBRO')) + '/edit'; }

function hoja_() {
  var libro = libro_(), h = libro.getSheetByName(HOJA);
  if (!h) {
    h = libro.insertSheet(HOJA, 0);
    h.getRange(1, 1, 1, COLUMNAS.length).setValues([COLUMNAS]);
    disenar_(h);
  }
  return h;
}

/** Un texto que empieza por = + - @ sería una fórmula: el apóstrofo lo deja como texto. */
function celda_(v) { return /^\s*[=+\-@]/.test(v) ? "'" + v : v; }

/** Devuelve la fecha exacta, que identifica la fila aunque se ordene la hoja. */
function guardar_(d) {
  return conBloqueo_(function () {
    var ahora = new Date();
    hoja_().appendRow([ahora, 'Nueva', celda_(d.name), celda_(d.email), NECESITA[d.kind], celda_(d.message), d.lang === 'en' ? 'Inglés' : 'Español', '', '']);
    SpreadsheetApp.flush();
    return ahora.getTime();
  });
}

function anotar_(marca, email, contacto, avisos) {
  conBloqueo_(function () {
    var h = hoja_(), filas = h.getRange(2, 1, h.getLastRow() - 1, 4).getValues();
    for (var i = filas.length - 1; i >= 0; i--) {
      var f = filas[i][0];
      if (!f || !f.getTime || Math.abs(f.getTime() - marca) > 1500 || String(filas[i][3]) !== email) continue;
      h.getRange(i + 2, COLUMNAS.indexOf('Contacto') + 1, 1, 2).setValues([[contacto, avisos]]);
      return;
    }
  });
}

function conBloqueo_(fn) {
  var bloqueo = LockService.getScriptLock();
  bloqueo.waitLock(10000);
  try { return fn(); } finally { bloqueo.releaseLock(); }
}

/** Ejecutar a mano para dejar la hoja con su diseño. No cambia ningún dato. */
function disenar() { disenar_(hoja_()); }

function disenar_(h) {
  var filas = h.getMaxRows(), n = COLUMNAS.length, todo = h.getRange(1, 1, filas, n);
  var columna = function (nombre) { return h.getRange(2, COLUMNAS.indexOf(nombre) + 1, filas - 1, 1); };
  h.getBandings().forEach(function (b) { b.remove(); });
  todo.setFontFamily('Archivo').setFontSize(10).setFontColor('#171437').setVerticalAlignment('middle').setHorizontalAlignment('left').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  todo.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false).setHeaderRowColor('#171437').setFirstRowColor('#ffffff').setSecondRowColor('#edf0fb');
  h.getRange(1, 1, 1, n).setFontColor('#ffffff').setFontWeight('bold').setFontSize(11);
  h.setFrozenRows(1);
  h.setRowHeight(1, 40);
  h.setHiddenGridlines(true);
  h.setTabColor('#ffc21a');
  [140, 150, 180, 230, 150, 460, 80, 100, 180].forEach(function (ancho, i) { h.setColumnWidth(i + 1, ancho); });
  columna('Fecha').setNumberFormat('dd/mm/yyyy hh:mm');
  columna('Nombre').setFontWeight('bold');
  columna('Mensaje').setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  columna('Estado').setHorizontalAlignment('center').setFontWeight('bold').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(ESTADOS), true).build());
  var reglas = Object.keys(ESTADOS).map(function (e) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(e).setBackground(ESTADOS[e][0]).setFontColor(ESTADOS[e][1]).setRanges([columna('Estado')]).build();
  });
  reglas.push(SpreadsheetApp.newConditionalFormatRule().whenCellNotEmpty().setBackground('#ffd9d5').setFontColor('#b3151f').setRanges([columna('Avisos')]).build());
  h.setConditionalFormatRules(reglas);
  if (!h.getFilter()) todo.createFilter();
}

/** Pestaña con los textos de la respuesta. Se crea con los de partida y después manda lo que haya escrito en ella. */
function plantillas_() {
  var libro = libro_(), h = libro.getSheetByName(HOJA_PLANTILLAS);
  if (!h) {
    h = libro.insertSheet(HOJA_PLANTILLAS, 1);
    h.getRange(1, 1, PLANTILLAS.length, PLANTILLAS[0].length).setValues(PLANTILLAS).setFontFamily('Archivo').setVerticalAlignment('top').setWrap(true);
    h.getRange(1, 1, 1, PLANTILLAS[0].length).setBackground('#171437').setFontColor('#ffffff').setFontWeight('bold');
    h.setFrozenRows(1);
    h.setTabColor('#2b59ff');
    [70, 240, 220, 480, 200].forEach(function (ancho, i) { h.setColumnWidth(i + 1, ancho); });
  }
  return h;
}

/** Una celda borrada, o una hoja que no se puede leer, usa el texto de partida. */
function textos_(lang) {
  var base = PLANTILLAS.filter(function (f) { return f[0] === lang; })[0], fila = [];
  try {
    fila = plantillas_().getDataRange().getValues().filter(function (f) { return String(f[0]).trim().toLowerCase() === lang; })[0] || [];
  } catch (err) { console.error('plantillas', err); }
  var v = base.map(function (b, i) { return String(fila[i] || '').trim() || b; });
  return { asunto: v[1].replace(/\s+/g, ' '), titulo: v[2], texto: v[3], despedida: v[4] };
}

// ---- Contactos ----

/** Crea el contacto si no existe ya uno con ese email. */
function contacto_(d) {
  var buscar = function (q) { return People.People.searchContacts({ query: q, readMask: 'emailAddresses', pageSize: 10 }).results || []; };
  buscar(''); // Google pide esta llamada previa para refrescar la búsqueda.
  var email = d.email.toLowerCase();
  var existe = buscar(d.email).some(function (r) { return (r.person.emailAddresses || []).some(function (x) { return String(x.value).toLowerCase() === email; }); });
  if (existe) return 'Ya existía';
  People.People.createContact({ names: [{ givenName: d.name }], emailAddresses: [{ value: d.email }], biographies: [{ value: 'Portfolio: ' + NECESITA[d.kind], contentType: 'TEXT_PLAIN' }] });
  return 'Creado';
}

// ---- Correos ----

function esc_(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function parrafos_(v) { return esc_(v).replace(/\r?\n/g, '<br>'); }
var LETRA = "Archivo,'Segoe UI',Helvetica,Arial,sans-serif";

/** Plantilla común. Tablas y estilos en línea, que es lo que entienden todos los programas de correo. */
function plantilla_(o) {
  return '<!DOCTYPE html><html lang="' + o.lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>' +
    '<body style="margin:0;padding:0;background:#ffc21a">' +
    '<div style="display:none;max-height:0;overflow:hidden">' + esc_(o.previa) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffc21a"><tr><td align="center" style="padding:28px 12px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">' +
    '<tr><td style="padding:0 4px 18px"><a href="' + WEB + '" style="font:800 26px/1 ' + LETRA + ';letter-spacing:-.03em;color:#171437;text-decoration:none"><img src="' + WEB + '/images/icon-192.png" width="44" height="44" alt="" style="vertical-align:middle;border:0;margin-right:10px">Marcos Bustamante</a></td></tr>' +
    '<tr><td style="background:#ffffff;border:3px solid #171437;border-radius:18px;padding:30px 28px;font:400 17px/1.55 ' + LETRA + ';color:#171437">' + o.cuerpo + '</td></tr>' +
    '<tr><td style="padding:18px 8px 0;font:400 14px/1.6 ' + LETRA + ';color:#171437">' + o.pie + '</td></tr>' +
    '</table></td></tr></table></body></html>';
}
function titulo_(t) { return '<h1 style="margin:0 0 16px;font:800 30px/1.1 ' + LETRA + ';letter-spacing:-.03em;color:#171437">' + esc_(t) + '</h1>'; }
function boton_(texto, url) { return '<a href="' + esc_(url) + '" style="display:inline-block;margin:0 8px 8px 0;padding:14px 22px;background:#171437;color:#ffffff;border-radius:12px;font:700 16px/1.2 ' + LETRA + ';text-decoration:none">' + esc_(texto) + '</a>'; }
/** Filas de icono y dato. El dato ya viene en HTML. */
function datos_(filas) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px">' + filas.map(function (f) {
    return '<tr><td valign="top" style="width:34px;padding:8px 0;font-size:20px;line-height:1.2">' + f[0] + '</td><td valign="top" style="padding:8px 0;font:700 17px/1.4 ' + LETRA + ';word-break:break-word">' + f[1] + '</td></tr>';
  }).join('') + '</table>';
}

/** Aviso para ti. Todo lo que ha escrito la persona pasa por esc_. */
function correoAviso_(d, fallos) {
  var asunto = NECESITA[d.kind] + ': ' + d.name, falla = fallos.length ? 'Atención, ha fallado: ' + fallos.join(', ') + '. Guarda este correo.' : '';
  var idioma = d.lang === 'en' ? 'Inglés' : 'Español';
  return {
    replyTo: d.email, name: 'Portfolio', subject: '📦 ' + asunto,
    body: [falla, 'Nombre: ' + d.name, 'Email: ' + d.email, 'Qué necesita: ' + NECESITA[d.kind], 'Idioma: ' + idioma, '', d.message, '', 'Si respondes a este correo, le escribes directamente.', enlaceLibro_()].join('\n').trim(),
    htmlBody: plantilla_({
      lang: 'es', previa: d.message.slice(0, 90),
      cuerpo: (falla ? '<p style="margin:0 0 20px;padding:12px 16px;background:#ffd9d5;border-radius:10px;color:#8f0f18">⚠️ ' + esc_(falla) + '</p>' : '') + titulo_('Pedido nuevo') +
        datos_([['👤', esc_(d.name)], ['✉️', '<a href="mailto:' + esc_(encodeURIComponent(d.email)) + '" style="color:#1c3fc4">' + esc_(d.email) + '</a>'], ['📦', esc_(NECESITA[d.kind])], ['💬', idioma]]) +
        '<div style="margin:0 0 24px;padding:18px 20px;background:#edf0fb;border-radius:12px">' + parrafos_(d.message) + '</div>' +
        boton_('↩️ Responder', 'mailto:' + encodeURIComponent(d.email)) + boton_('📋 Abrir la hoja', enlaceLibro_()),
      pie: 'También puedes responder directamente a este correo.'
    })
  };
}

/** Respuesta a quien escribe. No repite su nombre ni su mensaje, para que nadie la use para enviar textos a terceros. */
function correoAcuse_(d) {
  var t = textos_(d.lang), en = d.lang === 'en', web = WEB + (en ? '/en/' : '/');
  var ignora = en ? 'If this wasn\'t you, please ignore this email.' : 'Si no has sido tú, ignora este correo.';
  return {
    replyTo: prop_('AVISAR_A'), name: 'Marcos Bustamante', subject: t.asunto,
    body: [t.texto, '', t.despedida, web, '', ignora].join('\n'),
    htmlBody: plantilla_({ lang: d.lang, previa: t.texto.slice(0, 90), cuerpo: titulo_('📦 ' + t.titulo) + '<p style="margin:0 0 20px">' + parrafos_(t.texto) + '</p><p style="margin:0;font-weight:700">' + parrafos_(t.despedida) + '</p>', pie: '<a href="' + web + '" style="color:#171437;font-weight:700">🌐 ' + web.replace(/^https:\/\/|\/$/g, '') + '</a><br>' + ignora })
  };
}

/** Una respuesta por dirección cada seis horas, y un máximo al día. */
function acuse_(d) {
  var cache = CacheService.getScriptCache(), clave = 'respuesta:' + resumen_(d.email.toLowerCase());
  var toca = conBloqueo_(function () {
    if (cache.get(clave) || !contar_('acuses', MAX_ACUSES_DIA)) return false;
    cache.put(clave, '1', 21600);
    return true;
  });
  if (!toca) return;
  var correo = correoAcuse_(d);
  correo.to = d.email;
  MailApp.sendEmail(correo);
}

// ---- Telegram ----

/** Aviso opcional. Va como texto sin formato: nada de lo escrito en el formulario se interpreta. */
function telegram_(d) {
  var props = PropertiesService.getScriptProperties(), chat = props.getProperty('TELEGRAM_CHAT');
  if (!props.getProperty('TELEGRAM_TOKEN') || !chat) return false;
  llamarTelegram_('sendMessage', { chat_id: chat, text: ['📦 ' + NECESITA[d.kind], '', '👤 ' + d.name, '✉️ ' + d.email, '', '💬 ' + d.message].join('\n').slice(0, 4000) });
  return true;
}

/** Los errores no incluyen la dirección, porque lleva la clave del bot. */
function llamarTelegram_(metodo, datos) {
  var token = prop_('TELEGRAM_TOKEN'), r;
  try {
    r = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/' + metodo, { method: 'post', contentType: 'application/json', payload: JSON.stringify(datos), muteHttpExceptions: true }).getContentText());
  } catch (err) {
    throw new Error('Telegram no responde.');
  }
  if (!r.ok) throw new Error('Telegram: ' + r.description);
  return r.result;
}

function prop_(nombre) {
  var v = PropertiesService.getScriptProperties().getProperty(nombre);
  if (!v) throw new Error('Falta la propiedad ' + nombre + '. ¿Has ejecutado configurar?');
  return v;
}

function responder_(datos) { return ContentService.createTextOutput(JSON.stringify(datos)).setMimeType(ContentService.MimeType.JSON); }
