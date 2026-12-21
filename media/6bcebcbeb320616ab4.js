// Drive the four platform panels without user accounts or a server.
(()=>{
 const id=s=>document.getElementById(s)
 const root=new URL('../',location.href)
 const game=new URL('play/',root).href
 const selected=()=>location.hash.slice(1)
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone
 if(standalone&&!location.hash){location.replace(game);return}
 const platform=()=>{
  const agent=navigator.userAgent+' '+(navigator.userAgentData?.platform||'')
  if(/Android/i.test(navigator.userAgent))return 'android'
  if(/iPhone|iPod|iPad/i.test(agent)||(/Mac/i.test(agent)&&navigator.maxTouchPoints>1))return 'ios'
  if(/Android/i.test(agent))return 'android'
  return /Mac/i.test(agent)?'mac':'windows'
 }
 const buttons=[...document.querySelectorAll('[role="tab"]')]
 const platforms=buttons.map(b=>b.id.slice(4))
 const current=()=>platforms.includes(selected())?selected():platform()
 const tell=s=>id('notice').textContent=s
 const select=key=>{
  for(const name of platforms){
   const active=key===name,tab=id('tab-'+name)
   tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1
   id('panel-'+name).hidden=!active
  }
  id('mobileActions').hidden=!['android','ios'].includes(key)
  tell('')
 }
 const show=i=>{
  const name=platforms[(i+buttons.length)%buttons.length]
  history.replaceState(null,'','#'+name);select(name);id('tab-'+name).focus({preventScroll:true})
 }
 buttons.forEach((b,i)=>{
  b.onclick=()=>show(i)
  b.onkeydown=e=>{
   const n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:buttons.length-1}[e.key]
   if(n!==undefined){e.preventDefault();show(n)}
  }
 })
 addEventListener('hashchange',()=>select(current()))
 select(current())
 let prompt
 const install=id('install'),manual=id('manual'),label=install.querySelector('span')
 const help=on=>{
  manual.hidden=!on;label.textContent=on?'收起安装步骤':'查看安装步骤'
  install.setAttribute('aria-expanded',String(on))
 }
 addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();prompt=e
  if(platform()==='android'){
   manual.hidden=true;label.textContent='安装到主屏幕';install.removeAttribute('aria-expanded')
  }
 })
 addEventListener('appinstalled',()=>{
  prompt=null;help(false);tell('已安装。首次打开时请联网，让校园资源保存到设备。')
 })
 install.onclick=async()=>{
  if(!prompt||platform()!=='android'){help(manual.hidden);return}
  const action=prompt;prompt=null
  try{
   const choice=await action.prompt()
   if(choice?.outcome!=='accepted')help(true)
  }catch{help(true)}
 }
 id('copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(game);tell('已复制游戏链接，可粘贴到系统浏览器打开。')}
  catch{tell('复制这个地址到系统浏览器打开　'+game)}
 }
 const save=id('saveOffline')
 save.onclick=async()=>{
   save.disabled=true;save.textContent='正在保存…'
   tell('正在保存 3D 校园和小游戏，请暂时留在本页。')
   try{
    const state=await window.prepareCampus()
    if(!state.ok)throw Error()
    tell('已保存到当前浏览器。可断网打开游戏，首次从主屏幕启动时请联网。')
    save.textContent='离线游戏已保存'
   }catch{
    tell('未能保存。请检查网络与设备空间，或在 Safari 或 Chrome 中重试。')
    save.textContent='重新保存离线游戏'
   }finally{save.disabled=false}
 }
})()
