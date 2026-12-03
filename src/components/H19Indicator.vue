<script setup lang="ts">
/**
 * H-19 のインジケーター（HTML/SVG オーバーレイ）。機体を真上から見た模式図で、
 * メインローターの回転（青）→ 機体がトルクで振れる（緑）→ 反トルクで押し戻される（赤）を繰り返す。
 *
 * 図の向き: 機首が左、尾部が右。メインローターは上から見て左回り（反時計回り）なので、
 * 反作用のトルクで機体は右回り（時計回り）に回ろうとし、尾部は下へ振れる。
 * 反トルク（テールローターの横押し）は尾部を上へ押し返す。
 *
 * emphasis で 6A（main: ローターとトルクを強調）と 6B（tail: テールローターと反トルクを強調）を出し分ける。
 * アニメーションは CSS のみ。prefers-reduced-motion では止める。
 */
defineProps<{ emphasis: 'main' | 'tail' }>()
</script>

<template>
  <figure
    class="h19-indicator"
    :class="`h19-indicator--${emphasis}`"
    aria-label="インジケーター：機体を真上から見た、トルクと反トルクの模式図"
  >
    <figcaption class="h19-indicator__caption">インジケーター（真上から）</figcaption>
    <svg viewBox="0 0 240 190" aria-hidden="true">
      <defs>
        <marker id="h19i-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="2.4" markerHeight="2.4" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#43d17c" />
        </marker>
        <marker id="h19i-blue" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="2.6" markerHeight="2.6" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#5c8dff" />
        </marker>
        <marker id="h19i-red" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="2.2" markerHeight="2.2" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#ff5252" />
        </marker>
      </defs>

      <!-- 機体全体（ローター中心 (100, 90) まわりにトルクで振れる） -->
      <g class="h19-indicator__body">
        <!-- 胴体と尾部（機首は左） -->
        <ellipse cx="92" cy="90" rx="38" ry="15" fill="#e8eef5" />
        <ellipse cx="68" cy="90" rx="12" ry="9" fill="#9fc4e8" />
        <rect x="120" y="87" width="84" height="6" rx="3" fill="#cdd6e0" />
        <!-- 尾部の水平尾翼と、テールローター -->
        <rect x="196" y="82" width="8" height="16" rx="2" fill="#cdd6e0" />
        <g class="h19-indicator__tail-rotor">
          <line x1="206" y1="72" x2="206" y2="108" stroke="#ffb3b3" stroke-width="3" stroke-linecap="round" />
          <line x1="190" y1="90" x2="222" y2="90" stroke="#ffb3b3" stroke-width="3" stroke-linecap="round" opacity="0.5" />
        </g>
        <!-- メインローター（上から見て左回り＝画面で反時計回りに回る） -->
        <g class="h19-indicator__rotor">
          <circle cx="100" cy="90" r="30" fill="rgb(92 141 255 / 14%)" />
          <path d="M100 90 L100 56 M100 90 L100 124" stroke="#9ab8ff" stroke-width="3" stroke-linecap="round" />
          <path d="M130 90 A30 30 0 0 0 100 60" fill="none" stroke="#5c8dff" stroke-width="5" stroke-linecap="round" marker-end="url(#h19i-blue)" />
          <path d="M70 90 A30 30 0 0 0 100 120" fill="none" stroke="#5c8dff" stroke-width="5" stroke-linecap="round" marker-end="url(#h19i-blue)" />
        </g>
      </g>

      <!-- トルク方向（緑）: 機体が回ろうとする向き。上から見て右回り（時計回り） -->
      <path
        class="h19-indicator__torque"
        d="M156 111 A60 60 0 0 1 44 111"
        fill="none"
        stroke="#43d17c"
        stroke-width="7"
        stroke-linecap="round"
        marker-end="url(#h19i-green)"
        opacity="0"
      />

      <!-- 反トルク（赤）: 尾部を押し返す。尾部は下へ振れるので、上向きに押す -->
      <g class="h19-indicator__anti">
        <line x1="206" y1="170" x2="206" y2="126" stroke="#ff5252" stroke-width="8" stroke-linecap="round" marker-end="url(#h19i-red)" />
      </g>

      <text class="h19-indicator__text h19-indicator__text--blue" x="100" y="22" text-anchor="middle">メインローターの回転</text>
      <text class="h19-indicator__text h19-indicator__text--green" x="14" y="172" text-anchor="start">トルク方向</text>
      <text class="h19-indicator__text h19-indicator__text--red" x="194" y="178" text-anchor="end">反トルク</text>
    </svg>
  </figure>
</template>

<style scoped>
.h19-indicator {
  position: fixed;
  z-index: 7;
  margin: 0;
  /* 縦向き: HUD の下、左端。解説パネルは下の帯なので重ならない。--ar-hud-bottom は HUD が高いプレビュー用 */
  top: var(--ar-hud-bottom, calc(env(safe-area-inset-top, 0px) + 60px));
  left: 12px;
  width: 188px;
  padding: 6px 8px 4px;
  box-sizing: border-box;
  color: #eefaff;
  background: rgb(7 25 40 / 82%);
  border: 1px solid rgb(89 205 255 / 45%);
  border-radius: 12px;
  pointer-events: none;
}
.h19-indicator__caption {
  font-size: 0.68rem;
  line-height: 1.2;
  color: #81dfff;
  font-weight: bold;
}
.h19-indicator svg { display: block; width: 100%; height: auto; overflow: visible; }

.h19-indicator__text { font-size: 13px; font-weight: bold; paint-order: stroke; stroke: rgb(7 25 40); stroke-width: 3px; stroke-linejoin: round; }
.h19-indicator__text--blue { fill: #8fb0ff; }
.h19-indicator__text--green { fill: #5be08f; }
.h19-indicator__text--red { fill: #ff7b7b; }

/* 全体で 6 秒のループ: ローターが回る → 機体がトルクで振れる → 反トルクで押し戻される */
.h19-indicator__body {
  transform-origin: 100px 90px;
  animation: h19i-sway 6s ease-in-out infinite;
}
.h19-indicator__rotor {
  transform-box: view-box;
  transform-origin: 100px 90px;
  animation: h19i-spin 1.4s linear infinite;
}
.h19-indicator__tail-rotor {
  transform-box: view-box;
  transform-origin: 206px 90px;
  animation: h19i-spin-tail 0.5s linear infinite;
}
.h19-indicator__torque { transform-box: view-box; animation: h19i-torque 6s ease-in-out infinite; }
.h19-indicator__anti { animation: h19i-anti 6s ease-in-out infinite; }

/* メインローターは上から見て左回り＝画面で反時計回り（負の角度） */
@keyframes h19i-spin { to { transform: rotate(-360deg); } }
@keyframes h19i-spin-tail { to { transform: rotate(360deg); } }
/* 0〜35% トルクで時計回りに振れる / 35〜55% 保持 / 55〜90% 反トルクで押し戻される */
@keyframes h19i-sway {
  0%, 5% { transform: rotate(0deg); }
  35%, 55% { transform: rotate(14deg); }
  90%, 100% { transform: rotate(0deg); }
}
@keyframes h19i-torque {
  0%, 5% { opacity: 0.15; }
  15%, 40% { opacity: 1; }
  60%, 100% { opacity: 0.15; }
}
@keyframes h19i-anti {
  0%, 40% { opacity: 0.15; transform: translateY(8px); }
  55%, 75% { opacity: 1; transform: translateY(0); }
  95%, 100% { opacity: 0.15; transform: translateY(8px); }
}

/* 6A はメインローターとトルクを、6B はテールローターと反トルクを強調する */
.h19-indicator--main .h19-indicator__anti,
.h19-indicator--main .h19-indicator__tail-rotor,
.h19-indicator--main .h19-indicator__text--red { opacity: 0.45; }
.h19-indicator--tail .h19-indicator__rotor,
.h19-indicator--tail .h19-indicator__text--blue,
.h19-indicator--tail .h19-indicator__text--green { opacity: 0.45; }
.h19-indicator--tail .h19-indicator__torque { animation-name: h19i-torque-dim; }
@keyframes h19i-torque-dim {
  0%, 5% { opacity: 0.1; }
  15%, 40% { opacity: 0.5; }
  60%, 100% { opacity: 0.1; }
}

@media (prefers-reduced-motion: reduce) {
  .h19-indicator__body,
  .h19-indicator__rotor,
  .h19-indicator__tail-rotor,
  .h19-indicator__torque,
  .h19-indicator__anti { animation: none; }
  .h19-indicator__torque,
  .h19-indicator__anti { opacity: 1; transform: none; }
  .h19-indicator--tail .h19-indicator__torque { opacity: 0.5; }
}

/* 横向きモード: 右側が解説パネルなので、左下に置く（中央の照準・HUD とも重ならない） */
html[data-layout='landscape'] .h19-indicator {
  top: auto;
  right: auto;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 12px);
  left: calc(env(safe-area-inset-left, 0px) + 12px);
  width: 176px;
}
</style>
