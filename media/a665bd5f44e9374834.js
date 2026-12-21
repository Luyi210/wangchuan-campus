// Kept separate from the original offline app. No network saves or analytics.
(() => {
  const loading=document.querySelector('#loading')
  function recovery(message) {
    if (document.querySelector('#webRecovery')) return
    const row=document.createElement('section')
    row.id='webRecovery'
    row.setAttribute('role','alert')
    const p=document.createElement('p')
    p.textContent=message
    row.append(p)
    const path=location.pathname
    for(const [name,href] of [['重新加载',location.href],['返回首页','../'],[path.endsWith('/play/')?'观看答辩':'进入游戏',path.endsWith('/play/')?'../report/':'../play/']]){
      const a=document.createElement('a')
      a.textContent=name;a.href=href
      if(href===location.href)a.onclick=e=>{e.preventDefault();location.reload()}
      row.append(a)
    }
    document.body.append(row)
  }
  window.addEventListener('error', e=>{
    if(e.target?.matches?.('script[data-app]'))recovery('网络连接中断，请连接网络后重试。')
  },true)
  if(!loading)return
  const msg=loading.querySelector('small')
  const watch=new MutationObserver(()=>{
    if(msg.textContent.includes('未能载入')) {
      recovery('这个浏览器没有启动 3D 画面。请在开启图形加速的 Chrome、Edge 或 Safari 中打开。')
      watch.disconnect()
    }
  })
  watch.observe(msg,{childList:true,characterData:true,subtree:true})
  const content=document.querySelector('#content')
  if(!content)return
  new MutationObserver(()=>{
    const row=content.querySelector('.pauseSaveRow')
    if(!row||content.querySelector('.webMenu'))return
    const nav=document.createElement('nav')
    nav.className='webMenu'
    nav.setAttribute('aria-label','校园导航')
    nav.innerHTML='<a href="../">返回首页</a><a href="../report/" target="_blank" rel="noopener">观看答辩 ↗</a><a href="../guide/" target="_blank" rel="noopener">游玩指南 ↗</a><a href="../download/" target="_blank" rel="noopener">下载与安装 ↗</a>'
    content.append(nav)
  }).observe(content,{childList:true})
})()
