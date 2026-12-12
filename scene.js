// Noël • all shapes share the same set of particles, rendered as luminous sprites.
(() => {
'use strict';
const byId = id => document.getElementById(id);
const sky = byId('sky'), canvas = byId('lights'), card = byId('card');
const bg = sky.getContext('2d'), motion = matchMedia('(prefers-reduced-motion: reduce)');
const thread = document.createElement('canvas');
thread.setAttribute('aria-hidden','true');canvas.after(thread);
const threadCtx=thread.getContext('2d');
const pi=Math.PI, tau=2*pi, {sin,cos,sqrt,pow,abs,min,max}=Math;
let seed=104679;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rand(), normal=()=>rand()+rand()+rand()-1.5;
const clamp=(x,a=0,b=1)=>max(a,min(b,x)), smooth=x=>x*x*(3-2*x);
let w,h,S,cx,cy,ratio,mobile,t=0,rotation=0,tilt=0,goalTilt=0,dragging=false,drift=0;
let scene=0, weights=[1,0,0], origin=[1,0,0], morph=1, expand=0, target=0, burstTime=10, lastFrame=0, frame=0, resetTurn=0;
const atlas=document.createElement('canvas'), A=atlas.getContext('2d');
atlas.width=atlas.height=1024;
const tile=128;
function texture(id,render){
  A.save(); A.translate(64+(id%8)*tile,64+(id>>3)*tile); A.beginPath();A.rect(-64,-64,128,128);A.clip();render(A);A.restore();
}
function radial(g,x,y,r,colors){
  const fill=g.createRadialGradient(x,y,0,x,y,r);
  colors.forEach(([pos,color])=>fill.addColorStop(pos,color));g.fillStyle=fill;g.fillRect(x-r,y-r,2*r,2*r);
}
function polygon(g,pts,color,edge,thick=1){
  g.beginPath();g.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)g.lineTo(...pts[j]);g.closePath();
  if(color){g.fillStyle=color;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=thick;g.stroke()}
}
function ellipse(g,x,y,rx,ry,color,angle=0){g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fillStyle=color;g.fill()}
function shine(g,r,c,thick){
  for(let i=0;i<4;i++){
    const grad=g.createLinearGradient(0,0,r,0);
    grad.addColorStop(0,c);grad.addColorStop(1,'rgba(255,200,110,0)');
    polygon(g,[[0,-thick],[r,0],[0,thick]],grad);g.rotate(pi*.5);
  }
}
// A compact sheet is shared by the WebGL renderer and the Canvas fallback.
const tint=['#fff6c3','#ffc358','#ff9835','#fb681d','#fffdea','#ffe492','#e1450d','#ff4851','#ff9692','#e9faff','#c1daff','#ffc1c9'];
tint.forEach((col,k)=>texture(k,g=>{
  radial(g,0,0,63,[[0,col],[.32,col],[.52,col+'f0'],[.72,col+'89'],[.93,col+'17'],[1,col+'00']]);
}));
['#ff8424','#ffd35e','#ff4545','#ffecb3','#ffab82','#fff9e7','#ffefb6'].forEach((col,k)=>texture(12+k,g=>{
  radial(g,0,0,64,[[0,col],[.08,col+'d6'],[.21,col+'82'],[.43,col+'39'],[.72,col+'10'],[1,col+'00']]);
}));
texture(19,g=>{radial(g,0,0,63,[[0,'#ffffff'],[.05,'#fffdeb'],[.13,'#ffec9ab9'],[.28,'#ffad3e73'],[.65,'#fc8d1817'],[1,'#fe641200']]);shine(g,64,'#fff5b6',3);g.rotate(.785);shine(g,26,'#fff0a5b0',2);ellipse(g,0,0,4.7,4.7,'#fff')});
texture(20,g=>{radial(g,0,0,62,[[0,'#fff7d0'],[.16,'#fff6d1de'],[.46,'#fff6cd56'],[1,'#ffeabc00']])});
texture(21,g=>{radial(g,0,0,63,[[0,'#fff8d5'],[.06,'#fff'],[.14,'#ffebcaae'],[.6,'#ffbb6a20'],[1,'#fee7c400']]);g.rotate(.21);shine(g,64,'#fff6db',4)});
texture(22,g=>{radial(g,0,0,63,[[0,'#fffbdc'],[.15,'#ffdd73f0'],[.36,'#ffa11f77'],[.62,'#fc72211e'],[1,'#ff640000']])});
texture(23,g=>{radial(g,0,0,64,[[0,'#ffe3a48a'],[.68,'#ffd38577'],[.85,'#ffcf8c6e'],[1,'#ffbe8000']])});
// Hand-painted reflections on the glass ornaments.
function bauble(g,k){
  const ruby=k===0, pearl=k===2;
  let pal=ruby?['#ffaf78','#ff3e27','#e20414','#950011','#500012','#b50809','#ff8b47']:
    pearl?['#fff','#fffde2','#ffe7b4','#dfa569','#b86e3c','#df9d5f','#ffe1aa']:
    ['#fffde0','#fff18a','#ffb838','#de6904','#8f2807','#eb7810','#ffde79'];
  g.strokeStyle='#ffcf77';g.lineWidth=2;g.beginPath();g.arc(0,-53,6,0,tau);g.stroke();
  let crown=g.createLinearGradient(-12,0,12,0);
  ['#a74409','#ffeb91','#ffbe3e','#fff1b0','#ab3d06'].forEach((c,i)=>crown.addColorStop(i/4,c));
  g.fillStyle=crown;g.fillRect(-12,-50,24,12);
  g.translate(0,6);
  const glass=g.createRadialGradient(-20,-26,1,-9,-11,65);
  [0,.16,.37,.57,.78,.92,1].forEach((s,i)=>glass.addColorStop(s,pal[i]));
  ellipse(g,0,0,49,49,glass);
  g.save();g.clip();
  radial(g,0,0,49,[[0,'#ffffff00'],[.84,'#fff00000'],[.96,ruby?'#ff451c6b':'#ffa82c63'],[1,'#ffdf7766']]);
  g.rotate(-.48);
  ellipse(g,0,-35,23,7,'#fffdd76b');
  ellipse(g,-4,-36,11,4,'#fffdeaeb');
  ellipse(g,-20,-24,3,5,'#fffdcc8c');
  g.beginPath();g.arc(0,0,43,.22,1.3);g.lineWidth=2.5;g.strokeStyle='#ffe7bd9a';g.stroke();
  if(!ruby)for(let i=0;i<300;i++)ellipse(g,range(-47,47),range(-47,47),rand()*1.7,1.2,rand()<.5?'#fff7be93':'#cd58082d');
  g.restore();radial(g,-20,-31,18,[[0,'#fff'],[.3,'#fff3cb5c'],[1,'#fff00000']]);
  ellipse(g,29,16,5,2,'#ffeba66e',-.4);
}
[0,1,2].forEach(k=>texture(24+k,g=>bauble(g,k)));
texture(27,g=>{
  g.translate(0,4);
  const pts=Array.from({length:10},(_,j)=>{let a=j*pi/5,r=j%2?26:59;return [sin(a)*r,-cos(a)*r]});
  polygon(g,pts,'#ffce5a','#fff8bc',2);
  const fill=['#fff7ad','#fffbc6','#ed7c0a','#ffb323','#e17a0f','#fff288','#fff8bc','#e9830d','#ffb81d','#fff9c7'];
  for(let i=0;i<10;i++){
    const p=pts[i],q=pts[(i+1)%10],pt=i%2?q:p;
    const shiny=g.createLinearGradient(0,0,...pt);
    shiny.addColorStop(0,'#fffbd7');shiny.addColorStop(.38,fill[i]);shiny.addColorStop(1,i%2?'#ffc540':'#fff7c8');
    polygon(g,[[0,0],p,q],shiny,'#ffee9370',.7);
  }
  radial(g,0,0,29,[[0,'#fff'],[.13,'#fffeeec2'],[1,'#ffcb3800']]);
});
const MAX=55000, stride=5, batch=new Float32Array(MAX*stride);
let cursor=0;
function put(x,y,size,id,alpha=1){
  if(size<=.02||alpha<=.01||cursor>=batch.length)return;
  batch[cursor++]=x;batch[cursor++]=y;batch[cursor++]=size;batch[cursor++]=id;batch[cursor++]=min(1,alpha);
}
function getRenderer(){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,powerPreference:'low-power'});
  if(!gl){
    const ctx=canvas.getContext('2d');
    return ()=>{
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      let blend=true;ctx.globalCompositeOperation='lighter';
      for(let j=0;j<cursor;j+=stride){
        let s=batch[j+2],id=batch[j+3],light=id<24;
        if(blend!==light){ctx.globalCompositeOperation=light?'lighter':'source-over';blend=light}
        ctx.globalAlpha=batch[j+4];ctx.drawImage(atlas,id%8*128,(id>>3)*128,128,128,batch[j]-s*.5,batch[j+1]-s*.5,s,s);
      }
      ctx.globalAlpha=1;
    };
  }
  const prog=gl.createProgram();
  function shader(kind,src){
    const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog,sh);
  }
  shader(gl.VERTEX_SHADER,`attribute vec2 pos; attribute vec3 attrs;
    uniform vec3 screen; varying vec3 spec;
    void main(){
      gl_Position=vec4((pos/screen.xy*2.-1.)*vec2(1.,-1.),0.,1.);
      gl_PointSize=max(1.0,attrs.x*screen.z);
      spec=vec3(mod(attrs.y,8.),floor(attrs.y*.125),attrs.z*min(1.,attrs.x*screen.z));
    }`);
  shader(gl.FRAGMENT_SHADER,`precision mediump float;
    uniform sampler2D tex;varying vec3 spec;
    void main(){gl_FragColor=texture2D(tex,(spec.xy+gl_PointCoord*.988+.006)*.125)*spec.z;}`);
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const loc=gl.getUniformLocation(prog,'screen');
  for(let [name,num,offset] of [['pos',2,0],['attrs',3,2]]){
    let ix=gl.getAttribLocation(prog,name);
    gl.enableVertexAttribArray(ix);gl.vertexAttribPointer(ix,num,gl.FLOAT,false,stride*4,offset*4);
  }
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);
  return normalStart=>{
    gl.clear(gl.COLOR_BUFFER_BIT);gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3f(loc,w,h,ratio);
    gl.bufferData(gl.ARRAY_BUFFER,batch.subarray(0,cursor),gl.DYNAMIC_DRAW);
    gl.blendFuncSeparate(gl.ONE,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,0,normalStart/stride);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,normalStart/stride,(cursor-normalStart)/stride);
  };
}
let render=getRenderer();
canvas.addEventListener('webglcontextlost',e=>e.preventDefault());
canvas.addEventListener('webglcontextrestored',()=>{render=getRenderer()});

// The six arms are built out of a shared list of crystal facets.
const crystal=[],crystalLines=[];
function limb(a,b,c,d,weight=1){
  crystalLines.push([a,b,c,d]);
  const dx=c-a,dy=d-b,len=sqrt(dx*dx+dy*dy);
  for(let j=0;j<len*170*weight;j++)crystal.push([a,b,dx,dy]);
}
limb(0,0,0,.448,1.8);
for(const side of [-1,1]){
  limb(0,.11,side*.095,.055);
  limb(0,.19,side*.092,.16,.62);limb(side*.092,.16,side*.16,.093,.62);
  limb(0,.18,side*.112,.267,1.22);limb(side*.112,.267,side*.115,.321,.7);
  limb(0,.278,side*.091,.359,1.25);
  limb(0,.362,side*.054,.41,1.1);
  limb(0,.362,side*.026,.41,.6);limb(side*.026,.41,0,.448,.6);
}
const beads=[], globes=[], sparks=[], snow=[];
function particle(x,y,z,size,id,bright,kind=0){
  const a=(beads.length%6)*pi/3;
  let [ax,ay,dx,dy]=crystal[0|rand()*crystal.length],k=rand();
  const soft=rand()<.8?.011:.039,px=ax+dx*k+normal()*soft,py=ay+dy*k+normal()*soft;
  const sx=px*cos(a)+py*sin(a),sy=px*sin(a)-py*cos(a),sz=normal()*.04;
  const u=range(0,tau),r=rand()<.43?1+normal()*.054:sqrt(rand());
  let hx=.432*pow(sin(u),3)*r,hy=-.026*(13*cos(u)-5*cos(u*2)-2*cos(3*u)-cos(4*u))*r-.055;
  let hz=normal()*.24*sqrt(max(0,1-r*r))+.017*normal();
  const a2=rand()*tau,b=rand()*2-1,dist=range(.245,.86),v=dist*sqrt(1-b*b);
  beads.push({x,y:y-.5,z,sx,sy,sz,hx,hy,hz,dx:cos(a2)*v,dy:b*dist,dz:sin(a2)*v,size,id,kind,
    ice:[0,4,9,9,10,10,10,2][0|rand()*8],red:[7,7,8,7,11,3,7,2][0|rand()*8],
    phase:rand()*tau,freq:range(.9,3.2),bright,twinkle:rand()});
}
function golden(){let c=rand();return c<.12?4:c<.29?0:c<.53?1:c<.7?2:c<.85?5:c<.95?3:6}
// Staggered whorls of fir branches with sprays of needles along each bough.
for(let tier=0;tier<9;tier++){
  let peak=.115+tier*.1085, radius=.028+.376*peak, count=9+tier*2;
  for(let j=0;j<count;j++){
    let az=(j+rand()*.72)*tau/count+tier*2.43;
    let len=radius*range(.79,1.09),drop=range(.15,.22)*min(peak*6,.99),end=peak+range(-.021,.018);
    let bend=range(-.26,.26);
    let n=89+tier*9;
    for(let m=0;m<n;m++){
      let q=pow(rand(),.78),twig=(m%2?1:-1)*rand()*.062*(1.2-q)*min(1,1.9*radius+.24);
      let r=(.06+q*.94)*len,theta=az+bend*q+normal()*.106;
      let x=r*sin(theta)+twig*cos(theta),z=r*cos(theta)-twig*sin(theta);
      let y=end-drop*(1-q)*(1-q*.32)+.043*sin(pi*q)+normal()*(.016+.046*(1-q))+.25*abs(twig);
      let lit=pow(rand(),2),bright=(.17+.83*lit)*(.58+.45*q);
      if(y>=-.005)particle(x,y,z,(.85+2.6*lit+rand()*.65)*(.88+.35*q),golden(),bright);
    }
  }
}
for(let j=0;j<2400;j++){
  let a=rand()*tau,y=rand(),r=(.013+.352*y)*sqrt(rand());
  particle(r*sin(a),y,r*cos(a),range(1.2,4.8),golden(),range(.09,.66));
}
// A winding strand of dust with two fine threads of gold.
for(let j=0;j<5250;j++){
  const y=.026+Math.pow(rand(),.74)*.959,a=y*tau*3.47+1.4,r=.024+(.466*y)+.013*sin(y*13);
  const band=rand(),thick=band<.24?.0019:band<.52?.006:.026;
  const offset=band<.24?(.007*sin(y*42)-.005):0;
  let rg=r+normal()*thick;
  particle(rg*sin(a),y+offset+normal()*thick*(.25+y),rg*cos(a),range(1,band<.46?2.9:4),[1,0,5,4,2,1][0|rand()*6],range(.37,1),1);
}
for(let j=0;j<260;j++){
  let y=rand(),a=rand()*tau,r=(.014+y*.393)*range(.7,1.12);
  particle(sin(a)*r,y,cos(a)*r,range(3.6,8.8),rand()<.7?4:1,1,2);
}
for(let j=0;j<71;j++){
  let y=sqrt(rand())*.974,a=rand()*tau,r=range(.85,1.14)*(.017+.421*y);
  particle(sin(a)*r,y,r*cos(a),range(22,57),19,range(.68,1),3);
}
for(let j=0;j<11;j++){
  const n=3+Math.floor(1.04*j),y=.117+j*.0824;
  for(let i=0;i<n;i++){
    let a=(i+range(-.21,.21))*tau/n+2.4*j, r=(.025+y*.386)*range(.78,1.048);
    const k=rand(),id=k<.48?24:k<.9?25:26;
    let size=(id===24?range(24,36):range(14,27))*(.66+y*.51);
    globes.push({x:sin(a)*r,y:y-.5+range(-.025,.03),z:cos(a)*r,id,size});
  }
}
for(let i=0;i<1650;i++){
  let a=rand()*tau,r=pow(rand(),.58)*range(.4,.68);
  sparks.push({x:sin(a)*r,z:cos(a)*r,k:rand(),p:rand()*tau});
}
for(let i=0;i<740;i++){
  const z=rand();
  snow.push({x:rand(),y:rand(),s:rand(),z,a:rand()*tau,v:range(.024,.08),id:rand()<.68?4:5});
}
const litSky=document.createElement('canvas');
function atmosphere(){
  litSky.width=sky.width;litSky.height=sky.height;
  const g=litSky.getContext('2d');g.scale(ratio,ratio);
  let old=seed;seed=566211;
  g.globalCompositeOperation='lighter';
  for(let i=0;i<210;i++){
    const x=rand()*w,y=rand()*h,r=range(5,58)*min(1,S/530);
    let density=rand()*.11;
    if(x<.51*w&&y<h*.82&&y>h*.2)density*=.39;
    if(mobile)density*=.66;
    g.globalAlpha=density;
    g.drawImage(atlas,7*128,2*128,128,128,x-r/2,y-r/2,r,r);
  }
  g.globalAlpha=1;
  // Warm reflected light underneath the tree.
  function pool(x,y,rx,ry,alpha){
    g.save();g.translate(x,y);g.scale(rx,ry);g.globalAlpha=alpha;
    radial(g,0,0,1,[[0,'#ffbc59'],[.19,'#ff8a32aa'],[.63,'#db50322c'],[1,'#ff6d1c00']]);g.restore();
  }
  pool(cx,cy+.522*S,S*.78,S*.105,.54); pool(cx,cy+.52*S,S*.57,S*.024,.54);
  pool(cx,cy+.04*S,S*.51,S*.71,.125);
  pool(cx,cy-.524*S,S*.31,S*.29,.18);
  for(let i=0;i<20;i++){
    let a=range(.01,.62);pool(cx+normal()*S*.42,cy+(.484+rand()*.115)*S,S*a,S*.0014,range(.03,.12));
  }
  // Subtle grain keeps the wine-red gradients soft on large screens.
  const grain=document.createElement('canvas');grain.width=grain.height=150;
  const c=grain.getContext('2d'),im=c.createImageData(150,150);
  for(let i=0;i<im.data.length;i+=4){im.data[i]=255;im.data[i+1]=195;im.data[i+2]=157;im.data[i+3]=rand()*8}
  c.putImageData(im,0,0);g.globalAlpha=.63;g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,w,h);
  seed=old;
}
function resize(){
  still=false;
  w=card.clientWidth;h=card.clientHeight;ratio=min(2,window.devicePixelRatio||1,2550/max(w,h));
  mobile=matchMedia('(max-aspect-ratio:11/10)').matches;
  S=mobile?min(.437*h,w*.972):min(.702*h,w*.552);
  cx=w*(mobile?.5:.704);cy=h*(mobile?.553:.474);
  if(mobile){
    const top=document.querySelector('.wish').getBoundingClientRect().bottom+h*.025;
    const bottom=document.querySelector('.actions').getBoundingClientRect().top-h*.016;
    S=min(w*.965,(bottom-top)/1.188);cy=(bottom+top)/2;
  }
  if(h<=495&&!mobile){cy=h*.446;S=h*.625}
  if(document.body.classList.contains('focus')){S=min(h*.76,w*.91);cx=.5*w;cy=.5*h}
  for(let c of [sky,canvas,thread]){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
  atmosphere();
}
let still=false;
resize();new ResizeObserver(resize).observe(card);document.fonts.ready.then(resize);
new MutationObserver(resize).observe(document.body,{attributes:true,attributeFilter:['class']});
function background(dt){
  bg.setTransform(1,0,0,1,0,0);bg.clearRect(0,0,sky.width,sky.height);
  bg.drawImage(litSky,0,0);
  let n=min(snow.length,Math.round(w*h/1900)+90);
  for(let j=0;j<n;j++){
    const p=snow[j],s=p.s,z=p.z;
    if(!motion.matches)p.y+=dt*(.008+z*z*.041);
    if(p.y>1.05)p.y-=1.1;
    let x=(p.x*w+sin(p.a+t*.44)*(.005+z*.017)*w+w)%w,y=p.y*h;
    let op=(.24+.38*z)*(.76+.24*sin(p.a+t*(.55+s)));
    if(!mobile&&x<.48*w&&y>.2*h&&y<.8*h)op*=.64;
    if(mobile&&y<.31*h)op*=.56;
    const id=j%37===0?21:z>.973?20:p.id;
    const size=(id===21?rangeStable(s,8,25):id===20?rangeStable(s,9,35):.7+z*z*3.2)*min(w/770+.36,1.24);
    put(x,y,size,id,op*(id===21?1.5:1));
  }
}
function rangeStable(s,a,b){return a+(b-a)*s}
function floorLights(spread){
  for(const p of sparks){
    const l=sin(t*.9+p.p);
    let x=cx+S*p.x,y=cy+S*(.525+p.z*.127+.016*l*p.k);
    const v=pow(p.k,3);
    put(x,y,(.6+2.9*v)*S/600,p.k>.7?0:2,(.26+.5*v)*(.75+.25*l)*(.95-spread*.43));
    if(p.k>.978)put(x,y,22*S/600,13,.36+.25*l);
  }
}
let flares=[];
function fire(x,y){
  for(let j=0;j<100;j++){
    let a=rand()*tau,v=range(.085,.34);
    flares.push({x,y,vx:cos(a)*v,vy:sin(a)*v,age:0,life:range(.64,1.52),size:range(1,4.5),id:j%9?golden():19});
  }
  if(flares.length>550)flares.splice(0,flares.length-550);
}
// Each thread follows the projected helix. The tree hides the back half of each turn.
function garland(angle,ct,st,fade){
  const g=threadCtx;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,thread.width,thread.height);
  if(fade<.005)return;
  g.setTransform(ratio*S,0,0,ratio*S,ratio*cx,ratio*cy);
  g.globalCompositeOperation='lighter';g.lineCap='round';
  for(let j=0;j<3;j++){
    let start=true;
    g.beginPath();
    for(let i=0;i<=880;i++){
      let y=.027+.956*i/880,a=y*tau*3.47+1.4+angle;
      let r=.024+.466*y+.013*sin(y*13)+.008*j*cos(33*y+t*.66);
      let x=r*sin(a),z=r*cos(a);
      if(z<-.15*r){start=true;continue}
      y+=-.5+(j===0?0:j===1?.007*sin(y*42)-.005:.013*sin(y*26+t*.8)+.003);
      let k=1/(1-(z*ct-y*st)*.174),v=(y*ct+z*st)*k;
      if(!j&&i===880)put(cx+x*k*S,cy+v*S,S*.091,19,fade);
      if(start){g.moveTo(x*k,v);start=false}else g.lineTo(x*k,v);
    }
    g.globalAlpha=fade*fade*(j===0?.97:j===1?.71:.45);
    if(!j){
      for(const [weight,color] of [[.021,'#ff780c1d'],[.009,'#ffab2b40'],[.004,'#ffc43b73']]){
        g.strokeStyle=color;g.lineWidth=weight;g.stroke();
      }
    }
    g.strokeStyle='#fff4a9';g.lineWidth=j===0?.0021:.0011;g.stroke();
  }
}
function frost(spin,bc,bs,ct,st,fade){
  if(fade<.01)return;
  const g=threadCtx;
  g.setTransform(ratio*S,0,0,ratio*S,ratio*cx,ratio*cy);
  g.globalCompositeOperation='lighter';g.lineCap='round';
  g.beginPath();
  for(let j=0;j<6;j++){
    const a=j*pi/3-spin, sa=sin(a),ca=cos(a);
    function proj(x,y){
      const f=x*ca+y*sa,v=x*sa-y*ca,z=-f*bs,k=1/(1-(z*ct-v*st)*.174);
      return [f*bc*k,(v*ct+z*st)*k];
    }
    for(let [x,y,u,v] of crystalLines){
      g.moveTo(...proj(x,y));g.lineTo(...proj(u,v));
    }
    const [x,y]=proj(0,.45);
    put(cx+x*S,cy+y*S,S*.12,19,fade*.85);
  }
  g.globalAlpha=fade*.72;
  for(let [weight,color] of [[.019,'#86c4ff3d'],[.008,'#b1dfff72'],[.0028,'#f2fbff']]){
    g.strokeStyle=color;g.lineWidth=weight;g.stroke();
  }
}
function paint(dt){
  cursor=0;
  background(dt);
  const tree=weights[0],ice=weights[1],heart=weights[2];
  const arc=burstTime<1.85?pow(sin(pi*burstTime/1.85),.82):0;
  const scatter=clamp(expand*.91+arc*.64+sin(morph*pi)*.19);
  floorLights(scatter);
  const starY=cy-.535*S, fade=tree*(1-scatter);
  if(fade>.01){
    put(cx,starY,S*.38,12,.62*fade);put(cx,starY,S*.22,13,.72*fade);
    put(cx,starY,S*.316,19,(.72+.21*sin(2*t))*fade);
  }
  const a=rotation+t*.095*tree,cs=cos(a),sn=sin(a),ct=cos(tilt+.105),st=sin(tilt+.105);
  const b=rotation+sin(t*.52)*.16,bc=cos(b),bs=sin(b),spin=sin(t*.34)*.077;
  garland(a,ct,st,max(0,tree-scatter*3.9));
  frost(spin,bc,bs,ct,st,max(0,ice-scatter*3.9));
  const c=cos(spin),s=sin(spin),breath=1+sin(t*2.26)*.025,scale=S/625;
  const flakes=ice>=max(tree,heart),love=heart>max(tree,ice);
  let phase=t*.69;
  const ax=cos(phase),az=sin(phase);
  // Interpolate the three point clouds in object space before projecting onto the screen.
  for(let i=0;i<beads.length;i++){
    const p=beads[i];
    const vx=p.x*cs+p.z*sn,vz=p.z*cs-p.x*sn;
    const left=(p.sx*c+p.sy*s)*ice+p.hx*heart*breath;
    let x=vx*tree+left*bc+(p.sz*ice+p.hz*heart)*bs;
    let y=p.y*tree+(p.sy*c-p.sx*s)*ice+p.hy*heart*breath;
    let z=vz*tree+(p.sz*ice+p.hz*heart)*bc-left*bs;
    if(scatter>.001){
      const u=scatter*(.57+.56*p.twinkle);
      x+=(p.dx*ax+p.dz*az-x*.36)*u;y+=(p.dy-y*.4)*u;z+=(p.dz*ax-p.dx*az-z*.48)*u;
    }
    const depth=z*ct-y*st;
    const factor=1/(1-depth*.174);
    const screenX=cx+x*S*factor,screenY=cy+(y*ct+z*st)*S*factor;
    const wink=sin(t*p.freq+p.phase);
    let dim=clamp(.78+1.35*depth,.15,1);
    if(p.kind===1)dim*=clamp(.68+vz*5.8,1-tree*.93,1)*(1+tree*.38);
    let alpha=p.bright*(.82+wink*.19)*dim;
    if(p.kind===3){
      let pulse=pow(max(0,wink),5);
      put(screenX,screenY,scale*p.size*(.52+pulse),19,dim*(.23+.77*pulse));
      continue;
    }
    let size=p.size*scale*factor*(1+.48*depth)*(.96+.12*wink);
    const id=flakes?p.ice:love?p.red:p.id;
    alpha*=1-.27*ice;
    if(!p.kind)alpha*=1-.25*ice-.21*heart;
    if(p.kind===2){
      const glint=(.68+.31*wink)*(1-.48*ice);
      put(screenX,screenY,size*5.7,love?14:flakes?17:12,dim*glint*.83);
      put(screenX,screenY,size*2.3,love?16:flakes?17:13,dim*glint*.94);
      size*=glint;
    }else if(p.twinkle>.976&&wink>.43){
      put(screenX,screenY,size*6,love?14:flakes?17:13,alpha*(wink-.42));
    }
    put(screenX,screenY,max(.66,size*(1-.21*ice)),p.kind===2?4:id,alpha);
  }
  for(let j=flares.length-1;j>=0;j--){
    const p=flares[j];p.age+=dt;
    const k=p.age/p.life;
    if(k>=1){flares.splice(j,1);continue}
    let f=1-(1-k)**3;
    put(p.x+p.vx*f*S,p.y+(p.vy*f+.12*k*k)*S,p.size*scale*(p.id===19?8:1),p.id,1-k*k);
  }
  const start=cursor;
  if(fade>.012){
    for(const p of globes){
      const vz=p.z*cs-p.x*sn,dx=p.x*cs+p.z*sn;
      let alpha=smooth(clamp((vz/(sqrt(p.x*p.x+p.z*p.z)+.001)+.31)*2.8))*fade;
      const factor=1/(1-(vz*ct-p.y*st)*.174);
      if(alpha>.02)put(cx+dx*S*factor*(1+.63*scatter),cy+S*(p.y*ct+vz*st)*factor*(1+.4*scatter),p.size*scale*factor*(1+.4*vz),p.id,alpha);
    }
    put(cx,starY,S*.117*(1+.022*sin(t*2)),27,fade);
    put(cx-S*.008,starY-S*.01,S*.12,19,fade*(.61+.17*sin(t*2)));
  }
  render(start);
}
function loop(now){
  let dt=min(.16,max(0,(now-lastFrame)/1000));lastFrame=now;
  let moving=!motion.matches;
  const idle=!moving&&!dragging&&abs(drift)<.001&&abs(goalTilt-tilt)<.001&&morph>=1&&abs(target-expand)<.001&&burstTime>=1.85&&flares.length===0;
  if(idle&&still){frame=requestAnimationFrame(loop);return}
  still=idle;
  if(moving)t+=dt;
  if(!dragging){rotation+=drift*dt;drift*=Math.exp(-4.8*dt)}
  tilt+=(goalTilt-tilt)*(1-Math.exp(-11*dt));
  burstTime+=dt;
  expand+=(target-expand)*(1-Math.exp(-dt*4.5));
  const oldMorph=smooth(morph);
  morph=clamp(morph+dt/(moving?1.28:.35));
  rotation-=resetTurn*(smooth(morph)-oldMorph);
  for(let i=0;i<3;i++)weights[i]=origin[i]+((scene===i?1:0)-origin[i])*smooth(morph);
  paint(dt);
  frame=requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange',()=>{
  cancelAnimationFrame(frame);
  if(!document.hidden){lastFrame=performance.now();frame=requestAnimationFrame(loop)}
});
window.SnowScene={
  change(index){ if(scene===index)return; origin=weights.slice();scene=index;morph=0;target=0;burstTime=10;rotation-=tau*Math.round(rotation/tau);resetTurn=rotation;drift=0;goalTilt=0 },
  scatter(open){target=open?1:0;if(!open)burstTime=10},
  pop(x=cx,y=cy){burstTime=0;fire(x,y)},
  drag(active){dragging=active;drift=0;if(!active)goalTilt=0},
  turn(x,y=0){still=false;rotation+=x;goalTilt=clamp(goalTilt+y,-.44,.33)},
  coast(v){drift=clamp(v,-6,6)},
  get size(){return S}
};
paint(0);frame=requestAnimationFrame(loop);
})();
