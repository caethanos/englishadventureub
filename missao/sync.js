/* Mantém o progresso por conta e combina somente mudanças feitas desde a última leitura.
   O estado remoto permanece no formato existente; nenhuma migração SQL é necessária. */
(function (root) {
  const copy = value => structuredClone(value);
  const obj = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const list = value => Array.isArray(value) ? value : [];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const uniq = xs => [...new Set(xs)];
  const days = xs => uniq(list(xs).filter(x => Number.isInteger(x) && x >= 0 && x < 20)).sort((a,b) => a-b);
  const blank = () => ({done:[], short:[], text:{}, when:{}, worst:{}, ear:{}, blocks:{}});
  function clean(value) {
    const s = obj(value), result = blank();
    result.done = days(s.done); result.short = days(s.short).filter(x => result.done.includes(x));
    for (const k of ['text','when','worst','ear','blocks']) result[k] = copy(obj(s[k]));
    return result;
  }
  function setMerge(base, mine, remote) {
    return uniq([...list(remote).filter(x => !list(base).includes(x) || list(mine).includes(x)), ...list(mine).filter(x => !list(base).includes(x))]).sort((a,b) => a-b);
  }
  function merge(base, mine, remote) {
    const b = clean(base), m = clean(mine), r = clean(remote);
    r.done = setMerge(b.done,m.done,r.done);
    r.short = setMerge(b.short,m.short,r.short).filter(x => r.done.includes(x));
    for (const k of ['text','when','worst','ear','blocks']) {
      for (const id of new Set([...Object.keys(b[k]),...Object.keys(m[k])])) {
        const before=b[k][id], after=m[k][id], other=r[k][id];
        if (eq(before,after)) continue;
        if (k === 'blocks') {
          const combined=setMerge(before,after,other);
          if (combined.length) r[k][id]=combined; else delete r[k][id];
        } else if (k === 'ear' && Array.isArray(after) && after.length >= list(before).length && eq(after.slice(0,list(before).length),list(before))) {
          r[k][id]=[...list(other),...after.slice(list(before).length)];
        } else if (after === undefined) delete r[k][id];
        else r[k][id]=copy(after);
      }
    }
    return r;
  }
  // A versão antiga não tinha uma base: preservar o maior histórico e os campos
  // existentes na outra cópia, priorizando a edição mais recente do mesmo campo.
  function legacyMerge(local,remote) {
    const a=clean(local), b=clean(remote), newer=(local?.at || 0) > (remote?.at || 0);
    const first=newer?b:a, second=newer?a:b, r=blank();
    r.done=days([...a.done,...b.done]); r.short=days([...a.short,...b.short]).filter(x=>r.done.includes(x));
    for (const k of ['text','when','worst','ear','blocks']) r[k]={...first[k],...second[k]};
    for (const id of Object.keys(r.blocks)) r.blocks[id]=setMerge([],a.blocks[id],b.blocks[id]);
    for (const id of Object.keys(r.ear)) r.ear[id]=copy(list(a.ear[id]).length>list(b.ear[id]).length?a.ear[id]:b.ear[id]);
    return r;
  }
  const key = uid => 'trilha-missao-v2-' + uid;
  function load(storage, uid) {
    try {
      const saved=JSON.parse(storage.getItem(key(uid)));
      if (saved?.uid===uid && saved.state && saved.base) return saved;
    } catch { /* cache inválido */ }
    // Só importar um estado antigo com identidade inequivocamente associada.
    for (const k of ['trilha-missao-v1-'+uid,'trilha-missao-v1']) {
      try {
        const value=JSON.parse(storage.getItem(k));
        if (value?.uid===uid) return {uid,legacy:value,legacyKey:k};
      } catch { /* sem cache */ }
    }
    return null;
  }
  function keep(storage, uid, record) {
    try {
      const saved={...record,uid};
      storage.setItem(key(uid),JSON.stringify(saved));
      if (record.legacyKey) {
        const old=JSON.parse(storage.getItem(record.legacyKey));
        if (old?.uid===uid) storage.removeItem(record.legacyKey);
      }
      return true;
    } catch { return false; }
  }
  const api={clean,blank,merge,legacyMerge,load,keep,key,eq,copy};
  if (typeof module==='object' && module.exports) module.exports=api;
  else root.MissionSync=api;
})(typeof window==='undefined'?null:window);
