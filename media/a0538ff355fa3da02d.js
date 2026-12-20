'use strict'
const el = id => document.getElementById(id)
const share = el('sharePanel'), screenBox = el('screen'), film = el('trailer'), start = el('startFilm')
const url = document.querySelector('link[rel="canonical"]').href

// Keep the actual share address stable, even from QR scans and temporary previews.
el('url').value = url
el('url').addEventListener('click', e => e.target.select())
el('share').onclick = () => {
  el('system').hidden = !navigator.share
  el('sharePanel').querySelector('.answer').textContent = ''
  share.showModal()
}
const feedback = s => share.querySelector('.answer').textContent = s
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(url)
    feedback('链接已复制，可以发给同学了。')
  } catch {
    el('url').focus()
    el('url').select()
    feedback('链接已选中，请长按或用快捷键复制。')
  }
}
el('system').onclick = async () => {
  try { await navigator.share({title: document.title, url}) }
  catch(e) { if(e.name!=='AbortError') feedback('请使用“复制链接”分享。') }
}
for (const box of [share,screenBox]) box.addEventListener('click', e => {
  if(e.target!==box)return
  const r=box.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)box.close()
})
const recording={
  title:el('clipTitle').textContent, note:el('clipText').textContent,
  status:el('status').textContent, src:film.dataset.file
}
const promo={
  title:'那天下午', note:'小测只考了四十七分，楼下却传来拍球声。从那场约球，到毕业时归还的钥匙。主题曲《把九月带走》，中英文字幕。',
  status:'宣传片 · 80 秒 · 中英字幕', src:film.dataset.promo
}
let showing, revision=0
function playSelected(){
  const request=revision
  start.hidden=true
  film.controls=true
  film.play().catch(()=>{
    if(request!==revision||!screenBox.open||film.error)return
    start.hidden=false
    el('status').textContent='轻触播放键观看《'+showing.title+'》'
  })
}
start.onclick=playSelected
function openFilm(clip,playNow){
  revision++
  showing=clip
  film.pause()
  el('clipTitle').textContent=clip.title
  el('clipText').textContent=clip.note
  el('status').textContent=clip.status
  el('credits').hidden=clip!==promo
  el('discuss').hidden=clip===promo
  el('directFilm').hidden=true
  el('directFilm').href=clip.src
  if(clip===promo)film.poster=film.dataset.cover
  else film.removeAttribute('poster')
  start.hidden=playNow
  film.controls=playNow
  film.src=clip.src
  if(!screenBox.open)screenBox.showModal()
  // Keep the play call inside the visitor's tap on mobile. A direct link from
  // the print PDF opens the player silently, ready for its first tap.
  if(playNow)playSelected()
}
el('preview').onclick=()=>openFilm(recording,true)
el('promo').onclick=()=>openFilm(promo,true)
film.onplaying=()=>{start.hidden=true;if(showing)el('status').textContent=showing.status}
film.onerror=()=>{
  if(!screenBox.open)return
  start.hidden=true
  el('status').textContent='视频加载失败，请检查网络。'
  el('directFilm').hidden=false
}
screenBox.addEventListener('close',()=>{
  if(screenBox.open)return
  revision++
  showing=null
  film.pause()
  film.removeAttribute('src')
  film.removeAttribute('poster')
  film.load()
  if(location.hash==='#film')history.replaceState(null,'',location.pathname+location.search)
})
function followFilmLink(){
  if(location.hash==='#film')openFilm(promo,false)
  else if(screenBox.open)screenBox.close()
}
window.addEventListener('hashchange',followFilmLink)
followFilmLink()
window.addEventListener('pagehide',()=>{film.pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()})
