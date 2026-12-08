/**
 * ローター矢印エフェクト（aframeRotorEffect.ts）の向き・形状計算。three.js に依存しない純粋関数だけを置く。
 *
 * 座標系は「ローター面のローカル座標」:
 *   面は XY 平面、法線は +Z。法線側（+Z 側）から見て反時計回りが「ccw」。
 * 水平ローターは、この面を X 軸まわりに -90° 回して法線を +Y（真上）に向ける。
 * そのため ccw は「上から見て左回り（反時計回り）」になる。
 */

/** 回転方向。法線側（水平ローターなら真上）から見た向き */
export type Spin = 'ccw' | 'cw'

/** 横押し矢印の向き（ワールド X 軸。left = -X、画面左） */
export type PushDirection = 'none' | 'left' | 'right'

/** 回転面の向き。horizontal = 水平ローター、vertical = 垂直ローター（テールローター） */
export type RotorFace = 'horizontal' | 'vertical'

/** ローカル面内の回転方向の符号。ccw = +1（角度が増える向き）、cw = -1 */
export function spinSign(spin: Spin): 1 | -1 {
  return spin === 'ccw' ? 1 : -1
}

/** 反作用で機体が回ろうとする向き（ローターと逆） */
export function torqueSpin(spin: Spin): Spin {
  return spin === 'ccw' ? 'cw' : 'ccw'
}

/**
 * 水平ローターを上から見て、手前側（+Z、カメラ側）が動くワールド X 方向の符号。
 * 上から見て反時計回りなら手前側は +X（右）へ、時計回りなら -X（左）へ動く。
 * トルクのシェブロン矢印は、機体の回る向き（ローターと逆）の手前側に置いて、この向きを指す。
 */
export function nearSideDirectionX(spin: Spin): 1 | -1 {
  return spin === 'ccw' ? 1 : -1
}

/** トルクのシェブロン矢印が指すワールド X 方向の符号（機体の回る向き＝ローターと逆の手前側） */
export function torqueChevronDirectionX(spin: Spin): 1 | -1 {
  return nearSideDirectionX(torqueSpin(spin))
}

export function pushSign(direction: PushDirection): -1 | 0 | 1 {
  if (direction === 'left') return -1
  if (direction === 'right') return 1
  return 0
}

export interface ArcSpan {
  /** 円弧の開始角（ラジアン） */
  start: number
  /** 円弧の終了角（ラジアン）。常に start 以上 */
  end: number
}

/** 円周を count 等分し、各区画の先頭から span ラジアンぶんの円弧を返す（隙間を残して矢印を並べる） */
export function arcSpans(count: number, span: number, offset = 0): ArcSpan[] {
  const n = Math.max(1, Math.floor(count))
  const step = (Math.PI * 2) / n
  const length = Math.min(span, step * 0.95)
  return Array.from({ length: n }, (_, i) => ({
    start: offset + i * step,
    end: offset + i * step + length,
  }))
}

export interface ArrowHead {
  /** 矢じりを置く円周上の角度（ラジアン） */
  angle: number
  /** 矢じり（先端が +Y を向く円錐）を面内で回す角度（ラジアン）。先端が回転方向の接線を向く */
  rotationZ: number
}

/**
 * 円弧の矢じりの位置と向き。ccw は円弧の終端、cw は始端に置き、先端は回転方向の接線を向く。
 * 円周上の角度 θ の接線（ccw 向き）は (-sinθ, cosθ)。+Y を向く円錐をこの向きにするには Z まわりに θ、
 * 逆向き（cw）なら θ - π 回せばよい。
 */
export function arrowHead(spin: Spin, span: ArcSpan): ArrowHead {
  if (spin === 'ccw') return { angle: span.end, rotationZ: span.end }
  return { angle: span.start, rotationZ: span.start - Math.PI }
}

/** ローカル面内での、角度 theta・向き spin の進行方向（単位ベクトル [x, y]） */
export function tangent(spin: Spin, theta: number): [number, number] {
  const s = spinSign(spin)
  return [-Math.sin(theta) * s, Math.cos(theta) * s]
}

/**
 * 下降気流の流線 1 本分の折れ線（水平ローターのワールド座標、y 下向き）。
 * ローター面（y = 0）の円周付近から始まり、下へ行くほど外へ広がる。
 *
 * @param index  流線の番号 0..count-1（方位角は等間隔）
 * @param radius ローター半径
 * @param steps  分割数（点は steps + 1 個）
 */
export function downwashPath(index: number, count: number, radius: number, radiusStart = 0.25, steps = 16): [number, number, number][] {
  const phi = (index / Math.max(1, count)) * Math.PI * 2
  const points: [number, number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    // 始点は面の内側寄り、下へ行くほどゆるやかに外へ広がる
    const rho = radius * (radiusStart + (1.15 - radiusStart) * Math.pow(t, 1.35))
    const y = -radius * 1.9 * t
    points.push([rho * Math.cos(phi), y, rho * Math.sin(phi)])
  }
  return points
}

/**
 * 0〜1 を繰り返す位相。流れる矢じりの位置・シェブロンの滑りに使う。
 * @param time 経過秒
 * @param period 1 周期の秒数
 * @param offset 0〜1 の位相ずらし
 */
export function phase(time: number, period: number, offset = 0): number {
  const p = (time / period + offset) % 1
  return p < 0 ? p + 1 : p
}

/** 0→1 の位相に対する不透明度。立ち上がりと終わりを滑らかに絞る */
export function fadeEnvelope(p: number): number {
  return Math.sin(Math.PI * Math.min(1, Math.max(0, p)))
}

/** 回転矢印の円弧の半径がローター半径に占める割合。ブレード先端もここに揃える */
export const ARC_RADIUS_RATIO = 0.82

/**
 * ブレード先端半径がエフェクトの radius に占める割合（= 1）。
 * 現地では調整パネルで全体を実機のローターに合わせて拡大するため、ブレードは実寸の比率（翼弦/半径）のままにして
 * 「先端 = ローター半径」を基準にする。回転矢印の円弧（ARC_RADIUS_RATIO）より外へ出てよい。
 */
export const BLADE_TIP_RADIUS_RATIO = 1

/**
 * ブレードの回転速度の既定値（度/秒）= 120rpm。
 * 実機は毎分 200〜300 回転（1200〜1800 度/秒）だが、60fps でも 1 コマ 20〜30 度進み、30fps 以下では
 * ブレード間隔（3 枚で 120 度）の半分を超えて止まって／逆回りに見える。そこで本体は 720 度/秒に抑え、
 * 速さの印象は各ブレードの後ろに引く半透明の残像（扇形）で出す。
 */
export const BLADE_SPEED_DEG_PER_SEC = 720

/** 1 コマで進めてよい上限をブレード間隔に対する割合で表す（0.25 = 間隔の 1/4 まで）。超えたら遅く回す */
export const BLADE_MAX_STEP_FRACTION = 0.25

/** ブレード枚数 → 1 コマの回転量の上限（度）。フレームレートが落ちてもストロボ状（止まって見える・逆回りに見える）にしない */
export function bladeMaxStepDeg(bladeCount: number): number {
  return (360 / Math.max(1, bladeCount)) * BLADE_MAX_STEP_FRACTION
}

/**
 * ブレードモデル（回転軸が +Y）の 1 フレームぶんの Y 軸まわりの回転量（ラジアン）。
 * three.js では +Y まわりの正の回転が「上から見て反時計回り」なので、ccw は正、cw は負。
 * 垂直ローターは軸を回転面の法線（+Z 側）へ倒して置くため、法線側から見た向きも同じになる。
 * maxStepDeg を渡すと 1 コマの回転量をその角度までに抑える（フレームが飛んでもストロボ状にならない）。
 */
export function bladeRotationStep(spin: Spin, speedDegPerSec: number, deltaMs: number, maxStepDeg = Infinity): number {
  const deg = Math.min((speedDegPerSec * deltaMs) / 1000, maxStepDeg)
  return spinSign(spin) * deg * (Math.PI / 180)
}
