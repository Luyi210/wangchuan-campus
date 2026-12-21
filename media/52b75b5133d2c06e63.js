// Save only the game. The offline HTML and a normal online session use
// the same play/ URL, so this never migrates or rewrites a save slot.
(()=>{
 const base=new URL('../',document.currentScript.src)
 const registration='serviceWorker' in navigator ? navigator.serviceWorker.register(new URL('playback.js',base)).catch(()=>null) : null
 window.prepareCampus=()=>new Promise((resolve,reject)=>{
  const channel=new MessageChannel()
  const timeout=setTimeout(()=>finish(false),75000)
  function finish(ok){clearTimeout(timeout);channel.port1.close();resolve({ok})}
  channel.port1.onmessage=e=>finish(e.data?.ok===true)
  ;(async()=>{
   if(!(await registration))return finish(false)
   const ready=await navigator.serviceWorker.ready
   ready.active.postMessage({action:'save-campus'},[channel.port2])
  })().catch(()=>finish(false))
 })
 if(location.pathname.endsWith('/play/')&&(matchMedia('(display-mode: standalone)').matches||navigator.standalone)){
   addEventListener('load',()=>window.prepareCampus().catch(()=>{}),{once:true})
 }
})()
