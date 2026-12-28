import { localStore } from './shared/storage'
import { resolvePattern } from './data/glaze-patterns'
import { kilnStory } from './shared/kiln-story'
import { atBooth } from './shared/booth'
import { notes } from './data/glaze-notes'
import { bindBook, discovered } from './shared/glaze-book'
import { fired } from './shared/fired'
import { KilnFlame } from './shared/kiln-flame'
import { lightStudio, finishBands } from './shared/finishes'
import { bandGeometry,vesselGeometry } from './shared/vessel'
import * as THREE from 'three'
import { activeOrder, showDelivery } from './commission-ui'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  type KilnInput,
  type KilnResult,
  recipes,glazeColors,outcome,holds,kilns,
  rarityTable,
  rarityLabels,
} from './data/kiln-data'
import { getPerfTier } from './shared/mobile-detect'
import { colorConfigs } from './data/color-configs'
import { shapePresets } from './data/shape-presets'
import { bandConfigs } from './data/band-configs'

import {
  saveSession,
  loadSession,
  loadArchive,
  clearSession,
  addToArchive,
  type PotterySession,

} from './shared/session-store'
import { createTeapotExtras } from './shared/teapot-extras'
import { findGlazeBase } from './data/glaze-bases'

// ========== 开窑应用 ==========

class KilnApp {
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private controls!: OrbitControls
  private pottery!: THREE.Group

  private preferredAtmosphere:KilnInput['atmosphere']='oxidation'
  private kilnInput: KilnInput = { glaze:recipes[0].name, cooling:'natural', atmosphere:'oxidation' }
  private potteryMaterial!:THREE.MeshPhysicalMaterial
  private resultMaterial?:THREE.MeshPhysicalMaterial
  private kilnSession:PotterySession|null=null
  private phase:'idle'|'burning'|'ready'|'opening'|'done'='idle'
  private root=document.querySelector<HTMLElement>('#firing')!
  private frame=document.querySelector<HTMLElement>('#kilnCanvas')!
  private flame=new KilnFlame()
  private fireLight=new THREE.PointLight(0xff680f,0,15)
  private started=0
  private reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  private spinning=!this.reduced
  private result?:KilnResult
  private size=new THREE.Vector3()
  private lastTime=0

  constructor(){
    this.scene=new THREE.Scene()
    lightStudio(this.scene)
    this.scene.environmentIntensity=.35
    const key=new THREE.DirectionalLight(0xffdfbc,1.45)
    key.position.set(-3,5,4)
    this.fireLight.position.set(0,.25,2)
    const edge=new THREE.DirectionalLight(0xffab64,2.1)
    edge.position.set(4,3,-5)
    this.scene.add(key,edge,this.fireLight,new THREE.HemisphereLight(0xfff9ed,0x795237,.55))
    this.camera=new THREE.PerspectiveCamera(40,1,.1,100)
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,getPerfTier().pixelRatioCap))
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure=.95
    this.frame.append(this.renderer.domElement)
    this.controls=new OrbitControls(this.camera,this.renderer.domElement)
    this.controls.enablePan=false
    this.controls.enableDamping=true
    this.controls.maxPolarAngle=Math.PI*.68
    this.controls.addEventListener('start',()=>{this.spinning=false})
    this.createPottery()
    new THREE.Box3().setFromObject(this.pottery).getSize(this.size)
    this.fit()
    new ResizeObserver(()=>this.fit()).observe(this.frame)
    bindBook()
    this.bindEvents()
    this.describe()
    this.renderer.setAnimationLoop(time=>this.animate(time))
  }

  private fit(){
    const {clientWidth:w,clientHeight:h}=this.frame
    if(!w || !h) return
    this.renderer.setSize(w,h,false)
    this.camera.aspect=w/h
    const height=this.size.y
    const width=Math.max(this.size.x,this.size.z)
    const phone=window.matchMedia('(max-width:760px) and (orientation:portrait)').matches
    const visible=phone ? Math.max(height*1.26,width/(this.camera.aspect*.73)) :
      Math.max(height*1.39,width/(this.camera.aspect*.51))
    const distance=visible/(2*Math.tan(Math.PI/9))+.16*width
    this.controls.minDistance=distance*.68
    this.controls.maxDistance=distance*1.55
    this.controls.target.set(0,height*.5,0)
    this.camera.position.set(0,height*.5+distance*.1,distance)
    // Align the foot with the painted stone shelf for both bowls and tall bottles.
    this.camera.setViewOffset(w,h,0,-h*(.40-height/(visible*2)),w,h)
    this.controls.update()
  }

  private createPottery() {
    this.pottery = new THREE.Group()

    // 从 session 读用户在拉坯/上釉页捏好的作品
    this.kilnSession = loadSession()
    const sessionProfile = (this.kilnSession?.profile.length ?? 0) >= 6
      ? this.kilnSession!.profile
      : [...shapePresets.bottle.profile]
    if ((this.kilnSession?.profile.length ?? 0)<6) {
      this.kilnSession={version:1,shape:'bottle',color:'clay1',...this.kilnSession,profile:sessionProfile}
    }
    const heightOffsets = this.kilnSession?.heightOffsets ?? new Array(sessionProfile.length).fill(0)
    const shapeName = this.kilnSession?.shape || 'bottle'
    const preset = shapePresets[shapeName]
    const totalHeight = (preset ? preset.height : 1.7) * 0.7

    // 底图釉色优先；没选过则用拉坯页选的陶土色
    const baseGlaze = findGlazeBase(this.kilnSession?.glazeBaseId)
    let sessionColor: number | string
    if (baseGlaze && baseGlaze.id !== 'raw') {
      sessionColor = baseGlaze.color
    } else {
      sessionColor = this.kilnSession?.color && colorConfigs[this.kilnSession.color as keyof typeof colorConfigs]
        ? colorConfigs[this.kilnSession.color as keyof typeof colorConfigs].color
        : 0x885342
    }

    const points: THREE.Vector2[] = []
    for (let i = 0; i < sessionProfile.length; i++) {
      const baseY = (i / (sessionProfile.length - 1)) * totalHeight
      const offsetY = (heightOffsets[i] || 0) * 0.7
      points.push(new THREE.Vector2(sessionProfile[i] * 0.7, baseY + offsetY))
    }

    const geometry = vesselGeometry(points,64)

    this.potteryMaterial = new THREE.MeshPhysicalMaterial({
      color: activeOrder ? 0xecd9b8 : sessionColor,
      roughness: 0.75,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.8,
      side: THREE.DoubleSide
    })

    const mesh = new THREE.Mesh(geometry, this.potteryMaterial)
    mesh.name = 'potteryMesh'
    mesh.castShadow = true
    this.pottery.add(mesh)


    // 把上釉页选的纹样作为叠加层加到陶器上
    this.applySessionBands(geometry, sessionProfile.length)

    // 茶壶有壶嘴 + 壶柄
    if (shapeName === 'teapot') {
      createTeapotExtras(this.pottery, this.potteryMaterial, totalHeight, 0.7, sessionProfile, heightOffsets)
    }

    this.pottery.position.set(0,0,0)
    this.pottery.visible = true
    this.scene.add(this.pottery)
  }

  /** 把 session.bands 里的纹样还原为 3D 叠加几何体 */
  private applySessionBands(geometry: THREE.LatheGeometry, profileLength: number) {
    if (!this.kilnSession?.bands) return
    for (const band of bandConfigs) {
      const applied = this.kilnSession.bands[band.id]
      // 跳过既没有纹样也没有底图釉色的 band
      if (!applied) continue
      const hasPattern = !!applied.patternId
      const baseGlaze = applied.baseId ? findGlazeBase(applied.baseId) : null
      const hasBase = baseGlaze && baseGlaze.id !== 'raw'
      if (!hasPattern && !hasBase) continue

      const startIdx = Math.round((band.pointStart / 16) * (profileLength - 1))
      const endIdx = Math.min(Math.round((band.pointEnd / 16) * (profileLength - 1)), profileLength - 1)
      if (endIdx <= startIdx) continue

      // 底图层：显示底图釉色
      if (hasBase && baseGlaze) {
        const baseMat = new THREE.MeshPhysicalMaterial({
          color: baseGlaze.color,
          roughness: 0.45,
          metalness: 0.05,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
        })
        const baseMesh = new THREE.Mesh(bandGeometry(geometry,startIdx,endIdx,'base',band.id==='rim'), baseMat)
        baseMesh.renderOrder = 1
        baseMesh.name = `kiln_band_base_${band.id}`
        this.pottery.add(baseMesh)
      }

      // 纹样层：加载纹样贴图纹理
      if (hasPattern) {
        const bandMesh = new THREE.Mesh(bandGeometry(geometry,startIdx,endIdx,'pattern',band.id==='rim'), new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.9,
          metalness: 0.0,
          transparent: true,
          opacity: applied.opacity,
          side: THREE.FrontSide,
          depthWrite: false,
        }))
        bandMesh.renderOrder = 2
        bandMesh.name = `kiln_band_${band.id}`
        this.pottery.add(bandMesh)

        // 如果有纹样图片 URL，加载纹理贴图
        const imageUrl = resolvePattern(applied.patternId, applied.patternImage)
        if (imageUrl) {
          const texLoader = new THREE.TextureLoader()
          texLoader.load(imageUrl, (texture) => {
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            texture.colorSpace = THREE.SRGBColorSpace
            const mat = bandMesh.material as THREE.MeshPhysicalMaterial
            mat.map = texture
            mat.needsUpdate = true
          })
        }
      }
    }
  }




  private computeKilnResult(): KilnResult {
    const plan=outcome(this.kilnInput)
    const special=plan.rare && Math.random()<.08
    const glazeName=special?'曜变天目':Math.random()<.27?plan.variant:plan.name
    const glazeColor=this.perturbColor(glazeColors[glazeName],.036)
    // Collection grade has no effect on the glaze chemistry or order score.
    const roll=Math.random()
    const rarity=special?'SSR':(rarityTable.find(entry=>roll<entry.cumProb)?.rarity ?? 'B')
    return {
      rarity,glazeName,glazeColor,glazeSubtitle:plan.label,kiln:this.kilnInput.kiln ?? 'gas',hold:this.kilnInput.hold ?? 'standard',
      cultureText:kilnStory(glazeName,this.kilnInput.kiln,this.kilnSession),cultureOrigin:'窑窑领先 · 工坊手记'
    }
  }

  private perturbColor(hex: number, noise: number): number {
    const r = ((hex >> 16) & 255) / 255
    const g = ((hex >> 8) & 255) / 255
    const b = (hex & 255) / 255

    const nr = Math.min(1, Math.max(0, r + (Math.random() - 0.5) * noise))
    const ng = Math.min(1, Math.max(0, g + (Math.random() - 0.5) * noise))
    const nb = Math.min(1, Math.max(0, b + (Math.random() - 0.5) * noise))

    return (Math.round(nr * 255) << 16) | (Math.round(ng * 255) << 8) | Math.round(nb * 255)
  }


  private get peak(){
    return outcome(this.kilnInput).recipe.peak
  }

  private describe(){
    const plan=outcome(this.kilnInput)
    const name=shapePresets[this.kilnSession?.shape ?? 'bottle']?.name ?? '陶坯'
    document.querySelector('#vessel')!.textContent=activeOrder?.title ?? name
    const kiln=this.kilnInput.kiln ?? 'gas'
    document.querySelector('#kilnHint')!.textContent=kilns[kiln].hint
    document.querySelectorAll<HTMLButtonElement>('[data-atmos]').forEach(button=>{
      button.disabled=kiln==='electric' && button.dataset.atmos==='reduction'
      button.setAttribute('aria-pressed',String(button.dataset.atmos===this.kilnInput.atmosphere))
    })
    document.querySelector('#holdHint')!.textContent=holds[this.kilnInput.hold ?? 'standard'].hint
    document.querySelector('#peak')!.textContent='模拟窑温 '+this.peak+' °C'
    document.querySelectorAll('.recipe').forEach(el=>el.textContent=plan.label)
  }

  private temperature(step:number,celsius:number){
    const names=['封窑升温','釉层熔融','高温保温','闭窑冷却','窑温已降']
    const notes=['坯体已干燥，封好窑口，逐渐升温。','釉料受热熔融，逐渐铺展在器身上。','温度暂时保持稳定，让釉层进一步熔平。',this.kilnInput.cooling==='slow'?'放缓降温，给釉层中的晶体留出生长时间。':'停止加热，保持窑门关闭，随窑自然降温。','窑内已回到室温。揭开窑印，看看这一窑的成色。']
    document.querySelector('#stageText')!.textContent=names[step]
    document.querySelector('#stageNote')!.textContent=notes[step]
    document.querySelector('#thermoValue')!.textContent=String(Math.round(celsius))
    document.querySelector<HTMLElement>('#thermoFill')!.style.width=(celsius/this.peak*100)+'%'
    document.querySelectorAll('.steps span').forEach((node,i)=>node.classList.toggle('current',i===step))
  }

  private fire(){
    if(this.phase!=='idle') return
    this.phase='burning'
    this.root.dataset.phase=this.phase
    this.started=performance.now()
    this.controls.enabled=false
    this.fit()
    this.temperature(0,25)
    document.querySelector<HTMLElement>('#preKilnPanel')!.hidden=true
    document.querySelector<HTMLElement>('#kilnHud')!.hidden=false
    document.querySelector<HTMLButtonElement>('#skipFire')!.focus({preventScroll:true})
    if(this.reduced) this.cool()
  }

  private advance(now:number){
    const seconds=(now-this.started)/1000
    const slow=this.kilnInput.cooling==='slow'
    const t=Math.max(0,seconds)
    const cooling=slow?4.8:2.8
    const coolStart=3.8+holds[this.kilnInput.hold ?? 'standard'].seconds
    if(t>=coolStart+cooling){this.cool();return}
    const stage=t<2.7?0:t<3.8?1:t<coolStart?2:3
    const heat=stage<2?t/3.8:stage===2?1:Math.pow(1-(t-coolStart)/cooling,slow?1.18:1.7)
    const level=Math.max(0,(heat-.37)/.63)
    this.temperature(stage,25+(this.peak-25)*heat)
    this.fireLight.intensity=level*(13+1.8*Math.sin(seconds*12))
    this.potteryMaterial.emissive.setRGB(level*.75,level*.1,.005)
    this.root.style.setProperty('--heat',String(level))
    this.frame.style.opacity=String(1-Math.min(1,t*2))
    if(stage<3 && this.kilnInput.kiln!=='electric') this.flame.draw(seconds,.12+.88*level)
    else this.flame.clear()
  }

  private cool(){
    if(this.phase!=='burning') return
    this.phase='ready'
    this.root.dataset.phase=this.phase
    this.root.style.setProperty('--heat','0')
    this.flame.clear()
    this.frame.style.opacity=''
    this.fireLight.intensity=0
    this.temperature(4,25)
    document.querySelector<HTMLElement>('#skipFire')!.hidden=true
    const open=document.querySelector<HTMLButtonElement>('#openKiln')!
    document.querySelector<HTMLElement>('#kilnSeal')!.hidden=false
    open.hidden=false
    open.focus({preventScroll:true})
  }

  private reveal(){
    if(this.phase!=='ready') return
    this.phase='opening'
    this.root.dataset.phase=this.phase
    document.querySelector<HTMLElement>('#kilnSeal')!.hidden=true
    document.querySelector<HTMLElement>('#openKiln')!.hidden=true
    document.querySelector('#stageText')!.textContent='启窑见瓷'
    document.querySelector('#stageNote')!.textContent='窑门开启，釉光从器肩掠过。'
    const skip=document.querySelector<HTMLButtonElement>('#skipFire')!
    skip.hidden=false
    skip.textContent='直接看成品'
    skip.focus({preventScroll:true})
    this.result=this.computeKilnResult()
    this.finishPottery(this.result)
    this.started=performance.now()
    this.unveil(this.reduced?1:0)
  }

  private unveil(t:number){
    if(this.phase!=='opening'||!this.result) return
    const ease=1-(1-t)**3
    this.scene.environmentIntensity=.12+.56*ease
    this.renderer.toneMappingExposure=.54+.46*ease
    this.root.style.setProperty('--heat',String(.09*(1-t)))
    this.frame.style.opacity=String(.04+.96*ease)
    this.pottery.rotation.y=-.62*(1-ease)
    this.fireLight.position.set(5*t-2.5,1.3-t,2)
    this.fireLight.intensity=2*Math.sin(Math.PI*t)
    if(t<1){this.flame.mist(t);return}
    this.flame.clear()
    this.phase='done'
    this.root.dataset.phase=this.phase
    this.frame.style.opacity=''
    this.controls.enabled=true
    this.spinning=!this.reduced
    document.querySelector<HTMLElement>('#kilnHud')!.hidden=true
    this.showResult(this.result)
  }

  private finishPottery(result:KilnResult) {
    // 应用窑变结果材质
    if (!this.resultMaterial) {
      const potteryMesh = this.pottery.getObjectByName('potteryMesh')
      if(!(potteryMesh instanceof THREE.Mesh) || !(potteryMesh.geometry instanceof THREE.LatheGeometry)) return
      this.resultMaterial = fired(result,potteryMesh.geometry)
      finishBands(this.pottery,this.resultMaterial,result.hold)
      potteryMesh.material = this.resultMaterial
      for (const child of this.pottery.children) {
        if (child instanceof THREE.Mesh && (child.name.startsWith('teapot_') || child.material === this.potteryMaterial)) child.material=this.resultMaterial
      }
    }

  }


  private showResult(result:KilnResult){
    document.querySelector<HTMLElement>('#resultPanel')!.hidden=false
    this.root.dataset.grade=result.rarity
    document.querySelector('#rarityBadge')!.textContent=result.rarity+' · '+rarityLabels[result.rarity]
    const title=document.querySelector('#glazeName')!
    title.textContent=result.glazeName
    const color=document.createElement('i')
    color.style.background='#'+result.glazeColor.toString(16).padStart(6,'0')
    title.prepend(color)
    document.querySelector('#glazeSubtitle')!.textContent='峰值 '+this.peak+' °C · '+(shapePresets[this.kilnSession?.shape ?? 'bottle']?.name ?? '陶瓷')
    document.querySelector('#cultureText')!.textContent=result.cultureText
    document.querySelector('#vessel')!.textContent=result.glazeName
    if(atBooth && activeOrder && this.kilnSession){
      document.querySelector('#saveStatus')!.textContent='展位作品可保存成品图，不计入个人窑藏'
      document.querySelector<HTMLButtonElement>('#reFireBtn')!.textContent='委托结算'
      showDelivery(this.kilnSession,result)
      return
    }
    const first=!discovered().has(result.glazeName)
    this.saveKilnPattern(result)
    const book=document.querySelector<HTMLButtonElement>('#glazeBook')!
    book.dataset.glaze=result.glazeName
    const added=first && discovered().has(result.glazeName)
    book.textContent=matchMedia('(max-width:760px) and (orientation:portrait)').matches
      ? (added?'新收录 · ':'')+'釉色图鉴 ›'
      : (added?'新收录 · ':'')+notes[result.glazeName][1]+'　查看釉色图鉴 ›'
    if(!this.kilnSession) return
    const {profile,heightOffsets,shape,color:clay,glazeBaseId,bands}=this.kilnSession
    const entry=addToArchive({profile,heightOffsets,shape,color:clay,glazeBaseId,bands:bands ?? {},result})
    const saved=!localStore.hasPending('yyx_archive') && loadArchive().some(work=>work.id===entry.id)
    document.querySelector('#saveStatus')!.textContent=saved?'已收入本机窑藏':'本机存储受限，作品暂未保存'
    if(activeOrder) showDelivery(this.kilnSession,result,saved)
    else if(saved) clearSession()
  }

  private saveKilnPattern(result: KilnResult) {
    const STORAGE_KEY = 'kiln_unlocked_patterns'
    let unlocked: Array<{
      id: string
      name: string
      rarity: string
      color: string
      desc: string
      origin: string
      timestamp: number
    }> = []

    try {
      const raw = localStore.getItem(STORAGE_KEY)
      if (raw) unlocked = JSON.parse(raw)
    } catch { /* ignore */ }

    // 生成唯一ID
    const id = `kiln_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const colorHex = '#' + result.glazeColor.toString(16).padStart(6, '0')

    // 添加新纹样（去重：同名不重复添加，但保留最新）
    const existingIdx = unlocked.findIndex(p => p.name === result.glazeName)
    const newPattern = {
      id,
      name: result.glazeName,
      rarity: result.rarity,
      color: colorHex,
      desc: result.cultureText.slice(0, 40) + '...',
      origin: result.cultureOrigin,
      timestamp: Date.now(),
    }

    if (existingIdx >= 0) {
      unlocked[existingIdx] = newPattern
    } else {
      unlocked.push(newPattern)
    }

    // 最多保留 50 条
    if (unlocked.length > 50) unlocked = unlocked.slice(-50)

    try {
      localStore.setItem(STORAGE_KEY, JSON.stringify(unlocked))
    } catch { /* ignore */ }
  }


  private download(){
    const result=this.result
    if(!result) return
    const image=document.createElement('canvas')
    image.width=1080
    image.height=1350
    const ctx=image.getContext('2d')!
    const bg=ctx.createRadialGradient(540,570,0,540,570,810)
    bg.addColorStop(0,'#65422c')
    bg.addColorStop(1,'#130e0b')
    ctx.fillStyle=bg
    ctx.fillRect(0,0,1080,1350)
    ctx.strokeStyle='#a88757'
    ctx.strokeRect(38,38,1004,1274)
    const camera=this.camera.clone()
    camera.clearViewOffset()
    camera.aspect=1
    const center=new THREE.Vector3(0,this.size.y*.5,0)
    const span=Math.max(this.size.x,this.size.z,this.size.y)
    camera.position.sub(center).setLength(span*1.98).add(center)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    const w=this.frame.clientWidth,h=this.frame.clientHeight
    const ratio=this.renderer.getPixelRatio()
    this.renderer.setPixelRatio(1)
    this.renderer.setSize(1080,1080,false)
    this.renderer.render(this.scene,camera)
    ctx.drawImage(this.renderer.domElement,0,65)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(w,h,false)
    this.renderer.render(this.scene,this.camera)
    ctx.fillStyle='#e3bf8d'
    ctx.textAlign='center'
    ctx.font='32px SimSun, serif'
    ctx.fillText('窑 窑 领 先　·　出 窑 记',540,134)
    ctx.fillStyle='#f6ecd6'
    ctx.font='bold 72px KaiTi, serif'
    ctx.fillText(result.glazeName,540,1120)
    ctx.font='30px SimSun, serif'
    ctx.fillText(result.glazeSubtitle+'　/　'+rarityLabels[result.rarity],540,1208,940)
    const link=document.createElement('a')
    link.download='窑窑领先-'+result.glazeName+'.png'
    link.href=image.toDataURL()
    link.click()
  }

  private bindEvents(){
    // Use the widest painted portion, with the belly winning equal spans.
    const coverage=new Map<string,number>()
    const bands=this.kilnSession?.bands
    const globalBase=this.kilnSession?.glazeBaseId
    for(const band of bandConfigs){
      const id=bands?.[band.id]?.baseId ?? globalBase
      if(!id || id==='raw' || !findGlazeBase(id)) continue
      coverage.set(id,(coverage.get(id) ?? 0)+band.pointEnd-band.pointStart)
    }
    const belly=bands?.belly?.baseId
    const [primary]=[...coverage.keys()].sort((a,b)=>
      (coverage.get(b) ?? 0)-(coverage.get(a) ?? 0) || Number(b===belly)-Number(a===belly))
    const base=findGlazeBase(primary)
    document.querySelector('#firingBase')!.textContent=base
      ? '主釉 · '+base.name+(coverage.size>1?'　保留分层配色':'')
      : '未选底釉 · 默认罩透明釉'
    const preferences:Record<string,string>={
      white:'白瓷',bluewhite:'青花釉',cobalt:'霁蓝釉',lang:'郎窑红',lujun:'炉钧釉',yingqing:'影青釉',
      qingbai:'青白釉',celadon:'天青釉',mibai:'甜白釉',tiehong:'酱黑釉',youhong:'铜红釉',tianlan:'钧窑天蓝',junzi:'钧窑玫瑰紫',
      jianghei:'酱黑釉',tuhuang:'黄釉',lvyou:'绿釉',douqing:'粉青釉',meizi:'梅子青',moon:'青白釉',peach:'铜红釉',honey:'黄釉',peacock:'绿釉',sujian:'酱黑釉'
    }
    const target=preferences[primary] ?? base?.name ?? ''
    const match=recipes.find(r=>r.oxidation.includes(target)||r.reduction.includes(target))
    if(match){
      const atmosphere=match.oxidation.includes(target)?'oxidation':'reduction'
      const cooling=match[atmosphere][0]===target?'natural':'slow'
      this.kilnInput={glaze:match.name,atmosphere,cooling}
      document.querySelectorAll<HTMLButtonElement>('[data-atmos],[data-cooling]').forEach(b=>
        b.setAttribute('aria-pressed',String(b.dataset.atmos===atmosphere||b.dataset.cooling===cooling)))
    }
    this.preferredAtmosphere=this.kilnInput.atmosphere
    this.setupOptionGroup('kilnOptions','kiln')
    this.setupOptionGroup('holdOptions','hold')
    this.setupOptionGroup('coolOptions','cooling')
    this.setupOptionGroup('atmosOptions','atmos')
    document.querySelector('#fireBtn')!.addEventListener('click',()=>this.fire())
    document.querySelector('#skipFire')!.addEventListener('click',()=>this.phase==='opening'?this.unveil(1):this.cool())
    document.querySelector('#kilnSeal')!.addEventListener('click',()=>this.reveal())
    document.querySelector('#openKiln')!.addEventListener('click',()=>this.reveal())
    document.querySelector('#shareBtn')?.addEventListener('click',()=>this.download())
    document.querySelector('#reFireBtn')!.addEventListener('click',()=>{
      if(this.kilnSession && !loadSession()) saveSession(this.kilnSession)
      location.reload()
    })
  }

  private setupOptionGroup(containerId: string, paramKey: string) {
    const container = document.getElementById(containerId)
    if (!container) return

    container.querySelectorAll('button').forEach(option => {
      option.addEventListener('click', () => {
        container.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed','false'))
        option.setAttribute('aria-pressed','true')

        const value = (option as HTMLElement).dataset[paramKey]
        if (value) {
          if(paramKey==='kiln' && (value==='wood'||value==='electric'||value==='gas')){
            this.kilnInput.kiln=value
            this.kilnInput.atmosphere=value==='electric'?'oxidation':this.preferredAtmosphere
          }else if (paramKey === 'hold' && (value==='short'||value==='standard'||value==='long')) this.kilnInput.hold=value
          else if (paramKey === 'cooling') this.kilnInput.cooling = value as KilnInput['cooling']
          else if (paramKey === 'atmos') this.preferredAtmosphere = this.kilnInput.atmosphere = value as KilnInput['atmosphere']
          this.describe()
        }
      })
    })
  }


  private animate(time:number){
    const delta=Math.min(.06,(time-this.lastTime)/1000)
    this.lastTime=time
    if(this.phase==='burning') this.advance(time)
    if(this.phase==='opening') this.unveil(THREE.MathUtils.clamp((time-this.started)/2300,0,1))
    if(this.spinning && this.controls.enabled) this.pottery.rotation.y+=delta*.3
    this.controls.update()
    this.renderer.render(this.scene,this.camera)
  }
}

new KilnApp()
