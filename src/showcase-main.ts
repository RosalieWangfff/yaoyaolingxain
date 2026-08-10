// ABOUTME: "成品鉴赏"3D 展示页入口
// ABOUTME: 从 URL ?id=xxx 读 archive 条目，重建用户的陶瓷 + 釉色 + 纹样

import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  loadArchive,
  deleteFromArchive,
  type ArchiveEntry,
} from './shared/session-store'
import { initAuth, isLoggedIn, getAuthHeaders } from './shared/auth-module'
import { shapePresets } from './data/shape-presets'
import { bandConfigs } from './data/band-configs'
import { rarityLabels } from './data/kiln-data'
import { getPerfTier } from './shared/mobile-detect'
import { createTeapotExtras } from './shared/teapot-extras'
import { findGlazeBase } from './data/glaze-bases'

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
    this.createPottery()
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

  private createPottery() {
    if (!this.entry) return
    this.pottery = new THREE.Group()

    const profile = this.entry.profile
    const heightOffsets = this.entry.heightOffsets ?? new Array(profile.length).fill(0)
    const shapeName = this.entry.shape || 'bottle'
    const preset = shapePresets[shapeName]
    const totalHeight = (preset ? preset.height : 1.7) * 0.7
    const scale = 0.7

    // 主陶器
    const points: THREE.Vector2[] = []
    for (let i = 0; i < profile.length; i++) {
      const baseY = (i / (profile.length - 1)) * totalHeight
      const offsetY = (heightOffsets[i] || 0) * scale
      points.push(new THREE.Vector2(profile[i] * scale, baseY + offsetY))
    }
    const geometry = new THREE.LatheGeometry(points, 96)
    geometry.computeVertexNormals()

    // 用窑变结果的釉色作为主材质
    const glazeColor = this.entry.result.glazeColor
    const rarity = this.entry.result.rarity
    const isHighRarity = rarity === 'SSR' || rarity === 'UR'

    const mat = new THREE.MeshPhysicalMaterial({
      color: glazeColor,
      roughness: isHighRarity ? 0.25 : 0.4,
      metalness: isHighRarity ? 0.15 : 0.05,
      clearcoat: isHighRarity ? 0.7 : 0.4,
      clearcoatRoughness: 0.15,
      sheen: isHighRarity ? 0.5 : 0.2,
      sheenRoughness: 0.3,
      sheenColor: new THREE.Color(0xFFDDCC),
      envMapIntensity: isHighRarity ? 1.0 : 0.6,
      side: THREE.DoubleSide
    })

    const mesh = new THREE.Mesh(geometry, mat)
    mesh.name = 'potteryMesh'
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.pottery.add(mesh)

    // 底部封口
    const bottomRadius = profile[0] * scale
    const bottomGeom = new THREE.CircleGeometry(bottomRadius, 64)
    bottomGeom.rotateX(-Math.PI / 2)
    const bottomMesh = new THREE.Mesh(bottomGeom, mat)
    bottomMesh.position.y = 0
    this.pottery.add(bottomMesh)

    // 应用 bands 纹样
    this.applyBands(profile, heightOffsets, totalHeight, scale)

    // 茶壶有壶嘴 + 壶柄
    if (shapeName === 'teapot') {
      createTeapotExtras(this.pottery, mat, totalHeight, scale)
    }

    this.pottery.position.y = 0.04
    this.scene.add(this.pottery)
  }

  private applyBands(profile: number[], heightOffsets: number[], totalHeight: number, scale: number) {
    if (!this.entry?.bands) return
    const profileLength = profile.length
    for (const band of bandConfigs) {
      const applied = this.entry.bands[band.id]
      // 跳过既没有纹样也没有底图釉色的 band
      if (!applied) continue
      const hasPattern = !!applied.patternId
      const baseGlaze = applied.baseId ? findGlazeBase(applied.baseId) : null
      const hasBase = baseGlaze && baseGlaze.id !== 'raw'
      if (!hasPattern && !hasBase) continue

      const startIdx = Math.round((band.pointStart / 16) * (profileLength - 1))
      const endIdx = Math.min(Math.round((band.pointEnd / 16) * (profileLength - 1)), profileLength - 1)
      const bandPoints: THREE.Vector2[] = []
      for (let i = startIdx; i <= endIdx; i++) {
        const baseY = (i / (profileLength - 1)) * totalHeight
        const offsetY = (heightOffsets[i] || 0) * scale
        bandPoints.push(new THREE.Vector2(profile[i] * scale, baseY + offsetY))
      }
      if (bandPoints.length < 2) continue

      const bandGeo = new THREE.LatheGeometry(bandPoints, 96)
      bandGeo.computeVertexNormals()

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
        const baseMesh = new THREE.Mesh(bandGeo, baseMat)
        baseMesh.scale.set(1.005, 1.0, 1.005)
        baseMesh.name = `band_base_${band.id}`
        this.pottery.add(baseMesh)
      }

      // 纹样层：加载纹样贴图纹理
      if (hasPattern) {
        const bandMesh = new THREE.Mesh(bandGeo.clone(), new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.85,
          metalness: 0,
          transparent: true,
          opacity: applied.opacity,
          side: THREE.FrontSide,
          depthWrite: false,
        }))
        bandMesh.scale.set(1.010, 1.0, 1.010)
        bandMesh.name = `band_${band.id}`
        this.pottery.add(bandMesh)

        // 如果有纹样图片 URL，加载纹理贴图
        if (applied.patternImage) {
          const texLoader = new THREE.TextureLoader()
          texLoader.load(applied.patternImage, (texture) => {
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            texture.repeat.set(4, 1)
            texture.colorSpace = THREE.SRGBColorSpace
            const mat = bandMesh.material as THREE.MeshPhysicalMaterial
            mat.map = texture
            mat.needsUpdate = true
          })
        }
      }
    }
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
    this.camera.aspect = window.innerWidth / window.innerHeight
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
initAuth()
const params = new URLSearchParams(window.location.search)
const id = params.get('id')
const source = params.get('source')

if (!id) {
  showNotFound()
} else if (source === 'cloud' && isLoggedIn()) {
  // 从云端加载作品
  const headers = getAuthHeaders()
  fetch(`/api/works/${encodeURIComponent(id)}`, { headers })
    .then(res => res.json())
    .then((data: { work?: { profile: number[]; height_offsets?: number[]; shape_name: string; bands?: unknown; result?: unknown } }) => {
      if (!data.work) {
        showNotFound()
        return
      }
      // 转换云端数据为 ArchiveEntry 格式
      const entry: ArchiveEntry = {
        id,
        profile: data.work.profile,
        heightOffsets: data.work.height_offsets,
        shape: data.work.shape_name,
        color: 'clay1',
        bands: (data.work.bands ?? {}) as ArchiveEntry['bands'],
        result: (data.work.result || { rarity: 'N', glazeName: '素瓷', glazeSubtitle: '', glazeColor: 0x888888, cultureText: '', cultureOrigin: '' }) as ArchiveEntry['result'],
        createdAt: Date.now(),
      }
      new ShowcaseApp(entry)
    })
    .catch(() => showNotFound())
} else {
  const archive = loadArchive()
  const entry = archive.find(e => e.id === id)
  if (!entry) {
    showNotFound()
  } else {
    new ShowcaseApp(entry)
  }
}
