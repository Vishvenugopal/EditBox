const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
export async function relay(req,db){
 const url=new URL(req.url),op=url.pathname.slice(6);
 if(req.method!=='POST'||req.headers.get('origin')&&req.headers.get('origin')!==url.origin)return reply({error:'Request refused.'},403);
 let v;try{v=await req.json()}catch{return reply({error:'Invalid request.'},400)}
 const q=(s,...p)=>db.prepare(s).bind(...p),now=Date.now();
 if(op==='open'){
  await q('DELETE FROM rooms WHERE expires < ?',now).run();
  for(let i=0;i<4;i++){
   const code=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000),editor=token();
   const r=await q('INSERT OR IGNORE INTO rooms VALUES (?,?,NULL,?,0)',code,editor,now+6*3600000).run();
   if(r.meta.changes)return reply({code,key:editor});
  }
  return reply({error:'Try opening a session again.'},503);
 }
 if(!/^\d{6}$/.test(v.code))return reply({error:'Enter the six digits shown in the editor.'},400);
 const room=await q('SELECT * FROM rooms WHERE code=? AND expires>?',v.code,now).first();
 if(!room)return reply({error:'Session expired or code unrecognized. Check the editor.'},404);
 if(op==='join'){
  if(room.controller&&now-room.seen<12000)return reply({error:'A controller is already paired.'},409);
  const key=token(),r=await q('UPDATE rooms SET controller=?,seen=? WHERE code=? AND (controller IS NULL OR seen<?)',key,now,v.code,now-12000).run();
  return r.meta.changes?reply({key}):reply({error:'A controller is already paired.'},409);
 }
 if(!v.key||![room.editor,room.controller].includes(v.key))return reply({error:'Pair again to continue.'},403);
 const tag=room.controller?.slice(0,16);
 if(op==='signal'){
  const type=v.key===room.editor?'answer':'offer';
  if(!tag||v.tag!==tag||v.description?.type!==type||typeof v.description.sdp!=='string'||v.description.sdp.length>14000)return reply({error:'Invalid pairing signal.'},400);
  await q('INSERT OR REPLACE INTO events(code,packet,commands) VALUES(?,?,?)',v.code,'@'+type+':'+tag,JSON.stringify(v.description)).run();
  return reply({ok:true});
 }
 if(op==='answer'&&v.key===room.controller){
  const signal=await q('SELECT commands FROM events WHERE code=? AND packet=?',v.code,'@answer:'+tag).first();
  return reply({answer:signal?JSON.parse(signal.commands):null});
 }

 if(op==='read'&&v.key===room.editor){
  const result=await q('SELECT id,packet,commands FROM events WHERE code=? AND id>? ORDER BY id LIMIT 128',v.code,Number(v.after)||0).all();
  return reply({events:result.results,connected:!!room.controller&&now-room.seen<12000});
 }
 if(op==='close'&&v.key===room.editor){await q('DELETE FROM rooms WHERE code=?',v.code).run();return reply({ok:true})}
 if(v.key===room.controller&&op==='send'){
  if(!Array.isArray(v.commands)||v.commands.length>80||!v.commands.every(c=>Array.isArray(c)&&['panel','wheel','slide','undo','redo','before','reset','photo','rate','apply','vertical','absolute','preview','gradeX','gradeY','context','stars','copy','paste','navigate','newPreset'].includes(c[0])&&Number.isInteger(c[1])&&Math.abs(c[1])<=1000)||typeof v.packet!=='string'||v.packet.startsWith('@')||v.packet.length>60)return reply({error:'Invalid control input.'},400);
  await q('UPDATE rooms SET seen=? WHERE code=? AND controller=?',now,v.code,v.key).run();
  if(v.commands.length)await q('INSERT OR IGNORE INTO events(code,packet,commands) VALUES(?,?,?)',v.code,v.packet,JSON.stringify(v.commands)).run();
  return reply({ok:true});
 }
 return reply({error:'Unavailable action.'},403);
}
