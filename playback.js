// The host serves whole MP4/MP3 files. Provide correct single-range responses
// only for the fingerprinted media in this build. Nothing is saved to disk here.
const lengths={"media/797a0a3c5dd2a418fa.mp4":8136070,"media/c574a2d6002acf7dd7.mp4":584408,"media/634530d9b7a0148fb0.mp4":693549,"media/28c7587d14e460eced.mp4":289882,"media/ad2d247a78fc94486f.mp4":3591441,"media/79e264408cbd62429c.mp4":10118279,"media/454759648261c74219.mp4":5710471,"media/1d42e11f17ef12e929.mp4":2390797,"media/a6405c20bba9f81168.mp4":210063,"media/f2dcb5b833e39dea38.mp4":613632,"media/8a51c7870d28810025.mp4":1006822,"media/7b6ed2cd6eb2bc80c6.mp4":1483442,"media/6d7b6a15e454731f26.mp4":988763,"media/dcc81c21c69e8e5dba.mp4":393528,"media/d53a4538ffa1b331df.mp4":669493,"media/eaca492fe835181849.mp4":1474614,"media/0f3d1b330c3b1341df.mp4":580398,"media/6c0aabb3fe22e0f119.mp4":649225,"media/17223a419ff78c2e95.mp4":358089,"media/f461389d30fd706c83.mp4":256766,"media/81ac65eeeb9f765c4f.mp4":364111,"media/d89eab67078237d31e.mp4":252449,"media/af659baa7106252eb2.mp4":562777,"media/41bdbf9c5157fbf5da.mp4":575140,"media/d6844d68905d3c9881.mp4":547679,"media/31143bca9b7916d0d3.mp4":712778,"media/7ca22984564fae8003.mp3":549719}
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
