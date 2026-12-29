const APP_ID='1587581722923499631';
const asset=id=>`https://assets.scratch.mit.edu/internalapi/asset/${id}/get/`;
const files={title:'55047ff960e3c3ecbaeac0576dfb7316.png',room:'e8cfe2128696d3e94d98c70e082ae6da.png',ending:'890215dd114df162436ac7b6332ee4e0.png',gierek:'8d1776b66361b26db740098a0c9698d1.png',bocian:'a1c4295e739126d291ef35535b64bd44.png',solidarity:'deb683f77e1b0d66a57bbd2a9aac9794.png',pzpr:'de80969a525309f1e321e33c6f2270ce.png',pzprb:'361d3bfac399411390ecfd1658d215b3.png',meow:'83c36d806dc92327b9e7049a565c6bff.wav',pop:'83a9787d4cb6f3b7632b4ddfebf74367.wav'};
const imgs={};for(const[k,v]of Object.entries(files)){if(!['meow','pop'].includes(k)){const im=new Image();im.src=asset(v);imgs[k]=im;}}
const audio={};for(const k of ['meow','pop']){audio[k]=new Audio(asset(files[k]));audio[k].preload='auto';}
const c=document.querySelector('#game'),ctx=c.getContext('2d'),hint=document.querySelector('#hint');
let mode='title',score=0,hidden=0,player={x:-211,y:-116},last=0,spawn=0,items=[],keys={},endTimer=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function start(){mode='game';score=0;hidden=0;player={x:-211,y:-116};items=[];spawn=0;endTimer=0;audio.pop.currentTime=0;audio.pop.play().catch(()=>{});hint.textContent='← → / A D — poruszaj Gierkiem';}
function image(name,x,y,w,h,cx=w/2,cy=h/2){const im=imgs[name];if(im?.complete&&im.naturalWidth)ctx.drawImage(im,x-cx,y-cy,w,h);}
function collision(a,b){return Math.abs(a.x-b.x)<(a.w+b.w)*.34&&Math.abs(a.y-b.y)<(a.h+b.h)*.34;}
function award(kind){const points={pzpr:10,pzprb:20,solidarity:-31,bocian:20}[kind]||0;score+=points;hidden+=points;audio.pop.currentTime=0;audio.pop.play().catch(()=>{});items=items.filter(i=>i.kind!==kind);}
function draw(){ctx.clearRect(0,0,480,360);if(mode==='title'){image('title',240,180,480,360,480,360);return;}if(mode==='end'){image('ending',240,180,432.5,360,438,360);return;}image('room',240,180,480,354,480,351);
for(const it of items){const s=it.kind==='solidarity'?[164,72]:it.kind==='bocian'?[130,144]:it.kind==='pzprb'?[112,133]:[102,125];image(it.kind,it.x,it.y,s[0],s[1],s[0]/2,s[1]/2);}
image('gierek',player.x,player.y,150,185,55,59);ctx.fillStyle='#fff';ctx.font='bold 18px Arial';ctx.textAlign='left';ctx.fillText('Punkty: '+score,12,25);}
function tick(t){const dt=Math.min(.04,(t-last)/1000||0);last=t;if(mode==='game'){const dx=(keys.ArrowRight||keys.d||keys.D?1:0)-(keys.ArrowLeft||keys.a||keys.A?1:0);player.x=clamp(player.x+dx*190*dt,-220,220);spawn+=dt;if(spawn>1.25){spawn=0;const kinds=['pzpr','pzprb','solidarity','bocian'];items.push({kind:kinds[Math.floor(Math.random()*kinds.length)],x:-210+Math.random()*420,y:178});}
for(const it of items){it.y-=105*dt;const s=it.kind==='solidarity'?{w:115,h:55}:it.kind==='bocian'?{w:90,h:100}:{w:75,h:90};if(collision({x:player.x,y:player.y,w:100,h:125},{...it,...s})){award(it.kind);break;}}
items=items.filter(i=>i.y>-220);if(hidden< -30){endTimer+=dt;if(endTimer>1.1){mode='end';hint.textContent='Koniec gierki — kliknij, aby zagrać ponownie';}}else endTimer=0;}draw();requestAnimationFrame(tick);}
window.addEventListener('keydown',e=>{keys[e.key]=true;if(['ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(mode==='title')start();});window.addEventListener('keyup',e=>keys[e.key]=false);c.addEventListener('pointerdown',()=>{if(mode==='title'||mode==='end')start();});
if(new URLSearchParams(location.search).has('frame_id'))import('https://esm.sh/@discord/embedded-app-sdk').then(async({DiscordSDK})=>{const sdk=new DiscordSDK(APP_ID);await sdk.ready();}).catch(e=>console.warn('Discord SDK:',e));
requestAnimationFrame(tick);