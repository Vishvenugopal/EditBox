const pause=ms=>new Promise(r=>setTimeout(r,ms));
export function directLink(api,session,role,receive,status){
 let pc,channel,closed=false,attempt=0,waiting=null;
 function drop(){channel?.close();pc?.close();channel=pc=null;if(waiting)waiting(false);status(false)}
 function attach(ch){
  channel=ch;ch.onopen=()=>{if(channel===ch)status(true)};
  ch.onclose=()=>{if(channel===ch){if(waiting)waiting(false);status(false)}};
  ch.onmessage=e=>{
   try{
    const data=JSON.parse(e.data);
    if(role==='editor'&&Array.isArray(data.commands)&&data.commands.length<=80&&typeof data.packet==='string'){
     receive(data);ch.send(JSON.stringify({ack:data.packet}));
    }else if(data.ack&&waiting?.id===data.ack)waiting(true);
   }catch{}
  };
 }
 async function describe(conn){
  if(conn.iceGatheringState!=='complete')await new Promise(done=>{
   const finish=()=>{clearTimeout(timeout);conn.removeEventListener('icegatheringstatechange',check);done()};
   const check=()=>{if(conn.iceGatheringState==='complete')finish()};const timeout=setTimeout(finish,2500);
   conn.addEventListener('icegatheringstatechange',check);
  });
  return conn.localDescription?.toJSON();
 }
 function create(){
  drop();pc=new RTCPeerConnection({iceServers:[]});pc.ondatachannel=e=>attach(e.channel);return pc;
 }
 async function start(){
  if(!globalThis.RTCPeerConnection||closed)return;
  const epoch=++attempt;
  try{
   const p=create();attach(p.createDataChannel('editbox',{ordered:true}));
   await p.setLocalDescription(await p.createOffer());const offer=await describe(p);
   if(closed||attempt!==epoch)return;
   const tag=session.key.slice(0,16);
   await api('signal',{...session,tag,description:offer});
   for(let i=0;i<28&&!closed&&attempt===epoch;i++){
    const {answer}=await api('answer',session);
    if(answer){await p.setRemoteDescription(answer);return}await pause(450);
   }
  }catch{/* The authenticated HTTP relay remains available. */}
 }
 async function answer(tag,description){
  if(!globalThis.RTCPeerConnection||closed)return;
  const epoch=++attempt;
  try{const p=create();await p.setRemoteDescription(description);await p.setLocalDescription(await p.createAnswer());
   const d=await describe(p);if(!closed&&attempt===epoch)await api('signal',{...session,tag,description:d});
  }catch{}
 }
 return {start,answer,get ready(){return channel?.readyState==='open'},close(){closed=true;attempt++;drop()},
  async deliver(packet){
   if(channel?.readyState!=='open')return false;
   return new Promise(resolve=>{
    function finish(ok){clearTimeout(timer);waiting=null;resolve(ok)}
    const timer=setTimeout(()=>{finish(false);drop()},350);waiting=finish;waiting.id=packet.packet;
    try{channel.send(JSON.stringify(packet))}catch{finish(false)}
   });
  }
 };
}
