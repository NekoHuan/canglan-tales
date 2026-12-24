/* 《蒼嵐物語》js/ui/shop.js — 裝備商店：分類列表（靜態縮圖）、詳情欄、買/裝備/卸下。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* ---------- 商店介面 ---------- */
var shopTab="weapon";
function priceOf(item){return item.price||null;}
function canAfford(item){
  var p=priceOf(item);if(!p)return true;
  return (p.coins||0)<=G.coins&&(p.gems||0)<=G.gems;
}
/* 同名武器（精煉材料）價格：與本體同價；初始疾風雙短劍用星石買 */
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
var WTYPE_NAME={daggers:"雙短劍",greatsword:"雙手大劍",spear:"長槍",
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
    if(item.id!=="w_wind"&&item.id!=="a_navy")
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
    var wg2=WEAPON_GROW[item.id];
    skill='<div class="dSkill">⚔️ 普攻 '+cfg.stages.length+' 段專屬連擊<br>'+
      '✨ 戰技「'+cfg.skill.name+'」<br>💥 大招「'+cfg.ult.name+'」<br>'+
      '🔮 被動「'+wg2.refineName+'」戰技與大招傷害 +'+refineBonusPct(item)+'%・'+refineSpecText(item)+'</div>';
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

