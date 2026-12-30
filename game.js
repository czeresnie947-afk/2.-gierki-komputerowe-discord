const APP_ID='1587581722923499631';
const canvas=document.getElementById('game');
const hint=document.getElementById('hint');
const setHint=t=>{if(hint)hint.textContent=t;};
const fail=e=>{console.error(e);setHint('Nie udało się uruchomić oryginalnego projektu: '+(e?.message||e));};

async function loadOriginalProject(){
  setHint('Ładowanie oryginalnej gry Scratch…');
  const StorageClass=window.ScratchStorage||window.Scratch?.Storage;
  const AudioClass=window.AudioEngine||window.ScratchAudio;
  const VMClass=window.VirtualMachine||window.NotVirtualMachine;
  const required=[['VirtualMachine',VMClass],['ScratchRender',window.ScratchRender],['ScratchStorage',StorageClass],['AudioEngine',AudioClass],['JSZip',window.JSZip]];
  const missing=required.filter(([,v])=>!v).map(([k])=>k);
  if(missing.length)throw new Error('Brak bibliotek: '+missing.join(', '));

  // Decode the original project.json (gzip + base64).
  const encoded=await fetch('./project.json.gz.b64',{cache:'no-store'}).then(r=>{
    if(!r.ok)throw new Error('Nie można pobrać danych oryginalnego projektu.');
    return r.text();
  });
  const binary=Uint8Array.from(atob(encoded.trim()),c=>c.charCodeAt(0));
  const decompressed=await new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const project=JSON.parse(new TextDecoder().decode(decompressed));

  // Rebuild a genuine .sb3 archive from the original project JSON and its original Scratch assets.
  const zip=new JSZip();
  zip.file('project.json',JSON.stringify(project));
  const assets=new Map();
  for(const target of project.targets||[]){
    for(const item of [...(target.costumes||[]),...(target.sounds||[])]){
      const filename=item.md5ext||((item.assetId||'')+'.'+(item.dataFormat||''));
      if(filename)assets.set(filename,item);
    }
  }
  let loaded=0;
  await Promise.all([...assets.entries()].map(async([filename,item])=>{
    const url='https://cdn.assets.scratch.mit.edu/internalapi/asset/'+filename+'/get/';
    const response=await fetch(url);
    if(!response.ok)throw new Error('Nie można pobrać oryginalnego zasobu '+filename+' ('+response.status+').');
    zip.file(filename,await response.arrayBuffer());
    loaded++;
    setHint('Pobieranie oryginalnych grafik i dźwięków… '+loaded+'/'+assets.size);
  }));
  const sb3=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6}});

  const vm=new VMClass();
  const renderer=new window.ScratchRender(canvas);
  const storage=new StorageClass();
  const audio=new AudioClass();
  if(typeof storage.addWebSource==='function'){
    const types=storage.AssetType;
    storage.addWebSource([types.ImageVector,types.ImageBitmap,types.Sound],asset=>'https://cdn.assets.scratch.mit.edu/internalapi/asset/'+asset.assetId+'.'+asset.dataFormat+'/get/');
  }
  vm.attachStorage(storage);
  vm.attachRenderer(renderer);
  vm.attachAudioEngine(audio);
  if(window.ScratchSVGRenderer&&vm.attachV2SVGAdapter){
    vm.attachV2SVGAdapter(new window.ScratchSVGRenderer.SVGRenderer());
    vm.attachV2BitmapAdapter(new window.ScratchSVGRenderer.BitmapAdapter());
  }
  vm.setCompatibilityMode(true);
  await vm.loadProject(sb3);
  vm.start();
  vm.greenFlag();
  setHint('Oryginalna gra Scratch — ← / → poruszają Gierkiem');

  // Forward pointer input to Scratch exactly as stage input.
  const mouseData=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width*480-240,y:180-(e.clientY-r.top)/r.height*360,canvasWidth:480,canvasHeight:360};
  };
  canvas.addEventListener('pointermove',e=>vm.runtime.postIOData('mouse',{...mouseData(e),isDown:false}));
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);vm.runtime.postIOData('mouse',{...mouseData(e),isDown:true,button:0});});
  const pointerUp=e=>vm.runtime.postIOData('mouse',{...mouseData(e),isDown:false,button:0});
  canvas.addEventListener('pointerup',pointerUp);
  canvas.addEventListener('pointercancel',pointerUp);

  const keyName=e=>{
    const map={ArrowLeft:'left arrow',ArrowRight:'right arrow',ArrowUp:'up arrow',ArrowDown:'down arrow', ' ':'space'};
    return map[e.key]||(e.key.length===1?e.key.toLowerCase():e.key.toLowerCase());
  };
  window.addEventListener('keydown',e=>{vm.runtime.postIOData('keyboard',{key:keyName(e),isDown:true});if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();});
  window.addEventListener('keyup',e=>vm.runtime.postIOData('keyboard',{key:keyName(e),isDown:false}));

  const draw=()=>{renderer.draw();requestAnimationFrame(draw);};
  requestAnimationFrame(draw);
  window.scratchVM=vm;
}

loadOriginalProject().catch(fail);

// Keep the existing Discord Activity handshake.
if(new URLSearchParams(location.search).has('frame_id')){
  import('https://esm.sh/@discord/embedded-app-sdk').then(async({DiscordSDK})=>{
    const sdk=new DiscordSDK(APP_ID);
    await sdk.ready();
    window.discordSdk=sdk;
  }).catch(e=>console.warn('Discord SDK:',e));
}
