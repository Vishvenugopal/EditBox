import {gradeLookup} from './grading.js';
import {mixerColors} from './adjustments.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gamma=new Float32Array(65536);
for(let i=0;i<gamma.length;i++){const x=i/65535;gamma[i]=255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)}
// Two separable moving averages make a constant-cost local reference at any radius.
function box(src,w,h,r){
 const tmp=new Float32Array(src.length),out=new Float32Array(src.length),size=2*r+1;
 for(let y=0;y<h;y++){let sum=0,base=y*w;for(let x=-r;x<=r;x++)sum+=src[base+clamp(x,0,w-1)];
  for(let x=0;x<w;x++){tmp[base+x]=sum/size;sum+=src[base+Math.min(w-1,x+r+1)]-src[base+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let sum=0;for(let y=-r;y<=r;y++)sum+=tmp[clamp(y,0,h-1)*w+x];
  for(let y=0;y<h;y++){out[y*w+x]=sum/size;sum+=tmp[Math.min(h-1,y+r+1)*w+x]-tmp[Math.max(0,y-r)*w+x]}}
 return out;
}
export function prepare(rgb,w,h){
 const l=new Float32Array(w*h),red=new Float32Array(w*h),blue=new Float32Array(w*h);
 for(let i=0,j=0;i<l.length;i++,j+=3){const r=gamma[rgb[j]],g=gamma[rgb[j+1]],b=gamma[rgb[j+2]];l[i]=.2126*r+.7152*g+.0722*b;red[i]=r-l[i];blue[i]=b-l[i]}
 return {rgb,w,h,l,fine:box(l,w,h,1),texture:box(l,w,h,3),broad:box(l,w,h,Math.max(5,Math.round(w/48))),red:box(red,w,h,1),blue:box(blue,w,h,1)};
}
const hueCenters=[0,30,60,120,180,240,275,315];
function mixerLookup(v){
 const weights=mixerColors.map(k=>[v[k+' hue']||0,v[k+' saturation']||0,v[k+' luminance']||0]);
 if(!weights.some(row=>row.some(Boolean)))return null;
 const table=new Float32Array(360*3);
 for(let h=0;h<360;h++){
  const upper=hueCenters.findIndex(c=>c>h),b=upper<0?0:upper,a=(b+7)%8,t=(h-hueCenters[a])/((b?hueCenters[b]:360)-hueCenters[a]);
  for(let j=0;j<3;j++)table[h*3+j]=weights[a][j]*(1-t)+weights[b][j]*t;
 }
 return table;
}
export function render(src,v){
 const {w,h,rgb,l,fine,texture,broad}=src,get=k=>v[k]||0;
 const exposure=2**(get('Exposure')/10),balance=get('Warmth')/300,tint=get('Tint')/400;
 const scales=[exposure*2**(balance+tint),exposure*2**(-tint),exposure*2**(-balance+tint)];
 const tone=new Float32Array(1025),contrast=1+get('Contrast')/105,haze=get('Dehaze')/100;
 for(let i=0;i<tone.length;i++){
  const x=i/1024;
  const delta=(get('Highlights')+get('Highlights curve'))*x*x*.58+
   (get('Shadows')+get('Shadows curve'))*(1-x)**3*.65+get('Whites')*x**4*.9+get('Blacks')*(1-x)**5*.8+get('Midtones')*16*x*x*(1-x)**2;
  tone[i]=(255*x-127.5)*contrast+127.5+delta-(255*x);
 }
 const mix=mixerLookup(v),grading=gradeLookup(v),sat=get('Saturation')/100,vibrance=get('Vibrance')/100;
 const clarity=get('Clarity')*.015,tex=get('Texture')*.018,sharp=get('Sharpening')*.024,nr=get('Luminance noise reduction')*.009,cn=get('Color noise reduction')*.009;
 const grain=get('Grain')*.38,grainScale=1+Math.floor(get('Grain size')/17),vign=get('Vignette')*.008,mid=.32+get('Vignette midpoint')*.003,feather=.52+get('Vignette feather')*.006;
 const ratios=[w/h,1,.8,1.25,1.5,16/9],aspect=ratios[get('Aspect ratio')]||w/h;
 const ow=Math.max(1,Math.min(w,Math.round(h*aspect))),oh=Math.max(1,Math.min(h,Math.round(w/aspect)));
 const geom=['Distortion','Straighten','Vertical perspective','Horizontal perspective','Crop zoom','Aspect ratio'].some(k=>get(k));
 const angle=get('Straighten')*Math.PI/180,cs=Math.cos(angle),sn=Math.sin(angle),zoom=1+get('Crop zoom')*.025;
 const fit=Math.min(1,w/(Math.abs(cs)*ow+Math.abs(sn)*oh),h/(Math.abs(sn)*ow+Math.abs(cs)*oh))/zoom;
 const distortion=get('Distortion')*.0018,pv=get('Vertical perspective')*.003,ph=get('Horizontal perspective')*.003;
 const out=new Uint8ClampedArray(ow*oh*4),lut=scales.map(s=>{const a=new Float32Array(65536);for(let i=0;i<65536;i++)a[i]=gamma[Math.min(65535,Math.round(i*s))];return a});
 for(let y=0,pos=0;y<oh;y++)for(let x=0;x<ow;x++,pos+=4){
  const u=(x+.5)/ow*2-1,vv=(y+.5)/oh*2-1,radius=u*u+vv*vv;
  let p=y*w+x;
  if(geom){const q=fit*(1+distortion*radius)/(1+pv*vv+ph*u),xx=u*ow*.5,yy=vv*oh*.5;
   const sx=Math.round((w-1)/2+(cs*xx+sn*yy)*q),sy=Math.round((h-1)/2+(-sn*xx+cs*yy)*q);
   if(sx<0||sy<0||sx>=w||sy>=h){out[pos+3]=255;continue}p=sy*w+sx}
  const j=p*3;let r=lut[0][rgb[j]],g=lut[1][rgb[j+1]],b=lut[2][rgb[j+2]],lum=.2126*r+.7152*g+.0722*b;
  if(cn){const dR=(src.red[p]-(r-lum))*cn,dB=(src.blue[p]-(b-lum))*cn;r+=dR;b+=dB;g-=(.2126*dR+.0722*dB)/.7152}
  let delta=tone[clamp(Math.round(lum*1024/255),0,1024)]+(l[p]-fine[p])*(sharp-nr)+(l[p]-texture[p])*tex+(l[p]-broad[p])*clarity;
  // A local airlight estimate reduces the bright veil and expands contrast.
  delta+=haze*((lum-182)*.38+(l[p]-broad[p])*.7);
  const max=Math.max(r,g,b),min=Math.min(r,g,b),chroma=max-min;
  let saturation=1+sat+vibrance*(1-Math.min(1,chroma/150))*.8+haze*.15;
  if(mix&&chroma>.001){
   const hue=(max===r?(g-b)/chroma:max===g?2+(b-r)/chroma:4+(r-g)/chroma)*60,hi=((Math.round(hue)%360+360)%360)*3;
   const shift=mix[hi]*.006,cos=Math.cos(shift),sin=Math.sin(shift),cr=r-lum,cb=b-lum;
   r=lum+cos*cr-sin*cb;b=lum+sin*cr+cos*cb;g=(lum-.2126*r-.0722*b)/.7152;
   saturation*=1+mix[hi+1]/100;delta+=mix[hi+2]*Math.min(1,chroma/65)*.5;
  }
  const gi=clamp(Math.round(lum+delta),0,255)*3;
  if(grain){let seed=Math.imul((x/grainScale)|0,374761393)+Math.imul((y/grainScale)|0,668265263);seed=Math.imul(seed^(seed>>>13),1274126177);delta+=grain*((seed>>>0)/4294967296-.5)}
  const edge=clamp((radius-mid)/feather,0,1),shade=1+vign*edge*edge*(3-2*edge);
  out[pos]=(lum+(r-lum)*saturation+delta+(grading?grading[gi]:0))*shade;
  out[pos+1]=(lum+(g-lum)*saturation+delta+(grading?grading[gi+1]:0))*shade;
  out[pos+2]=(lum+(b-lum)*saturation+delta+(grading?grading[gi+2]:0))*shade;
  out[pos+3]=255;
 }
 return {width:ow,height:oh,pixels:out};
}
