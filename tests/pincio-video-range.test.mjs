// Simulate the 200 returned by Workers Static Assets even when Safari asks for bytes=0-1.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from '../server/public-site.mjs';

const origin='https://pincioassessoria.com.br';
const path='/assets/curso/modulo1-previa.mp4?v=c553ff9cff25';
const bytes=Uint8Array.from({length:23},(_,i)=>i);
const etag='"preview"';
function serve(range,{method='GET',url=path,validator,status=200,length=true}={}){
  const headers=new Headers();
  if (range) headers.set('Range',range);
  if (validator) headers.set('If-Range',validator);
  const env={ASSETS:{fetch(){
    const h=new Headers({ETag:etag});
    if(length) h.set('Content-Length',bytes.length);
    if(status===206) h.set('Content-Range','bytes 0-22/23');
    const body=method==='HEAD'?null:new ReadableStream({
      start(controller){
        for(let i=0;i<bytes.length;i+=5)controller.enqueue(bytes.slice(i,i+5));
        controller.close();
      }
    });
    return new Response(body,{status,headers:h});
  }}};
  return worker.fetch(new Request(origin+url,{method,headers}),env);
}

test('Safari probes, seeks, suffixes and end clamping return exact bytes', async()=>{
  for(const [range,start,end] of [['0-1',0,1],['4-17',4,17],['5-9',5,9],['9-',9,22],
    ['-3',20,22],['20-90',20,22],['0-',0,22],['-90',0,22],['22-22',22,22]]){
    for(const length of [false,true]){
      const r=await serve('bytes='+range,{length,validator:etag});
      assert.equal(r.status,206);
      assert.equal(r.headers.get('Content-Range'),`bytes ${start}-${end}/23`);
      assert.equal(r.headers.get('Content-Length'),String(end-start+1));
      assert.equal(r.headers.get('Content-Type'),'video/mp4');
      assert.equal(r.headers.get('Accept-Ranges'),'bytes');
      assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');
      assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes.slice(start,end+1));
    }
  }
});

test('Unfulfillable slices return 416 and are never cached',async()=>{
  for(const range of ['23-','8-2','-0']){
    const r=await serve('bytes='+range);
    assert.equal(r.status,416);
    assert.equal(r.headers.get('Content-Range'),'bytes */23');
    assert.equal(r.headers.get('Cache-Control'),'no-store');
    assert.equal((await r.arrayBuffer()).byteLength,0);
  }
});

test('Keep HEAD, ordinary downloads, validators, other assets and native partial responses intact',async()=>{
  const head=await serve('bytes=0-1',{method:'HEAD'});
  assert.equal(head.status,200);
  assert.equal(head.headers.get('Accept-Ranges'),'bytes');
  assert.equal(head.headers.get('Content-Length'),'23');
  assert.equal(head.body,null);
  for(const r of [await serve(),await serve('bytes=-'),await serve('bytes=0-2,4-9'),
    await serve('bytes=0-1',{validator:'"old"'}),await serve('bytes=0-1',{url:'/cinema.js'})]){
    assert.equal(r.status,200);
    assert.equal(r.headers.get('Content-Range'),null);
    assert.deepEqual(new Uint8Array(await r.arrayBuffer()),bytes);
  }
  const native=await serve('bytes=0-1',{status:206});
  assert.equal(native.status,206);
  assert.equal(native.headers.get('Content-Range'),'bytes 0-22/23');
});
