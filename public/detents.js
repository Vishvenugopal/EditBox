let audio=null,clickBuffer=null,pending=0,tickTimer=0,sound=false;
export function prepareTicks(enableSound){
 sound=enableSound;
 if(!sound)return;
 try{
  const Audio=window.AudioContext||window.webkitAudioContext;
  audio??=new Audio();audio.resume().catch(()=>{});
  if(!clickBuffer){
   clickBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*.012),audio.sampleRate);
   const samples=clickBuffer.getChannelData(0);
   for(let i=0;i<samples.length;i++){const t=i/audio.sampleRate;samples[i]=.12*Math.exp(-430*t)*(Math.sin(2*Math.PI*1300*t)+.5*Math.sin(2*Math.PI*2450*t))}
  }
 }catch{}
}
export function stopTicks(){clearTimeout(tickTimer);tickTimer=0;pending=0}
export function detents(steps,el){
 pending+=Math.abs(steps);
 if(!pending||tickTimer)return;
 function pulse(){
  if(!pending||!el.isConnected){stopTicks();return}
  pending--;navigator.vibrate?.(11);
  if(sound&&audio?.state==='running'){const src=audio.createBufferSource();src.buffer=clickBuffer;src.connect(audio.destination);src.start()}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{filter:'brightness(1.38)'},{filter:'brightness(1)'}],{duration:35});
  tickTimer=setTimeout(pulse,30);
 }
 pulse();
}
