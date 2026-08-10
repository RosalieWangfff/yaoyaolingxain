import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { PATTERNS, type PatternData } from './data/glaze-patterns'
import { bandConfigs } from './data/band-configs'
import { getPerfTier } from './shared/mobile-detect'
import { colorConfigs } from './data/color-configs'
import { shapePresets } from './data/shape-presets'
import { saveSession, loadSession, type AppliedBand } from './shared/session-store'
import { createTeapotExtras } from './shared/teapot-extras'
import { initAuth } from './shared/auth-module'
import { GLAZE_BASES, DEFAULT_BASE_ID, findGlazeBase } from './data/glaze-bases'

interface BandState {
  pattern: PatternData | null
  textureUrl: string | null
  baseMesh: THREE.Mesh | null      // 底图色 mesh（略靠内，scale 1.005）
  baseMaterial: THREE.MeshPhysicalMaterial | null
  patternMesh: THREE.Mesh | null   // 纹样贴图 mesh（略靠外，scale 1.010）
  patternMaterial: THREE.MeshPhysicalMaterial | null
  baseId: string  // 每个 band 独立的底图釉色
}

class GlazeApp {
  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private controls!: OrbitControls
  private pottery!: THREE.Group
  private potteryMaterial!: THREE.MeshPhysicalMaterial
  private potteryProfile: number[] = []
  private heightOffsets: number[] = []
  private selectedBand: string = 'belly'
  private bandStates: Map<string, BandState> = new Map()
  private patternOpacity = 0.7
  private currentCategory = 'all'
  private customTextureUrl: string | null = null
  private textureCache: Map<string, THREE.Texture> = new Map()
  private textureLoader: THREE.TextureLoader = new THREE.TextureLoader()
  // 双层选择：底图（全局）+ 纹样（按 band）
  private currentBaseId: string = DEFAULT_BASE_ID
  private currentLayer: 'base' | 'pattern' = 'pattern'

  constructor() {
    this.init()
  }

  private init() {
    this.setupScene()
    this.setupCamera()
    this.setupRenderer()
    this.setupLights()
    this.setupControls()
    this.createPottery()
    this.setupEvents()
    this.renderBandSelector()
    this.renderBaseGrid()
    this.renderPatternList()
    this.animate()
  }

  private setupScene() {
    this.scene = new THREE.Scene()
  }

  private setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    )
    this.camera.position.set(0, 0, 5)
  }

  private setupRenderer() {
    const canvas = document.getElementById('pottery-canvas') as HTMLCanvasElement
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    })
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, getPerfTier().pixelRatioCap))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.0
  }

  private setupLights() {
    const ambient = new THREE.AmbientLight(0xFFF8F0, 0.7)
    this.scene.add(ambient)

    const main = new THREE.DirectionalLight(0xFFE4C4, 1.5)
    main.position.set(-4, 6, 5)
    this.scene.add(main)

    const fill = new THREE.DirectionalLight(0xE6F0FF, 0.4)
    fill.position.set(3, 3, -2)
    this.scene.add(fill)

    const top = new THREE.DirectionalLight(0xFFFFFF, 0.6)
    top.position.set(0, 8, 0)
    this.scene.add(top)

    const bottom = new THREE.DirectionalLight(0xFFDDCC, 0.3)
    bottom.position.set(0, -3, 2)
    this.scene.add(bottom)
  }

  private setupControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.dampingFactor = 0.05
    this.controls.minDistance = 2
    this.controls.maxDistance = 8
    // 限制极角：防止翻转到底部看不到模型
    this.controls.minPolarAngle = 0.2
    this.controls.maxPolarAngle = Math.PI - 0.2
    // 禁止平移，防止模型移出视野
    this.controls.enablePan = false
    this.controls.target.set(0, 0.5, 0)
    this.controls.update()
  }

  private initPotteryProfile() {
    // 优先从 session 读用户在拉坯页捏好的形状
    const session = loadSession()
    if (session && session.profile.length > 0) {
      this.potteryProfile = [...session.profile]
      this.heightOffsets = session.heightOffsets ? [...session.heightOffsets] : new Array(session.profile.length).fill(0)
      return
    }
    // 没有 session 时用默认形状
    this.potteryProfile = [
      0.8, 0.85, 0.9,
      1.2, 1.6, 1.8,
      1.7, 1.5, 1.2,
      0.9, 0.7, 0.6,
      0.5, 0.55, 0.65,
      0.75, 0.7
    ]
    this.heightOffsets = new Array(this.potteryProfile.length).fill(0)
  }

  /** 把当前 band 状态写回 session */
  private persistBandsToSession() {
    const bands: Record<string, AppliedBand> = {}
    for (const [bandId, state] of this.bandStates) {
      bands[bandId] = {
        patternId: state.pattern?.id || '',
        patternName: state.pattern?.name || '',
        patternColor: state.pattern?.dynasty || '',
        patternOrigin: state.pattern?.dynasty || '',
        opacity: state.patternMaterial?.opacity ?? this.patternOpacity,
        baseId: state.baseId,
        patternImage: state.pattern?.image || state.textureUrl || undefined,
      }
    }
    saveSession({ bands })
  }

  private createPottery() {
    this.pottery = new THREE.Group()
    this.initPotteryProfile()

    const session = loadSession()
    const shapeName = session?.shape || 'bottle'
    const preset = shapePresets[shapeName]
    const totalHeight = (preset ? preset.height : 2.4) * 0.7  // 统一缩放 0.7
    const profileLength = this.potteryProfile.length
    // 确保偏移数组与 profile 同长度
    while (this.heightOffsets.length < profileLength) this.heightOffsets.push(0)

    // 主体陶器 - 底部从 y=0 开始（不穿模）
    const points: THREE.Vector2[] = []
    for (let i = 0; i < profileLength; i++) {
      const baseY = (i / (profileLength - 1)) * totalHeight
      const offsetY = (this.heightOffsets[i] || 0) * 0.7
      points.push(new THREE.Vector2(this.potteryProfile[i] * 0.7, baseY + offsetY))
    }

    const geometry = new THREE.LatheGeometry(points, 64)
    geometry.computeVertexNormals()

    // 从 session 读用户在拉坯页选的陶土颜色，再让"底图釉色"覆盖（如果有）
    if (session?.glazeBaseId) {
      this.currentBaseId = session.glazeBaseId
    }
    const baseGlaze = findGlazeBase(this.currentBaseId)
    let bodyColor: number | string
    if (baseGlaze && baseGlaze.id !== 'raw') {
      bodyColor = baseGlaze.color
    } else {
      bodyColor = session?.color && colorConfigs[session.color as keyof typeof colorConfigs]
        ? colorConfigs[session.color as keyof typeof colorConfigs].color
        : 0x885342
    }

    this.potteryMaterial = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      roughness: 0.75,
      metalness: 0.02,
      clearcoat: 0.08,
      clearcoatRoughness: 0.8,
      sheen: 0.15,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0xCCAA88),
      envMapIntensity: 0.3,
      side: THREE.DoubleSide
    })

    const mesh = new THREE.Mesh(geometry, this.potteryMaterial)
    mesh.name = 'potteryBody'
    mesh.castShadow = true
    this.pottery.add(mesh)

    // 底部封口 - 用 CircleGeometry 盖住底部
    const bottomRadius = this.potteryProfile[0] * 0.7
    const bottomGeom = new THREE.CircleGeometry(bottomRadius, 64)
    bottomGeom.rotateX(-Math.PI / 2) // 水平朝上
    const bottomMesh = new THREE.Mesh(bottomGeom, this.potteryMaterial)
    bottomMesh.position.y = 0
    bottomMesh.name = 'potteryBottom'
    this.pottery.add(bottomMesh)

    // 为每个层级创建独立的几何体（用于纹样贴图）
    // 动态计算 band 索引范围：bandConfigs 基于 17 点 profile，
    // 需要按比例映射到当前 profileLength
    for (const band of bandConfigs) {
      const startIdx = Math.round((band.pointStart / 16) * (profileLength - 1))
      const endIdx = Math.min(Math.round((band.pointEnd / 16) * (profileLength - 1)), profileLength - 1)
      const bandPoints: THREE.Vector2[] = []
      for (let i = startIdx; i <= endIdx; i++) {
        const baseY = (i / (profileLength - 1)) * totalHeight
        const offsetY = (this.heightOffsets[i] || 0) * 0.7
        bandPoints.push(new THREE.Vector2(this.potteryProfile[i] * 0.7, baseY + offsetY))
      }

      // 至少需要2个点才能创建 LatheGeometry
      if (bandPoints.length >= 2) {
        const bandGeometry = new THREE.LatheGeometry(bandPoints, 64)
        bandGeometry.computeVertexNormals()

        const baseGlaze = findGlazeBase(this.currentBaseId)

        // 底图层 mesh：显示底图釉色，略靠内
        const baseMaterial = new THREE.MeshPhysicalMaterial({
          color: baseGlaze && baseGlaze.id !== 'raw' ? baseGlaze.color : 0xffffff,
          roughness: 0.45,
          metalness: 0.05,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
        const baseMesh = new THREE.Mesh(bandGeometry, baseMaterial)
        baseMesh.scale.set(1.005, 1.0, 1.005)
        baseMesh.name = `band_base_${band.id}`
        this.pottery.add(baseMesh)

        // 纹样层 mesh：显示纹样贴图，略靠外，叠加在底图之上
        const patternMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
        const patternMesh = new THREE.Mesh(bandGeometry.clone(), patternMaterial)
        patternMesh.scale.set(1.010, 1.0, 1.010)
        patternMesh.name = `band_pattern_${band.id}`
        this.pottery.add(patternMesh)

        this.bandStates.set(band.id, {
          pattern: null,
          textureUrl: null,
          baseMesh,
          baseMaterial,
          patternMesh,
          patternMaterial,
          baseId: this.currentBaseId,
        })
      }
    }

    this.scene.add(this.pottery)

    // 茶壶有壶嘴 + 壶柄，加上来
    if (shapeName === 'teapot') {
      createTeapotExtras(this.pottery, this.potteryMaterial, totalHeight, 0.7)
    }

    // 如果 session 里已有 bands（开窑后回来 / 跨页），把它们恢复到 3D 上
    this.restoreBandsFromSession()
  }

  /** 从 session 把之前应用过的 band 纹样还原到 3D */
  private restoreBandsFromSession() {
    const session = loadSession()
    if (!session) return

    // 恢复每个 band 的底图颜色
    const globalBaseId = session.glazeBaseId || this.currentBaseId
    for (const [bandId, state] of this.bandStates) {
      if (state.baseMesh) {
        // 从 session.bands 恢复该 band 的 baseId，否则用全局 baseId
        const appliedBand = session.bands?.[bandId]
        const bandBaseId = appliedBand?.baseId || globalBaseId
        const base = findGlazeBase(bandBaseId)
        if (base) {
          state.baseId = bandBaseId
          if (state.baseMaterial) state.baseMaterial.dispose()
          if (base.id !== 'raw') {
            state.baseMaterial = new THREE.MeshPhysicalMaterial({
              color: base.color,
              roughness: 0.45,
              metalness: 0.05,
              transparent: true,
              opacity: 0.95,
              side: THREE.DoubleSide,
            })
          } else {
            // raw: 保持不可见
            state.baseMaterial = new THREE.MeshPhysicalMaterial({
              color: 0xffffff,
              transparent: true,
              opacity: 0,
              depthWrite: false,
            })
          }
          state.baseMesh.material = state.baseMaterial
        }
      }
    }

    // 恢复纹样
    if (!session.bands) return
    for (const [bandId, applied] of Object.entries(session.bands)) {
      if (!applied.patternId) continue
      const pattern = PATTERNS.find(p => p.id === applied.patternId)
      if (!pattern) continue
      this.patternOpacity = applied.opacity
      this.applyPatternToBand(bandId, pattern)
    }
  }

  /** 为指定层级应用纹样（仅影响纹样层，底图层独立） */
  private applyPatternToBand(bandId: string, pattern: BandState['pattern'], textureUrl?: string) {
    const state = this.bandStates.get(bandId)
    if (!state || !state.patternMesh) return

    // 清除旧纹样材质
    if (state.patternMaterial) {
      state.patternMaterial.dispose()
      state.patternMaterial = null
    }

    if (!pattern) {
      // 清除纹样：纹样层恢复不可见
      const invisibleMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
      state.patternMesh.material = invisibleMat
      state.pattern = null
      state.textureUrl = null
      this.updateBandSelector()
      this.updatePatternInfo()
      this.persistBandsToSession()
      return
    }

    state.pattern = pattern
    state.textureUrl = textureUrl || null

    // 确定贴图来源：自定义上传 > 预设纹样图片
    const imageUrl = textureUrl || pattern.image

    if (imageUrl) {
      // 使用缓存的纹理贴图
      const cached = this.textureCache.get(imageUrl)
      if (cached) {
        state.patternMaterial = new THREE.MeshPhysicalMaterial({
          map: cached,
          roughness: 0.75,
          metalness: 0.0,
          transparent: true,
          opacity: this.patternOpacity,
          side: THREE.FrontSide,
          depthWrite: false,
        })
        state.patternMesh.material = state.patternMaterial
      } else {
        this.textureLoader.load(imageUrl, (texture) => {
          texture.wrapS = THREE.RepeatWrapping
          texture.wrapT = THREE.ClampToEdgeWrapping
          texture.repeat.set(4, 1)
          texture.colorSpace = THREE.SRGBColorSpace
          this.textureCache.set(imageUrl, texture)
          state.patternMaterial = new THREE.MeshPhysicalMaterial({
            map: texture,
            roughness: 0.75,
            metalness: 0.0,
            transparent: true,
            opacity: this.patternOpacity,
            side: THREE.FrontSide,
            depthWrite: false,
          })
          if (state.patternMesh) state.patternMesh.material = state.patternMaterial
        })
      }
    } else {
      // 无图片的兜底：纯色半透明叠加
      state.patternMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xcccccc,
        roughness: 0.9,
        metalness: 0.0,
        transparent: true,
        opacity: this.patternOpacity,
        side: THREE.FrontSide,
        depthWrite: false,
      })
      state.patternMesh.material = state.patternMaterial
    }

    this.updateBandSelector()
    this.updatePatternInfo()
    this.persistBandsToSession()
  }

  /** 更新右侧纹样信息面板 */
  private updatePatternInfo() {
    const infoArea = document.getElementById('patternInfoArea')
    if (!infoArea) return

    const state = this.bandStates.get(this.selectedBand)
    const bandConfig = bandConfigs.find(b => b.id === this.selectedBand)

    if (!state || !state.pattern) {
      infoArea.innerHTML = `
        <div class="no-selection">
          <div style="color: #DAA520; font-size: 12px; margin-bottom: 8px;">当前层级：${bandConfig?.name || ''}</div>
          选择纹样应用到该层级
        </div>
      `
      return
    }

    const p = state.pattern
    const previewBg = p.image
      ? `background-image: url('${p.image}'); background-size: cover; background-position: center;`
      : `background: ${p.dynasty || '#888'};`
    infoArea.innerHTML = `
      <div style="color: #DAA520; font-size: 11px; margin-bottom: 10px;">层级：${bandConfig?.name || ''}</div>
      <div class="pattern-info-preview" style="${previewBg}"></div>
      <div class="pattern-info-name">${p.name}</div>
      <div class="pattern-info-desc">${p.dynasty}代纹样</div>
      <div class="pattern-info-origin">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 21h18M5 21V7l8-4 8 4v14M9 21v-6h6v6"/>
        </svg>
        ${p.dynasty}
      </div>
    `
  }

  /** 渲染左侧层级选择器 */
  private renderBandSelector() {
    const container = document.getElementById('bandSelector')
    if (!container) return

    const profileLength = this.potteryProfile.length
    // 计算每层高度占比（用于 UI 展示）
    const bandHeights = bandConfigs.map(band => {
      const startIdx = Math.round((band.pointStart / 16) * (profileLength - 1))
      const endIdx = Math.min(Math.round((band.pointEnd / 16) * (profileLength - 1)), profileLength - 1)
      const yStart = (startIdx / (profileLength - 1) * 3 - 0.5) * 0.8
      const yEnd = (endIdx / (profileLength - 1) * 3 - 0.5) * 0.8
      return Math.abs(yEnd - yStart)
    })
    const totalHeight = bandHeights.reduce((a, b) => a + b, 0)

    container.innerHTML = bandConfigs.map((band, idx) => {
      const heightPercent = (bandHeights[idx] / totalHeight * 100).toFixed(1)
      const state = this.bandStates.get(band.id)
      const hasPattern = state?.pattern !== null
      const patternThumb = state?.pattern?.thumb || ''
      const isSelected = band.id === this.selectedBand

      return `
        <div class="band-item ${isSelected ? 'selected' : ''} ${hasPattern ? 'has-pattern' : ''}"
             data-band="${band.id}"
             style="height: ${heightPercent}%;">
          <div class="band-indicator" ${hasPattern && patternThumb ? `style="background-image: url(${patternThumb}); background-size: cover;"` : ''}></div>
          <span class="band-name">${band.name}</span>
          ${hasPattern ? '<span class="band-check">✓</span>' : ''}
        </div>
      `
    }).join('')

    // 绑定点击事件
    container.querySelectorAll('.band-item').forEach(item => {
      item.addEventListener('click', () => {
        const bandId = (item as HTMLElement).dataset.band || ''
        this.selectedBand = bandId
        this.renderBandSelector()
        this.updatePatternInfo()
        this.updateOpacityForBand()
        // 同步底图颜色选择器到该 band 的底图
        const bs = this.bandStates.get(bandId)
        if (bs?.baseId) {
          this.currentBaseId = bs.baseId
          document.querySelectorAll('.base-card').forEach(c => c.classList.remove('active'))
          document.querySelector(`.base-card[data-base-id="${bs.baseId}"]`)?.classList.add('active')
        }
        // 同步右侧当前层级名称
        const nameEl = document.getElementById('currentBandName')
        const bandCfg = bandConfigs.find(b => b.id === bandId)
        if (nameEl && bandCfg) nameEl.textContent = bandCfg.name
      })
    })
  }

  /** 更新层级选择器（不重建，只更新状态） */
  private updateBandSelector() {
    const container = document.getElementById('bandSelector')
    if (!container) return

    const items = container.querySelectorAll('.band-item')
    items.forEach(item => {
      const bandId = (item as HTMLElement).dataset.band || ''
      const state = this.bandStates.get(bandId)
      const hasPattern = state?.pattern !== null
      const patternThumb = state?.pattern?.thumb || ''
      const isSelected = bandId === this.selectedBand

      item.classList.toggle('selected', isSelected)
      item.classList.toggle('has-pattern', hasPattern)

      const indicator = item.querySelector('.band-indicator')
      if (indicator) {
        if (hasPattern && patternThumb) {
          (indicator as HTMLElement).style.background = ''
          ;(indicator as HTMLElement).style.backgroundImage = `url(${patternThumb})`
          ;(indicator as HTMLElement).style.backgroundSize = 'cover'
        } else {
          (indicator as HTMLElement).style.background = ''
        }
      }

      const nameEl = item.querySelector('.band-name')
      const checkEl = item.querySelector('.band-check')
      if (checkEl) {
        checkEl.remove()
      }
      if (hasPattern && nameEl) {
        const check = document.createElement('span')
        check.className = 'band-check'
        check.textContent = '✓'
        item.appendChild(check)
      }
    })
  }

  /** 根据当前选中层更新透明度滑块 */
  private updateOpacityForBand() {
    const state = this.bandStates.get(this.selectedBand)
    const slider = document.getElementById('opacitySlider') as HTMLInputElement
    const valueEl = document.getElementById('opacityValue')

    if (state?.patternMaterial) {
      const opacityPercent = Math.round(state.patternMaterial.opacity * 100)
      if (slider) slider.value = String(opacityPercent)
      if (valueEl) valueEl.textContent = opacityPercent + '%'
    } else {
      if (slider) slider.value = '70'
      if (valueEl) valueEl.textContent = '70%'
    }
  }

  /** 设置当前选中层的纹样透明度 */
  private setOpacity(opacity: number) {
    this.patternOpacity = opacity / 100
    const state = this.bandStates.get(this.selectedBand)
    if (state?.patternMaterial) {
      state.patternMaterial.opacity = this.patternOpacity
      state.patternMaterial.needsUpdate = true
      this.persistBandsToSession()
    }
  }

  /** 渲染底图 grid（12 个传统釉色） */
  private renderBaseGrid(): void {
    const grid = document.getElementById('baseGrid')
    if (!grid) return
    grid.innerHTML = GLAZE_BASES.map(base => `
      <div class="base-card ${base.id === this.currentBaseId ? 'active' : ''}" data-base-id="${base.id}" title="${base.desc ?? ''}">
        <div class="base-swatch" style="background: ${base.color};"></div>
        <div class="base-name">${base.name}</div>
      </div>
    `).join('')

    grid.querySelectorAll('.base-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-base-id')
        if (id) this.applyBase(id)
      })
    })
  }

  /** 应用底图釉色到指定 band 的底图层 */
  private applyBase(baseId: string): void {
    const base = findGlazeBase(baseId)
    if (!base || !this.potteryMaterial) return
    this.currentBaseId = baseId

    // 更新 active 状态
    document.querySelectorAll('.base-card').forEach(c => c.classList.remove('active'))
    document.querySelector(`.base-card[data-base-id="${baseId}"]`)?.classList.add('active')

    // 如果当前选中了某个 band，则只给该 band 设置底图颜色
    if (this.selectedBand != null) {
      const bs = this.bandStates.get(this.selectedBand)
      if (bs) {
        bs.baseId = baseId
        // 更新底图层的材质颜色
        if (bs.baseMesh) {
          if (bs.baseMaterial) {
            bs.baseMaterial.dispose()
          }
          bs.baseMaterial = new THREE.MeshPhysicalMaterial({
            color: base.color,
            roughness: 0.45,
            metalness: 0.05,
            transparent: true,
            opacity: 0.95,
            side: THREE.DoubleSide,
          })
          bs.baseMesh.material = bs.baseMaterial
        }
      }
    } else {
      // 没有选中 band 时，给所有 band 设置底图颜色
      for (const [, bs] of this.bandStates) {
        bs.baseId = baseId
        if (bs.baseMesh) {
          if (bs.baseMaterial) {
            bs.baseMaterial.dispose()
          }
          bs.baseMaterial = new THREE.MeshPhysicalMaterial({
            color: base.color,
            roughness: 0.45,
            metalness: 0.05,
            transparent: true,
            opacity: 0.95,
            side: THREE.DoubleSide,
          })
          bs.baseMesh.material = bs.baseMaterial
        }
      }
      // 同时更新全局底色
      if (base.id === 'raw') {
        const session = loadSession()
        const clayColor = session?.color && colorConfigs[session.color as keyof typeof colorConfigs]
          ? colorConfigs[session.color as keyof typeof colorConfigs].color
          : 0x885342
        this.potteryMaterial.color.setHex(clayColor)
      } else {
        this.potteryMaterial.color.set(base.color)
      }
      this.potteryMaterial.needsUpdate = true
    }

    saveSession({ glazeBaseId: baseId })
  }

  /** 切换"底图 / 纹样"顶级 tab */
  private switchLayer(layer: 'base' | 'pattern'): void {
    this.currentLayer = layer
    document.querySelectorAll('.layer-tab').forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-layer') === layer)
    })
    const basePanel = document.getElementById('basePanel')
    const patternPanel = document.getElementById('patternPanel')
    if (basePanel) basePanel.style.display = layer === 'base' ? 'block' : 'none'
    if (patternPanel) patternPanel.style.display = layer === 'pattern' ? 'block' : 'none'
  }

  /** 渲染纹样列表 */
  private renderPatternList(category: string = 'all') {
    const list = document.getElementById('patternList')
    const noneItem = document.getElementById('noneItem')
    const customArea = document.getElementById('customUploadArea')
    if (!list) return

    this.currentCategory = category

    if (noneItem) {
      noneItem.classList.toggle('visible', category === 'none')
    }
    if (customArea) {
      customArea.classList.toggle('visible', category === 'custom')
    }

    if (category === 'none' || category === 'custom') {
      list.innerHTML = ''
      return
    }

    const filtered = category === 'all'
      ? PATTERNS
      : PATTERNS.filter(p => p.category === category)

    list.innerHTML = filtered.map(pattern => `
      <div class="pattern-item" data-id="${pattern.id}">
        <div class="pattern-preview" style="background-image: url('${pattern.thumb}'); background-size: cover; background-position: center;"></div>
        <div class="pattern-name">${pattern.name}</div>
      </div>
    `).join('')

    list.querySelectorAll('.pattern-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id')
        const pattern = PATTERNS.find(p => p.id === id)
        if (pattern) {
          this.applyPatternToBand(this.selectedBand, pattern)
        }
      })
    })
  }

  private setupEvents() {
    // 顶级 tab：底图 / 纹样
    document.querySelectorAll('.layer-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const layer = tab.getAttribute('data-layer') as 'base' | 'pattern' | null
        if (layer) this.switchLayer(layer)
      })
    })

    // 分类切换
    document.querySelectorAll('.category-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'))
        tab.classList.add('active')
        const category = tab.getAttribute('data-category') || 'all'
        this.renderPatternList(category)
      })
    })

    // 清除纹样按钮
    const clearBtn = document.getElementById('clearPatternBtn')
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        this.applyPatternToBand(this.selectedBand, null)
      })
    }

    // 自定义上传
    const uploadZone = document.getElementById('uploadZone')
    const fileInput = document.getElementById('fileInput') as HTMLInputElement
    if (uploadZone && fileInput) {
      uploadZone.addEventListener('click', () => {
        fileInput.click()
      })

      uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault()
        uploadZone.classList.add('drag-over')
      })

      uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('drag-over')
      })

      uploadZone.addEventListener('drop', (e) => {
        e.preventDefault()
        uploadZone.classList.remove('drag-over')
        const files = (e as DragEvent).dataTransfer?.files
        if (files && files.length > 0) {
          this.handleFileUpload(files[0])
        }
      })

      fileInput.addEventListener('change', () => {
        const files = fileInput.files
        if (files && files.length > 0) {
          this.handleFileUpload(files[0])
        }
      })
    }

    // 应用自定义纹样按钮
    const applyCustomBtn = document.getElementById('applyCustomBtn')
    if (applyCustomBtn) {
      applyCustomBtn.addEventListener('click', () => {
        if (this.customTextureUrl) {
          const customPattern: PatternData = {
            id: 'custom',
            name: '自定义纹样',
            category: 'custom',
            dynasty: '个人创作',
            image: this.customTextureUrl,
            thumb: this.customTextureUrl,
          }
          this.applyPatternToBand(this.selectedBand, customPattern, this.customTextureUrl)
        }
      })
    }

    // 透明度滑块
    const opacitySlider = document.getElementById('opacitySlider')
    const opacityValue = document.getElementById('opacityValue')
    if (opacitySlider && opacityValue) {
      opacitySlider.addEventListener('input', () => {
        const value = parseInt((opacitySlider as HTMLInputElement).value)
        opacityValue.textContent = value + '%'
        this.setOpacity(value)
      })
    }

    // AIGC标签
    document.querySelectorAll('.style-tag').forEach(tag => {
      tag.addEventListener('click', () => {
        document.querySelectorAll('.style-tag').forEach(t => t.classList.remove('active'))
        tag.classList.add('active')
        const input = document.getElementById('aigcInput') as HTMLTextAreaElement
        if (input) input.placeholder = `生成${tag.textContent}风格纹样...`
      })
    })

    // AIGC标签页
    document.querySelectorAll('.aigc-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.aigc-tab').forEach(t => t.classList.remove('active'))
        tab.classList.add('active')
        const tabName = tab.getAttribute('data-tab')
        const input = document.getElementById('aigcInput') as HTMLTextAreaElement
        if (tabName === 'style') {
          input.placeholder = '选择下方风格标签...'
          input.rows = 2
        } else {
          input.placeholder = '输入纹样描述（限32字）...'
          input.rows = 3
        }
      })
    })

    // 生成按钮
    const generateBtn = document.getElementById('generateBtn')
    if (generateBtn) {
      generateBtn.addEventListener('click', () => {
        const input = document.getElementById('aigcInput') as HTMLTextAreaElement
        if (input && input.value) {
          generateBtn.textContent = '生成中...'
          setTimeout(() => {
            generateBtn.textContent = '生成纹样'
            alert('AIGC纹样生成功能演示：\n\n已生成3张候选纹样，请选择一张应用到当前层级。\n\n（实际需要接入AI模型服务）')
          }, 1500)
        }
      })
    }

    // 底部按钮
    const cancelBtn = document.getElementById('cancelBtn')
    const applyBtn = document.getElementById('applyBtn')

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        // 清除所有层级的纹样
        for (const band of bandConfigs) {
          this.applyPatternToBand(band.id, null)
        }
      })
    }

    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const appliedBands = bandConfigs
          .filter(b => this.bandStates.get(b.id)?.pattern !== null)
          .map(b => `${b.name}:${this.bandStates.get(b.id)?.pattern?.name || ''}`)

        if (appliedBands.length > 0) {
          alert(`已应用纹样：\n${appliedBands.join('\n')}\n\n下一步：点击"开窑"开始烧制！`)
        } else {
          alert('请至少为一个层级选择纹样')
        }
      })
    }

    // 窗口调整
    window.addEventListener('resize', () => this.onResize())
    this.onResize()
  }

  private handleFileUpload(file: File) {
    if (!file.type.startsWith('image/')) {
      alert('请上传图片文件（JPG/PNG）')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('图片大小不能超过10MB')
      return
    }

    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      this.customTextureUrl = dataUrl

      const previewImg = document.getElementById('previewImg') as HTMLImageElement
      const previewName = document.getElementById('previewName')
      const uploadPreview = document.getElementById('uploadPreview')

      if (previewImg) previewImg.src = dataUrl
      if (previewName) previewName.textContent = file.name
      if (uploadPreview) uploadPreview.classList.add('visible')
    }
    reader.readAsDataURL(file)
  }

  private onResize() {
    const container = document.querySelector('.pottery-preview')
    if (container) {
      const width = container.clientWidth
      const height = container.clientHeight
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(width, height)
    }
  }

  private animate() {
    requestAnimationFrame(() => this.animate())

    if (this.pottery) {
      this.pottery.rotation.y += 0.005
    }

    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}

// 启动应用
initAuth()
new GlazeApp()
