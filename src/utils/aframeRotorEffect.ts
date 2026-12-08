/**
 * A-Frame カスタムコンポーネント `rotor-effect`。
 *
 * 機体の 3D モデルは出さず、実機のローターの上に重ねる矢印エフェクトだけを three.js のジオメトリで組み立てる。
 * V-44（前部／後部ローター）と H-19（メインローター／テールローター）の 4 通りを、パラメータで出し分ける。
 *
 *  - 回転方向の円弧矢印（2 本）… ローター面の中でゆっくり回り続ける
 *  - 水色の下降気流 … ローター面から下へ広がる複数本の流線と、流れる矢じり
 *  - 黄色のトルクのシェブロン矢印 … 機体が回ろうとする向き（ローターと逆）を指し、その向きへ滑る
 *  - 太い赤の横押し矢印 … テールローターが尾部を横へ押す力（ワールド X 軸方向）
 *
 * 向き・形状の計算は three.js に依存しない src/utils/rotorEffect.ts にまとめ、vitest で検証している。
 * 日本語ラベルは A-Frame の a-text では出せないため、キャンバスに描いたテクスチャの板で表示する。
 *
 * 座標は rotorEffect.ts の説明を参照（水平ローターは法線が +Y、ccw = 上から見て左回り）。
 * 8frame 読み込み後、a-scene を生成する前に 1 度だけ registerRotorEffect() を呼ぶこと。
 */
import {
  ARC_RADIUS_RATIO,
  BLADE_SPEED_DEG_PER_SEC,
  arcSpans,
  bladeMaxStepDeg,
  bladeRotationStep,
  arrowHead,
  downwashPath,
  fadeEnvelope,
  phase,
  pushSign,
  spinSign,
  torqueChevronDirectionX,
  type PushDirection,
  type RotorFace,
  type Spin,
} from '@/utils/rotorEffect'

/* eslint-disable @typescript-eslint/no-explicit-any -- three.js の型定義を持たないため、必要な部分だけ緩く扱う */
type ThreeNS = Record<string, any>
type Obj = any

interface RotorData {
  spin: Spin
  color: string
  radius: number
  downwash: boolean
  torque: boolean
  push: PushDirection
  face: RotorFace
  discYaw: number
  speed: number
  torqueLabel: string
  pushLabel: string
}

interface MovingHead {
  mesh: Obj
  curve: Obj
  offset: number
}

interface RotorComponent {
  data: RotorData
  el: HTMLElement & { setObject3D(name: string, obj: Obj): void; removeObject3D(name: string): void }
  root?: Obj
  spinGroup?: Obj
  heads: MovingHead[]
  chevrons?: Obj
  chevronDir: number
  chevronBase: number
  chevronMaterials: Obj[]
  pushGroup?: Obj
  pushBase: number
  pushDir: number
  build(): void
  dispose(): void
}

const WATER = 0x4fc3f7
const WATER_LIGHT = 0xb3e5fc
const TORQUE = 0xffd600
const PUSH = 0xe53935

/** キャンバスに日本語テキストを描いた板を作る。キャンバスが使えない環境（jsdom 等）では null */
function labelMesh(THREE: ThreeNS, text: string, height: number, color: string): Obj | null {
  if (!text || typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext?.('2d')
  if (!ctx) return null

  const fontPx = 96
  ctx.font = `bold ${fontPx}px "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif`
  const textWidth = Math.ceil(ctx.measureText(text).width)
  canvas.width = Math.max(64, textWidth + 48)
  canvas.height = fontPx + 40
  // リサイズでコンテキストの設定が消えるため、もう一度設定する
  ctx.font = `bold ${fontPx}px "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 16
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'
  ctx.strokeText(text, canvas.width / 2, canvas.height / 2)
  ctx.fillStyle = color
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  const geometry = new THREE.PlaneGeometry(height * (canvas.width / canvas.height), height)
  return new THREE.Mesh(geometry, material)
}

export function registerRotorEffect(): void {
  const aframe = window.AFRAME as (AFrameGlobal & { THREE: ThreeNS }) | undefined
  if (!aframe || aframe.components['rotor-effect']) return
  const THREE = aframe.THREE

  const basic = (color: number | string, opacity = 1) =>
    new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: opacity >= 1 })

  /** シェブロン（< が 3 つ並んだ形）の 1 枚。+X 向き */
  function chevronShape(): Obj {
    const s = new THREE.Shape()
    s.moveTo(-0.3, 0.5)
    s.lineTo(0.1, 0.5)
    s.lineTo(0.5, 0)
    s.lineTo(0.1, -0.5)
    s.lineTo(-0.3, -0.5)
    s.lineTo(0.1, 0)
    s.closePath()
    return s
  }

  /**
   * ブレードの GLB（回転軸 +Y）を、エフェクトの回転矢印と同じ向きに回し、各ブレードの後ろに半透明の残像（扇形）を付ける。
   * Y 軸まわりの回転だけを書き換える。ブレード枚数・向きは GLB の頂点（1 枚 4 頂点）から求める。
   * +Y まわりの角 θ は、点 (x, z) に対し θ = atan2(-z, x)（正が上から見て反時計回り）。
   */
  aframe.registerComponent('rotor-spin', {
    schema: {
      spin: { type: 'string', default: 'ccw' },
      speed: { type: 'number', default: BLADE_SPEED_DEG_PER_SEC },
      /** 残像の長さ（度）。ブレード間隔より短くする */
      fan: { type: 'number', default: 70 },
      fanColor: { type: 'color', default: '#cfd6df' },
      /** 残像の最も濃い所の不透明度 */
      fanOpacity: { type: 'number', default: 0.4 },
    },
    init(this: any) {
      this.bladeCount = 3
      this.fanGroup = undefined
      this.onLoaded = () => this.buildFan()
      this.el.addEventListener('model-loaded', this.onLoaded)
      if (this.el.getObject3D('mesh')) this.buildFan()
    },
    update(this: any, old: any) {
      if (old && Object.keys(old).length && this.el.getObject3D('mesh')) this.buildFan()
    },
    remove(this: any) {
      this.el.removeEventListener('model-loaded', this.onLoaded)
      this.disposeFan()
    },
    disposeFan(this: any) {
      if (!this.fanGroup) return
      this.fanGroup.parent?.remove(this.fanGroup)
      this.fanGroup.traverse((o: Obj) => {
        o.geometry?.dispose?.()
        o.material?.dispose?.()
      })
      this.fanGroup = undefined
    },
    buildFan(this: any) {
      this.disposeFan()
      const root = this.el.getObject3D('mesh')
      if (!root) return
      let blade: Obj
      root.traverse((o: Obj) => {
        if (o.isMesh && !/hub/i.test(o.name)) blade = o
      })
      const pos = blade?.geometry?.attributes?.position
      if (!pos) return
      const count = Math.max(1, Math.floor(pos.count / 4))
      this.bladeCount = count
      const spin: Spin = this.data.spin === 'cw' ? 'cw' : 'ccw'
      const group = new THREE.Group()
      const slices = 10
      const length = (this.data.fan * Math.PI) / 180
      const step = length / slices
      for (let b = 0; b < count; b++) {
        let sx = 0
        let sz = 0
        for (let k = 0; k < 4; k++) {
          sx += pos.getX(b * 4 + k)
          sz += pos.getZ(b * 4 + k)
        }
        const theta = Math.atan2(-sz, sx)
        for (let i = 0; i < slices; i++) {
          // ccw は角が増える向きに回るので、残像は角の小さい側（後ろ）へ。cw は逆
          const start = spin === 'ccw' ? theta - (i + 1) * step : theta + i * step
          const opacity = this.data.fanOpacity * Math.pow(1 - i / slices, 1.6)
          const mesh = new THREE.Mesh(
            new THREE.RingGeometry(0.1, 1, 6, 1, start, step * 1.02),
            new THREE.MeshBasicMaterial({
              color: this.data.fanColor,
              transparent: true,
              opacity,
              side: THREE.DoubleSide,
              depthWrite: false,
            }),
          )
          mesh.rotation.x = -Math.PI / 2 // 面内の角 α → +Y まわりの角 α
          mesh.position.y = -0.004
          group.add(mesh)
        }
      }
      this.fanGroup = group
      root.add(group)
    },
    tick(this: any, _time: number, delta: number) {
      if (!Number.isFinite(delta) || delta <= 0) return
      const spin: Spin = this.data.spin === 'cw' ? 'cw' : 'ccw'
      this.el.object3D.rotation.y += bladeRotationStep(spin, this.data.speed, delta, bladeMaxStepDeg(this.bladeCount))
    },
  })

  aframe.registerComponent('rotor-effect', {
    schema: {
      /** 回転方向。法線側（水平ローターなら真上）から見た向き */
      spin: { type: 'string', default: 'ccw' },
      /** 回転矢印の色 */
      color: { type: 'color', default: '#e53935' },
      /** ローター半径（ローカル単位。実寸はエンティティの scale で調整パネルから合わせる） */
      radius: { type: 'number', default: 1 },
      /** 水色の下降気流を出すか（水平ローターのみ） */
      downwash: { type: 'boolean', default: false },
      /** トルクのシェブロン矢印を出すか（向きは spin の逆回りで決まる） */
      torque: { type: 'boolean', default: false },
      /** 太い横押し矢印の向き（none / left / right） */
      push: { type: 'string', default: 'none' },
      /** horizontal = 水平ローター、vertical = 垂直な回転面（テールローター） */
      face: { type: 'string', default: 'horizontal' },
      /** vertical のとき、回転面をカメラ側（+Z）から Y 軸まわりに傾ける角度（度）。0 だと正面向き */
      discYaw: { type: 'number', default: 60 },
      /** 回転矢印が回る速さ（度/秒） */
      speed: { type: 'number', default: 90 },
      /** トルク矢印の日本語ラベル（空なら出さない） */
      torqueLabel: { type: 'string', default: '' },
      /** 横押し矢印の日本語ラベル（空なら出さない） */
      pushLabel: { type: 'string', default: '' },
    },

    init(this: RotorComponent) {
      this.heads = []
      this.chevronMaterials = []
      this.chevronDir = 1
      this.chevronBase = 0
      this.pushBase = 0
      this.pushDir = 0
      this.build()
    },

    update(this: RotorComponent) {
      this.build()
    },

    remove(this: RotorComponent) {
      this.dispose()
    },

    dispose(this: RotorComponent) {
      if (!this.root) return
      this.root.traverse((o: Obj) => {
        o.geometry?.dispose?.()
        const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
        for (const m of mats) {
          m.map?.dispose?.()
          m.dispose?.()
        }
      })
      this.el.removeObject3D('rotor-effect')
      this.root = undefined
      this.spinGroup = undefined
      this.chevrons = undefined
      this.pushGroup = undefined
      this.heads = []
      this.chevronMaterials = []
    },

    build(this: RotorComponent) {
      this.dispose()
      const d = this.data
      const R = d.radius
      const spin: Spin = d.spin === 'cw' ? 'cw' : 'ccw'
      const root = new THREE.Group()
      this.root = root

      // --- 回転面（法線 +Z のローカル面を、水平なら上向き、垂直ならカメラ寄りに傾ける） ---
      const face = new THREE.Group()
      if (d.face === 'vertical') face.rotation.y = (d.discYaw * Math.PI) / 180
      else face.rotation.x = -Math.PI / 2
      root.add(face)

      // ローター面の目安になる、ごく薄い円盤
      const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 48), basic(d.color, 0.1))
      face.add(disc)

      // 回転方向の円弧矢印（2 本。面内で回り続ける）
      const spinGroup = new THREE.Group()
      this.spinGroup = spinGroup
      face.add(spinGroup)
      const tube = R * 0.07
      const arcRadius = R * ARC_RADIUS_RATIO
      for (const span of arcSpans(2, (Math.PI * 2) / 3, Math.PI * 0.15)) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(arcRadius, tube, 10, 32, span.end - span.start),
          basic(d.color, 0.95),
        )
        arc.rotation.z = span.start
        spinGroup.add(arc)

        const head = arrowHead(spin, span)
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tube * 3.4, tube * 8, 20), basic(d.color))
        cone.position.set(Math.cos(head.angle) * arcRadius, Math.sin(head.angle) * arcRadius, 0)
        cone.rotation.z = head.rotationZ
        spinGroup.add(cone)
      }

      // --- 下降気流（水平ローターのみ。ローター面から下へ広がる流線と、流れる矢じり） ---
      if (d.downwash) {
        const count = 9
        for (let i = 0; i < count; i++) {
          const pts = downwashPath(i, count, R).map((p) => new THREE.Vector3(...p))
          const curve = new THREE.CatmullRomCurve3(pts)
          const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, R * 0.03, 6, false), basic(WATER, 0.55))
          root.add(line)
          // 流線の終端の矢じり（静止）
          const endTan = curve.getTangentAt(1)
          const endCone = new THREE.Mesh(new THREE.ConeGeometry(R * 0.07, R * 0.2, 14), basic(WATER, 0.9))
          endCone.position.copy(curve.getPointAt(1))
          endCone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan)
          root.add(endCone)
          // 流れる矢じり（流線ごとに位相をずらす）
          for (const k of [0, 0.5]) {
            const mesh = new THREE.Mesh(new THREE.ConeGeometry(R * 0.06, R * 0.17, 14), basic(WATER_LIGHT, 1))
            mesh.material.transparent = true
            root.add(mesh)
            this.heads.push({ mesh, curve, offset: (i % 3) / 3 + k })
          }
        }
      }

      // --- トルクのシェブロン矢印（機体が回ろうとする向き＝ローターと逆。手前側を横切る向き） ---
      if (d.torque && d.face === 'horizontal') {
        const dir = torqueChevronDirectionX(spin)
        this.chevronDir = dir
        const size = R * 0.34
        const group = new THREE.Group()
        this.chevrons = group
        this.chevronBase = R * 1.08
        group.position.set(0, -R * 0.12, this.chevronBase)
        const inner = new THREE.Group()
        inner.scale.set(size * dir, size, size)
        group.add(inner)
        const geometry = new THREE.ShapeGeometry(chevronShape())
        for (let i = 0; i < 3; i++) {
          const outline = new THREE.Mesh(geometry, basic(0x2a2200, 0.85))
          outline.scale.set(1.18, 1.18, 1)
          outline.position.set(i * 0.4 - 0.4, 0, -0.01)
          const m = new THREE.Mesh(geometry, basic(TORQUE, 1))
          m.material.transparent = true
          m.position.set(i * 0.4 - 0.4, 0, 0)
          inner.add(outline, m)
          this.chevronMaterials.push(m.material)
        }
        root.add(group)

        const label = labelMesh(THREE, d.torqueLabel, size * 1.0, '#ffd600')
        if (label) {
          label.position.set(0, -R * 0.12 - size * 0.85, this.chevronBase)
          root.add(label)
        }
      }

      // --- 横押し矢印（ワールド X 軸方向の太い矢印） ---
      const sign = pushSign(d.push)
      if (sign !== 0) {
        this.pushDir = sign
        const group = new THREE.Group()
        this.pushGroup = group
        this.pushBase = sign * R * 1.25
        group.position.set(this.pushBase, 0, 0)
        const length = R * 1.0
        const thick = R * 0.2
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(length, thick, thick * 0.6), basic(PUSH))
        shaft.position.x = (-sign * length) / 2
        const head = new THREE.Mesh(new THREE.ConeGeometry(thick * 1.4, thick * 2.4, 4), basic(PUSH))
        // 先端が +Y を向く円錐を ±X に向ける
        head.rotation.z = sign > 0 ? -Math.PI / 2 : Math.PI / 2
        head.position.x = sign * (thick * 1.2)
        group.add(shaft, head)
        root.add(group)

        const label = labelMesh(THREE, d.pushLabel, R * 0.2, '#ff5252')
        if (label) {
          label.position.set(this.pushBase - (sign * length) / 2, thick * 1.4 + R * 0.12, 0)
          root.add(label)
        }
      }

      this.el.setObject3D('rotor-effect', root)
    },

    tick(this: RotorComponent, time: number, delta: number) {
      if (!this.root || !Number.isFinite(delta) || delta <= 0) return
      const t = time / 1000
      const spin: Spin = this.data.spin === 'cw' ? 'cw' : 'ccw'

      if (this.spinGroup) {
        this.spinGroup.rotation.z += spinSign(spin) * ((this.data.speed * delta) / 1000) * (Math.PI / 180)
      }

      for (const h of this.heads) {
        const p = phase(t, 1.6, h.offset)
        h.mesh.position.copy(h.curve.getPointAt(p))
        h.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), h.curve.getTangentAt(p))
        h.mesh.material.opacity = fadeEnvelope(p)
      }

      if (this.chevrons) {
        // シェブロンの向き（回る向き）へ滑りながら現れて消える
        const p = phase(t, 1.4)
        this.chevrons.position.x = this.chevronDir * (p - 0.5) * this.data.radius * 0.5
        const o = fadeEnvelope(p)
        for (const m of this.chevronMaterials) m.opacity = 0.35 + 0.65 * o
      }

      if (this.pushGroup) {
        // 横押しの向きへ、ぐっと押す動き
        const p = phase(t, 1.2)
        this.pushGroup.position.x = this.pushBase + this.pushDir * Math.sin(Math.PI * p) * this.data.radius * 0.18
      }
    },
  })
}
