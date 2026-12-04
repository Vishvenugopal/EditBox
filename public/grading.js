export const tones = ['Shadows','Midtones','Highlights'];
export const gradeKeys = tones.flatMap(t => [t+' X',t+' Y']);

export function gradingPanel(){
 return '<details class="sliderGroup" open><summary class="groupTitle">Color grading</summary><div class="grading">'+tones.map((tone,i)=>
  '<div class="gradeControl"><span>'+tone+'</span><button type="button" class="gradeDisc" data-grade="'+i+'" aria-label="'+tone+' color wheel" title="Drag to grade · Double-click to reset"><i></i></button><output></output></div>'
 ).join('')+'</div></details>';
}

export function gradePoint(x,y){
 const scale=100/Math.max(100,Math.hypot(x,y));
 return [Math.round(x*scale),Math.round(y*scale)];
}

// Convert a wheel offset to an additive RGB tint with zero weighted luminance.
function tint(x,y){
 const angle=Math.atan2(y,x);
 const strength=Math.min(1,Math.hypot(x,y)/100)*68;
 const rgb=[0,2*Math.PI/3,4*Math.PI/3].map(phase=>Math.cos(angle-phase)*strength);
 const luma=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 return rgb.map(v=>v-luma);
}

export function gradeLookup(values){
 if(!gradeKeys.some(k=>values[k]))return null;
 const tints=tones.map(t=>tint(values[t+' X']||0,values[t+' Y']||0));
 const table=new Float32Array(256*3);
 for(let i=0;i<256;i++){
  const position=i/255*2;
  const lo=position<1?0:1;
  let mix=position-lo;
  mix=mix*mix*(3-2*mix);
  for(let c=0;c<3;c++)table[i*3+c]=tints[lo][c]*(1-mix)+tints[lo+1][c]*mix;
 }
 return table;
}
