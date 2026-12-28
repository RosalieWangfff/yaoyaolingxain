import { localStore } from './storage'
// Optional English controls for the desktop walkthrough. Retain Chinese motif titles.
const labels:Record<string,string>={
  顾客委托:'Commissions',自由创作:'Free studio',纹样图鉴:'Motifs',我的窑藏:'Collection',展位体验:'Booth',
  制瓷四序:'Studio',拉坯:'Shape',上釉:'Glaze',开窑:'Kiln',窑藏:'Collection',数字陶瓷工坊:'Kiln Keepsakes',
  撤销:'Undo',设置:'Tools',正视:'Front',成品:'Fire',旋转:'Turn',捏塑:'Shape',提口:'Lift',按压:'Press',抚平:'Smooth',切割:'Cut',
  瓶子:'Vase',碗:'Bowl',杯子:'Cup',茶壶:'Teapot',葫芦瓶:'Gourd',雕塑:'Figure',泥料:'Clay',返回:'Back',
  '拖动旋转 · F 正视':'Drag to orbit · F for front view',
  '向内拖收窄，向外拖扩张 · 拖空白处旋转':'Drag in or out to shape · Drag the background to turn',
  '拖动抬高局部':'Drag to raise the clay','拖动压低局部':'Drag to lower the clay','在凹凸处拖动，柔化轮廓':'Drag over uneven areas to soften them',
  '上下拖动金线，松手切去上段 · Esc 取消':'Drag the cut line and release · Esc to cancel',
  装饰层:'Band',釉色与纹样:'Decoration','先选装饰层，再选纹样与底图釉色':'Pick a band, then a motif and glaze',
  口沿:'Rim',颈部:'Neck',肩部:'Shoulder',腹部:'Body',下腹:'Lower',底足:'Foot',底图:'Glaze',纹样:'Motif',
  素胎:'Clay',白釉:'White',青釉:'Celadon',青白釉:'Qingbai',天蓝釉:'Sky blue',米白釉:'Ivory',钧紫釉:'Jun violet',
  清除全部:'Clear',应用纹样:'Apply',纹样调节:'Settings',透明度:'Opacity',纹样信息:'Motif notes',清除该层:'Clear band',
  入窑候火:'Firing',窑炉:'Kiln type',电窑:'Electric',气窑:'Gas',柴窑:'Wood',窑内气氛:'Atmosphere',氧化烧:'Oxidation',还原烧:'Reduction',
  高温保温:'Peak hold',短时:'Short',常规:'Regular',延长:'Long',冷却方式:'Cooling',自然冷却:'Natural',缓冷:'Slow',
  '火痕沿肩腹渐变，可调气氛。':'Soft flame shading and adjustable atmosphere.',
  '釉色匀净，本窑仅用氧化烧。':'Even finish. Oxidation only in this kiln.',
  '迎火面柔亮，釉色温润。':'A soft sheen on the flame-facing side.',
  '底色更鲜明，釉光柔和。':'Stronger base colors with soft reflections.',
  '保留底色，透出少量窑变。':'A balance of base color and kiln effects.',
  '窑变透得更多，釉光更亮。':'Brighter gloss and longer glaze runs.',
  揭窑见釉色与品级:'Reveal after firing','点 火 入 窑':'Fire the kiln',返回上釉:'Back to glaze',拖动旋转:'Drag to turn',
  升温:'Heat',熔釉:'Melt',保温:'Hold',冷却:'Cool',略过烧制动画:'Skip firing','揭 窑 见 瓷':'Open kiln',窑温已降:'Ready to open',
  封窑升温:'Heating',釉层熔融:'Melting',闭窑冷却:'Cooling',保存成品图:'Save image',再烧一窑:'Fire again',
  窑边小记:'Studio notes',成品鉴赏:'Gallery',回窑藏:'Collection',回陶坊:'Home',接下委托:'Accept',复位:'Reset',
}
function translate(node:Node){
  if(node.nodeType===Node.TEXT_NODE){
    const value=node.nodeValue?.trim()
    if(value && Object.prototype.hasOwnProperty.call(labels,value)) node.nodeValue=labels[value]
  }else if(node instanceof HTMLElement && !node.matches('script,style,canvas,textarea,input')){
    node.childNodes.forEach(translate)
  }
}
export function enableGuide(home=false){
  if(import.meta.env.MODE==='baidu') return
  const english=localStore.getItem('yyx_language')==='en'
  if(home){
    const button=document.createElement('button')
    button.className='english-controls fixed right-8 top-7 border border-amber-100/40 bg-black/50 px-4 py-2 text-sm tracking-wide text-amber-50'
    button.textContent=english?'中文':'English controls'
    button.onclick=()=>{
      localStore.setItem('yyx_language',english?'zh':'en')
      location.reload()
    }
    document.body.append(button)
  }
  if(!english) return
  document.documentElement.lang='en'
  translate(document.body)
  new MutationObserver(records=>{
    for(const r of records) r.addedNodes.forEach(translate)
  }).observe(document.body,{childList:true,subtree:true})
}
