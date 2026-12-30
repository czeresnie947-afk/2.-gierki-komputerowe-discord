const APP_ID='1587581722923499631';
const root=document.getElementById('game');
const hint=document.getElementById('hint');
const setHint=t=>{if(hint)hint.textContent=t;};
const fail=e=>{console.error(e);setHint('Błąd uruchamiania gry: '+(e?.message||e));};

async function loadOriginalProject(){
  setHint('Ładowanie oryginalnego projektu Scratch…');
  if(!window.Scaffolding?.Scaffolding)throw new Error('Nie załadował się silnik Scratch z dźwiękiem (Scaffolding).');

  const encoded=await fetch('./project.json.gz.b64',{cache:'no-store'}).then(r=>{
    if(!r.ok)throw new Error('Nie można pobrać danych oryginalnego projektu.');
    return r.text();
  });
  const binary=Uint8Array.from(atob(encoded.trim()),c=>c.charCodeAt(0));
  const decompressed=await new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const project=JSON.parse(new TextDecoder().decode(decompressed));

  const player=new window.Scaffolding.Scaffolding();
  player.width=480;
  player.height=360;
  player.resizeMode='preserve-ratio';
  player.setup();
  player.appendTo(root);
  player.storage.onprogress=(total,loaded)=>setHint('Ładowanie oryginalnych grafik i dźwięków… '+loaded+'/'+total);
  await player.loadProject(project);
  player.start();
  window.scratchPlayer=player;
  setHint('Oryginalna gra Scratch — kliknij scenę i używaj strzałek ← →');

  // Scaffolding handles Scratch keyboard, mouse, stage scaling, monitors and audio.
  // Browsers require a real user gesture before audio can play.
  const unlockAudio=()=>{
    const ctx=player.audioEngine?.audioContext;
    if(ctx?.state==='suspended')ctx.resume().catch(console.warn);
    root.removeEventListener('pointerdown',unlockAudio);
    window.removeEventListener('keydown',unlockAudio);
  };
  root.addEventListener('pointerdown',unlockAudio,{once:true});
  window.addEventListener('keydown',unlockAudio,{once:true});
}

loadOriginalProject().catch(fail);

if(new URLSearchParams(location.search).has('frame_id')){
  import('https://esm.sh/@discord/embedded-app-sdk').then(async({DiscordSDK})=>{
    const sdk=new DiscordSDK(APP_ID);
    await sdk.ready();
    window.discordSdk=sdk;
  }).catch(e=>console.warn('Discord SDK:',e));
}
