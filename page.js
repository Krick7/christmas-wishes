(() => {
'use strict';
const $=id=>document.getElementById(id), scene=window.SnowScene;
const camera=$('camera'),status=$('status'),music=$('sound'),full=$('full'),guide=$('guide'),card=$('card');
const choices=Array.from(document.querySelectorAll('[data-scene]'));
let current=0,point=null,pose='none',handX=null,cameraState='off',ticket=0,timeout=0,canPinch=true;
function notice(msg,delay=0){
  clearTimeout(timeout);status.textContent=msg;
  if(delay)timeout=setTimeout(()=>{status.textContent=cameraState==='active'?labels[pose]:''},delay);
}
function choose(i){
  const selected=choices[i];
  if(i===current){scene.pop();window.NoelMusic.chime(i);return}
  current=i;choices.forEach(b=>b.setAttribute('aria-pressed',b===selected));
  $('stage').setAttribute('aria-label','粒子'+selected.textContent+'，按回车绽放，用左右方向键旋转');
  scene.change(i);window.NoelMusic.chime(i);
}
choices.forEach((b,i)=>b.addEventListener('click',()=>choose(i)));
function pop(x,y){scene.pop(x,y);window.NoelMusic.chime(current)}
card.addEventListener('pointerdown',e=>{
  if(e.target.closest('button')||!e.isPrimary||e.button!==0||point)return;
  card.setPointerCapture(e.pointerId);
  point={x:e.clientX,y:e.clientY,v:0,t:e.timeStamp,d:0,id:e.pointerId};
  scene.drag(true);
});
card.addEventListener('pointermove',e=>{
  if(!point||point.id!==e.pointerId)return;
  const x=e.clientX-point.x,y=e.clientY-point.y,dt=Math.max(8,e.timeStamp-point.t);
  point.d+=Math.hypot(x,y);
  const angle=x*4.4/scene.size;
  scene.turn(angle,y*1.5/scene.size);
  point.v=.46*point.v+.54*angle*1000/dt;
  point.x=e.clientX;point.y=e.clientY;point.t=e.timeStamp;
});
function up(e){
  if(!point||point.id!==e.pointerId)return;
  scene.drag(false);
  if(e.type==='pointerup'){
    if(point.d<8)pop(e.clientX,e.clientY);
    else if(e.timeStamp-point.t<100)scene.coast(point.v);
  }
  point=null;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(name,up);
document.addEventListener('keydown',e=>{
  if(guide.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();scene.turn(e.key==='ArrowLeft'?-.25:.25);
  }else if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')){
    e.preventDefault();if(!e.repeat)pop();
  }else if(['1','2','3'].includes(e.key))choose(Number(e.key)-1);
  else if(e.key==='Escape'&&document.body.classList.contains('focus'))toggleFocus();
});
$('help').onclick=()=>guide.showModal();
$('dismiss').onclick=$('got').onclick=()=>guide.close();
guide.addEventListener('click',e=>{
  const r=guide.getBoundingClientRect();
  if(e.target===guide&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))guide.close();
});
function describe(btn,title){btn.title=title;btn.setAttribute('aria-label',title)}
music.onclick=async()=>{
  if(music.disabled)return;
  const enabled=music.getAttribute('aria-pressed')!=='true';
  music.disabled=true;
  try{
    if(enabled)await window.NoelMusic.play();else window.NoelMusic.pause();
    describe(music,enabled?'暂停音乐':'播放音乐');music.setAttribute('aria-pressed',enabled);
  }catch{notice('音乐暂时无法播放，请重试',4000)}
  finally{music.disabled=false}
};
function fullState(){
  const active=!!document.fullscreenElement||document.body.classList.contains('focus');
  full.querySelector('use').setAttribute('href',active?'#compress':'#expand');
  describe(full,active?'退出全屏':'进入全屏');
}
function toggleFocus(){document.body.classList.toggle('focus');fullState()}
full.onclick=async()=>{
  if(document.body.classList.contains('focus'))return toggleFocus();
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen();
    else toggleFocus();
  }catch{if(!document.fullscreenElement)toggleFocus()}
};
document.addEventListener('fullscreenchange',fullState);
const labels={none:'请把手放在镜头前',open:'手掌张开 · 星光散开',fist:'握拳 · 星光聚拢',pinch:'指尖捏合 · 切换造型',neutral:'左右移动旋转 · 张掌散开 · 握拳聚拢'};
function onHand(h){
  if(h.pose==='none')handX=null;
  else{
    if(handX!==null&&!point&&!guide.open)scene.turn((h.x-handX)*6.7);
    handX=h.x;
  }
  if(pose===h.pose)return;
  pose=h.pose;
  if(pose==='pinch'&&canPinch&&!guide.open){
    canPinch=false;choose((current+1)%3);
  }else if(pose!=='pinch')canPinch=true;
  if(pose==='open')scene.scatter(true);
  else scene.scatter(false);
  if(cameraState==='active')notice(labels[pose]);
}
function state(next,message){
  cameraState=next;
  let busy=next==='loading',active=next==='active';
  camera.classList.toggle('loading',busy);
  camera.setAttribute('aria-pressed',busy||active);
  camera.querySelector('span').textContent=active?'关闭手势互动':busy?'取消开启':'开启手势互动';
  if(!active){handX=null;pose='none';canPinch=true;scene.scatter(false)}
  notice(next==='off'?'':message,next==='error'?6600:0);
}
function stop(){
  ++ticket;window.SnowHands?.stop();state('off');
}
function loadEngine(){
  if(window.SnowHands)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='hands.js';
    script.onload=()=>window.SnowHands?resolve():reject();script.onerror=reject;
    document.head.append(script);
  });
}
camera.onclick=async()=>{
  if(cameraState==='active'||cameraState==='loading'){stop();return}
  const id=++ticket;
  state('loading','正在加载手势识别 · 画面仅在本机处理');
  try{
    await loadEngine();if(ticket!==id)return;
    await window.SnowHands.start({onHand,onState:state});
  }catch{if(id===ticket)state('error','手势识别加载失败，请重试。你仍可拖动或点按。')}
};
window.addEventListener('pagehide',stop);
})();
