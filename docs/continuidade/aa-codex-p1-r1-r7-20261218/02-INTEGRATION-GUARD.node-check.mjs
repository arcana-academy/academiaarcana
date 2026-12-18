import test from 'node:test';
import assert from 'node:assert/strict';
import { settleWorkspacePageSave } from '../../../src/application/learning/workspace/settle-page-save.ts';
import { isMatchingPageSaveResponse } from '../../../src/components/workspace/workspace-save-response.ts';

const page=(id='p-a', revision=4)=>({id,revision, title:'Texto protegido',content:{type:'document',blocks:[]}});
const unknown={status:'unconfirmed',pageId:'p-a'};
const testedPage=(id,revision)=>({...page(id,4),revision});

test('integrated code: a confirmed matching page settles exactly once',async()=>{
 let attempts=0,revalidations=0;
 const saved=await settleWorkspacePageSave('p-a',3,async()=>{attempts++;return{status:'updated',page:page()}},()=>{revalidations++});
 assert.equal(saved.id,'p-a');assert.equal(saved.revision,4);
 assert.equal(attempts,1);assert.equal(revalidations,1);
 assert.equal(isMatchingPageSaveResponse(saved,'p-a'),true);
});
test('integrated code: conflict is not incorrectly reported as success',async()=>{
 let attempts=0,revalidations=0;
 const state=await settleWorkspacePageSave('p-a',3,async()=>{attempts++;return{status:'conflict',pageId:'p-a',currentRevision:9}},()=>{revalidations++});
 assert.equal(state.status,'conflict');assert.equal(attempts,1);assert.equal(revalidations,0);
 assert.equal(isMatchingPageSaveResponse(state,'p-a'),true);
});
test('integrated code: foreign conflict does not authorize current page',async()=>{
 let revalidations=0;
 const state=await settleWorkspacePageSave('p-a',3,async()=>({status:'conflict',pageId:'p-b',currentRevision:10}),()=>{revalidations++});
 assert.deepEqual(state,unknown);assert.equal(revalidations,0);
});
test('integrated code: a rejected network promise is never retried automatically',async()=>{
 let attempts=0,revalidations=0;
 const state=await settleWorkspacePageSave('p-a',3,async()=>{attempts++;throw new Error('lost response')},()=>{revalidations++});
 assert.deepEqual(state,unknown);assert.equal(attempts,1);assert.equal(revalidations,0);
});
test('integrated code: revalidation exception does not cause another write',async()=>{
 let attempts=0,revalidations=0;
 const state=await settleWorkspacePageSave('p-a',3,async()=>{attempts++;return{status:'updated',page:page()}},()=>{revalidations++;throw new Error('view invalidated after update')});
 assert.deepEqual(state,unknown);assert.equal(attempts,1);assert.equal(revalidations,1);
});
test('integrated code: response correlation rejects mixed foreign IDs and statuses',()=>{
 const values=[null,undefined,{id:'p-b'},{status:'conflict',pageId:'p-b'},{status:'unconfirmed',pageId:'p-b'},{id:'p-a',status:'unexpected'}];
 for(const v of values)assert.equal(isMatchingPageSaveResponse(v,'p-a'),false,JSON.stringify(v));
 for(const v of [{id:'p-a'},{status:'conflict',pageId:'p-a'},{status:'unconfirmed',pageId:'p-a'}])assert.equal(isMatchingPageSaveResponse(v,'p-a'),true);
});
test('integrated code: invalid revisions are never treated as proof of persistence',async()=>{
 for(const revision of [undefined,null,NaN,Infinity,-Infinity,-1,2,2.5,3.5,Number.MAX_SAFE_INTEGER+1]){
  let verified=0;
  const state=await settleWorkspacePageSave('p-a',3,async()=>({status:'updated',page:testedPage('p-a',revision)}),()=>{verified++});
  assert.deepEqual(state,unknown,'unexpected acceptance for '+String(revision)); assert.equal(verified,0);
 }
});
test('integrated code: randomized deterministic 256-response matrix follows contract',async()=>{
 let accepted=0,unconfirmed=0;
 for(let i=0;i<256;i++){
  const same=i%2===0,rev=i%9===0?undefined:i%9===1?-2:i%9===2?2:i%9===3?3.5:i%9===4?Number.MAX_SAFE_INTEGER+1:i%9===5?3:i%9===6?4:i%9===7?99:0;
  const id=same?'p-a':'p-b';let revalidations=0,attempts=0;
  const state=await settleWorkspacePageSave('p-a',3,async()=>{attempts++;return{status:'updated',page:testedPage(id,rev)}},()=>{revalidations++});
  const valid=same && Number.isSafeInteger(rev) && rev>=3;
  assert.equal(state.status==='unconfirmed',!valid,'case '+i);
  assert.equal(revalidations,valid?1:0,'case '+i);assert.equal(attempts,1);
  if(valid)accepted++;else unconfirmed++;
 }
 assert.ok(accepted>0);assert.ok(unconfirmed>0);
 console.log('  256 deterministic cases: accepted='+accepted+' protected='+unconfirmed);
});
