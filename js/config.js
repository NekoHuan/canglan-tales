/* 《蒼嵐物語》js/config.js — 設定層（最先載入，純常數、無依賴）
   職責：全域可調參數具名集中，消滅散落魔術數字。
   依賴：無（不可引用 THREE/DOM/G）。對外：CFG、QUALITY_TIERS、DIFFS。
   改手感/特效節奏/難度/畫質先看這裡，不要去邏輯檔裡找數字。 */
var CFG={
  /* 戰鬥時間軸（秒）：anticipation 蓄勢 → burst 爆發 → linger 殘留，層間錯峰 */
  fx:{
    staggerHit:0.035,      /* 命中：閃光→碎片 */
    staggerRing:0.075,     /* 命中：碎片→衝擊環 */
    staggerDecal:0.11,     /* 命中：→地面殘留 */
    staggerCast:0.09,      /* 起手：匯聚→爆發環（戰技） */
    staggerCastBig:0.14,   /* 起手：匯聚→爆發環（大招） */
    staggerFinale:0.09,    /* 收尾：衝擊波→法陣→粒子雨 */
    shardCap:170,shardCapLow:80,effectCap:240,
    decalCap:24,decalLife:2.4,attachLife:0.65,
    windStrength:0.55      /* 全域風場對粒子的影響 */
  },
  combat:{
    hitStopFinal:0.055,hitStopChargeFull:0.06,hitStopUlt:0.05,
    slowMoUlt:0.3,         /* 大招特寫慢動作倍率（平滑進出） */
    fovPunchFinal:2.2,fovPunchUlt:3.2
  },
  camera:{mouseYaw:0.0028,mousePitch:0.0022,arrowYaw:1.9,arrowPitch:1.15},
  /* 元素克制倍率（資料表在 data.js COUNTER，倍率在此） */
  counter:{strong:1.5,weak:0.7,strongTaken:0.8,weakTaken:1.3}
};
var QUALITY_TIERS=[
  {pr:2,   shadow:4096,half:true, veg:1,   fx:1},
  {pr:1.75,shadow:2048,half:false,veg:0.8, fx:0.85},
  {pr:1.5, shadow:2048,half:true, veg:0.6, fx:0.7},
  {pr:1.25,shadow:1024,half:true, veg:0.42,fx:0.5},
  {pr:1,   shadow:1024,half:true, veg:0.28,fx:0.35}];

var DIFFS=[
  {name:"簡單",hp:1.0,atk:1.0,reward:1.0},
  {name:"普通",hp:1.4,atk:1.25,reward:1.4},
  {name:"困難",hp:1.9,atk:1.55,reward:1.9},
  {name:"噩夢",hp:2.6,atk:1.95,reward:2.6},
  {name:"地獄",hp:3.6,atk:2.5,reward:3.6}
];