/**
 * Respaldo en Google Drive para la app "Gym".
 * Guarda tus datos en la carpeta "GYM App/Data" de tu Drive:
 *  - gym-datos.json: tus datos al día.
 *  - gym-datos-dia-anterior.json: la versión del día anterior, por si acaso.
 *  - gym-AAAA-semanaNN.json: una copia por semana (se conservan las últimas 12).
 *  - Photos/: tus fotos de progreso, cuando tocas "Subir fotos ahora" en la app. Van en una carpeta
 *    por semana de carga (por ejemplo Photos/2026-semana52), que solo se crea si esa semana subes alguna.
 *    Cada archivo se llama fecha_vista_id.jpg, por ejemplo 2026-12-22_frente_ab12cd34.jpg.
 *  - Resúmenes/gym-resumen-AAAA-semanaNN.md: el resumen para Claude de cada semana. Se reemplaza
 *    cada vez que la app sincroniza esa semana, así queda el más reciente.
 * Solo responde si la app le manda tu clave secreta (se crea con la función crearClave).
 *
 * Instalación:
 *  1. En Drive, dentro de la carpeta GYM App: Nuevo → Más → Google Apps Script.
 *     Borra lo que trae, pega este código y guarda.
 *  2. Elige la función crearClave arriba y presiona Ejecutar. Autoriza con tu cuenta.
 *     En el registro aparece "Tu clave: ...". Cópiala.
 *  3. Implementar → Nueva implementación → Aplicación web.
 *     Ejecutar como: Yo. Quién tiene acceso: Cualquier persona. Copia la URL que termina en /exec.
 *  4. En la app: Ajustes → Respaldo en Google Drive → pega la URL y la clave.
 *
 * Si ya lo tenías instalado y solo lo actualizas: pega este código, guarda y luego
 * Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar.
 * Así la URL y la clave no cambian.
 */
const APP_FOLDER = 'GYM App';
const DATA_FOLDER = 'Data';
const FILE_NAME = 'gym-datos.json';
const BACKUP_NAME = 'gym-datos-dia-anterior.json';
const WEEKLY_KEEP = 12; // copias semanales que se conservan
const PHOTOS_FOLDER = 'Photos'; // dentro de GYM App/Data
const SUMMARY_FOLDER = 'Resúmenes'; // dentro de GYM App/Data
const VIEWS = { front: 'frente', right: 'lado-derecho', left: 'lado-izquierdo', back: 'espalda' };

function crearClave() {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('SYNC_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('SYNC_KEY', key);
  }
  const folder = getFolder_(); // busca GYM App/Data (la crea si falta) y pide el permiso de Drive
  Logger.log('Tu clave: ' + key);
  Logger.log('Tus datos se guardan en: ' + APP_FOLDER + '/' + folder.getName() + '. Si vuelves a ejecutar crearClave, la clave no cambia.');
  return key;
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return reply_({ ok: false, error: 'bad_request' }); }
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('SYNC_KEY');
  if (!secret) return reply_({ ok: false, error: 'no_key_set' });
  if (!req || req.key !== secret) return reply_({ ok: false, error: 'bad_key' });

  switch (req.action) {
    case 'get': {
      const file = getFile_('FILE_ID', FILE_NAME, false);
      return reply_({ ok: true, data: file ? read_(file) : null });
    }
    case 'put': {
      if (!req.data || typeof req.data !== 'object') return reply_({ ok: false, error: 'bad_request' });
      const lock = LockService.getScriptLock();
      lock.waitLock(20000);
      try {
        const file = getFile_('FILE_ID', FILE_NAME, true);
        const current = read_(file);
        const curAt = current && current.savedAt ? current.savedAt : 0;
        // Si Drive cambió desde la última vez que este celular respaldó, avisa en vez de sobrescribir.
        if (!req.force && curAt && curAt !== (req.base || 0) && curAt !== req.data.savedAt) {
          return reply_({ ok: false, conflict: true, remoteSavedAt: curAt });
        }
        // Una vez al día guarda la versión anterior en un segundo archivo, por si acaso.
        const day = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
        if (current && props.getProperty('BACKUP_DAY') !== day) {
          getFile_('BACKUP_ID', BACKUP_NAME, true).setContent(JSON.stringify(current));
          props.setProperty('BACKUP_DAY', day);
        }
        file.setContent(JSON.stringify(req.data));
        // La primera sincronización de cada semana guarda una copia semanal. Si falla, la sincronización sigue.
        try { weeklyCopy_(req.data); } catch (err) { Logger.log('Copia semanal: ' + err); }
        // El resumen para Claude de esta semana (reemplaza el anterior de la misma semana).
        if (typeof req.summary === 'string' && req.summary.length < 500000) {
          try { weeklySummary_(req.summary); } catch (err) { Logger.log('Resumen semanal: ' + err); }
        }
        return reply_({ ok: true, savedAt: req.data.savedAt || 0 });
      } finally {
        lock.releaseLock();
      }
    }
    case 'photo_list': {
      const out = [], seen = {};
      allPhotoFiles_().forEach(f => {
        const id = photoId_(f);
        if (!id || seen[id]) return;
        seen[id] = true;
        let meta = {};
        try { meta = JSON.parse(f.getDescription() || '{}'); } catch (err) {}
        out.push({ id: id, date: meta.date || 0, entryId: meta.entryId || null, view: meta.view || null });
      });
      return reply_({ ok: true, photos: out });
    }
    case 'photo_put': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(req.data || '');
      if (!m) return reply_({ ok: false, error: 'bad_request' });
      trashPhoto_(req.id);
      const tz = Session.getScriptTimeZone();
      const day = Utilities.formatDate(new Date(req.date || Date.now()), tz, 'yyyy-MM-dd');
      const view = VIEWS[req.view] ? req.view : null;
      const name = day + '_' + (view ? VIEWS[view] : 'foto') + '_' + req.id + '.jpg';
      const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name);
      weekFolder_().createFile(blob).setDescription(JSON.stringify({ id: req.id, date: req.date || 0, entryId: req.entryId || null, view: view }));
      return reply_({ ok: true });
    }
    case 'photo_get': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      const f = allPhotoFiles_().filter(x => photoId_(x) === req.id)[0];
      if (!f) return reply_({ ok: false, error: 'not_found' });
      const b = f.getBlob();
      return reply_({ ok: true, data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) });
    }
    case 'photo_del': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      trashPhoto_(req.id);
      return reply_({ ok: true });
    }
  }
  return reply_({ ok: false, error: 'bad_request' });
}

function weeklyCopy_(data) {
  const props = PropertiesService.getScriptProperties();
  const ymd = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd').split('-').map(Number);
  const w = isoWeek_(ymd[0], ymd[1], ymd[2]);
  const tag = w.year + '-semana' + (w.week < 10 ? '0' : '') + w.week;
  if (props.getProperty('WEEKLY_TAG') === tag) return;
  const folder = getFolder_();
  const name = 'gym-' + tag + '.json';
  const same = folder.getFilesByName(name);
  if (same.hasNext()) same.next().setContent(JSON.stringify(data));
  else folder.createFile(name, JSON.stringify(data), MimeType.PLAIN_TEXT);
  props.setProperty('WEEKLY_TAG', tag);
  // Deja solo las últimas WEEKLY_KEEP copias (las viejas van a la papelera, 30 días para recuperarlas).
  const re = /^gym-\d{4}-semana\d{2}\.json$/;
  const list = [];
  const it = folder.getFiles();
  while (it.hasNext()) { const f = it.next(); if (re.test(f.getName())) list.push(f); }
  list.sort((a, b) => a.getName() < b.getName() ? 1 : -1);
  list.slice(WEEKLY_KEEP).forEach(f => f.setTrashed(true));
}

function weekTag_() {
  const ymd = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd').split('-').map(Number);
  const w = isoWeek_(ymd[0], ymd[1], ymd[2]);
  return w.year + '-semana' + (w.week < 10 ? '0' : '') + w.week;
}

// Guarda el resumen de la semana en Data/Resúmenes/gym-resumen-AAAA-semanaNN.md.
function weeklySummary_(text) {
  const data = getFolder_();
  const folder = firstFolder_(data.getFoldersByName(SUMMARY_FOLDER)) || data.createFolder(SUMMARY_FOLDER);
  const name = 'gym-resumen-' + weekTag_() + '.md';
  const same = folder.getFilesByName(name);
  while (same.hasNext()) { const f = same.next(); if (!f.isTrashed()) { f.setContent(text); return; } }
  folder.createFile(name, text, MimeType.PLAIN_TEXT);
}

// Semana ISO (lunes a domingo; la semana 1 es la que trae el primer jueves del año).
function isoWeek_(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  const dow = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dow);
  const y1 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t - y1) / 86400000 + 1) / 7) };
}

function doGet() {
  return reply_({ ok: true, app: 'gym-sync' });
}

function validId_(id) { return typeof id === 'string' && /^[a-z0-9]{4,40}$/i.test(id); }

// El id de la foto va al final del nombre: fecha_vista_id.jpg (las de versiones viejas se llaman id.jpg).
function photoId_(f) {
  const m = /(?:^|_)([a-z0-9]{4,40})\.jpg$/i.exec(f.getName());
  return m ? m[1] : null;
}

function trashPhoto_(id) {
  allPhotoFiles_().forEach(f => { if (photoId_(f) === id) f.setTrashed(true); });
}

// Todas las fotos: las de Photos y sus carpetas por semana, y las de la carpeta vieja "fotos" si existe.
function allPhotoFiles_() {
  const out = [];
  const add = folder => { const it = folder.getFiles(); while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && /\.jpg$/i.test(f.getName())) out.push(f); } };
  const root = photosRoot_();
  add(root);
  const subs = root.getFolders();
  while (subs.hasNext()) { const s = subs.next(); if (!s.isTrashed()) add(s); }
  const old = firstFolder_(getFolder_().getFoldersByName('fotos'));
  if (old) add(old);
  return out;
}

// Carpeta GYM App/Data. Usa la carpeta GYM App que ya tienes; si no la encuentra, la crea.
function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('DATA_FOLDER_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  const app = firstFolder_(DriveApp.getFoldersByName(APP_FOLDER)) || DriveApp.createFolder(APP_FOLDER);
  const data = firstFolder_(app.getFoldersByName(DATA_FOLDER)) || app.createFolder(DATA_FOLDER);
  props.setProperty('DATA_FOLDER_ID', data.getId());
  return data;
}

function firstFolder_(it) {
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}

// Carpeta GYM App/Data/Photos (usa la que ya creaste; si no está, la crea).
function photosRoot_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTOS_ROOT_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  const data = getFolder_();
  const f = firstFolder_(data.getFoldersByName(PHOTOS_FOLDER)) || data.createFolder(PHOTOS_FOLDER);
  props.setProperty('PHOTOS_ROOT_ID', f.getId());
  return f;
}

// Carpeta de la semana en que subes las fotos, por ejemplo Photos/2026-semana52. Solo se crea al subir alguna.
function weekFolder_() {
  const ymd = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd').split('-').map(Number);
  const w = isoWeek_(ymd[0], ymd[1], ymd[2]);
  const name = w.year + '-semana' + (w.week < 10 ? '0' : '') + w.week;
  const root = photosRoot_();
  return firstFolder_(root.getFoldersByName(name)) || root.createFolder(name);
}

function getFile_(prop, name, create) {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(prop);
  if (id) {
    try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  if (!create) return null;
  const f = getFolder_().createFile(name, 'null', MimeType.PLAIN_TEXT);
  props.setProperty(prop, f.getId());
  return f;
}

function read_(file) {
  try {
    const d = JSON.parse(file.getBlob().getDataAsString() || 'null');
    return d && typeof d === 'object' && d.version ? d : null;
  } catch (err) {
    return null;
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
