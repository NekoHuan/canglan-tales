/* 《蒼嵐物語》js/ui.js — 介面：商店、背包、養成、設定、回饋、地圖、滑鼠鎖定
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 裝備與商店系統 =================
   武器決定屬性：普攻五段、元素戰技、大招的名稱／顏色／狀態效果
   全部跟著武器走。火=燃燒、風=聚怪龍捲＋移速、冰=減速凍結、
   雷=連鎖閃電＋麻痺、光=命中治癒。初始炎嵐雙生劍保留火＋風雙屬性。 */
var idleGlowColor=0x1f8fa8;
/* ===== 元素克制系統（8 元素） =====
   火克草/冰、水克火/岩、草克水/岩、雷克水/風、冰克草/雷、
   風克草、岩克雷/冰/風；光特殊治癒型，對所有 ×1.0、無被克。
   玩家克制怪物：玩家傷害 ×1.5、怪物打玩家 ×0.8；
   玩家被克制：玩家傷害 ×0.7、怪物打玩家 ×1.3；同屬性 ×1.0。
   炎嵐雙生劍（火＋風）取兩屬性中較優的結果，永遠不會被克制。 */
var COUNTER={
  fire:{strong:["grass","ice"],weak:["water"]},
  water:{strong:["fire","rock"],weak:["grass","thunder"]},
  grass:{strong:["water","rock"],weak:["fire","ice"]},
  thunder:{strong:["water","wind"],weak:["rock"]},
  ice:{strong:["grass","thunder"],weak:["fire"]},
  wind:{strong:["grass"],weak:["thunder","rock"]},
  rock:{strong:["thunder","ice","wind"],weak:["water","grass"]},
  light:{strong:[],weak:[]}
};
var ELEM_EMOJI={fire:"🔥",water:"💧",grass:"🌿",thunder:"⚡",ice:"❄️",
  wind:"🌪️",rock:"🪨",light:"✨",dual:"⚔️",fusion:"🔥"};
var ELEM_ORDER=["fire","water","grass","thunder","ice","wind","rock","light"];
var ZONE_ELEM={plain:"wind",forest:"grass",lake:"water",snow:"ice",volcano:"fire",ruins:"rock"};
var BOSS_ELEM={frostqueen:"ice",lavadragon:"fire",golem:"rock"};
/* 單一攻擊屬性 vs 防禦屬性 → 倍率與種類 */
function elemMatchOne(atkElem,defElem){
  if(!atkElem||!defElem||atkElem===defElem||atkElem==="light"||defElem==="light")
    return {mul:1,kind:"even"};
  var c=COUNTER[atkElem];
  if(!c)return {mul:1,kind:"even"};
  if(c.strong.indexOf(defElem)>=0)return {mul:1.5,kind:"strong"};
  if(c.weak.indexOf(defElem)>=0)return {mul:0.7,kind:"weak"};
  return {mul:1,kind:"even"};
}
/* 目前武器（可能是雙屬性）vs 怪物屬性，取較優 */
function weaponMatch(defElem){
  var we=weaponElem();
  if(we==="dual"){
    var a=elemMatchOne("fire",defElem),b=elemMatchOne("wind",defElem);
    return a.mul>=b.mul?a:b;
  }
  return elemMatchOne(we,defElem);
}
var ELEM={
  fusion:{name:"炎嵐",css:"#f59e0b",color:0xff8c3a,light:0x99f6e4},
  dual:{name:"火＋風",css:"#d97706",color:0xff8c3a,light:0xffd166,
    stageElems:["fire","fire","wind","wind","fusion"],
    stages:["一段・炎牙火浪斬（火）","二段・炎牙掀浪斬（火）","三段・雙螺旋旋身（風）","四段・疾風貫風突刺（風）","五段・炎凰雙螺旋終結（火＋風）"],
    skillElem:"wind",ultElem:"fire",
    skill:{name:"疾風斬",short:"疾風斬",cd:5,dur:1.12,pull:0.3,mult:[1.25,0.75,0.75,1.55]},
    ult:{name:"焚天炎凰劍域",short:"炎凰大招",mult:[3.5,2.2],toast:"焚天炎凰劍域！敵人陷入燃燒"}},
  wind:{name:"風",css:"#0d9488",color:0x2dd4bf,light:0x99f6e4,
    stageElems:["wind","wind","wind","wind","wind","wind"],
    stages:["一段・雙牙疾刺（風）","二段・貼地雙螺旋（風）","三段・雙劍三連刺（風）","四段・躍空雙龍捲（風）","五段・貫風雙刺（風）","六段・鑽頭颶風終結（風・終結）"],
    skillElem:"wind",ultElem:"wind",
    skill:{name:"旋風聚怪斬",short:"旋風斬",cd:3.6,dur:0.98,pull:0.45,mult:[1.25,0.75,0.75,1.55]},
    ult:{name:"蒼嵐颶風劍陣",short:"颶風大招",mult:[3.2,2.0],toast:"蒼嵐颶風劍陣！敵人被捲入颶風"}},
  fire:{name:"火",css:"#ea580c",color:0xff7b1c,light:0xffd166,
    stageElems:["fire","fire","fire","fire"],
    stages:["一段・跳劈裂地（火）","二段・拖地掀浪（火）","三段・熔岩大迴旋（火）","四段・雙手砸地裂天（火・終結）"],
    skillElem:"fire",ultElem:"fire",
    skill:{name:"炎爆突進斬",short:"炎爆斬",cd:5,dur:1.05,pull:0,mult:[1.5,0.85,0.85,1.8]},
    ult:{name:"烈焰鳳凰天翔",short:"炎凰大招",mult:[3.5,2.2],toast:"烈焰鳳凰天翔！敵人陷入強力燃燒"}},
  ice:{name:"冰",css:"#0284c7",color:0x38bdf8,light:0xa5f3fc,
    stageElems:["ice","ice","ice","ice","ice"],
    stages:["一段・滑行橫掃槍（冰）","二段・雪花迴旋槍（冰）","三段・新月挑槍（冰）","四段・霜華貫刺（冰）","五段・冰晶天墜槍（冰・終結）"],
    skillElem:"ice",ultElem:"ice",
    skill:{name:"霜華冰晶槍陣",short:"冰晶槍",cd:5.5,dur:1.38,pull:0,mult:[1.35,0.8,0.8,1.7]},
    ult:{name:"極寒冰晶天墜",short:"冰晶大招",mult:[3.3,2.1],toast:"極寒冰晶天墜！敵人被凍結"}},
  thunder:{name:"雷",css:"#a16207",color:0xfacc15,light:0xfde68a,
    stageElems:["thunder","thunder","thunder","thunder","thunder"],
    stages:["一段・居合瞬斬（雷）","二段・逆袈裟瞬斬（雷）","三段・電網旋身（雷）","四段・穿身拔刀（雷）","五段・天雷居合終結（雷・終結）"],
    skillElem:"thunder",ultElem:"thunder",
    skill:{name:"雷光居合連斬",short:"居合斬",cd:4.5,dur:0.95,pull:0,mult:[1.4,0.8,0.8,1.75]},
    ult:{name:"雷霆萬鈞・居合領域",short:"雷霆大招",mult:[3.5,2.2],toast:"雷霆萬鈞！敵人被雷電麻痺"}},
  water:{name:"水",css:"#2563eb",color:0x3b82f6,light:0x93c5fd,
    stageElems:["water","water","water","water","water"],
    stages:["一段・水泡連彈（水）","二段・雙生水泡（水）","三段・潮汐水環（水）","四段・水龍彈（水）","五段・海嘯水球終結（水・終結）"],
    skillElem:"water",ultElem:"water",
    skill:{name:"潮汐治癒環",short:"潮汐環",cd:5.5,dur:1.35,pull:0.25,mult:[1.3,0.8,0.8,1.65]},
    ult:{name:"深海潮汐・海嘯降臨",short:"海嘯大招",mult:[3.2,2.0],toast:"海嘯降臨！蒼嵐回復了生命"}},
  grass:{name:"草",css:"#16a34a",color:0x22c55e,light:0x86efac,
    stageElems:["grass","grass","grass","grass","grass"],
    stages:["一段・藤蔓速射（草）","二段・雙箭齊發（草）","三段・散射藤箭（草）","四段・貫穿蓄力箭（草）","五段・萬箭藤雨終結（草・終結）"],
    skillElem:"grass",ultElem:"grass",
    skill:{name:"藤蔓纏繞箭",short:"纏繞箭",cd:5,dur:1.15,pull:0,mult:[1.35,0.8,0.8,1.7]},
    ult:{name:"翠綠箭雨・森羅萬象",short:"箭雨大招",mult:[3.3,2.1],toast:"森羅萬象！箭雨與藤蔓齊發"}},
  rock:{name:"岩",css:"#92400e",color:0xd97706,light:0xfcd34d,
    stageElems:["rock","rock","rock","rock"],
    stages:["一段・扛肩砸地（岩）","二段・橫掃崩岩（岩）","三段・旋風錘擊（岩）","四段・崩山裂地終結（岩・終結）"],
    skillElem:"rock",ultElem:"rock",
    skill:{name:"崩岩震地錘",short:"震地錘",cd:5.5,dur:1.2,pull:0,mult:[1.55,0.9,0.9,1.9]},
    ult:{name:"崩山裂地・隕石錘",short:"隕石大招",mult:[3.6,2.3],toast:"隕石錘落下！大地崩裂"}},
  light:{name:"光",css:"#d97706",color:0xfbbf24,light:0xfde68a,
    stageElems:["light","light","light","light","light"],
    stages:["一段・聖錘橫掃（光）","二段・聖環迴旋（光）","三段・升天聖錘（光）","四段・聖光貫錘（光）","五段・聖錘審判終結（光・終結）"],
    skillElem:"light",ultElem:"light",
    skill:{name:"聖光治癒錘",short:"聖光錘",cd:6,dur:1.48,pull:0,mult:[1.3,0.75,0.75,1.6]},
    ult:{name:"聖光審判・星輝降臨",short:"聖光大招",mult:[3.0,1.9],toast:"聖光審判！蒼嵐回復了生命"}}
};
var ELEM_ICON={
  fire:'<path d="M12.6 1.8c.4 3.2-.7 5-2.2 6.7C9 10.2 7.8 11.6 7.8 13.6a4.4 4.4 0 0 0 8.8 0c0-1.2-.5-2.3-1.2-3.3-.2 1-.7 1.7-1.5 2.2.3-2.7-.4-5.4-1.3-7.7zM12 22.4A6.9 6.9 0 0 1 5.1 15.5c0-2.5 1.2-4.5 2.5-6.2C9 7.5 10.4 5.6 10.6 2.6c2.9 1.9 4.3 4.4 4.6 7 .7-.6 1.2-1.4 1.5-2.5 1.4 1.7 2.2 3.9 2.2 6.2A6.9 6.9 0 0 1 12 22.4z"/>',
  wind:'<path d="M3 8c6-4 13-4 16 0-2.5 3.4-7 3.4-9.4 1M2.5 13.5c6.5-3.4 14-3.4 19 1-3.4 3.4-9 3.4-11.4 0M4 19c4.5-2.4 10-2.4 13.5.5-2.4 2.4-6.4 2.4-8.3 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>',
  ice:'<path d="M12 2v20M4 6l16 12M20 6L4 18M12 2l-3 3.5M12 2l3 3.5M12 22l-3-3.5M12 22l3-3.5M4 6l4.6.6M4 6l.6 4.6M20 18l-4.6-.6M20 18l-.6-4.6M20 6l-4.6.6M20 6l-.6 4.6M4 18l4.6-.6M4 18l.6-4.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  thunder:'<path d="M13.5 1.5L4 14h6l-1.8 8.5L18.5 10h-6.2z"/>',
  light:'<path d="M12 2l2.4 6.2L21 9.3l-5 4.4 1.6 6.5L12 16.7l-5.6 3.5L8 13.7 3 9.3l6.6-1.1z"/>',
  water:'<path d="M12 2.5c3.2 4.6 6.5 8.6 6.5 12.3a6.5 6.5 0 1 1-13 0C5.5 11.1 8.8 7.1 12 2.5z"/><path d="M9 15.5a3 3 0 0 0 2.6 3.4" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round"/>',
  grass:'<path d="M20 4C11 4.5 5.5 9.5 4.8 18.2c-.1 1 .2 1.8.2 1.8s.8.3 1.8.2C15.5 19.5 20.5 13 20 4z"/><path d="M5 20C8 14 12.5 9.5 18 6" fill="none" stroke="#16a34a" stroke-width="1.8" stroke-linecap="round"/>',
  rock:'<path d="M3 20L9.5 7l3.5 5L15.5 8 21 20z"/><path d="M9.5 7l1.8 3.4L9.2 12" fill="none" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/>'
};
var RARITY={common:"普通",rare:"稀有",epic:"史詩",legend:"傳說"};
var ITEMS=[
 {id:"w_dual",slot:"weapon",name:"炎嵐雙生劍",elem:"dual",wtype:"dual",rarity:"legend",atk:29,price:null,
  desc:"火＋風雙屬性招牌長劍。普攻<b>垂直火浪→水平風痕→雙螺旋終結</b>（小炎凰繞飛），戰技<b>疾風斬</b>，大招<b>焚天炎凰劍域</b>。雙屬性取克制較優者，<b>永遠不會被克制</b>。🧪測試期無CD無消耗。",
  vis:{blade:0xf4fbff,glow:0x1f8fa8,gems:[0xff7b1c,0x2dd4bf],wing:0xc9d4ea,wing2:0x1c2c72,ribbons:[[0x1c2c72,0x2f7bff],[0x2f7bff,0x7db4ff]],sx:1,sy:1}},
 {id:"w_wind",slot:"weapon",name:"疾風雙短劍",elem:"wind",wtype:"daggers",rarity:"rare",atk:16,speed:0.08,price:{coins:80},
  desc:"風屬性<b>雙短劍</b>，左右手各一把（左手反握）。普攻<b>六段低身連刺＋水平風痕</b>（全武器最快、繞圈打），戰技<b>旋風聚怪斬</b>繞龍捲螺旋飛行聚怪，大招<b>蒼嵐颶風劍陣</b>。移速 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0x14b8a6}},
 {id:"w_fire",slot:"weapon",name:"烈焰雙手大劍",elem:"fire",wtype:"greatsword",rarity:"rare",atk:34,price:{coins:180},
  desc:"火屬性<b>雙手大劍</b>，寬厚巨刃扛在肩上。普攻<b>四段跳劈裂地＋垂直火浪牆</b>、地面熔岩裂紋；戰技<b>炎爆突進斬</b>直線衝鋒，大招<b>烈焰鳳凰天翔</b>。慢但每下超痛、強力燃燒。🧪測試期無CD無消耗。",
  vis:{glow:0xff5a00}},
 {id:"w_ice",slot:"weapon",name:"霜華長槍",elem:"ice",wtype:"spear",rarity:"epic",atk:42,price:{coins:340},
  desc:"冰屬性<b>長槍</b>，攻擊距離最長的近戰。普攻<b>滑行橫掃槍＋雪花迴旋＋霜華貫刺</b>，命中<b>減速</b>；戰技<b>霜華冰晶槍陣</b>冰面擴散<b>凍結</b>，大招<b>極寒冰晶天墜</b>。控場最強。🧪測試期無CD無消耗。",
  vis:{glow:0x38bdf8}},
 {id:"w_thunder",slot:"weapon",name:"雷霆太刀",elem:"thunder",wtype:"katana",rarity:"epic",atk:50,crit:0.08,price:{gems:55},
  desc:"雷屬性<b>太刀</b>，腰間掛刀鞘。普攻<b>居合瞬移拔刀斬</b>閃到敵人側面交替斬＋<b>連鎖閃電</b>；戰技<b>雷光居合連斬</b>四段瞬移逐隻連斬，大招<b>雷霆萬鈞・居合領域</b>。暴擊 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0xfacc15}},
 {id:"w_water",slot:"weapon",name:"潮汐法器",elem:"water",wtype:"orb",rarity:"epic",atk:38,energy:0.15,price:{coins:300},
  desc:"水屬性<b>法器</b>，水晶球浮在身邊不用手握。<b>遠程</b>普攻發射會追蹤的<b>水泡</b>、命中回血，三段潮汐水環推開敵人；戰技<b>潮汐治癒環</b>邊打邊回血，大招<b>深海潮汐・海嘯降臨</b>。🧪測試期無CD無消耗。",
  vis:{glow:0x2563eb}},
 {id:"w_grass",slot:"weapon",name:"翠藤長弓",elem:"grass",wtype:"bow",rarity:"epic",atk:36,crit:0.1,price:{coins:260},
  desc:"草屬性<b>長弓</b>，左手持弓右手拉弦。<b>遠程</b>普攻射<b>藤蔓箭</b>自動瞄準最近敵人、命中<b>綁住</b>怪物，四段貫穿蓄力箭穿透整排；戰技<b>藤蔓纏繞箭</b>，大招<b>翠綠箭雨・森羅萬象</b>。暴擊 +10%。🧪測試期無CD無消耗。",
  vis:{glow:0x16a34a}},
 {id:"w_rock",slot:"weapon",name:"崩岩大錘",elem:"rock",wtype:"hammer",rarity:"epic",atk:58,def:0.08,price:{gems:70},
  desc:"岩屬性<b>大錘</b>，石錘頭比貓頭還大。普攻<b>四段扛肩砸地</b>震波超大、命中<b>破防</b>（敵人受傷 +25%）並累積<b>護盾</b>；戰技<b>崩岩震地錘</b>，大招<b>崩山裂地・隕石錘</b>。防禦 +8%。🧪測試期無CD無消耗。",
  vis:{glow:0xb45309}},
 {id:"w_light",slot:"weapon",name:"星輝聖錘權杖",elem:"light",wtype:"mace",rarity:"legend",atk:64,crit:0.06,energy:0.2,price:{gems:120},
  desc:"光屬性<b>聖錘權杖</b>，攻擊最高。普攻<b>浮空祈禱＋聖錘橫掃與同心聖環</b>、命中<b>回復</b>；戰技<b>聖光治癒錘</b>，大招<b>聖光審判・星輝降臨</b>。光對所有屬性 ×1.0、<b>永不被克制</b>。暴擊 +6%。🧪測試期無CD無消耗。",
  vis:{glow:0xf59e0b}},
 {id:"a_navy",slot:"armor",name:"深藍騎士斗篷",rarity:"common",hp:0,def:0,price:null,
  desc:"蒼嵐的初始小斗篷，深藍漸層配白毛領。沒有額外加成，但很可愛。",
  vis:{top:0x1c2c72,bot:0x2f7bff,inTop:0x2c439e,inBot:0x7db4ff,gem:0x2f7bff,sx:1,sy:1}},
 {id:"a_green",slot:"armor",name:"翠綠旅人斗篷",rarity:"rare",hp:240,def:0.06,price:{coins:90},
  desc:"原野旅人的翠綠斗篷。生命上限 +240，受到傷害 -6%。",
  vis:{top:0x14532d,bot:0x22c55e,inTop:0x166534,inBot:0x86efac,gem:0x22c55e,sx:1.04,sy:1.03}},
 {id:"a_red",slot:"armor",name:"緋紅炎紋斗篷",rarity:"epic",hp:460,def:0.12,price:{coins:260},
  desc:"繡著火焰紋路的緋紅斗篷。生命上限 +460，受到傷害 -12%。",
  vis:{top:0x7f1d1d,bot:0xef4444,inTop:0x991b1b,inBot:0xfca5a5,gem:0xff7b1c,sx:1.08,sy:1.06}},
 {id:"a_white",slot:"armor",name:"雪白聖羽斗篷",rarity:"epic",hp:760,def:0.18,price:{gems:70},
  desc:"像翅膀一樣潔白的聖羽斗篷。生命上限 +760，受到傷害 -18%。",
  vis:{top:0xf8fafc,bot:0xfde68a,inTop:0xffffff,inBot:0xfef3c7,gem:0xf59e0b,sx:1.12,sy:1.1}},
 {id:"a_star",slot:"armor",name:"星夜斗篷",rarity:"legend",hp:1150,def:0.25,price:{gems:135},
  desc:"把整片星空披在身上的斗篷，又大又華麗。生命上限 +1150，受到傷害 -25%。",
  vis:{top:0x1e1b4b,bot:0x7c3aed,inTop:0x312e81,inBot:0xc4b5fd,gem:0xa78bfa,sx:1.18,sy:1.14}},
 {id:"acc_bow",slot:"acc",name:"粉紅大蝴蝶結",rarity:"rare",crit:0.08,price:{coins:70},
  desc:"綁在左耳的粉紅大蝴蝶結，超級可愛。暴擊率 +8%。"},
 {id:"acc_bell",slot:"acc",name:"金鈴鐺項圈",rarity:"rare",energy:0.4,price:{coins:150},
  desc:"脖子上的金色鈴鐺，跑起來叮噹響。大招能量回復 +40%，大招放得更勤。"},
 {id:"acc_feather",slot:"acc",name:"疾風羽飾",rarity:"epic",speed:0.12,price:{coins:240},
  desc:"右耳的青色羽毛飾品。移動速度 +12%，跑起來像風一樣。"},
 {id:"acc_star",slot:"acc",name:"星石耳環",rarity:"epic",crit:0.12,energy:0.25,price:{gems:55},
  desc:"左耳垂下的紫色星石耳環，會發光。暴擊率 +12%，能量回復 +25%。"},
 {id:"acc_moon",slot:"acc",name:"月亮髮夾",rarity:"legend",crit:0.15,speed:0.08,price:{gems:110},
  desc:"額頭側的金色月亮髮夾。暴擊率 +15%，移動速度 +8%。"},
 {id:"p_heal",slot:"potion",name:"回復藥水",rarity:"common",price:{coins:40},heal:0.35,
  desc:"回復生命上限 35%。戰鬥中按藥水按鈕或 R 鍵使用。"},
 {id:"p_heal2",slot:"potion",name:"大回復藥水",rarity:"rare",price:{coins:95},heal:0.75,
  desc:"回復生命上限 75%。血量見底時的救命藥。"},
 {id:"p_energy",slot:"potion",name:"能量藥劑",rarity:"rare",price:{coins:60},energyP:50,
  desc:"立刻獲得 50 點大招能量，差一點就能放大招時喝。"},
 {id:"p_power",slot:"potion",name:"力量藥劑",rarity:"epic",price:{coins:85},buff:true,
  desc:"20 秒內攻擊力 +30%。打精英怪和魔像前先喝一瓶。"}
];
/* 🧪 測試期：商店所有裝備預設全部擁有、藥水給足，自由換裝試玩；
   武器養成材料也給足（精鍛礦 300、各元素突破核 12、每把同名武器 4 把
   可精煉到 R5、測試金幣/星石），方便逐把測試強化/突破/精煉。
   【正式版備註】之後做成電腦安裝檔／正式版時，必須先提醒使用者，
   並把裝備全部清空、只留初始狀態（炎嵐雙生劍＋深藍騎士斗篷、藥水 1 瓶），
   武器等級／突破星級／精煉階與所有養成材料、同名武器一併清空回初始，再交付。 */
function testInventory(){
  var owned={},grow={},dup={},cores={};
  ITEMS.forEach(function(it){
    if(it.slot!=="potion")owned[it.id]=true;
    if(it.slot==="weapon"){grow[it.id]={lv:1,stars:0,rank:1};dup[it.id]=4;}
  });
  ELEM_ORDER.forEach(function(e){cores[e]=12;});
  if(TEST_MODE){G.coins=30000;G.gems=600;}   /* 測試期養成/購買同名武器用 */
  return {owned:owned,
    equip:{weapon:"w_dual",armor:"a_navy",acc:null},
    potions:{p_heal:12,p_heal2:8,p_energy:8,p_power:8},
    grow:grow,dup:dup,mats:{ore:300,cores:cores}};
}
var INV=testInventory();
function itemById(id){for(var i=0;i<ITEMS.length;i++)if(ITEMS[i].id===id)return ITEMS[i];return null;}
function curWeapon(){return itemById(INV.equip.weapon);}
function weaponElem(){var w=curWeapon();return w?w.elem:"dual";}
function skillElemOf(){return ELEM[weaponElem()].skillElem;}
function ultElemOf(){return ELEM[weaponElem()].ultElem;}
function stageElem(stage){return ELEM[weaponElem()].stageElems[stage];}
/* ===== 武器養成系統（比照原神制度的原創簡化版） =====
   強化：精鍛礦＋金幣升 Lv.1→30，每級攻擊力提升（各武器成長率不同）。
   突破：Lv.10／Lv.20 需突破升 ★1／★2 才能繼續升級，消耗對應元素突破核
         ＋金幣；每次突破攻擊 ×1.18，★2 起武器外觀明顯發光（原神突破
         2 星外觀變化的對應做法），★1 也微微變亮。
   精煉：消耗同名武器升 R1→R5，強化該武器專屬被動——戰技／大招傷害
         與狀態效果（燃燒、連鎖、治癒、護盾、控制時間）同步提升。
   材料來源：精鍛礦＝打怪/寶箱掉落、商店可買；突破核＝精英怪/Boss
   依屬性掉落（另有機率掉隨機屬性核，雷/光核也拿得到）；同名武器＝
   商店重複購買、Boss/珍貴寶箱/精英機率掉落。 */
var WEAPON_GROW={
  w_dual:{grow:3.2,refineName:"炎嵐共鳴",refinePer:12},
  w_wind:{grow:2.4,refineName:"颶風之心",refinePer:10},
  w_fire:{grow:3.6,refineName:"熔火之怒",refinePer:11},
  w_ice:{grow:3.9,refineName:"極寒領域",refinePer:10},
  w_thunder:{grow:4.5,refineName:"雷霆萬鈞",refinePer:11},
  w_water:{grow:3.7,refineName:"潮汐恩澤",refinePer:10},
  w_grass:{grow:3.5,refineName:"森羅纏繞",refinePer:10},
  w_rock:{grow:5.1,refineName:"崩山之力",refinePer:12},
  w_light:{grow:5.7,refineName:"星輝審判",refinePer:12}
};
var CORE_NAME={fire:"炎之核",water:"潮之核",grass:"翠之核",thunder:"雷之核",
  ice:"霜之核",wind:"風之核",rock:"岩之核",light:"光之核"};
var WEAPON_MAX_LV=30,ORE_PRICE=30;
function growOf(item){
  if(!INV.grow)INV.grow={};
  if(!INV.grow[item.id])INV.grow[item.id]={lv:1,stars:0,rank:1};
  return INV.grow[item.id];
}
function weaponAtkAt(item,lv,stars){
  var wg=WEAPON_GROW[item.id]||{grow:3};
  return Math.round(((item.atk||0)+wg.grow*(lv-1))*(1+0.18*stars));
}
function weaponAtk(item){
  if(!item||item.slot!=="weapon")return 0;
  var g=growOf(item);
  return weaponAtkAt(item,g.lv,g.stars);
}
function lvCapOf(g){return g.stars>=2?WEAPON_MAX_LV:(g.stars===1?20:10);}
function starText(g){
  var s="";for(var i=0;i<2;i++)s+=(i<g.stars?"★":"☆");return s;
}
function enhanceCost(lv){return {ore:1+Math.floor(lv/5),coins:10+8*lv};}
function breakthroughCost(item){
  var g=growOf(item);
  if(g.stars>=2)return null;
  var n=g.stars===0?2:4,coins=g.stars===0?300:800,cores={};
  if(item.elem==="dual"){cores.fire=n/2;cores.wind=n/2;}
  else cores[item.elem]=n;
  return {cores:cores,coins:coins};
}
function coresText(cores){
  return Object.keys(cores).map(function(e){
    return ELEM_EMOJI[e]+CORE_NAME[e]+"×"+cores[e];
  }).join("＋");
}
function refineBonusPct(item){
  var wg=WEAPON_GROW[item.id];
  return wg?wg.refinePer*growOf(item).rank:0;
}
/* 目前裝備武器的精煉倍率：戰技/大招傷害與狀態效果共用 */
function refineMul(){
  var w=curWeapon();
  return w?1+refineBonusPct(w)/100:1;
}
/* 突破後外觀發光：★0 微光、★1 變亮、★2 明顯發光 */
function idleGlowIntensity(){
  var w=curWeapon();
  if(!w)return 0.6;
  var s=growOf(w).stars;
  return s>=2?1.55:(s===1?0.95:0.6);
}
/* 材料發放（回傳提示文字，呼叫端併入 toast；小怪精鍛礦走飄字不洗版） */
function grantOre(n){INV.mats.ore+=n;return "⛏️精鍛礦+"+n;}
function grantCore(elem,n){
  INV.mats.cores[elem]=(INV.mats.cores[elem]||0)+n;
  return ELEM_EMOJI[elem]+CORE_NAME[elem]+"+"+n;
}
function grantDup(item){
  if(growOf(item).rank>=5)return "「"+item.name+"」已精煉滿階，轉化"+grantOre(5);
  INV.dup[item.id]=(INV.dup[item.id]||0)+1;
  return "⚔️同名武器「"+item.name+"」+1（精煉材料 ×"+INV.dup[item.id]+"）";
}
function grantRandomDup(){
  var ws=ITEMS.filter(function(it){return it.slot==="weapon";});
  return grantDup(ws[randi(0,ws.length-1)]);
}
function grantRandomCore(){
  return grantCore(ELEM_ORDER[randi(0,ELEM_ORDER.length-1)],1);
}
function totalAtk(){
  var w=curWeapon();
  return Math.round((G.atk+weaponAtk(w))*(G.atkBuffT>0?1.3:1));
}
function critChance(base){return base+(G.critBonus||0);}
/* 裝備加成重算：生命上限 = 1200 + (等級-1)*160 + 防具；換裝只補差額、不重複計算 */
function recalcStats(){
  var w=curWeapon(),a=itemById(INV.equip.armor),
      c=INV.equip.acc?itemById(INV.equip.acc):null;
  G.critBonus=(w&&w.crit||0)+(c&&c.crit||0);
  G.defPct=(a?a.def||0:0)+(w?w.def||0:0);
  G.speedMul=1+(w&&w.speed||0)+(c&&c.speed||0);
  G.energyMul=1+(w&&w.energy||0)+(c&&c.energy||0);
  var newMax=Math.round(1200+(G.level-1)*160+(a?a.hp||0:0));
  if(newMax>G.maxHp)G.hp+=newMax-G.maxHp;
  G.maxHp=newMax;
  if(G.hp>G.maxHp)G.hp=G.maxHp;
  if(G.playing&&!G.over&&G.hp<1)G.hp=1;
}
function healPlayer(amount,silent){
  if(!G.playing||G.over||G.hp>=G.maxHp)return 0;
  var real=Math.min(amount,G.maxHp-G.hp);
  G.hp+=real;
  if(!silent&&real>=1)
    dmgNum(new THREE.Vector3(G.px,G.py+2.2,G.pz),"+"+Math.round(real),"heal");
  updateHUD();
  return real;
}
function statusText(e,text,cls){
  dmgNum(new THREE.Vector3(e.x,e.y+e.def.barY*e.scale,e.z),text,cls);
}
/* 屬性狀態：power 1=普攻 2=終結段/戰技 3=大招 */
function applyStatus(e,elem,power){
  if(!e||e.dead)return;
  var resist=e.def.boss?0.35:(e.elite?0.4:1);
  /* 精煉被動：戰技/大招（power>=2）的狀態效果同步提升 */
  var rm=power>=2?refineMul():1,durMul=1+(rm-1)*0.4;
  if(elem==="fire"||elem==="fusion"){
    var strong=weaponElem()==="fire";
    e.burnT=Math.max(e.burnT,(power>=3?3:power===2?2.4:1.6)*(strong?1.4:1)*durMul);
    e.burnDps=Math.max(e.burnDps,
      totalAtk()*(power>=3?0.34:power===2?0.30:0.17)*(strong?1.35:1)*rm);
    if(e.burnTick<=0)e.burnTick=0.5;
  }else if(elem==="ice"){
    e.slowT=Math.max(e.slowT,2.4*durMul);
    if(power>=2){
      var fz=(power>=3?1.7:1.15)*resist*durMul;
      if(fz>e.freezeT){e.freezeT=fz;statusText(e,"凍結！","ice");SFX.freeze();}
    }
  }else if(elem==="thunder"){
    if(power>=2||Math.random()<0.45)
      chainLightning(e,totalAtk()*(power>=3?0.65:power===2?0.55:0.45)*rm,power>=2?3:2);
    if(power>=2){
      var st=(power>=3?0.9:0.55)*resist*durMul;
      if(st>e.stunT){e.stunT=st;statusText(e,"麻痺！","thunder");}
    }
  }else if(elem==="light"){
    healPlayer(G.maxHp*(power>=3?0.02:power===2?0.012:0.005)*rm,true);
  }else if(elem==="water"){
    /* 水：命中回血，強力招式還會把敵人沖退（擊退在傷害結算處理） */
    healPlayer(G.maxHp*(power>=3?0.018:power===2?0.01:0.004)*rm,true);
    if(power>=2)e.slowT=Math.max(e.slowT,1.6*durMul);
  }else if(elem==="grass"){
    /* 草：藤蔓綁住——不能移動（Boss/精英抵抗較強） */
    var rt=(power>=3?2.2:power===2?1.6:0.9)*resist*durMul;
    if(rt>e.rootT){e.rootT=rt;statusText(e,"綁住！","grass");}
  }else if(elem==="rock"){
    /* 岩：破防（受傷 +25%）＋玩家累積護盾 */
    if(power>=1){
      if(e.armorBreakT<=0)statusText(e,"破防！","rock");
      e.armorBreakT=Math.max(e.armorBreakT,(power>=3?6:4)*durMul);
    }
    G.shield=Math.min(G.maxHp*0.15,G.shield+G.maxHp*(power>=3?0.05:power===2?0.035:0.02)*rm);
    G.shieldT=6;
  }
}
function chainLightning(from,dmg,jumps){
  var hit={},cur=from;
  hit[enemies.indexOf(from)]=true;
  for(var i=0;i<jumps;i++){
    var best=null,bd=7.5;
    enemies.forEach(function(o){
      if(o.dead||hit[enemies.indexOf(o)])return;
      var d=Math.hypot(o.x-cur.x,o.z-cur.z);
      if(d<bd){bd=d;best=o;}
    });
    if(!best)break;
    hit[enemies.indexOf(best)]=true;
    lightningFx(new THREE.Vector3(cur.x,cur.y+1.1*cur.scale,cur.z),
                new THREE.Vector3(best.x,best.y+1.1*best.scale,best.z),0xfde047);
    SFX.zap();
    damageEnemy(best,dmg,false,1.5,Math.atan2(best.x-cur.x,best.z-cur.z),"thunder");
    cur=best;
  }
}
/* 換裝外觀 + HUD 技能按鈕（圖示/顏色/名稱隨武器屬性） */
function applyEquipmentVisuals(){
  var w=curWeapon(),a=itemById(INV.equip.armor);
  if(w&&w.vis){hero.setWeaponVisual(w.vis,w.wtype||"dual");idleGlowColor=w.vis.glow;hero._glow=null;
    setGlow(idleGlowColor,idleGlowIntensity());}
  if(a&&a.vis)hero.setCloakVisual(a.vis);
  hero.setAccessoryVisual(INV.equip.acc);
  updateSkillButtons();
}
function updateSkillButtons(){
  var cfg=ELEM[weaponElem()],se=ELEM[cfg.skillElem],ue=ELEM[cfg.ultElem];
  var bs=$("btnSkill"),bu=$("btnUlt");
  $("skillBtnLabel").textContent=cfg.skill.short;
  $("ultBtnLabel").textContent=cfg.ult.short;
  bs.style.background="radial-gradient(circle at 35% 30%,rgba(255,255,255,.35),transparent 55%),"+se.css+"d9";
  bu.style.background="radial-gradient(circle at 35% 30%,rgba(255,255,255,.45),transparent 55%),"+ue.css+"e0";
  bs.style.setProperty("--skillGlow",se.css+"b3");
  bu.style.setProperty("--ultGlow",ue.css+"cc");
  $("skillIcon").innerHTML=ELEM_ICON[cfg.skillElem];
  $("skillIcon").setAttribute("fill","#fff");
  $("ultIcon").innerHTML=ELEM_ICON[cfg.ultElem];
  $("ultIcon").setAttribute("fill","#fff");
  bs.setAttribute("aria-label","元素戰技 "+cfg.skill.name);
  bu.setAttribute("aria-label","元素爆發 "+cfg.ult.name);
}
/* ---------- 商店介面 ---------- */
var shopTab="weapon";
function priceOf(item){return item.price||null;}
function canAfford(item){
  var p=priceOf(item);if(!p)return true;
  return (p.coins||0)<=G.coins&&(p.gems||0)<=G.gems;
}
/* 同名武器（精煉材料）價格：與本體同價；初始炎嵐雙生劍用星石買 */
function dupPrice(item){return item.price||{gems:80};}
function canAffordPrice(p){return !p||((p.coins||0)<=G.coins&&(p.gems||0)<=G.gems);}
function dupPriceText(item){
  var p=dupPrice(item);
  return p.gems?"星石"+p.gems:"金幣"+p.coins;
}
function priceHtml(item){
  var p=priceOf(item);if(!p)return '<span class="price">初始裝備</span>';
  var lack=!canAfford(item),parts=[];
  if(p.coins)parts.push('<span class="price'+(lack&&p.coins>G.coins?" lack":"")+'">金幣 '+p.coins+'</span>');
  if(p.gems)parts.push('<span class="price gem'+(lack&&p.gems>G.gems?" lack":"")+'">星石 '+p.gems+'</span>');
  return parts.join(" ");
}
function itemStatText(item){
  var parts=[];
  if(item.slot==="weapon"){
    parts.push("攻擊 +"+weaponAtk(item));
    var cur=curWeapon(),diff=weaponAtk(item)-weaponAtk(cur);
    if(INV.equip.weapon!==item.id&&diff!==0)
      parts.push('<span class="'+(diff>0?"up":"down")+'">('+(diff>0?"+":"")+diff+')</span>');
    if(item.crit)parts.push("暴擊 +"+Math.round(item.crit*100)+"%");
    if(item.speed)parts.push("移速 +"+Math.round(item.speed*100)+"%");
    if(item.energy)parts.push("能量回復 +"+Math.round(item.energy*100)+"%");
    if(item.def)parts.push("防禦 +"+Math.round(item.def*100)+"%");
  }else if(item.slot==="armor"){
    parts.push("生命 +"+(item.hp||0));
    var ca=itemById(INV.equip.armor),hd=(item.hp||0)-(ca?ca.hp||0:0);
    if(INV.equip.armor!==item.id&&hd!==0)
      parts.push('<span class="'+(hd>0?"up":"down")+'">('+(hd>0?"+":"")+hd+')</span>');
    parts.push("防禦 "+Math.round((item.def||0)*100)+"%");
  }else if(item.slot==="acc"){
    if(item.crit)parts.push("暴擊 +"+Math.round(item.crit*100)+"%");
    if(item.speed)parts.push("移速 +"+Math.round(item.speed*100)+"%");
    if(item.energy)parts.push("能量回復 +"+Math.round(item.energy*100)+"%");
  }else if(item.slot==="potion"){
    if(item.heal)parts.push("回復生命 "+Math.round(item.heal*100)+"%");
    if(item.energyP)parts.push("能量 +"+item.energyP);
    if(item.buff)parts.push("攻擊 +30%・20 秒");
  }
  return parts.join(" ");
}
var SLOT_ICON={
  weapon:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19L17 7M14 3l7 7-3 1-5-5zM4 15l5 5-2 2-5-5z"/></svg>',
  armor:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/></svg>',
  acc:'<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3l2.2 5.8L20 10l-5.8 1.2L12 17l-2.2-5.8L4 10l5.8-1.2zM19 15l.9 2.4L22 18.3l-2.1.9L19 21.5l-.9-2.3-2.1-.9 2.1-.9z"/></svg>',
  potion:'<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M10 3h4M11 3v5l-4.5 8A3.4 3.4 0 0 0 9.4 21h5.2a3.4 3.4 0 0 0 2.9-5L13 8V3"/><path d="M8.5 15h7"/></svg>'
};
/* 裝備縮圖快取：每件裝備用遊戲內 3D 模型離屏渲染一張靜態圖，
   之後列表重繪直接用快取，不重複渲染、不跑動畫。 */
var itemThumbCache={};
function itemAccentCss(item){
  if(item.slot==="weapon")return ELEM[item.elem].css;
  if(item.slot==="armor"&&item.vis)
    return "#"+("000000"+item.vis.bot.toString(16)).slice(-6);
  if(item.slot==="acc")return {acc_bow:"#ec4899",acc_bell:"#d97706",
    acc_feather:"#0d9488",acc_star:"#7c3aed",acc_moon:"#ca8a04"}[item.id]||"#db2777";
  return {p_heal:"#ef4444",p_heal2:"#dc2626",p_energy:"#2563eb",
    p_power:"#ea580c"}[item.id]||"#be185d";
}
function itemIconHtml(item){
  var url=itemThumb(item);
  if(url)return '<span class="icon thumbIcon" style="background:radial-gradient(circle at 50% 40%,#ffffff 0%,'+
    itemAccentCss(item)+'59 82%)"><img class="thumb" src="'+url+'" alt="" draggable="false"></span>';
  return '<span class="icon" style="background:'+itemIconBg(item)+'">'+SLOT_ICON[item.slot]+'</span>';
}
function itemIconBg(item){
  if(item.slot==="weapon")return ELEM[item.elem].css;
  if(item.slot==="armor"&&item.vis)
    return "#"+("000000"+item.vis.bot.toString(16)).slice(-6);
  if(item.slot==="acc")return "#db2777";
  return "#be185d";
}
var WTYPE_NAME={dual:"長劍",daggers:"雙短劍",greatsword:"雙手大劍",spear:"長槍",
  katana:"太刀",orb:"法器",bow:"長弓",hammer:"大錘",mace:"聖錘權杖"};
var shopSelId=null;   /* 目前在詳情欄查看的裝備 */
function itemTags(item){
  var tags='<span class="tag r-'+item.rarity+'">'+RARITY[item.rarity]+'</span>';
  if(item.slot==="weapon")
    tags+='<span class="tag" style="background:'+ELEM[item.elem].css+'">'+
      ELEM_EMOJI[item.elem]+' '+ELEM[item.elem].name+'・'+
      (WTYPE_NAME[item.wtype]||"武器")+'</span>';
  return tags;
}
/* 精簡卡片：只放一眼要看的——圖示、名稱、元素標、主數值、Lv/★/R 一行。
   稀有度、已擁有、副屬性、同名數量等重複資訊只在右側詳情欄；
   元素克制表在「設定→說明」，不在商店列。 */
function cardTags(item){
  if(item.slot==="weapon")
    return '<span class="tag" style="background:'+ELEM[item.elem].css+'">'+
      ELEM_EMOJI[item.elem]+' '+ELEM[item.elem].name+'</span>';
  if(item.slot==="potion")
    return '<span class="tag slotTag">藥水 ×'+INV.potions[item.id]+'</span>';
  return '<span class="tag slotTag">'+(item.slot==="armor"?"防具":"飾品")+'</span>';
}
function cardStatText(item){
  if(item.slot==="weapon")return "攻擊 +"+weaponAtk(item);
  if(item.slot==="armor")return "生命 +"+(item.hp||0);
  if(item.slot==="acc"){
    if(item.crit)return "暴擊 +"+Math.round(item.crit*100)+"%";
    if(item.speed)return "移速 +"+Math.round(item.speed*100)+"%";
    if(item.energy)return "能量 +"+Math.round(item.energy*100)+"%";
    return "";
  }
  if(item.heal)return "回復 "+Math.round(item.heal*100)+"%";
  if(item.energyP)return "能量 +"+item.energyP;
  if(item.buff)return "攻擊 +30%";
  return "";
}
function itemCard(item,selId){
  var equipped=item.slot!=="potion"&&INV.equip[item.slot]===item.id;
  /* 已擁有只在名稱旁一個小綠勾（無框無底色）；裝備中維持右上角綠勾圓標 */
  var owned=item.slot!=="potion"&&!!INV.owned[item.id];
  var growLine="";
  if(item.slot==="weapon"){
    var g=growOf(item);
    growLine='<span class="stat grow">Lv.'+g.lv+' '+starText(g)+' R'+g.rank+'</span>';
  }
  return '<button type="button" class="item'+(equipped?" equipped":"")+
    ((selId===undefined?shopSelId:selId)===item.id?" sel":"")+'" data-id="'+item.id+'" aria-label="查看 '+item.name+
    (equipped?'（裝備中）':owned?'（已擁有）':'')+'">'+
    (equipped?'<span class="eqMark" aria-hidden="true">✓</span>':"")+
    itemIconHtml(item)+
    '<span class="info"><span class="nm">'+item.name+
    (owned&&!equipped?'<span class="ownTick" aria-hidden="true">✓</span>':"")+'</span>'+
    '<span class="tags">'+cardTags(item)+'</span>'+
    '<span class="stat">'+cardStatText(item)+'</span>'+growLine+'</span></button>';
}
/* 商店底部只做買／裝備／卸下（小膠囊鈕），不放任何養成入口：
   要養成讓玩家自己從 HUD 的「養成」進，商店不連動。 */
function detailFootHtml(item){
  var owned=item.slot==="potion"?INV.potions[item.id]>0:!!INV.owned[item.id];
  var equipped=item.slot!=="potion"&&INV.equip[item.slot]===item.id;
  if(item.slot==="potion"){
    var actions="";
    if(INV.potions[item.id]>0)
      actions+='<button type="button" class="buyBtn use" data-act="use" data-id="'+item.id+'">使用</button>';
    actions+='<button type="button" class="buyBtn" data-act="buy" data-id="'+item.id+'"'+
      (canAfford(item)?"":" disabled")+'>'+(canAfford(item)?"購買":"金幣不足")+'</button>';
    return '<div class="footMeta">'+priceHtml(item)+
      '<span class="own">擁有 ×'+INV.potions[item.id]+'</span></div>'+
      '<div class="footActions">'+actions+'</div>';
  }
  if(equipped){
    var acts="";
    if(item.id!=="w_dual"&&item.id!=="a_navy")
      acts='<button type="button" class="buyBtn unequip" data-act="unequip" data-id="'+item.id+'">卸下</button>';
    return '<div class="footMeta"><span class="own"><span class="ownTick">✓</span>目前裝備中</span></div>'+
      (acts?'<div class="footActions">'+acts+'</div>':"");
  }
  if(owned){
    return '<div class="footMeta"><span class="own"><span class="ownTick">✓</span>已擁有</span></div>'+
      '<div class="footActions">'+
      '<button type="button" class="buyBtn equip" data-act="equip" data-id="'+item.id+'">裝備</button></div>';
  }
  var lack=!canAfford(item);
  return '<div class="footMeta">'+priceHtml(item)+'</div>'+
    '<div class="footActions"><button type="button" class="buyBtn" data-act="buy" data-id="'+item.id+'"'+
    (lack?" disabled":"")+'>'+(lack?((item.price&&item.price.gems&&item.price.gems>G.gems)?"星石不足":"金幣不足"):"購買")+'</button></div>';
}
function renderDetail(item,scrollId,footId,footHtml){
  scrollId=scrollId||"detailScroll";footId=footId||"detailFoot";
  if(!item){
    $(scrollId).innerHTML='<div class="dDesc">點左邊的裝備卡片，這裡會顯示詳細說明。</div>';
    $(footId).innerHTML="";
    return;
  }
  var skill="";
  if(item.slot==="weapon"){
    var cfg=ELEM[item.elem];
    skill='<div class="dSkill">⚔️ 普攻 '+cfg.stages.length+' 段專屬連擊<br>'+
      '✨ 戰技「'+cfg.skill.name+'」<br>💥 大招「'+cfg.ult.name+'」</div>';
  }
  $(scrollId).innerHTML=
    itemPreviewHtml(item,true)+
    '<div class="dName">'+item.name+'</div>'+
    '<div class="tags">'+itemTags(item)+'</div>'+
    '<div class="dStat">'+itemStatText(item)+'</div>'+
    skill+
    '<div class="dDesc">'+item.desc+'</div>';
  $(footId).innerHTML=footHtml?footHtml(item):detailFootHtml(item);
  setupItemPreview(item,"#"+scrollId);
}
/* 精簡屬性列：一行看完目前裝備與總屬性，不占半屏（商店／背包共用） */
function equipSummaryHtml(){
  var w=curWeapon(),a=itemById(INV.equip.armor),
      c=INV.equip.acc?itemById(INV.equip.acc):null;
  return '<span class="eq"><i style="background:'+(w?ELEM[w.elem].css:"#999")+'"></i>'+
      (w?ELEM_EMOJI[w.elem]+" "+w.name+" Lv."+growOf(w).lv:"（無武器）")+'</span>'+
    '<span class="eq">'+(a?a.name:"（無防具）")+'</span>'+
    '<span class="eq">'+(c?c.name:"飾品（無）")+'</span>'+
    "<span>Lv.<b>"+G.level+"</b></span>"+
    "<span>總攻擊 <b>"+totalAtk()+"</b></span>"+
    "<span>生命 <b>"+G.maxHp+"</b></span>"+
    "<span>防禦 <b>"+Math.round(G.defPct*100)+"%</b></span>"+
    "<span>暴擊 <b>+"+Math.round(G.critBonus*100)+"%</b></span>"+
    "<span>移速 <b>+"+Math.round((G.speedMul-1)*100)+"%</b></span>";
}
function renderShop(){
  $("shopCoins").textContent=G.coins;
  $("shopGems").textContent=G.gems;
  $("shopOre").textContent=INV.mats.ore;
  var prevSelId=shopSelId,prevDetailTop=$("detailScroll").scrollTop;
  $("shopBar").innerHTML=equipSummaryHtml();
  var tabs=$("shopTabs").children;
  for(var i=0;i<tabs.length;i++)
    tabs[i].classList.toggle("on",tabs[i].getAttribute("data-tab")===shopTab);
  var list=ITEMS.filter(function(it){return it.slot===shopTab;});
  /* 選取狀態：不在目前清單就預設選目前裝備（或第一件） */
  var sel=null;
  list.forEach(function(it){if(it.id===shopSelId)sel=it;});
  if(!sel){
    list.forEach(function(it){
      if(it.slot!=="potion"&&INV.equip[it.slot]===it.id)sel=it;
    });
    if(!sel)sel=list[0]||null;
    shopSelId=sel?sel.id:null;
  }
  var listEl=$("shopList"),keepTop=listEl.scrollTop;
  listEl.innerHTML=list.map(function(it){return itemCard(it);}).join("");
  listEl.scrollTop=keepTop;
  renderDetail(sel);
  /* 同一件裝備連續強化/精煉時，詳情欄捲動位置不要跳回頂部 */
  if(sel&&sel.id===prevSelId)$("detailScroll").scrollTop=prevDetailTop;
}

/* ===== 獨立背包介面：已擁有裝備（裝備／卸下）、藥水（數量／使用）、
   養成材料總覽（精鍛礦／元素核／同名武器）與貨幣；與商店、養成分工，
   商店只買東西、養成只練武器，背包只看自己擁有什麼。 ===== */
var bagTab="weapon",bagSelId=null,bagMatSelId=null;
function bagFootHtml(item){
  var equipped=item.slot!=="potion"&&INV.equip[item.slot]===item.id;
  if(item.slot==="potion"){
    return '<div class="footMeta"><span class="own">擁有 ×'+INV.potions[item.id]+'</span></div>'+
      '<div class="footActions"><button type="button" class="buyBtn use" data-act="use" data-id="'+
      item.id+'"'+(INV.potions[item.id]>0?"":" disabled")+'>使用</button></div>';
  }
  if(equipped){
    var acts="";
    if(item.id!=="w_dual"&&item.id!=="a_navy")
      acts='<button type="button" class="buyBtn unequip" data-act="unequip" data-id="'+item.id+'">卸下</button>';
    return '<div class="footMeta"><span class="own"><span class="ownTick">✓</span>目前裝備中</span></div>'+
      (acts?'<div class="footActions">'+acts+'</div>':"");
  }
  return '<div class="footMeta"><span class="own"><span class="ownTick">✓</span>已擁有</span></div>'+
    '<div class="footActions"><button type="button" class="buyBtn equip" data-act="equip" data-id="'+
    item.id+'">裝備</button></div>';
}
/* 材料總覽：精鍛礦＋八種元素核＋同名武器（精煉材料） */
function bagMats(){
  var mats=[{id:"mat:ore",icon:"⛏️",name:"精鍛礦",tag:"強化材料",count:INV.mats.ore,
    desc:"武器強化的基本材料。在武器養成介面消耗精鍛礦與金幣，就能提升武器等級與基礎攻擊力。打怪、開寶箱會掉落，也能在商店購買。"}];
  ELEM_ORDER.forEach(function(e){
    mats.push({id:"mat:core:"+e,icon:ELEM_EMOJI[e],name:CORE_NAME[e],
      tag:"突破材料",count:INV.mats.cores[e]||0,
      desc:ELEM[e].name+"屬性武器的突破材料。武器升到 Lv.10／Lv.20 時，消耗對應元素核與金幣突破，提升等級上限與基礎攻擊力。精英怪與 Boss 會掉落。"});
  });
  ITEMS.forEach(function(it){
    if(it.slot==="weapon"&&(INV.dup[it.id]||0)>0)
      mats.push({id:"mat:dup:"+it.id,icon:"⚔️",name:it.name,tag:"精煉材料",
        count:INV.dup[it.id],item:it,
        desc:"「"+it.name+"」的同名武器，是精煉材料。在武器養成介面消耗一把同名武器，就能提升精煉階級（R1→R5），強化這把武器的專屬被動。"});
  });
  return mats;
}
function bagMatCard(m){
  var icon=m.item?itemIconHtml(m.item)
    :'<span class="icon matIcon" aria-hidden="true">'+m.icon+'</span>';
  return '<button type="button" class="item'+(bagMatSelId===m.id?" sel":"")+
    '" data-mat-id="'+m.id+'" aria-label="查看材料 '+m.name+'，擁有 '+m.count+'">'+
    icon+'<span class="info"><span class="nm">'+m.name+'</span>'+
    '<span class="tags"><span class="tag slotTag">'+m.tag+'</span></span>'+
    '<span class="stat">擁有 ×'+m.count+'</span></span></button>';
}
function renderBagMatDetail(m){
  if(!m){
    $("bagDetailScroll").innerHTML='<div class="dDesc">點左邊的材料卡片，這裡會顯示用途說明。</div>';
    $("bagDetailFoot").innerHTML="";
    return;
  }
  var preview=m.item?itemPreviewHtml(m.item,true)
    :'<div class="weaponPreview dPreview stars-1" style="--elem:#d9b96a" role="img" aria-label="'+
      m.name+'"><div class="wpHalo"></div><div class="wpEmoji" aria-hidden="true">'+m.icon+
      '</div><div class="wpBadge">×'+m.count+'</div></div>';
  $("bagDetailScroll").innerHTML=preview+
    '<div class="dName">'+m.name+'</div>'+
    '<div class="tags"><span class="tag slotTag">'+m.tag+'</span></div>'+
    '<div class="dStat">擁有 ×'+m.count+'</div>'+
    '<div class="dDesc">'+m.desc+'</div>';
  $("bagDetailFoot").innerHTML=
    '<div class="footMeta"><span class="own">養成材料</span></div>';
  if(m.item)setupItemPreview(m.item,"#bagDetailScroll");
}
function renderBag(){
  $("bagCoins").textContent=G.coins;
  $("bagGems").textContent=G.gems;
  $("bagOre").textContent=INV.mats.ore;
  $("bagBar").innerHTML=equipSummaryHtml();
  var tabs=$("bagTabs").children;
  for(var i=0;i<tabs.length;i++)
    tabs[i].classList.toggle("on",tabs[i].getAttribute("data-btab")===bagTab);
  var listEl=$("bagList"),keepTop=listEl.scrollTop;
  if(bagTab==="mats"){
    var mats=bagMats(),selM=null;
    mats.forEach(function(m){if(m.id===bagMatSelId)selM=m;});
    if(!selM){selM=mats[0]||null;bagMatSelId=selM?selM.id:null;}
    listEl.innerHTML=mats.map(bagMatCard).join("");
    listEl.scrollTop=keepTop;
    renderBagMatDetail(selM);
    return;
  }
  var list=ITEMS.filter(function(it){
    return it.slot===bagTab&&(it.slot==="potion"?INV.potions[it.id]>0:INV.owned[it.id]);
  });
  var sel=null;
  list.forEach(function(it){if(it.id===bagSelId)sel=it;});
  if(!sel){
    list.forEach(function(it){
      if(it.slot!=="potion"&&INV.equip[it.slot]===it.id)sel=it;
    });
    if(!sel)sel=list[0]||null;
    bagSelId=sel?sel.id:null;
  }
  var emptyText={weapon:"還沒有武器",armor:"還沒有防具",acc:"還沒有飾品",potion:"藥水用完了"}[bagTab];
  listEl.innerHTML=list.length
    ?list.map(function(it){return itemCard(it,bagSelId);}).join("")
    :'<div class="item"><span class="info"><span class="nm">'+emptyText+'</span>'+
     '<span class="stat">去商店買點裝備吧！</span></span></div>';
  listEl.scrollTop=keepTop;
  renderDetail(sel,"bagDetailScroll","bagDetailFoot",bagFootHtml);
}
/* ===== 獨立武器養成介面：左武器列表、右大圖數值＋三張操作卡 ===== */
var growSelId=null;
function ownedWeapons(){
  return ITEMS.filter(function(it){return it.slot==="weapon"&&INV.owned[it.id];});
}
function growWeaponCard(item){
  var g=growOf(item),equipped=INV.equip.weapon===item.id;
  return '<button type="button" class="growWeapon'+(growSelId===item.id?" sel":"")+
    '" data-grow-id="'+item.id+'" aria-label="養成 '+item.name+(equipped?'（裝備中）':'')+'">'+
    (equipped?'<span class="eqMark" aria-hidden="true">✓</span>':"")+
    itemIconHtml(item)+
    '<span class="info"><span class="nm">'+item.name+'</span>'+
    '<span class="meta">Lv.'+g.lv+' '+starText(g)+'・R'+g.rank+'</span></span>'+
    '<span class="atk">攻擊<b>+'+weaponAtk(item)+'</b></span></button>';
}
/* 數據列／材料列（原神式：一行一數據，材料圖示＋有/需） */
function growRow(lb,vl){return '<div class="growRow"><span class="lb">'+lb+
  '</span><span class="vl">'+vl+'</span></div>';}
function growArrow(cur,next){return cur+'<span class="arr">→</span><span class="next">'+next+'</span>';}
function matChip(icon,name,have,need){
  return '<span class="matChip'+(have<need?" lack":"")+'">'+icon+' '+name+' '+have+'/'+need+'</span>';
}
function itemPreviewHtml(item,compact){
  var isW=item.slot==="weapon",g=isW?growOf(item):null;
  var nParts=isW?(g.stars>=2?14:(g.stars===1?7:0)+(g.rank-1)*2):7;
  var parts="";
  for(var i=0;i<nParts;i++){
    var left=8+((i*37)%84),delay=(i*0.37)%2.6,size=3.5+((i*13)%4);
    parts+='<i style="left:'+left+'%;animation-delay:'+delay.toFixed(2)+
      's;width:'+size+'px;height:'+size+'px"></i>';
  }
  var badge=isW?starText(g)+'・R'+g.rank:
    (item.slot==="armor"?"斗篷":item.slot==="acc"?"飾品":"藥水");
  return '<div class="weaponPreview'+(compact?" dPreview":"")+' stars-'+(isW?g.stars:1)+
    '" style="--elem:'+itemAccentCss(item)+
    '" role="img" aria-label="'+item.name+' 預覽'+
    (isW?'，突破 '+starText(g)+'，精煉 R'+g.rank:'')+'">'+
    '<div class="wpHalo"></div><div class="wpSlot"></div>'+
    '<div class="wpParticles">'+parts+'</div><div class="wpFlash"></div>'+
    '<div class="wpBadge">'+badge+'</div></div>';
}
function weaponPreviewHtml(item){return itemPreviewHtml(item,false);}
function growMainHtml(item){
  var g=growOf(item),wg=WEAPON_GROW[item.id],cap=lvCapOf(g);
  var equipped=INV.equip.weapon===item.id;
  var hero='<div class="growHero">'+weaponPreviewHtml(item)+
    '<div class="growHeroInfo"><div class="growHeroTop">'+
    '<span class="growHeroName">'+item.name+'</span>'+
    (equipped?'<span class="eqBadgeBig" role="status">✓ 裝備中</span>'
      :'<button type="button" class="buyBtn equip" data-act="equip" data-id="'+item.id+'">裝備</button>')+
    '</div><div class="tags">'+itemTags(item)+'</div>'+
    '<div class="growPassive">被動・<b>'+wg.refineName+'</b>　戰技與大招傷害提升 <b>'+refineBonusPct(item)+'%</b></div>'+
    '<div class="growStats">'+
    '<div class="growStat"><span>基礎攻擊力</span><b>'+weaponAtk(item)+'</b></div>'+
    '<div class="growStat"><span>等級</span><b>Lv.'+g.lv+'/'+cap+'</b></div>'+
    '<div class="growStat"><span>突破</span><b>'+starText(g)+'</b></div>'+
    '<div class="growStat"><span>精煉</span><b>R'+g.rank+'</b></div>'+
    '</div></div></div>';
  /* 強化卡 */
  var ec=g.lv<cap?enhanceCost(g.lv):null;
  var canEnh=!!ec&&INV.mats.ore>=ec.ore&&G.coins>=ec.coins;
  var enhRows;
  if(g.lv>=WEAPON_MAX_LV){
    enhRows=growRow("攻擊",weaponAtk(item))+growRow("等級","Lv.30・已滿級");
  }else if(g.lv>=cap){
    enhRows=growRow("攻擊",weaponAtk(item))+
      growRow("等級","Lv."+g.lv+"/"+cap)+
      growRow("上限","Lv."+(g.stars===0?20:30));
  }else{
    enhRows=growRow("攻擊",growArrow(weaponAtk(item),weaponAtkAt(item,g.lv+1,g.stars)))+
      growRow("等級",growArrow("Lv."+g.lv,"Lv."+(g.lv+1)))+
      '<div class="matRow">'+matChip("⛏️","精鍛礦",INV.mats.ore,ec.ore)+
      matChip("🪙","金幣",G.coins,ec.coins)+'</div>';
  }
  var enhCard='<div class="growOp"><div class="growOpTitle">強化'+
    '<span class="state">Lv.'+g.lv+'/'+cap+'</span></div>'+
    '<div class="growRows">'+enhRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn" data-act="enhance" data-id="'+item.id+'"'+(canEnh?"":" disabled")+'>強化</button>'+
    '<button type="button" class="growBtn mini" data-act="enhance10" data-id="'+item.id+'"'+(canEnh?"":" disabled")+'>強化 ×10</button>'+
    '<button type="button" class="growBtn mini buy" data-act="buyore" data-id="'+item.id+'"'+(G.coins>=ORE_PRICE?"":" disabled")+'>買礦 ×1・'+ORE_PRICE+'金</button>'+
    '<button type="button" class="growBtn mini buy" data-act="buyore10" data-id="'+item.id+'"'+(G.coins>=ORE_PRICE*10?"":" disabled")+'>買礦 ×10・'+(ORE_PRICE*10)+'金</button>'+
    '</div></div>';
  /* 突破卡 */
  var bc=breakthroughCost(item),btRows,canBt=false;
  if(!bc){
    btRows=growRow("突破","★★")+
      growRow("上限","Lv.30")+
      growRow("外觀","✨ 發光中");
  }else{
    var needLv=g.stars===0?10:20;
    var lackCore=Object.keys(bc.cores).some(function(e){
      return (INV.mats.cores[e]||0)<bc.cores[e];});
    canBt=g.lv>=needLv&&G.coins>=bc.coins&&!lackCore;
    btRows=growRow("攻擊",growArrow(weaponAtkAt(item,needLv,g.stars),weaponAtkAt(item,needLv,g.stars+1)))+
      growRow("上限",growArrow("Lv."+cap,"Lv."+(g.stars===0?20:30)))+
      (g.stars===1?growRow("外觀",growArrow("一般","✨ 發光")):"")+
      '<div class="matRow">'+
      Object.keys(bc.cores).map(function(e){
        return matChip(ELEM_EMOJI[e],CORE_NAME[e],INV.mats.cores[e]||0,bc.cores[e]);
      }).join("")+
      matChip("🪙","金幣",G.coins,bc.coins)+
      (g.lv<needLv?'<span class="matChip lack">需 Lv.'+needLv+'</span>':"")+'</div>';
  }
  var btCard='<div class="growOp"><div class="growOpTitle">突破'+
    '<span class="state">'+starText(g)+'</span></div>'+
    '<div class="growRows">'+btRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn bt" data-act="breakthrough" data-id="'+item.id+'"'+(canBt?"":" disabled")+'>突破</button>'+
    '</div></div>';
  /* 精煉卡 */
  var dup=INV.dup[item.id]||0,rfRows;
  if(g.rank>=5){
    rfRows=growRow(wg.refineName,"R5・已滿階")+
      growRow("技能",refineBonusPct(item)+"%");
  }else{
    rfRows=growRow(wg.refineName,growArrow("R"+g.rank,"R"+(g.rank+1)))+
      growRow("技能",
        growArrow(refineBonusPct(item)+"%",(wg.refinePer*(g.rank+1))+"%"))+
      '<div class="matRow">'+matChip("⚔️","同名武器",dup,1)+'</div>';
  }
  var rfCard='<div class="growOp"><div class="growOpTitle">精煉'+
    '<span class="state">R'+g.rank+'/R5</span></div>'+
    '<div class="growRows">'+rfRows+'</div>'+
    '<div class="growOpActions">'+
    '<button type="button" class="growBtn rf" data-act="refine" data-id="'+item.id+'"'+
    ((g.rank<5&&dup>0)?"":" disabled")+'>精煉</button>'+
    (g.rank<5?'<button type="button" class="growBtn mini dup" data-act="buydup" data-id="'+item.id+'"'+
      (canAffordPrice(dupPrice(item))?"":" disabled")+'>買同名・'+dupPriceText(item)+'</button>':"")+
    '</div></div>';
  return hero+'<div class="growOps">'+enhCard+btCard+rfCard+'</div>';
}
/* ===== 武器預覽：重用遊戲內 3D 模型，獨立小畫布緩慢旋轉 =====
   畫布節點常駐重用（renderGrow 重建版面時搬移），避免反覆建立 WebGL context。
   突破 ★1 材質微光、★2 明顯發光＋元素點光；精煉階數再疊光暈強度。 */
var wpRenderer=null,wpScene=null,wpCamera=null,wpPivot=null,wpLight=null,
    wpCanvas=null,wpRaf=0,wpFailed=false,growFlashPending=false;
function wpEnsure(){
  if(wpRenderer||wpFailed)return !!wpRenderer;
  try{
    wpCanvas=document.createElement("canvas");
    wpCanvas.setAttribute("aria-hidden","true");
    wpRenderer=new THREE.WebGLRenderer({canvas:wpCanvas,alpha:true,antialias:true});
    wpRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    wpRenderer.setSize(220,220,false);
    wpRenderer.setClearColor(0x000000,0);
    wpScene=new THREE.Scene();
    wpCamera=new THREE.PerspectiveCamera(34,1,0.1,50);
    wpCamera.position.set(0,0.25,4.4);wpCamera.lookAt(0,0,0);
    wpScene.add(new THREE.AmbientLight(0xffffff,0.95));
    var key=new THREE.DirectionalLight(0xffffff,1.15);
    key.position.set(2.5,3.5,4);wpScene.add(key);
    var rim=new THREE.DirectionalLight(0xcfe4ff,0.55);
    rim.position.set(-3,1.5,-2.5);wpScene.add(rim);
    wpLight=new THREE.PointLight(0xffffff,0,9);
    wpLight.position.set(0,0.4,1.6);wpScene.add(wpLight);
    wpPivot=new THREE.Group();wpScene.add(wpPivot);
  }catch(e){wpFailed=true;return false;}
  return true;
}
function wpClearPivot(){
  while(wpPivot.children.length){
    var old=wpPivot.children[0];wpPivot.remove(old);
    old.traverse(function(o){
      if(o.isMesh&&o.material&&o.userData.wpClonedMat)o.material.dispose();
      if(o.isMesh&&o.geometry&&o.userData.wpClonedGeo)o.geometry.dispose();
    });
  }
}
function wpCloneMats(root,cloneGeo){
  root.traverse(function(o){
    o.visible=true;o.castShadow=false;o.receiveShadow=false;
    if(!o.isMesh)return;
    if(cloneGeo){o.geometry=o.geometry.clone();o.userData.wpClonedGeo=true;}
    if(o.material){o.material=o.material.clone();o.userData.wpClonedMat=true;}
  });
}
/* 斗篷面板重染：複製幾何後依該斗篷 vis 漸層上色，不動主角身上的斗篷 */
function wpRecolorPanel(m,len,cTop,cBot){
  var pos=m.geometry.attributes.position,cols=[];
  var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
  for(var i=0;i<pos.count;i++){
    var f=clamp(-pos.getY(i)/len,0,1);
    tmp.copy(a).lerp(b,f*f*(3-2*f));
    cols.push(tmp.r,tmp.g,tmp.b);
  }
  m.geometry.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
}
function buildPotionModel(item){
  var liquid={p_heal:0xef4444,p_heal2:0xdc2626,p_energy:0x3b82f6,
    p_power:0xf97316}[item.id]||0xef4444;
  var big=item.id==="p_heal2"?1.18:1;
  var holder=new THREE.Group();
  function part(geo,material,x,y,z){
    var m=new THREE.Mesh(geo,material);
    m.position.set(x||0,y||0,z||0);
    m.userData.wpClonedMat=true;m.userData.wpClonedGeo=true;
    holder.add(m);return m;
  }
  var glass=new THREE.MeshStandardMaterial({color:0xdff3ff,transparent:true,
    opacity:0.32,roughness:0.12,metalness:0});
  var body=part(new THREE.SphereGeometry(0.30,28,22),glass,0,-0.06,0);
  body.scale.set(big,1.05*big,big);
  var juice=part(new THREE.SphereGeometry(0.255,24,18),
    new THREE.MeshStandardMaterial({color:liquid,emissive:liquid,
      emissiveIntensity:0.38,roughness:0.35}),0,-0.11,0);
  juice.scale.set(big,0.94*big,big);
  part(new THREE.CylinderGeometry(0.105,0.145,0.24,18),glass,0,0.30,0);
  var lip=part(new THREE.TorusGeometry(0.115,0.026,10,24),mat(0xe6b355,0.35,0.5),0,0.415,0);
  lip.rotation.x=Math.PI/2;
  part(new THREE.CylinderGeometry(0.095,0.082,0.15,14),mat(0xc68b4e,0.85),0,0.50,0);
  var band=part(new THREE.TorusGeometry(0.30*big,0.022,8,32),mat(0xe6b355,0.35,0.5),0,-0.30*big,0);
  band.rotation.x=Math.PI/2;
  /* 瓶身標誌：一眼分辨藥水種類 */
  if(item.id==="p_heal"||item.id==="p_heal2"){
    part(new THREE.BoxGeometry(0.085,0.26,0.03),mat(0xffffff,0.5),0,-0.06,0.285*big);
    part(new THREE.BoxGeometry(0.26,0.085,0.03),mat(0xffffff,0.5),0,-0.06,0.285*big);
  }else if(item.id==="p_energy"){
    var star=part(new THREE.OctahedronGeometry(0.13),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,
        emissiveIntensity:1.1,roughness:0.25}),0,-0.05,0.27);
    star.scale.y=1.45;
  }else{
    var flame=part(new THREE.ConeGeometry(0.13,0.34,14),
      new THREE.MeshStandardMaterial({color:0xff7b1c,emissive:0xea580c,
        emissiveIntensity:0.9,roughness:0.4}),0,-0.03,0.26);
    flame.rotation.x=0.18;
    part(new THREE.ConeGeometry(0.065,0.20,12),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,
        emissiveIntensity:1.0,roughness:0.4}),0,-0.08,0.31);
  }
  return holder;
}
/* 組裝任一裝備的展示模型（複製遊戲內模型；武器依突破/精煉加發光） */
function buildItemHolder(item,stars,rank){
  stars=stars||0;rank=rank||1;
  var holder=new THREE.Group();
  if(item.slot==="weapon"){
    var elemColor=new THREE.Color(ELEM[item.elem].color);
    var src=hero.weaponModels[item.wtype||"dual"];
    (Array.isArray(src)?src:[src]).forEach(function(m,i){
      if(!m)return;
      var c=m.clone(true);
      c.visible=true;c.position.set(0,0,0);c.rotation.set(0,0,0);c.scale.set(1,1,1);
      if(Array.isArray(src)){           /* 雙短劍：左右各一把，微微交叉 */
        c.position.x=i===0?-0.34:0.34;
        c.rotation.z=i===0?0.30:-0.30;
      }
      if(item.wtype==="bow"&&c.children.length)
        c.children[c.children.length-1].visible=true;   /* 弓連箭一起展示 */
      wpCloneMats(c,false);
      c.traverse(function(o){
        if(!o.isMesh||!o.material||!o.material.emissive)return;
        var m2=o.material;
        var base=m2.emissiveIntensity==null?1:m2.emissiveIntensity;
        if(m2.emissive.getHex()===0){
          m2.emissive.copy(elemColor);
          m2.emissiveIntensity=stars>=2?0.30:(stars===1?0.13:0);
        }else{
          m2.emissiveIntensity=base*(stars>=2?2.6:(stars===1?1.65:1))
            *(1+(rank-1)*0.16);
        }
      });
      holder.add(c);
    });
  }else if(item.slot==="armor"){
    var cape=hero.cape.clone(true);
    cape.visible=true;cape.position.set(0,0,0);cape.rotation.set(0,0,0);
    cape.scale.set(item.vis.sx||1,item.vis.sy||1,1);
    wpCloneMats(cape,true);
    /* cape 子件順序：斗篷、白邊、內襯、左金扣、左寶石、右金扣、右寶石 */
    if(cape.children[0])wpRecolorPanel(cape.children[0],0.70,item.vis.top,item.vis.bot);
    if(cape.children[2])wpRecolorPanel(cape.children[2],0.60,item.vis.inTop,item.vis.inBot);
    [4,6].forEach(function(idx){
      var gm=cape.children[idx];
      if(gm&&gm.material){
        gm.material.color=new THREE.Color(item.vis.gem);
        if(gm.material.emissive)gm.material.emissive=new THREE.Color(item.vis.gem);
      }
    });
    holder.add(cape);
    /* 白毛領：斗篷的招牌毛邊 */
    var collar=new THREE.Mesh(new THREE.TorusGeometry(0.175,0.058,12,28),
      mat(0xf7f8ff,0.95));
    collar.position.set(0,0.03,0.01);collar.rotation.x=Math.PI/2-0.30;
    collar.scale.set(1,0.9,1);
    collar.userData.wpClonedMat=true;collar.userData.wpClonedGeo=true;
    holder.add(collar);
    for(var ci=0;ci<12;ci++){
      var ca=ci/12*TAU;
      var puff=new THREE.Mesh(new THREE.SphereGeometry(0.045,14,10),mat(0xf7f8ff,0.95));
      puff.position.set(Math.sin(ca)*0.185,0.03+Math.cos(ca)*0.035,
        Math.cos(ca)*0.155+0.01);
      puff.userData.wpClonedMat=true;puff.userData.wpClonedGeo=true;
      holder.add(puff);
    }
  }else if(item.slot==="acc"){
    var srcAcc=hero.accGroups[item.id];
    if(srcAcc){
      var acc=srcAcc.clone(true);
      acc.visible=true;acc.position.set(0,0,0);acc.rotation.set(0,0,0);
      acc.scale.set(1,1,1);
      wpCloneMats(acc,false);
      holder.add(acc);
    }
  }else{
    holder.add(buildPotionModel(item));
  }
  return holder;
}
/* 依包圍球置中並縮放到固定大小，各裝備大小一致 */
function fitItemHolder(item,holder,fitScale){
  var box=new THREE.Box3().setFromObject(holder);
  var center=box.getCenter(new THREE.Vector3());
  var sphere=box.getBoundingSphere(new THREE.Sphere());
  holder.position.sub(center);
  var fit=new THREE.Group();fit.add(holder);
  fit.scale.setScalar((fitScale||1.42)/Math.max(0.001,sphere.radius));
  if(item.slot==="weapon")fit.rotation.z=item.wtype==="bow"?0:-0.32;
  else if(item.slot==="acc")fit.rotation.z=-0.08;
  return fit;
}
function wpAccentColor(item){
  if(item.slot==="weapon")return new THREE.Color(ELEM[item.elem].color);
  return new THREE.Color(itemAccentCss(item));
}
function wpBuild(item){
  wpClearPivot();
  var isW=item.slot==="weapon",g=isW?growOf(item):null;
  wpPivot.add(fitItemHolder(item,
    buildItemHolder(item,isW?g.stars:0,isW?g.rank:1)));
  wpPivot.rotation.set(0,-0.5,0);
  wpPivot.position.y=0;
  wpLight.color.copy(wpAccentColor(item));
  wpLight.intensity=isW
    ?(g.stars>=2?2.4:(g.stars===1?1.1:0.25))+(g.rank-1)*0.35
    :0.7;
}
/* 列表靜態縮圖：離屏渲染一張快照並快取，之後不再重算 */
function itemThumb(item){
  if(itemThumbCache[item.id])return itemThumbCache[item.id];
  if(!wpEnsure())return null;
  try{
    wpClearPivot();
    wpPivot.add(fitItemHolder(item,buildItemHolder(item,0,1),1.72));
    wpPivot.rotation.set(0,-0.42,0);
    wpPivot.position.y=0;
    wpLight.color.copy(wpAccentColor(item));
    wpLight.intensity=0.45;
    wpRenderer.setSize(160,160,false);
    wpCamera.aspect=1;wpCamera.updateProjectionMatrix();
    wpRenderer.render(wpScene,wpCamera);
    var url=wpCanvas.toDataURL("image/png");
    wpClearPivot();
    itemThumbCache[item.id]=url;
    return url;
  }catch(e){return null;}
}
function wpLoop(now){
  wpRaf=0;
  if(!(G.growOpen||G.shopOpen||G.bagOpen)||!wpRenderer)return;
  var t=(now||0)/1000;
  if(!reduced){
    wpPivot.rotation.y=-0.42+Math.sin(t*0.55)*0.55;
    wpPivot.position.y=Math.sin(t*1.4)*0.045;
  }
  wpRenderer.render(wpScene,wpCamera);
  wpRaf=requestAnimationFrame(wpLoop);
}
/* 詳情／養成預覽：漂浮旋轉動畫只在點進來時跑，列表維持靜態縮圖 */
function setupItemPreview(item,rootSel){
  var slot=document.querySelector(rootSel+" .wpSlot");
  if(!slot||!item)return;
  if(wpEnsure()){
    slot.appendChild(wpCanvas);
    var sw=slot.clientWidth||196,sh=slot.clientHeight||196;
    wpRenderer.setSize(sw,sh,false);
    wpCamera.aspect=sw/sh;wpCamera.updateProjectionMatrix();
    wpBuild(item);
    wpRenderer.render(wpScene,wpCamera);
    if(!wpRaf)wpRaf=requestAnimationFrame(wpLoop);
  }else{
    var url=itemThumbCache[item.id];
    slot.innerHTML=url?'<img class="thumb" src="'+url+'" alt="">'
      :'<div class="wpFallback" style="background:'+itemIconBg(item)+'">'+
        SLOT_ICON[item.slot]+'</div>';
  }
  if(growFlashPending){
    growFlashPending=false;
    var pv=document.querySelector("#growMain .weaponPreview");
    if(pv)pv.classList.add("flash");
  }
}
function setupWeaponPreview(item){setupItemPreview(item,"#growMain");}
function renderGrow(){
  $("growCoins").textContent=G.coins;
  $("growGems").textContent=G.gems;
  $("growOre").textContent=INV.mats.ore;
  var list=ownedWeapons(),sel=null;
  list.forEach(function(it){if(it.id===growSelId)sel=it;});
  if(!sel){
    list.forEach(function(it){if(INV.equip.weapon===it.id)sel=it;});
    if(!sel)sel=list[0]||null;
    growSelId=sel?sel.id:null;
  }
  var listEl=$("growList"),mainEl=$("growMain");
  var keepListTop=listEl.scrollTop,keepMainTop=mainEl.scrollTop;
  listEl.innerHTML=list.length?list.map(growWeaponCard).join(""):
    '<div class="growWeapon"><span class="info"><span class="nm">還沒有武器</span>'+
    '<span class="meta">先去商店買一把吧</span></span></div>';
  mainEl.innerHTML=sel?growMainHtml(sel):
    '<div class="growHero"><div class="growHeroInfo">'+
    '<span class="growHeroName">還沒有可養成的武器</span></div></div>';
  if(sel)setupWeaponPreview(sel);
  listEl.scrollTop=keepListTop;
  mainEl.scrollTop=keepMainTop;
}
/* ===== 設定：說明文件（元素克制表搬到這裡，不占商店版面） ===== */
var settingsTab="elem";
function elemChartHtml(){
  var mine=weaponElem();
  function chip(e){
    return '<span class="elemChip" style="background:'+ELEM[e].css+'">'+
      ELEM_EMOJI[e]+' '+ELEM[e].name+'</span>';
  }
  var zoneOf={wind:"🌿 風之原野",grass:"🌲 翠影森林",water:"💧 星湖湖畔",
    ice:"❄️ 霜雪高原",fire:"🌋 熔火火山",rock:"🏛️ 古代遺跡",thunder:"（無專屬區域）",light:"（無專屬區域）"};
  var html='<h3>📖 說明・元素克制</h3><div class="elemChart">'+
    '<div class="rules"><b>元素克制規則</b>：用克制屬性打怪，傷害 <b>×1.5</b>（跳「克制！」），怪物打你只剩 <b>×0.8</b>；'+
    '被克制時你的傷害只剩 <b>×0.7</b>（跳「被克制…」），怪物打你變 <b>×1.3</b>。同屬性與無克制關係都是 ×1.0。'+
    '<br>怪物頭頂圖示就是它的屬性，依區域分配（精英與 Boss 同理：霜雪女王❄️冰、熔火巨龍🔥火、石像魔像🪨岩）。'+
    '<br>✨ 光屬性對所有 ×1.0、永不被克制；⚔️ 炎嵐雙生劍（火＋風）取兩屬性較優者，也永不被克制。'+
    '<br>換武器前先看怪物頭頂圖示，挑克制它的武器，傷害差很多！</div>';
  ELEM_ORDER.forEach(function(e){
    var c=COUNTER[e];
    var isMine=(mine===e)||(mine==="dual"&&(e==="fire"||e==="wind"));
    html+='<div class="elemRow'+(isMine?" mine":"")+'">'+chip(e)+
      (isMine?'<span style="color:#15803d">目前武器</span>':"")+
      '<span class="arrow">克制 →</span>'+
      (c.strong.length?c.strong.map(chip).join(" "):'<span>無（全 ×1.0）</span>')+
      '<span class="arrow">被克制 ←</span>'+
      (c.weak.length?c.weak.map(chip).join(" "):'<span>無</span>')+
      '<span class="zoneTag">'+zoneOf[e]+'</span></div>';
  });
  return html+'</div>';
}
function growHtml(){
  var rows=[
    ["強化","等級","Lv.1 → Lv.30"],
    ["強化","材料","⛏️ 精鍛礦＋🪙 金幣"],
    ["強化","效果","基礎攻擊力提升"],
    ["突破","時機","Lv.10 → ★1　Lv.20 → ★2"],
    ["突破","材料","元素核＋🪙 金幣"],
    ["突破","效果","等級上限提升・基礎攻擊力提升"],
    ["突破","外觀","★1 微光　★2 ✨ 發光"],
    ["精煉","材料","⚔️ 同名武器 ×1"],
    ["精煉","階級","R1 → R5"],
    ["精煉","效果","被動提升（戰技與大招傷害）"],
    ["材料","⛏️ 精鍛礦","打怪・寶箱・購買"],
    ["材料","元素核","精英怪・區域 Boss"],
    ["材料","⚔️ 同名武器","Boss・珍貴寶箱・購買"]
  ];
  var html='<h3>🔨 說明・武器養成</h3><div class="growRows" style="background:#fff;border:2px solid #e2d9bd;border-radius:13px;padding:6px 14px">';
  rows.forEach(function(r){
    html+=growRow(r[0]+"・"+r[1],r[2]);
  });
  return html+'</div>';
}
function opsHtml(){
  return '<h3>🎮 說明・操作方式</h3><div class="opsGrid">'+
    '<div><b>左搖桿 / WASD</b>移動，推滿搖桿疾跑</div>'+
    '<div><b>拖曳畫面 / 方向鍵 ↑↓←→</b>轉動視角（按住方向鍵持續轉）</div>'+
    '<div><b>攻擊 / J / 左鍵</b>目前武器的專屬連擊；<b>左鍵或 J 按住不放</b>會自動接段循環，鬆開停止</div>'+
    '<div><b>蓄力攻擊</b>電腦<b>右鍵按住</b>、手機<b>長按攻擊鈕</b>蓄力，放開施放每把武器的專屬蓄力招（0.6 秒一階 ×2.6、1.2 秒滿階 ×4，蓄力時移速變慢）</div>'+
    '<div><b>滑鼠鎖定視角</b>電腦點一下遊戲畫面鎖定滑鼠，移動滑鼠直接轉視角（不用按住），左鍵普攻、右鍵蓄力照常；按 <b>Esc</b> 或開啟介面自動解除，關閉介面後再點畫面重新鎖定。設定裡可關閉改回拖曳；滑鼠滾輪拉近拉遠，設定裡可選視角距離</div>'+
    '<div><b>戰技 / E</b>武器專屬元素戰技</div>'+
    '<div><b>大招 / Q</b>武器專屬大招：每把都有自己的觸發特寫、鏡頭與演出</div>'+
    '<div><b>跳躍 / 空白</b>空中再按一次展開滑翔</div>'+
    '<div><b>衝刺 / Shift</b>閃避加速，消耗體力</div>'+
    '<div><b>商店 / B</b>買武器、防具、飾品與藥水</div>'+
    '<div><b>背包 / I</b>已擁有裝備、藥水與養成材料</div>'+
    '<div><b>養成 / G</b>武器強化、突破、精煉</div>'+
    '<div><b>設定 / P</b>元素克制表與本說明</div>'+
    '<div><b>地圖 / M</b>點小地圖或「地圖」展開全圖，點傳送門圖示再按「傳送」前往各區</div>'+
    '<div><b>藥水 / R</b>戰鬥中回復生命</div>'+
    '<div><b>神像 / F</b>靠近風之神像回復，按 F 或點底部小提示祈禱全回復＋攻擊祝福；死亡也會在神像復活</div>'+
    '<div><b>💾 自動存檔</b>等級、裝備、養成、委託與位置自動保存，下次打開接著玩</div>'+
    '<div><b>🧪 測試期</b>全裝備開放、戰技大招 0 秒 CD 無消耗，自由換武器比較</div>'+
    '</div>';
}
function zonesHtml(){
  var rows=[
    ["🌿","風之原野","🌪️ 風","史萊姆、魔狼、面具獸與蕈獸的家園，出生點與風之神像在這裡。"],
    ["🌲","翠影森林","🌿 草","野豬會衝鋒、毒蛛吐絲。草屬性怕火與冰。"],
    ["💧","星湖湖畔","💧 水","巨蟹與跳跳蛙在湖邊出沒。水屬性怕草與雷。"],
    ["❄️","霜雪高原","❄️ 冰","冰企鵝、雪球怪，區域 Boss 是霜雪女王。冰屬性怕火。"],
    ["🌋","熔火火山","🔥 火","熔岩史萊姆與火小惡魔，區域 Boss 是熔火巨龍。火屬性怕水。"],
    ["🏛️","古代遺跡","🪨 岩","骷髏劍士守衛，區域 Boss 是石像魔像。岩屬性怕水與草。"]
  ];
  var html='<h3>🗺️ 說明・區域與怪物</h3>';
  rows.forEach(function(r){
    html+='<div class="zoneRow"><span class="zIcon">'+r[0]+'</span><span><b>'+r[1]+
      '</b>　怪物屬性 '+r[2]+'<br>'+r[3]+'</span></div>';
  });
  html+='<div class="zoneRow"><span class="zIcon">⚔️</span><span><b>區域強度分級</b><br>'+
    '風之原野（神像附近）怪物最弱，森林 ×1.35、湖畔 ×1.6、雪原 ×2、火山 ×2.5、遺跡 ×2.9 逐區變強，'+
    '與設定裡的怪物強度疊乘；越強的區域獎勵也越多。等級與武器養成跟上再深入探索。</span></div>';
  html+='<div class="zoneRow"><span class="zIcon">🌀</span><span><b>傳送門</b><br>'+
    '每區都有一座發光傳送門（原野的在風之神像旁）。點小地圖或「地圖」按鈕（電腦按 M）展開地圖，'+
    '點傳送門圖示，下方會出現區域卡片，再按「傳送」就抵達該區傳送門旁。'+
    '傳送門與神像周圍是<b>安全區</b>：精英怪與 Boss 不會靠近或追進來，'+
    '圈內只有少數小怪。<b>風鈴村</b>（地圖虛線圈）更安全：所有怪物都不會進村，'+
    '在村裡不會被攻擊，安心逛村、找村民聊天。</span></div>';
  html+='<div class="zoneRow"><span class="zIcon">👑</span><span><b>精英怪與 Boss</b><br>'+
    '每區有常駐精英怪（金環＋皇冠標記），區域 Boss 血量厚、有紅色預警絕招，看紅圈閃開。'+
    '牠們都在區域深處，不會守在傳送門旁。小怪約 19–27 秒重生、Boss 75 秒重生。</span></div>';
  return html;
}
function renderSettings(){
  var nav=$("settingsNav").querySelectorAll("button[data-set]");
  nav.forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-set")===settingsTab);
  });
  $("settingsContent").innerHTML=settingsTab==="ops"?opsHtml()
    :settingsTab==="zones"?zonesHtml()
    :settingsTab==="grow"?growHtml():elemChartHtml();
  $("settingsContent").scrollTop=0;
  refreshMouseLockUI();
}
/* ===== 意見回饋：直式浮層＋按鈕直接送出 =====
   為什麼獨立浮層：iOS App 是直式容器、遊戲舞台強制旋轉 90 度，
   系統鍵盤跟隨 App 直式、網頁改不了鍵盤方向；表單若放在舞台裡
   就會跟鍵盤垂直。浮層放在 #stage 之外不旋轉，與鍵盤同方向，
   關閉後回到橫式遊戲（設定還開著、遊戲維持暫停）。網頁版同理：
   桌機置中顯示、手機瀏覽器與鍵盤同向，不受舞台旋轉影響。
   送出方式：按鈕直接 AJAX POST 到 sendm8 轉寄端點（已實測可用，
   回應 {"ok":true}），不開新分頁、不用手動複製。成功才清空
   文字；失敗保留文字，可直接再按一次重試，不假裝成功。 */
var FB_ENDPOINT="https://sendm8.com/f/7ey8ytkxky";
var fbDraft={name:"",text:""};
var fbSending=false,fbOpen=false,fbBound=false;
function fbFields(){
  var w=curWeapon();
  return {
    name:$("fbName").value.trim()||sanitizeNickname(G.nickname),
    character:charById(G.charId).name+"・"+charById(G.charId).species,
    message:$("fbText").value.trim(),
    level:"Lv."+G.level,
    weapon:w?w.name+" Lv."+growOf(w).lv:"（無）",
    diff:diff().name,
    zone:zoneById(G.zoneId).name
  };
}
function fbPayload(f){
  return {name:f.name,message:f.message,
    _subject:"《蒼嵐物語》意見回饋",
    "等級":f.level,"武器":f.weapon,"怪物強度":f.diff,"所在區域":f.zone,"角色":f.character};
}
function fbSetStatus(msg,cls){
  var el=$("fbStatus");
  if(el){el.textContent=msg;el.className=cls||"";}
}
function fbSync(){
  fbDraft.name=$("fbName").value;fbDraft.text=$("fbText").value;
  var has=!!$("fbText").value.trim();
  $("btnFeedback").disabled=fbSending||!has;
}
function openFeedback(){
  exitMouseLock();
  bindFeedback();
  var w=curWeapon();
  $("fbState").textContent="目前狀態："+sanitizeNickname(G.nickname)+"（"+
    charById(G.charId).name+"・"+charById(G.charId).species+"）・Lv."+G.level+
    "・武器 "+(w?w.name:"（無）")+"・怪物強度 "+diff().name;
  if(!fbDraft.name)fbDraft.name=sanitizeNickname(G.nickname);
  $("fbName").value=fbDraft.name;$("fbText").value=fbDraft.text;
  fbSync();
  fbOpen=true;
  $("fbOverlay").classList.add("open");
  keys={};
  audio();SFX.equip();
  try{$("fbText").focus({preventScroll:true});}catch(e){$("fbText").focus();}
}
function closeFeedback(){
  if(!fbOpen)return;
  fbOpen=false;
  var a=document.activeElement;
  if(a&&a.blur)a.blur(); /* 收起鍵盤，回到橫式遊戲 */
  $("fbOverlay").classList.remove("open");
}
function bindFeedback(){
  if(fbBound)return;
  fbBound=true;
  $("fbName").addEventListener("input",fbSync);
  $("fbText").addEventListener("input",fbSync);
  $("fbClose").addEventListener("click",function(){closeFeedback();SFX.equip();});
  $("fbOverlay").addEventListener("pointerdown",function(e){
    e.stopPropagation();
    if(e.target===$("fbOverlay"))closeFeedback();
  });
  $("btnFeedback").addEventListener("click",sendFeedback);
}
function sendFeedback(){
  var f=fbFields();
  if(!f.message||fbSending)return;
  fbSending=true;fbSync();
  var btn=$("btnFeedback");
  btn.textContent="送出中…";
  fbSetStatus("✉️ 送出中，請稍候…（可能需要一點時間，請勿重複按）","");
  SFX.equip();
  var ctrl=(typeof AbortController!=="undefined")?new AbortController():null;
  /* sendm8 回應有時超過 20 秒：逾時設 45 秒，不要太早判定失敗；
     送出期間按鈕停用（fbSending）防重複送出 */
  var timer=ctrl?setTimeout(function(){ctrl.abort();},45000):null;
  fetch(FB_ENDPOINT,{
    method:"POST",
    headers:{"Content-Type":"application/json","Accept":"application/json"},
    body:JSON.stringify(fbPayload(f)),
    signal:ctrl?ctrl.signal:undefined
  }).then(function(r){
    return r.json().catch(function(){return {};}).then(function(data){
      if(!r.ok||data.ok!==true)
        throw new Error("send failed");
      return data;
    });
  }).then(function(){
    fbSending=false;
    if(timer)clearTimeout(timer);
    $("fbText").value="";fbDraft.text="";
    btn.textContent="✉️ 送出回饋";
    fbSetStatus("✅ 已送出，謝謝回饋！","ok");
    SFX.pickup();
    fbSync();
  }).catch(function(){
    /* 送出失敗：文字保留不清空，可直接再按一次重試，
       不開新分頁、不用手動複製，也不假裝已送出。 */
    fbSending=false;
    if(timer)clearTimeout(timer);
    btn.textContent="✉️ 送出回饋";
    fbSetStatus("❌ 送出失敗，你寫的文字已保留，請檢查網路後再按一次「送出回饋」重試。","err");
    SFX.deny();
    fbSync();
  });
}
/* ===== 地圖與傳送門（比照原神：點圖示→下方卡片→傳送） ===== */
var mapSelZone=null;
function anyMenuOpen(){return G.shopOpen||G.settingsOpen||G.growOpen||G.bagOpen||G.mapOpen||fbOpen;}
/* ===== 桌機滑鼠鎖定視角（Pointer Lock，類原神）=====
   遊戲中點畫面鎖定滑鼠，移動滑鼠直接轉視角不用按住；
   開任何介面自動解除，關閉後不自動重鎖（瀏覽器限制），
   玩家再點畫面即可。Esc 由瀏覽器解除，拖曳轉視角保留。 */
var mouseLockEnabled=true,mouseLocked=false,mouseLockHintShown=false;
function lockUiOpen(){
  return anyMenuOpen()||!!npcDialogNpc||
    (typeof selectOpen!=="undefined"&&(selectOpen||nicknameOpen));
}
function exitMouseLock(){
  if(document.pointerLockElement&&document.exitPointerLock)
    document.exitPointerLock();
}
function tryMouseLock(){
  if(!mouseLockEnabled||!G.playing||G.over||lockUiOpen())return;
  if(document.pointerLockElement)return;
  var el=renderer.domElement;
  if(!el.requestPointerLock)return;
  try{
    var p=el.requestPointerLock({unadjustedMovement:true});
    if(p&&p.catch)p.catch(function(){
      try{var q=el.requestPointerLock();if(q&&q.catch)q.catch(function(){});}catch(e){}
    });
  }catch(e){
    try{var r=el.requestPointerLock();if(r&&r.catch)r.catch(function(){});}catch(e2){}
  }
}
document.addEventListener("pointerlockchange",function(){
  mouseLocked=!!document.pointerLockElement;
  if(mouseLocked&&lockUiOpen()){exitMouseLock();return;}
  if(mouseLocked&&!mouseLockHintShown){
    mouseLockHintShown=true;
    toast("🖱️ 滑鼠已鎖定：移動滑鼠轉視角，Esc 解除");
  }
});
document.addEventListener("pointerlockerror",function(){mouseLocked=false;});
function refreshMouseLockUI(){
  var bar=$("mouseLockBar");if(!bar)return;
  Array.prototype.forEach.call(bar.children,function(b){
    var on=(b.getAttribute("data-lock")==="1")===mouseLockEnabled;
    b.classList.toggle("on",on);
    b.style.background=on?"#14532d":"transparent";
    b.style.color=on?"#fff":"#6b5518";
  });
}
function mapProject(x,z,w,h){
  var scale=Math.min(w,h)/545;
  return [w/2+x*scale,h/2+z*scale,scale];
}
function drawMap(){
  var wrap=$("mapWrap"),cv=$("mapCanvas");
  var w=wrap.clientWidth,h=wrap.clientHeight;
  if(w<10||h<10)return;
  var dpr=Math.min(window.devicePixelRatio||1,2);
  cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
  var g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);
  function P(x,z){var q=mapProject(x,z,w,h);return [q[0],q[1]];}
  var scale=mapProject(0,0,w,h)[2];
  var SERIF="'Noto Serif TC','Songti TC',serif";
  /* ---- 羊皮紙底：暖色漸層＋紙紋斑點＋暗角＋雙線邊框 ---- */
  var grad=g.createRadialGradient(w/2,h/2,Math.min(w,h)*0.15,w/2,h/2,Math.max(w,h)*0.75);
  grad.addColorStop(0,"#f3e5c3");grad.addColorStop(0.72,"#e9d6ab");grad.addColorStop(1,"#d9c08d");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(var si=0;si<420;si++){
    var sx=hashRand(si*3.7)*w,sy=hashRand(si*7.9+1)*h;
    g.fillStyle="rgba(146,110,58,"+(0.04+hashRand(si*5.1)*0.07)+")";
    g.beginPath();g.arc(sx,sy,0.6+hashRand(si*9.3)*1.7,0,TAU);g.fill();
  }
  /* 不規則島嶼輪廓（諧波擾動的平滑閉合曲線，不是正圓） */
  function blobPath(cx,cy,r,seed,irr){
    var pts=[],n=42;
    for(var i=0;i<n;i++){
      var a=i/n*TAU;
      var rr=r*(1+irr*Math.sin(a*3+seed)+irr*0.6*Math.sin(a*5+seed*2.1)
                +irr*0.35*Math.sin(a*8+seed*4.3));
      pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);
    }
    g.beginPath();
    var mx=(pts[n-1][0]+pts[0][0])/2,my=(pts[n-1][1]+pts[0][1])/2;
    g.moveTo(mx,my);
    for(var j=0;j<n;j++){
      var p0=pts[j],p1=pts[(j+1)%n];
      g.quadraticCurveTo(p0[0],p0[1],(p0[0]+p1[0])/2,(p0[1]+p1[1])/2);
    }
    g.closePath();
  }
  var c0=P(0,0);
  /* 海面淡淡波紋（島外） */
  g.strokeStyle="rgba(122,140,110,.35)";g.lineWidth=1.2;
  for(var wi=0;wi<26;wi++){
    var wa=hashRand(wi*4.9)*TAU,wd=(272+hashRand(wi*6.3)*46)*scale;
    var wx=c0[0]+Math.cos(wa)*wd,wy=c0[1]+Math.sin(wa)*wd;
    g.beginPath();g.arc(wx,wy,7+hashRand(wi*8.1)*8,Math.PI*1.08,Math.PI*1.72);g.stroke();
  }
  blobPath(c0[0],c0[1],WORLD_R*scale,1.2,0.045);
  g.fillStyle="#f0dfb4";g.fill();
  g.save();
  blobPath(c0[0],c0[1],WORLD_R*scale,1.2,0.045);
  g.clip();
  /* ---- 區域地形色塊：多個羽化色斑疊出自然邊界，不畫圓框 ---- */
  var ZONE_TINT={plain:"150,190,95",forest:"82,138,82",lake:"138,196,158",
    snow:"224,233,247",volcano:"182,112,76",ruins:"203,179,131"};
  ZONES.forEach(function(zn,zi){
    var tint=ZONE_TINT[zn.id]||"180,170,120";
    for(var bi=0;bi<5;bi++){
      var ba=hashRand(zi*17+bi*3.3)*TAU,bd=(bi===0?0:zn.r*0.42*hashRand(zi*23+bi*5.7));
      var q=P(zn.x+Math.cos(ba)*bd,zn.z+Math.sin(ba)*bd);
      var br=zn.r*scale*(bi===0?0.92:0.55+hashRand(zi*29+bi*7.1)*0.3);
      var rg=g.createRadialGradient(q[0],q[1],br*0.08,q[0],q[1],br);
      rg.addColorStop(0,"rgba("+tint+",.78)");
      rg.addColorStop(0.68,"rgba("+tint+",.42)");
      rg.addColorStop(1,"rgba("+tint+",0)");
      g.fillStyle=rg;
      g.beginPath();g.arc(q[0],q[1],br,0,TAU);g.fill();
    }
  });
  /* 星湖：不規則湖形＋岸線 */
  var lp=P(LAKE.x,LAKE.z);
  blobPath(lp[0],lp[1],LAKE.r*scale,4.4,0.10);
  g.fillStyle="rgba(127,184,204,.92)";g.fill();
  g.strokeStyle="rgba(91,147,168,.85)";g.lineWidth=1.6;g.stroke();
  blobPath(lp[0]-3,lp[1]-3,LAKE.r*scale*0.62,4.4,0.10);
  g.fillStyle="rgba(190,226,240,.5)";g.fill();
  /* ---- 地形小圖示：松林／雪山／火山／遺跡石柱／環島山脈 ---- */
  function pine(x,y,sz,col){
    g.fillStyle=col;
    g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.55,y+sz*0.45);g.lineTo(x+sz*0.55,y+sz*0.45);
    g.closePath();g.fill();
    g.fillRect(x-sz*0.09,y+sz*0.45,sz*0.18,sz*0.34);
  }
  function peak(x,y,sz,col,snow){
    g.fillStyle=col;
    g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.85,y+sz*0.6);g.lineTo(x+sz*0.85,y+sz*0.6);
    g.closePath();g.fill();
    if(snow){
      g.fillStyle="rgba(255,253,246,.92)";
      g.beginPath();g.moveTo(x,y-sz);g.lineTo(x-sz*0.3,y-sz*0.28);g.lineTo(x-sz*0.08,y-sz*0.42);
      g.lineTo(x+sz*0.12,y-sz*0.3);g.lineTo(x+sz*0.3,y-sz*0.28);g.closePath();g.fill();
    }
  }
  var glyph=clamp(scale*8,5,10);
  for(var fi=0;fi<30;fi++){   /* 翠影森林松樹 */
    var fa=hashRand(fi*3.9)*TAU,fd=Math.sqrt(hashRand(fi*6.7))*68;
    var fq=P(-140+Math.cos(fa)*fd,-80+Math.sin(fa)*fd);
    pine(fq[0],fq[1],glyph*(0.75+hashRand(fi*9.1)*0.55),"rgba(46,96,58,.82)");
  }
  for(var ni=0;ni<11;ni++){   /* 霜雪高原雪峰 */
    var na=hashRand(ni*4.3+2)*TAU,nd=18+Math.sqrt(hashRand(ni*7.7))*58;
    var nq=P(30+Math.cos(na)*nd,-190+Math.sin(na)*nd*0.8);
    peak(nq[0],nq[1],glyph*(1.05+hashRand(ni*5.9)*0.7),"rgba(148,164,196,.85)",true);
  }
  for(var mi=0;mi<20;mi++){   /* 環島邊緣山脈 */
    var ma=mi/20*TAU+hashRand(mi*3.1)*0.16;
    var mq=P(Math.cos(ma)*232,Math.sin(ma)*232);
    peak(mq[0],mq[1],glyph*(1.15+hashRand(mi*6.1)*0.6),"rgba(150,124,88,.62)",hashRand(mi*8.3)>0.55);
  }
  var vq=P(182,112);          /* 熔火巨龍的火山錐 */
  peak(vq[0],vq[1],glyph*2.1,"rgba(128,74,52,.9)",false);
  g.fillStyle="#e86a2a";g.beginPath();g.arc(vq[0],vq[1]-glyph*1.72,glyph*0.34,0,TAU);g.fill();
  for(var ri=0;ri<7;ri++){    /* 古代遺跡石柱 */
    var ra=hashRand(ri*5.3+4)*TAU,rd=12+Math.sqrt(hashRand(ri*8.9))*46;
    var rq=P(135+Math.cos(ra)*rd,-110+Math.sin(ra)*rd*0.85);
    g.fillStyle="rgba(146,118,78,.88)";
    g.fillRect(rq[0]-glyph*0.22,rq[1]-glyph*0.75,glyph*0.44,glyph*1.35);
    g.fillRect(rq[0]-glyph*0.36,rq[1]-glyph*0.95,glyph*0.72,glyph*0.24);
  }
  /* ---- 放射道路：平滑細線 ---- */
  if(typeof ROAD_LINES!=="undefined"){
    g.lineCap="round";g.lineJoin="round";
    ROAD_LINES.forEach(function(line){
      var pts=line.map(function(pt){return P(pt[0],pt[1]);});
      [ [3.4,"rgba(255,250,232,.72)"],[1.6,"rgba(156,116,66,.88)"] ].forEach(function(st){
        g.strokeStyle=st[1];g.lineWidth=st[0];
        g.beginPath();g.moveTo(pts[0][0],pts[0][1]);
        for(var i=1;i<pts.length-1;i++){
          var mx2=(pts[i][0]+pts[i+1][0])/2,my2=(pts[i][1]+pts[i+1][1])/2;
          g.quadraticCurveTo(pts[i][0],pts[i][1],mx2,my2);
        }
        g.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
        g.stroke();
      });
    });
  }
  g.restore();
  /* 島嶼岸線 */
  blobPath(c0[0],c0[1],WORLD_R*scale,1.2,0.045);
  g.strokeStyle="rgba(122,90,40,.72)";g.lineWidth=2;g.stroke();
  blobPath(c0[0],c0[1],(WORLD_R+7)*scale,1.2,0.045);
  g.strokeStyle="rgba(122,90,40,.30)";g.lineWidth=1.2;g.stroke();
  /* ---- 風鈴村安全區虛線圈＋房屋小圖示 ---- */
  var vp=P(26,20);
  g.fillStyle="rgba(46,125,107,.08)";
  g.beginPath();g.arc(vp[0],vp[1],VILLAGE_R*scale,0,TAU);g.fill();
  g.strokeStyle="rgba(46,125,107,.85)";g.lineWidth=1.6;g.setLineDash([5,4]);
  g.beginPath();g.arc(vp[0],vp[1],VILLAGE_R*scale,0,TAU);g.stroke();
  g.setLineDash([]);
  function house(x,y,sz,roof){
    g.fillStyle="#fff6e0";g.fillRect(x-sz*0.5,y-sz*0.12,sz,sz*0.72);
    g.strokeStyle="rgba(107,68,35,.8)";g.lineWidth=1;g.strokeRect(x-sz*0.5,y-sz*0.12,sz,sz*0.72);
    g.fillStyle=roof;
    g.beginPath();g.moveTo(x-sz*0.66,y-sz*0.12);g.lineTo(x,y-sz*0.78);g.lineTo(x+sz*0.66,y-sz*0.12);
    g.closePath();g.fill();
  }
  house(vp[0]-8,vp[1]+1,11,"#b5502e");
  house(vp[0]+5,vp[1]-4,13,"#2e7d7b");
  house(vp[0]+9,vp[1]+7,9,"#c46a2e");
  /* ---- 區域名稱（每區只出現一次：小圖示＋襯線名） ---- */
  var LABEL_OFF={plain:[-46,-34],forest:[0,-40],lake:[6,-52],
    snow:[0,-14],volcano:[0,-46],ruins:[0,-42]};
  g.textAlign="center";
  ZONES.forEach(function(zn){
    var off=LABEL_OFF[zn.id]||[0,-36];
    var q=P(zn.x,zn.z);
    var lx=q[0]+off[0]*scale,ly=q[1]+off[1]*scale;
    var fs=clamp(scale*16,14,21);
    g.font=fs*0.78+"px sans-serif";
    g.fillText(zn.icon,lx,ly-fs*0.95);
    g.font="900 "+fs+"px "+SERIF;
    try{g.letterSpacing="3px";}catch(e){}
    g.lineWidth=4;g.strokeStyle="rgba(247,236,210,.92)";
    g.strokeText(zn.name,lx,ly);
    g.fillStyle="#43331c";g.fillText(zn.name,lx,ly);
    try{g.letterSpacing="0px";}catch(e){}
  });
  /* 風之神像：小徽章＋小字（與村莊標籤錯開） */
  var sp=P(0,-9);
  g.fillStyle="#0d9488";g.beginPath();g.arc(sp[0],sp[1],5.5,0,TAU);g.fill();
  g.strokeStyle="#fff8e7";g.lineWidth=1.6;g.stroke();
  g.fillStyle="#fff";
  g.fillRect(sp[0]-1.1,sp[1]-3.4,2.2,6.8);
  g.fillRect(sp[0]-3.4,sp[1]-1.1,6.8,2.2);
  g.font="700 11.5px "+SERIF;
  g.lineWidth=3.5;g.strokeStyle="rgba(247,236,210,.94)";
  g.strokeText("風之神像",sp[0]-4,sp[1]-11);
  g.fillStyle="#065f46";g.fillText("風之神像",sp[0]-4,sp[1]-11);
  g.font="900 12.5px "+SERIF;
  g.strokeText("風鈴村",vp[0]+2,vp[1]+VILLAGE_R*scale+15);
  g.fillStyle="#6b4423";g.fillText("風鈴村",vp[0]+2,vp[1]+VILLAGE_R*scale+15);
  /* 玩家箭頭＋暱稱 */
  var pp=P(G.px,G.pz);
  g.fillStyle="rgba(37,99,235,.18)";
  g.beginPath();g.arc(pp[0],pp[1],13,0,TAU);g.fill();
  g.save();g.translate(pp[0],pp[1]);
  g.rotate(Math.atan2(Math.sin(G.face),-Math.cos(G.face)));
  g.fillStyle="#2563eb";
  g.beginPath();g.moveTo(0,-10);g.lineTo(6.5,7.5);g.lineTo(0,3.8);g.lineTo(-6.5,7.5);g.closePath();g.fill();
  g.strokeStyle="#fff8e7";g.lineWidth=1.8;g.stroke();
  g.restore();
  g.font="900 11.5px "+SERIF;
  g.lineWidth=3.5;g.strokeStyle="rgba(247,236,210,.94)";
  g.strokeText(sanitizeNickname(G.nickname),pp[0],pp[1]-17);
  g.fillStyle="#1e40af";g.fillText(sanitizeNickname(G.nickname),pp[0],pp[1]-17);
  /* 羅盤 */
  var nx=w-34,ny=36;
  g.strokeStyle="rgba(122,90,40,.65)";g.lineWidth=1.3;
  g.beginPath();g.arc(nx,ny,17,0,TAU);g.stroke();
  g.fillStyle="#7a5a28";
  g.beginPath();g.moveTo(nx,ny-14);g.lineTo(nx+4.5,ny+3);g.lineTo(nx,ny);g.lineTo(nx-4.5,ny+3);
  g.closePath();g.fill();
  g.font="900 12px "+SERIF;g.fillText("N",nx,ny+29);
  /* 羊皮紙雙線邊框 */
  g.strokeStyle="rgba(122,90,40,.55)";g.lineWidth=1.6;g.strokeRect(5.5,5.5,w-11,h-11);
  g.strokeStyle="rgba(122,90,40,.32)";g.lineWidth=1;g.strokeRect(10.5,10.5,w-21,h-21);
  /* 傳送門小徽章按鈕定位（選中才有細光環，見 CSS） */
  PORTALS.forEach(function(pt){
    var btn=$("mapPortal-"+pt.zoneId);if(!btn)return;
    var q=P(pt.x,pt.z);
    btn.style.left=q[0]+"px";btn.style.top=q[1]+"px";
    btn.classList.toggle("sel",mapSelZone===pt.zoneId);
  });
}
function selectMapPortal(zoneId){
  mapSelZone=zoneId;
  var zn=zoneById(zoneId);
  $("mapCardIcon").textContent=zn.icon;
  $("mapCardIcon").style.background=portalOf(zoneId).css+"33";
  $("mapCardName").textContent="🌀 "+zn.name+"傳送門";
  var here=G.zoneId===zoneId;
  $("mapCardDesc").textContent=zn.desc+"｜怪物強度 ×"+zn.power+
    (zn.power===1?"（最弱，適合新手）":zn.power>=2.5?"（非常強，小心！）":"")+
    "｜🛡️ 傳送門周圍是安全區，沒有精英／Boss"+
    (here?"｜你目前就在這個區域":"");
  $("mapEmpty").style.display="none";
  $("mapCard").classList.add("show");
  drawMap();
  SFX.equip();
}
function openMap(){
  if(G.mapOpen)return;
  exitMouseLock();
  if(!G.playing){toast("開始冒險後才能使用地圖傳送");return;}
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  G.mapOpen=true;
  keys={};joy.active=false;joy.x=0;joy.y=0;
  $("joyKnob").style.transform="translate(-50%,-50%)";
  $("map").classList.add("open");
  document.body.classList.add("map-open");
  drawMap();
  audio();SFX.equip();
}
function closeMap(){
  if(!G.mapOpen)return;
  G.mapOpen=false;
  $("map").classList.remove("open");
  document.body.classList.remove("map-open");
  updateHUD();
}
function toggleMap(){if(G.mapOpen)closeMap();else openMap();}
function teleportTo(zoneId){
  var pt=portalOf(zoneId),zn=zoneById(zoneId);
  closeMap();
  G.px=pt.dx;G.pz=pt.dz;G.py=groundH(pt.dx,pt.dz);
  G.vy=0;G.vx=0;G.vz=0;G.dashT=0;G.gliding=false;hero.glider.visible=false;
  G.face=Math.PI;G.camYaw=G.face+Math.PI;
  G.invuln=Math.max(G.invuln,1.5);
  /* 安全圈：抵達時若有精英／Boss 在附近，先把牠們送回各自領地 */
  clearSafeArrival((pt.x+pt.dx)/2,(pt.z+pt.dz)/2);
  camera.position.set(G.px+Math.sin(G.camYaw)*G.camDist,G.py+4,
    G.pz+Math.cos(G.camYaw)*G.camDist);
  var isNew=!G.zonesVisited[zn.id];
  G.zoneId=zn.id;
  $("zoneName").textContent="📍 "+zn.icon+" "+zn.name;
  if(isNew){G.zonesVisited[zn.id]=true;if(zn.id!=="plain")questEvent("zone");}
  burst(new THREE.Vector3(G.px,G.py+1.4,G.pz),pt.color,56,3.4,0.9,0.4,4.5);
  ringFx(new THREE.Vector3(G.px,G.py,G.pz),pt.color,4.5,0.9,G.py+0.15);
  SFX.chest();SFX.pickup();
  showRegionBanner(zn);
  toast("🌀 傳送到【"+zn.name+"】— "+zn.desc+"（傳送門周圍是安全區）");
  updateHUD();saveGame();
}
/* 靠近提示（snackbar）快捷鍵文字：觸控裝置顯示「點此…」，鍵盤顯示按鍵徽章 */
function snackHintHtml(key,touchText,keyText){
  var coarse=window.matchMedia&&window.matchMedia("(pointer:coarse)").matches;
  return coarse?touchText:"<kbd>"+key+"</kbd>"+keyText;
}
/* 靠近傳送門提示＋門體動畫 */
var portalNearId=null;
function updatePortals(dt){
  var near=null,nd=1e9;
  (window.__portals||[]).forEach(function(p){
    p.ring.rotation.z+=dt*1.6;
    var pulse=0.5+Math.sin(G.time*2.8+p.x)*0.5;
    p.disc.material.opacity=0.22+pulse*0.18;
    p.pillar.material.opacity=0.09+pulse*0.09;
    p.gring.material.opacity=0.6+pulse*0.35;
    p.crys.forEach(function(cry,i){
      cry.rotation.y+=dt*2.2;
      cry.position.y=5.05+Math.sin(G.time*2.4+i*2.1+p.x)*0.12;
    });
    var d=Math.hypot(G.px-p.x,G.pz-p.z);
    if(d<nd){nd=d;near=p;}
    if(G.playing&&d<42&&Math.random()<dt*7)
      burst(new THREE.Vector3(p.x+rand(-1.6,1.6),p.gy+rand(0.3,3.6),p.z+rand(-0.6,0.6)),
        p.color,1,0.35,1.0,0.3,2.2);
  });
  var prompt=$("portalPrompt");
  if(G.playing&&near&&nd<7.5&&!anyMenuOpen()){
    if(portalNearId!==near.zoneId){
      portalNearId=near.zoneId;
      var zn=zoneById(near.zoneId);
      $("portalPromptText").textContent="🌀 "+zn.name+"傳送門";
      $("portalPromptHint").innerHTML=snackHintHtml("M","點此開地圖傳送","開地圖傳送");
    }
    prompt.classList.add("show");
  }else{
    portalNearId=null;
    prompt.classList.remove("show");
  }
}
function openSettings(){
  if(G.settingsOpen)return;
  exitMouseLock();
  if(G.mapOpen)closeMap();
  if(G.shopOpen)closeShop();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  G.settingsOpen=true;
  keys={};joy.active=false;joy.x=0;joy.y=0;
  $("joyKnob").style.transform="translate(-50%,-50%)";
  renderSettings();
  $("settings").classList.add("open");
  document.body.classList.add("settings-open");
  audio();SFX.equip();
}
function closeSettings(){
  closeFeedback();
  if(!G.settingsOpen)return;
  G.settingsOpen=false;
  $("settings").classList.remove("open");
  document.body.classList.remove("settings-open");
  updateHUD();
}
function toggleSettings(){if(G.settingsOpen)closeSettings();else openSettings();}
var shopMsgTimer=null,growMsgTimer=null,bagMsgTimer=null;
function shopMsg(msg){
  var el=$("shopMsg");
  el.textContent=msg||"";
  el.classList.toggle("show",!!msg);
  clearTimeout(shopMsgTimer);
  if(msg)shopMsgTimer=setTimeout(function(){el.classList.remove("show");},2600);
}
function growMsg(msg){
  var el=$("growMsg");
  el.textContent=msg||"";
  el.classList.toggle("show",!!msg);
  clearTimeout(growMsgTimer);
  if(msg)growMsgTimer=setTimeout(function(){el.classList.remove("show");},2600);
}
function bagMsg(msg){
  var el=$("bagMsg");
  el.textContent=msg||"";
  el.classList.toggle("show",!!msg);
  clearTimeout(bagMsgTimer);
  if(msg)bagMsgTimer=setTimeout(function(){el.classList.remove("show");},2600);
}
/* 養成／裝備操作可能從商店、養成或背包介面觸發，訊息同步到三個介面 */
function uiMsg(msg){shopMsg(msg);growMsg(msg);bagMsg(msg);}
/* 獨立背包介面：只從 HUD 入口／快捷鍵開啟，與商店、養成不連動 */
function openBag(){
  if(G.bagOpen)return;
  exitMouseLock();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.growOpen)closeGrow(false);
  G.bagOpen=true;
  keys={};joy.active=false;joy.x=0;joy.y=0;
  $("joyKnob").style.transform="translate(-50%,-50%)";
  bagMsg("");
  renderBag();
  $("bagList").scrollTop=0;
  $("bag").classList.add("open");
  document.body.classList.add("bag-open");
  audio();SFX.equip();
}
function closeBag(){
  if(!G.bagOpen)return;
  G.bagOpen=false;
  $("bag").classList.remove("open");
  document.body.classList.remove("bag-open");
  updateHUD();
}
function toggleBag(){if(G.bagOpen)closeBag();else openBag();}
function openShop(){
  if(G.shopOpen)return;
  exitMouseLock();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  G.shopOpen=true;
  keys={};joy.active=false;joy.x=0;joy.y=0;
  $("joyKnob").style.transform="translate(-50%,-50%)";
  shopMsg("");
  renderShop();
  $("shopList").scrollTop=0;
  $("shop").classList.add("open");
  document.body.classList.add("shop-open");
  audio();SFX.equip();
}
function closeShop(){
  if(!G.shopOpen)return;
  G.shopOpen=false;
  $("shop").classList.remove("open");
  document.body.classList.remove("shop-open");
  updateHUD();
}
function toggleShop(){if(G.shopOpen)closeShop();else openShop();}
/* 獨立武器養成介面：只從 HUD 入口開啟，與商店不連動 */
function openGrow(itemId){
  exitMouseLock();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.bagOpen)closeBag();
  if(itemId&&INV.owned[itemId])growSelId=itemId;
  else if(!growSelId||!INV.owned[growSelId])
    growSelId=INV.equip.weapon;
  G.growOpen=true;
  keys={};joy.active=false;joy.x=0;joy.y=0;
  $("joyKnob").style.transform="translate(-50%,-50%)";
  growMsg("");
  renderGrow();
  $("growList").scrollTop=0;
  $("growMain").scrollTop=0;
  $("grow").classList.add("open");
  document.body.classList.add("grow-open");
  audio();SFX.equip();
}
function closeGrow(){
  if(!G.growOpen)return;
  G.growOpen=false;
  $("grow").classList.remove("open");
  document.body.classList.remove("grow-open");
  updateHUD();
}
function toggleGrow(){
  if(G.growOpen){closeGrow();return;}
  openGrow(INV.equip.weapon);
}
function buyItem(item){
  if(!canAfford(item)){SFX.deny();shopMsg("金幣或星石不足，打怪、開寶箱、完成委託再來買！");return;}
  var p=priceOf(item);
  if(p){G.coins-=(p.coins||0);G.gems-=(p.gems||0);}
  SFX.buy();
  if(item.slot==="potion"){
    INV.potions[item.id]++;
    shopMsg("買了「"+item.name+"」，現在有 "+INV.potions[item.id]+" 瓶。");
  }else{
    INV.owned[item.id]=true;
    INV.equip[item.slot]=item.id;   /* 購買後直接裝備，立刻看到效果 */
    recalcStats();applyEquipmentVisuals();
    shopMsg("買了「"+item.name+"」並已裝備！"+
      (item.slot==="weapon"?"普攻、戰技與大招已切換為"+ELEM[item.elem].name+"屬性。":""));
  }
  updateHUD();renderShop();saveGame();
}
/* ===== 武器養成操作（強化／突破／精煉／買同名／買精鍛礦） ===== */
function afterGrow(item){
  recalcStats();
  if(INV.equip.weapon===item.id){applyEquipmentVisuals();}
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function enhanceWeapon(item,times){
  var g=growOf(item),done=0;
  while(done<times&&g.lv<lvCapOf(g)){
    var c=enhanceCost(g.lv);
    if(INV.mats.ore<c.ore||G.coins<c.coins)break;
    INV.mats.ore-=c.ore;G.coins-=c.coins;g.lv++;done++;
  }
  if(!done){
    SFX.deny();
    uiMsg(g.lv>=WEAPON_MAX_LV?"已滿級 Lv.30"
      :g.lv>=lvCapOf(g)?"已達上限，先突破"
      :"材料不足");
    return;
  }
  SFX.buy();growFlashPending=true;
  uiMsg(item.name+"　Lv."+g.lv+"・基礎攻擊力 "+weaponAtk(item));
  afterGrow(item);
}
function breakthroughWeapon(item){
  var g=growOf(item),bc=breakthroughCost(item);
  if(!bc){SFX.deny();uiMsg("已突破 ★★");return;}
  var needLv=g.stars===0?10:20;
  var lackCore=Object.keys(bc.cores).filter(function(e){
    return (INV.mats.cores[e]||0)<bc.cores[e];});
  if(g.lv<needLv){SFX.deny();uiMsg("需 Lv."+needLv);return;}
  if(lackCore.length){SFX.deny();
    uiMsg("突破核不足");return;}
  if(G.coins<bc.coins){SFX.deny();uiMsg("金幣不足");return;}
  Object.keys(bc.cores).forEach(function(e){INV.mats.cores[e]-=bc.cores[e];});
  G.coins-=bc.coins;g.stars++;
  SFX.levelup();growFlashPending=true;
  uiMsg(item.name+"　突破 "+starText(g)+"・基礎攻擊力 "+weaponAtk(item)+
    (g.stars>=2?"・✨發光":""));
  afterGrow(item);
}
function refineWeapon(item){
  var g=growOf(item);
  if(g.rank>=5){SFX.deny();uiMsg("已精煉 R5");return;}
  if((INV.dup[item.id]||0)<=0){SFX.deny();
    uiMsg("同名武器不足");return;}
  INV.dup[item.id]--;g.rank++;
  SFX.levelup();growFlashPending=true;
  uiMsg(item.name+"　精煉 R"+g.rank+"・被動提升 "+refineBonusPct(item)+"%");
  afterGrow(item);
}
function buyDup(item){
  var p=dupPrice(item);
  if(!canAffordPrice(p)){SFX.deny();uiMsg("金幣或星石不足，買不了同名武器。");return;}
  G.coins-=(p.coins||0);G.gems-=(p.gems||0);
  SFX.buy();
  uiMsg(grantDup(item));
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function buyOre(item,n){
  var cost=ORE_PRICE*n;
  if(G.coins<cost){SFX.deny();uiMsg("金幣不足，精鍛礦一個金幣 "+ORE_PRICE+"。");return;}
  G.coins-=cost;INV.mats.ore+=n;
  SFX.buy();
  uiMsg("⛏️ 精鍛礦 "+INV.mats.ore);
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function equipItem(item){
  INV.equip[item.slot]=item.id;
  recalcStats();applyEquipmentVisuals();SFX.equip();
  uiMsg("已裝備「"+item.name+"」。"+
    (item.slot==="weapon"?"戰技變成「"+ELEM[item.elem].skill.name+"」，大招「"+ELEM[item.elem].ult.name+"」。":""));
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function unequipItem(item){
  if(item.slot==="weapon")INV.equip.weapon="w_dual";
  else if(item.slot==="armor")INV.equip.armor="a_navy";
  else INV.equip.acc=null;
  recalcStats();applyEquipmentVisuals();SFX.equip();
  uiMsg("已卸下「"+item.name+"」。");
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function usePotion(id){
  var item=itemById(id);
  if(!item||INV.potions[id]<=0){SFX.deny();return false;}
  if(!G.playing||G.over){
    if(G.shopOpen)shopMsg("開始冒險後才能使用藥水。");
    else if(G.bagOpen)bagMsg("開始冒險後才能使用藥水。");
    else toast("開始冒險後才能使用藥水");
    return false;
  }
  if(item.heal&&G.hp>=G.maxHp){
    if(G.shopOpen)shopMsg("生命已滿，先不用喝。");else if(G.bagOpen)bagMsg("生命已滿，先不用喝。");else toast("生命已滿");
    SFX.deny();return false;
  }
  if(item.energyP&&G.energy>=100){
    if(G.shopOpen)shopMsg("大招能量已滿！");else if(G.bagOpen)bagMsg("大招能量已滿！");else toast("大招能量已滿");
    SFX.deny();return false;
  }
  INV.potions[id]--;
  SFX.potion();
  var pos=new THREE.Vector3(G.px,G.py+1.2,G.pz);
  if(item.heal){
    var healed=healPlayer(G.maxHp*item.heal,false);
    elemBurst(pos,"light",22,2.2,0.8,0.38,3.2);
    toast("喝下"+item.name+"，回復 "+Math.round(healed)+" 生命");
  }else if(item.energyP){
    G.energy=clamp(G.energy+item.energyP,0,100);
    elemBurst(pos,"thunder",22,2.2,0.8,0.38,3.2);
    toast("喝下能量藥劑，大招能量 "+Math.floor(G.energy)+" / 100");
  }else if(item.buff){
    G.atkBuffT=20;
    elemBurst(pos,"fire",26,2.4,0.9,0.4,3.4);
    toast("力量藥劑！20 秒內攻擊力 +30%");
  }
  updateHUD();
  if(G.shopOpen)renderShop();
  if(G.bagOpen)renderBag();
  saveGame();
  return true;
}
function useQuickPotion(){
  if(anyMenuOpen())return;
  if(INV.potions.p_heal>0)usePotion("p_heal");
  else if(INV.potions.p_heal2>0)usePotion("p_heal2");
  else{SFX.deny();toast("回復藥水用完了，去商店買吧（右上角商店）");}
}
