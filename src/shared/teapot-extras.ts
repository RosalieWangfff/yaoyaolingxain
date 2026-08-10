// ABOUTME: 茶壶专属几何（壶嘴 + 壶柄 + 嘴口）的共享实现
// ABOUTME: main / glaze / kiln / showcase 四个页面都用同一份，避免"在上釉页茶柄消失"那种 bug

import * as THREE from 'three'

/**
 * 把壶嘴 + 壶嘴口沿 + 壶柄添加到 pottery group。
 * 返回创建的 Object3D 数组，便于切换形状时移除。
 *
 * @param pottery 要附加到的 Three.js Group（陶器主体所在）
 * @param material 共用材质（一般跟壶身相同）
 * @param bodyHeight 已缩放后的壶身高度（preset.height × scale）
 * @param scale 全局缩放（main/glaze/kiln 都用 0.7，showcase 用 0.85）
 */
export function createTeapotExtras(
  pottery: THREE.Group,
  material: THREE.Material,
  bodyHeight: number,
  scale: number = 0.7,
): THREE.Object3D[] {
  const extras: THREE.Object3D[] = []
  const bodyCenterY = bodyHeight * 0.4  // 腹部中心偏下

  // 壶嘴位置基于壶身的实际半径，根据 scale 调整
  const attachR = 1.1 * (scale / 0.7)
  const tipR = 1.4 * (scale / 0.7)
  const flareR = 1.5 * (scale / 0.7)
  const flareR2 = 1.6 * (scale / 0.7)
  const handleR = 1.05 * (scale / 0.7)
  const handleOutR = 1.6 * (scale / 0.7)
  const tube1 = 0.08 * (scale / 0.7)
  const tube2 = 0.06 * (scale / 0.7)
  const rimR = 0.08 * (scale / 0.7)
  const rimTube = 0.025 * (scale / 0.7)

  // 壶嘴 — 弯曲管状
  const spoutCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(attachR, bodyCenterY, 0),
    new THREE.Vector3(flareR, bodyCenterY + 0.3 * scale / 0.7, 0),
    new THREE.Vector3(flareR2, bodyCenterY + 0.6 * scale / 0.7, 0),
    new THREE.Vector3(tipR, bodyCenterY + 0.8 * scale / 0.7, 0),
  )
  const spoutGeometry = new THREE.TubeGeometry(spoutCurve, 20, tube1, 12, false)
  const spout = new THREE.Mesh(spoutGeometry, material)
  spout.castShadow = true
  spout.name = 'teapot_spout'
  pottery.add(spout)
  extras.push(spout)

  // 壶嘴口沿
  const spoutRimGeo = new THREE.TorusGeometry(rimR, rimTube, 8, 16)
  const spoutRim = new THREE.Mesh(spoutRimGeo, material)
  spoutRim.position.copy(spoutCurve.getPointAt(1))
  const tangent = spoutCurve.getTangentAt(1).normalize()
  spoutRim.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent)
  spoutRim.name = 'teapot_spoutRim'
  pottery.add(spoutRim)
  extras.push(spoutRim)

  // 壶柄 — 圆弧管状（右侧 mirror 到左侧）
  const handleCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-handleR, bodyCenterY - 0.1 * scale / 0.7, 0),
    new THREE.Vector3(-handleOutR, bodyCenterY + 0.5 * scale / 0.7, 0),
    new THREE.Vector3(-handleOutR, bodyCenterY + 1.0 * scale / 0.7, 0),
    new THREE.Vector3(-handleR, bodyCenterY + 0.6 * scale / 0.7, 0),
  )
  const handleGeometry = new THREE.TubeGeometry(handleCurve, 20, tube2, 10, false)
  const handle = new THREE.Mesh(handleGeometry, material)
  handle.castShadow = true
  handle.name = 'teapot_handle'
  pottery.add(handle)
  extras.push(handle)

  return extras
}

/** 把 createTeapotExtras 返回的对象从 pottery 上移除 */
export function removeTeapotExtras(pottery: THREE.Group, extras: THREE.Object3D[]): void {
  extras.forEach(obj => pottery.remove(obj))
}
