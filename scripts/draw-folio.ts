// Independent vector studies. Geometry is in 960 × 480 repeat units.
// Run pnpm exec tsx scripts/draw-folio.ts. The production atlas is read only.
import { mkdirSync,writeFileSync } from 'node:fs'
import { PATTERNS } from '../src/data/glaze-patterns'
import { paletteForStudy } from '../src/data/folio-colors'

const times=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const group=(t:string,s:string)=>'<g transform="'+t+'">'+s+'</g>'
const place=(x:number,y:number,s:string,k=1,a=0,sy=k)=>group('translate('+x+' '+y+') rotate('+a+') scale('+k+' '+sy+')',s)
const flip=(s:string)=>group('scale(-1 1)',s)
const pair=(s:string)=>s+flip(s)
const spin=(n:number,s:string,phase=0)=>times(n,i=>group('rotate('+(phase+360*i/n)+')',s))
const p=(d:string,c:string,w=4,f='none')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+f+'"/>'
const dot=(x:number,y:number,r:number,c:string)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const ring=(r:number,c:string,w=4)=>'<circle r="'+r+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>'
const oval=(x:number,y:number,rx:number,ry:number,c:string)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"/>'
const row=(n:number,s:string,y=240,k=1)=>times(n,i=>place((i+.5)*960/n,y,s,k))
const joints=(n:number,s:string,y=240,k=1)=>times(n+1,i=>place(i*960/n,y,s,k))
function paint(id:number){
  const [,a,b,c,d]=paletteForStudy(id)
  const stroke=(v:string,w=5,color=a)=>p(v,color,w)
  const shape=(v:string,f=b,w=4,color=a)=>p(v,color,w,f)
  const double=(v:string,w=16,ink=a,inside=b)=>p(v,ink,w)+p(v,inside,w*.46)
  const pearl=(r:number)=>dot(0,0,r,a)+dot(0,0,r*.71,b)+dot(0,0,r*.37,a)+dot(-r*.14,-r*.16,r*.12,d)
  const diamond=shape('M0 -27L22 0L0 27L-22 0Z',c,3)+dot(0,0,7,b)
  const bead=(n:number,r:number,size:number)=>spin(n,dot(0,-r,size,a)+dot(0,-r,size*.57,b))
  const key='M-74 59V-64H63V40H-33V-24H28V8H-2'
  const spiral=(color=a)=>stroke('M-72 0A72 72 0 1 1 60 32A56 56 0 1 1 -45 -5A39 39 0 1 1 26 11A22 22 0 1 1 -9 -9',9,color)
  const rail=(variant:number)=>{
    const detail=[
      times(24,i=>place(i*40+20,24,diamond,.42)),
      times(16,i=>place(i*60+30,23,double(key,23),.205)),
      times(32,i=>place(15+i*30,23,pearl(8))),
      times(24,i=>place(i*40,15,stroke('M0 0Q20 39 40 0M8 0Q20 23 32 0',3))),
      times(16,i=>place(60*i,23,stroke('M0 0Q15 -16 30 0T60 0',3)+dot(15,4,3,b)+dot(45,-4,3,b))),
    ][variant%5]
    const upper=stroke('M-1 5H961M-1 41H961',6)+stroke('M-1 13H961M-1 34H961',2,b)+detail
    return upper+place(0,480,upper,1,0,-1)
  }
  const brocade=(step=48)=>'<defs><pattern id="silk" width="'+step+'" height="'+step+'" patternUnits="userSpaceOnUse" viewBox="0 0 48 48">'+stroke('M0 0L48 48M0 48L48 0M0 12L12 0M36 48L48 36M0 36L12 48M36 0L48 12',2,b)+dot(24,24,6,a)+'</pattern></defs><rect width="960" y="45" height="390" opacity=".38" fill="url(#silk)"/>'
  const cloud=shape('M-153 45C-74 43 -80 -29 -30 -59C22 -92 78 -25 40 6C12 30 -18 3 -1 -15C7 -23 19 -16 16 -7C29 -17 11 -37 -6 -33C-49 -22 -28 42 23 37C65 33 63 -12 99 -18C133 -23 143 16 116 19C128 -5 97 -2 85 26C62 76 2 73 -33 45C-73 13 -71 75 -153 45Z',a,3)+
    stroke('M-113 47C-61 36 -64 -15 -26 -43C12 -72 58 -28 33 -7M-37 4C-35 34 9 63 47 43Q68 35 83 9',4,b)
  const scroll=shape('M-10 0C-52 -41 -150 -4 -125 -73C-111 -112 -65 -84 -84 -62Q-92 -55 -101 -66C-98 -27 -39 -38 -49 -81C-60 -141 61 -141 49 -81C40 -38 98 -27 101 -66Q87 -49 78 -70C70 -101 124 -101 129 -64C139 -9 47 -37 10 0L0 14Z',b,4)+
    pair(stroke('M0 -8Q11 -41 48 -35Q22 -48 30 -79Q33 -99 0 -108',4,c))+place(0,-72,diamond,.74)
  const eye=shape('M-42 0Q-4 -47 43 0Q0 48 -42 0Z',d,6)+ring(22,b,2)+pearl(17)+pair(stroke("M22 -10L32 -1L22 10",2,c))
  const hook='M-99 75H-43Q-8 75 -8 40V-49Q-8 -92 43 -92H87Q125 -92 125 -46V4H40V-36H71'
  const beast=pair(shape('M0 -32L44 -41L54 -105L93 -133H177V-24H125V-74H149V-52H157V-111H109L77 -86L68 -25L116 3H191L149 63H114V114H47L23 72L0 89Z',a,5)+
    stroke('M15 -16L60 -17L66 -92L99 -122H168V-37H139M122 24H160L132 45H75V88H100M28 54L54 100H91',6,b)+
    place(111,-7,double(key,18,b,c),.27)+place(86,65,double(key,19,b,c),.22)+stroke("M48 -23L74 -79L107 -110M119 18H170L140 52H112",2,c)+place(65,14,eye,1.13,-12)+shape('M18 67L35 137L55 67Z',d,3)+place(161,93,double(key,20),.34))+
    shape('M0 -101L25 -64L13 12L26 53L0 77L-26 53L-13 12L-25 -64Z',b,6)+stroke('M0 -75V46',8)+dot(0,23,7,d)
  const kui=shape('M-184 -12L-156 -66H-86L-135 -138L-32 -113L13 -61L-15 -38L55 -38L99 -101L169 -98L120 -54L177 29H109L52 4H-8L35 63L109 55L73 111L-11 99L-71 31L-128 47L-132 15H-165L-180 43L-192 41Z',a,4)+
    times(5,i=>place(-34+i*16,-26,stroke("M0 0L7 10L14 0",2,c)))+stroke("M-99 53L-88 94L-114 107M48 93L77 77L36 79M-38 -39L-73 -80L-61 -56",3,b)+place(-94,-33,eye,.88)+stroke('M-168 -15H-145V-41M-91 -106L-57 -97L-19 -59M-56 -10H69L107 -71H125M82 -14L113 7H144L123 -23M-45 14L2 78H73',7,b)+
    shape('M-103 38L-62 34L-55 105L-92 124L-130 106H-95Z',c,4)+dot(-53,-6,8,c)
  const foliate=(side:number)=>shape('M0 0C45 -92 138 -30 136 -99C135 -145 72 -136 86 -102C92 -89 111 -90 109 -106C122 -66 59 -64 36 -94Q44 -73 55 -62Q6 -81 10 -118C-23 -85 -11 -42 0 0Z',side?c:a,3)+
    stroke('M0 -5Q12 -53 77 -53Q125 -55 125 -104M12 -45L5 -85M34 -54L25 -74',4,side?a:d)
  const leaf=shape('M0 0Q-54 -36 -20 -84Q-6 -103 0 -145C45 -99 61 -47 0 0Z',c,3)+
    stroke('M-9 -29Q-33 -61 -7 -102M16 -42Q38 -78 6 -119M0 0Q17 -67 0 -133M6 -33L-19 -57M10 -53L28 -83M8 -72L-7 -91M9 -24L30 -52',3,d)
  const roundLeaf=shape('M0 0Q-76 -6 -58 -38Q-54 -50 -37 -44C-88 -115 -18 -135 0 -161C8 -125 77 -127 42 -60Q71 -66 60 -42Q56 -11 0 0Z',c,4)+
    stroke('M-7 -20Q-42 -54 -33 -99M9 -17Q41 -83 14 -117M0 -5V-118M0 -26L-39 -31M0 -54L-34 -83M0 -79L15 -105M0 -43L32 -58',3,d)
  const bud=pair(shape('M0 0C-42 -1 -67 -48 -28 -80Q-27 -49 0 -31Z',c,3))+shape('M0 -7Q-48 -63 0 -112Q48 -63 0 -7Z',b,3)+stroke('M0 -83V-25',3)+pair(stroke('M3 -23Q31 -54 3 -99M7 -35Q21 -58 6 -84M11 -17Q37 -32 28 -61',1.7,d))
  function bloom(kind:number,n=8){
    const petal=[
      'M0 -12C-48 -44 -70 -85 -38 -100Q-55 -137 -20 -130Q-2 -161 15 -130Q52 -144 39 -106C74 -92 46 -48 0 -12Z',
      'M0 -9Q-60 -96 -19 -125L0 -162L19 -125Q60 -96 0 -9Z',
      'M0 -16C-17 -57 -20 -142 3 -157Q20 -144 14 -107Q10 -37 0 -16Z',
      'M0 -18Q-80 -81 -37 -126Q-24 -125 0 -149Q24 -125 37 -126Q80 -81 0 -18Z',
      'M0 -31Q-56 -66 -39 -105L-27 -118Q-42 -134 -23 -143L0 -165L23 -143Q42 -134 27 -118L39 -105Q56 -66 0 -31Z'
    ][kind]
    const pet=(f:string)=>shape(petal,f,4)+stroke(kind===2?'M0 -44Q-9 -83 1 -135':'M0 -35Q-32 -78 0 -121Q32 -78 0 -35Z',3,f===d?b:d)+dot(0,-82,4,a)+pair(stroke(kind===2?'M3 -66Q9 -100 3 -127':'M5 -53Q30 -88 9 -109M7 -62Q18 -84 5 -98',1.7,f===d?b:a))+dot(0,-117,3,d)
    return spin(n,place(0,-15,pet(c),.97),180/n)+spin(n,pet(b))+
      spin(n,place(0,0,pet(d),.67),180/n)+dot(0,0,43,a)+bead(n*2,35,4)+dot(0,0,24,b)+spin(6,dot(0,-14,5,a))+dot(0,0,6,d)
  }
  const sprig=(kind:number)=>stroke('M-164 146Q-71 139 -22 19T112 -112M-72 104Q-118 6 -95 -61M-34 54Q77 20 139 69',8,a)+
    place(-74,100,leaf,.72,-63)+place(-110,28,leaf,.72,-36)+place(-89,-44,bud,.68,-27)+place(99,-101,bud,.58,31)+
    place(46,32,leaf,.9,76)+place(73,47,leaf,.8,139)+place(-34,85,leaf,.71,114)+place(9,-32,bloom(kind,kind===3?5:8),kind===3?.58:.71,22)
  const lot=pair(place(0,0,leaf,.96,-65)+place(0,0,leaf,1.08,-39)+place(0,0,leaf,1.16,-21))+
    shape('M0 -1C-52 -20 -44 -122 0 -171Q82 -42 0 -1Z',d)+stroke('M0 -11Q-25 -68 0 -143Q32 -67 0 -11Z',4)+
    pair(shape('M0 0Q-91 19 -148 -29Q-53 67 0 17Z',b))
  const scrollPair=pair(foliate(0))
  const smallFlower=spin(5,shape('M0 0Q-33 -22 0 -46Q33 -22 0 0Z',b,3))+pearl(11)
  const trefoil=pair(place(0,0,roundLeaf,.52,47))+place(0,0,leaf,.78)
  const loop=stroke('M-222 0C-222 -126 -19 -156 0 0C19 156 222 126 222 0S19 -156 0 0C-19 156 -222 126 -222 0Z',28)+
    stroke('M-222 0C-222 -126 -19 -156 0 0C19 156 222 126 222 0S19 -156 0 0C-19 156 -222 126 -222 0Z',9,b)
  function vine(kind:number,version:number){
    const n=[2,3,2,2,3,2,2,2,3,2,2][version],r=960/n
    const k=[.74,.53,.85,.61,.58,.72,.65,.58,.6,.72,.68][version]
    const stem=times(n,i=>place(i*r,240,stroke('M0 0C80 -180 160 -180 240 0S400 180 480 0',8)+stroke('M0 14C80 -166 160 -166 240 14S400 194 480 14',3,b),r/480,0,version%2?-1:1))
    const foliage=[foliate(0),roundLeaf,leaf,foliate(1)][version%4]
    const frame=spin(2,place(0,0,foliage,.93,version%2?-49:25)+place(0,0,leaf,.74,version%2?32:-33))
    return (version===6?brocade(): '')+stem+joints(n,frame,240,r/520)+times(n,i=>{
      const content=kind===1?place(0,90,lot):bloom(kind,kind===2?17:kind===3?6:8)
      return place((i+.5)*r,240+(i%2?1:-1)*[26,0,0,45,29,0,23,0,24,0,0][version],content,k,kind===1?180*(i%2):i*24+version*9)
    })+times(n,i=>place((i+.25)*r,version%2?101:379,version%3===0?smallFlower:place(0,0,bud,.76,60),.72))
  }
  function dragon(coil:boolean,variant=0){
    const head=shape('M-33 -29L-12 -54Q15 -51 34 -27L66 -31L43 -9L68 -3L32 8L43 24L13 21L-7 49L-51 48L-64 31L-18 34L-5 18L-25 6L-68 17L-80 3L-73 -17L-44 -14Z',d,4)+
      pair(place(2,-34,stroke('M0 0Q22 -10 24 -46L31 -29L54 -43L30 -14L39 -17L16 -2',5)))+
      shape('M-46 -29L-18 -43L14 -35L-14 -30Z',a)+dot(-19,-19,10,a)+dot(-21,-21,4,d)+dot(-67,-8,4,a)+
      stroke('M-62 7Q-147 -19 -87 -61Q-112 -39 -91 -26M-44 39Q-106 35 -85 77T-13 62M14 -17L37 -10M9 -8L32 2M3 1L19 12',3)+
      shape('M-9 25Q10 62 47 50Q11 87 -18 42Z',c,3)+shape('M-53 15L-47 25L-42 12Z',d,2)
    const limb=shape('M-2 -14Q28 -62 72 -29L106 -73L117 -68L81 -8L32 -11L4 16Z',b)+
      stroke('M105 -68Q59 -81 76 -101M105 -68Q89 -110 115 -114M111 -68Q143 -108 145 -82M111 -67Q142 -71 145 -54',7)+
      stroke('M1 -3L31 -28L75 -20L102 -54',3,d)
    const scale=shape('M-12 -37L12 -54L3 -37Q28 -28 16 -14Q28 0 16 13Q24 27 10 34L6 41H-9L-18 5Z',c,3)+
      stroke('M-1 -32Q20 -23 3 -15Q14 -3 1 8Q19 18 -2 28M-6 34H7',3,d)
    const pos=(t:number)=>{
      const theta=4.18-t*(variant?5.55:5.05)
      return coil?[Math.cos(theta)*124,Math.sin(theta)*122]:
        [-270+611*t,Math.sin(t*6.4-.6)*(variant?74:95)]
    }
    const scaly=Array.from({length:59},(_,i)=>{
      const t=i/58,[x,y]=pos(t),[xx,yy]=pos(t+.001)
      return place(x,y,scale,1.11-t**3,Math.atan2(yy-y,xx-x)*180/Math.PI)
    }).reverse().join('')
    if(coil)return scaly+place(-70,-103,head,1.06,-23)+place(98,-56,limb,.45,-120)+place(-130,13,limb,.5,38)+place(0,0,pearl(21))
    return place(-117,84,limb,.82,197)+place(176,-86,limb,.73,7)+scaly+place(-180,30,limb,.82,-54)+place(90,-21,limb,.65,127)+place(-281,-65,head,1.27,-9)+place(-379,35,ring(26,a)+pearl(13)+spin(8,stroke('M0 -32Q-9 -44 7 -49',3)))
  }
  const feather=shape('M0 0C-64 -35 -12 -110 0 -177C10 -103 44 -29 0 0Z',b,4)+stroke('M-7 -16Q-29 -71 -4 -135M7 -22Q24 -74 3 -121M0 0L0 -146M0 -27L-19 -52M0 -58L11 -83M0 -81L-9 -110',3,a)
  function bird(phoenix:boolean){
    const wing=times(7,i=>place(0,0,feather,.79+i*.051,4+i*9))+
      shape('M-17 10Q-38 -86 92 -71Q57 -43 34 -4Z',c)+times(4,i=>place(2+14*i,-29-i*6,stroke('M-12 0Q0 24 9 -2',4,d)))
    const tail=times(3,i=>place(0,-i*8,shape('M0 0C130 -82 208 129 292 -2Q336 -80 237 -92Q268 -113 297 -90C362 -32 321 101 216 99C108 94 106 -18 0 13Z',i===1?b:c,4)+stroke('M18 1C124 -49 226 173 312 8',3,d),1-i*.12,i*17-16))
    return (phoenix?place(79,11,tail,.81):place(84,3,feather,.65,106))+
      stroke('M31 52L15 93L-27 117M15 93L5 124M59 47L71 92L42 113M71 92L84 115',5)+
      shape('M-190 -66L-153 -92Q-128 -125 -97 -96C-80 -70 -114 -22 -63 -16Q23 -56 139 12Q29 84 -42 52Q-137 29 -121 -52Q-119 -73 -146 -76Z',c)+
      stroke('M-129 -83C-95 -91 -160 8 -38 28Q35 54 91 14',6,d)+dot(-136,-88,6,a)+
      (phoenix?stroke('M-149 -92Q-210 -151 -128 -148T-59 -173M-133 -95Q-120 -132 -67 -128T-18 -151',4):'')+
      place(-18,2,wing,phoenix?.9:1.09,phoenix?1:-35)+place(30,10,wing,.63,54)
  }
  const horse=shape('M-129 -72L-122 -110L-106 -97L-94 -117L-86 -98Q-43 -86 -21 -22Q35 -26 76 -37Q110 -48 136 -17L149 8L198 39L252 26L259 36L195 61L120 36L162 97L145 130H129L143 100L75 52L56 16Q-5 42 -52 21L-116 52L-151 25L-172 42L-186 34L-149 5L-113 27L-86 0L-60 -20L-94 -72L-143 -29L-167 -37L-165 -54Z',a,4)+
    shape('M107 -29Q142 -89 222 -80Q191 -52 172 -63Q213 -45 219 -68Q212 -27 157 -44Q128 -49 116 -16Z',a,3)+
    times(7,i=>place(-81+i*9,-91+i*8,shape('M0 0L39 -5L12 13Z',a,2)))+
    stroke('M-157 -56L-147 -32M-88 -78Q-50 -41 -59 -8L-9 11M-6 -15Q51 14 84 -19M104 -12Q88 13 123 28L175 44M-130 -70L-115 -56L-77 -83M-101 -65Q-46 -74 -25 -18M-72 -31Q-38 12 19 3M87 -16Q70 2 108 20M-147 -51L-143 -44',4,c)+dot(-122,-74,5,c)
  const rider=dot(-7,-138,21,a)+dot(5,-157,8,a)+stroke('M-26 -143L5 -151M-16 -136L-10 -137',3,c)+shape('M-32 -89L-23 -115L8 -121L37 -64L3 -28L-45 1L-58 -10L-23 -55Z',a)+
    stroke('M-7 -100L-48 -84L-97 -122M0 -111L-11 -143L-90 -120',10)+stroke('M-121 -178Q-56 -135 -111 -68L-132 -121ZM-162 -122L-23 -122',4)+
    shape('M-171 -121L-146 -129V-113Z',a)+stroke('M-12 -102L5 -68L-28 -32M-24 -133H-7',4,d)
  const doe=shape('M-82 -62L-51 -89L-39 -86L-17 -32L45 -27L84 -39L73 -9L101 20L139 34L138 43L88 32L53 9L34 42L73 60L68 69L12 51L25 10L-19 3L-61 26L-92 15L-109 25L-111 14L-86 1L-60 9L-31 -16L-51 -59Z',a)+
    stroke('M-52 -79Q-5 -114 -20 -131M-22 -112L4 -117M-42 -93L-41 -127',5)+dot(-55,-72,4,d)+times(5,i=>dot(i*9,-15+5*(i%2),3,d))
  const hill=shape('M-176 32L-71 -32L-42 -13L26 -88L61 -46L79 -62L173 32Z',c,3)+stroke('M-119 16L-69 -18L-40 14L26 -71L-2 14L55 -19L78 -45L120 10',3,d)
  const hunter=place(0,0,horse+rider,.93)
  const va=shape('M-38 -43L38 -43Q2 -14 46 14Q80 47 36 94L42 110H-42L-36 94Q-80 47 -46 14Q-2 -14 -38 -43Z',d,5)+stroke('M-39 -38H39M-51 23H51M-52 68H52M-36 96H36',5)+place(0,46,diamond,.68)
  const vase=place(0,-26,place(0,-61,smallFlower)+pair(place(28,-16,leaf,.56,35)+place(2,-11,leaf,.51,12)))+va
  const pot=shape('M-81 1H81L54 47L56 59H-56L-54 47Z',b)+stroke('M-71 11H71M-52 44H52',3)+place(0,-6,trefoil,.95)+place(0,-101,smallFlower,1.1)
  const shou=ring(99,a,6)+ring(89,b,3)+stroke('M0 -80V-31M-39 -64H39M-58 -44H58M-73 -24H69L58 -10M-48 -26V3H-74M-43 -7H31M-31 -6V14M-65 13H70M-54 29H-9V56H-54ZM3 31H59M36 19V68H18M9 46L18 55',9)
  const immortal=place(0,-86,ring(66,a,3)+dot(0,0,33,a)+pair(place(12,-27,shape('M0 0Q19 -38 61 -27L41 -12L54 -7L15 2Z',b)))+stroke('M-22 -5L-8 -2M22 -5L8 -2M-6 14H6',4,c))+
    shape('M-26 -57L0 -36L22 -57Q48 -62 69 -17L121 -34L143 61L71 54L20 90L105 104L-121 107L-58 48L-144 30L-106 -42L-48 -14Z',b)+
    stroke('M-15 -44L24 6L-18 64M27 -43L-20 21L30 61M-30 -16Q-57 57 -111 12M46 -28Q63 61 116 23M-57 87L0 65L39 86',7)+
    place(114,-38,smallFlower,.65)+place(0,142,cloud,.67)
  const face=oval(0,-37,23,16,a)+dot(0,-53,13,a)+pair(shape('M0 -27Q-11 -28 -25 -34L-22 -15Q-34 -18 -26 3L-19 4Q-9 26 0 23',d,2))+stroke('M-19 -13Q-13 -17 -7 -13M7 -13Q13 -17 19 -13M-16 -9L-9 -8M9 -8L16 -9M0 -9L-2 3H1M-5 11H5',2)+dot(0,-18,2,b)+pair(stroke('M0 -34Q7 -50 17 -36M0 -38Q9 -54 19 -39M0 -32Q15 -40 20 -29',1.8,b)+place(23,-22,smallFlower,.14))
  const halo=ring(74,a,3)+ring(64,b,7)+bead(36,70,2)+spin(16,place(0,-73,bud,.21))
  const seated=place(0,-56,halo)+pair(shape('M0 -40Q-49 -43 -55 4L-73 60Q-137 98 -66 108H0',c)+stroke('M-44 19Q-35 64 -84 87L-6 89M-56 41Q-39 79 -79 79M-28 54Q-57 76 -8 79',3,d))+
    shape('M-30 -32Q-3 5 37 -31L14 52H-26Z',b)+stroke('M-33 -17Q-15 24 27 -3M-32 -7Q-9 39 25 7',3,d)+place(0,-56,face,1.12)+
    pair(shape('M-41 6Q-72 68 0 63L0 47Q-44 50 -41 6Z',d,3))+place(0,139,lot,.45,0,.19)+
    (id===75?shape('M-38 54Q-72 60 -70 5L-76 -28Q-65 -49 -61 -18L-52 -24L-55 3L-40 24Z',d,3):'')
  function flying(n:number){
    const stream='M-129 -14C-44 -167 134 101 296 -112S351 106 510 -59'
    const robe=shape('M-3 12C133 -113 147 114 336 8Q303 55 259 53L283 59Q188 96 128 52Q47 6 21 61Z',c)+
      stroke('M20 12Q67 -28 144 23T284 35M32 21Q70 -9 127 26T229 57',5,d)+stroke('M12 14Q78 -7 123 17T258 52M84 26Q173 92 273 46',2,a)+times(8,i=>dot(129+i*16,39+22*Math.sin(i*.42),3,d))+place(80,8,smallFlower,.4)
    return place(-85,5,place(0,0,double(stream,11),.83,0,[.65,-.8,.9,.53,-.59][n])+place(0,0,robe,1,[-6,-15,9,-6,12][n])+
      place(-77,-56,ring(44,b,3)+face,1,[35,-27,-12,0,-35][n])+
      shape('M-74 -31Q-41 -53 -25 -15L23 4L16 55Q-21 73 -66 9Z',b)+stroke('M-58 -10Q-24 -19 -28 -28M-47 8Q-13 14 -13 -3M-52 -20Q-31 26 12 22M-46 12Q-18 41 7 37',4,d)+
      place(-58,-23,shape('M0 0Q-44 5 -65 -11L-107 -9Q-123 -27 -90 -23L-59 -25Q-26 -18 -10 -20Z',d,3),1,[32,-24,8,16,-19][n])+
      place(-51,-14,shape('M-6 0Q-30 42 -80 33L-96 38Q-122 26 -92 23Q-46 30 -29 -6Z',d,3),1,[-10,20,5,-20,44][n])+
      double('M-143 24C-59 91 63 -133 161 -48S302 99 385 32',10,a,d),.88,[6,-9,4,14,-18][n])
  }
  const center=(s:string,k=1,angle=0)=>place(480,240,s,k,angle)
  const med=(s:string)=>ring(183,a,6)+ring(161,b,3)+bead(48,173,5)+s
  const ends=(s:string,k=.85)=>joints(1,s,240,k)
  const flank=(s:string,k=1,dist=314)=>center(pair(place(dist,0,s,k)))
  const hooks=(n:number,s:string,k:number)=>row(n,spin(2,place(0,-81,s,1)),240,k)
  const sky=place(110,119,cloud,.6)+place(851,355,cloud,.59)
  const waves=(n:number)=>times(n,i=>place(960*i/n,240,double('M0 0C80 -152 160 -152 240 0S400 152 480 0',13),2/n))
  const knot=spin(4,stroke('M0 0V-82H80',22)+stroke('M0 0V-82H80',5,d))
  const floret=(k:number,n:number)=>center(med(place(0,0,bloom(k,n),.83)))+flank(spin(4,place(0,-11,trefoil,.91),45))
  const dance=(n:number)=>sky+center(n===3?flip(flying(n)):flying(n))+place(154,301,trefoil,.65,35)+place(768,119,smallFlower,.79)
  // Mirror layouts: work outward from the boss, then the four axes.
  const crest=pair(shape('M0 0Q-36 -32 -18 -55L0 -78L0 0',c,3)+stroke('M0 -5Q-20 -29 -6 -56',2,d))
  const mountains=spin(4,place(0,-80,double('M-48 -42L-48 24H48V-42M0 24V-65',13))+
    place(46,-46,crest,.78,45)+place(103,-103,spin(4,place(0,0,leaf,.18))))
  const square=spin(4,stroke('M-76 -76H76M-67 -67H67M0 -76V-118M-22 -118H22M45 -93H68V-118M90 -65L119 -89L99 -108',5)+dot(36,-87,6,b))
  const bronzeBird=shape('M-182 -21Q-158 -93 -95 -68L-114 -105L-56 -92L-17 -54L-44 -22L116 -43Q190 -62 161 -132Q226 -86 165 -22L99 35L151 36L123 73L25 53Q-88 87 -105 -13Q-136 -36 -182 -21Z',a)+
    place(-101,-43,eye,.72)+stroke('M-165 -39Q-149 -60 -132 -54M-90 -10Q-56 75 88 13L153 -21M-70 -71L-41 -54L-54 -43M-30 54V105H24L-10 89V58M-103 -102Q-167 -166 -181 -96Q-177 -77 -150 -87',8,b)+
    times(6,i=>place(-54+i*27,-5-i*2,stroke('M0 0L19 21L29 1',4,c)))+place(138,-100,spiral(),.42)
  const bunch=times(4,j=>times(4-j,i=>place(40*(i-(3-j)/2),j*33,ring(22,a,2)+dot(0,0,20,b)+stroke('M-12 7Q1 25 14 4',2.5,a)+dot(-7,-6,5,d))))
  const grape=pair(stroke('M0 0C43 -149 135 -42 119 -101S50 -87 92 -85',5)+place(27,-31,roundLeaf,.75,72))+bunch
  const fish=shape('M-156 1Q-78 -75 56 -23L93 -8Q122 -43 157 -46L131 2L160 43Q126 44 90 11C19 8 -74 93 -156 1Z',d,4)+
    shape('M-59 -36Q-43 -77 51 -39L26 -30Z',c,3)+shape('M-60 18L-12 62L-23 24Z',c,3)+
    stroke('M-102 -28Q-73 3 -106 33M-97 -30Q-62 -1 -100 35M-156 2L-130 5M99 -4L144 -35M100 4L145 34M103 0L126 2',3)+dot(-119,-5,9,a)+dot(-122,-7,3,d)+
    times(7,i=>times(i<4?4:3,j=>place(-75+i*21,-19+j*13,stroke('M0 -5Q24 1 0 9',2,b),1-i*.049)))
  const swell=times(6,j=>stroke('M0 '+(j*9)+'q60 -65 120 0t120 0',2.5,j%2?a:b))
  const tide=times(4,i=>place(i*240,0,swell))
  const breaker=shape('M-226 86C-37 58 -114 -173 55 -141Q118 -132 121 -67Q98 -105 73 -88Q129 -36 61 2Q79 -60 35 -44C-29 -21 -11 109 -226 86Z',c)+
    times(7,i=>stroke('M-173 '+(78-i*2)+'C-30 '+(50+i*6)+' '+(-69+i*9)+' '+(-130+i*13)+' 44 '+(-125+i*11),3,d))+
    times(6,i=>dot(117+i*14,-95+4*i*i,8-i*.76,a))
  const wingPair=pair(shape('M0 5C-36 -68 -168 -154 -145 -48Q-129 -4 -70 12Q-140 88 -76 105Q-46 116 -23 67L-31 123L-10 101Z',b,5)+
    shape('M-15 3Q-120 -12 -126 -81Q-39 -55 -15 3Z',d,3)+
    shape('M-14 17Q-76 -1 -101 70Q-59 104 -14 17Z',c,3)+
    times(5,i=>stroke('M-12 9Q-66 '+(-24+i*10)+' '+(-55-i*15)+' '+(-61+i*9),2))+
    times(5,i=>dot(-101+i*15,56+15*Math.sin(i*.9),5,d))+place(-58,35,pearl(14))+
    stroke('M-3 -25Q-41 -81 -16 -87',3))+oval(0,12,10,58,a)+dot(0,-37,10,a)
  const bat=pair(shape('M0 -9L-14 -26L-17 -4Q-47 -61 -87 -42Q-63 -26 -76 11Q-43 -5 -31 38Q-11 22 0 57Z',b,3)+
    stroke('M-6 29Q-17 -1 -46 -12M-36 24L-47 -13L-62 2',3,d)+dot(-6,1,3,a))+oval(0,15,7,14,a)+stroke('M0 5V24',2,d)
  const motifs:Record<number,()=>string>={
    1:()=>row(2,kui,240,1.12)+joints(2,diamond),
    2:()=>row(3,ring(125,a,9)+bead(20,110,6)+spiral())+joints(3,spin(2,place(0,-124,double(key),.49))),
    3:()=>hooks(3,double(hook,33),.97),
    4:()=>row(2,pair(place(106,0,double(hook,28)+place(60,-46,eye,.84),.97)))+joints(2,diamond),
    5:()=>hooks(3,double('M-140 54H-43V8H12V-81H124V-19H68',26),1),
    6:()=>brocade(60)+row(3,spin(4,place(41,-64,double(key,19),.8),45)),
    7:()=>hooks(4,double(key,26),1.11),
    8:()=>row(2,beast,240,1.13)+joints(2,spiral(),240,.43),
    9:()=>row(2,med(spin(4,place(0,-92,bloom(3,5),.35),45)+spin(4,place(0,0,leaf,.88))+smallFlower)),
    10:()=>center(med(place(0,0,bloom(0),.82)))+flank(spin(3,place(0,-87,smallFlower)+place(0,-15,roundLeaf,.51,49))),
    11:()=>row(2,stroke('M-164 -164H164V164H-164Z',6)+spin(4,place(-153,-153,trefoil,.71,135))+place(0,0,bloom(0),.68)),
    12:()=>center(ring(187,a)+place(0,7,dragon(true),.85),.98)+flank(cloud,.9),
    13:()=>row(2,sprig(0))+joints(2,smallFlower),
    14:()=>center(sprig(3),1.13)+flank(sprig(3),.72),
    15:()=>row(2,med(place(0,36,pot,1.1))),
    16:()=>center(dragon(true,1),.94,-73)+flank(spin(2,place(0,-76,cloud,.84))),
    17:()=>vine(0,0),18:()=>vine(1,1),19:()=>vine(2,2),20:()=>vine(2,3),
    21:()=>center(dragon(false))+sky,
    22:()=>center(flip(dragon(false,1)))+ends(diamond),
    23:()=>row(3,cloud,157)+joints(3,cloud,321),
    24:()=>brocade()+row(4,knot+stroke("M-120 -82H120M-120 82H120",9))+joints(4,spin(2,place(0,-132,double(key),.56))),
    25:()=>brocade(60)+center(bird(true),1,-4)+sky,
    26:()=>place(263,258,bird(true),.84)+place(744,235,sprig(0),.92),
    27:()=>row(2,vase,255,1.17)+joints(2,spin(2,scrollPair)),
    28:()=>row(2,loop+place(0,0,loop,.77,90)+smallFlower)+joints(2,diamond),
    29:()=>vine(0,4),30:()=>vine(0,5),31:()=>vine(0,7),
    32:()=>row(3,place(0,51,scroll,1.1)+place(0,-25,smallFlower,.79))+joints(3,spin(2,trefoil,.1),240,.94),
    33:()=>vine(3,6),
    34:()=>row(4,spin(2,place(0,-76,double(key,17),.95,45)))+joints(4,diamond),
    35:()=>hooks(5,double(key,21)+place(0,85,stroke('M-71 0H67',7)),.98),
    36:()=>row(3,kui,148,.63)+joints(3,flip(kui),325,.63),
    37:()=>row(4,ring(128,a,11)+ring(113,b)+place(0,0,double(hook,25),.74)),
    38:()=>hooks(4,double(key,13)+stroke('M-91 70V-78H79V54',3),1.06),
    39:()=>hooks(4,double(hook,14)+dot(38,-42,12,c),.92),
    40:()=>row(3,spin(4,place(67,-70,double(key,25),.79))+diamond),
    41:()=>row(4,spin(2,place(0,-77,double('M-120 0L-54 -76L39 20L72 -14L40 -43L20 -18M42 72L120 0',18)))),
    42:()=>row(4,spin(2,place(46,0,double(hook,21),.67,90,1.29))),
    43:()=>row(2,spin(2,place(0,-62,kui,.81,12))+pearl(26)),
    44:()=>center(shou,1.61)+flank(spin(2,place(0,-96,cloud))),
    45:()=>row(2,spin(4,place(0,-34,scroll,.77,0,.94),45)+smallFlower),
    46:()=>row(2,med(spin(4,place(0,-51,scroll,.53,0,.79))+place(0,0,bloom(3),.32))),
    47:()=>flank(dragon(false),.43,277)+center(shou,.93)+center(spin(2,place(0,-149,cloud,.58))),
    48:()=>row(3,cloud,123,.77)+joints(3,flip(cloud))+row(3,cloud,354,.77),
    49:()=>row(2,spin(4,place(0,-49,scroll,.64),45)+diamond),
    50:()=>hooks(4,double(key,20)+place(0,81,diamond,.5),.89)+joints(4,pearl(14)),
    51:()=>vine(0,8),52:()=>vine(1,9),
    53:()=>place(361,269,bird(true),1.05)+place(796,144,cloud,.84),
    54:()=>row(2,spin(2,place(0,-75,cloud,1.24,-8))),
    55:()=>waves(2)+row(2,place(0,0,cloud,1.21,-30)),
    56:()=>row(4,cloud,151,.72)+joints(4,cloud,323,.72)+row(4,diamond,336,.54),
    57:()=>center(pair(times(7,i=>place(0,20,feather,1.85-i*.1,73-i*8)))+place(0,63,bird(false),.72))+ends(spiral()),
    58:()=>place(637,264,hunter,1.02)+place(216,302,doe)+place(266,116,cloud,.68),
    59:()=>row(3,hill,369,.84)+place(221,220,doe,.68)+place(497,209,hunter,.62)+place(783,206,horse,.62)+sky,
    60:()=>place(295,242,immortal)+place(670,261,kui,.87)+place(739,114,cloud,.7),
    61:()=>row(2,place(0,-21,immortal,.87)+pair(place(141,35,cloud,.46,-57))),
    62:()=>row(2,horse,244,.97)+joints(2,cloud,107,.59),
    63:()=>row(2,bird(false),254,.95)+joints(2,cloud,125,.58),
    64:()=>center(dragon(false,1),.93)+sky,
    65:()=>waves(2)+row(2,spin(2,place(0,-32,foliate(0),1.25)))+joints(2,smallFlower),
    66:()=>floret(4,8),
    67:()=>waves(2)+row(2,bead(24,127,10)+place(0,0,bloom(4,6),.59))+joints(2,spin(2,scrollPair)),
    68:()=>row(2,bloom(4,9),240,.95)+joints(2,diamond),
    69:()=>row(3,spin(6,place(0,-86,bud,.53))+place(0,0,bloom(4,12),.59))+joints(3,diamond),
    70:()=>row(2,med(place(0,0,bloom(4,6),.81)))+joints(2,spin(2,place(0,-135,smallFlower))),
    71:()=>waves(3)+row(3,spin(2,place(0,0,leaf,1.1,41))+smallFlower),
    72:()=>waves(2)+row(2,spin(4,roundLeaf,45)+smallFlower)+joints(2,scrollPair),
    73:()=>waves(2)+row(2,spin(2,place(0,0,foliate(1),1.2,12)))+joints(2,spin(2,leaf)),
    74:()=>row(2,seated)+joints(2,place(0,84,lot,.65)),
    75:()=>center(seated,1.12)+flank(place(0,92,lot)+place(0,-91,smallFlower)),
    76:()=>row(3,spin(2,place(0,-14,scrollPair))+diamond),
    77:()=>waves(2)+row(2,spin(2,place(0,20,trefoil,1.13,45)))+joints(2,spin(2,scrollPair,.5),240,.71),
    78:()=>row(4,place(0,104,trefoil,1.24,0,2.06))+joints(4,diamond),
    79:()=>row(2,bloom(1,8),240,.97),
    80:()=>floret(1,12),
    81:()=>row(2,med(place(0,0,bloom(1,6),.85)))+joints(2,trefoil,303,.72),
    82:()=>dance(0),83:()=>dance(1),84:()=>dance(2),85:()=>dance(3),86:()=>dance(4),
    87:()=>row(2,bronzeBird,251,1.02)+joints(2,place(0,0,double(key,20),.44)),
    88:()=>row(2,med(mountains+pearl(31)))+joints(2,diamond),
    89:()=>row(2,med(square+spin(4,place(0,0,crest,.77))+pearl(22))),
    90:()=>times(6,i=>place(80+i*160,227,place(0,0,bud,1.39)+place(0,0,bud,1.39,180)))+joints(6,pearl(14)),
    91:()=>waves(2)+row(2,grape,220,1.09)+joints(2,spin(2,foliate(1)),240,.73),
    92:()=>times(4,i=>place(0,106+i*74,tide))+center(spin(2,place(0,-82,fish,1.49,0,1.23)))+ends(spin(3,leaf),.52),
    93:()=>row(2,spin(6,double('M-80 -139Q0 -222 80 -139',10)+place(0,-78,leaf,.62))+place(0,0,bloom(3,6),.52)),
    94:()=>row(2,hill+times(5,i=>place(i*6,0,stroke("M-11 22L26 -73L45 -23L18 18",1.5,d))),263,1.33)+joints(2,breaker,273)+place(0,353,tide)+place(0,309,tide),
    95:()=>place(266,239,wingPair,1.17,-14)+place(692,228,wingPair,.98,24)+joints(2,spin(2,place(0,-100,smallFlower))),
    96:()=>row(2,spin(5,place(0,-127,bat,.80,180)+place(0,-178,diamond,.28))+place(0,0,shou,.66))+joints(2,diamond)

  }
  const bronze=id<=8||(id>=34&&id<=43)||id===87||id===88
  const field=bronze?'<defs><pattern id="lei" width="48" height="48" patternUnits="userSpaceOnUse">'+place(24,24,stroke(key,9),.28)+'</pattern></defs><rect y="45" width="960" height="390" opacity=".25" fill="url(#lei)"/>':''
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="800" viewBox="0 0 960 480" stroke-linejoin="round" stroke-linecap="round">'+field+motifs[id]()+rail(id)+'</svg>'
}
mkdirSync('public/folio',{recursive:true})
for(const item of PATTERNS)writeFileSync('public/folio/'+item.id+'.svg',paint(Number(item.id.slice(1))))

