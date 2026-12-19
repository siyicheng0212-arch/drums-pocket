// A single self-contained page. Navigating via an old ?v= bookmark also
// works offline. Audio and notation are versioned separately in IndexedDB.
const shell='drums-pocket-pages-shell-6550ca6b6356af',home=new URL('./',self.location).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(home,{cache:'reload'});
 if(!response.ok||!(await response.clone().text()).includes('id="cacheAll"'))throw Error('page not ready');
 const cache=await caches.open(shell);
 await cache.put(home,response);
 
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('drums-pocket-pages-shell-')&&key!==shell)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||e.request.method!=='GET')return;
 const scope=new URL(home).pathname;
 if(!u.pathname.startsWith(scope))return;
 const rel=u.pathname.slice(scope.length);
 const page=e.request.mode==='navigate'&&['','index.html','mobile.html'].includes(rel);
 if(!page&&!/^(manifest\.webmanifest|icon\.svg|icon-(180|192|512)\.png)$/.test(rel))return;
 e.respondWith((async()=>{
  const cache=await caches.open(shell);
  const cached=await cache.match(page?home:e.request);
  if(cached)return cached;
  const result=await fetch(e.request);
  if(result.ok)await cache.put(page?home:e.request,result.clone());
  return result;
 })());
});

// The first block includes the MP4 index. Later blocks span ~32 s of audio.
// Both playback and saving use the same cached blocks, including after a reload.
const firstBlock=131072, blockSize=524288, pendingBlocks=new Map();
const blockStart=i=>i<firstBlock?0:firstBlock+Math.floor((i-firstBlock)/blockSize)*blockSize;
const blockEnd=(lo,size)=>Math.min(size,lo===0?firstBlock:lo+blockSize);
const shelfName=f=>'drums-pocket-part-'+f.key.split('-').pop();
const shelf=f=>caches.open(shelfName(f));
function audioBlock(f,lo){
 const key=new URL(f.path,self.location.href).href+'?block='+lo;
 if(!pendingBlocks.has(key)){
  const get=async()=>{
   const hi=blockEnd(lo,f.size);
   let store;
   try{
    store=await shelf(f);
    const local=await store.match(key);
    if(local){const bytes=await local.arrayBuffer();if(bytes.byteLength===hi-lo)return bytes}
   }catch{}
   let error;
   for(let n=0;n<3;n++){
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),lo===0?9000:24000);
    if(n===2&&hi-lo>firstBlock){
     clearTimeout(timeout);
     const result=new Uint8Array(hi-lo);
     // On unreliable links, retry in 128 KiB pieces and retain completed pieces.
     for(let start=lo;start<hi;start+=firstBlock){
      const end=Math.min(hi,start+firstBlock);
      const pieceKey=key+'&piece='+start;
      let piece;
      try{piece=await (await store.match(pieceKey))?.arrayBuffer()}catch{}
      if(piece?.byteLength!==end-start){
       const abort=new AbortController();
       const deadline=setTimeout(()=>abort.abort(),20000);
       try{
        const response=await fetch(new URL(f.path,self.location.href).href+'?piece='+start,{
         headers:{Range:'bytes='+start+'-'+(end-1)},cache:'no-store',signal:abort.signal
        });
        if(response.status!==206||response.headers.get('content-range')!=='bytes '+start+'-'+(end-1)+'/'+f.size)throw Error('partial response');
        piece=await response.arrayBuffer();
        if(piece.byteLength!==end-start)throw Error('partial transfer');
        if(store)try{await store.put(pieceKey,new Response(piece))}catch{}
       }finally{clearTimeout(deadline)}
      }
      result.set(new Uint8Array(piece),start-lo);
     }
     if(store)try{await store.put(key,new Response(result.buffer))}catch{}
     return result.buffer;
    }
    try{
     const res=await fetch(new URL(f.path,self.location.href).href+(n?'?again='+n:''),{
      headers:{Range:'bytes='+lo+'-'+(hi-1)},cache:'no-store',signal:ctrl.signal
     });
     if(!res.ok)throw Error('HTTP '+res.status);
     let data=await res.arrayBuffer();
     if(res.status===200&&data.byteLength===f.size)data=data.slice(lo,hi);
     else if(res.status!==206||res.headers.get('content-range')!=='bytes '+lo+'-'+(hi-1)+'/'+f.size)throw Error('wrong range');
     if(data.byteLength!==hi-lo)throw Error('short block');
     if(store)try{await store.put(key,new Response(data))}catch{}
     return data;
    }catch(e){error=e;if(navigator.onLine===false)break}
    finally{clearTimeout(timeout)}
   }
   throw error;
  };
  pendingBlocks.set(key,get().finally(()=>pendingBlocks.delete(key)));
 }
 return pendingBlocks.get(key);
}

// Serve Safari's byte probes, ordinary playback, and seeks from one source.
const audioFiles=[{"path": "music/soda.m4a", "key": "music/soda.m4a-4e0f8233e4135a28", "size": 5293545}, {"path": "music/tao.m4a", "key": "music/tao.m4a-9ec5dd122a3268f7", "size": 4951762}, {"path": "music/guo.m4a", "key": "music/guo.m4a-9963f9aa3fffd548", "size": 3126418}, {"path": "music/buddy.m4a", "key": "music/buddy.m4a-3688a093cbbc0f9a", "size": 5139365}];
function listen(request,f){
 const range=request.headers.get('Range');
 const m=range&&/^bytes=(\d+)-(\d*)$/i.exec(range);
 if(range&&!m)return fetch(request);
 const lo=m?+m[1]:0,hi=m&&m[2]?Math.min(f.size,+m[2]+1):f.size;
 if(lo>=hi)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+f.size}});
 const headers={'Content-Type':'audio/mp4','Accept-Ranges':'bytes','Content-Length':String(hi-lo),'Cache-Control':'no-store'};
 if(m)headers['Content-Range']='bytes '+lo+'-'+(hi-1)+'/'+f.size;
 let p=lo,cancel=false;
 const body=new ReadableStream({
  async pull(controller){
   const start=blockStart(p),bytes=await audioBlock(f,start);
   if(cancel)return;
   const end=Math.min(hi,start+bytes.byteLength);
   controller.enqueue(new Uint8Array(bytes,p-start,end-p));
   p=end;if(p===hi)controller.close();
  },
  cancel(){cancel=true}
 });
 return new Response(body,{status:m?206:200,headers});
}
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin||!u.searchParams.has('listen'))return;
 const f=audioFiles.find(a=>new URL(a.path,home).pathname===u.pathname);
 if(f)e.respondWith(listen(e.request,f));
});
