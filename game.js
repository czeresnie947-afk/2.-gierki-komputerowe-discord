const APP_ID='1587581722923499631';
const root=document.getElementById('game');
const hint=document.getElementById('hint');
const setHint=t=>{if(hint)hint.textContent=t;};
const fail=e=>{console.error(e);setHint('Błąd uruchamiania gry: '+(e?.message||e));};

async function loadOriginalProject(){
  setHint('Ładowanie oryginalnego projektu Scratch…');
  if(!window.Scaffolding?.Scaffolding)throw new Error('Nie załadował się silnik Scratch.');

  const response=await fetch('./project.json.gz.b64',{cache:'no-store'});
  if(!response.ok)throw new Error('Nie można pobrać oryginalnych danych projektu ('+response.status+').');
  const encoded=(await response.text()).trim();
  const binary=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
  const decompressed=await new Response(
    new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))
  ).arrayBuffer();
  const projectJSON=new TextDecoder().decode(decompressed);
  // Validate the embedded Scratch project before handing it to the player.
  const project=JSON.parse(projectJSON);
  if(!Array.isArray(project.targets)||!project.targets.length)throw new Error('Dane projektu Scratch są niekompletne.');

  const player=new window.Scaffolding.Scaffolding();
  player.width=480;
  player.height=360;
  player.resizeMode='preserve-ratio';
  player.setup();
  player.appendTo(root);

  // Critical: Scratch Storage must know where original costume and sound assets live.
  // Without this store Scratch displays gray question-mark placeholders and has no audio.
  const storage=player.storage;
  storage.addWebStore(
    [storage.AssetType.ImageVector,storage.AssetType.ImageBitmap,storage.AssetType.Sound],
    asset=>'https://assets.scratch.mit.edu/internalapi/asset/'+asset.assetId+'.'+asset.dataFormat+'/get/'
  );
  storage.onprogress=(total,loaded)=>{
    setHint('Pobieranie oryginalnych grafik i dźwięków… '+loaded+'/'+total);
  };

  // Scaffolding accepts project.json text directly; assets are resolved by addWebStore above.
  await player.loadProject(projectJSON);
  player.greenFlag();
  window.scratchPlayer=player;
  setHint('Oryginalna gra Scratch — kliknij scenę i używaj strzałek ← →');

  const unlockAudio=()=>{
    const audio=player.audioEngine;
    const context=audio?.audioContext||audio?.context;
    if(context?.state==='suspended')context.resume().catch(console.warn);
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
