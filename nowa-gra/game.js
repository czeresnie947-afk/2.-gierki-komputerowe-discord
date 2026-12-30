(() => {
"use strict";
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const W = 800, H = 600;
const images = {};
for (const [key, src] of Object.entries({
  scene: "./assets/Assets/Images/tlo.jpg",
  block: "./assets/Assets/Images/bloczek.jpg",
  helmet: "./assets/Assets/Images/kaska.png",
  player: "./assets/Assets/Images/gierek.png"
})) {
  const img = new Image();
  img.src = src;
  images[key] = img;
}
let screen = "menu";
let audioEnabled = true;
let keys = { left:false, right:false };
let pointer = { x:0, y:0, down:false };
let score = 0, playerX = 336, blockSpeed = 1, paused = false;
let blocks = [];
let lastTime = 0;
let messageTimer = 0;

function drawAsset(key,x,y,w,h){ const img=images[key]; if(img&&img.complete&&img.naturalWidth) ctx.drawImage(img,x,y,w,h); }
function rand(min,max){ return Math.floor(Math.random()*(max-min+1))+min; }
function makeGame(){
  score = 0; playerX = 336; blockSpeed = 1; paused = false;
  blocks = [];
  for(let i=0;i<10;i++) blocks.push({x:rand(0,736),y:-rand(64,512),kind:"good"});
  blocks.push({x:rand(0,736),y:-rand(512,1024),kind:"bad"});
}
function beep(freq=520,duration=.08){
  if(!audioEnabled) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    const ac = beep.ac || (beep.ac = new AC());
    if(ac.state==="suspended") ac.resume();
    const osc=ac.createOscillator(), gain=ac.createGain();
    osc.type="square"; osc.frequency.value=freq;
    gain.gain.setValueAtTime(.035,ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001,ac.currentTime+duration);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime+duration);
  } catch(e) {}
}
function collides(a,b){
  return !(a.x+a.w<=b.x || a.x>=b.x+b.w || a.y+a.h<=b.y || a.y>=b.y+b.h);
}
function button(label,x,y,w,h,active=false){
  const hover=pointer.x>=x&&pointer.x<=x+w&&pointer.y>=y&&pointer.y<=y+h;
  ctx.fillStyle=hover?"#f0d7a4":"#e6e1d3";
  ctx.strokeStyle="#252b2b"; ctx.lineWidth=3;
  ctx.fillRect(x,y,w,h); ctx.strokeRect(x,y,w,h);
  ctx.fillStyle="#20282a"; ctx.font="bold 23px "Brodway",Georgia,serif";
  ctx.textAlign="center"; ctx.textBaseline="middle";
  ctx.fillText(label,x+w/2,y+h/2+1);
  if(active){ctx.strokeStyle="#a33b2c";ctx.lineWidth=4;ctx.strokeRect(x+4,y+4,w-8,h-8);}
  return hover;
}
function drawTitle(){
  ctx.fillStyle="rgba(13,20,25,.45)";ctx.fillRect(0,0,W,H);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 66px "Brodway",Georgia,serif";ctx.lineWidth=5;ctx.strokeStyle="#172026";
  ctx.strokeText("Gierka",400,110);ctx.fillStyle="#f1e7d2";ctx.fillText("Gierka",400,110);
  ctx.font="bold 70px "Brodway",Georgia,serif";ctx.strokeText("Komputerowa",400,180);ctx.fillText("Komputerowa",400,180);
  button("Graj",50,300,200,50);
  button("Ustawienia",50,350,200,50);
  button("Wyjdz",50,400,200,50);
  ctx.font="15px Arial";ctx.fillStyle="#fff";ctx.textAlign="right";
  ctx.fillText("Wersja przeglądarkowa",780,575);
}
function drawSettings(){
  ctx.fillStyle="rgba(13,20,25,.62)";ctx.fillRect(0,0,W,H);
  ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.font="bold 54px "Brodway",Georgia,serif";ctx.fillStyle="#f1e7d2";ctx.fillText("Ustawienia",400,150);
  button("Dźwięki: "+(audioEnabled?"WŁ.":"WYŁ."),260,260,280,58,audioEnabled);
  button("Wstecz",300,360,200,50);
  ctx.font="16px Arial";ctx.fillStyle="#fff";ctx.fillText("Dźwięki są generowane w przeglądarce.",400,450);
}
function drawGame(){
  drawAsset("scene",0,0,W,H);
  ctx.fillStyle="rgba(25,31,32,.78)";ctx.fillRect(0,0,W,48);
  ctx.fillStyle="#f7f0dc";ctx.font="bold 24px "Brodway",Georgia,serif";ctx.textAlign="left";ctx.textBaseline="middle";
  ctx.fillText("Wynik: "+score+" bloczków betonowych",18,25);
  button("Pauza",660,7,120,34);
  drawAsset("player",playerX,472,128,128);
  for(const b of blocks) drawAsset(b.kind==="good"?"block":"helmet",b.x,b.y,64,64);
  if(paused){
    ctx.fillStyle="rgba(8,12,16,.72)";ctx.fillRect(0,0,W,H);
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 62px "Brodway",Georgia,serif";
    ctx.fillStyle="#f4e8d0";ctx.fillText("PAUZA",400,205);
    button("Wznów",300,280,200,54);
    button("Menu",300,350,200,54);
  }
}
function update(dt){
  if(screen!=="game"||paused) return;
  const step=dt/16.6667;
  if(keys.left) playerX-=10*step;
  if(keys.right) playerX+=10*step;
  playerX=Math.max(0,Math.min(W-128,playerX));
  // Speed follows the current score and remains playable at higher scores.
  blockSpeed=Math.min(12,1+Math.floor(Math.max(0,score)/10));
  for(const b of blocks){
    b.y+=blockSpeed*step;
    if(collides({x:playerX,y:472,w:128,h:128},{x:b.x,y:b.y,w:64,h:64})){
      if(b.kind==="good"){score++;beep(680,.055);}
      else {score-=10;beep(180,.13);}
      b.y=-64;b.x=rand(0,736);
    }
    if(b.y>600){b.y=-64;b.x=rand(0,736);}
  }
}
function hit(x,y){
  if(screen==="menu"){
    if(x>=50&&x<=250&&y>=300&&y<=350){makeGame();screen="game";return;}
    if(x>=50&&x<=250&&y>=350&&y<=400){screen="settings";return;}
    if(x>=50&&x<=250&&y>=400&&y<=450){messageTimer=180;return;}
  } else if(screen==="settings"){
    if(x>=260&&x<=540&&y>=260&&y<=318){audioEnabled=!audioEnabled;return;}
    if(x>=300&&x<=500&&y>=360&&y<=410){screen="menu";return;}
  } else if(screen==="game"){
    if(paused){
      if(x>=300&&x<=500&&y>=280&&y<=334){resume();return;}
      if(x>=300&&x<=500&&y>=350&&y<=404){screen="menu";makeGame();return;}
    } else if(x>=660&&x<=780&&y>=7&&y<=41){pause();return;}
  }
}
function pause(){
  paused=true;
}
function resume(){
  paused=false;
}
function render(){
  ctx.clearRect(0,0,W,H);
  if(images.scene.complete&&images.scene.naturalWidth) drawAsset("scene",0,0,W,H);
  else {ctx.fillStyle="#657b7d";ctx.fillRect(0,0,W,H);}
  if(screen==="menu") drawTitle();
  else if(screen==="settings") drawSettings();
  else drawGame();
  if(messageTimer>0){
    messageTimer--;
    ctx.fillStyle="rgba(0,0,0,.7)";ctx.fillRect(190,500,420,48);
    ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="16px Arial";
    ctx.fillText("Aby wyjść, zamknij okno aktywności Discord.",400,524);
  }
}
function loop(t){
  const dt=lastTime?Math.min(40,t-lastTime):16.6667;lastTime=t;
  update(dt);render();requestAnimationFrame(loop);
}
function pointerPos(e){
  const r=canvas.getBoundingClientRect();
  pointer.x=(e.clientX-r.left)*W/r.width;
  pointer.y=(e.clientY-r.top)*H/r.height;
}
canvas.addEventListener("pointermove",pointerPos);
canvas.addEventListener("pointerdown",e=>{pointerPos(e);pointer.down=true;canvas.setPointerCapture(e.pointerId);hit(pointer.x,pointer.y);});
canvas.addEventListener("pointerup",()=>{pointer.down=false;});
window.addEventListener("keydown",e=>{
  if(["ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
  if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a") keys.left=true;
  if(e.key==="ArrowRight"||e.key.toLowerCase()==="d") keys.right=true;
  if(e.key==="Escape"&&screen==="game"){
    if(paused) resume(); else pause();
  }
});
window.addEventListener("keyup",e=>{
  if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a") keys.left=false;
  if(e.key==="ArrowRight"||e.key.toLowerCase()==="d") keys.right=false;
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&screen==="game")pause();});
makeGame();
requestAnimationFrame(loop);
if(new URLSearchParams(location.search).has("frame_id")){
  import("https://esm.sh/@discord/embedded-app-sdk").then(async({DiscordSDK})=>{
    const sdk=new DiscordSDK("1587581722923499631");
    await sdk.ready();
    window.discordSdk=sdk;
  }).catch(e=>console.warn("Discord SDK:",e));
}
})();