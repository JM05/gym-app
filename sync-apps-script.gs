/**
 * Respaldo en Google Drive para la app "Gym".
 * Guarda tus datos y, si lo activas, tus fotos de progreso en la carpeta "Gym app" de tu propio Drive.
 * Solo responde si la app le manda tu clave secreta (se crea con la función crearClave).
 *
 * Instalación:
 *  1. Pega este código en un proyecto nuevo de script.google.com y guarda.
 *  2. Elige la función crearClave arriba y presiona Ejecutar. Autoriza con tu cuenta.
 *     En el registro aparece "Tu clave: ...". Cópiala.
 *  3. Implementar → Nueva implementación → Aplicación web.
 *     Ejecutar como: Yo. Quién tiene acceso: Cualquier persona. Copia la URL que termina en /exec.
 *  4. En la app: Ajustes → Respaldo en Google Drive → pega la URL y la clave.
 */
const FOLDER_NAME = 'Gym app';
const FILE_NAME = 'gym-datos.json';
const BACKUP_NAME = 'gym-datos-dia-anterior.json';

function crearClave() {
  const props = PropertiesService.getScriptProperties();
  let key = props.getProperty('SYNC_KEY');
  if (!key) {
    key = Utilities.getUuid().replace(/-/g, '');
    props.setProperty('SYNC_KEY', key);
  }
  getFolder_(); // crea la carpeta y pide el permiso de Drive en este primer uso
  Logger.log('Tu clave: ' + key);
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
        return reply_({ ok: true, savedAt: req.data.savedAt || 0 });
      } finally {
        lock.releaseLock();
      }
    }
    case 'photo_list': {
      const out = [];
      const it = photosFolder_().getFiles();
      while (it.hasNext()) {
        const f = it.next();
        if (f.isTrashed()) continue;
        let meta = {};
        try { meta = JSON.parse(f.getDescription() || '{}'); } catch (err) {}
        out.push({ id: f.getName().replace(/\.jpg$/, ''), date: meta.date || 0, entryId: meta.entryId || null });
      }
      return reply_({ ok: true, photos: out });
    }
    case 'photo_put': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(req.data || '');
      if (!m) return reply_({ ok: false, error: 'bad_request' });
      trashByName_(req.id + '.jpg');
      const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], req.id + '.jpg');
      photosFolder_().createFile(blob).setDescription(JSON.stringify({ date: req.date || 0, entryId: req.entryId || null }));
      return reply_({ ok: true });
    }
    case 'photo_get': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      const it = photosFolder_().getFilesByName(req.id + '.jpg');
      while (it.hasNext()) {
        const f = it.next();
        if (f.isTrashed()) continue;
        const b = f.getBlob();
        return reply_({ ok: true, data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) });
      }
      return reply_({ ok: false, error: 'not_found' });
    }
    case 'photo_del': {
      if (!validId_(req.id)) return reply_({ ok: false, error: 'bad_request' });
      trashByName_(req.id + '.jpg');
      return reply_({ ok: true });
    }
  }
  return reply_({ ok: false, error: 'bad_request' });
}

function doGet() {
  return reply_({ ok: true, app: 'gym-sync' });
}

function validId_(id) { return typeof id === 'string' && /^[a-z0-9]{4,40}$/i.test(id); }

function trashByName_(name) {
  const it = photosFolder_().getFilesByName(name);
  while (it.hasNext()) it.next().setTrashed(true);
}

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('FOLDER_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}

function photosFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTOS_ID');
  if (id) {
    try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (err) {}
  }
  const f = getFolder_().createFolder('fotos');
  props.setProperty('PHOTOS_ID', f.getId());
  return f;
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
