/* 《蒼嵐物語》js/ui/bag.js — 背包：已擁有裝備、藥水、材料總覽（與商店/養成不連動）。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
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
    if(item.id!=="w_wind"&&item.id!=="a_navy")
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
