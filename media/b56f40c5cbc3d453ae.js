'use strict'
const el = id => document.getElementById(id)
const share = el('sharePanel'), screenBox = el('screen'), film = el('trailer')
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
el('preview').onclick = () => {
  screenBox.showModal()
  el('status').textContent='校园实录 · 34 秒'
  if(!film.hasAttribute('src') || film.error)film.src=film.dataset.file
  film.currentTime=0
  film.play().catch(()=>{if(!film.error)el('status').textContent='点击播放观看实录'})
}
film.onerror=()=>{el('status').textContent='视频加载失败，请重新打开实录。'}
screenBox.addEventListener('close',()=>{film.pause()})
window.addEventListener('pagehide',()=>{film.pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()})
