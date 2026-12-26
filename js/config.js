/* 《蒼嵐物語》js/config.js — 設定層（最先載入，純常數、無依賴）
   職責：全域可調參數具名集中，消滅散落魔術數字。
   依賴：無（體力函式執行期讀全域 G，載入期不碰）。對外：CFG、QUALITY_TIERS、DIFFS。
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
    hitStopFinisher:0.045, /* 終結段命中頓幀 */
    slowMoUlt:0.3,         /* 大招特寫慢動作倍率（平滑進出） */
    fovPunchFinal:2.2,fovPunchUlt:3.2,
    /* 暴擊：倍率全招式共用；基礎率依招式類型（critChance 再疊裝備加成） */
    critMul:1.8,
    critRateNormal:0.22,critRateFinal:0.35,critRateCharge:0.28,
    critRateFinisher:0.3,critRateSkill:0.28,critRateUlt:0.35,
    critRateProjectile:0.22,
    /* 傷害隨機浮動區間（rand 下限/上限）依招式類型 */
    dmgRandProjectile:[0.92,1.1],dmgRandNormal:[0.9,1.12],dmgRandCharge:[0.94,1.1],dmgRandSkill:[0.92,1.12],
    armorBreakMul:1.25,    /* 破防中受傷倍率 */
    energyGain:3.2,energyGainCrit:5,  /* 命中累積大招能量 */
    energyGainKill:6,energyGainElite:12,energyGainHurt:4,ultCost:100
  },
  /* 體力（原神式）：蓄力/疾跑/游泳/滑翔/衝刺共用一條，
     停用後延遲回復；耗盡進入疲勞，回到門檻前不能蓄力/疾跑。 */
  stamina:{
    max:100,regen:18,regenDelay:1.0,exhaustedUntil:20,
    sprint:15,swim:4,swimSprint:12,glide:7,dash:18,
    /* 蓄力消耗依武器種類（對應原神：單手20/長柄25/法器較高/弓低耗；
       雙手大劍與大錘為按住持續消耗 heavyDrain/秒） */
    charge:{daggers:20,katana:20,spear:25,orb:40,bow:10,mace:25},
    heavyDrain:22,heavyMin:12
  },
  /* 精英/Boss 霸體（原神式隱藏條）：沒破打不斷出招；
     停打一段時間後回復，破勢窗口結束回滿並短暫抗打斷。 */
  poise:{regenDelay:2.5,regenRate:0.05,staggerBoss:1.4,staggerElite:1.6,immuneAfter:4},
  /* 元素附著內建冷卻（原神標準）：同來源同敵人 2.5 秒或 3 次命中 */
  icd:{seconds:2.5,hits:3},
  /* 敵人參數（生成縮放/波次成長/擊退抗性/獎勵/升級/受擊） */
  enemy:{
    bossRespawn:60,        /* 領完星輝之花後 Boss 重生秒數（改慢，玩家在場內再延後） */
    bossScale:1.38,eliteScale:1.72,
    waveHpBoss:0.15,waveHp:0.22,eliteHpMul:4.2,
    waveAtk:0.12,eliteAtkMul:1.7,zoneAtkFactor:0.7,
    knockResistBoss:0.04,knockResistElite:0.18,
    rewardZoneFactor:0.8,  /* 獎勵隨區域強度係數 */
    waveSize:14,           /* 每擊敗幾隻進一波 */
    xpGrowth:1.45,atkPerLevel:16,levelHealFrac:0.45,
    hurtInvuln:0.45,shieldInvuln:0.3,
    hurtDmgRand:[0.85,1.15]
  },
  /* 世界常數（尺寸/安全區/草叢/環境粒子） */
  world:{
    radius:252,            /* 世界半徑 WORLD_R */
    lakeR:36,
    safeR:32,villageR:32,  /* 傳送門/神像安全圈、風鈴村城鎮安全區半徑（涵蓋全城） */
    grassCell:16,grassRad:2,grassCap:300,
    ambN:700              /* 環境粒子數 */
  },
  camera:{mouseYaw:0.0028,mousePitch:0.0022,arrowYaw:1.15,arrowPitch:1.15},
  /* 元素克制倍率（資料表在 data.js COUNTER，倍率在此） */
  counter:{strong:1.5,weak:0.7,strongTaken:0.8,weakTaken:1.3}
};
/* 像素比上限 1.5、陰影上限 2048：桌機發熱主因是 2x 全解析度+4096 陰影，
   1.5x 與 2x 肉眼差異小、像素量少 44%；特效觀感不動。 */
/* blur：介面霧感模糊強度（px），弱裝置自動變淡而不是卡 */
var QUALITY_TIERS=[
  {pr:1.5, shadow:2048,half:true, veg:1,   fx:1,   blur:14},
  {pr:1.35,shadow:2048,half:true, veg:0.85,fx:0.9, blur:12},
  {pr:1.25,shadow:1024,half:true, veg:0.65,fx:0.75,blur:9},
  {pr:1.1, shadow:1024,half:true, veg:0.45,fx:0.55,blur:6},
  {pr:1,   shadow:512, half:true, veg:0.3, fx:0.4, blur:3}];

var DIFFS=[
  {name:"簡單",hp:1.0,atk:1.0,reward:1.0},
  {name:"普通",hp:1.4,atk:1.25,reward:1.4},
  {name:"困難",hp:1.9,atk:1.55,reward:1.9},
  {name:"噩夢",hp:2.6,atk:1.95,reward:2.6},
  {name:"地獄",hp:3.6,atk:2.5,reward:3.6}
];
/* 體力共用池函式（數值見 CFG.stamina）：蓄力/疾跑/游泳/滑翔/衝刺共用，
   停用延遲回復、耗盡疲勞門檻；純邏輯可在 node 冒煙測試模擬。 */
function spendStamina(n){
  if(G.stamina<n)return false;
  G.stamina=Math.max(0,G.stamina-n);
  G.staminaDelay=CFG.stamina.regenDelay;
  if(G.stamina<=0)G.staminaExhausted=true;
  return true;
}
function drainStamina(n){ /* 持續消耗（疾跑/游泳/滑翔/重武器蓄力） */
  G.stamina=Math.max(0,G.stamina-n);
  G.staminaDelay=CFG.stamina.regenDelay;
  if(G.stamina<=0)G.staminaExhausted=true;
}
function updateStamina(dt,draining){
  G.staminaDelay=Math.max(0,(G.staminaDelay||0)-dt);
  if(!draining&&G.staminaDelay<=0)
    G.stamina=Math.min(CFG.stamina.max,G.stamina+CFG.stamina.regen*dt);
  if(G.staminaExhausted&&G.stamina>=CFG.stamina.exhaustedUntil)
    G.staminaExhausted=false;
}
function chargeStaminaCost(wtype){return CFG.stamina.charge[wtype]||20;}
function isHeavyCharge(wtype){return wtype==="greatsword"||wtype==="hammer";}
