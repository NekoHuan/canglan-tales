/* 《蒼嵐物語》js/ui/forge.js — 鐵匠鋪鍛造（原神式裝備取得，無抽卡）：
   精鍛礦＋元素核＋金幣鍛造 8 把武器與防具/飾品；
   重複鍛造武器得同名（精煉材料），防具/飾品已擁有不可重複鍛造。
   全屏奶油風（css/style.css 鐵匠鋪段）；開關在 hud.js。 */
var forgeTab="weapon",forgeSelId=null;
/* 防具/飾品無元素，鍛造核依品項指定（與外觀色系對應） */
var FORGE_CORE_ELEM={a_navy:"wind",a_green:"grass",a_red:"fire",
  a_white:"ice",a_star:"light",acc_bow:"grass",acc_bell:"light",
  acc_feather:"wind",acc_star:"thunder",acc_moon:"light"};
function forgeCost(item){
  var tier={common:0,rare:1,epic:2,legend:3}[item.rarity]||0;
  var elem=item.elem||FORGE_CORE_ELEM[item.id]||"wind";
  return {ore:[6,10,16,24][tier],coins:[120,260,520,900][tier],
    cores:{},elem:elem,coreN:[1,1,2,3][tier]};
}
function forgeCostCores(item){
  var c=forgeCost(item),cores={};cores[c.elem]=c.coreN;return cores;
}
function canForge(item){
  if(item.slot!=="weapon"&&INV.owned[item.id])return false;
  var c=forgeCost(item);
  return INV.mats.ore>=c.ore&&G.coins>=c.coins&&
    (INV.mats.cores[c.elem]||0)>=c.coreN;
}
function forgeCostHtml(item){
  var c=forgeCost(item);
  function chip(label,have,need){
    return '<span class="price'+(have<need?" lack":"")+'">'+label+" "+have+" / "+need+"</span>";
  }
  return chip("⛏️精鍛礦",INV.mats.ore,c.ore)+" "+
    chip(ELEM_EMOJI[c.elem]+CORE_NAME[c.elem],INV.mats.cores[c.elem]||0,c.coreN)+" "+
    chip("金幣",G.coins,c.coins);
}
function forgeItem(item){
  if(item.slot!=="weapon"&&INV.owned[item.id]){
    SFX.deny();forgeMsg("「"+item.name+"」已擁有");return;
  }
  if(!canForge(item)){SFX.deny();forgeMsg("材料不足");return;}
  var c=forgeCost(item);
  INV.mats.ore-=c.ore;G.coins-=c.coins;INV.mats.cores[c.elem]-=c.coreN;
  var got=grantEquipment(item);
  SFX.buy();
  forgeMsg("🔨 鍛造完成："+got);
  updateHUD();renderForge();saveGame();
}
function forgeFootHtml(item){
  var owned=!!INV.owned[item.id];
  if(item.slot!=="weapon"&&owned)
    return '<div class="footMeta"><span class="own"><span class="ownTick">✓</span>已擁有</span></div>';
  var label=owned?"再鍛造一把（同名）":"鍛造";
  var lack=!canForge(item);
  return '<div class="footMeta">'+forgeCostHtml(item)+'</div>'+
    '<div class="footActions"><button type="button" class="buyBtn" data-act="forge" data-id="'+
    item.id+'"'+(lack?" disabled":"")+'>'+(lack?"材料不足":label)+'</button></div>';
}
function renderForge(){
  $("forgeCoins").textContent=G.coins;
  $("forgeGems").textContent=G.gems;
  $("forgeOre").textContent=INV.mats.ore;
  $("forgeBar").innerHTML=equipSummaryHtml();
  var tabs=$("forgeTabs").children;
  for(var i=0;i<tabs.length;i++)
    tabs[i].classList.toggle("on",tabs[i].getAttribute("data-ftab")===forgeTab);
  var list=ITEMS.filter(function(it){return it.slot===forgeTab;});
  var sel=null;
  list.forEach(function(it){if(it.id===forgeSelId)sel=it;});
  if(!sel){
    list.forEach(function(it){
      if(INV.equip[it.slot]===it.id)sel=it;
    });
    if(!sel)sel=list[0]||null;
    forgeSelId=sel?sel.id:null;
  }
  var listEl=$("forgeList"),keepTop=listEl.scrollTop;
  listEl.innerHTML=list.map(function(it){return itemCard(it,forgeSelId);}).join("");
  listEl.scrollTop=keepTop;
  renderDetail(sel,"forgeDetailScroll","forgeDetailFoot",forgeFootHtml);
}
