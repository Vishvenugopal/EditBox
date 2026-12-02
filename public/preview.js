const linearLevels = Uint16Array.from({length:256}, (_, i) => {
 const x=i/255;
 return Math.round(65535*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4));
});

export async function loadPreview(photo,signal){
 const response=await fetch(photo.src,{signal,cache:'force-cache'});
 if(!response.ok)throw Error('Preview unavailable');
 const bitmap=await createImageBitmap(await response.blob());
 try{
  signal.throwIfAborted();
  const surface=document.createElement('canvas');
  const scale=Math.min(1,480/Math.max(bitmap.width,bitmap.height));
  surface.width=Math.round(bitmap.width*scale);surface.height=Math.round(bitmap.height*scale);
  const ctx=surface.getContext('2d');ctx.drawImage(bitmap,0,0,surface.width,surface.height);
  const rgba=ctx.getImageData(0,0,surface.width,surface.height).data;
  const rgb=new Uint16Array(surface.width*surface.height*3);
  for(let i=0,j=0;i<rgba.length;i+=4){rgb[j++]=linearLevels[rgba[i]];rgb[j++]=linearLevels[rgba[i+1]];rgb[j++]=linearLevels[rgba[i+2]]}
  return {width:surface.width,height:surface.height,rgb:rgb.buffer};
 }finally{bitmap.close()}
}
