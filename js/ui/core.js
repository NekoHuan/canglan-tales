/* 《蒼嵐物語》js/ui/core.js — 介面核心：元素克制、背包資料 INV、養成數值、狀態效果、裝備外觀/HUD 技能鈕更新。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* 《蒼嵐物語》js/ui.js — 介面層：商店/背包/養成/設定/地圖/回饋/滑鼠鎖定（資料在 data.js）。
   依賴：core/state/data。對外：UI_API（檔尾）、anyMenuOpen、weaponMatch。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 裝備與商店系統 =================
   武器決定屬性：普攻五段、元素戰技、大招的名稱／顏色／狀態效果
   全部跟著武器走。火=燃燒、風=聚怪龍捲＋移速、冰=減速凍結、
   雷=連鎖閃電＋麻痺、光=命中治癒。初始武器為風・疾風雙短劍。 */
var idleGlowColor=0x1f8fa8;
/* ===== 元素克制系統（8 元素） =====
   火克草/冰、水克火/岩、草克水/岩、雷克水/風、冰克草/雷、
   風克草、岩克雷/冰/風；光特殊治癒型，對所有 ×1.0、無被克。
   玩家克制怪物：玩家傷害 ×1.5、怪物打玩家 ×0.8；
   玩家被克制：玩家傷害 ×0.7、怪物打玩家 ×1.3；同屬性 ×1.0。
   八把武器各一屬性（風/火/冰/雷/水/草/岩/光）。 */
/* 單一攻擊屬性 vs 防禦屬性 → 倍率與種類 */
function elemMatchOne(atkElem,defElem){
  if(!atkElem||!defElem||atkElem===defElem||atkElem==="light"||defElem==="light")
    return {mul:1,kind:"even"};
  var c=COUNTER[atkElem];
  if(!c)return {mul:1,kind:"even"};
  if(c.strong.indexOf(defElem)>=0)return {mul:CFG.counter.strong,kind:"strong"};
  if(c.weak.indexOf(defElem)>=0)return {mul:CFG.counter.weak,kind:"weak"};
  return {mul:1,kind:"even"};
}
/* 目前武器屬性 vs 怪物屬性 */
function weaponMatch(defElem){
  return elemMatchOne(weaponElem(),defElem);
}
/* 新存檔初始背包：只留初始疾風雙短劍＋深藍騎士斗篷、
   少量藥水與精鍛礦；其餘武器/裝備靠 Boss 必掉、精英/寶箱
   掉落與鐵匠鋪鍛造取得。既有存檔由 applySave 逐欄位覆蓋保留，
   不會被這份初始表清掉。 */
function initialInventory(){
  var grow={},dup={},cores={};
  ITEMS.forEach(function(it){
    if(it.slot==="weapon"){grow[it.id]={lv:1,stars:0,rank:1};dup[it.id]=0;}
  });
  ELEM_ORDER.forEach(function(e){cores[e]=0;});
  return {owned:{w_wind:true,a_navy:true},
    equip:{weapon:"w_wind",armor:"a_navy",acc:null},
    potions:{p_heal:3,p_heal2:0,p_energy:1,p_power:0},
    grow:grow,dup:dup,mats:{ore:10,cores:cores}};
}
var INV=initialInventory();
function itemById(id){for(var i=0;i<ITEMS.length;i++)if(ITEMS[i].id===id)return ITEMS[i];return null;}
function curWeapon(){return itemById(INV.equip.weapon);}
function weaponElem(){var w=curWeapon();return w?w.elem:"wind";}
function stageElem(stage){return ELEM[weaponElem()].stageElems[stage];}
/* ===== 武器養成系統（比照原神制度的原創簡化版） =====
   強化：精鍛礦＋金幣升 Lv.1→30，每級攻擊力提升（各武器成長率不同）。
   突破：Lv.10／Lv.20 需突破升 ★1／★2 才能繼續升級，消耗對應元素突破核
         ＋金幣；每次突破攻擊 ×1.18，★2 起武器外觀明顯發光（原神突破
         2 星外觀變化的對應做法），★1 也微微變亮。
   精煉：消耗同名武器升 R1→R5，強化該武器專屬被動——戰技／大招傷害
         與狀態效果（燃燒、連鎖、治癒、護盾、控制時間）同步提升。
   材料來源：精鍛礦＝打怪/寶箱掉落、雜貨商店可買；突破核＝精英怪/Boss
   依屬性掉落（另有機率掉隨機屬性核，雷/光核也拿得到）。
   裝備取得（原神式，無抽卡）：鐵匠鋪鍛造、Boss 必掉對應元素武器、
   精英小機率掉裝備、寶箱掉裝備/材料；重複武器＝同名精煉材料。 */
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
  cores[item.elem]=n;
  return {cores:cores,coins:coins};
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
/* 精煉專屬小效果：每把武器一個（風聚怪拉力、火燃燒、冰控制時間、
   雷連鎖/麻痺、水/光回血、草綁住、岩護盾），依精煉階縮放。
   refineSpecMul(elem)：該元素專屬效果倍率（非目前武器元素回 1）。
   refineSpecText(item)：養成/商店文案（目前階數的專屬加成）。 */
function refineRankOf(item){return item?growOf(item).rank:1;}
function refineSpecMul(elem){
  var w=curWeapon();
  if(!w||w.elem!==elem)return 1;
  var wg=WEAPON_GROW[w.id];
  return wg&&wg.refineSpecPer?1+wg.refineSpecPer*refineRankOf(w)/100:1;
}
function refineSpecPct(item){
  var wg=WEAPON_GROW[item.id];
  return wg&&wg.refineSpecPer?wg.refineSpecPer*refineRankOf(item):0;
}
function refineSpecText(item){
  var wg=WEAPON_GROW[item.id];
  if(!wg||!wg.refineSpec)return "";
  return wg.refineSpec+" +"+refineSpecPct(item)+"%";
}
/* 突破後外觀發光：★0 微光、★1 變亮、★2 明顯發光 */
function idleGlowIntensity(){
  var w=curWeapon();
  if(!w)return 0.10;
  var s=growOf(w).stars;
  return s>=2?0.42:(s===1?0.24:0.10);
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
/* 裝備發放（鍛造/掉落共用）：新裝備入背包；重複武器轉同名精煉材料；
   重複防具/飾品轉精鍛礦。回傳提示文字供 toast/訊息列。 */
function grantEquipment(item){
  if(item.slot==="weapon"&&INV.owned[item.id])return grantDup(item);
  if(INV.owned[item.id])
    return "「"+item.name+"」已擁有，轉化"+grantOre(5);
  INV.owned[item.id]=true;
  return "獲得「"+item.name+"」";
}
function weaponByElem(elem){
  for(var i=0;i<ITEMS.length;i++)
    if(ITEMS[i].slot==="weapon"&&ITEMS[i].elem===elem)return ITEMS[i];
  return null;
}
/* 隨機裝備掉落：半數對應元素武器，半數防具/飾品 */
function grantRandomEquipment(elem){
  if(elem&&Math.random()<0.5){
    var w=weaponByElem(elem);if(w)return grantEquipment(w);
  }
  var pool=ITEMS.filter(function(it){
    return it.slot==="armor"||it.slot==="acc";});
  return grantEquipment(pool[randi(0,pool.length-1)]);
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
  return Math.round((G.atk+weaponAtk(w))*(G.atkBuffT>0?1.3:1)*charAffinityMul());
}
function critChance(base){return base+(G.critBonus||0);}
/* 裝備加成重算：生命上限 = 1200 + (等級-1)*160 + 防具；換裝只補差額、不重複計算 */
function recalcStats(){
  var w=curWeapon(),a=itemById(INV.equip.armor),
      c=INV.equip.acc?itemById(INV.equip.acc):null;
  G.critBonus=(w&&w.crit||0)+(c&&c.crit||0)+charPassive("crit");
  G.defPct=(a?a.def||0:0)+(w?w.def||0:0);
  G.speedMul=1+(w&&w.speed||0)+(c&&c.speed||0)+charPassive("speed");
  G.energyMul=1+(w&&w.energy||0)+(c&&c.energy||0)+charPassive("energy");
  var newMax=Math.round((1200+(G.level-1)*160+(a?a.hp||0:0))*(1+charPassive("hp")));
  if(newMax>G.maxHp)G.hp+=newMax-G.maxHp;
  G.maxHp=newMax;
  if(G.hp>G.maxHp)G.hp=G.maxHp;
  if(G.playing&&!G.over&&G.hp<1)G.hp=1;
}
function healPlayer(amount,silent){
  if(!G.playing||G.over||G.hp>=G.maxHp)return 0;
  amount=amount*(1+charPassive("heal"));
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
function applyStatus(e,elem,power,source){
  if(!e||e.dead)return false;
  /* 元素附著 ICD（原神標準）：同一攻擊來源對同一敵人附著後，
     2.5 秒內或未滿 3 次命中不再附著，連點不能無限續狀態。 */
  var icdKey=(source||elem)+":"+elem,now=(typeof G!=="undefined"&&G.time)||0;
  if(!e._icd)e._icd={};
  var rec=e._icd[icdKey];
  if(rec&&now-rec.t<CFG.icd.seconds&&rec.hits<CFG.icd.hits){
    rec.hits++;return false;
  }
  e._icd[icdKey]={t:now,hits:0};
  /* 精英/Boss 免疫硬控（凍結/麻痺/綁住只轉減速＋削霸體），
     控制窗口只來自破勢，不能被狀態連鎖鎖死。 */
  var hardImmune=!!(e.boss||e.elite);
  var resist=e.def.boss?0.35:(e.elite?0.4:1);
  /* 精煉被動：戰技/大招（power>=2）的狀態效果同步提升 */
  var rm=power>=2?refineMul():1,durMul=1+(rm-1)*0.4;
  var spec=refineSpecMul(elem);   /* 精煉專屬小效果（全段數生效） */
  if(elem==="fire"){
    var strong=true;
    e.burnT=Math.max(e.burnT,(power>=3?3:power===2?2.4:1.6)*(strong?1.4:1)*durMul);
    e.burnDps=Math.max(e.burnDps,
      totalAtk()*(power>=3?0.34:power===2?0.30:0.17)*(strong?1.35:1)*rm*spec);
    if(e.burnTick<=0)e.burnTick=0.5;
  }else if(elem==="ice"){
    e.slowT=Math.max(e.slowT,2.4*durMul*spec);
    if(power>=2&&!hardImmune){
      var fz=(power>=3?1.7:1.15)*durMul*spec;
      if(fz>e.freezeT){e.freezeT=fz;statusText(e,"凍結！","ice");SFX.freeze();}
    }else if(power>=2&&hardImmune&&e.eb){
      e.eb.poise=Math.max(0,e.eb.poise-power*6);e.eb.poiseIdleT=0;
    }
  }else if(elem==="thunder"){
    if(power>=2||Math.random()<0.45)
      chainLightning(e,totalAtk()*(power>=3?0.65:power===2?0.55:0.45)*rm,(power>=2?3:2)+(weaponElem()==="thunder"?Math.floor(refineRankOf(curWeapon())/2):0));
    if(power>=2&&!hardImmune){
      var st=(power>=3?0.9:0.55)*durMul*spec;
      if(st>e.stunT){e.stunT=st;statusText(e,"麻痺！","thunder");}
    }else if(power>=2&&hardImmune){
      e.slowT=Math.max(e.slowT,1.2*durMul);
      if(e.eb){e.eb.poise=Math.max(0,e.eb.poise-power*6);e.eb.poiseIdleT=0;}
    }
  }else if(elem==="light"){
    healPlayer(G.maxHp*(power>=3?0.02:power===2?0.012:0.005)*rm*spec,true);
  }else if(elem==="water"){
    /* 水：命中回血，強力招式還會把敵人沖退（擊退在傷害結算處理） */
    healPlayer(G.maxHp*(power>=3?0.018:power===2?0.01:0.004)*rm*spec,true);
    if(power>=2)e.slowT=Math.max(e.slowT,1.6*durMul);
  }else if(elem==="grass"){
    /* 草：藤蔓綁住——不能移動（Boss/精英抵抗較強） */
    if(hardImmune){
      e.slowT=Math.max(e.slowT,(power>=3?1.8:1.2)*durMul*spec);
      if(e.eb){e.eb.poise=Math.max(0,e.eb.poise-power*6);e.eb.poiseIdleT=0;}
    }else{
      var rt=(power>=3?2.2:power===2?1.6:0.9)*durMul*spec;
      if(rt>e.rootT){e.rootT=rt;statusText(e,"綁住！","grass");}
    }
  }else if(elem==="rock"){
    /* 岩：破防（受傷 +25%）＋玩家累積護盾 */
    if(power>=1){
      if(e.armorBreakT<=0)statusText(e,"破防！","rock");
      e.armorBreakT=Math.max(e.armorBreakT,(power>=3?6:4)*durMul);
    }
    G.shield=Math.min(G.maxHp*0.15*spec,G.shield+G.maxHp*(power>=3?0.05:power===2?0.035:0.02)*rm*spec);
    G.shieldT=6;
  }
  return true;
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
  if(w&&w.vis){hero.setWeaponVisual(w.vis,w.wtype||"daggers");idleGlowColor=w.vis.glow;hero._glow=null;
    setGlow(idleGlowColor,idleGlowIntensity());}
  if(a&&a.vis)hero.setCloakVisual(a.vis);
  hero.setAccessoryVisual(INV.equip.acc);
  updateSkillButtons();
}
function updateSkillButtons(){
  var cfg=ELEM[weaponElem()],se=ELEM[cfg.skillElem],ue=ELEM[cfg.ultElem];
  var bs=$("btnSkill"),bu=$("btnUlt");
  bs.style.removeProperty("background");bu.style.removeProperty("background");
  /* 技能鈕統一半透明白灰底＋白色圖示（原神式）；元素色只極淡留在大招能量環 */
  bu.style.setProperty("--elemColor",ue.css+"8c");
  bs.style.setProperty("--skillGlow","rgba(255,255,255,.55)");
  bu.style.setProperty("--ultGlow","rgba(255,255,255,.6)");
  $("skillIcon").innerHTML=ELEM_ICON[cfg.skillElem];
  $("skillIcon").setAttribute("fill","#fff");
  $("ultIcon").innerHTML=ELEM_ICON[cfg.ultElem];
  $("ultIcon").setAttribute("fill","#fff");
  bs.setAttribute("aria-label","戰技");
  bu.setAttribute("aria-label","大招");
}
