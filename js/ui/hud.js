/* 《蒼嵐物語》js/ui/hud.js — 介面外殼：各面板開關、訊息浮條、購買/養成/換裝操作、UI_API。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
function openSettings(){
  if(G.settingsOpen)return;
  exitMouseLock();
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(G.mapOpen)closeMap();
  if(G.shopOpen)closeShop();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  if(G.boardOpen)closeBoard();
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
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.growOpen)closeGrow(false);
  if(G.boardOpen)closeBoard();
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
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  if(G.boardOpen)closeBoard();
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
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.bagOpen)closeBag();
  if(G.boardOpen)closeBoard();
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
  if(!canAfford(item)){SFX.deny();shopMsg("金幣或星石不足");return;}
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
  if(!canAffordPrice(p)){SFX.deny();uiMsg("金幣或星石不足");return;}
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
  uiMsg("已裝備「"+item.name+"」。");
  updateHUD();if(G.shopOpen)renderShop();if(G.growOpen)renderGrow();if(G.bagOpen)renderBag();
  saveGame();
}
function unequipItem(item){
  if(item.slot==="weapon")INV.equip.weapon="w_wind";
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
  else{SFX.deny();toast("回復藥水用完了");}
}

/* ===== UI 對外 API ===== */
var UI_API={openShop:openShop,closeShop:closeShop,anyMenuOpen:anyMenuOpen,weaponMatch:weaponMatch,openBag:openBag,openGrow:openGrow,openSettings:openSettings,openMap:openMap,openBoard:function(t){return openBoard(t);},closeBoard:function(){return closeBoard();}};
