export const mixerColors=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'];
export const ranges={
 Exposure:[-50,50],Sharpening:[0,100],'Luminance noise reduction':[0,100],'Color noise reduction':[0,100],
 Grain:[0,100],'Grain size':[0,100],'Vignette feather':[0,100],'Crop zoom':[0,100],Straighten:[-45,45],
 'Aspect ratio':[0,5]
};
export const ratios=['Original','1:1','4:5','5:4','3:2','16:9'];
export function adjustments(groups){
 return [
  ['Light',['Exposure','Contrast','Highlights','Shadows','Whites','Blacks']],
  ['Color',['Warmth','Tint','Vibrance','Saturation']],
  groups.find(g=>g[0]==='Tone curve'),
  ['Color grading',['Shadows grading','Midtones grading','Highlights grading']],
  ['Color mixer',mixerColors.flatMap(c=>['Hue','Saturation','Luminance'].map(k=>c+' '+k.toLowerCase()))],
  ['Effects',['Texture','Clarity','Dehaze','Vignette','Vignette midpoint','Vignette feather','Grain','Grain size']],
  ['Detail',['Sharpening','Luminance noise reduction','Color noise reduction']],
  ['Optics & geometry',['Distortion','Vertical perspective','Horizontal perspective','Straighten','Crop zoom','Aspect ratio']]
 ];
}
