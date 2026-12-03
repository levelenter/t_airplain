# このプロジェクトについて
所沢航空発祥記念館のWebARコンテンツプロジェクトです。

画像ARマーカー（番号入りの専用マーカー画像、8th Wall の Image Target）による6DoFのARコンテンツとする。


# 技術要件
vuejs
typescript 
a-frame
three.js
Open Source 8thwall

# 画面構成
メニュー画面でスタートするとカメラビューに遷移する
カメラビューで画像ARマーカーを認識すると、マーカーに対応するそれぞれのコンテンツを見ることができる。

# プロジェクトの構成
src/
  assets/
  components/
    ArContent.vue       マーカー追従・表示切替・配置適用をまとめた共通の入れ物
    TransformPanel.vue  ?debug=true のときに出る配置調整パネル
  composables/
    useDebugMode.ts     ?debug=true の判定と引き継ぎ
  config/
    content-transforms.json  各コンテンツの配置設定（調整結果の置き場所）
  pages/
    StartView.vue
    CameraView.vue
    Contents1.vue /public/3dmodels/model1_t1b_intake.glb（T-1B ノーズ・吸気）
    Contents2.vue /public/3dmodels/model2_t6g_wing_ar.glb（T-6G 主翼のひみつ：翼断面・気流・揚力・上反角）
    Contents3.vue /public/3dmodels/model3_jet.glb（ジェットエンジン）
    Contents4.vue /public/3dmodels/model4_C1_set.glb（C-1輸送機）
    Contents5A.vue / Contents5B.vue  V-44 バートル 前部／後部ローターの矢印エフェクト（rotor-effect）
    Contents6A.vue / Contents6B.vue  H-19 シコルスキー メインローター／テールローターの矢印エフェクト（rotor-effect）
  router/
  stores/
  utils/
  App.vue
  main.ts

# 8th Wall（オープンソース版）について
8th Wall は 2026 年に OSS 化され、8thwall.com のホスティングは終了した（現 8thwall.org / GitHub: [8thwall/8thwall](https://github.com/8thwall/8thwall)）。本プロジェクトは以下の OSS 配布物を使用する。APIキーやアカウント登録は不要。

- `@8thwall/engine-binary` — エンジン本体（Distributed Engine Binary、SLAM入り・バイナリ限定ライセンス）。`data-preload-chunks="slam"` 付きで読み込むことで **6DoF ワールドトラッキング + Image Targets** が有効になる
- `@8thwall/xrextras` / `@8thwall/landing-page` — ヘルパー・非対応端末向けフォールバック（MIT）
- 8-Frame（`public/scripts/8frame-1.5.0.min.js`）— 8th Wall が調整した A-Frame 1.5.0（MIT）
- `@8thwall/image-target-cli` — 画像マーカーのメタデータをローカル生成する CLI

## 6DoF の仕組み
`CameraView.vue` の `<a-scene xrweb>` が SLAM によるワールドトラッキングを起動する
（`disableWorldTracking: true` を付けると 3DoF 相当になるため付けないこと）。
マーカー認識は `xrextras-named-image-target` コンポーネントが `xrimagefound / xrimagelost`
イベントに応じてコンテンツの表示とポーズ追従を行う。

# 開発手順

```bash
npm install
npm run dev          # http://localhost:5173
```

- 動作確認: メニュー →「スタート」→ カメラ許可 → `public/marker/ar_image_number/` のマーカー画像
  （`01.png`〜`04.png`・`05a.png`・`05b.png`・`06a.png`・`06b.png`）を別画面に表示（または印刷）してかざすと、
  マーカーを認識 → タップを促す表示 → タップでコンテンツが現れる
- dev サーバーは全インターフェース（`0.0.0.0:5173`）で待受するため（`vite.config.ts` の `server.host`）、
  同じ LAN や VPN（WireGuard / Tailscale）の端末からは `http://<この Mac の IP>:5173/ar/preview` で開ける
  （例: WireGuard 側 `http://10.255.25.185:5173/ar/preview`、Tailscale 側 `http://100.68.153.122:5173/ar/preview`）
- 実機（スマホ）でカメラを使う場合は HTTPS が必須。ngrok 等でトンネルするのが簡単: `ngrok http 5173`
- マーカーの追加方法は `public/image-targets/README.md` を参照
  （`npx @8thwall/image-target-cli@latest` で生成 → `src/utils/markers.ts` に登録）

> `public/` に置く静的ファイルは **ASCII のファイル名にすること**。
> macOS はファイル名を Unicode NFD で保存するため、濁点を含む日本語名（例: `〜など）.mp3`）は
> コード中の文字列と URL が一致せず 404 になる。

# 開発用プレビュー（/preview）

スマホ実機やカメラを使わずに、マーカー上の AR コンテンツの見え方を PC のブラウザで確認できます。
AR から外したマーカー（`markers.ts` で `previewOnly: true`、現在は Marker7）もここでは選べます。

1. `npm run dev` で開発サーバーを起動し、メニュー画面の「開発用プレビュー（カメラ不要）」を押す
   （URL 直接なら `http://localhost:5173/ar/preview`）
2. 上部のプルダウンで確認したいマーカーを選ぶ
3. マウスドラッグで視点を回転、ホイールで拡大縮小。「視点リセット」で初期視点に戻る
4. 右側の調整パネルで位置・回転・倍率・自動回転を変更できる。「JSON を送信」で
   `content-transforms.json` がダウンロードされるので、`src/config/` に置けば反映される

仕組み: 8th Wall（XR8）は起動せず、A-Frame（8frame）だけでシーンを描画します。
実機と同じ `Contents1〜7（5A〜6B 含む）` と同じ配置値を使い、マーカー画像（`public/image-targets/*_cropped.*`）を
原点に置いた板として表示します。座標系は 8th Wall の画像ターゲットに合わせ、
画像中心が原点・画像の上方向が +Y・画像の正面が +Z、画像の長辺が 1 単位です。
GLB 内アニメーションや加算合成（マーカー7）もそのまま動きます。

関連ファイル:

    src/pages/PreviewView.vue      プレビュー画面
    src/utils/aframeOrbitCamera.ts ドラッグ周回・ホイールズームのカメラ
    src/utils/arPreview.ts         マーカー JSON の読み込みと板の寸法計算
    src/components/ArContent.vue   プレビュー時はマーカー追従要素を素の a-entity に置き換える

# コンテンツの配置調整（?debug=true）

各コンテンツの表示位置・向き・大きさは `src/config/content-transforms.json` が持つ。
現地で実物を見ながら調整し、その結果を JSON で開発者へ送って反映する運用を想定している。

## 調整する（現地の担当者）

1. URL に `?debug=true` を付けて開く（例: `https://demo.blockvrock.com/ar/?debug=true`）
   - このクエリは「スタート」でカメラ画面へ移動しても引き継がれる
2. マーカーを認識させ、画面をタップしてコンテンツを表示する
3. 画面右上の「調整」ボタンで調整パネルを開く
4. 位置(XYZ) / 回転(XYZ) / 大きさ / 自動回転 を、実物を見ながら調整する
   - パネルは「▼」で折りたたむとモデル全体を確認できる
   - 調整対象は「いま認識しているマーカー」に自動で切り替わる
5. 「JSON を送信」を押す
   - スマホの共有シートからメールアプリを選ぶと、`content-transforms.json` を
     **添付したまま送信**できる（mailto: は添付を扱えないため Web Share API を使用）
   - 共有に対応していない環境では、同じ内容がファイルとして保存される

## 反映する（開発者）

受け取った `content-transforms.json` を所定の場所へ上書きし、ビルドして配信する。

```bash
cp ~/Downloads/content-transforms.json src/config/content-transforms.json
npm run build
```

JSON の項目が欠けていたり値が壊れている場合は、その項目だけ
`src/utils/contentTransform.ts` の既定値に自動でフォールバックするため、
一部だけ差し替えた JSON でも安全に読み込める。
### AR2：T-6G 主翼のひみつ

`number_02`を認識してタップすると、翼断面と上反角の説明用GLBを表示します。
飛行機全体は含みません。青・赤の気流は内蔵クリップ `Airflow_Loop_4s` を4秒周期で再生します。
表示倍率は0.18、自動回転は無効です。`gltf-animation`はA-Frameの描画ループで更新し、
非表示中は更新を止め、コンポーネント削除時にはミキサーを解放します。
形状・角度・気流は説明用の模式表現です。実機では `?debug=true` の調整パネルで
マーカーに対する位置・向き・倍率を調整してください。

### AR3：ジェットエンジンの吸気とアフターバーナー

`number_03` を認識してタップすると、写真を参考にした模式的な
円筒形エンジン・吸気ファン・断面と、吸気口へ吸い込まれる光の流線、ノズルから噴き出すアフターバーナーの青白い炎を表示します。

モデルは 3 つの GLB に分かれています。

- `model3_jet_airflow.glb` … エンジン本体とファン回転のみ（クリップ `Jet_Airflow_Loop_4s`）。
  旧版の水色の吸気ストリーク、紫〜水色の排気ストリーク・流線・半透明の筒は除去しました。
- `model3_jet_intake_glow.glb` … 吸気。風エフェクト用スキル `blender-orbit-glow` の手法（Marker1 と同じ）で、
  吸気口の前方から収束して吸い込まれるらせん状の光 22 本を X 軸まわりに 1 回転／4 秒で回します。
  クリップ `Jet_Intake_Glow_Loop_4s`。生成は `__dev/output/glow_trails/create_jet_intake_glow.py`。
- `model3_jet_afterburner_glow.glb` … アフターバーナー。専用スキル **`.claude/skills/blender-afterburner/`** の**既定値そのまま**で生成します
  （エンジン座標だけ指定）。青白い炎だけで、静止した形状はなく、ループ 0.5 秒・60fps で勢いを出しています。この構成はスキルの確定版（2026-09-17）です。
  - 中心: 回転するらせんの束 54 本（4 回転／ループ）。根元は出口半径の約 0.86 で光条の筒に接し、先端へ向かって蝋燭の炎のように
    一点へ細く収束する（`--core-taper candle`）。出口付近は白熱、下流ほど青く薄くなり、衝撃波ダイヤ 5 つは X 位置固定の明るい脈動。
    長さは全体の 2/3（`--core-length 0.667`）
  - 光条: 短い明るい光条 44 本が出口半径の 0.9 倍の筒（`--tail-radius 0.9`）の中を出口から下流へ移動して両端でフェード。
    走行域は全体の 1.25 倍（`--tail-length 1.25`）にわたるらせんと同じ炎型の円錐で、外側の光条ほど円錐が細くなる手前で消える
  - 陽炎: 淡い波状リボン 16 本が光条の筒のすぐ外側を逆向き 2 群でゆっくり回り、輪郭が揺らめく（収束させない）。長さは 1.25 倍
  クリップ `Jet_Afterburner_Glow_Loop_05s`（約 4.0 MB）。

`Contents3.vue` は 3 entity で、吸気と炎の entity にだけ `additive-glow` を付けます。
模型への重ね合わせ用に自動回転は無効。位置・回転・倍率は `?debug=true` またはメニューの「開発用プレビュー」で調整してください。
模型の実測寸法やマーカーからの距離を反映したモデルではありません。

作業フォルダは `__dev/output/jet_afterburner/`（機体のみを出す `create_jet_airframe.py`、炎の生成物、AR 相当プレビュー）。
`__dev/output/jet_ar3/` は旧版の生成物で、現在は使いません。

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --python __dev/output/jet_afterburner/create_jet_airframe.py
python3 __dev/output/glow_trails/finalize_airframe.py __dev/output/jet_afterburner/model3_jet_airframe.glb --clip Jet_Airflow_Loop_4s --copy-to public/3dmodels/model3_jet_airflow.glb --forbid Exhaust --forbid "Plume envelope" --forbid "moving streak"
/Applications/Blender.app/Contents/MacOS/Blender -b --python __dev/output/glow_trails/create_jet_intake_glow.py
python3 .claude/skills/blender-orbit-glow/scripts/finalize_glb.py __dev/output/glow_trails/model3_jet_intake_glow.glb --clip Jet_Intake_Glow_Loop_4s --copy-to public/3dmodels/
/Applications/Blender.app/Contents/MacOS/Blender -b --python .claude/skills/blender-afterburner/scripts/create_afterburner.py -- --out __dev/output/jet_afterburner/model3_jet_afterburner_glow.glb --axis X --exit 7.7 --center 0,2 --exit-radius 1.22
python3 .claude/skills/blender-afterburner/scripts/finalize_glb.py __dev/output/jet_afterburner/model3_jet_afterburner_glow.glb --clip Jet_Afterburner_Glow_Loop_05s --copy-to public/3dmodels/
node .claude/skills/blender-afterburner/scripts/shot_preview.mjs . public/3dmodels/model3_jet_afterburner_glow.glb __dev/output/jet_afterburner 13,0,2 16 0.05 0.25
```

### AR1：T-1Bの「鼻」のひみつ

`number_01` を認識してタップすると、
白・オレンジのノーズ断面と、吸気口へ流れ込む水色の光の流線を表示します。

モデルは 2 つの GLB に分かれています。

- `model1_t1b_intake.glb` … ノーズ断面と模式的な J3 エンジン（静的、アニメーションなし）
- `model1_t1b_airflow_glow.glb` … 吸気の光の流線。`blender-orbit-glow` スキルの手法
  （多層リボン＋頂点カラー＋Unlit＋加算合成）で、吸気軸へ収束するらせん状のリボン 17 本を
  X 軸まわりに 1 回転／4 秒で回します。らせんはねじなので、回すと光の脈動が吸気口へ流れ込んで見えます。
  クリップ `Intake_Glow_Loop_4s`。`Contents1.vue` ではこの entity にだけ `additive-glow` を付け、
  機体側は通常描画のままにしています（機体まで加算合成にすると白飛びするため）。

画面下に要約と開閉できる詳細解説を表示します。

編集用 Blender ファイル・生成スクリプト・AR 相当プレビューは `__dev/output/t1b_glow/`。
再生成は次の通り（`__dev/output/t1b_ar1/` は旧版・矢印入りの生成物で、現在は使いません）。

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b --python __dev/output/t1b_glow/create_fuselage.py
cp __dev/output/t1b_glow/model1_t1b_intake.glb public/3dmodels/
/Applications/Blender.app/Contents/MacOS/Blender -b --python __dev/output/t1b_glow/create_intake_glow.py
python3 .claude/skills/blender-orbit-glow/scripts/finalize_glb.py __dev/output/t1b_glow/model1_t1b_airflow_glow.glb --clip Intake_Glow_Loop_4s --copy-to public/3dmodels/
node .claude/skills/blender-orbit-glow/scripts/shot_preview.mjs . public/3dmodels/model1_t1b_airflow_glow.glb __dev/output/t1b_glow 0 0 1 2
```

形状と流路は写真・原稿に基づく説明用模式図で、実測モデルや流体解析ではありません。
秒速約220mは提供原稿の参考値で、実機の特定運転条件を検証した値ではありません。
初期倍率0.3、自動回転なし。実機への重ね合わせは `?debug=true` またはメニューの「開発用プレビュー」で調整してください。

### 5A・5B・6A・6B：V-44 / H-19 を「寄って体験する」2 か所ずつ

現地調査で、ヘリ全体を画角に入れながらマーカーを認識させるのが難しいと分かったため、
V-44 と H-19 は実機のローターに寄って見る AR に作り替えた（旧 `number_05` / `number_06` は廃止）。
**機体の 3D モデルは出さず、実機の上に矢印エフェクトだけを重ねる。**
マーカーは実機近くのスタンドに立てる想定で、エフェクトは既定でマーカーの上方に出る。
位置・向き・倍率は現地で `?debug=true` の調整パネル（または開発用プレビュー）から合わせ、
JSON を `src/config/content-transforms.json` に反映する（キーは `5a` `5b` `6a` `6b`）。

| 表示番号 | ターゲット名 | コンテンツ ID | 内容 |
|---|---|---|---|
| 5A | `number_05a` | `5a` | V-44 前部ローター。赤の円弧矢印（上から見て左回り）、水色の下降気流、黄色のトルク矢印 |
| 5B | `number_05b` | `5b` | V-44 後部ローター。青の円弧矢印（上から見て右回り）、水色の下降気流、トルク矢印（5A と逆向き） |
| 6A | `number_06a` | `6a` | H-19 メインローター。青の円弧矢印、水色の下降気流、トルク矢印。＋インジケーター |
| 6B | `number_06b` | `6b` | H-19 テールローター。垂直な回転面に赤の円弧矢印、太い赤の「テールローターの横押し」矢印（水平）。＋インジケーター |

- エフェクト本体は A-Frame コンポーネント `rotor-effect`（`src/utils/aframeRotorEffect.ts`）が three.js のジオメトリで手続き的に作る
  （GLB は使わない）。向き・形状の計算は `src/utils/rotorEffect.ts` に分離してあり、`src/__tests__/rotorEffect.spec.ts` で検証している。
  パラメータは `spin`（`ccw`＝上から見て左回り / `cw`）、`color`、`radius`、`downwash`、`torque`（向きは spin の逆回りで決まる）、
  `push`（`left` / `right`）、`face`（`horizontal` / `vertical`）、`discYaw`、`speed`、`torqueLabel`、`pushLabel`。
  各 `pages/Contents5A.vue` ほかがパラメータを渡すだけ。「トルク」などの日本語ラベルはキャンバスに描いたテクスチャの板で出す。
- 解説文は HTML オーバーレイ（`RotorExplanation.vue`。横向きモード対応）。文言は `ArContentExplanations.vue` に持つ。
  指示書（`__dev/docs/20261202_所沢航空_AR.pdf`）の 5B は「前部のローター／機体の前側」と書かれているが、
  後部ローターの説明なので誤記と判断し「後部のローター／機体の後ろ側」に直している。
- H-19（6A・6B）には、機体を真上から見たインジケーター（`H19Indicator.vue`、HTML/SVG）を出す。
  メインローターの回転（青）→ トルクで機体が振れる（緑）→ 反トルク（赤）で押し戻される、を CSS アニメーションで繰り返す。
  6A はメインローターとトルク、6B はテールローターと反トルクを強調する。`prefers-reduced-motion` では止まる。
  6A・6B の解説とインジケーターはタップ後に出る（5A・5B の解説は認識した時点で出る）。
- 機体モデルが無いので、これらの表示中は HUD の「エフェクトのみ」切り替えを出さない。
- 開発用プレビュー（/preview）でも HTML の解説・インジケーターが出る（調整パネルを開いている間は隠れるので、閉じて確認する）。
- `public/3dmodels/` の旧 V-44 / H-19 の GLB（`model5_*` / `model6_*`）は今は使っていないが残してある。
- 印刷用マーカー: `__dev/output/markers_5A_5B_6A_6B.pdf`（A4 に 1 枚ずつ）。

### Marker7（実験用・AR からは除外）：緑に発光する軌道の光跡エフェクト

実験用コンテンツです。**AR（カメラ画面）では認識・表示しません**（`src/utils/markers.ts` で
`previewOnly: true`。対応するマーカー画像・画像ターゲットは無く、メニューの一覧にも出ません）。
開発用プレビュー（/preview）では「プレビューのみ」として選択でき、無地の板の上で見え方を確認できます。
共通の中心を囲む20本の傾いたリング（主軌道9本・淡い内側5本・細い外側6本）が
それぞれ別方向・別速度で回転し、全体もゆっくり歳差運動します。
各リングは「細く明るい芯＋広く淡いハロー」の多層リボンで、明るさの脈動が軌道上を流れます。
機体・説明パネル・3Dラベルは含みません。配置倍率0.25、自動回転なし。

配信用モデルは `public/3dmodels/model7_wind_study.glb`、クリップは `Wind_Study_Loop_4s`（4秒ループ）。
マテリアルは `KHR_materials_unlit` ＋頂点カラー（RGBA）。glTFに加算合成の仕様がないため、
`src/utils/aframeAdditiveGlow.ts` の `additive-glow` コンポーネントが読み込み後に
three.js マテリアルを加算合成・depthWrite無効へ切り替え、光の軌跡として表示します。
Blenderファイルと生成・検証スクリプトは `__dev/output/wind_ar7_v2/`（旧版の直線風は `wind_ar7/`）。
Blenderで `create_model.py` を実行してから `python3 __dev/output/wind_ar7_v2/finalize_glb.py` で更新します。
Blender側の `preview.png` はライティング付きで参考程度です。AR相当の見た目は
`node __dev/output/wind_ar7_v2/shot_preview.mjs <glbとpreview_page.htmlを置いたフォルダ>` で撮影した
`ar_preview_t*.png` を確認してください（インストール済みChromeを使用）。
プレビューの濃紺背景は確認用で、ARには含みません。
`__dev/integration/ar7-check.html` はカメラなしで表示・停止を確認する開発用ページです。
