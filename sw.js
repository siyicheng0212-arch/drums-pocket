// A single self-contained page. Navigating via an old ?v= bookmark also
// works offline. Audio and notation are versioned separately in IndexedDB.
const shell='drums-pocket-pages-shell-d5b943bf687d0e',home=new URL('./',self.location).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await fetch(new URL('fast.html',home),{cache:'reload'});
 if(!response.ok||!(await response.clone().text()).includes('data-cache="parallel"'))throw Error('page not ready');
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
 const page=e.request.mode==='navigate'&&['','index.html','mobile.html','4g.html','fast.html'].includes(rel);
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

// Shared by the page and the service worker. Pinned checksums are generated
// from the score and audio assets, so revisions from two hosts cannot mix.
const audioChecks={"music/soda.m4a":["bfc61cf4171ab4e8","dc8c9509beeb9cd6","dff329482423be1b","c7a94b6a31804bcb","24c826bc5347111e","90784874c8d38b26","b2a23453e16a553a","92432038b500a630","1143c7405906a44a","282d46fa0673733c","994767112b204178","826b9382a926e0a6","5bf18e540bf6340f","28b1c6e378f00c90","7aefbf148df4aa3b","51e9f0de235b155b","67c14e2838dc751f","c0e7a99773f44318","dd531b3612fa7c4c","de49401d32243e38","eaaf503ebfe3edb8","770c113f3d0b14bf","1739769828dfecfb","076ee5d5dd060ce4","2c1e45c4f2a72a3f","109ca1beed6a98fe","719ff51a428d9182","9a8102275a8781be","e2fe079d88b3d113","d7d2304520e1b28c","ae22f6fb4df0acbb","86028757ab20409c","aa76b929d761d8b1","26b93b20c86c3d98","466e12785150e068","4ddad8681fb5f2f9","50d1054de1102596","5dc03a533dfe431b","8ae6af973043e417","38f23e46d739c720","5584a1c9313fa2ed"],"music/tao.m4a":["e64306c40a281b2e","298ea1227cfdf86a","b2f4f9578a372dc6","3346ed28499988ee","a284784c16d98d66","ea9bc222fd884926","913ffab827d2b87e","70cd72c296cfe7e8","20f471cffe64c01f","cd8acb1f3c4190a6","0bd63280f37f80f4","0a318d60213f4176","8d4573cd08581b73","c4229779458b63f5","2ee99eac8b9ed5da","b7463c784102630b","69407a4f8c456f33","274ac37bcc175b30","81914727afc8f3f6","d13b8bf49dda8c2e","69aaea2a244515cf","c99c3a27f26253b0","0662da1d7a5f8130","585cc6ddd25ef172","f5295f0c0c0bf0c3","737bc38600bfeb76","d52b714399f27983","9f34a37b18aa031b","134dc9a4ddc5e475","9c40b41e7b09ff1b","51a01988436add74","cc3632da0c822769","9a3357c9b30e03df","198041e66c6d1720","44efa128e1d9b567","ac082ce961f78039","cf5360cefb09a368","cc527ae535d68344"],"music/guo.m4a":["fcf3bdbafc2ce548","b2e4a07b159a544b","4dd83b1344851f00","305e8c25bc17849c","8f8d4f60923fe5ba","77bbb692693d71bd","a00f6f60b2899624","719ab6fcf1448505","d74c30138fe02dbe","ab248a3bf44c738c","eb33b48a0963bbdd","e968d043455f34fc","a24e385824c78cf3","420f164b4a511345","670b9b167ccf85e8","e56e705017bc7a8c","8780427ff8269845","5e64b084db7a07ee","26caa44fff331224","e98996055e853806","0797c38626e686d7","33bdd91fe6cf73a5","618d59befbfa5c31","6b38d49749e42ff7"],"music/buddy.m4a":["6ad79adf2f2aab2c","c6f6c29e0b405fda","892a9687b3878516","676fea5d0317caae","9f84cb2f3dcce78b","284bb1c84695d1b2","859ad725682a4861","90822d6b64e13dcb","833c4f7933b926ad","21c9195ea1ab191e","6be35809dc34a332","33e49a7f2df0fa16","ab4a0b833f1e9feb","11cce44e03756c50","70c15faa896ddc78","03dc95e4ef3eef10","a79757ec759e73c1","7a7421e98f924c00","51009741998fece2","02648764db53b2ab","e8640392e4b88bf4","a43fadfad3a60401","3eb13ceea928c415","58ef2ba2137cb058","582a39dd4bafcda5","aac8997ebdf32007","f89f6da3a68f8d9b","e5526d7c9772ddc0","59cd46f80e9bddce","a9b1a0a6640e601a","1250dc4c634be88b","d5f12b77a194feb3","0eec27db48f09697","c859739a0dfe5a48","66f0c3ca08bcc7f5","1b324c9864016e52","580f1d06423d1d0b","19a3b1dc29dac18d","58f0365ad1c2e757","4015f96155c59850"]};
const firstBlock=131072,blockSize=firstBlock,pendingBlocks=new Map();
const blockStart=i=>Math.floor(i/blockSize)*blockSize;
const blockEnd=(lo,size)=>Math.min(size,lo+blockSize);
const shelfName=f=>'drums-pocket-part-'+f.key.split('-').pop();
const shelf=f=>caches.open(shelfName(f));
const backupOrigin='https://drums-r7m2.deed.page/';
const avoidUntil=[0,0];
// Sample a different needed part, never duplicate a transfer for a speed test.
// Pages and service workers keep separate, short-lived route measurements.
const routeStats=[0,1].map(()=>({avg:[0,0],preferred:0,probeAfter:0}));
function chooseHost(stat,canProbe){
 const now=Date.now(),p=stat.preferred,other=1-p;
 if(avoidUntil[p]>now&&avoidUntil[other]<avoidUntil[p])return other;
 if(canProbe&&stat.avg[p]>900&&stat.probeAfter<now&&avoidUntil[other]<now){
  stat.probeAfter=now+20000;
  return other;
 }
 return p;
}
function recordHost(stat,route,elapsed){
 stat.avg[route]=stat.avg[route]?stat.avg[route]*0.65+elapsed*0.35:elapsed;
 const p=stat.preferred;
 if(route!==p&&(avoidUntil[p]>Date.now()||stat.avg[p]>stat.avg[route]*1.3)){
  stat.preferred=route;
  stat.probeAfter=Date.now()+20000;
 }
}
async function matches(bytes,expected){
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 return Array.from(hash.slice(0,8),v=>v.toString(16).padStart(2,'0')).join('')===expected;
}
async function fetchAsset(f,offset=0,end=f.size){
 const audio=!!audioChecks[f.path],length=end-offset;
 const check=audio?audioChecks[f.path][offset/blockSize]:f.key.split('-').pop();
 const stat=routeStats[audio?1:0],sample=audio?length===blockSize:length>=24576;
 const first=chooseHost(stat,sample&&(!audio||offset>0));
 let error;
 for(let n=0;n<4;n++){
  if(n>=2)await new Promise(r=>setTimeout(r,n===2?700:1700));
  const route=(first+n)%2,began=performance.now();
  const url=new URL(f.path,route?backupOrigin:self.location.href);
  if(n>=2)url.searchParams.set('retry',String(n));
  const ctrl=new AbortController();
  let timer;
  // Time out on a stall, not on a slow download that is still moving.
  const arm=ms=>{clearTimeout(timer);timer=setTimeout(()=>ctrl.abort(),ms)};
  arm([8500,12000,20000,25000][n]);
  try{
   const headers=audio?{Range:'bytes='+offset+'-'+(end-1)}:{};
   const res=await fetch(url,{headers,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
   if(!res.ok||(!audio&&res.status!==200))throw Error('HTTP '+res.status);
   const range=res.headers.get('Content-Range');
   if(audio&&res.status===206&&range&&range!=='bytes '+offset+'-'+(end-1)+'/'+f.size)throw Error('range');
   // A server ignoring Range must not cause a full-track transfer per block.
   if(audio&&res.status!==206)throw Error('missing partial response');
   let bytes;
   if(res.body?.getReader){
    const reader=res.body.getReader(),buf=new Uint8Array(length);
    let p=0;
    for(;;){
     arm(n<2?10000:24000);
     const {done,value}=await reader.read();
     if(done)break;
     buf.set(value,p);p+=value.length;
    }
    if(p!==length)throw Error('incomplete');
    bytes=buf.buffer;
   }else bytes=await res.arrayBuffer();
   if(bytes.byteLength!==length||!await matches(bytes,check))throw Error('checksum');
   avoidUntil[route]=0;
   if(sample)recordHost(stat,route,performance.now()-began);
   return bytes;
  }catch(e){
   error=e;ctrl.abort();
   if(self.navigator.onLine===false)break;
   avoidUntil[route]=Date.now()+60000;
  }finally{clearTimeout(timer)}
 }
 throw error;
}
function audioBlock(f,lo){
 const key=new URL(f.path,self.location.href).href+'?block='+lo;
 if(!pendingBlocks.has(key)){
  const get=async()=>{
   const hi=blockEnd(lo,f.size);
   let store;
   try{
    store=await shelf(f);
    // Reuse 512 KiB blocks and fallback pieces saved by the previous version.
    const old=lo<firstBlock?0:firstBlock+Math.floor((lo-firstBlock)/524288)*524288;
    const oldKey=new URL(f.path,self.location.href).href+'?block='+old;
    for(const candidate of new Set([key,oldKey,oldKey+'&piece='+lo])){
     const cached=await store.match(candidate);
     if(!cached)continue;
     const pos=candidate===oldKey?lo-old:0;
     const part=(await cached.arrayBuffer()).slice(pos,pos+hi-lo);
     if(part.byteLength===hi-lo&&await matches(part,audioChecks[f.path][lo/blockSize]))return part;
    }
   }catch{}
   const bytes=await fetchAsset(f,lo,hi);
   if(store)try{await store.put(key,new Response(bytes))}catch{}
   return bytes;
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

self.addEventListener('message',event=>{
 if(event.data==='cell-probe')event.source?.postMessage('cell-ready');
});
