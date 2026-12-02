export const controls = [
  ['1','Previous photo','photo',-1], ['2','Next photo','photo',1],
  ['3','Undo','undo',1], ['4','Redo','redo',1],
  ['5','Lower rating','rate',-1], ['6','Raise rating','rate',1],
  ['A','Image','panel',0,'green'], ['B','Editing','panel',1,'yellow'],
  ['C','Presets','panel',2,'orange'], ['D','Compare original','before',1,'red'],
  ['E','Unassigned',null,0,'blue'], ['F','Apply preset','apply',1,'purple']
];
export const groups = [
  ['Light',['Exposure','Contrast','Highlights','Shadows']],
  ['Color',['Warmth','Tint','Saturation']],
  ['Tone curve',['Shadows curve','Midtones','Highlights curve']]
];
export const presets = [
  ['Original',{},'none'],
  ['Soft light',{Contrast:-15,Shadows:16,Highlights:-18},'contrast(.85) brightness(1.04)'],
  ['Golden hour',{Warmth:40,Saturation:12,Highlights:-10},'sepia(.26) saturate(1.15)'],
  ['Cool tones',{Warmth:-32,Contrast:9},'sepia(.17) hue-rotate(165deg)'],
  ['Matte film',{Contrast:-19,Shadows:23,Saturation:-16},'contrast(.8) saturate(.8)'],
  ['Deep contrast',{Contrast:35,Shadows:-15},'contrast(1.35)'],
  ['Monochrome',{Saturation:-100,Contrast:12},'grayscale(1) contrast(1.12)']
];
