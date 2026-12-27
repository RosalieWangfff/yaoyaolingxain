// Six original repeating bands. Run with pnpm exec tsx scripts/draw-trial.ts.
// All coordinates, paths and palettes are defined here. No raster source files.
import { mkdirSync,writeFileSync } from 'node:fs'
const dir='public/studies'
mkdirSync(dir,{recursive:true})
const repeat=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const group=(t:string,content:string)=>'<g transform="'+t+'">'+content+'</g>'
const at=(x:number,y:number,content:string,scale=1,angle=0)=>group('translate('+x+' '+y+') rotate('+angle+') scale('+scale+')',content)
const path=(d:string,ink:string,w=5,fill='none')=>'<path d="'+d+'" stroke="'+ink+'" stroke-width="'+w+'" fill="'+fill+'"/>'
const dot=(x:number,y:number,r:number,c:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const ring=(r:number,c:string,w=4)=>'<circle r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
const mirror=(s:string)=>s+group('scale(-1 1)',s)
const radial=(n:number,s:string)=>repeat(n,i=>group('rotate('+360*i/n+')',s))
const rails=(a:string,b:string)=>[0,1].map(i=>group(i?'translate(0 480) scale(1 -1)':'scale(1)',
  path('M-4 8H964',a,10)+path('M-4 20H964',b,3)+path('M-4 41H964',a,4)+
  repeat(24,j=>at(20+40*j,30,path('M-12 0L0 -5L12 0L0 5Z',b,2)+dot(0,0,2,a))))).join('')
function save(id:string,art:string){
  writeFileSync(dir+'/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="960" viewBox="0 0 960 480" stroke-linejoin="round" stroke-linecap="round">'+art+'</svg>\n')
}
// Interrupted squared spirals alternate handedness around a lozenge.
{
  const gold='#e5b76f', jade='#70aca0', dark='#113939'
  const curl='M0 0H172V150H42V39H134V113H78V75H98'
  const spiral=path(curl,dark,30)+path(curl,gold,20)+path(curl,'#76512f',5)+dot(98,75,6,jade)
  const arm=at(21,-167,spiral)+path('M3 -104V-21H23M56 -5H175V-12',jade,7)+
    path('M20 -136H31M20 -112V-48M152 -125V-48H142',gold,4)
  const hub=radial(4,path('M0 -66L17 -37L0 -17L-17 -37Z',dark,5,gold)+path('M0 -52V-29',dark,4))+dot(0,0,12,jade)
  const unit=radial(2,mirror(arm))+hub
  const divider=radial(2,path('M0 -133L24 -80V-37L0 -10L-24 -37V-80Z',gold,6,dark)+path('M0 -97L9 -58L0 -36L-9 -58Z',jade,4,jade)+dot(0,-154,7,gold))
  save('thunder',rails(gold,jade)+repeat(2,i=>at(240+480*i,240,unit))+repeat(3,i=>at(480*i,240,divider)))
}
function cloud(c:string,b:string){
  return path('M-127 30C-41 27 -65 -58 -7 -61C42 -66 55 -9 26 3C10 12 -9 3 -5 -12C-1 -24 11 -24 16 -16C15 -37 -17 -42 -25 -17C-35 14 -2 36 31 24C66 11 63 -26 97 -19C117 -14 114 14 100 13C111 -2 84 -13 74 16C59 61 -2 72 -43 37C-72 14 -75 48 -127 30Z',c,3,c)+
   path('M-94 31C-49 21 -54 -47 -7 -49C23 -51 37 -22 26 -11M-39 2C-25 50 40 55 65 7',b,4)
}
{
  const rust='#d04420',ochre='#f4bc6a',ink='#ef8a4b'
  const wave='M0 275C149 305 162 78 314 82C492 87 450 393 660 396C805 399 811 245 960 275'
  const stream=path(wave,ink,25)+path(wave,rust,19)+path(wave,ochre,5)
  const plume=path('M-194 34C-86 66 -57 -28 -14 -91C-31 -32 -61 88 -194 34Z',rust,2,rust)+
    path('M-182 60Q-88 93 -41 15M-133 84Q-80 101 -38 47',ink,4)
  save('cloud',rails(ink,ochre)+stream+at(302,209,cloud(rust,ochre),1.35,-18)+at(684,255,cloud(ink,ochre),1.45,163)+
    at(444,310,plume,.92,19)+at(494,155,plume,.98,199)+at(95,155,cloud(ink,ochre),.68,-15)+
    at(867,342,cloud(rust,ochre),.76,166)+repeat(3,i=>at(i*480,240,ring(24,ochre)+ring(15,rust)+dot(0,0,6,ochre)))+
    repeat(3,i=>at(i*480,240,radial(8,path('M0 -30V-37',ochre,3)))))
}
function flower(){
  const red='#ac3029',peach='#e37f51',green='#096764',gold='#d7a047',night='#253f56'
  const petal=path('M0 -58C-22 -78 -59 -88 -50 -122Q-48 -142 -29 -142Q-20 -171 0 -179Q20 -171 29 -142Q48 -142 50 -122C59 -88 22 -78 0 -58Z',night,4,red)+
    path('M0 -72C-12 -99 -54 -115 -24 -128Q-15 -128 0 -158Q15 -128 24 -128C54 -115 12 -99 0 -72Z',gold,4,peach)+
    mirror(path('M0 -81Q-2 -117 -19 -118Q-8 -125 0 -140',red,4))+dot(0,-106,6,gold)
  const sepal=path('M0 -39Q-43 -58 -23 -93Q-4 -110 0 -125Q4 -110 23 -93Q43 -58 0 -39Z',night,4,green)+
    path('M0 -57Q-24 -82 0 -105Q24 -82 0 -57Z',gold,3)+dot(0,-80,6,gold)
  return group('rotate(22.5)',radial(8,path('M0 -81L-31 -135L0 -182L31 -135Z',green,5,green)+dot(0,-155,8,gold)))+
    radial(8,petal)+group('rotate(22.5)',radial(8,sepal))+dot(0,0,62,night)+ring(56,gold,5)+radial(12,dot(0,-45,6,peach))+
    dot(0,0,33,gold)+radial(8,dot(0,-20,7,red))+dot(0,0,11,green)
}
{
  const a='#16585b',b='#d7a047'
  const leaf=path('M0 0C-98 -22 -154 -110 -78 -134C-38 -147 -20 -112 -40 -97C-27 -143 -138 -96 -56 -68Q-31 -63 -28 -41Q-82 -71 -46 -23Z',a,4,a)+
    path('M-18 -13C-118 -53 -118 -122 -70 -124M-96 -48Q-143 -50 -160 -76Q-116 -75 -96 -48',b,5)
  save('peony',rails(a,b)+repeat(2,i=>at(240+480*i,240,flower()))+
    repeat(3,i=>at(i*480,240,radial(2,mirror(leaf))+dot(0,0,19,a)+dot(0,0,10,b))))
}
{
  const ink='#467d74',mist='#9dbdaf',pale='#d8e5d5'
  const petal=path('M0 0C-49 -32 -43 -97 0 -146C43 -97 49 -32 0 0Z',ink,5,pale)+mirror(path('M0 -10Q-23 -53 0 -119M0 -24Q-40 -79 0 -130',mist,3))
  const lotus=mirror(group('rotate(-69)',at(0,0,petal,.96))+group('rotate(-43)',at(0,0,petal,1.07))+
    group('rotate(-22)',at(0,0,petal,1.09)))+petal+
    mirror(path('M0 0Q-86 22 -147 -23Q-113 38 0 21Z',ink,4,mist)+path('M-16 9Q-61 18 -115 -5',ink,3))
  const vine=path('M0 0C128 -213 352 -213 480 0S832 213 960 0',ink,8)+
    path('M0 14C128 -199 352 -199 480 14S832 227 960 14',ink,3)
  const frond=path('M0 0C140 -3 161 -91 120 -111C73 -134 64 -83 95 -87C55 -81 40 -56 57 -44C10 -48 48 -16 0 0Z',ink,4,ink)+
    path('M12 -6Q132 -40 119 -88M48 -21L95 -74M93 -42L125 -56',mist,4)
  const border=path('M0 24H960M0 456H960',ink,3)+repeat(32,i=>at(i*30,6,path('M0 0Q15 31 30 0M0 468Q15 437 30 468',mist,3)))
  save('lotus',border+at(0,240,vine)+at(246,341,lotus,1.18)+at(714,139,lotus,1.18,180)+
    at(16,218,frond,.91,55)+at(944,262,frond,.91,235)+at(480,246,frond,.87,90)+at(480,234,frond,.87,270)+
    repeat(3,i=>at(480*i,246,dot(0,0,13,ink)+dot(0,0,6,pale))))
}
{
  const c='#113a7e',m='#356aab',p='#e4f3f5'
  // Elliptical scales along the tangent of a swept spine.
  const spine=(t:number)=>[254+643*t,242+103*Math.sin(t*Math.PI*2.15-.58)]
  const sections=Array.from({length:77},(_,i)=>spine(i/76))
  const body=sections.map(([x,y],i)=>{
    const [a,b]=spine(i/76+.001)
    const r=1-.96*(i/76)**3
    const scale=path('M-12 -46Q18 -37 19 -20Q17 0 -12 0Q18 4 19 20Q17 40 -12 46L-27 32V-32Z',c,3,m)+
      path('M-9 -38Q24 -20 -8 -6M-9 6Q24 20 -8 38',p,3)+dot(3,0,4,p)+
      path('M-9 -45L19 -69L8 -42Z',c,3,c)+path('M-6 42V54H9V42Z',c,3,p)
    return at(x,y,scale,r,Math.atan2(b,a)*180/Math.PI)
  }).reverse().join('')
  const leg=path('M0 0Q16 -51 71 -40L100 -99L119 -96L89 -15L33 -11L16 12Z',c,6,m)+
    path('M103 -92Q65 -115 55 -85M104 -96Q80 -154 53 -131M109 -94Q130 -159 96 -156M114 -94Q163 -135 165 -98',c,9)+
    path('M6 -6L31 -26L77 -28L100 -72',p,4)
  const tail=path('M871 270Q874 189 934 168Q910 198 915 220Q957 208 956 176Q961 247 888 271Q920 285 944 263Q927 310 871 270Z',c,4,m)
  const head=path('M273 183Q395 168 388 94Q364 127 313 111Q351 85 325 62Q292 117 227 103Q205 65 136 92L179 111Q193 163 273 183Z',c,5,m)+
    path('M204 125Q282 86 360 146L307 153L367 180L290 185L335 226L264 211L294 262L214 231Z',c,5,c)+
    path('M105 172L135 170L166 130L201 125L234 148L273 149L244 173L264 188L236 207L208 271L159 267L130 241L192 244Q224 222 184 192L127 210L101 200Z',c,6,p)+
    path('M114 170L145 164L161 178L140 190L103 190ZM161 136L240 133L196 151Z',c,4,c)+
    dot(190,160,15,c)+dot(185,156,5,p)+path('M146 203L153 223L162 196M188 244L167 211L168 245',c,4,p)+
    path('M120 184C39 153 112 65 135 114C70 58 2 217 79 236M144 246C47 219 96 364 202 329Q232 319 225 293M217 180Q240 165 273 165M212 187L241 192M211 195L226 205',c,5)+
    path('M204 247Q258 336 308 283Q271 296 244 243L271 252L237 214Z',c,4,m)
  const pearl=ring(30,c,6)+dot(0,0,19,m)+dot(-5,-5,6,p)+radial(7,path('M0 -36Q-19 -53 6 -64',c,4))
  const sea=repeat(12,i=>at(i*80,471,repeat(4,j=>path('M-40 0Q0 '+(-26-j*24)+' 40 0',j%2?m:c,3))))+
    path('M0 475H960M0 19H960M0 32H960',c,5)
  const beard=path('M113 199Q53 227 37 183T14 119M160 234Q163 287 100 269Q158 307 180 266M210 246Q217 287 198 292Q247 278 238 252',c,4)+
    path('M213 125Q261 87 308 93L268 87L288 62L249 87L213 86L234 98Z',c,4,p)
  save('dragon',sea+at(491,135,cloud(m,p),.79)+at(730,362,cloud(m,p),.86)+at(182,381,cloud(m,p),.65)+
    at(420,341,leg,.66,205)+at(683,168,leg,.67,27)+tail+body+at(370,306,leg,.92,-45)+at(616,189,leg,.74,153)+head+beard+at(51,296,pearl,.73))
}
{
  const a='#7e2033',b='#e6b450',s='#17766f',v='#f4dac2'
  const crest=path('M0 140C-34 61 -141 75 -169 10C-203 -57 -137 -115 -76 -82C-70 -184 70 -184 76 -82C137 -115 203 -57 169 10C141 75 34 61 0 140Z',a,9,b)+
    path('M0 111C-45 45 -136 55 -152 0C-169 -59 -112 -91 -60 -54C-66 -163 66 -163 60 -54C112 -91 169 -59 152 0C136 55 45 45 0 111Z',a,6,s)+
    mirror(path('M0 81C-42 13 -133 45 -132 -17C-130 -64 -69 -49 -81 -14Q-90 1 -103 -14C-96 19 -25 -2 -10 -40L0 -57',b,6)+
      path('M-9 59Q-54 20 -99 18Q-35 24 -12 -6',v,4))+
    at(0,-77,radial(6,path('M0 -3Q-31 -21 0 -37Q31 -21 0 -3Z',b,3,a))+dot(0,0,11,b))
  const tie=radial(4,path('M0 0Q-50 -41 0 -93Q50 -41 0 0Z',b,5,a)+path('M0 -18L-8 -48L0 -69L8 -48Z',b,2,b))+dot(0,0,14,s)
  const trellis=repeat(10,i=>at(i*96,0,path('M0 46L96 142M96 46L0 142M0 338L96 434M96 338L0 434',b,2)+
    at(48,94,ring(13,a,3)+dot(0,0,6,s))+at(48,386,ring(13,a,3)+dot(0,0,6,s))))
  const scroll=path('M0 0C-59 -140 -171 -84 -145 -24C-126 15 -85 -13 -103 -41C-83 -29 -82 -2 -114 12Q-62 34 -24 8',s,4)+
    path('M-25 -16Q-35 -90 -110 -81Q-57 -60 -58 -39Q-29 -29 -25 -16',a,3,s)+dot(-114,-37,8,b)
  save('ruyi',rails(a,b)+trellis+repeat(4,i=>at(120+i*240,148,crest,.61)+at(120+i*240,332,crest,.61,180))+
    repeat(5,i=>at(i*240,240,radial(2,at(0,0,scroll,.56))+at(0,0,tie,.38,45))))
}

