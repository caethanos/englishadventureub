/* Shared recording formats and delivery to the instructor. */
(function (g) {
  'use strict';

  const formats = new Map([
    ['audio/webm', 'webm'], ['audio/mp4', 'm4a'], ['audio/ogg', 'ogg'],
    ['audio/mpeg', 'mp3'], ['audio/wav', 'wav'], ['audio/x-m4a', 'm4a'], ['audio/aac', 'aac'],
  ]);
  const preferred = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  const mime = type => (type || '').split(';')[0].trim().toLowerCase();
  const failure = (code, message) => Object.assign(new Error(message), { code });

  function open(stream) {
    const type = preferred.find(candidate => g.MediaRecorder.isTypeSupported?.(candidate));
    return type ? new g.MediaRecorder(stream, { mimeType: type }) : new g.MediaRecorder(stream);
  }

  function finish(chunks, recorder) {
    const type = chunks.find(chunk => chunk.size && formats.has(mime(chunk.type)))?.type || recorder.mimeType;
    return new Blob(chunks, { type });
  }

  function describe(blob, limit) {
    if (!blob?.size) throw failure('empty_audio', 'A gravação ficou vazia. Grave novamente.');
    const type = mime(blob.type);
    const ext = formats.get(type);
    if (!ext) throw failure('unsupported_audio', 'O formato gravado não é aceito. Tente outro navegador.');
    if (blob.size > limit) throw failure('audio_too_large', 'A gravação ficou grande demais. Grave um áudio mais curto.');
    return { type, ext };
  }

  function log(stage, error, blob, attempt) {
    const type = mime(blob?.type);
    const candidate = String(error?.statusCode || error?.status || error?.code || error?.name || '');
    const code = /^(?:[1-5][0-9]{2}|[0-9A-Z]{5}|[A-Za-z]+Error|[a-z_]{1,32})$/.test(candidate) ? candidate : 'unknown';
    g.OBS?.log('audio_error', code, stage, { mime: formats.has(type) ? type : null, bytes: blob?.size ?? null, attempt });
  }

  async function upload(api, bucketName, owner, filename, blob, type) {
    const bucket = api.storage().from(bucketName);
    const result = await bucket.upload(owner + '/' + filename, blob, { contentType: type, upsert: false });
    if (!result.error) return;
    const existing = await bucket.list(owner, { search: filename, limit: 1 });
    if (existing.error || !existing.data?.some(file => file.name === filename && Number(file.metadata?.size) === blob.size)) {
      throw result.error;
    }
  }

  function recording(api, blob, fields) {
    const owner = api.uid();
    const id = g.crypto.randomUUID();
    const { type, ext } = describe(blob, 2 * 1024 * 1024);
    const filename = id + '.' + ext;
    const path = owner + '/' + filename;
    const row = { ...fields, id, user_id: owner, storage_path: path, mime: type, size_bytes: blob.size };
    let uploaded = false;
    let registrationAttempted = false;

    return async function save() {
      let stage = 'upload_recording';
      try {
        if (!owner || api.uid() !== owner) throw failure('session_changed', 'Entre com a mesma conta para salvar.');
        if (!uploaded) {
          await upload(api, 'recordings', owner, filename, blob, type);
          uploaded = true;
        }
        stage = 'register_recording';
        const records = api.from('recordings');
        if (registrationAttempted) {
          const existing = await records.select('*').eq('id', id).maybeSingle();
          if (existing.error) throw existing.error;
          if (existing.data?.storage_path === path) return existing.data;
        }
        registrationAttempted = true;
        const result = await records.insert(row).select().single();
        if (result.error) throw result.error;
        if (result.data?.storage_path !== path) throw failure('unconfirmed_recording', 'O servidor ainda não confirmou a gravação.');
        return result.data;
      } catch (error) {
        log(stage, error, blob, id);
        throw error;
      }
    };
  }

  function submission(api, item, audio, fields, separate = false) {
    const owner = api.uid();
    const id = g.crypto.randomUUID();
    const blob = audio?.blob;
    const format = blob && describe(blob, 40 * 1024 * 1024);
    const itemId = separate ? item + '-' + id : item;
    const basename = format ? id + '-fala.' + format.ext : null;
    const path = basename ? owner + '/' + basename : null;
    const payload = {
      p_item: itemId, p_draft: fields.draft, p_improved: fields.improved,
      p_audio: path, p_audio_mime: format?.type ?? null,
      p_score: audio?.acc == null ? null : Math.round(audio.acc * 1000) / 1000,
      p_video: null, p_video_mime: null, p_send: true,
    };
    let uploaded = false;
    let registrationAttempted = false;
    const matches = row => row?.item_id === itemId && (row.status === 'sent' || row.status === 'reviewed') &&
      (path ? row.audio_path === path : separate);

    return async function send() {
      let stage = 'upload';
      try {
        if (!owner || api.uid() !== owner) {
          throw failure('session_changed', 'Entre novamente com a mesma conta para enviar.');
        }
        if (path && !uploaded) {
          await upload(api, 'submissions', owner, basename, blob, format.type);
          uploaded = true;
        }
        stage = 'save_submission';
        if (registrationAttempted && (path || separate)) {
          const existing = await api.from('submissions').select('*').eq('item_id', itemId).maybeSingle();
          if (existing.error) throw existing.error;
          if (matches(existing.data)) return existing.data;
        }
        registrationAttempted = true;
        const result = await api.rpc('save_submission', payload);
        if (result.error) throw result.error;
        if (result.data?.status !== 'sent' || result.data.item_id !== itemId || (path && result.data.audio_path !== path)) {
          throw failure('unconfirmed_submission', 'O servidor ainda não confirmou o envio.');
        }
        return result.data;
      } catch (error) {
        log(stage, error, blob, id);
        throw error;
      }
    };
  }

  g.EAAudio = { open, finish, describe, recording, submission, log };
})(window);
