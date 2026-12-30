const APP_ID='1587581722923499631';
const root=document.getElementById('game');
const hint=document.getElementById('hint');
const setHint=t=>{if(hint)hint.textContent=t;};
const fail=e=>{console.error(e);setHint('Błąd uruchamiania: '+(e?.stack||e?.message||String(e)));};

async function loadOriginalProject(){
  setHint('Sprawdzanie silnika Scratch…');
  // The official Scaffolding bundle exports window.Scaffolding.
  // Load it with a classic script tag in index.html, not as a module.
  const API=window.Scaffolding;
  if(!API?.Scaffolding)throw new Error('Lokalny silnik Scratch nie udostępnił API Scaffolding. Sprawdź plik /vendor/scaffolding-with-music.js oraz jego konsolowy błąd ładowania.');

  setHint('Pobieranie oryginalnego projektu…');
  const response=await fetch('./project.json.gz.b64?v=20261230-2110',{cache:'no-store'});
  if(!response.ok)throw new Error('Nie można pobrać danych projektu ('+response.status+').');
  const encoded=(await response.text()).trim();
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean=encoded.replace(/=+$/,'');
  let acc=0,bits=0,bytes=[];
  for(const ch of clean){
    const value=alphabet.indexOf(ch);
    if(value<0)throw new Error('Dane projektu zawierają nieprawidłowy znak Base64.');
    acc=(acc<<6)|value;bits+=6;
    if(bits>=8){bits-=8;bytes.push((acc>>bits)&255);}
  }
  const json=await new Response(new Blob([new Uint8Array(bytes)]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  const project=JSON.parse(json);
  if(!Array.isArray(project.targets)||!project.targets.length)throw new Error('Dane projektu Scratch są niekompletne.');

  const player=new API.Scaffolding();
  player.width=480;
  player.height=360;
  player.resizeMode='preserve-ratio';
  player.setup();
  player.appendTo(root);

  const storage=player.storage;
  storage.addWebStore(
    [storage.AssetType.ImageVector,storage.AssetType.ImageBitmap,storage.AssetType.Sound],
    asset=>'https://czeresnie947-afk.github.io/2.-gierki-komputerowe-discord/assets/'+asset.assetId+'.'+asset.dataFormat
  );
  storage.onprogress=(total,loaded)=>setHint('Ładowanie oryginalnych grafik i dźwięków… '+loaded+'/'+total);
  await player.loadProject(json);
  window.scratchPlayer=player;
  player.greenFlag();
  setHint('Oryginalna gra Scratch — kliknij scenę i używaj strzałek ← →');

  const unlockAudio=()=>{
    const ctx=player.audioEngine?.audioContext;
    if(ctx?.state==='suspended')ctx.resume().catch(console.warn);
  };
  root.addEventListener('pointerdown',unlockAudio);
  window.addEventListener('keydown',unlockAudio);
}
loadOriginalProject().catch(fail);

if(new URLSearchParams(location.search).has('frame_id')){
  import('https://esm.sh/@discord/embedded-app-sdk').then(async({DiscordSDK})=>{
    const sdk=new DiscordSDK(APP_ID);
    await sdk.ready();
    window.discordSdk=sdk;
  }).catch(e=>console.warn('Discord SDK:',e));
}
