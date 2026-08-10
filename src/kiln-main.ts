import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  type KilnInput,
  type KilnResult,
  glazeMatrix,
  rarityTable,
  cultureEggs,
  rarityLabels,
} from './data/kiln-data'
import { getPerfTier } from './shared/mobile-detect'
import { colorConfigs } from './data/color-configs'
import { shapePresets } from './data/shape-presets'
import { bandConfigs } from './data/band-configs'
import { initAuth, isLoggedIn, getAuthHeaders } from './shared/auth-module'
import {
  loadSession,
  clearSession,
  addToArchive,
  type PotterySession,
  type ArchiveEntry,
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
  private kilnChamber!: THREE.Group
  private fireParticles!: THREE.Points
  private smokeParticles!: THREE.Points
  private kilnInput: KilnInput = { clay: 'kaolin', tempCurve: 'slow', atmosphere: 'oxidation' }
  private animationPhase: 'idle' | 'closing' | 'burning' | 'opening' | 'revealing' | 'done' = 'idle'
  private phaseTimer = 0
  private kilnDoor!: THREE.Mesh
  private potteryMaterial!: THREE.MeshPhysicalMaterial
  private resultMaterial!: THREE.MeshPhysicalMaterial
  private kilnSession: PotterySession | null = null
  private userProfile: number[] = []

  constructor() {
    this.init()
  }

  private init() {
    this.setupScene()
    this.setupCamera()
    this.setupRenderer()
    this.setupLights()
    this.setupControls()
    this.createKiln()
    this.createPottery()
    this.createFireSystem()
    this.bindEvents()
    this.animate()
  }

  private setupScene() {
    this.scene = new THREE.Scene()
    this.scene.fog = new THREE.FogExp2(0x1A0F0A, 0.08)
  }

  private setupCamera() {
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100)
    this.camera.position.set(0, 1.5, 6)
  }

  private setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPerfTier().pixelRatioCap))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.8
    this.renderer.setClearColor(0x0A0604)

    const container = document.getElementById('kilnCanvas')!
    container.appendChild(this.renderer.domElement)
  }

  private setupLights() {
    this.scene.add(new THREE.AmbientLight(0x221008, 0.5))

    // 窑内火光（初始微弱）
    const fireLight = new THREE.PointLight(0xFF6600, 0, 15)
    fireLight.position.set(0, 1, 0)
    fireLight.name = 'fireLight'
    this.scene.add(fireLight)

    // 顶部弱光
    const topLight = new THREE.DirectionalLight(0xFFE4C4, 0.3)
    topLight.position.set(0, 5, 3)
    this.scene.add(topLight)
  }

  private setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.05
    this.controls.target.set(0, 0.5, 0)
    this.controls.enabled = false // 开窑期间禁用
    this.controls.update()
  }

  // ========== 窑炉 3D ==========

  private createKiln() {
    this.kilnChamber = new THREE.Group()

    const kilnMat = new THREE.MeshStandardMaterial({
      color: 0x5C3A1E,
      roughness: 0.9,
      metalness: 0.05,
    })

    const kilnDarkMat = new THREE.MeshStandardMaterial({
      color: 0x3A2210,
      roughness: 0.95,
      metalness: 0.02,
    })

    // 窑体 - 半圆柱
    const bodyGeo = new THREE.CylinderGeometry(2, 2.2, 3, 32, 1, false, 0, Math.PI)
    const body = new THREE.Mesh(bodyGeo, kilnMat)
    body.position.y = 1.5
    body.rotation.y = Math.PI
    this.kilnChamber.add(body)

    // 窑顶 - 半球
    const topGeo = new THREE.SphereGeometry(2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2)
    const top = new THREE.Mesh(topGeo, kilnDarkMat)
    top.position.y = 3
    top.scale.y = 0.5
    this.kilnChamber.add(top)

    // 窑底
    const floorGeo = new THREE.CircleGeometry(2.2, 32)
    const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ color: 0x2A1A0A, roughness: 0.95 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = 0.01
    this.kilnChamber.add(floor)

    // 后墙
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.5), kilnDarkMat)
    backWall.position.set(0, 1.75, 0)
    this.kilnChamber.add(backWall)

    // 窑门（可动）
    const doorGeo = new THREE.PlaneGeometry(3.2, 3)
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x6B4422,
      roughness: 0.8,
      metalness: 0.1,
      side: THREE.DoubleSide,
    })
    this.kilnDoor = new THREE.Mesh(doorGeo, doorMat)
    this.kilnDoor.position.set(0, 1.5, -0.01)
    this.kilnDoor.name = 'kilnDoor'
    this.kilnChamber.add(this.kilnDoor)

    // 窑门装饰
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x4A2E15, roughness: 0.7, metalness: 0.2 })
    // 左框
    const leftFrame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.15), frameMat)
    leftFrame.position.set(-1.7, 1.6, 0)
    this.kilnChamber.add(leftFrame)
    // 右框
    const rightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.2, 0.15), frameMat)
    rightFrame.position.set(1.7, 1.6, 0)
    this.kilnChamber.add(rightFrame)
    // 顶框
    const topFrame = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.2, 0.15), frameMat)
    topFrame.position.set(0, 3.1, 0)
    this.kilnChamber.add(topFrame)

    // 窑内火床
    const bedGeo = new THREE.BoxGeometry(3, 0.2, 1.5)
    const bed = new THREE.Mesh(bedGeo, new THREE.MeshStandardMaterial({ color: 0x1A0A04, roughness: 0.9 }))
    bed.position.set(0, 0.1, -0.5)
    this.kilnChamber.add(bed)

    // 窑壁内衬（耐火砖效果）
    const innerMat = new THREE.MeshStandardMaterial({ color: 0x1E1008, roughness: 0.95 })
    const innerWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.1, 2.9, 32, 1, false, 0, Math.PI),
      innerMat
    )
    innerWall.position.y = 1.5
    innerWall.rotation.y = Math.PI
    this.kilnChamber.add(innerWall)

    this.kilnChamber.position.z = 0
    this.scene.add(this.kilnChamber)
  }

  // ========== 陶艺 3D ==========

  private createPottery() {
    this.pottery = new THREE.Group()

    // 从 session 读用户在拉坯/上釉页捏好的作品
    this.kilnSession = loadSession()
    const sessionProfile = (this.kilnSession?.profile.length ?? 0) >= 6
      ? this.kilnSession!.profile
      : [0.8, 0.85, 0.9, 1.2, 1.6, 1.8, 1.7, 1.5, 1.2, 0.9, 0.7, 0.6, 0.5, 0.55, 0.65, 0.75, 0.7]
    this.userProfile = sessionProfile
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

    const geometry = new THREE.LatheGeometry(points, 64)
    geometry.computeVertexNormals()

    this.potteryMaterial = new THREE.MeshPhysicalMaterial({
      color: sessionColor,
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

    // 底部封口
    const bottomRadius = sessionProfile[0] * 0.7
    const bottomGeom = new THREE.CircleGeometry(bottomRadius, 64)
    bottomGeom.rotateX(-Math.PI / 2)
    const bottomMesh = new THREE.Mesh(bottomGeom, this.potteryMaterial)
    bottomMesh.position.y = 0
    this.pottery.add(bottomMesh)

    // 把上釉页选的纹样作为叠加层加到陶器上
    this.applySessionBands(sessionProfile, heightOffsets)

    // 茶壶有壶嘴 + 壶柄
    if (shapeName === 'teapot') {
      createTeapotExtras(this.pottery, this.potteryMaterial, totalHeight, 0.7)
    }

    this.pottery.position.set(0, 0.25, -0.3)
    this.pottery.visible = false // 开窑后才显示
    this.scene.add(this.pottery)
  }

  /** 把 session.bands 里的纹样还原为 3D 叠加几何体 */
  private applySessionBands(profile: number[], heightOffsets?: number[]) {
    if (!this.kilnSession?.bands) return
    const profileLength = profile.length
    const shapeName = this.kilnSession?.shape || 'bottle'
    const preset = shapePresets[shapeName]
    const totalHeight = (preset ? preset.height : 1.7) * 0.7
    const offsets = heightOffsets ?? new Array(profileLength).fill(0)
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
      const bandPoints: THREE.Vector2[] = []
      for (let i = startIdx; i <= endIdx; i++) {
        const baseY = (i / (profileLength - 1)) * totalHeight
        const offsetY = (offsets[i] || 0) * 0.7
        bandPoints.push(new THREE.Vector2(profile[i] * 0.7, baseY + offsetY))
      }
      if (bandPoints.length < 2) continue

      const bandGeometry = new THREE.LatheGeometry(bandPoints, 64)
      bandGeometry.computeVertexNormals()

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
        const baseMesh = new THREE.Mesh(bandGeometry, baseMat)
        baseMesh.scale.set(1.005, 1.0, 1.005)
        baseMesh.name = `kiln_band_base_${band.id}`
        this.pottery.add(baseMesh)
      }

      // 纹样层：加载纹样贴图纹理
      if (hasPattern) {
        const bandMesh = new THREE.Mesh(bandGeometry.clone(), new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.9,
          metalness: 0.0,
          transparent: true,
          opacity: applied.opacity,
          side: THREE.FrontSide,
          depthWrite: false,
        }))
        bandMesh.scale.set(1.010, 1.0, 1.010)
        bandMesh.name = `kiln_band_${band.id}`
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

  // ========== 火焰粒子系统 ==========

  private createFireSystem() {
    // 火焰粒子
    const fireCount = getPerfTier().particleCount
    const firePositions = new Float32Array(fireCount * 3)
    const fireSizes = new Float32Array(fireCount)
    const fireColors = new Float32Array(fireCount * 3)

    for (let i = 0; i < fireCount; i++) {
      this.resetFireParticle(firePositions, fireSizes, fireColors, i)
    }

    const fireGeo = new THREE.BufferGeometry()
    fireGeo.setAttribute('position', new THREE.BufferAttribute(firePositions, 3))
    fireGeo.setAttribute('size', new THREE.BufferAttribute(fireSizes, 1))
    fireGeo.setAttribute('aColor', new THREE.BufferAttribute(fireColors, 3))

    const fireMat = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })

    this.fireParticles = new THREE.Points(fireGeo, fireMat)
    this.fireParticles.position.set(0, 0.3, -0.3)
    this.scene.add(this.fireParticles)

    // 烟雾粒子
    const smokeCount = Math.floor(getPerfTier().particleCount / 4)
    const smokePositions = new Float32Array(smokeCount * 3)
    const smokeSizes = new Float32Array(smokeCount)

    for (let i = 0; i < smokeCount; i++) {
      smokePositions[i * 3] = (Math.random() - 0.5) * 2
      smokePositions[i * 3 + 1] = Math.random() * 3 + 3
      smokePositions[i * 3 + 2] = (Math.random() - 0.5) * 1
      smokeSizes[i] = Math.random() * 0.3 + 0.1
    }

    const smokeGeo = new THREE.BufferGeometry()
    smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePositions, 3))
    smokeGeo.setAttribute('size', new THREE.BufferAttribute(smokeSizes, 1))

    const smokeMat = new THREE.PointsMaterial({
      size: 0.3,
      color: 0x888888,
      transparent: true,
      opacity: 0,
      blending: THREE.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true,
    })

    this.smokeParticles = new THREE.Points(smokeGeo, smokeMat)
    this.scene.add(this.smokeParticles)
  }

  private resetFireParticle(positions: Float32Array, sizes: Float32Array, colors: Float32Array, index: number) {
    const i3 = index * 3
    positions[i3] = (Math.random() - 0.5) * 2
    positions[i3 + 1] = Math.random() * 0.2
    positions[i3 + 2] = (Math.random() - 0.5) * 1.2

    sizes[index] = Math.random() * 0.06 + 0.02

    // 火焰色：红 → 橙 → 金
    const t = Math.random()
    if (t < 0.4) {
      colors[i3] = 1.0; colors[i3 + 1] = 0.2 + Math.random() * 0.2; colors[i3 + 2] = 0.0
    } else if (t < 0.8) {
      colors[i3] = 1.0; colors[i3 + 1] = 0.5 + Math.random() * 0.3; colors[i3 + 2] = 0.0
    } else {
      colors[i3] = 1.0; colors[i3 + 1] = 0.85 + Math.random() * 0.15; colors[i3 + 2] = 0.3 + Math.random() * 0.3
    }
  }

  private updateFireParticles(dt: number) {
    if (this.animationPhase !== 'burning' && this.animationPhase !== 'closing') return

    const positions = this.fireParticles.geometry.attributes.position.array as Float32Array
    const count = positions.length / 3

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      // 向上飘动
      positions[i3 + 1] += (0.02 + Math.random() * 0.04) * dt * 60
      // 横向抖动
      positions[i3] += (Math.random() - 0.5) * 0.02 * dt * 60
      positions[i3 + 2] += (Math.random() - 0.5) * 0.01 * dt * 60

      // 超出范围则重置
      if (positions[i3 + 1] > 2.5) {
        positions[i3] = (Math.random() - 0.5) * 2
        positions[i3 + 1] = Math.random() * 0.2
        positions[i3 + 2] = (Math.random() - 0.5) * 1.2
      }
    }

    this.fireParticles.geometry.attributes.position.needsUpdate = true
  }

  private updateSmokeParticles(dt: number) {
    if (this.animationPhase !== 'opening' && this.animationPhase !== 'revealing') return

    const positions = this.smokeParticles.geometry.attributes.position.array as Float32Array
    const count = positions.length / 3

    for (let i = 0; i < count; i++) {
      const i3 = i * 3
      positions[i3 + 1] += 0.015 * dt * 60
      positions[i3] += (Math.random() - 0.5) * 0.005 * dt * 60
      if (positions[i3 + 1] > 8) {
        positions[i3] = (Math.random() - 0.5) * 2
        positions[i3 + 1] = 3 + Math.random()
        positions[i3 + 2] = (Math.random() - 0.5) * 1
      }
    }

    this.smokeParticles.geometry.attributes.position.needsUpdate = true
  }

  // ========== 窑变算法 ==========

  private computeKilnResult(): KilnResult {
    const { clay, tempCurve, atmosphere } = this.kilnInput

    // Step 1: 查基础釉色
    const glazePool = glazeMatrix[clay]?.[atmosphere] || glazeMatrix.kaolin.oxidation
    const baseGlaze = glazePool[Math.floor(Math.random() * glazePool.length)]

    // Step 2: 环境扰动（快烧增加随机性）
    const noise = tempCurve === 'fast' ? 0.25 : 0.1
    const perturbedColor = this.perturbColor(baseGlaze.color, noise)

    // Step 3: 稀有度判定（多变量耦合）
    // - 快烧略提升稀有概率
    // - 还原气氛略提升稀有概率
    // - 长石胎土略提升稀有概率
    let rarityBoost = 0
    if (tempCurve === 'fast') rarityBoost += 0.03
    if (atmosphere === 'reduction') rarityBoost += 0.05
    if (clay === 'feldspar') rarityBoost += 0.04

    // 节气加成（模拟真实日期）
    const month = new Date().getMonth()
    const isSolarTerm = [1, 3, 5, 7, 9, 11].includes(month) // 简化：双月有节气
    if (isSolarTerm) rarityBoost += 0.02

    const roll = Math.random()
    let rarity: KilnResult['rarity'] = 'N'
    for (const entry of rarityTable) {
      if (roll < entry.cumProb + rarityBoost) {
        rarity = entry.rarity
        break
      }
    }
    // 最高只能是 UR
    if (rarity === 'UR' && roll > 0.998 + rarityBoost) rarity = 'SSR'

    // Step 4: 选文化彩蛋
    const eggs = cultureEggs[rarity] || cultureEggs.N
    const egg = eggs[Math.floor(Math.random() * eggs.length)]

    // SSR/UR 特殊釉名
    let glazeName = baseGlaze.name
    if (rarity === 'SSR') {
      glazeName = ['曜变天目', '郎窑红', '汝窑天青'][Math.floor(Math.random() * 3)]
    } else if (rarity === 'UR') {
      glazeName = '千窑一梦·绝色'
    }

    return {
      rarity,
      glazeName,
      glazeSubtitle: `${rarityLabels[rarity]} · ${clay === 'kaolin' ? '高岭土' : clay === 'porcelain' ? '瓷石' : '长石'} · ${atmosphere === 'oxidation' ? '氧化' : '还原'}烧`,
      glazeColor: perturbedColor,
      cultureText: egg.text,
      cultureOrigin: egg.origin,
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

  // ========== 开窑动画序列 ==========

  private startKilnAnimation() {
    const result = this.computeKilnResult()
    this.animationPhase = 'closing'
    this.phaseTimer = 0

    const hud = document.getElementById('kilnHud')!
    hud.classList.add('active')

    // 动画时间轴
    // 0~1.2s: 窑门关闭 + 火焰喷涌
    // 1.2~2.0s: 温度飙升
    // 2.0~2.8s: 窑门开启 + 烟雾
    // 2.8~3.5s: 作品升起 + 稀有度弹出
    // 3.5~4.0s: 彩蛋卡片

    const clock = new THREE.Clock()

    const animateSequence = () => {
      const dt = clock.getDelta()
      this.phaseTimer += dt

      // 更新粒子
      this.updateFireParticles(dt)
      this.updateSmokeParticles(dt)

      // ===== Phase 1: 窑门关闭 (0~1.2s) =====
      if (this.phaseTimer <= 1.2) {
        const progress = Math.min(1, this.phaseTimer / 1.0)

        // 窑门下降关闭
        this.kilnDoor.position.y = 1.5 - progress * 1.5
        ;(this.kilnDoor.material as THREE.MeshPhysicalMaterial).opacity = 1 - progress * 0.3

        // 火焰渐起
        const fireMat = this.fireParticles.material as THREE.PointsMaterial
        fireMat.opacity = progress * 0.9

        // 火光增强
        const fireLight = this.scene.getObjectByName('fireLight') as THREE.PointLight
        if (fireLight) fireLight.intensity = progress * 5

        // 阶段文字
        this.showStageText('窑门关闭', this.phaseTimer < 1.0)
      }

      // ===== Phase 2: 温度飙升 (1.2~2.0s) =====
      else if (this.phaseTimer <= 2.0) {
        const progress = (this.phaseTimer - 1.2) / 0.8
        this.showStageText('', false)

        // 温度计
        const thermo = document.getElementById('thermometer')!
        thermo.classList.add('visible')

        const thermoFill = document.getElementById('thermoFill')!
        thermoFill.style.height = `${progress * 100}%`

        const thermoValue = document.getElementById('thermoValue')!
        thermoValue.textContent = String(Math.round(25 + progress * 1275))

        // 火光脉动
        const fireLight = this.scene.getObjectByName('fireLight') as THREE.PointLight
        if (fireLight) fireLight.intensity = 5 + Math.sin(this.phaseTimer * 15) * 2

        // 窑体微颤
        this.kilnChamber.position.x = Math.sin(this.phaseTimer * 30) * 0.003
      }

      // ===== Phase 3: 窑门开启 (2.0~2.8s) =====
      else if (this.phaseTimer <= 2.8) {
        const progress = (this.phaseTimer - 2.0) / 0.8

        // 窑门上升
        this.kilnDoor.position.y = -progress * 1.5

        // 火焰渐弱
        const fireMat = this.fireParticles.material as THREE.PointsMaterial
        fireMat.opacity = Math.max(0, 0.9 * (1 - progress))

        // 烟雾渐起
        const smokeMat = this.smokeParticles.material as THREE.PointsMaterial
        smokeMat.opacity = progress * 0.5

        // 温度计淡出
        const thermo = document.getElementById('thermometer')!
        thermo.style.opacity = String(1 - progress)

        // 烟雾遮罩
        const smokeOverlay = document.getElementById('smokeOverlay')!
        smokeOverlay.classList.add('visible')
        smokeOverlay.style.opacity = String(progress * 0.8)

        this.showStageText('开窑', progress < 0.5)

        // 窑体归位
        this.kilnChamber.position.x = 0
      }

      // ===== Phase 4: 作品升起 (2.8~3.5s) =====
      else if (this.phaseTimer <= 3.5) {
        const progress = (this.phaseTimer - 2.8) / 0.7

        // 烟雾消散
        const smokeOverlay = document.getElementById('smokeOverlay')!
        smokeOverlay.style.opacity = String(Math.max(0, 0.8 * (1 - progress)))

        const smokeMat = this.smokeParticles.material as THREE.PointsMaterial
        smokeMat.opacity = Math.max(0, 0.5 * (1 - progress))

        // 显示陶艺 + 应用窑变釉色
        this.pottery.visible = true
        this.pottery.position.y = 0.25 + progress * 1.5

        // 应用窑变结果材质
        if (progress > 0.1 && !this.resultMaterial) {
          this.resultMaterial = new THREE.MeshPhysicalMaterial({
            color: result.glazeColor,
            roughness: result.rarity === 'N' ? 0.5 : 0.3,
            metalness: result.rarity === 'SSR' || result.rarity === 'UR' ? 0.15 : 0.05,
            clearcoat: result.rarity === 'SSR' || result.rarity === 'UR' ? 0.6 : 0.3,
            clearcoatRoughness: 0.2,
            sheen: result.rarity === 'SSR' || result.rarity === 'UR' ? 0.5 : 0.2,
            sheenRoughness: 0.3,
            sheenColor: new THREE.Color(0xFFDDCC),
            envMapIntensity: result.rarity === 'SSR' || result.rarity === 'UR' ? 1.0 : 0.5,
          })
          const potteryMesh = this.pottery.getObjectByName('potteryMesh') as THREE.Mesh | undefined
          if (potteryMesh) potteryMesh.material = this.resultMaterial
        }

        // 陶艺旋转
        this.pottery.rotation.y += 0.03

        // 光照恢复
        const fireLight = this.scene.getObjectByName('fireLight') as THREE.PointLight
        if (fireLight) {
          fireLight.intensity = 2 + Math.sin(this.phaseTimer * 5) * 0.5
          fireLight.color.set(result.rarity === 'SSR' || result.rarity === 'UR' ? 0xFFD700 : 0xFFE4C4)
        }

        this.showStageText('', false)
      }

      // ===== Phase 5: 稀有度弹出 (3.5s+) =====
      else if (this.animationPhase !== 'done') {
        this.animationPhase = 'done'
        this.pottery.rotation.y = 0

        // 清除所有临时效果
        const smokeOverlay = document.getElementById('smokeOverlay')!
        smokeOverlay.classList.remove('visible')
        smokeOverlay.style.opacity = '0'

        const fireMat = this.fireParticles.material as THREE.PointsMaterial
        fireMat.opacity = 0

        const smokeMat = this.smokeParticles.material as THREE.PointsMaterial
        smokeMat.opacity = 0

        // 启用轨道控制
        this.controls.enabled = true

        // 显示结果
        this.showResult(result)
      }

      if (this.animationPhase !== 'done') {
        requestAnimationFrame(animateSequence)
      }
    }

    // 先关闭参数面板
    const prePanel = document.getElementById('preKilnPanel')!
    prePanel.classList.add('hidden')

    requestAnimationFrame(animateSequence)
  }

  private showStageText(text: string, visible: boolean) {
    const el = document.getElementById('stageText')!
    el.textContent = text
    el.classList.toggle('visible', visible)
  }

  private showResult(result: KilnResult) {
    const panel = document.getElementById('resultPanel')!
    panel.classList.add('visible')

    // 稀有度星星
    const starsEl = document.getElementById('rarityStars')!
    const starCount = { N: 1, R: 2, SR: 3, SSR: 4, UR: 6 }[result.rarity]
    const starColor = { N: '#888', R: '#6495ED', SR: '#BA55D3', SSR: '#DAA520', UR: '#FF4500' }[result.rarity]
    starsEl.innerHTML = Array(starCount).fill(0).map((_, i) =>
      `<span class="star" style="color:${starColor}; animation-delay:${0.1 + i * 0.15}s">★</span>`
    ).join('')
    // 延迟触发动画
    setTimeout(() => {
      starsEl.querySelectorAll('.star').forEach(s => s.classList.add('show'))
    }, 100)

    // 稀有度徽章
    const badge = document.getElementById('rarityBadge')!
    badge.textContent = `${result.rarity} · ${rarityLabels[result.rarity]}`
    badge.className = `rarity-badge rarity-${result.rarity}`

    // 釉名
    document.getElementById('glazeName')!.textContent = result.glazeName
    document.getElementById('glazeSubtitle')!.textContent = result.glazeSubtitle

    // 文化彩蛋
    document.getElementById('cultureText')!.textContent = result.cultureText
    document.getElementById('cultureOrigin')!.textContent = `🏛️ ${result.cultureOrigin}`

    // ★ 保存窑变纹样到 localStorage
    this.saveKilnPattern(result)

    // ★ 保存完整作品到"我的窑藏"
    if (this.kilnSession) {
      const archiveEntry = addToArchive({
        profile: this.kilnSession.profile,
        heightOffsets: this.kilnSession.heightOffsets,
        shape: this.kilnSession.shape,
        color: this.kilnSession.color,
        glazeBaseId: this.kilnSession.glazeBaseId,
        bands: this.kilnSession.bands ?? {},
        result: {
          rarity: result.rarity,
          glazeName: result.glazeName,
          glazeSubtitle: result.glazeSubtitle,
          glazeColor: result.glazeColor,
          cultureText: result.cultureText,
          cultureOrigin: result.cultureOrigin,
        },
      })

      // 如果已登录，同步到云端
      if (isLoggedIn()) {
        this.syncToCloud(archiveEntry)
      }

      // 清空当前 session，下次重新捏
      clearSession()
    }
  }

  /** 将窑变结果保存为可用纹样 */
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
      const raw = localStorage.getItem(STORAGE_KEY)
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
      localStorage.setItem(STORAGE_KEY, JSON.stringify(unlocked))
    } catch { /* ignore */ }
  }

  /** 同步作品到云端 */
  private async syncToCloud(entry: ArchiveEntry) {
    try {
      const headers = getAuthHeaders()
      if (!headers['Authorization']) return

      const shapeNames: Record<string, string> = {
        bottle: '花瓶', bowl: '碗', cup: '杯', teapot: '茶壶', sculpture: '雕塑'
      }
      const title = `${shapeNames[entry.shape] || entry.shape} · ${entry.result?.glazeName || '素瓷'}`

      await fetch('/api/works', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title,
          shape_name: entry.shape,
          profile: entry.profile,
          height_offsets: entry.heightOffsets,
          bands: entry.bands,
          result: entry.result,
          rarity: entry.result?.rarity || 'N',
        }),
      })
    } catch {
      // 云端同步失败不影响本地使用
    }
  }

  // ========== 事件绑定 ==========

  private bindEvents() {
    // 参数选择
    this.setupOptionGroup('clayOptions', 'clay')
    this.setupOptionGroup('tempOptions', 'temp')
    this.setupOptionGroup('atmosOptions', 'atmos')

    // 点火按钮
    document.getElementById('fireBtn')?.addEventListener('click', () => {
      this.startKilnAnimation()
    })

    // 再烧一窑
    document.getElementById('reFireBtn')?.addEventListener('click', () => {
      window.location.reload()
    })

    // 分享
    document.getElementById('shareBtn')?.addEventListener('click', () => {
      alert('分享功能开发中...\n\n将生成带唯一ID的分享海报，含二维码可直接跳转创作页。')
    })

    // 去我的窑藏
    document.getElementById('toArchiveBtn')?.addEventListener('click', () => {
      try {
        if (window.top && window.top !== window.self) {
          window.top.location.href = '/archive.html'
        } else {
          window.location.href = '/archive.html'
        }
      } catch {
        window.location.href = '/archive.html'
      }
    })

    // 窗口调整
    window.addEventListener('resize', () => this.onResize())
  }

  private setupOptionGroup(containerId: string, paramKey: string) {
    const container = document.getElementById(containerId)
    if (!container) return

    container.querySelectorAll('.param-option').forEach(option => {
      option.addEventListener('click', () => {
        container.querySelectorAll('.param-option').forEach(o => o.classList.remove('active'))
        option.classList.add('active')

        const value = (option as HTMLElement).dataset[paramKey]
        if (value) {
          if (paramKey === 'clay') this.kilnInput.clay = value as KilnInput['clay']
          else if (paramKey === 'temp') this.kilnInput.tempCurve = value as KilnInput['tempCurve']
          else if (paramKey === 'atmos') this.kilnInput.atmosphere = value as KilnInput['atmosphere']
        }
      })
    })
  }

  private onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(window.innerWidth, window.innerHeight)
  }

  // ========== 渲染循环 ==========

  private animate() {
    requestAnimationFrame(() => this.animate())

    // 陶艺持续慢旋
    if (this.pottery.visible && this.animationPhase === 'done') {
      this.pottery.rotation.y += 0.005
    }

    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}

initAuth()
new KilnApp()
