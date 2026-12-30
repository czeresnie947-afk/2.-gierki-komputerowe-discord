const APP_ID='1587581722923499631';
const root=document.getElementById('game');
const hint=document.getElementById('hint');
const setHint=t=>{if(hint)hint.textContent=t;};
const fail=e=>{console.error(e);setHint('Błąd: '+(e?.message||String(e)));};

async function loadOriginalProject(){
  setHint('Ładowanie silnika Scratch…');
  // Load Scaffolding as an ES module. Its documented API exports the
  // Scaffolding namespace on window; awaiting the import avoids a race.
  await import('https://cdn.jsdelivr.net/npm/@turbowarp/scaffolding@0.4.0/dist/scaffolding-with-music.js');
  const API=window.Scaffolding;
  if(!API?.Scaffolding)throw new Error('Biblioteka Scaffolding została pobrana, ale nie udostępniła API. Sprawdź konsolę przeglądarki.');

  setHint('Ładowanie oryginalnego projektu…');
  const response=await fetch('./project.json.gz.b64',{cache:'no-store'});
  if(!response.ok)throw new Error('Nie można pobrać danych projektu ('+response.status+').');
  const encoded=(await response.text()).trim();
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean=encoded.replace(/=+$/,'');
  let acc=0,bits=0,bytes=[];
  for(const ch of clean){acc=(acc<<6)|alphabet.indexOf(ch);bits+=6;if(bits>=8){bits-=8;bytes.push((acc>>bits)&255);}}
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
    asset=>'https://assets.scratch.mit.edu/internalapi/asset/'+asset.assetId+'.'+asset.dataFormat+'/get/'
  );
  storage.onprogress=(total,loaded)=>setHint('Pobieranie oryginalnych grafik i dźwięków… '+loaded+'/'+total);
  await player.loadProject(json);
  player.start();
  window.scratchPlayer=player;
  setHint('Oryginalna gra Scratch — kliknij scenę, steruj strzałkami ← →');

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
