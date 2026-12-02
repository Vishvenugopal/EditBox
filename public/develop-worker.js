import {pixels} from './linear-png.js';
import {prepare,render} from './develop.js';
let source;
self.onmessage=({data})=>{
 try{
  if(data.png)data.rgb=pixels(data.png,data.width,data.height);
  if(data.rgb)source=prepare(new Uint16Array(data.rgb),data.width,data.height);
  const frame=render(source,data.settings);
  postMessage({...frame,version:data.version},[frame.pixels.buffer]);
 }catch(e){postMessage({error:String(e),version:data.version})}
};
