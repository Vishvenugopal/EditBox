export const controls = [
  ...Array.from({length:5},(_,i)=>[String(i+1), (i+1)+' stars','stars',i+1]),
  ['▲','Previous category / apply / page up','context',-1],
  ['▼','Next category / page down','context',1],
  ['+','New preset','newPreset',1], ['●','Copy settings','copy',1], ['■','Paste settings','paste',1],
  ['A','Previous photo','photo',-1,'blue'], ['B','Next photo','photo',1,'green'],
  ['C','Compare original','before',1,'yellow'], ['D','Undo','undo',1,'orange'], ['E','Redo','redo',1,'red'],
  ['‹','Previous panel','navigate',-1], ['›','Next panel','navigate',1]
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
