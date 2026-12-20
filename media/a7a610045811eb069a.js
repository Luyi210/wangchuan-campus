// This script lives in media/. Register as soon as the page's head arrives.
(() => {
  const worker=new URL('../playback.js',document.currentScript.src)
  if('serviceWorker' in navigator)navigator.serviceWorker.register(worker.href).catch(()=>{})
  addEventListener('DOMContentLoaded',()=>{
    for(const video of document.querySelectorAll('#walkFilm,#dayFilm,#movie video,#fourClips,#trailer')){
      let hint,delay
      const hide=()=>{clearTimeout(delay);hint?.remove()}
      function tell(text){
        if(!hint){
          hint=document.createElement('span')
          hint.setAttribute('role','status')
          hint.style.cssText='position:absolute;z-index:8;bottom:1rem;left:50%;transform:translateX(-50%);padding:.45rem .9rem;background:#0a3035e8;border-radius:2rem;color:#fff8e3;font:500 14px/1.6 system-ui,sans-serif;letter-spacing:.03em;max-width:92%;width:max-content;pointer-events:none;'
        }
        hint.textContent=text
        video.closest('dialog')?.append(hint)
      }
      function busy(){
        hide()
        delay=setTimeout(()=>{if(!video.paused&&(video.seeking||video.readyState<3))tell('正在加载影片…')},550)
      }
      video.addEventListener('waiting',busy)
      video.addEventListener('seeking',busy)
      for(const evt of ['playing','seeked','pause','canplay','ended'])video.addEventListener(evt,hide)
      video.addEventListener('error',()=>{hide();tell('影片加载失败，请检查网络后重试。')})
      video.closest('dialog')?.addEventListener('close',hide)
    }
  })
})()
