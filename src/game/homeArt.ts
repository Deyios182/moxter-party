// Original room and furniture. All coordinates are independent of screen pixels.
import type { HomeArtifactCatalogId } from '../types/social';

const ink = '#422039';
const wood = '#965038';
const cream = '#ffe6ac';
function picture(body: string, view = '0 0 160 140') {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" preserveAspectRatio="none" stroke="'+ink+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="4">'+body+'</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function box(x:number,y:number,w:number,h:number,r:number,c:string) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
}
function oval(x:number,y:number,w:number,h:number,c:string) {
  return `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`;
}
function path(d:string,c='none') { return '<path d="'+d+'" fill="'+c+'"/>'; }
function many(n:number,fn:(i:number)=>string) { return Array.from({length:n},(_,i)=>fn(i)).join(''); }
const sky = '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#30245e"/><stop offset="1" stop-color="#fd9ab3"/></linearGradient><radialGradient id="glow"><stop stop-color="#ffef87" stop-opacity=".72"/><stop offset="1" stop-color="#ffbc55" stop-opacity="0"/></radialGradient></defs>';
const windowArt = box(372,34,256,154,18,wood)+box(384,44,232,129,14,'url(#sky)')+
  '<g stroke="none">'+oval(553,83,23,23,cream)+oval(561,75,20,20,'#51407b')+
  many(14,i=>oval(392+(i*57)%210,53+(i*17)%48,2,2,cream))+'</g>'+
  path('M386 147L431 94 468 128 505 90 541 138 572 111 614 144V170H386Z','#664980')+
  path('M386 160Q440 125 506 148T614 143V172H386Z','#354965')+
  box(493,43,13,131,2,wood)+box(384,109,231,10,2,wood)+box(361,170,278,18,7,'#dd8756')+
  many(2,i=>'<g transform="translate('+(i?1000:0)+' 0) scale('+(i?-1:1)+' 1)">'+path('M349 30H444Q436 91 389 119L411 179Q368 169 338 184Z','#bf4161')+path('M377 37Q379 85 389 105M409 43L391 94M377 136L372 169')+box(352,112,44,13,5,'#fabc52')+'</g>');
const floor = many(7,i=>box(-4,197+i*45,1008,46,0,['#e19361','#db8057','#f0a66c'][i%3])+
  many(5,j=>path('M'+(40+j*240+(i%2)*98)+' '+(197+i*45)+'v45m15 -29q33 -4 78 0m-32 13h70')) );
const plant = path('M113 195Q42 168 58 130Q101 130 113 195Q84 115 117 95Q150 120 119 192Q148 132 177 134Q183 171 113 195','#54b297')+
  path('M83 187H150L138 234H96Z','#cc5364')+box(79,181,75,16,5,cream);
const shelf = box(685,126,135,12,4,wood)+many(5,i=>box(696+i*14,80+i%3*8,14,46-i%3*8,2,['#ea6365','#66c5af',cream][i%3]))+
  box(772,96,27,28,5,cream)+path('M799 100Q820 109 799 119');
const lamps = path('M0 12Q250 139 500 5Q750 139 1000 12')+many(20,i=>{
  const t=(i%10+.5)/10, x=i*50+25, y=12+258*t*(1-t);
  return '<g stroke="none">'+oval(x,y+9,29,29,'url(#glow)')+'</g>'+oval(x,y+9,6,9,i%3===1?'#ff917d':'#ffdf76');
});
export const attic = picture(sky+box(0,0,1000,220,0,'#e0a078')+
  '<g stroke="#bd795d" stroke-width="2">'+many(26,i=>path('M'+i*40+' 0v190'))+'</g>'+
  '<g stroke="#a55949" stroke-width="2">'+floor+'</g>'+
  box(0,183,1000,20,0,wood)+many(2,i=>box(i?956:0,0,44,213,2,wood))+
  path('M0 0H285L0 117ZM1000 0H715L1000 117Z',wood)+windowArt+shelf+plant+
  box(209,80,91,83,5,wood)+box(217,88,75,66,3,'#593957')+
  path('M255 94L263 113 286 115 268 128 274 147 255 135 236 147 242 128 223 115 246 113Z','#ffce59')+
  lamps+'<g stroke="none">'+oval(510,319,400,160,'url(#glow)')+'</g>', '0 0 1000 500');

const feet=box(23,108,14,25,4,wood)+box(123,108,14,25,4,wood);
const cushion=box(14,26,132,79,20,'#b83f65')+box(23,34,114,58,18,'#ed6a78')+
  path('M80 35V87M40 50l12 12m0 -12L40 62M105 50l12 12m0 -12l-12 12')+
  box(15,83,130,39,12,'#ba3757')+box(22,77,116,30,12,'#ff9c83')+
  box(5,64,24,53,10,'#e95468')+box(131,64,24,53,10,'#e95468');
const crown=path('M44 30L36 6 65 18 80 3 94 18 124 6 116 30Z','#ffc54e');
export const furniture: Record<HomeArtifactCatalogId,string> = {
  carnival_sofa: picture(feet+cushion+path('M31 51L60 45 66 75 35 80Z','#74d9bc')),
  golden_antler_throne: picture(feet+cushion+crown+path('M24 58Q2 42 11 11M11 36L27 21M136 58Q158 42 149 11M149 36L133 21','#ffc54e')),
  tattered_rug: picture(oval(80,70,77,62,'#bc3e5b')+oval(80,70,69,52,'#ffcb76')+oval(80,70,61,43,'#428f91')+path('M30 70L80 32 130 70 80 108Z','#fa9468')+path('M54 70L80 51 106 70 80 89Z',cream)),
  talking_fridge: picture(box(38,6,84,128,12,'#63b9b4')+box(43,12,73,45,7,'#b3ebd6')+path('M39 61H120M50 75V97M65 38Q79 54 95 38')+oval(66,30,4,5,ink)+oval(94,30,4,5,ink)),
  dimensional_tv: picture(feet+path('M49 8L80 40 114 5')+box(8,34,144,83,14,'#a25845')+box(18,43,98,63,15,'#6ad2cc')+oval(134,55,8,8,cream)+oval(134,87,8,8,cream)+path('M30 77L48 77 55 54 69 93 81 68 88 77H104')),
  portal_toilet: picture(box(25,9,51,79,10,'#cee7ef')+path('M30 72Q35 102 63 108L48 132H123L112 109Q140 96 141 72Z','#fff1e2')+oval(86,70,55,20,'#ebfaff')+oval(86,70,42,13,'#a043e2')+oval(86,70,24,7,'#43206b')),
  scrap_arcade: picture(path('M36 5H124V73L137 84V134H24V85L36 73Z','#a654ab')+box(29,6,102,21,5,'#ffc753')+box(46,33,68,39,7,'#342744')+path('M54 54h12l7 -12 11 22 9 -11h12','#73d5bc')+box(23,82,114,17,6,'#ef6a79')+path('M50 86V72')+oval(50,73,7,7,'#ff6862')+oval(104,87,8,4,cream)+box(65,108,30,17,2,ink)),
  pet_rubber_duck: picture(path('M63 68Q24 39 56 20Q98 0 111 42L145 54 108 66 96 78Q135 83 118 113Q49 151 17 81Q46 94 63 68Z','#ffd45a')+oval(87,38,5,6,ink)+path('M47 97Q81 121 88 93')),
  jam_trophy: picture(path('M42 28Q1 22 24 59L57 71M118 28Q159 22 136 59L103 71M80 82V115')+path('M36 14H124Q120 91 80 91Q40 91 36 14Z','#ffcb46')+box(38,112,84,22,5,wood)+oval(80,46,14,14,'#fb6981')),
};
