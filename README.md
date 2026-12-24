# 蒼嵐物語

原創 3D 開放世界網頁遊戲。操控貓咪騎士蒼嵐與動物夥伴們，探索六大區域、與多種怪物戰鬥。

武器共 8 把，風/火/冰/雷/水/草/岩/光各一把（初始武器：風・疾風雙短劍）。

## 遊玩

開啟 GitHub Pages 連結即可遊玩，建議使用電腦瀏覽器。

- WASD 移動、方向鍵／滑鼠拖曳轉視角、點畫面滑鼠鎖定
- 左鍵普攻（按住連招）、右鍵蓄力、E 戰技、Q 大招
- B 商店、G 武器養成、I 背包、M 地圖、P 設定

## 架構（分層）

classic scripts，依 `index.html` 載入順序共享全域，勿任意改順序。
依賴方向：設定/資料/事件 → 基礎 → 世界/角色 → 特效/狀態 → 介面/敵人/戰鬥 → 輸入/玩家/AI → 主程式。

```
index.html          HTML 結構與載入標籤
css/style.css       全部樣式
js/config.js        設定層：CFG 具名常數（特效節奏/戰鬥/鏡頭/克制倍率）、畫質檔、難度表
js/bus.js           事件匯流排 Bus（enemy:hit / combat:cast / combat:finale / player:hurt）
js/data.js          資料層：區域/傳送門、角色、怪物、元素克制、武器裝備、連段、委託、特效配色
js/core.js          基礎層：工具/Ease/makePool、renderer/scene/camera、橫式、畫質與難度邏輯
js/world.js         世界層：地形、安全區、裝飾、氛圍、風鈴村/NPC
js/characters.js    角色層：主角/武器/怪物模型建構
js/audio.js         音效層：WebAudio 合成 SFX
js/fx.js            特效層：shader 柔邊、時間軸編排、粒子/拖尾/法陣/地面殘留/元素附著（FX API）
js/state.js         狀態層：全域狀態 G（所有權在此）、拾取物、HUD
js/ui/              介面模組（依序載入，共享全域；對外 UI_API 在 hud.js）
  core.js           克制/背包資料/養成數值/狀態效果
  shop.js           裝備商店（列表靜態縮圖＋詳情漂浮預覽）
  bag.js            背包（裝備/藥水/材料，與商店養成不連動）
  grow.js           武器養成（列表＋3D 預覽＋數據列）
  settings.js       設定說明（克制表等）＋意見回饋浮層
  map.js            全屏地圖/傳送、滑鼠鎖定、snackbar
  hud.js            面板開關、訊息、購買/換裝操作、UI_API
js/enemies.js       敵人層：生成、傷害結算、玩家受擊（經 Bus 發事件）
js/combat.js        戰鬥層：普攻/蓄力/戰技/大招邏輯（COMBAT API；特效只呼叫 FX 入口）
js/input.js         輸入層：鍵鼠/觸控/搖桿
js/player.js        玩家層：移動與姿勢動畫
js/enemy-behavior.js 敵人行為層：狀態機/警戒/攻擊令牌/包圍站位/霸體/專屬技能/Boss 階段
js/enemy-ai.js      敵人 AI 主迴圈：普攻執行/Boss 絕招/投射物
js/minimap.js       小地圖
js/main.js          主程式：主迴圈（時間縮放平滑）、鏡頭、選角、存檔、初始化
js/vendor/three.min.js  Three.js（vendored）
assets/key-visual.webp  開始畫面主視覺（CSS 內嵌 data URI 版同步存在）
```

### 改東西看哪裡

- 改特效：`js/fx.js`＋`js/config.js` 的 `CFG.fx`（錯峰/上限/殘留）；不要在 combat 寫特效細節
- 改武器數值/連段/裝備：`js/data.js`（ITEMS/ELEM/COMBOS/WEAPON_GROW）
- 改怪物血量/區域：`js/data.js`（MONSTER_TYPES/ZONES/ZONE_POOLS）；改怪物行為/招式：`js/enemy-behavior.js`（ENEMY_BEHAVIOR）
- 改難度/畫質/手感：`js/config.js`
- 改招式邏輯：`js/combat.js`；改介面：`js/ui/` 對應模組＋`css/style.css`（設計系統 --ui-* 在檔尾）
- 跨系統通知走 `Bus`（事件清單見 `js/bus.js` 檔頭），不要直接摸別系統內部變數
- 全域狀態 `G` 由 state.js 建立、main.js 存讀；其他系統只讀寫欄位

本地預覽：`python3 -m http.server` 後開啟 `http://localhost:8000/`（勿用 file://）。
