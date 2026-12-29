const APP_ID='1587581722923499631';
const ASSET='https://assets.scratch.mit.edu/internalapi/asset/';
const files={title:'55047ff960e3c3ecbaeac0576dfb7316.png',room:'e8cfe2128696d3e94d98c70e082ae6da.png',ending:'890215dd114df162436ac7b6332ee4e0.png',gierek:'8d1776b66361b26db740098a0c9698d1.png',bocian:'a1c4295e739126d291ef35535b64bd44.png',solidarity:'deb683f77e1b0d66a57bbd2a9aac9794.png',solidarity2:'ea95f24e459c0be3840c73cca04ed4ca.png',pzpr:'de80969a525309f1e321e33c6f2270ce.png',pzprb:'361d3bfac399411390ecfd1658d215b3.png',pzprOriginal:'20370f2771c92f853d603788f2d7aac6.png',bocian2:'e68e9ac01da56b66de769bb247ec93f9.png',meow:'83c36d806dc92327b9e7049a565c6bff.wav',pop:'83a9787d4cb6f3b7632b4ddfebf74367.wav'};
const imgs={},audio={};
for(const [k,v] of Object.entries(files)){const assetId=v.substring(0,v.lastIndexOf('.'));if(k==='meow'||k==='pop'){audio[k]=new Audio(ASSET+assetId+'/get/');audio[k].preload='auto';}else{const im=new Image();im.src=ASSET+assetId+'/get/';imgs[k]=im;}}
const c=document.querySelector('#game'),ctx=c.getContext('2d'),hint=document.querySelector('#hint');
const W=480,H=360,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let mode='title',score=0,hidden=0,player={x:-211,y:-116},keys={},last=0,spawn=0,objects=[],endingTimer=0;
const specs={pzpr:{points:10,w:102,h:124},pzprb:{points:20,w:116,h:134},solidarity:{points:-31,w:164,h:72},bocian:{points:0,w:130,h:144}};
function snd(k){try{audio[k].currentTime=0;audio[k].play().catch(()=>{});}catch{}}
function start(){mode='game';score=0;hidden=0;player={x:-211,y:-116};objects=[];spawn=0;endingTimer=0;snd('pop');hint.textContent='← / → — poruszaj Gierkiem';}
function drawImage(name,x,y,w,h,cx=w/2,cy=h/2){
 const im=imgs[name];
 if(im && im.complete && im.naturalWidth){
   const left=240+x-cx;
   const top=180-y-cy;
   ctx.drawImage(im,left,top,w,h);
 }
}
function drawBackdrop(name){
 const im=imgs[name];
 if(im && im.complete && im.naturalWidth) ctx.drawImage(im,0,0,W,H);
}
function touching(a,b){return Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;}
function collect(o){const p=specs[o.kind].points;hidden+=p;score+=p;snd('pop');o.dead=true;if(o.kind==='solidarity'){hidden=-31;}}
function spawnObject(){const names=['pzpr','pzprb','solidarity','bocian'];const kind=names[Math.floor(Math.random()*names.length)];objects.push({kind,x:-220+Math.random()*440,y:178,dead:false});}
function draw(){ctx.clearRect(0,0,W,H);if(mode==='title'){drawBackdrop('title');return;}if(mode==='end'){drawBackdrop('ending');return;}
drawBackdrop('room');
for(const o of objects){const s=specs[o.kind];drawImage(o.kind,o.x,o.y,s.w,s.h); }
drawImage('gierek',player.x,player.y,150,185,82.5,88.5);
ctx.fillStyle='#fff';ctx.font='bold 18px Arial';ctx.textAlign='left';ctx.shadowColor='#000';ctx.shadowBlur=3;ctx.fillText('Punkty: '+score,12,25);ctx.shadowBlur=0;}
function frame(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;if(mode==='game'){
const dx=(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);if(dx){player.x=clamp(player.x+dx*8,-220,220);player.x=Math.min(220,Math.max(-220,player.x));}
spawn+=dt;if(spawn>1.25){spawn=0;spawnObject();}
for(const o of objects){o.y-=105*dt;const s=specs[o.kind];if(!o.dead&&touching({x:player.x,y:player.y,w:110,h:118},{...o,w:s.w*.7,h:s.h*.7})){collect(o);}}
objects=objects.filter(o=>!o.dead&&o.y>-220);
if(hidden< -30){endingTimer+=dt;if(endingTimer>1.1){mode='end';hint.textContent='Koniec gry — kliknij, aby rozpocząć ponownie';}}else endingTimer=0;
}draw();requestAnimationFrame(frame);}
window.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){keys[e.key]=true;e.preventDefault();}if(mode==='title')start();});
window.addEventListener('keyup',e=>{keys[e.key]=false;});
c.addEventListener('pointerdown',()=>{if(mode==='title'||mode==='end')start();});
if(new URLSearchParams(location.search).has('frame_id'))import('https://esm.sh/@discord/embedded-app-sdk').then(async({DiscordSDK})=>{const sdk=new DiscordSDK(APP_ID);await sdk.ready();}).catch(e=>console.warn('Discord SDK:',e));
requestAnimationFrame(frame);