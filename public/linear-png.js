import {unzlibSync} from './vendor/fflate.js';
export function pixels(buffer,w,h){
 const b=new Uint8Array(buffer),dv=new DataView(buffer),parts=[];let size=0;
 for(let p=8;p+12<=b.length;){const n=dv.getUint32(p);if(dv.getUint32(p+4)===0x49444154){parts.push(b.subarray(p+8,p+8+n));size+=n}p+=12+n}
 const packed=new Uint8Array(size);let j=0;for(const part of parts){packed.set(part,j);j+=part.length}
 const rows=unzlibSync(packed),pitch=w*6,out=new Uint16Array(w*h*3);
 if(rows.length!==(pitch+1)*h)throw Error('Invalid image dimensions');
 for(let y=0;y<h;y++){const start=y*(pitch+1)+1;if(rows[start-1]!==1)throw Error('Unexpected PNG filter');for(let x=6;x<pitch;x++)rows[start+x]+=rows[start+x-6];for(let x=0;x<pitch;x+=2)out[(y*pitch+x)/2]=rows[start+x]*256+rows[start+x+1]}
 return out.buffer;
}
