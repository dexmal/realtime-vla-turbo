const $=s=>document.querySelector(s)
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
function canvas(el){
 const w=el.clientWidth,h=el.clientHeight,r=Math.min(2,devicePixelRatio)
 if(el.width!==Math.floor(w*r)||el.height!==Math.floor(h*r)){el.width=w*r;el.height=h*r}
 const g=el.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);return [g,w,h]
}
function waves(){
 const [g,w,h]=canvas($('#waves'))
 for(const k of [0,1]){
 g.save()
 if(k){g.translate(w,0);g.scale(-1,1)}
 const l=Math.min(w*.365,570),grad=g.createLinearGradient(0,0,l,0)
 grad.addColorStop(0,k?'#7d50f468':'#4888f869');grad.addColorStop(.47,'#8773f432');grad.addColorStop(1,'#8586ee00')
 for(let j=0;j<25;j++){
 const t=j/24
 g.beginPath();g.strokeStyle=grad;g.lineWidth=.95
 const y=k?h*(.58+.38*t):h*(.26+.42*t)
 g.moveTo(-5,y)
 g.bezierCurveTo(l*.31,y+(k?-36:45),l*.27,h*(k?.31+.39*t:1.15-.34*t),l,h*(k?.85-.13*t:.58+.34*t));g.stroke()
 }
 g.restore()
 }
}
waves()
let graphicTime=0
const windows=[[1.95,2.82],[3.50,4.30],[5.16,5.96],[6.63,7.73],[8.72,9.46],[10.45,11.43]]
const total=trace.at(-1)[0]
function plot(t){
 graphicTime=t
 const [g,w,h]=canvas($('#plot')),x=v=>w*v/total,y=v=>10+(125-v)/65*(h-20)
 let a=0
 windows.forEach(([s,e],i)=>{g.fillStyle=i%2?'#dff4ee':'#e8edff';g.fillRect(x(s),0,x(e)-x(s),h);if(s<=t&&t<=e)a=i+1})
 $('#stage').textContent=a?(a%2?'Grasp ':'Place ')+Math.ceil(a/2):t<1.95?'Approach':t>=11.43?'Return':'Transport'
 for(const f of [60,125]){g.strokeStyle='#c6cede';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,y(f));g.lineTo(w,y(f));g.stroke()}
 g.setLineDash([])
 const gradient=g.createLinearGradient(0,10,0,h-10);gradient.addColorStop(0,'#d56817');gradient.addColorStop(1,'#245f99')
 g.lineWidth=2.3;g.strokeStyle=gradient;g.beginPath()
 let freq=125,prev=freq
 trace.forEach(([time,v])=>{g.lineTo(x(time),y(prev));g.lineTo(x(time),y(v));prev=v;if(time<=t)freq=v})
 g.stroke();g.lineWidth=1.4;g.strokeStyle='#171a33';g.beginPath();g.moveTo(x(t),0);g.lineTo(x(t),h);g.stroke()
 g.beginPath();g.arc(x(t),y(freq),5,0,Math.PI*2);g.fillStyle='#171a33';g.fill()
 $('#rate').textContent=Math.round(freq)+' Hz'
}
addEventListener('resize',()=>{waves();plot(graphicTime)})
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')

function player(id,duration,isTrace){
 const root=$(id),els=[...root.querySelectorAll('video')],outputs=root.querySelectorAll('output'),v=els[0],b=els[1],bar=root.querySelector('.controls')
 bar.innerHTML='<button aria-label="Play">'+icon('play')+'</button><button aria-label="Restart">'+icon('repeat')+'</button><input type="range" min="0" max="'+duration+'" step="0.01" value="0" aria-label="Seek recording"><time></time><button class="speed" aria-label="Playback speed">1×</button><button aria-label="Fullscreen">'+icon('expand')+'</button>'
 const [toggle,reset,speed,full]=bar.querySelectorAll('button'),range=bar.querySelector('input')
 if(isTrace)new ResizeObserver(()=>plot(graphicTime)).observe($('#plot'))
 let active=false,paint=0,visible=false,manual=false,rate=1,loading=false,revision=0
 function sync(){
  const t=Math.min(v.currentTime,duration)
  range.value=t;range.style.setProperty('--pct',100*t/duration+'%')
  bar.querySelector('time').textContent=clock(t)+' / '+clock(duration)
  outputs.forEach((o,i)=>{let done=els[i].ended||els[i].currentTime>=els[i].duration-.03;o.classList.toggle('done',done);o.textContent=(done?'✓ ':'')+els[i].currentTime.toFixed(2)+' s'})
  if(isTrace)plot(t)
 }
 function frame(){
  if(!active)return
  if(v.ended||v.currentTime>=duration){seek(0);if(v.paused)v.play().catch(stop)}
  if(b&&v.currentTime<b.duration-.05&&b.readyState>=2){
   if(Math.abs(b.currentTime-v.currentTime)>.085&&!b.seeking)b.currentTime=v.currentTime
   if(b.paused&&!v.paused)b.play().catch(()=>{})
  }
  sync();paint=requestAnimationFrame(frame)
 }
 function stop(){
  cancelAnimationFrame(paint);active=false;els.forEach(e=>e.pause());toggle.innerHTML=icon('play');toggle.setAttribute('aria-label','Play');if(!loading)sync()
 }
 function play(){
  if(active)return
  active=true
  toggle.innerHTML=icon('pause');toggle.setAttribute('aria-label','Pause')
  if(loading)return
  if(v.currentTime>=duration-.01)seek(0)
  els.forEach(e=>{if(!e.ended&&!(v.currentTime>=e.duration))e.play().catch(err=>{if(err.name!='AbortError')stop()})})
  frame()
 }
 function seek(t){
  if(loading){range.value=t;return}
  els.forEach(e=>{e.currentTime=Math.min(t,e.duration||duration);if(active&&e.paused&&t<e.duration)e.play().catch(()=>{})});sync()
 }
 function flip(){manual=active;active?stop():play()}
 reset.onclick=()=>{manual=false;seek(0);play()}
 toggle.onclick=flip;root.querySelector('.pair').onclick=flip
 range.oninput=()=>seek(+range.value)
 speed.onclick=()=>{rate=rate===1?.5:rate===.5?.25:1;els.forEach(e=>e.playbackRate=rate);speed.textContent=rate+'×'}
 const cameras=root.querySelectorAll('[data-camera]')
 cameras.forEach(btn=>btn.onclick=()=>{
  const view=btn.dataset.camera
  if(view===root.dataset.view)return
  const seq=++revision
  root.dataset.view=view
  cameras.forEach(c=>c.setAttribute('aria-pressed',c===btn))
  cancelAnimationFrame(paint)
  loading=true
  let ready=0
  els.forEach((e,i)=>{
   e.pause()
   const path='assets/'+(i?'turbo':'baseline')+(view==='main'?'':'-'+view)
   e.poster=path+'.jpg'
   e.onloadedmetadata=()=>{
    if(seq!==revision||++ready!==els.length)return
    const resume=active
    active=false;loading=false
    els.forEach(video=>video.playbackRate=rate)
    seek(+range.value)
    if(resume)play()
   }
   e.src=path+'.mp4'
   e.load()
  })
 })
 full.onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen()
 if(root.requestFullscreen)try{await root.requestFullscreen();return}catch{}
 root.classList.toggle('full');setTimeout(()=>plot(graphicTime),50)
 }
 if(isTrace){
 const jump=e=>{const r=e.currentTarget.getBoundingClientRect();seek(Math.max(0,Math.min(total,(e.clientX-r.left)/r.width*total)))}
 $('#plot').onpointerdown=jump;$('#plot').onpointermove=e=>{if(e.buttons===1)jump(e)}
 }
 const observe=()=>{if(visible&&!document.hidden&&!manual&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play();else if(!visible||document.hidden)stop()}
 new IntersectionObserver(([e])=>{visible=e.intersectionRatio>.28;observe()},{threshold:[0,.29]}).observe(root)
 document.addEventListener('visibilitychange',observe)
 sync()
}
player('#comparison',29.13,false);player('#trace',total,true)
player('#conveyor',940/30,false);player('#sorting',52.224826,false)
const tabs=[
 ['Overview','overview','During training, the same demonstrations supply both the task policy and the motion statistics. At deployment, the robot keeps moving while the next prediction is computed. The chunk manager preserves committed actions and assigns a new rate to the remaining waypoints.'],
 ['Data consistency','camera','A short, fixed exposure keeps images more consistent as the wrist moves faster. Sampling at 90 Hz provides three offset sequences of 30 Hz action labels. Each camera frame is paired with the measured robot state at the corresponding time.'],
 ['Adaptive pacing','calibration','TURBO scores the predicted arm motion before removing the committed prefix. The 20th and 80th percentiles of demonstration scores anchor a continuous mapping to the action rate. Each new continuation uses a single rate, subject to joint speed limits.'],
 ['Faithful tracking','tracking','A fixed-period controller interpolates timed waypoints and combines feedback with feedforward compensation. At 2× replay, tracking recorded arm positions reduced end-effector RMS error from 126.83 mm with servo control to 19.08 mm with torque-level control.']
]
function show(i){
 const [label,name,desc]=tabs[i]
 document.querySelectorAll('.tabs button').forEach((el,j)=>{el.setAttribute('aria-selected',i===j);el.tabIndex=i===j?0:-1})
 $('#panel p').textContent=desc;$('#panel img').src='assets/'+name+'.png';$('#panel img').alt=label+' diagram';$('#panel').setAttribute('aria-labelledby','tab'+i)
}
tabs.forEach(([label],i)=>{
 const el=document.createElement('button')
 el.textContent=label;el.id='tab'+i;el.setAttribute('role','tab');el.setAttribute('aria-controls','panel')
 el.onclick=()=>show(i)
 el.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){let j=(i+(e.key==='ArrowRight'?1:3))%4;show(j);$('#tab'+j).focus()}}
 $('.tabs').appendChild(el)
})
show(0)
const dialog=$('dialog')
document.querySelectorAll('.zoom').forEach(el=>el.onclick=()=>{const im=el.querySelector('img');$('dialog img').src=im.src;$('dialog img').alt=im.alt;dialog.showModal()})
dialog.onclick=()=>dialog.close()
$('#copyBib').onclick=async()=>{
 try{await navigator.clipboard.writeText($('#bib').textContent);$('#copyBib span').textContent='Copied'}
 catch{const sel=getSelection();sel.selectAllChildren($('#bib'));$('#copyBib span').textContent=document.execCommand('copy')?'Copied':'Selected'}
 setTimeout(()=>$('#copyBib span').textContent='Copy',2000)
}
addEventListener('keydown',e=>{if(e.key==='Escape'){$('.series').open=false;document.querySelector('.full')?.classList.remove('full')}})
document.addEventListener('click',e=>{if(!e.target.closest('.series'))$('.series').open=false})
addEventListener('scroll',()=>{let current;const links=document.querySelectorAll('nav a');links.forEach(el=>{if($(el.hash).getBoundingClientRect().top<innerHeight*.38)current=el});if(document.documentElement.scrollHeight-scrollY-innerHeight<10)current=links[links.length-1];links.forEach(el=>el.classList.toggle('active',el===current))},{passive:true})
