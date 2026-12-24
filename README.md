# 蒼嵐物語

原創 3D 開放世界網頁遊戲。操控貓咪騎士蒼嵐與動物夥伴們，探索六大區域、與多種怪物戰鬥。

## 遊玩

開啟 GitHub Pages 連結即可遊玩，建議使用電腦瀏覽器。

- WASD 移動、方向鍵／滑鼠拖曳轉視角
- 左鍵普攻（按住連招）、右鍵蓄力、E 戰技、Q 大招
- B 商店、G 武器養成、I 背包、M 地圖、P 設定

## 開發

已拆模組分層（classic scripts，依 `index.html` 載入順序共享全域，勿任意改順序）：

- `index.html` — HTML 結構與載入標籤
- `css/style.css` — 全部樣式
- `assets/key-visual.webp` — 開始畫面主視覺
- `js/vendor/three.min.js` — Three.js（vendored）
- `js/core.js` — 基礎工具、強制橫式、畫面品質、怪物強度
- `js/world.js` — 區域地形、安全區、場景裝飾、氛圍、風鈴村與 NPC
- `js/characters.js` — 可選動物、主角蒼嵐、武器與怪物模型
- `js/audio.js` — WebAudio 合成音效
- `js/fx.js` — 特效系統（柔邊融合、地面貼合、複合特效、拖尾、shader）
- `js/state.js` — 拾取物、測試模式、遊戲狀態、HUD 更新
- `js/ui.js` — 商店、背包、養成、設定、回饋、地圖、滑鼠鎖定
- `js/enemies.js` — 敵人生成、傷害判定、玩家受擊
- `js/combat.js` — 普攻連擊、蓄力、戰技、大招
- `js/input.js` — 鍵盤、滑鼠、觸控輸入
- `js/player.js` — 玩家移動與姿勢動畫更新
- `js/enemy-ai.js` — 敵人 AI、Boss 絕招、投射物
- `js/minimap.js` — 小地圖
- `js/main.js` — 鏡頭與主迴圈、神像、選角、存檔、開始/重置、預熱、初始化

本地預覽：`python3 -m http.server` 後開啟 `http://localhost:8000/`（勿用 file://，模組檔案需經 http 載入）。
