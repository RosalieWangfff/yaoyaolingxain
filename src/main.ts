import { localStore } from './shared/storage'
import { atBooth } from './shared/booth'
import { lightStudio, wetClay } from './shared/finishes'
import { vesselGeometry } from './shared/vessel'
import './index.css'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { strokeWeight } from './orders'
import { activeOrder, stageUrl } from './commission-ui'
import { shapePresets } from './data/shape-presets'
import { colorConfigs } from './data/color-configs'
import { patternConfigs } from './data/pottery-patterns'
import { getPerfTier } from './shared/mobile-detect'
import { saveSession, loadSession } from './shared/session-store'
import { createTeapotExtras, removeTeapotExtras } from './shared/teapot-extras'


// ========== 主应用 ==========
class PotteryApp {
  private container: HTMLElement
  private scene!: THREE.Scene
  private camera!: THREE.OrthographicCamera
  private renderer!: THREE.WebGLRenderer
  private controls!: OrbitControls
  private pottery!: THREE.Group
  private workbench!: THREE.Group
  private potteryProfile: number[] = []
  private heightOffsets: number[] = []   // 每个 profile 点的 Y 轴偏移量
  private potteryMaterial!: THREE.MeshPhysicalMaterial
  private currentColor: string = 'clay1'
  private currentShape: string = 'bottle'
  private patternMesh: THREE.Mesh | null = null
  private currentPattern: string | null = null
  private patternOpacity: number = 0.7
  private isDragging = false
  private lastMouseY = 0
  private lastMouseX=0
  private dragSide=1
  private strokePointer:number|null=null
  private mode: 'rotate' | 'sculpt' | 'lift' | 'press' | 'smooth' | 'cut' = 'rotate'
  private canvasContainer!: HTMLElement
  private history: {profile:number[],offsets:number[]}[]=[]
  private tipTimer=0
  // 茶壶额外部件
  private teapotExtras: THREE.Object3D[] = []
  // Raycaster 用来定位用户点击的陶器位置
  private raycaster = new THREE.Raycaster()
  private hitProfileIndex: number = 8
  private hasHitPottery: boolean = false
  // 雕刻参数（可调）
  private sculptRange: number = 3        // 影响半径（1-6 个 profile 点）
  private sculptStrength: number = 0.02  // 力度（0.005-0.08）
  // 命中位置高亮环（3D Torus 跟随鼠标悬停点）
  private highlightRing!: THREE.Mesh
  private hoverHitPoint = new THREE.Vector3()
  private hoverHitNormal = new THREE.Vector3()

  constructor() {
    const app = document.getElementById('app')
    if (!app) throw new Error('App container not found')
    this.container = app
    this.init()
  }

  private init() {
    this.renderLoading()
    setTimeout(() => {
      this.setupThreeJS()
      this.createPottery()
      this.setupLights()
      this.setupControls()
      this.bindEvents()
      this.animate()
    }, 100)
  }

  private renderLoading() {
    this.container.innerHTML = `
      <div class="loading-overlay">
        <div class="loading-logo">窑窑领先</div>
        <div class="loading-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    `
  }

  private setupThreeJS() {
    this.scene = new THREE.Scene()
    lightStudio(this.scene)
    this.scene.environmentIntensity = .32

    this.camera = new THREE.OrthographicCamera(-1,1,2,-2,.1,100)
    this.frameWheel()
    this.camera.position.set(0,0,5.65)

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPerfTier().pixelRatioCap))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0

    this.canvasContainer = document.createElement('div')
    this.canvasContainer.className = 'canvas-container'
    this.canvasContainer.style.cssText = `
      position: absolute; top: 0; left: 0;
      width: 100%; height: 100%; z-index: 5;
    `

    this.renderer.domElement.style.position = 'absolute'
    this.renderer.domElement.style.top = '0'
    this.renderer.domElement.style.left = '0'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'

    this.canvasContainer.appendChild(this.renderer.domElement)
    this.container.appendChild(this.canvasContainer)

    this.createWorkbench()
    window.addEventListener('resize', () => this.onWindowResize())
  }

  private createWorkbench() {
    this.workbench = new THREE.Group()
    const rimMaterial = new THREE.MeshStandardMaterial({ color: 0x4A4036, roughness: 0.6, metalness: 0.15 })

    // 外圈围边
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 16, 48), rimMaterial)
    outerRim.position.y = -2.0
    outerRim.rotation.x = Math.PI / 2
    outerRim.receiveShadow = true
    this.workbench.add(outerRim)

    // 底盘
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.6, 0.25, 48),
      new THREE.MeshStandardMaterial({ color: 0x5C5046, roughness: 0.65, metalness: 0.1 })
    )
    base.position.y = -2.1
    base.receiveShadow = true
    base.castShadow = true
    this.workbench.add(base)

    // 工作面
    const surface = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.05, 48),
      new THREE.MeshStandardMaterial({ color: 0x3A3026, roughness: 0.5, metalness: 0.2 })
    )
    surface.position.y = -1.92
    surface.receiveShadow = true
    this.workbench.add(surface)

    // 底部装饰圈
    const bottomRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.05, 16, 48),
      new THREE.MeshStandardMaterial({ color: 0x6B5D4D, roughness: 0.7, metalness: 0.1 })
    )
    bottomRim.position.y = -2.22
    bottomRim.rotation.x = Math.PI / 2
    this.workbench.add(bottomRim)

    // 支架
    const standMaterial = new THREE.MeshStandardMaterial({ color: 0x5D4E37, roughness: 0.75, metalness: 0.05 })
    const legPositions = [
      { x: 1.1, z: 0 }, { x: -1.1, z: 0 },
      { x: 0, z: 1.1 }, { x: 0, z: -1.1 }
    ]
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 16), standMaterial)
      leg.position.set(pos.x, -2.65, pos.z)
      leg.castShadow = true
      this.workbench.add(leg)
    })

    // 横档
    const crossbarMat = new THREE.MeshStandardMaterial({ color: 0x4D3E27, roughness: 0.8, metalness: 0.05 })
    const frontBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 12), crossbarMat)
    frontBar.position.y = -2.85
    frontBar.rotation.z = Math.PI / 2
    this.workbench.add(frontBar)

    const sideBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 12), crossbarMat)
    sideBar.position.y = -2.85
    sideBar.rotation.x = Math.PI / 2
    this.workbench.add(sideBar)

    // 底部托盘
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(1.0, 1.0, 0.08, 32),
      new THREE.MeshStandardMaterial({ color: 0x4A3C2C, roughness: 0.7, metalness: 0.1 })
    )
    tray.position.y = -3.0
    tray.castShadow = true
    tray.receiveShadow = true
    this.workbench.add(tray)

    this.scene.add(this.workbench)

    // 命中高亮环（初始不可见）
    const ringGeo = new THREE.TorusGeometry(0.15, 0.015, 12, 48)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xc8a46e, transparent: true, opacity: 0.7 })
    this.highlightRing = new THREE.Mesh(ringGeo, ringMat)
    this.highlightRing.rotation.x = Math.PI / 2
    this.highlightRing.visible = false
    this.scene.add(this.highlightRing)
  }

  // ========== 陶艺创建 ==========

  private createPottery() {
    this.pottery = new THREE.Group()

    // 尝试从 session 恢复用户上次的作品
    const session = loadSession()
    if (session && session.profile.length > 0 && shapePresets[session.shape]) {
      this.currentShape = session.shape
      document.querySelectorAll<HTMLElement>('.shape-card').forEach(card => {
        card.classList.toggle('active',card.dataset.shape === session.shape)
      })
      this.currentColor = session.color
      this.potteryProfile = [...session.profile]
      this.heightOffsets = session.heightOffsets ? [...session.heightOffsets] : new Array(session.profile.length).fill(0)
    } else {
      if(activeOrder) this.currentShape=activeOrder.shape.id
      this.initPotteryProfile()
    }

    this.initPotteryMaterial()
    this.updatePotteryMesh()
    // 底部刚好落在工作台面上（surface top ≈ -1.895）
    this.pottery.position.y = -1.89
    this.scene.add(this.pottery)
  }

  /** 把当前 profile + shape + color + heightOffsets 持久化到 session */
  private persistSession() {
    saveSession({
      profile: [...this.potteryProfile],
      heightOffsets: [...this.heightOffsets],
      shape: this.currentShape,
      color: this.currentColor,
    })
  }

  private initPotteryMaterial() {
    const config = colorConfigs[this.currentColor as keyof typeof colorConfigs] || colorConfigs.clay1
    this.potteryMaterial = wetClay(config.color)
  }

  private initPotteryProfile() {
    const preset = shapePresets[this.currentShape]
    if (preset) {
      this.potteryProfile = [...preset.profile]
    } else {
      this.potteryProfile = [...shapePresets.bottle.profile]
    }
    this.heightOffsets = new Array(this.potteryProfile.length).fill(0)
  }

  /** 核心：根据 profile 数组重建 3D 网格 */
  private updatePotteryMesh() {
    // 移除旧主体
    const oldMesh = this.pottery.getObjectByName('potteryMesh')
    if (oldMesh instanceof THREE.Mesh) {
      oldMesh.geometry.dispose()
      this.pottery.remove(oldMesh)
    }

    const preset = shapePresets[this.currentShape]
    const totalHeight = preset ? preset.height : 1.7
    const profileLength = this.potteryProfile.length
    const scale = 0.7  // 整体缩放

    // 生成旋转体轮廓点 —— 底部从 y=0 开始（不穿模）
    // 确保偏移数组与 profile 同长度
    while (this.heightOffsets.length < profileLength) this.heightOffsets.push(0)
    const points: THREE.Vector2[] = []
    for (let i = 0; i < profileLength; i++) {
      const baseY = (i / (profileLength - 1)) * totalHeight * scale
      const offsetY = (this.heightOffsets[i] || 0) * scale
      points.push(new THREE.Vector2(this.potteryProfile[i] * scale, baseY + offsetY))
    }

    const geometry = vesselGeometry(points,64)

    const mesh = new THREE.Mesh(geometry, this.potteryMaterial)
    mesh.name = 'potteryMesh'
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.pottery.add(mesh)

    // 茶壶额外部件
    this.removeTeapotExtras()
    if (this.currentShape === 'teapot') {
      this.teapotExtras = createTeapotExtras(this.pottery, this.potteryMaterial, totalHeight * scale, scale, this.potteryProfile, this.heightOffsets)
    }

    // 更新控制器目标点（陶艺视觉中心）
    this.updateControlsTarget((totalHeight+(this.heightOffsets.at(-1) ?? 0)) * scale)

    this.persistSession()
  }

  private frameWheel() {
    const h = window.innerHeight
    const aspect = window.innerWidth / h
    const portrait = window.innerWidth <= 760 && aspect < 1
    const top = portrait ? (document.querySelector('#toolPanel')?.getBoundingClientRect().bottom || 130) + 12 : 0
    const controls = document.querySelector('.left-toolbar [data-tool=undo]')
    const bottom = portrait ? (controls?.getBoundingClientRect().top || h - 170) - 12 : h
    const half = Math.max(2,(portrait && !atBooth ? 1.94 : 1.7)/aspect,portrait ? 1.48*h/Math.max(140,bottom-top) : 0)
    const offset = portrait ? half*((top+bottom)/h-1) - .22 : 0
    Object.assign(this.camera,{left:-half*aspect,right:half*aspect,top:half+offset,bottom:-half+offset})
    this.camera.updateProjectionMatrix()
  }

  private frontView() {
    this.controls.enableDamping=false
    this.controls.update()
    this.camera.position.set(0,this.controls.target.y,5.65)
    this.camera.zoom=1
    this.camera.updateProjectionMatrix()
    this.pottery.rotation.y=0
    this.controls.update()
    this.controls.enableDamping=true
  }

  private updateControlsTarget(potteryHeight: number) {
    if (this.controls) {
      // 目标点对准陶艺垂直中心
      const y=this.pottery.position.y + potteryHeight * .6
      this.camera.position.y+=y-this.controls.target.y
      this.controls.target.set(0,y,0)
      this.controls.update()
    }
  }

  // ========== 茶壶额外部件 ==========

  private removeTeapotExtras() {
    removeTeapotExtras(this.pottery, this.teapotExtras)
    this.teapotExtras = []
  }

  // ========== 形状切换 ==========

  private setShape(shapeId: string) {
    if (!shapePresets[shapeId]) return
    this.currentShape = shapeId
    this.history=[]
    this.initPotteryProfile()
    this.updatePotteryMesh()
    // 移除旧纹样（形状变了纹样也失效）
    if (this.patternMesh) {
      this.pottery.remove(this.patternMesh)
      this.patternMesh = null
      this.currentPattern = null
    }
    this.showFeedback(`切换为${shapePresets[shapeId].name}`)
  }

  // ========== 颜色 ==========

  private setPotteryColor(colorKey: string) {
    this.currentColor = colorKey
    const config = colorConfigs[colorKey as keyof typeof colorConfigs]
    if (config && this.potteryMaterial) {
      this.potteryMaterial.color.setHex(config.color)
      this.potteryMaterial.needsUpdate = true
    }
    this.persistSession()
  }

  // ========== 纹样 ==========

  private applyPattern(patternId: string) {
    const config = patternConfigs[patternId as keyof typeof patternConfigs]
    if (!config) return

    this.currentPattern = patternId
    if (this.patternMesh) {
      this.pottery.remove(this.patternMesh)
      this.patternMesh = null
    }

    const potteryMesh = this.pottery.getObjectByName('potteryMesh') as THREE.Mesh | undefined
    if (potteryMesh?.geometry) {
      const patternMaterial = new THREE.MeshPhysicalMaterial({
        color: config.color,
        roughness: 0.9,
        metalness: 0.0,
        transparent: true,
        opacity: this.patternOpacity,
        side: THREE.FrontSide,
        depthWrite: false
      })
      this.patternMesh = new THREE.Mesh(potteryMesh.geometry, patternMaterial)
      this.patternMesh.scale.set(1.01, 1.01, 1.01)
      this.pottery.add(this.patternMesh)
    }
    this.showFeedback(`已应用：${config.name}`)
  }

  private removePattern() {
    if (this.patternMesh) {
      this.pottery.remove(this.patternMesh)
      this.patternMesh = null
      this.currentPattern = null
      this.showFeedback('已移除纹样')
    }
  }

  private setPatternOpacity(opacity: number) {
    this.patternOpacity = opacity
    if (this.patternMesh) {
      const material = this.patternMesh.material as THREE.MeshPhysicalMaterial
      material.opacity = opacity
      material.needsUpdate = true
    }
  }

  // ========== 塑形交互 ==========

  /**
   * 用 raycaster 找鼠标命中的陶器位置，转换为 profile 数组下标。
   * 命中：保存到 this.hitProfileIndex，返回 true。
   * 没命中：返回 false，调用方不应进入塑形。
   */
  private castToPottery(clientX: number, clientY: number): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(ndc, this.camera)
    const potteryMesh = this.pottery.getObjectByName('potteryMesh') as THREE.Mesh | undefined
    if (!potteryMesh) {
      this.hasHitPottery = false
      return false
    }
    const hits = this.raycaster.intersectObject(potteryMesh, false)
    if (hits.length === 0) {
      this.hasHitPottery = false
      return false
    }
    // 命中点世界坐标 → 陶器局部 Y → profile 数组下标
    const localY = hits[0].point.y - this.pottery.position.y
    const height = shapePresets[this.currentShape].height
    const levels = this.potteryProfile.map((_,i)=>(height*i/16+(this.heightOffsets[i] ?? 0))*.7)
    const next = levels.findIndex(y=>y>=localY)
    this.hitProfileIndex = next < 0 ? 16 : next === 0 ? 0 :
      next - 1 + (localY-levels[next-1])/(levels[next]-levels[next-1])
    this.hasHitPottery = true
    return true
  }

  private modifyPottery(x:number,y:number) {
    const delta=this.mode==='sculpt'?(x-this.lastMouseX)*this.dragSide:y-this.lastMouseY
    this.lastMouseX=x
    this.lastMouseY=y
    if(!delta || !this.hasHitPottery) return
    const amount=delta*this.sculptStrength*.16
    if(this.mode==='sculpt'){
      this.applyAroundHit(amount)
    } else if (this.mode === 'lift') {
      // 提口：绝对向上移动命中区域顶点
      this.applyHeightOffset(Math.abs(amount) + 0.005)
    } else if (this.mode === 'press') {
      // 按压：绝对向下移动命中区域顶点
      this.applyHeightOffset(-(Math.abs(amount) + 0.005))
    } else if (this.mode === 'smooth') {
      // 抚平：drag 强度越大抹得越多次
      this.applySmooth(Math.abs(amount))
    }
    this.updatePotteryMesh()
  }

  /**
   * 以 this.hitProfileIndex 为中心、高斯衰减半径修改 profile。
   * amount > 0：扩张（拉泥）；amount < 0：收缩（推泥）。
   * indexOffset：把作用中心相对 hit 上下偏移（提/按用）。
   */
  private applyAroundHit(amount: number, indexOffset: number = 0) {
    const center = this.hitProfileIndex + indexOffset
    const radius = this.sculptRange
    for (let i = 0; i < this.potteryProfile.length; i++) {
      const dist = Math.abs(i - center)
      const falloff = strokeWeight(dist,radius)
      this.potteryProfile[i] = Math.max(Math.min(.3,shapePresets[this.currentShape].profile[i]), Math.min(2.8, this.potteryProfile[i] + amount * falloff))
    }

  }

  /** 提口/按压：绝对上下移动命中区域的顶点（修改 heightOffsets） */
  private applyHeightOffset(amount: number) {
    const center = Math.round(this.hitProfileIndex)
    const radius = this.sculptRange
    const len = this.heightOffsets.length

    for (let i = Math.max(0, center - radius); i <= Math.min(len - 1, center + radius); i++) {
      const dist = Math.abs(i - center)
      const weight = Math.exp(-dist * dist / (radius * radius * 0.5))  // 高斯衰减
      this.heightOffsets[i] += amount * weight * .3
    }

    const step=shapePresets[this.currentShape].height/(len-1)
    this.heightOffsets[0]=0
    for(let i=1;i<len;i++){
      this.heightOffsets[i]=Math.max(this.heightOffsets[i-1]-step*.96,this.heightOffsets[i])
    }
  }

  private applySmooth(strength: number) {
    if (strength <= 0) return
    const center = Math.round(this.hitProfileIndex)
    const radius = this.sculptRange
    const lo = Math.max(0, center - radius)
    const hi = Math.min(this.potteryProfile.length - 1, center + radius)
    const iterations = Math.min(6, Math.ceil(strength * 80))
    for (let it = 0; it < iterations; it++) {
      this.smoothProfile(lo, hi)
    }
  }

  // Keep 17 control points for the decoration bands and order scoring.
  private applyCut() {
    const end=this.potteryProfile.length-1
    const height=shapePresets[this.currentShape].height
    const levels=this.heightOffsets.map((d,i)=>height*i/end+d)
    const sample=(values:number[],index:number)=>{
      const i=Math.floor(index)
      return values[i]+(values[Math.min(i+1,end)]-values[i])*(index-i)
    }
    const cut=this.hitProfileIndex
    const top=sample(levels,cut)
    if(top<height*.18 || levels[end]-top<height*.012){
      this.showFeedback('切线离底足或口沿太近，请往中间移')
      return
    }
    this.saveBackup()
    this.potteryProfile=this.potteryProfile.map((_,i)=>sample(this.potteryProfile,cut*i/end))
    this.heightOffsets=levels.map((_,i)=>sample(levels,cut*i/end)-height*i/end)
    this.updatePotteryMesh()
    this.showFeedback('已切去上段 · Ctrl + Z 撤销')
  }

  private smoothProfile(start: number, end: number) {
    const original=[...this.potteryProfile]
    for (let i = start + 1; i < end; i++) {
      this.potteryProfile[i] = (
        original[i - 1] * 0.3 +
        this.potteryProfile[i] * 0.4 +
        this.potteryProfile[i + 1] * 0.3
      )
    }
  }

  private saveBackup() {
    this.history.push({profile:[...this.potteryProfile],offsets:[...this.heightOffsets]})
    if(this.history.length>30) this.history.shift()
  }

  private undoPottery() {
    const last=this.history.pop()
    if(last) {
      this.potteryProfile=last.profile
      this.heightOffsets=last.offsets
      this.updatePotteryMesh()
      this.showFeedback('已撤销')
    }
  }

  private resetPottery() {
    this.saveBackup()
    this.initPotteryProfile()
    this.updatePotteryMesh()
    this.showFeedback('泥胚已重置')
  }

  // ========== 模式 ==========

  private setMode(mode: 'rotate' | 'sculpt' | 'lift' | 'press' | 'smooth' | 'cut') {
    this.onMouseUp(false)
    this.mode = mode
    this.controls.enabled = mode === 'rotate'
    this.updateModeUI()
    const hints={rotate:'拖动旋转 · F 正视',sculpt:'向内拖收窄，向外拖扩张 · 拖空白处旋转',lift:'拖动抬高局部',press:'拖动压低局部',smooth:'在凹凸处拖动，柔化轮廓',cut:'上下拖动金线，松手切去上段 · Esc 取消'}
    if(window.innerWidth>760 || mode==='cut') this.showFeedback(hints[mode])

  }

  private updateModeUI() {
    // 把模式条按钮的 active 状态同步
    document.querySelectorAll('.mode-btn').forEach(btn => {
      const m = btn.getAttribute('data-mode')
      btn.classList.toggle('active', m === this.mode)
    })
  }

  // ========== 光源 ==========

  private setupLights() {
    this.scene.add(new THREE.AmbientLight(0xFFF8F0, 0.8))

    const mainLight = new THREE.DirectionalLight(0xFFE4C4, 1.56)
    mainLight.position.set(-4, 6, 5)
    mainLight.castShadow = true
    mainLight.shadow.mapSize.width = getPerfTier().shadowMapSize
    mainLight.shadow.mapSize.height = getPerfTier().shadowMapSize
    mainLight.shadow.camera.near = 0.5
    mainLight.shadow.camera.far = 50
    mainLight.shadow.camera.left = -5
    mainLight.shadow.camera.right = 5
    mainLight.shadow.camera.top = 5
    mainLight.shadow.camera.bottom = -5
    mainLight.shadow.bias = -0.0001
    mainLight.shadow.radius = 4
    this.scene.add(mainLight)

    const fillLight = new THREE.DirectionalLight(0xE6F0FF, 0.5)
    fillLight.position.set(3, 3, -2)
    this.scene.add(fillLight)

    const topLight = new THREE.DirectionalLight(0xFFFFFF, 0.7)
    topLight.position.set(0, 8, 0)
    this.scene.add(topLight)

    const bottomLight = new THREE.DirectionalLight(0xFFDDCC, 0.4)
    bottomLight.position.set(0, -3, 2)
    this.scene.add(bottomLight)

    const pointLight = new THREE.PointLight(0xFFEEDD, 0.5, 15)
    pointLight.position.set(-2, 2, 4)
    this.scene.add(pointLight)
  }

  // ========== 控制器 ==========

  private setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.enablePan = false
    this.controls.dampingFactor = 0.05
    this.controls.minZoom = .65
    this.controls.maxZoom = 2.6
    this.controls.maxPolarAngle = Math.PI * 0.85
    this.controls.minPolarAngle = Math.PI * 0.15
    this.updateControlsTarget((shapePresets[this.currentShape].height+(this.heightOffsets.at(-1) ?? 0)) * 0.7)
    this.controls.update()
  }

  // ========== 事件 ==========

  private bindEvents() {
    const canvas = this.renderer.domElement

    // Choose the gesture before OrbitControls handles pointerdown.
    this.controls.mouseButtons.RIGHT=THREE.MOUSE.ROTATE
    canvas.addEventListener('pointerdown',e=>this.beginStroke(e),true)
    canvas.addEventListener('pointermove',e=>this.moveStroke(e))
    canvas.addEventListener('pointerup',e=>{
      if(e.pointerId===this.strokePointer) this.onMouseUp()
    })
    const cancel=(e:PointerEvent)=>{
      if(e.pointerId===this.strokePointer) this.onMouseUp(false)
    }
    canvas.addEventListener('pointercancel',cancel)
    canvas.addEventListener('lostpointercapture',cancel)
    canvas.addEventListener('pointerleave',()=>{if(!this.isDragging) this.highlightRing.visible=false})
    document.addEventListener('keydown', (e) => this.onKeyDown(e))

    this.setupToolbarEvents()
    this.renderUI()
    this.frameWheel()
    this.bindToolSettings()
    this.bindClayPalette()
    document.querySelectorAll<HTMLElement>('.shape-card').forEach(c=>c.classList.toggle('active',c.dataset.shape===this.currentShape))
    if(activeOrder) {
      this.setMode('sculpt')
      this.container.querySelectorAll<HTMLAnchorElement>('.nav-btn').forEach(a=>a.href=stageUrl(a.dataset.href ?? '/'))
    }
  }

  private beginStroke(e:PointerEvent){
    if(this.isDragging || !e.isPrimary) return
    const rotate=this.mode==='rotate'||e.button!==0||!this.castToPottery(e.clientX,e.clientY)
    this.controls.enabled=rotate
    if(rotate) return
    this.strokePointer=e.pointerId
    this.renderer.domElement.setPointerCapture(e.pointerId)
    const rect=this.renderer.domElement.getBoundingClientRect()
    this.dragSide=e.clientX<rect.left+rect.width/2?-1:1
    this.lastMouseX=e.clientX
    this.lastMouseY=e.clientY
    this.isDragging=true
    this.updateHighlightRing()
    if(this.mode!=='cut') this.saveBackup()
  }

  private moveStroke(e:PointerEvent){
    if(this.mode==='rotate'||!e.isPrimary) return
    if(!this.isDragging){
      if(!e.buttons && this.castToPottery(e.clientX,e.clientY)) this.updateHighlightRing()
      else this.highlightRing.visible=false
      return
    }
    if(this.strokePointer!==e.pointerId) return
    if(this.mode==='cut') this.previewCut(e.clientX,e.clientY)
    else {
      this.modifyPottery(e.clientX,e.clientY)
      this.updateHighlightRing()
    }
  }

  /** 把高亮环移到当前 hitProfileIndex 对应位置，半径跟陶器+sculptRange 联动 */
  private updateHighlightRing() {
    const preset = shapePresets[this.currentShape]
    const totalHeight = (preset?.height ?? 1.7) * 0.7
    const profileLength = this.potteryProfile.length
    const t = this.hitProfileIndex / (profileLength - 1)
    const baseY = t * totalHeight
    const idx = Math.floor(this.hitProfileIndex)
    const value=(a:number[])=>THREE.MathUtils.lerp(a[idx],a[Math.min(idx+1,profileLength-1)],this.hitProfileIndex-idx)
    const y=this.pottery.position.y+baseY+value(this.heightOffsets)*.7
    const radius=value(this.potteryProfile)*.7+.015
    // 范围越大，环的纵向"高度"越大（视觉上=雕刻波及多少层）
    const rangeScale = Math.max(0.4, this.sculptRange / 3)
    this.highlightRing.position.set(0, y, 0)
    this.highlightRing.scale.set(radius / 0.15, radius / 0.15, rangeScale)
    // 力度越大环越亮
    const mat = this.highlightRing.material as THREE.MeshBasicMaterial
    mat.depthTest=this.mode!=='cut'
    mat.color.setHex(this.mode==='cut'?0xffdc76:0xc8a46e)
    mat.opacity = this.mode==='cut'?1:0.45 + Math.min(0.45, this.sculptStrength * 10)
    this.highlightRing.visible = true
  }

  private previewCut(x:number,y:number){
    if(this.castToPottery(x,y)) this.updateHighlightRing()
    else this.highlightRing.visible=false
  }

  private onMouseUp(commit=true) {
    if(commit && this.mode==='cut' && this.isDragging && this.highlightRing.visible) this.applyCut()
    this.strokePointer=null
    this.isDragging = false
    this.controls.enabled = this.mode === 'rotate'
    this.highlightRing.visible = false
  }

  private onKeyDown(e: KeyboardEvent) {
    if (document.querySelector('#toolSettings[open]') || e.target instanceof HTMLInputElement || e.isComposing) return
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()!=='z') return
    switch (e.key.toLowerCase()) {
      case ',': document.querySelector<HTMLDialogElement>('#toolSettings')?.showModal(); break
      case '1': case '2': case '3': case '4': case '5': case '6':
        this.container.querySelectorAll<HTMLButtonElement>('.mode-btn')[Number(e.key)-1]?.click()
        break
      case 'escape': this.setMode('rotate'); break
      case 'r': this.resetPottery(); break
      case 'z': if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.onMouseUp(false); this.undoPottery() } break
    }
  }

  // ========== UI 事件绑定 ==========

  private bindClayPalette() {
    const group=document.querySelector<HTMLElement>('.color-selector')!
    const toggle=group.querySelector<HTMLButtonElement>('#clayToggle')!
    const open=(value:boolean)=>{
      toggle.setAttribute('aria-expanded',String(value))
      group.classList.toggle('choosing',value)
    }
    const sync=()=>{
      for(const option of group.querySelectorAll<HTMLButtonElement>('.color-btn')){
        const selected=option.dataset.color===this.currentColor
        option.classList.toggle('active',selected)
        option.setAttribute('aria-pressed',String(selected))
        if(selected) toggle.style.setProperty('--clay',option.style.backgroundColor)
      }
    }
    sync()
    toggle.onclick=()=>open(!group.classList.contains('choosing'))
    document.addEventListener('pointerdown',event=>{
      if(event.target instanceof Node && !group.contains(event.target)) open(false)
    })
    document.addEventListener('click',event=>{
      if(event.target instanceof Element && event.target.closest('.color-btn')){
        open(false)
        requestAnimationFrame(sync)
      }
    })
    group.addEventListener('keydown',event=>{
      if(event.key==='Escape'){open(false);toggle.focus()}
    })
  }

  private bindToolSettings() {
    const dialog = document.querySelector<HTMLDialogElement>('#toolSettings')!
    dialog.querySelector('#mobileFront')!.addEventListener('click',()=>{this.frontView();dialog.close()})
    document.querySelector('#sculptSettings')!.addEventListener('click',()=>dialog.showModal())
    this.container.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((button,i)=>{
      const key = String(i+1)
      button.setAttribute('aria-keyshortcuts',key)
      const badge = document.createElement('kbd')
      badge.textContent=key
      button.appendChild(badge)
    })
    const sliders=dialog.querySelectorAll<HTMLInputElement>('input[type=range]')
    for (const slider of sliders) {
      const key='yyx_'+slider.id
      slider.value=atBooth?slider.defaultValue:localStore.getItem(key) ?? slider.defaultValue
      if(!atBooth) slider.addEventListener('input',()=>localStore.setItem(key,slider.value))
      slider.dispatchEvent(new Event('input',{bubbles:true}))
    }
    dialog.querySelector('#resetSettings')!.addEventListener('click',()=>{
      for(const slider of sliders) {
        slider.value=slider.defaultValue
        slider.dispatchEvent(new Event('input',{bubbles:true}))
      }
    })
  }

  private setupToolbarEvents() {
    // 多层防护确保导航按钮可点击：
    // 1. document capture 模式拦截点击（最高优先级）
    // 2. <a href> 原生导航作为 fallback
    // 3. pointerdown 事件作为额外保障
    
    const handleNav = (e: Event) => {
      const target = (e.target as HTMLElement)
      const navBtn = target.closest('.nav-btn') as HTMLElement | null
      if (navBtn) {
        e.preventDefault()
        e.stopPropagation()
        e.stopImmediatePropagation()
        const href = stageUrl(navBtn.getAttribute('data-href') ?? '')
        if (href) {
          console.log('[nav] navigating to:', href)
          // 优先使用 top 确保突破 iframe，否则用 window
          try {
            if (window.top && window.top !== window.self) {
              window.top.location.href = href
            } else {
              window.location.href = href
            }
          } catch {
            window.location.href = href
          }
          return
        }
      }
    }

    // 只用 click capture 拦截，不用 pointerdown（避免重复触发导航）
    document.addEventListener('click', handleNav as EventListener, true)

    document.addEventListener('click', (e: MouseEvent) => {
      const target = e.target as HTMLElement

      // 工具栏按钮事件委托
      const toolCard = target.closest('.tool-card') as HTMLElement | null
      if (toolCard) {
        const tool = toolCard.getAttribute('data-tool')
        console.log('[toolbar] tool clicked:', tool)
        if (tool === 'undo') { this.undoPottery() }
        else if (tool === 'front') this.frontView()
      }

      const shapeCard = target.closest('.shape-card') as HTMLElement | null
      if (shapeCard) {
        document.querySelectorAll('.shape-card').forEach(c => c.classList.remove('active'))
        shapeCard.classList.add('active')
        const shape = shapeCard.getAttribute('data-shape')
        if (shape) this.setShape(shape)
      }

      const colorBtn = target.closest('.color-btn') as HTMLElement | null
      if (colorBtn) {
        document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'))
        colorBtn.classList.add('active')
        const color = colorBtn.getAttribute('data-color')
        if (color) {
          this.setPotteryColor(color)
          const config = colorConfigs[color as keyof typeof colorConfigs]
          this.showFeedback(`切换为${config?.name || '泥土胚'}`)
        }
      }

      // 塑形模式按钮
      const modeBtn = target.closest('.mode-btn') as HTMLElement | null
      if (modeBtn) {
        const m = modeBtn.getAttribute('data-mode') as
          | 'rotate' | 'sculpt' | 'lift' | 'press' | 'smooth' | 'cut' | null
        if (m) {
          this.setMode(m)

        }
      }

      const patternCard = target.closest('.pattern-card') as HTMLElement | null
      if (patternCard) {
        document.querySelectorAll('.pattern-card').forEach(c => c.classList.remove('active'))
        patternCard.classList.add('active')
        const patternId = patternCard.getAttribute('data-pattern')
        if (patternId) this.applyPattern(patternId)
      }

      if (target.closest('#glazeCloseBtn')) this.toggleGlazePanel()

      // 形状面板切换
      const shapeToggle = target.closest('.shape-toggle-btn') as HTMLElement | null
      if (shapeToggle) {
        const panel = document.querySelector('.shape-panel')
        if (panel) panel.classList.toggle('open')
        return
      }

      // 点击形状面板外部关闭
      const shapePanel = document.querySelector('.shape-panel')
      if (shapePanel && shapePanel.classList.contains('open') && !shapePanel.contains(target) && !target.closest('.shape-toggle-btn')) {
        shapePanel.classList.remove('open')
      }

      if (target.closest('#removePatternBtn')) {
        this.removePattern()
        document.querySelectorAll('.pattern-card').forEach(c => c.classList.remove('active'))
        const info = document.getElementById('patternInfo')
        if (info) info.innerHTML = `<span class="pattern-desc">选择一种纹样预览</span>`
      }
    }, true) // capture 阶段，确保最早拦截

    // 滑块事件
    this.container.addEventListener('input', (e: Event) => {
      const target = e.target as HTMLElement
      if (target.id === 'opacitySlider') {
        const slider = target as HTMLInputElement
        const opacityValue = document.getElementById('opacityValue')
        const value = parseInt(slider.value)
        if (opacityValue) opacityValue.textContent = value + '%'
        this.setPatternOpacity(value / 100)
      } else if (target.id === 'rangeSlider') {
        const slider = target as HTMLInputElement
        const value = parseInt(slider.value)
        this.sculptRange = value
        const valueEl = document.getElementById('rangeValue')
        if (valueEl) valueEl.textContent = String(value)
      } else if (target.id === 'strengthSlider') {
        // 滑块 5-80 → 实际值 0.005-0.08
        const slider = target as HTMLInputElement
        const raw = parseInt(slider.value)
        this.sculptStrength = raw / 1000
        const valueEl = document.getElementById('strengthValue')
        if (valueEl) valueEl.textContent = this.sculptStrength.toFixed(3)
      }
    })

  }

  private toggleGlazePanel() {
    const panel = document.getElementById('glazePanel')
    if (panel) panel.classList.toggle('visible')
  }

  // ========== UI 渲染 ==========

  private renderUI() {
    const canvasRef = this.canvasContainer
    this.container.innerHTML = ''
    this.container.innerHTML = `
      <div class="flat-background"></div>
      <div class="decorative-corner top-left"></div>
      <div class="decorative-corner top-right"></div>

      <div class="top-bar">
        <div class="title-container"><span class="title-text">拉坯</span></div>
      </div>

      <!-- 左侧工具栏 -->
      <div class="left-toolbar">
        <div class="tool-card" data-tool="undo">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7.7L3 7"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">撤销</span></div>
        </div>
        <button class="tool-card" type="button" id="sculptSettings" aria-haspopup="dialog" title="拉坯设置（,）">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7h5m5 0h8M3 17h9m5 0h4"/><circle cx="10.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg>
          </div>
          <span class="tool-name">设置</span>
        </button>
        <div class="tool-divider"></div>
        <button class="tool-card" data-tool="front" title="回到正视图（F）" aria-keyshortcuts="F">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4"/><path d="M3 12h18"/><path d="M8 12h8"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">正视</span></div>
        </button>
        <a class="tool-card nav-btn" data-href="/glaze.html" href="/glaze.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M3 12h18"/><circle cx="12" cy="12" r="4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">上釉</span></div>
        </a>
        <a class="tool-card nav-btn" data-href="/kiln.html" href="/kiln.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 3h8l2 6-4 2-4-2 2-6z"/><path d="M12 11v6"/><path d="M8 21h8"/><path d="M10 17h4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">成品</span></div>
        </a>
        <a class="tool-card nav-btn" data-href="/archive.html" href="/archive.html" target="_top">
          <div class="tool-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v4H4z"/><path d="M6 8v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></svg>
          </div>
          <div class="tool-text"><span class="tool-name">窑藏</span></div>
        </a>
      </div>

      <!-- 右侧形状选择 -->
      <div class="right-toolbar" id="rightToolbar">
        <button class="shape-toggle-btn" id="shapeToggle" title="选择器型">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 6v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9l8-6z"/></svg>
        </button>
        <div class="shape-panel" id="shapePanel">
          <div class="shape-card active" data-shape="bottle">
            <div class="shape-icon">
              <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M14 2h8v3c0 3-1 5-2 7l-1 2v2c3 1 6 5 6 10v10c0 4-3 8-7 8h-2c-4 0-7-4-7-8V26c0-5 3-9 6-10v-2l-1-2c-1-2-2-4-2-7V2z"/>
              </svg>
            </div>
            <span class="shape-text">瓶子</span>
          </div>
        <div class="shape-card" data-shape="bowl">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M4 18c0 14 6 22 14 22s14-8 14-22"/>
              <ellipse cx="18" cy="18" rx="14" ry="5"/>
              <path d="M12 38c0 2 3 4 6 4s6-2 6-4"/>
            </svg>
          </div>
          <span class="shape-text">碗</span>
        </div>
        <div class="shape-card" data-shape="cup">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M8 8h16l-2 32H10L8 8z"/>
              <ellipse cx="16" cy="8" rx="8" ry="3"/>
              <path d="M24 12c4 0 6 3 6 6s-2 6-6 6"/>
              <path d="M10 44h12"/>
            </svg>
          </div>
          <span class="shape-text">杯子</span>
        </div>
        <div class="shape-card" data-shape="teapot">
          <div class="shape-icon">
            <svg viewBox="0 0 48 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <ellipse cx="22" cy="30" rx="12" ry="9"/>
              <ellipse cx="22" cy="18" rx="7" ry="2.5"/>
              <path d="M17 18v-3c0-2 2-3 5-3s5 1 5 3v3"/>
              <circle cx="22" cy="10" r="2.5"/>
              <path d="M34 26c5 0 8 3 8 7s-3 7-8 7"/>
              <path d="M10 28c-4 0-6 2-6 5s2 5 6 5"/>
            </svg>
          </div>
          <span class="shape-text">茶壶</span>
        </div>
        <div class="shape-card" data-shape="sculpture">
          <div class="shape-icon">
            <svg viewBox="0 0 36 50" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M14 44c-2-1-3-3-3-5 0-3 2-5 3-8 1-3 0-5-1-7s-2-5-1-8c1-4 4-6 4-9 0-2-1-4-2-5"/>
              <path d="M22 44c2-1 3-3 3-5 0-3-2-5-3-8-1-3 0-5 1-7s2-5 1-8c-1-4-4-6-4-9 0-2 1-4 2-5"/>
              <ellipse cx="18" cy="20" rx="8" ry="6"/>
              <ellipse cx="18" cy="38" rx="10" ry="6"/>
            </svg>
          </div>
          <span class="shape-text">葫芦瓶</span>
        </div>
        </div>
      </div>

      <!-- 陶艺颜色选择 -->
      <div class="color-selector">
        <span class="color-label">泥料</span>
        <button type="button" id="clayToggle" aria-controls="clayMenu" aria-expanded="false">泥色</button>
        <div class="color-options" id="clayMenu">
          <button class="color-btn active" data-color="clay1" style="background: #885342" title="陶艺粘土"></button>
          <button class="color-btn" data-color="clay2" style="background: #965A3E" title="混合辣味"></button>
          <button class="color-btn" data-color="clay3" style="background: #81613C" title="椰子色"></button>
          <button class="color-btn" data-color="clay4" style="background: #86483C" title="郊狼棕"></button>
          <button class="color-btn" data-color="clay5" style="background: #8C472F" title="铁石色"></button>
          <button class="color-btn" data-color="clay6" style="background: #9E5B40" title="骡鹿色"></button>
          <button class="color-btn" data-color="clay7" style="background: #954535" title="乌贼皮"></button>
          <button class="color-btn" data-color="clay8" style="background: #826644" title="栗色"></button>
          <button class="color-btn" data-color="clay9" style="background: #8B5F4D" title="生棕褐"></button>
          <button class="color-btn" data-color="clay10" style="background: #944747" title="赤褐色"></button>
          <button class="color-btn" data-color="clay11" style="background: #8D3F3F" title="铜锈色"></button>
        </div>
      </div>

      <!-- 雕刻工具盘（模式 + 参数） -->
      <div class="tool-panel" id="toolPanel">
        <div class="mode-bar" id="modeBar">
          <button class="mode-btn active" data-mode="rotate" title="旋转视角（按 1）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a9 9 0 1 1-3.6-7.2"/><path d="M21 3v6h-6"/></svg>
            <span>旋转</span>
          </button>
          <button class="mode-btn" data-mode="sculpt" title="捏塑 · 向内收窄，向外扩张（按 2）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12h20M7 7l-5 5 5 5M17 7l5 5-5 5"/></svg>
            <span>捏塑</span>
          </button>
          <button class="mode-btn" data-mode="lift" title="提口：把命中区往上抬（按 3）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v16"/><path d="M6 10l6-6 6 6"/></svg>
            <span>提口</span>
          </button>
          <button class="mode-btn" data-mode="press" title="按压：把命中区往下压（按 4）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20V4"/><path d="M6 14l6 6 6-6"/></svg>
            <span>按压</span>
          </button>
          <button class="mode-btn" data-mode="smooth" title="抚平：让点击处趋于平滑（按 5）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 14c3-3 6-3 9 0s6 3 9 0"/><path d="M3 19h18" stroke-dasharray="2 2"/></svg>
            <span>抚平</span>
          </button>
          <button class="mode-btn" data-mode="cut" title="拖动金线，松手切去上段（按 6）">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12"/><path d="M18 6L6 18"/><path d="M4 4l4 0"/><path d="M16 4l4 0"/></svg>
            <span>切割</span>
          </button>
        </div>
        <div id="feedbackTip" role="status" hidden></div>
      </div>
      <dialog id="toolSettings" aria-labelledby="settingsTitle">
        <form method="dialog">
          <header class="flex items-center justify-between"><h2 id="settingsTitle">拉坯设置</h2><button aria-label="关闭设置">×</button></header>
          <p>范围决定一次能捏动多宽，力度决定拖动时泥坯变形多少。</p>
        <div class="tool-params">
          <div class="param-row">
            <span class="param-label">范围</span>
            <input type="range" min="1" max="6" step="1" value="3" class="param-slider" id="rangeSlider" aria-label="范围" />
            <span class="param-value" id="rangeValue">3</span>
          </div>
          <div class="param-row">
            <span class="param-label">力度</span>
            <input type="range" min="5" max="80" step="5" value="20" class="param-slider" id="strengthSlider" aria-label="力度" />
            <span class="param-value" id="strengthValue">0.020</span>
          </div>
        </div>
          <section class="touch-guide">
            <div><strong>触屏手势</strong><button type="button" id="mobileFront">回到正视</button></div>
            <p>旋转&emsp;滑动空白处，双指缩放。</p>
            <p>捏塑&emsp;按住坯身，向内收、向外扩。</p>
            <p>提口&emsp;选中后向上滑，抬高局部。</p>
            <p>按压&emsp;选中后向下滑，压低局部。</p>
          </section>
          <div class="keyboard-help">1–6 切换工具  右键旋转  F 正视  R 重置坯体  Ctrl + Z 撤销</div>
          <footer class="flex items-center justify-between"><button id="resetSettings" type="button">恢复默认</button><button class="done">完成</button></footer>
        </form>
      </dialog>
      <!-- 上釉面板 -->
      <div class="glaze-panel" id="glazePanel">
        <div class="glaze-header">
          <span class="glaze-title">非遗纹样库</span>
          <button class="glaze-close" id="glazeCloseBtn">&times;</button>
        </div>
        <div class="pattern-grid" id="patternGrid">
          <div class="pattern-card" data-pattern="classic1"><div class="pattern-preview" style="background: #2A2A2A"></div><span class="pattern-name">缠枝莲纹</span></div>
          <div class="pattern-card" data-pattern="classic2"><div class="pattern-preview" style="background: #1A3A5C"></div><span class="pattern-name">青花龙纹</span></div>
          <div class="pattern-card" data-pattern="classic3"><div class="pattern-preview" style="background: #8B4513"></div><span class="pattern-name">牡丹纹</span></div>
          <div class="pattern-card" data-pattern="classic4"><div class="pattern-preview" style="background: #4A6FA5"></div><span class="pattern-name">云纹</span></div>
          <div class="pattern-card" data-pattern="classic5"><div class="pattern-preview" style="background: #3D5A4C"></div><span class="pattern-name">山水纹</span></div>
          <div class="pattern-card" data-pattern="classic6"><div class="pattern-preview" style="background: #1E4D6B"></div><span class="pattern-name">鱼纹</span></div>
          <div class="pattern-card" data-pattern="modern1"><div class="pattern-preview" style="background: #4A4A4A"></div><span class="pattern-name">现代几何</span></div>
          <div class="pattern-card" data-pattern="modern2"><div class="pattern-preview" style="background: #6B5B4F"></div><span class="pattern-name">抽象线条</span></div>
        </div>
        <div class="glaze-controls">
          <div class="opacity-control">
            <span class="opacity-label">透明度</span>
            <input type="range" id="opacitySlider" min="20" max="100" value="70" class="opacity-slider">
            <span class="opacity-value" id="opacityValue">70%</span>
          </div>
          <button class="glaze-btn remove" id="removePatternBtn">移除纹样</button>
        </div>
        <div class="pattern-info" id="patternInfo">
          <span class="pattern-desc">选择一种纹样预览</span>
        </div>
      </div>


    `

    this.container.appendChild(canvasRef)
    this.container.querySelectorAll<HTMLElement>('.shape-card').forEach(card=>card.classList.toggle('active',card.dataset.shape===this.currentShape))
    const loading = document.querySelector('.loading-overlay')
    if (loading) loading.classList.add('hidden')
  }

  private showFeedback(message: string) {
    const tip = document.querySelector<HTMLElement>('#feedbackTip')
    if (tip) {
      clearTimeout(this.tipTimer)
      tip.textContent=message
      tip.hidden=false
      this.tipTimer=window.setTimeout(()=>{
        tip.hidden=this.mode!=='cut'
        if(!tip.hidden) tip.textContent='上下拖动金线，松手切去上段 · Esc 取消'
      },2100)
    }
  }

  private onWindowResize() {
    this.frameWheel()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  private animate() {
    requestAnimationFrame(() => this.animate())



    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}

document.addEventListener('DOMContentLoaded', () => {

  new PotteryApp()
})
