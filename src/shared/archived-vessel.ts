import { resolvePattern } from '../data/glaze-patterns'
import { fired } from './fired'
import { finishBands } from './finishes'
import { bandGeometry,vesselGeometry } from './vessel'
import * as THREE from 'three'
import { shapePresets } from '../data/shape-presets'
import { bandConfigs } from '../data/band-configs'
import { createTeapotExtras } from './teapot-extras'
import { findGlazeBase } from '../data/glaze-bases'
import type { ArchiveEntry } from './session-store'

export class ArchivedVessel {
  readonly pottery=new THREE.Group()
  readonly textures:Promise<void>[]=[]
  constructor(private entry:ArchiveEntry) {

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
    const geometry = vesselGeometry(points,96)

    // 用窑变结果的釉色作为主材质
    const mat = fired(this.entry.result,geometry)
    const mesh = new THREE.Mesh(geometry, mat)
    mesh.name = 'potteryMesh'
    mesh.castShadow = true
    mesh.receiveShadow = true
    this.pottery.add(mesh)


    // 应用 bands 纹样
    this.applyBands(geometry, profile.length)
    finishBands(this.pottery,mat,this.entry.result.hold)

    // 茶壶有壶嘴 + 壶柄
    if (shapeName === 'teapot') {
      createTeapotExtras(this.pottery, mat, totalHeight, scale, profile, heightOffsets)
    }

    this.pottery.position.y = 0.04

  }

  private applyBands(geometry: THREE.LatheGeometry, profileLength: number) {
    if (!this.entry?.bands) return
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
        baseMesh.name = `band_base_${band.id}`
        this.pottery.add(baseMesh)
      }

      // 纹样层：加载纹样贴图纹理
      if (hasPattern) {
        const bandMesh = new THREE.Mesh(bandGeometry(geometry,startIdx,endIdx,'pattern',band.id==='rim'), new THREE.MeshPhysicalMaterial({
          color: 0xffffff,
          roughness: 0.85,
          metalness: 0,
          transparent: true,
          opacity: applied.opacity,
          side: THREE.FrontSide,
          depthWrite: false,
        }))
        bandMesh.renderOrder = 2
        bandMesh.name = `band_${band.id}`
        this.pottery.add(bandMesh)

        // 如果有纹样图片 URL，加载纹理贴图
        const imageUrl = resolvePattern(applied.patternId, applied.patternImage)
        if (imageUrl) {
          const texLoader = new THREE.TextureLoader()
          this.textures.push(texLoader.loadAsync(imageUrl).then(texture=>{
            texture.wrapS = THREE.RepeatWrapping
            texture.wrapT = THREE.ClampToEdgeWrapping
            texture.colorSpace = THREE.SRGBColorSpace
            const mat = bandMesh.material as THREE.MeshPhysicalMaterial
            mat.map = texture
            mat.needsUpdate = true
          }).catch(()=>{bandMesh.visible=false}))
        }
      }
    }
  }

}
