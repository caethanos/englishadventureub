const { test }=require('node:test');
const assert=require('node:assert/strict');
const S=require('../../missao/sync.js');
const state=(x={})=>({...S.blank(),...x});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};

test('changes made on two devices preserve independent progress and text',()=>{
 const base=state({done:[0],text:{a:'primeiro'},ear:{0:[7]}});
 const mine=state({done:[0,1],text:{a:'primeiro',b:'segunda'},ear:{0:[7,8]},blocks:{1:[0]}});
 const remote=state({done:[0,2],text:{a:'primeiro',c:'terceira'},ear:{0:[7,9]},blocks:{1:[1]}});
 const r=S.merge(base,mine,remote);
 assert.deepEqual(r.done,[0,1,2]);
 assert.deepEqual(r.text,{a:'primeiro',c:'terceira',b:'segunda'});
 assert.deepEqual(r.ear[0],[7,9,8]);
 assert.deepEqual(r.blocks[1],[0,1]);
});
test('explicit unmarking and clearing a response are not undone by an older copy',()=>{
 const base=state({done:[1],short:[1],blocks:{1:[0,1,2]},text:{a:'apagar',b:'manter'}});
 const mine=state({text:{a:'',b:'manter'}});
 const remote=state({done:[1,2],short:[1],blocks:{1:[0,1,2]},text:{a:'apagar',b:'atualizado'}});
 const r=S.merge(base,mine,remote);
 assert.deepEqual(r.done,[2]);assert.deepEqual(r.short,[]);assert.equal(r.blocks[1],undefined);
 assert.deepEqual(r.text,{a:'',b:'atualizado'});
});
test('same field conflict takes the explicit local edit, untouched fields stay remote',()=>{
 const r=S.merge(state({text:{a:'base',b:'base'}}),state({text:{a:'local',b:'base'}}),state({text:{a:'remoto',b:'remoto'}}));
 assert.deepEqual(r.text,{a:'local',b:'remoto'});
});
test('cache never loads anonymous or another student state; legacy owner migrates safely',()=>{
 const st=storage(),old='trilha-missao-v1';st.setItem(old,JSON.stringify({uid:'A',text:{a:'privado'}}));
 assert.equal(S.load(st,'B'),null);assert.equal(S.load(st,'A').legacy.text.a,'privado');
 assert.ok(S.keep(st,'A',{state:state({text:{a:'privado'}}),base:state(),legacyKey:old}));
 assert.equal(st.getItem(old),null);assert.equal(S.load(st,'B'),null);
 assert.equal(S.load(st,'A').state.text.a,'privado');
 st.setItem(old,JSON.stringify({text:{a:'sem identidade'}}));assert.equal(S.load(st,'C'),null);
});
test('legacy progress is recovered without dropping a day or a longer listening log',()=>{
 const r=S.legacyMerge({...state({done:[1],text:{a:'local'},ear:{0:[6,8]}}),at:20},{...state({done:[2],text:{b:'remoto'},ear:{0:[6]}}),at:10});
 assert.deepEqual(r.done,[1,2]);assert.deepEqual(r.text,{b:'remoto',a:'local'});assert.deepEqual(r.ear[0],[6,8]);
});
test('cache failure is observable',()=>assert.equal(S.keep({setItem(){throw Error('quota')}},'A',{state:state(),base:state()}),false));
