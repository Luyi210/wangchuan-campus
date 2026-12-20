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
  title:'那天下午', note:'小测只考了四十七分，程远在楼下喊你打球。从南门出发，骑车穿过校园，去镜湖钓鱼、听吉他社演出，再停下来陪饭团玩。毕业时，轮到你交还 306 的钥匙。',
  status:'0.9.7 宣传片 · 80 秒 · 中英字幕', src:film.dataset.promo
}
let showing, revision=0
// The printed captions stay in the film. This opt-in view also works while
// the phone's native controls are covering the bottom of the picture.
const captions=[[0,1.625,"那天下午","That Afternoon"],[1.625,3.25,"我考了 47 分。","I got 47."],[3.25,4.833333333333333,"室友考了 93 分。","My roommate got 93."],[4.833333333333333,8.125,"下课了，去哪儿？","Where to after class?"],[8.333333333333334,12.625,"四十七分，卷子对折","Forty-seven. I fold my test in half"],[12.666666666666666,16.916666666666668,"你在楼下，拍球喊我","Downstairs, you dribble and call out to me"],[16.916666666666668,21.166666666666668,"投丢几次，谁还记得","Who remembers how many shots we missed?"],[21.166666666666668,25.458333333333332,"球进那刻，路灯亮了","The shot drops and the streetlights come on"],[25.541666666666668,28.75,"把九月带走","Take September with us"],[28.75,31.916666666666668,"让风灌满衣袖","Let the wind fill our sleeves"],[31.916666666666668,34.041666666666664,"一、二、三，跳！","One, two, three, jump!"],[34.041666666666664,39.833333333333336,"快门一响，我们还在半空","The shutter clicks and we’re still in the air"],[40.5,42.666666666666664,"别松手","Don’t let go"],[42.666666666666664,45.875,"把九月带走","Take September with us"],[45.875,49.083333333333336,"回去的路，绕远一点吧","Let’s take the long way home"],[49.083333333333336,52.708333333333336,"只管喊我的名字","Just call my name"],[54.416666666666664,59.541666666666664,"我就举起手","I’ll raise my hand"],[59.791666666666664,64.04166666666667,"隔着人海，你又喊我","Across the crowd, you call my name again"],[64.04166666666667,68.33333333333333,"这一声“到”，整条街都听到","My “Here!” rings down the whole street"],[68.33333333333333,72.125,"钥匙还给你","I’ll give you back the key"],[72.58333333333333,77,"九月我带走","I’ll take September with me"],[77,80,"扫码进校园","Play in your browser"]]
const toggleWords=el('largeType'), words=el('filmWords')
let large=false,lastLine,frameRequest
function writeWords(time){
  if(words.hidden)return
  const line=captions.find(([start,end])=>time>=start&&time<end)
  if(lastLine===line)return
  lastLine=line
  words.firstElementChild.textContent=line?.[2]??''
  words.lastElementChild.textContent=line?.[3]??''
}
function onFrame(_now,frame){
  if(words.hidden)return
  writeWords(frame.mediaTime)
  frameRequest=film.requestVideoFrameCallback(onFrame)
}
function showWords(){
  toggleWords.hidden=showing!==promo
  toggleWords.setAttribute('aria-pressed',String(large))
  words.hidden=showing!==promo||!large
  if(frameRequest!=null)film.cancelVideoFrameCallback?.(frameRequest)
  frameRequest=null
  lastLine=null
  if(words.hidden)return
  writeWords(film.currentTime)
  if(film.requestVideoFrameCallback)frameRequest=film.requestVideoFrameCallback(onFrame)
}
toggleWords.onclick=()=>{large=!large;showWords()}
for(const event of ['seeking','seeked','loadedmetadata','ended']){
  film.addEventListener(event,()=>writeWords(film.ended?film.duration-.01:film.currentTime))
}
if(!film.requestVideoFrameCallback)film.addEventListener('timeupdate',()=>writeWords(film.currentTime))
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
  showWords()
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
  showWords()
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
