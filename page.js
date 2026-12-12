(() => {
'use strict';
const $=id=>document.getElementById(id), scene=window.SnowScene;
const camera=$('camera'),status=$('status'),music=$('sound'),full=$('full'),guide=$('guide'),card=$('card');
const choices=Array.from(document.querySelectorAll('[data-scene]'));
const video=$('viewfinder'),guidance=$('cameraHelp'),copy=$('copyLink');
const embedded=/MicroMessenger|\bQQ\/|QQTheme|QQHD|Qzone|Weibo|; wv\)/i.test(navigator.userAgent);
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent);
let session=null,holdTimer=0,second=null;
function showDialog(box){
  if(box.hasAttribute('open'))return;
  if(typeof box.showModal==='function')box.showModal();
  else{box.classList.add('fallback');box.setAttribute('open','')}
}
function closeDialog(box){
  if(!box.hasAttribute('open'))return;
  if(typeof box.close==='function')box.close();else box.removeAttribute('open');
}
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
  if(e.target.closest('button')||e.button!==0)return;
  if(point&&e.pointerType==='touch'&&!second&&point.id!==e.pointerId){
    clearTimeout(holdTimer);point.two=true;
    second={id:e.pointerId,x:e.clientX,y:e.clientY,base:Math.hypot(point.x-e.clientX,point.y-e.clientY)};
    card.setPointerCapture?.(e.pointerId);return;
  }
  if(!e.isPrimary||point)return;
  card.setPointerCapture?.(e.pointerId);
  point={x:e.clientX,y:e.clientY,v:0,t:e.timeStamp,d:0,id:e.pointerId};
  scene.drag(true);
  holdTimer=setTimeout(()=>{
    if(!point||second||point.d>=9)return;
    point.hold=true;scene.scatter(true);
  },340);
});
card.addEventListener('pointermove',e=>{
  if(point&&second){
    const p=e.pointerId===point.id?point:e.pointerId===second.id?second:null;
    if(!p)return;
    p.x=e.clientX;p.y=e.clientY;
    const dist=Math.hypot(second.x-point.x,second.y-point.y);
    if(Math.abs(dist-second.base)>10){scene.scatter(dist>second.base);second.base=dist}
    return;
  }
  if(!point||point.id!==e.pointerId)return;
  if(point.two)return;
  const x=e.clientX-point.x,y=e.clientY-point.y,dt=Math.max(8,e.timeStamp-point.t);
  point.d+=Math.hypot(x,y);
  if(point.d>=9)clearTimeout(holdTimer);
  const angle=x*4.4/scene.size;
  scene.turn(angle,y*1.5/scene.size);
  point.v=.46*point.v+.54*angle*1000/dt;
  point.x=e.clientX;point.y=e.clientY;point.t=e.timeStamp;
});
function up(e){
  if(!point||(point.id!==e.pointerId&&second?.id!==e.pointerId))return;
  clearTimeout(holdTimer);
  scene.drag(false);
  if(point.hold||point.two)scene.scatter(pose==='open');
  else if(e.type==='pointerup'){
    if(point.d<8)pop(e.clientX,e.clientY);
    else if(e.timeStamp-point.t<100)scene.coast(point.v);
  }
  point=null;second=null;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])card.addEventListener(name,up);
document.addEventListener('keydown',e=>{
  if(guide.open||guidance.open||e.altKey||e.metaKey||e.ctrlKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault();scene.turn(e.key==='ArrowLeft'?-.25:.25);
  }else if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')){
    e.preventDefault();if(!e.repeat)pop();
  }else if(['1','2','3'].includes(e.key))choose(Number(e.key)-1);
  else if(e.key==='Escape'&&document.body.classList.contains('focus'))toggleFocus();
});
$('help').onclick=()=>showDialog(guide);
$('dismiss').onclick=$('got').onclick=()=>closeDialog(guide);
guide.addEventListener('click',e=>{
  const r=guide.getBoundingClientRect();
  if(e.target===guide&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeDialog(guide);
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
  if(point||guide.open)return;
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
  scene.scatter(pose==='open');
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
function stopTracks(stream){stream?.getTracks().forEach(t=>t.stop())}
function clearSession(){
  const s=session;session=null;ticket++;
  if(s){
    clearTimeout(s.prompt);clearTimeout(s.playTimeout);clearTimeout(s.watchdog);
    s.requests.forEach(r=>r.abort());
    window.SnowHands?.stop();stopTracks(s.stream);
  }
  video.pause();video.srcObject=null;video.hidden=true;
}
function stop(){
  clearSession();closeDialog(guidance);state('off');
}
function support(reason){
  const browser=ios?'Safari':'Chrome 或系统浏览器';
  $('cameraTitle').textContent=embedded?'在浏览器里开启手势':'摄像头使用提示';
  $('cameraIssue').textContent=reason;
  $('inAppSteps').textContent=embedded
    ?'点右上角「···」，选择「在浏览器中打开」，再点「开启手势互动」。也可以复制链接到 '+browser+'。'
    :'请用 '+browser+' 打开网页，并在手机和浏览器的网站设置中允许使用摄像头。';
  $('manualLink').hidden=true;copy.hidden=location.protocol==='file:';
  copy.textContent='复制网页链接';
  if(!guide.open)showDialog(guidance);
}
function failure(s,message,show=true){
  if(session!==s)return;
  clearSession();state('error',message);
  if(show)support(message);
}
function dismissHelp(){
  if(session&&!session.stream)stop();
  closeDialog(guidance);
  notice('按住散开 · 松开聚拢 · 滑动旋转',5500);
}
$('useTouch').onclick=$('closeCameraHelp').onclick=dismissHelp;
guidance.addEventListener('cancel',e=>{e.preventDefault();dismissHelp()});
copy.onclick=async()=>{
  const url=new URL(location.pathname,location.origin);
  url.search='?v=mobile2';
  const link=url.href;
  try{
    await navigator.clipboard.writeText(link);
  }catch{
    $('manualLink').hidden=false;
    const input=$('pageLink');input.value=link;input.focus();input.select();input.setSelectionRange(0,link.length);
    try{if(!document.execCommand('copy'))return}catch{return}
    $('manualLink').hidden=true;
  }
  copy.textContent='链接已复制';
};
// Request the camera before downloading any model code. Keep one stream for preview and inference.
function cameraPermission(s){
  if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia){
    failure(s,'当前页面无法调用摄像头。请在系统浏览器中打开 HTTPS 网页。');return null;
  }
  const request=video=>navigator.mediaDevices.getUserMedia({audio:false,video});
  const pending=request({facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24,max:30}});
  s.prompt=setTimeout(()=>{
    if(session!==s||s.stream)return;
    const hint='还没看到授权提示？当前应用可能拦截了摄像头请求。';
    notice('正在等待授权 · 可在系统浏览器中重试');
    support(hint);
  },embedded?4000:9000);
  return pending.catch(err=>{
    if(session===s&&['OverconstrainedError','TypeError','ConstraintNotSatisfiedError'].includes(err.name))return request(true);
    throw err;
  });
}
function cameraError(e){
  return ({
    NotAllowedError:'未获得摄像头权限。请允许访问，或改用系统浏览器。',
    PermissionDeniedError:'未获得摄像头权限。请允许访问，或改用系统浏览器。',
    SecurityError:'当前应用限制了摄像头访问。',
    NotFoundError:'没有找到可用的摄像头。',
    NotReadableError:'无法启动摄像头，请先关闭其他正在使用相机的应用。',
    AbortError:'摄像头启动被中断，请重新开启。'
  })[e.name]||'无法启动前置摄像头，请在浏览器中重试。';
}
function isCurrent(s){return session===s&&s.id===ticket}
async function loadEngine(s){
  if(window.SnowHands)return;
  const url='hands.js?v=mobile2';
  const sizes=[];let total=0,percent=-1;
  function progress(i,n){
    if(!isCurrent(s))return;
    sizes[i]=n;
    const p=total?Math.min(99,Math.floor(100*sizes.reduce((a,b)=>a+b,0)/total)):0;
    if(p!==percent){percent=p;notice('加载手势模型 '+p+'% · 画面仅在本机处理')}
  }
  const part=(i,from,to)=>new Promise((resolve,reject)=>{
    if(!isCurrent(s))return reject(new Error('cancelled'));
    const xhr=new XMLHttpRequest();s.requests.add(xhr);
    xhr.open('GET',url);xhr.responseType='arraybuffer';xhr.timeout=125000;
    if(from!=null)xhr.setRequestHeader('Range','bytes='+from+'-'+to);
    xhr.onprogress=e=>{
      if(xhr.status===200&&e.lengthComputable)total=e.total;
      progress(i,e.loaded);
    };
    xhr.onloadend=()=>s.requests.delete(xhr);
    xhr.onerror=xhr.onabort=xhr.ontimeout=()=>reject(new Error('network'));
    xhr.onload=()=>{
      if(!isCurrent(s)||!xhr.response)return reject(new Error('cancelled'));
      const bytes=xhr.response;
      if(xhr.status===200&&bytes.byteLength>1000000)return resolve({bytes,whole:true});
      const match=/^bytes (\d+)-(\d+)\/(\d+)$/i.exec(xhr.getResponseHeader('Content-Range')||'');
      if(xhr.status!==206||!match||+match[1]!==from||+match[2]!==to||bytes.byteLength!==to-from+1)
        return reject(new Error('range'));
      total=+match[3];progress(i,bytes.byteLength);resolve({bytes,whole:false});
    };
    xhr.send();
  });
  // Request a small first segment, then download independent same-origin ranges in parallel.
  const headSize=131072, pieces=[];
  let head;
  try{head=await part(0,0,headSize-1)}catch(err){
    if(!isCurrent(s))throw err;
    head=await part(0);
  }
  pieces.push(head.bytes);
  if(!head.whole){
    if(total<headSize||total>24000000)throw new Error('size');
    const size=Math.ceil((total-headSize)/8);
    const jobs=[];
    for(let from=headSize,i=1;from<total;from+=size,i++){
      jobs.push(part(i,from,Math.min(from+size,total)-1));
    }
    const results=await Promise.all(jobs);
    const whole=results.find(r=>r.whole);
    if(whole)pieces.splice(0,pieces.length,whole.bytes);
    else pieces.push(...results.map(r=>r.bytes));
  }
  if(!isCurrent(s))return;
  notice('正在准备手势识别');
  const blob=new Blob(pieces,{type:'text/javascript'});
  const obj=URL.createObjectURL(blob);
  const run=src=>new Promise((resolve,reject)=>{
    if(!isCurrent(s))return reject(new Error('cancelled'));
    const script=document.createElement('script');
    script.onload=()=>{script.remove();window.SnowHands?resolve():reject(new Error('model'))};
    script.onerror=()=>{script.remove();reject(new Error('script'))};
    script.src=src;document.head.append(script);
  });
  try{await run(obj)}catch(e){if(isCurrent(s))await run(url)}finally{URL.revokeObjectURL(obj)}
}
camera.onclick=async()=>{
  if(session){stop();return}
  const s=session={id:++ticket,requests:new Set()};
  state('loading','请允许使用前置摄像头 · 画面仅在本机处理');
  let stream;
  try{
    const pending=cameraPermission(s);
    if(!pending)return;
    stream=await pending;
  }catch(e){failure(s,cameraError(e));return}
  if(!isCurrent(s)){stopTracks(stream);return}
  clearTimeout(s.prompt);closeDialog(guidance);
  s.stream=stream;
  const track=stream.getVideoTracks()[0];
  if(!track||track.readyState==='ended'){failure(s,'摄像头未启动，请重新开启。');return}
  track.addEventListener('ended',()=>failure(s,'摄像头已断开，请重新开启。',false),{once:true});
  video.muted=true;video.playsInline=true;video.hidden=false;video.srcObject=stream;
  notice('正在打开摄像头');
  s.playTimeout=setTimeout(()=>failure(s,'没有收到摄像头画面，请改用系统浏览器。'),9000);
  try{await video.play()}catch{failure(s,'当前应用无法播放摄像头画面。');return}
  clearTimeout(s.playTimeout);
  if(!isCurrent(s))return;
  if(!window.WebAssembly){failure(s,'当前浏览器不支持手势识别。');return}
  state('loading','正在加载手势模型 · 画面仅在本机处理');
  s.watchdog=setTimeout(()=>failure(s,'手势模型加载超时，请在网络稳定时重试。',false),200000);
  try{
    await loadEngine(s);if(!isCurrent(s))return;
    await window.SnowHands.start({stream,video,onHand,onState:(next,msg)=>{
      if(!isCurrent(s))return;
      if(next==='error'){failure(s,msg||'当前设备无法启动手势识别。');return}
      if(next==='active')clearTimeout(s.watchdog);
      state(next,msg);
    }});
  }catch{failure(s,'手势模型加载失败，请检查网络后重试。',false)}
};
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session?.stream)stop();
});
})();
