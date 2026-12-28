import { atBooth } from './shared/booth'
import { lightStudio, porcelain } from './shared/finishes'
import { bandGeometry,vesselGeometry } from './shared/vessel'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { stories } from './data/commissions'
import { activeOrder } from './commission-ui'
import { ledger } from './orders'
import { PATTERNS, type PatternData } from './data/glaze-patterns'
import { bandConfigs } from './data/band-configs'
import { getPerfTier } from './shared/mobile-detect'
import { colorConfigs } from './data/color-configs'
import { shapePresets } from './data/shape-presets'
import { saveSession, loadSession, type AppliedBand } from './shared/session-store'
import { createTeapotExtras } from './shared/teapot-extras'

import { GLAZE_BASES, DEFAULT_BASE_ID, findGlazeBase } from './data/glaze-bases'

interface BandState {
  pattern: PatternData | null
  baseMesh: THREE.Mesh | null      // 底图色 mesh（略靠内）
  baseMaterial: THREE.MeshPhysicalMaterial | null
  patternMesh: THREE.Mesh | null   // 纹样贴图 mesh（略靠外）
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
  private selectedBand: string = activeOrder?.band.id ?? 'belly'
  private bandStates: Map<string, BandState> = new Map()
  private patternOpacity = 0.7
  private readonly page = { pattern:0, base:0 }
  private readonly portrait = matchMedia('(max-width:760px) and (orientation:portrait)')
  private currentCategory = 'all'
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
    this.updatePatternInfo()
    this.currentBaseId = this.bandStates.get(this.selectedBand)?.baseId ?? 'raw'
    this.updateOpacityForBand()
    this.renderBaseGrid()
    this.renderPatternList()
    this.refreshChecklist()
    this.updatePalette(true)
    this.animate()
  }

  private setupScene() {
    this.scene = new THREE.Scene()
    lightStudio(this.scene)
    this.scene.environmentIntensity = .48
  }

  private setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    )
    this.camera.position.set(0, 1.86, 5)
  }

  private setupRenderer() {
    const canvas = document.getElementById('pottery-canvas') as HTMLCanvasElement
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true
    })
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight,false)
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
    this.controls.dampingFactor = .22
    this.controls.rotateSpeed=.85
    this.controls.mouseButtons.RIGHT=THREE.MOUSE.ROTATE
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
        patternImage: state.pattern?.image,
      }
    }
    saveSession({ bands })
    this.refreshChecklist()
  }

  private createPottery() {
    this.pottery = new THREE.Group()
    this.initPotteryProfile()

    const session = loadSession()
    const shapeName = session?.shape || 'bottle'
    const preset = shapePresets[shapeName]
    const totalHeight = (preset ?? shapePresets.bottle).height * 0.7
    this.controls.target.y = (totalHeight + (this.heightOffsets.at(-1) ?? 0)*.7)*.5  // 统一缩放 0.7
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

    const geometry = vesselGeometry(points,64)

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

    this.potteryMaterial = porcelain(activeOrder ? 0xecd9b8 : bodyColor)
    this.potteryMaterial.clearcoat=.24
    this.potteryMaterial.roughness=.5
    this.potteryMaterial.envMapIntensity=.46
    const mesh = new THREE.Mesh(geometry, this.potteryMaterial)
    mesh.name = 'potteryBody'
    mesh.castShadow = true
    this.pottery.add(mesh)


    // 为每个层级创建独立的几何体（用于纹样贴图）
    // 动态计算 band 索引范围：bandConfigs 基于 17 点 profile，
    // 需要按比例映射到当前 profileLength
    for (const band of bandConfigs) {
      const startIdx = Math.round((band.pointStart / 16) * (profileLength - 1))
      const endIdx = Math.min(Math.round((band.pointEnd / 16) * (profileLength - 1)), profileLength - 1)
      if (endIdx > startIdx) {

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
        const baseMesh = new THREE.Mesh(bandGeometry(geometry,startIdx,endIdx,'base',band.id==='rim'), baseMaterial)
        baseMesh.renderOrder = 1
        baseMesh.name = `band_base_${band.id}`
        this.pottery.add(baseMesh)

        // 纹样层 mesh：显示纹样贴图，略靠外，叠加在底图之上
        const patternMaterial = new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        })
        const patternMesh = new THREE.Mesh(bandGeometry(geometry,startIdx,endIdx,'pattern',band.id==='rim'), patternMaterial)
        patternMesh.renderOrder = 2
        patternMesh.name = `band_pattern_${band.id}`
        this.pottery.add(patternMesh)

        this.bandStates.set(band.id, {
          pattern: null,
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
      createTeapotExtras(this.pottery, this.potteryMaterial, totalHeight, 0.7, this.potteryProfile, this.heightOffsets)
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
      const pattern = PATTERNS.find(p => p.id === applied.patternId && ledger().unlocked.includes(p.id))
      if (!pattern) continue
      this.patternOpacity = applied.opacity
      this.applyPatternToBand(bandId, pattern)
    }
  }

  /** 为指定层级应用纹样（仅影响纹样层，底图层独立） */
  private applyPatternToBand(bandId: string, pattern: BandState['pattern']) {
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
      this.updateBandSelector()
      this.updatePatternInfo()
      this.persistBandsToSession()
      return
    }

    state.pattern = pattern

    const imageUrl = pattern.image

    const cached = imageUrl ? this.textureCache.get(imageUrl) : undefined
    const material = new THREE.MeshPhysicalMaterial({
      map: cached ?? null, roughness: .75, transparent:true, opacity:this.patternOpacity,
      depthWrite:false, side:THREE.FrontSide,
    })
    state.patternMaterial = material
    state.patternMesh.material = material
    if (imageUrl && !cached) {
      material.visible=false
      this.textureLoader.load(imageUrl,texture=>{
        if (state.patternMaterial!==material) { texture.dispose(); return }
        texture.wrapS=THREE.RepeatWrapping
        texture.wrapT=THREE.ClampToEdgeWrapping
        texture.colorSpace=THREE.SRGBColorSpace
        this.textureCache.set(imageUrl,texture)
        material.map=texture
        material.needsUpdate=true
        material.visible=true
      })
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
      ? `background-image: url('${p.image}'); background-size: contain; background-repeat: no-repeat; background-position: center;`
      : `background: ${p.dynasty || '#888'};`
    infoArea.innerHTML = `
      <div class="pattern-info-name">${p.dynasty} · ${p.name}</div>
      <div class="pattern-info-preview" style="${previewBg}"></div>
      <div class="pattern-info-desc">${stories[p.id]?.[1] ?? '自选纹样'}</div>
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

    const nameEl = document.getElementById('currentBandName')
    if (nameEl) nameEl.textContent = bandConfigs.find(b=>b.id===this.selectedBand)?.name ?? ''
    container.querySelectorAll('.band-item').forEach(item => {
      item.addEventListener('click', () => {
        const bandId = (item as HTMLElement).dataset.band || ''
        this.selectedBand = bandId
        if (atBooth && activeOrder) {
          document.querySelectorAll<HTMLElement>('.category-tab').forEach(tab=>tab.classList.toggle('active',tab.dataset.category==='all'))
          this.renderPatternList('all')
          this.refreshChecklist()
        }
        this.renderBandSelector()
        this.updatePatternInfo()
        this.updateOpacityForBand()
        // 同步底图颜色选择器到该 band 的底图
        const bs = this.bandStates.get(bandId)
        if (bs?.baseId) {
          this.currentBaseId = bs.baseId
          if(activeOrder) this.renderBaseGrid()
          document.querySelectorAll('.base-card').forEach(c => c.classList.remove('active'))
          document.querySelector(`.base-card[data-base-id="${bs.baseId}"]`)?.classList.add('active')
        }
        this.updatePalette(true)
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

    if (state?.pattern && state.patternMaterial) {
      this.patternOpacity = state.patternMaterial.opacity
      const opacityPercent = Math.round(state.patternMaterial.opacity * 100)
      if (slider) slider.value = String(opacityPercent)
      if (valueEl) valueEl.textContent = opacityPercent + '%'
    } else {
      this.patternOpacity = .7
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

  /** 渲染底釉色板 */
  private renderBaseGrid(): void {
    const grid = document.getElementById('baseGrid')
    if (!grid) return
    const target=atBooth && activeOrder?.layers.find(layer=>layer.band.id===this.selectedBand)?.glaze.id
    const choices=[...GLAZE_BASES]
    if(target) choices.sort((a,b)=>Number(b.id===target)-Number(a.id===target))
    grid.scrollTop=0
    grid.innerHTML = (atBooth?choices.slice(0,6):choices).map(base => `
      <div class="base-card ${base.id === this.currentBaseId ? 'active' : ''}" data-base-id="${base.id}" title="${base.desc ?? ''}">
        <div class="base-swatch" style="background: #${Number(base.color).toString(16).padStart(6,'0')};"></div>
        <div class="base-name">${base.name}</div>
      </div>
    `).join('')

    grid.querySelectorAll('.base-card').forEach(card => {
      card.addEventListener('click', () => {
        const id = card.getAttribute('data-base-id')
        if(id){
          this.applyBase(id)
        }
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
            opacity: base.id === 'raw' ? 0 : 0.95,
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
            opacity: base.id === 'raw' ? 0 : 0.95,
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

    this.persistBandsToSession()
    if (!this.selectedBand) saveSession({ glazeBaseId: baseId })
  }

  /** 切换"底图 / 纹样"顶级 tab */
  private switchLayer(layer: 'base' | 'pattern'): void {
    this.currentLayer = layer
    if(activeOrder) this.refreshChecklist()
    document.querySelectorAll('.layer-tab').forEach(tab => {
      tab.classList.toggle('active', tab.getAttribute('data-layer') === layer)
    })
    const basePanel = document.getElementById('basePanel')
    const patternPanel = document.getElementById('patternPanel')
    if (basePanel) basePanel.style.display = layer === 'base' ? 'flex' : 'none'
    if (patternPanel) patternPanel.style.display = layer === 'pattern' ? 'flex' : 'none'
    this.updatePalette()
  }

  /** 渲染纹样列表 */
  private renderPatternList(category: string = 'all') {
    const list = document.getElementById('patternList')
    const noneItem = document.getElementById('noneItem')
    if (!list) return

    this.currentCategory = category
    this.page.pattern = 0
    document.querySelector<HTMLSelectElement>('#mobileEra')!.value = category

    if (noneItem) {
      noneItem.classList.toggle('visible', category === 'none')
    }

    if (category === 'none') {
      list.innerHTML = ''
      return
    }

    const unlocked = ledger().unlocked
    const filtered = PATTERNS.filter(p => unlocked.includes(p.id) && (category === 'all' || p.category === category))
    const requested = atBooth && activeOrder ? activeOrder.layers.find(layer=>layer.band.id===this.selectedBand)?.pattern.id : undefined
    if (requested) filtered.sort((a,b)=>Number(b.id===requested)-Number(a.id===requested))

    list.scrollTop=0
    list.innerHTML = (atBooth?filtered.slice(0,6):filtered).map(pattern => `
      <div class="pattern-item" data-id="${pattern.id}">
        <div class="pattern-preview" style="background-image: url('${pattern.thumb}'); background-size: contain; background-repeat: no-repeat; background-position: center;"></div>
        <div class="pattern-name">${pattern.name}</div>
      </div>
    `).join('')

    this.updatePalette()
    if (!filtered.length) list.innerHTML = '<a href="/#book" style="grid-column:1/-1;color:#ffe2a5">尚未解锁此时期纹样 · 去图鉴</a>'
    list.querySelectorAll('.pattern-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id')
        const pattern = PATTERNS.find(p => p.id === id)
        if (pattern) {
          this.applyPatternToBand(this.selectedBand, pattern)
          this.updatePalette()
        }
      })
    })
  }

  private refreshChecklist() {
    const box = document.getElementById('orderChecklist')
    if (!box) return
    if (!atBooth || !activeOrder) {
      box.innerHTML = '<a href="/#book">已解锁 '+ledger().unlocked.length+' / '+PATTERNS.length+' · 查看纹样图鉴</a>'
      return
    }
    box.replaceChildren()
    for (const {band} of activeOrder.layers) {
      const button = document.createElement('button')
      button.classList.toggle('current',this.selectedBand===band.id)
      button.textContent=band.name
      button.onclick=()=>document.querySelector<HTMLElement>('[data-band="'+band.id+'"]')?.click()
      box.append(button)
    }
  }

  // Reuse the desktop lists and keep independent page positions for the two palettes.
  private updatePalette(revealSelection = false) {
    const mobile = this.portrait.matches
    const layer = this.currentLayer
    const pager = document.querySelector<HTMLElement>('#palettePager')!
    document.querySelector<HTMLSelectElement>('#mobileEra')!.hidden = layer === 'base' || atBooth
    const size = atBooth ? 6 : 8
    const motif = this.bandStates.get(this.selectedBand)?.pattern?.id
    for (const kind of ['base','pattern'] as const) {
      const entries = Array.from(document.querySelectorAll<HTMLElement>(
        kind === 'base' ? '#baseGrid .base-card' : '#patternList .pattern-item'
      ))
      const pages = Math.max(1,Math.ceil(entries.length / size))
      const selected = entries.findIndex(el=>kind === 'base' ? el.dataset.baseId===this.currentBaseId : el.dataset.id===motif)
      if(revealSelection) this.page[kind] = Math.max(0,Math.floor(selected / size))
      const current = this.page[kind] = Math.max(0, Math.min(pages-1,this.page[kind]))
      entries.forEach((el,i)=>{
        el.classList.toggle('off-page',mobile && Math.floor(i / size)!==current)
        el.classList.toggle('active',i===selected)
      })
      if(layer!==kind) continue
      pager.hidden = pages===1
      pager.querySelector('span')!.textContent = (current+1)+'/'+pages
      pager.querySelectorAll<HTMLButtonElement>('button').forEach(b=>{
        b.disabled = Number(b.dataset.step)<0 ? current===0 : current===pages-1
      })
    }
  }

  private setupEvents() {
    const era=document.querySelector<HTMLSelectElement>('#mobileEra')!
    for(const tab of document.querySelectorAll<HTMLElement>('.category-tab')){
      const value=tab.dataset.category
      if(value && value!=='none') era.add(new Option(tab.textContent ?? value,value))
    }
    era.onchange=()=>document.querySelector<HTMLButtonElement>('.category-tab[data-category="'+era.value+'"]')?.click()
    document.querySelectorAll<HTMLButtonElement>('#palettePager button').forEach(b=>{
      b.onclick=()=>{
        this.page[this.currentLayer]+=Number(b.dataset.step)
        this.updatePalette()
      }
    })
    document.querySelector('#clearBand')!.addEventListener('click',()=>{
      this.applyPatternToBand(this.selectedBand,null)
      this.updatePalette()
    })
    this.portrait.addEventListener('change',()=>{
      if(this.currentCategory==='none' && this.portrait.matches) document.querySelector<HTMLButtonElement>('.category-tab[data-category=all]')?.click()
      this.updatePalette(true)
    })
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
        this.updatePalette()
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

    // 底部按钮
    const cancelBtn = document.getElementById('cancelBtn')
    const applyBtn = document.getElementById('applyBtn')

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        // 清除所有层级的纹样
        for (const band of bandConfigs) {
          this.applyPatternToBand(band.id, null)
        }
        this.updatePalette()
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

  private onResize() {
    const container = document.querySelector('.pottery-preview')
    if (container) {
      const width = container.clientWidth
      const height = container.clientHeight
      if(!width || !height) return
      this.camera.aspect = width / height
      if(width<=760 && window.innerHeight>window.innerWidth){
        const extent=new THREE.Box3().setFromObject(this.pottery).getSize(new THREE.Vector3())
        const span=Math.max(extent.x,extent.z)
        const usableWidth=Math.max(width*.45,width-(activeOrder ? 136 : 102))
        const view=Math.max(extent.y*1.12,span*height/usableWidth,span*.72)
        const distance=view/(2*Math.tan(Math.PI/8))+span*.28
        this.camera.position.set(0,this.controls.target.y+distance*.13,distance)
        this.controls.minDistance=distance*.6
        this.controls.maxDistance=distance*2
        this.controls.update()
      }
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(width, height,false)
    }
  }

  private animate() {
    requestAnimationFrame(() => this.animate())



    this.controls.update()
    this.renderer.render(this.scene, this.camera)
  }
}

// 启动应用

new GlazeApp()
