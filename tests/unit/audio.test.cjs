const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { randomUUID } = require('node:crypto');

const window = { crypto: { randomUUID } };
runInNewContext(readFileSync('js/audio.js', 'utf8'), { window, Blob });
const audio = window.EAAudio;
const blob = new Blob(['test audio'], { type: 'audio/mp4;codecs=mp4a.40.2' });
const fields = { draft: 'Test', improved: 'A test' };

function backend({ uploadError, rpcError, committed, wrongPath, stored } = {}) {
  const calls = [];
  let row = null;
  let file;
  const api = {
    uid: () => 'student',
    storage: () => ({
      from: bucket => ({
        async upload(path, body, options) {
          calls.push(['upload', bucket, path, options.contentType]);
          if (uploadError) {
            uploadError = false;
            if (stored) file = { name: path.split('/').at(-1), metadata: { size: body.size } };
            return { error: new Error('upload failed') };
          }
          return { data: { path } };
        },
        async list() { return { data: file ? [file] : [] }; },
      }),
    }),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row }) }) }) }),
    async rpc(name, p) {
      calls.push([name, p.p_item, p.p_audio]);
      const result = { item_id: p.p_item, status: 'sent', audio_path: wrongPath ? 'other' : p.p_audio };
      if (rpcError) {
        rpcError = false;
        if (committed) row = result;
        return { error: new Error('registration failed') };
      }
      row = result;
      return { data: result };
    },
  };
  return { api, calls };
}

test('uses the MIME of the recorded bytes and a matching extension', () => {
  const recording = audio.finish([blob], { mimeType: 'audio/webm' });
  const info = audio.describe(recording, 1024);
  assert.equal(info.type, 'audio/mp4');
  assert.equal(info.ext, 'm4a');
});
test('rejects empty, unidentified and oversized recordings', () => {
  for (const [recording, limit, code] of [
    [new Blob([], { type: 'audio/mp4' }), 1024, 'empty_audio'],
    [new Blob(['data']), 1024, 'unsupported_audio'],
    [blob, 1, 'audio_too_large'],
  ]) {
    assert.throws(() => audio.describe(recording, limit), { code });
  }
});
test('uses the browser default if no preferred type is available', () => {
  window.MediaRecorder = class {
    static isTypeSupported() { return false; }
    constructor(stream, options) { this.options = options; }
  };
  assert.equal(audio.open({}).options, undefined);
});
test('failed upload does not register delivery and retry reuses its object path', async () => {
  const { api, calls } = backend({ uploadError: true });
  const send = audio.submission(api, 'exercise', { blob }, fields);
  await assert.rejects(send, /upload failed/);
  assert.equal(calls.length, 1);
  assert.equal((await send()).status, 'sent');
  assert.equal(calls[0][2], calls[1][2]);
  assert.match(calls[0][2], /^student\/.+-fala\.m4a$/);
  assert.equal(calls[1][3], 'audio/mp4');
  assert.equal(calls[2][2], calls[1][2]);
});
test('an upload with a lost response checks the existing object before registering', async () => {
  const { api, calls } = backend({ uploadError: true, stored: true });
  const row = await audio.submission(api, 'exercise', { blob }, fields)();
  assert.equal(row.audio_path, calls[0][2]);
  assert.equal(calls.length, 2);
});
test('failed registration retries without uploading a second object', async () => {
  const { api, calls } = backend({ rpcError: true });
  const send = audio.submission(api, 'exercise', { blob }, fields, true);
  await assert.rejects(send, /registration failed/);
  await send();
  assert.equal(calls.length, 3);
  assert.equal(calls[1][1], calls[2][1]);
  assert.equal(calls[1][2], calls[2][2]);
});
test('a committed registration with a lost response is read back without a second write', async () => {
  const { api, calls } = backend({ rpcError: true, committed: true });
  const send = audio.submission(api, 'exercise', { blob }, fields);
  await assert.rejects(send, /registration failed/);
  assert.equal((await send()).status, 'sent');
  assert.equal(calls.length, 2);
});
test('rejects a submission confirmation pointing to another file', async () => {
  const { api } = backend({ wrongPath: true });
  await assert.rejects(audio.submission(api, 'exercise', { blob }, fields)(), { code: 'unconfirmed_submission' });
});
test('explicit text-only delivery has no upload', async () => {
  const { api, calls } = backend();
  const row = await audio.submission(api, 'exercise', null, fields)();
  assert.equal(row.audio_path, null);
  assert.deepEqual(calls, [['save_submission', 'exercise', null]]);
});
test('never retries an upload under another account', async () => {
  const { api, calls } = backend();
  const send = audio.submission(api, 'exercise', { blob }, fields);
  api.uid = () => 'another-student';
  await assert.rejects(send, { code: 'session_changed' });
  assert.equal(calls.length, 0);
});

function guideFixture() {
  const writes = [];
  const root = element('div');
  function element(tag, attr, ...children) {
    return {
      tag, attr, children, textContent: attr?.text || '',
      append(...nodes) { this.children.push(...nodes); },
      replaceChildren(...nodes) { this.children = nodes; },
      set textContent(value) { this.text = value; this.children = []; },
      get textContent() { return this.text; },
    };
  }
  const browser = {
    EAAudio: audio,
    EAUB: {
      uid: () => 'student',
      el: element,
      norm: String,
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
      async rpc(name, payload) {
        writes.push([name, payload]);
        return { data: { item_id: payload.p_item, audio_path: null, status: 'sent' } };
      },
    },
    SKH: { finish() {}, nextBtn() {} },
    APP_CONFIG: { VIDEO: false },
  };
  runInNewContext(readFileSync('js/guide.js', 'utf8'), {
    window: browser,
    navigator: { mediaDevices: { getUserMedia: async () => { throw new Error('denied'); } } },
    localStorage: {
      getItem: () => JSON.stringify({ step: 5, improved: 'A test', draft: 'Test' }),
      setItem() {},
    },
    clearTimeout, setTimeout,
  });
  browser.JRN.kinds.guide(root, { id: 'exercise' });
  function find(label, node = root) {
    if (node?.tag === 'button' && node.attr.text === label) return node;
    for (const child of node?.children || []) {
      const result = find(label, child);
      if (result) return result;
    }
    return null;
  }
  return { find, writes };
}
test('reopening the guided activity without audio returns to the recording stage', () => {
  const { find, writes } = guideFixture();
  assert.ok(find('🎙️ Gravar minha fala'));
  find('5. Envie').attr.onclick();
  assert.ok(find('🎙️ Gravar minha fala'));
  assert.equal(find('📤 Enviar áudio ao instrutor'), null);
  assert.equal(writes.length, 0);
});
test('after microphone denial, only explicit text-only delivery can register', async () => {
  const { find, writes } = guideFixture();
  await find('🎙️ Gravar minha fala').onclick();
  find('Continuar sem gravar').attr.onclick();
  find('Continuar →').attr.onclick();
  assert.equal(find('📤 Enviar áudio ao instrutor'), null);
  await find('Enviar somente texto').attr.onclick();
  assert.equal(writes.length, 1);
  assert.equal(writes[0][1].p_audio, null);
});

test('opening a standalone guided activity leaves the embedded Today view', () => {
  function element() {
    return {
      append() {},
      querySelectorAll() { return []; },
      classList: { add() {} },
      textContent: '',
    };
  }
  const rendered = [];
  const scrolls = [];
  const root = element();
  const embedded = element();
  const track = { id: 'guided', title: 'Fala Guiada', kind: 'guide', items: [{ id: 'exercise', title: 'Exercise' }] };
  const browser = {
    EAUB: {
      uid: () => 'student', el: element, itemOpen: () => true, P: () => ({ skill: {} }),
      data: () => ({ tracks: [track] }),
      showView: view => assert.equal(view, 'skill'), renderSide() {},
    },
    JRN: { kinds: { guide: () => rendered.push(browser.SKH.embedded()) } },
    scrollTo: (x, y) => scrolls.push([x, y]),
  };
  runInNewContext(readFileSync('js/skills.js', 'utf8'), {
    window: browser, document: { getElementById: () => root }, clearTimeout, clearInterval,
  });
  assert.equal(browser.SKUI.embed(embedded, track.id, 'exercise', () => {}, () => {}), true);
  browser.SKUI.open(track.id);
  assert.deepEqual(rendered, [true, false]);
  assert.deepEqual(scrolls, [[0, 0]]);
});

function recordingsBackend(commitBeforeError) {
  let row = null;
  let uploads = 0;
  let inserts = 0;
  const api = {
    uid: () => 'student',
    storage: () => ({ from: bucket => ({
      async upload(path, bytes, options) {
        uploads++;
        assert.equal(bucket, 'recordings');
        assert.equal(options.contentType, 'audio/mp4');
        assert.equal(options.upsert, false);
        return { data: { path } };
      },
    }) }),
    from: table => {
      assert.equal(table, 'recordings');
      return {
        select: () => ({ eq: (_column, id) => ({ maybeSingle: async () => ({ data: row?.id === id ? row : null }) }) }),
        insert: fields => ({ select: () => ({ single: async () => {
          inserts++;
          if (inserts === 1) {
            if (commitBeforeError) row = fields;
            return { error: new Error('recording insert response lost') };
          }
          row = fields;
          return { data: row };
        } }) }),
      };
    },
  };
  return { api, totals: () => [uploads, inserts] };
}

test('practice recording retries a failed insert without uploading a second file', async () => {
  const { api, totals } = recordingsBackend(false);
  const save = audio.recording(api, blob, { sentence_id: 'sentence-1' });
  await assert.rejects(save, /recording insert response lost/);
  const saved = await save();
  assert.equal(saved.sentence_id, 'sentence-1');
  assert.equal(saved.storage_path, 'student/' + saved.id + '.m4a');
  assert.deepEqual(totals(), [1, 2]);
});
test('practice recording reads back a committed insert with a lost response', async () => {
  const { api, totals } = recordingsBackend(true);
  const save = audio.recording(api, blob, { item_id: 'exercise-1' });
  await assert.rejects(save, /recording insert response lost/);
  assert.equal((await save()).item_id, 'exercise-1');
  assert.deepEqual(totals(), [1, 1]);
});
