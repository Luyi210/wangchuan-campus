// The host serves whole MP4/MP3 files. Provide correct single-range responses
// only for the fingerprinted media in this build. Nothing is saved to disk here.
const lengths={"media/797a0a3c5dd2a418fa.mp4":8136070,"media/c574a2d6002acf7dd7.mp4":584408,"media/634530d9b7a0148fb0.mp4":693549,"media/28c7587d14e460eced.mp4":289882,"media/79e264408cbd62429c.mp4":10118279,"media/454759648261c74219.mp4":5710471,"media/1d42e11f17ef12e929.mp4":2390797,"media/a6405c20bba9f81168.mp4":210063,"media/f2dcb5b833e39dea38.mp4":613632,"media/8a51c7870d28810025.mp4":1006822,"media/7b6ed2cd6eb2bc80c6.mp4":1483442,"media/6d7b6a15e454731f26.mp4":988763,"media/dcc81c21c69e8e5dba.mp4":393528,"media/d53a4538ffa1b331df.mp4":669493,"media/eaca492fe835181849.mp4":1474614,"media/0f3d1b330c3b1341df.mp4":580398,"media/6c0aabb3fe22e0f119.mp4":649225,"media/17223a419ff78c2e95.mp4":358089,"media/f461389d30fd706c83.mp4":256766,"media/81ac65eeeb9f765c4f.mp4":364111,"media/d89eab67078237d31e.mp4":252449,"media/af659baa7106252eb2.mp4":562777,"media/41bdbf9c5157fbf5da.mp4":575140,"media/d6844d68905d3c9881.mp4":547679,"media/31143bca9b7916d0d3.mp4":712778,"media/7ca22984564fae8003.mp3":549719}
const base=self.registration.scope
const recent=new Map()
const budget=24*1024*1024
let total=0
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))

function remember(url,size,task){
  recent.set(url,{size,task})
  total+=size
  while(total>budget&&recent.size>1){
    const key=recent.keys().next().value
    total-=recent.get(key).size
    recent.delete(key)
  }
  task.catch(()=>{
    if(recent.get(url)?.task===task){recent.delete(url);total-=size}
  })
}
function bounds(header,size){
  if(!header)return [0,size-1]
  const m=/^bytes=(\d*)-(\d*)$/i.exec(header.trim())
  if(!m||(!m[1]&&!m[2]))return null
  const a=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
  const b=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1
  return a<=b?[a,b]:null
}
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(base))return
  const file=req.url.slice(base.length)
  if(!Object.hasOwn(lengths,file))return
  const size=lengths[file],range=req.headers.get('range'),part=bounds(range,size)
  if(!part){
    event.respondWith(new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}}))
    return
  }
  const [a,b]=part
  const type=file.endsWith('.mp4')?'video/mp4':'audio/mpeg'
  const headers={'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':String(b-a+1)}
  if(range)headers['Content-Range']='bytes '+a+'-'+b+'/'+size
  const respond=body=>new Response(body,{status:range?206:200,headers})
  let hit=recent.get(req.url)
  if(hit){
    recent.delete(req.url);recent.set(req.url,hit)
    event.respondWith(hit.task.then(blob=>respond(blob.slice(a,b+1,type))))
    return
  }
  const stream=a===0&&b+1===size
  const fresh=fetch(req.url,{credentials:'same-origin'}).then(r=>{
    if(!r.ok)throw Error('Media request failed: '+r.status)
    return r
  })
  const task=fresh.then(r=>(stream?r.clone():r).blob()).then(blob=>{
    if(blob.size!==size)throw Error('Incomplete media')
    return blob
  })
  remember(req.url,size,task)
  event.waitUntil(task.catch(()=>{}))
  // Stream first playback without waiting for the full download. A chapter jump
  // or a second player reuses that same download and receives only its own bytes.
  event.respondWith(stream?fresh.then(r=>respond(r.body)):task.then(blob=>respond(blob.slice(a,b+1,type))))
})

// The asset list is taken from the built play page, including its inline
// thumbnail map. A failed update must leave the previous version playable.
const offlineFiles=["play/","app.webmanifest","media/e5929cd4f3ee1c0fb7.png","media/b6a68704a0f5ca878d.png","media/36a0efea3b99de73e1.png","media/52b75b5133d2c06e63.js","media/25080276615600cf03.svg","media/1dbb3388741d673670.jpg","media/cef8b45790d80aaafc.css","media/a7a610045811eb069a.js","media/2e81a4bb552e12ae9e.jpg","media/d722d9b4c2de913053.jpg","media/0a9db78c3d2838365d.jpg","media/bdef57e4a2cb60e77d.jpg","media/c574a2d6002acf7dd7.mp4","media/634530d9b7a0148fb0.mp4","media/28c7587d14e460eced.mp4","media/cc3fda1ad3b06cda5d.jpg","media/1e567413d9d9699211.webp","media/dc6c1802f0a7d3c313.jpg","media/92b51552ad53f49dd1.jpg","media/19c9d7260d351339e4.jpg","media/51f94e538ba573480e.jpg","media/15332bd2b867910429.webp","media/27ad949c54fb629d2c.webp","media/9f31aa308ac348f4ff.jpg","media/0e00360996060343a9.jpg","media/8edd3aea9a0988eaed.webp","media/a665bd5f44e9374834.js","media/2ddb510eb784f7ea17.js","media/abeb4fb858d9a0813d.webp","media/9920cd270abdfaa7cc.webp","media/4ce5be3e1c8e00b790.webp","media/fbea909a35569f897d.webp","media/84c39f0b658b47ebc1.webp","media/bcf1342912c863a5b7.webp","media/54bb73fb1cc532ba5c.webp","media/edd0dd421fe963a287.webp","media/88a58fd2f7822ad0e9.webp","media/955449a3d88bcb3a6b.webp","media/04c9bc2e4612b67b5a.webp","media/5cef24e8ae2fce41f4.webp","media/2db1af4db06d3064ef.webp","media/c858382174d1bb8cfa.webp","media/1c463d3ca90a67bfb5.webp","media/8c06a32930ed0325b3.webp","media/a731b33e38f6bbdacb.webp","media/a2f00e22d88b95f277.webp","media/9bd94a04d3eb5a5dcc.webp","media/da2de79365ed7ae27e.webp","media/dfe85c36ab438fb300.webp"]
const prefix='wangchuan-game-'+self.registration.scope+'-'
const activeName=prefix+'cb4298560372f37a'
const entry=new URL('play/',self.registration.scope).href
const urls=offlineFiles.map(f=>new URL(f,self.registration.scope).href)
const allowed=new Set(urls)
let preparing=null
async function prepare(){
 const active=await caches.open(activeName)
 const listed=new Set((await active.keys()).map(r=>r.url))
 const missing=urls.filter(url=>!listed.has(url))
 if(missing.length){
  // All or nothing. Require a matching game script in the returned HTML,
  // even if an intermediary is still serving the previous Pages release.
  const response=await fetch(entry,{cache:'reload'})
  if(!response.ok||!(await response.text()).includes('media/2ddb510eb784f7ea17.js'))throw Error('version mismatch')
  await active.addAll(missing.map(url=>new Request(url,{cache:'reload'})))
 }
 for(const name of await caches.keys()){
  if(name!==activeName&&name.startsWith(prefix))await caches.delete(name)
 }
}
self.addEventListener('message',e=>{
 if(e.data?.action!=='save-campus'||!e.ports[0])return
 if(!preparing)preparing=prepare().finally(()=>{preparing=null})
 e.waitUntil(preparing.then(()=>e.ports[0].postMessage({ok:true}),()=>e.ports[0].postMessage({ok:false})))
})
async function cached(url){
 const names=(await caches.keys()).filter(k=>k.startsWith(prefix))
 if(names.includes(activeName)){
  const hit=await caches.match(url,{cacheName:activeName})
  if(hit)return hit
 }
 for(const name of names.reverse()){
  if(name===activeName)continue
  const hit=await caches.match(url,{cacheName:name})
  if(hit)return hit
 }
}
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope)||req.headers.has('Range'))return
 const u=new URL(req.url)
 const nav=req.mode==='navigate'&&(u.origin+u.pathname===entry||u.origin+u.pathname===entry+'index.html')
 if(nav){
  e.respondWith(fetch(req).then(async r=>r.ok?r:(await cached(entry))||r).catch(async()=>await cached(entry)||Response.error()))
 }else if(allowed.has(req.url)){
  e.respondWith(cached(req.url).then(hit=>hit||fetch(req)))
 }else if(/\/media\/[a-f0-9]{18}\.(js|css|webp|jpg|svg|png)$/.test(u.pathname)){
  // An older game may still be saved when the new worker takes over.
  e.respondWith(fetch(req).catch(async()=>await cached(req.url)||Response.error()))
 }
})
