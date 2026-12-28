import { ArchivedVessel } from './shared/archived-vessel'
import { lightStudio } from './shared/finishes'
// ABOUTME: "成品鉴赏"3D 展示页入口
// ABOUTME: 从 URL ?id=xxx 读 archive 条目，重建用户的陶瓷 + 釉色 + 纹样

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  loadArchive,
  deleteFromArchive,
  type ArchiveEntry,
} from './shared/session-store'

import { rarityLabels } from './data/kiln-data'
import { getPerfTier } from './shared/mobile-detect'

class ShowcaseApp {
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private controls!: OrbitControls
  private pottery!: THREE.Group
  private entry: ArchiveEntry | null = null
  private autoRotate = true
  private idleTimer: number | null = null

  constructor(entry: ArchiveEntry) {
    this.entry = entry
    this.init()
  }

  private init() {
    this.setupScene()
    this.setupCamera()
    this.setupRenderer()
    this.setupLights()
    this.setupControls()
    this.createPodium()
    if(!this.entry) return
    this.pottery=new ArchivedVessel(this.entry).pottery
    this.scene.add(this.pottery)
    const box=new THREE.Box3().setFromObject(this.pottery)
    box.getCenter(this.controls.target)
    this.onResize()
    this.controls.update()
    this.fillInfoPanel()
    this.bindEvents()
    this.animate()

    // 揭幕：隐藏 loading
    const ph = document.getElementById('placeholder')
    if (ph) ph.style.display = 'none'
    const info = document.getElementById('infoPanel')
    if (info) info.style.display = 'block'
  }

  private setupScene() {
    this.scene = new THREE.Scene()
    lightStudio(this.scene)
    this.scene.environmentIntensity = .65
    this.scene.fog = new THREE.FogExp2(0x1f120a, 0.05)
  }

  private setupCamera() {
    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100)
    this.camera.position.set(2.5, 1.8, 4.5)
  }

  private setupRenderer() {
    // alpha: true 让 body 背景透过来
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPerfTier().pixelRatioCap))
    this.renderer.setClearColor(0x000000, 0) // 完全透明
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.05
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const container = document.getElementById('showcaseCanvas') as HTMLElement
    container.appendChild(this.renderer.domElement)
  }

  private setupLights() {
    // 再暗一档（每盏光 ~20% 下调）
    this.scene.add(new THREE.AmbientLight(0xFFE4C4, 0.3))

    const hemi = new THREE.HemisphereLight(0xFFEED5, 0x4A3528, 0.3)
    hemi.position.set(0, 5, 0)
    this.scene.add(hemi)

    // 主聚光
    const main = new THREE.SpotLight(0xFFE4C4, 3.5, 12, Math.PI / 5, 0.4, 1)
    main.position.set(-3, 6, 3)
    main.castShadow = true
    main.shadow.mapSize.width = getPerfTier().shadowMapSize
    main.shadow.mapSize.height = getPerfTier().shadowMapSize
    main.shadow.camera.near = 1
    main.shadow.camera.far = 20
    main.shadow.bias = -0.0002
    main.target.position.set(0, 0.3, 0)
    this.scene.add(main)
    this.scene.add(main.target)

    // 辅光
    const fill = new THREE.DirectionalLight(0xB9CCDE, 0.35)
    fill.position.set(3, 4, -2)
    this.scene.add(fill)

    // 边光
    const rim = new THREE.PointLight(0xFFB870, 0.85, 9)
    rim.position.set(0, 1, -3)
    this.scene.add(rim)

    // 顶部柔光
    const top = new THREE.DirectionalLight(0xFFFFFF, 0.25)
    top.position.set(0, 8, 1)
    this.scene.add(top)
  }

  private setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.05
    this.controls.minDistance = 2
    this.controls.maxDistance = 8
    this.controls.maxPolarAngle = Math.PI - 0.2
    this.controls.minPolarAngle = 0.2
    this.controls.enablePan = false
    this.controls.target.set(0, 0.6, 0)
    this.controls.update()

    // 用户开始操作时停止自转
    const stopAuto = () => {
      this.autoRotate = false
      if (this.idleTimer !== null) clearTimeout(this.idleTimer)
      // 3 秒不操作恢复自转
      this.idleTimer = window.setTimeout(() => { this.autoRotate = true }, 3000)
    }
    this.controls.addEventListener('start', stopAuto)
  }

  /** 展示台 - 木质托盘 */
  private createPodium() {
    const podiumMat = new THREE.MeshStandardMaterial({ color: 0x3A2818, roughness: 0.7, metalness: 0.1 })

    // 底盘
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.1, 32), podiumMat)
    base.position.y = -0.05
    base.receiveShadow = true
    this.scene.add(base)

    // 台面（深一点）
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 0.04, 48),
      new THREE.MeshStandardMaterial({ color: 0x2A1A0E, roughness: 0.5, metalness: 0.2 }),
    )
    top.position.y = 0.02
    top.receiveShadow = true
    this.scene.add(top)
  }

  private fillInfoPanel() {
    if (!this.entry) return
    const e = this.entry
    const rarityEl = document.getElementById('infoRarity') as HTMLElement
    rarityEl.textContent = `${e.result.rarity} · ${rarityLabels[e.result.rarity] ?? ''}`
    rarityEl.className = `info-rarity rarity-${e.result.rarity}`
    ;(document.getElementById('infoName') as HTMLElement).textContent = e.result.glazeName
    ;(document.getElementById('infoSubtitle') as HTMLElement).textContent = e.result.glazeSubtitle
    ;(document.getElementById('infoText') as HTMLElement).textContent = e.result.cultureText
    ;(document.getElementById('infoOrigin') as HTMLElement).textContent = `🏛️ ${e.result.cultureOrigin}`
  }

  private bindEvents() {
    window.addEventListener('resize', () => this.onResize())

    const deleteBtn = document.getElementById('deleteBtn')
    if (deleteBtn && this.entry) {
      deleteBtn.addEventListener('click', () => {
        if (!this.entry) return
        if (confirm(`确定要删除"${this.entry.result.glazeName}"吗？`)) {
          deleteFromArchive(this.entry.id)
          try {
            if (window.top && window.top !== window.self) {
              window.top.location.href = '/archive.html'
            } else {
              window.location.href = '/archive.html'
            }
          } catch {
            window.location.href = '/archive.html'
          }
        }
      })
    }
  }

  private onResize() {
    const w=window.innerWidth,h=window.innerHeight
    this.camera.clearViewOffset()
    this.camera.aspect = w/h
    if(w<=760 && h>w && this.pottery){
      const extent=new THREE.Box3().setFromObject(this.pottery).getSize(new THREE.Vector3())
      const span=Math.max(extent.x,extent.z)
      const room = Math.max(180,(document.querySelector('#infoPanel')?.getBoundingClientRect().top || h*.70) - 64)
      const distance=Math.max(extent.y*1.32*h/room,span*1.28*h/w)/(2*Math.tan(Math.PI/8))+span*.35
      this.controls.maxDistance=distance*1.6
      this.camera.position.set(0,this.controls.target.y+.11*distance,distance)
      this.camera.setViewOffset(w,h,0,h*.5-64-room*.5,w,h)
      this.controls.update()
    }
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  private animate = () => {
    requestAnimationFrame(this.animate)
    if (this.autoRotate && this.pottery) {
      this.pottery.rotation.y += 0.004
    }
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}

/** 找不到 entry 时显示提示 */
function showNotFound() {
  const ph = document.getElementById('placeholder') as HTMLElement
  ph.innerHTML = `
    <h2>作品不存在</h2>
    <p>这件作品可能已被删除，或链接已失效</p>
    <a href="/archive.html" target="_top">回我的窑藏</a>
  `
}

// 入口

const params = new URLSearchParams(window.location.search)
const id = params.get('id')


if (!id) {
  showNotFound()
} else {
  const archive = loadArchive()
  const entry = archive.find(e => e.id === id)
  if (!entry) {
    showNotFound()
  } else {
    new ShowcaseApp(entry)
  }
}
