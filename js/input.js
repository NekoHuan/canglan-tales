/* 《蒼嵐物語》js/input.js — 輸入層：鍵鼠/觸控/搖桿；靈敏度在 config CFG.camera。依賴：combat/ui。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 輸入 ================= */
var keys={},joy={x:0,y:0,active:false,id:null};
addEventListener("keydown",function(e){
  if(typeof nicknameOpen!=="undefined"&&nicknameOpen){
    if(e.code==="Escape"){e.preventDefault();closeNickname();}
    return; /* 暱稱輸入中：Enter 由表單送出，不觸發遊戲快捷鍵 */
  }
  if(typeof selectOpen!=="undefined"&&selectOpen){
    if(e.code==="ArrowLeft"){e.preventDefault();switchCharacterTo(selectIdx-1);}
    else if(e.code==="ArrowRight"){e.preventDefault();switchCharacterTo(selectIdx+1);}
    else if(e.code==="Enter"&&!e.repeat){e.preventDefault();openNickname();}
    else if(e.code==="Escape"){e.preventDefault();closeCharacterSelect(true);}
    return;
  }
  var tag=e.target&&e.target.tagName;
  if(tag==="INPUT"||tag==="TEXTAREA"){if(e.code!=="Escape")return;} /* 打字時不觸發遊戲快捷鍵 */
  if(typeof npcDialogNpc!=="undefined"&&npcDialogNpc){
    /* 對話中：數字鍵選選項（與選項上提示一致）、Esc/F 離開，其餘快捷鍵不穿透 */
    if(e.code==="Escape"||(e.code==="KeyF"&&!e.repeat)){e.preventDefault();closeNpcDialog();}
    else{
      var dm=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
      if(dm&&!e.repeat){
        var btns=document.querySelectorAll("#npcOptions .npcOptBtn");
        var b=btns[Number(dm[1])-1];
        if(b){e.preventDefault();b.click();}
      }
    }
    return;
  }
  if(e.code.indexOf("Arrow")===0)e.preventDefault(); /* 方向鍵轉視角，不捲動頁面 */
  if(e.code==="F9"&&!e.repeat){e.preventDefault();
    if(typeof setPerfMeter==="function")setPerfMeter(!perfMeterOn);return;}
  if(e.code==="KeyM"&&!e.repeat){toggleMap();return;}
  if(e.code==="KeyB"&&!e.repeat){toggleShop();return;}
  if(e.code==="KeyH"&&!e.repeat){toggleForge();return;}
  if((e.code==="KeyI"||e.code==="Tab")&&!e.repeat){e.preventDefault();toggleBag();return;}
  if(e.code==="KeyG"&&!e.repeat){toggleGrow();return;}
  if(e.code==="KeyP"&&!e.repeat){toggleSettings();return;}
  if(e.code==="KeyL"&&!e.repeat){toggleBoard();return;}
  if(e.code==="Escape"&&anyMenuOpen()){closeShop();closeForge();closeSettings();closeGrow(false);closeBag();closeMap();closeBoard();if(typeof closeNpcDialog==="function")closeNpcDialog();return;}
  if(e.code==="KeyF"&&!e.repeat&&npcDialogNpc){closeNpcDialog();return;}
  if(anyMenuOpen())return;
  keys[e.code]=true;
  if(e.code==="Space"){e.preventDefault();if(e.repeat)return; /* 按住連發不重複跳/滑翔切換 */
    if(G.playing)doJump();else startButtonAction();}
  if(e.code==="KeyJ"&&!e.repeat){doAttack();holdAttack.active=true;holdAttack.source="key";}
  if(e.code==="KeyE"&&!e.repeat)doSkill();
  if(e.code==="KeyQ"&&!e.repeat)doUlt();
  if(e.code==="KeyR"&&!e.repeat)useQuickPotion();
  if(e.code==="KeyF"&&!e.repeat){
    if(typeof claimBossFlowerNear==="function"&&claimBossFlowerNear()){}
    else if(npcDialogNpc)closeNpcDialog();
    else if(npcNear)talkToNpc(npcNear);
    else prayAtStatue();
  }
  if(e.code==="Escape"&&npcDialogNpc)closeNpcDialog();
  if((e.code==="ShiftLeft"||e.code==="ShiftRight")&&!e.repeat)doDash(); /* 按住 Shift 疾跑，連發不連續衝刺瞬移 */
  if(e.code==="Enter"&&!G.playing)startButtonAction();
});
addEventListener("keyup",function(e){keys[e.code]=false;if(e.code==="KeyJ"&&holdAttack.source==="key"){holdAttack.active=false;holdAttack.source=null;}});
/* 輸入重置：開/關任何介面都清掉殘留按鍵、搖桿、按住攻擊與蓄力。
   關閉時另 blur 焦點，避免 WASD 被已關閉介面的輸入框/滑桿/按鈕吃掉，
   造成角色看似不能活動。 */
function clearAllInput(){keys={};joy.active=false;joy.id=null;joy.x=0;joy.y=0;
  var k=$("joyKnob");if(k)k.style.transform="translate(-50%,-50%)";
  if(typeof holdAttack!=="undefined"){
    holdAttack.active=false;holdAttack.source=null;
    holdAttack.pendingSince=0;holdAttack.pendingMoved=0;
  }
  if(typeof btnPress!=="undefined")btnPress=null;
  if(typeof cancelCharge==="function")cancelCharge();
}
function resumeGameInput(){
  clearAllInput();
  var a=document.activeElement;
  if(a&&a!==document.body&&a.blur)a.blur();
}
addEventListener("blur",clearAllInput);
document.addEventListener("visibilitychange",function(){if(document.hidden)clearAllInput();});
function bindBtn(id,fn){
  var el=$(id);
  el.addEventListener("pointerdown",function(e){e.preventDefault();e.stopPropagation();audio();fn();});
}
(function(){
  var btn=$("btnAtk");
  btn.addEventListener("pointerdown",function(e){
    e.preventDefault();e.stopPropagation();audio();
    try{btn.setPointerCapture(e.pointerId);}catch(err){}
    if(e.pointerType==="mouse"){
      doAttack();
      holdAttack.active=true;holdAttack.source="btn";
    }else{
      btnPress={id:e.pointerId,t:performance.now(),charging:false};
    }
  });
  function endBtn(e){
    if(e.pointerType==="mouse"){
      if(holdAttack.source==="btn"){holdAttack.active=false;holdAttack.source=null;}
      return;
    }
    if(!btnPress||e.pointerId!==btnPress.id)return;
    var wasCharging=btnPress.charging;
    btnPress=null;
    if(wasCharging)releaseCharge();
    else doAttack();   /* 點按＝普攻連招 */
  }
  btn.addEventListener("pointerup",endBtn);
  btn.addEventListener("pointercancel",function(e){
    if(e.pointerType==="mouse"){
      if(holdAttack.source==="btn"){holdAttack.active=false;holdAttack.source=null;}
      return;
    }
    if(btnPress&&e.pointerId===btnPress.id){
      if(btnPress.charging)cancelCharge();
      btnPress=null;
    }
  });
  btn.addEventListener("contextmenu",function(e){e.preventDefault();});
})();
bindBtn("btnSkill",doSkill);
bindBtn("btnUlt",doUlt);
bindBtn("btnJump",doJump);
bindBtn("btnDash",doDash);
bindBtn("btnShop",function(){toggleShop();});
bindBtn("btnForge",function(){toggleForge();});
bindBtn("btnBag",function(){toggleBag();});
bindBtn("btnGrow",function(){toggleGrow();});
bindBtn("btnSettings",function(){toggleSettings();});
bindBtn("btnMap",function(){toggleMap();});
bindBtn("portalPrompt",function(){openMap();});
$("minimap").addEventListener("pointerdown",function(e){
  e.preventDefault();e.stopPropagation();audio();toggleMap();
});
$("mapClose").addEventListener("click",function(){closeMap();SFX.equip();});
$("map").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("map"))closeMap();
});
$("btnTeleport").addEventListener("click",function(){
  if(mapSelZone)teleportTo(mapSelZone);
});
/* 點地圖其他處關閉錨點彈窗（原神流程）；點錨點/彈窗本身不關 */
$("mapWrap").addEventListener("pointerdown",function(e){
  if(e.target.closest&&e.target.closest(".mapPortal,#mapPop"))return;
  /* 點錨點附近也算選中（用按鈕實際畫面中心距離，旋轉舞台也準） */
  var best=null,bd=46;
  PORTALS.forEach(function(pt){
    var b=$("mapPortal-"+pt.zoneId);if(!b)return;
    var r=b.getBoundingClientRect();
    var d=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));
    if(d<bd){bd=d;best=pt.zoneId;}
  });
  if(best)selectMapPortal(best);else deselectMapPortal();
});
/* 建立地圖上的傳送門按鈕 */
PORTALS.forEach(function(pt){
  var zn=zoneById(pt.zoneId);
  var btn=document.createElement("button");
  btn.className="mapPortal";btn.id="mapPortal-"+pt.zoneId;
  btn.setAttribute("aria-label","選擇"+zn.name+"傳送門");
  btn.innerHTML='<span class="mpBadge" style="background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),transparent 55%),'+pt.css+'">🌀</span>';
  btn.addEventListener("click",function(){selectMapPortal(pt.zoneId);});
  $("mapWrap").appendChild(btn);
});
addEventListener("resize",function(){if(G.mapOpen)drawMap();});
bindBtn("btnPotion",function(){useQuickPotion();});
bindBtn("statuePrompt",function(){prayAtStatue();});
bindBtn("npcPrompt",function(){if(npcNear)talkToNpc(npcNear);});
$("shopClose").addEventListener("click",function(){closeShop();SFX.equip();});
$("forgeClose").addEventListener("click",function(){closeForge();SFX.equip();});
$("forge").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("forge"))closeForge();
});
$("forgeTabs").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-ftab]"):null;
  var t=btn&&btn.getAttribute("data-ftab");
  if(t){forgeTab=t;forgeSelId=null;forgeMsg("");renderForge();$("forgeList").scrollTop=0;SFX.equip();}
});
$("shop").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("shop"))closeShop();
});
$("bagClose").addEventListener("click",function(){closeBag();SFX.equip();});
$("bag").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("bag"))closeBag();
});
$("bagTabs").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-btab]"):null;
  var t=btn&&btn.getAttribute("data-btab");
  if(t){bagTab=t;bagSelId=null;bagMsg("");renderBag();$("bagList").scrollTop=0;SFX.equip();}
});
$("growClose").addEventListener("click",function(){closeGrow(false);SFX.equip();});
$("grow").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("grow"))closeGrow(false);
});
$("settingsClose").addEventListener("click",function(){closeSettings();SFX.equip();});
$("settings").addEventListener("pointerdown",function(e){
  e.stopPropagation();
  if(e.target===$("settings"))closeSettings();
});
$("settingsNav").addEventListener("click",function(e){
  var t=e.target.getAttribute&&e.target.getAttribute("data-set");
  if(t){settingsTab=t;renderSettings();SFX.equip();}
});
$("shopTabs").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-tab]"):null;
  var t=btn&&btn.getAttribute("data-tab");
  if(t){shopTab=t;shopSelId=null;shopMsg("");renderShop();$("shopList").scrollTop=0;SFX.equip();}
});
/* 商店清單拖曳捲動（SHOP-DRAG-SCROLL-START）
   為什麼不用瀏覽器原生捲動：強制橫式時整個舞台被 rotate(90deg)，
   清單的捲動軸在手機螢幕上其實是橫向，但 touch-action:pan-y 宣告的是
   螢幕直向，iOS WebView 對旋轉容器的原生捲動手勢判定不可靠——
   往下滑得動、滑回來卻常被吃掉（邊界 overscroll 還會鏈到外層）。
   改法：touch-action:none 讓 pointermove 一律送達，自己把螢幕位移用
   stageDelta()（搖桿同一套換算）轉成舞台座標來捲，強制橫式與
   一般橫式方向都正確；放手帶慣性，拖曳過就不觸發購買按鈕的 click。 */
var shopDragSuppressClickAt=0;
function attachDragScroll(list,onSuppress,axis){
  if(!list||list.__dragScrollBound)return;
  list.__dragScrollBound=true;
  axis=axis||"y";
  var suppressAt=0;
  var pid=null,startX=0,startY=0,startTop=0,startLeft=0,dragging=false;
  var samples=[],momRaf=0,momV=0,momLast=0;
  function stopMomentum(){if(momRaf)cancelAnimationFrame(momRaf);momRaf=0;momV=0;}
  function maxTop(){return axis==="x"?Math.max(0,list.scrollWidth-list.clientWidth):Math.max(0,list.scrollHeight-list.clientHeight);}
  function scrollPos(){return axis==="x"?list.scrollLeft:list.scrollTop;}
  function setScrollPos(v){if(axis==="x")list.scrollLeft=v;else list.scrollTop=v;}
  function momentumStep(now){
    momRaf=0;
    var dt=Math.min(50,now-momLast);momLast=now;
    if(dt>0){
      setScrollPos(scrollPos()+momV*dt);
      momV*=Math.exp(-dt/190);
      if((scrollPos()<=0&&momV<0)||(scrollPos()>=maxTop()&&momV>0))momV=0;
    }
    if(Math.abs(momV)>0.02)momRaf=requestAnimationFrame(momentumStep);
    else momV=0;
  }
  function startMomentum(v){
    stopMomentum();
    momV=Math.max(-2.6,Math.min(2.6,v));
    if(Math.abs(momV)<=0.05){momV=0;return;}
    momLast=performance.now();
    momRaf=requestAnimationFrame(momentumStep);
  }
  list.addEventListener("pointerdown",function(e){
    if(e.isPrimary===false)return;
    if(e.pointerType==="mouse"&&e.button!==0)return;
    /* 桌機拖原生捲軸時不接管（offsetX 是清單本地座標，旋轉也正確） */
    if(e.target&&e.target.closest&&e.target.closest("input,textarea,select"))return;
    if(e.pointerType==="mouse"&&e.target===list&&axis==="y"&&e.offsetX>list.clientWidth)return;
    if(e.pointerType==="mouse"&&e.target===list&&axis==="x"&&e.offsetY>list.clientHeight)return;
    e.stopPropagation();
    stopMomentum();
    pid=e.pointerId;startX=e.clientX;startY=e.clientY;
    startTop=list.scrollTop;startLeft=list.scrollLeft;dragging=false;
    samples=[{t:performance.now(),top:scrollPos()}];
  });
  list.addEventListener("pointermove",function(e){
    if(pid===null||e.pointerId!==pid)return;
    var sd=stageDelta(e.clientX-startX,e.clientY-startY);
    if(!dragging){
      if(Math.hypot(sd.x,sd.y)<7)return;   /* 還沒超過門檻：當作點擊，不攔 */
      dragging=true;
      list.classList.add("dragging");
      try{list.setPointerCapture(pid);}catch(err){}
    }
    e.preventDefault();
    if(axis==="x")list.scrollLeft=startLeft-sd.x;else list.scrollTop=startTop-sd.y;
    var now=performance.now();
    samples.push({t:now,top:scrollPos()});
    while(samples.length>2&&now-samples[0].t>120)samples.shift();
  });
  function endDrag(e,withMomentum){
    if(pid===null||e.pointerId!==pid)return;
    var wasDragging=dragging;
    pid=null;dragging=false;
    list.classList.remove("dragging");
    if(!wasDragging)return;
    suppressAt=Date.now();   /* 這次放手產生的 click 不算點擊 */
    if(onSuppress)onSuppress();
    if(!withMomentum)return;
    var now=performance.now(),first=samples[0],last=samples[samples.length-1];
    /* 放手前手指已停住就不給慣性，避免清單自己亂跑 */
    if(last&&now-last.t<80&&first&&last.t>first.t)
      startMomentum((last.top-first.top)/(last.t-first.t));
  }
  list.addEventListener("pointerup",function(e){endDrag(e,true);});
  list.addEventListener("pointercancel",function(e){endDrag(e,false);});
  /* 滑鼠滾輪仍走原生捲動；滾輪介入時取消慣性避免互相打架 */
  list.addEventListener("wheel",function(e){
    stopMomentum();
    if(axis==="x"&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){
      e.preventDefault();
      list.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1);
    }
  },{passive:false});
  /* 拖曳後的 click 在捕獲階段就吞掉，購買／裝備按鈕不會誤觸 */
  list.addEventListener("click",function(e){
    if(Date.now()-suppressAt<400){
      e.preventDefault();e.stopPropagation();
    }
  },true);
}
attachDragScroll($("shopList"),function(){shopDragSuppressClickAt=Date.now();});
attachDragScroll($("forgeList"),function(){shopDragSuppressClickAt=Date.now();});
attachDragScroll($("forgeTabs"),null,"x");
attachDragScroll($("forgeDetailScroll"),null);
attachDragScroll($("shopTabs"),null,"x");
attachDragScroll($("detailScroll"),null);
attachDragScroll($("settingsMain"),null);
attachDragScroll($("settingsNav"),null);
attachDragScroll($("growList"),null,"x");
attachDragScroll($("bagList"),function(){shopDragSuppressClickAt=Date.now();});
attachDragScroll($("bagTabs"),null,"x");
attachDragScroll($("bagDetailScroll"),null);
attachDragScroll($("boardContent"),null);
attachDragScroll($("boardTabs"),null,"x");
attachDragScroll($("charInfo"),null);
attachDragScroll($("charRail"),null,"x");
/* 委託左右欄是 renderBoard 動態重建：每次渲染後綁定（__dragScrollBound 防重複） */
function bindBoardScroll(){
  var ql=document.querySelector(".questList"),qd=document.querySelector(".questDetail");
  if(ql)attachDragScroll(ql,null);
  if(qd)attachDragScroll(qd,null);
  document.querySelectorAll(".growPanel").forEach(function(el){attachDragScroll(el,null);});
}
/* SHOP-DRAG-SCROLL-END */
function shopActionClick(e){
  var btn=e.target.closest?e.target.closest("button[data-act]"):null;
  if(!btn||btn.disabled)return true;
  var act=btn.getAttribute("data-act");
  /* 功能分開：商店只買、背包裝備/卸下/使用、鍛造只鍛造、養成只強化/突破/精煉 */
  var allowed=G.shopOpen?["buy","buymat"]:G.bagOpen?["equip","unequip","use"]:
    G.forgeOpen?["forge"]:G.growOpen?["enhance","enhance10","quickfill","enhancePlan","breakthrough","refine"]:[];
  if(allowed.indexOf(act)<0)return true;
  if(act==="buymat"){var m=shopMatById(btn.getAttribute("data-id"));
    if(m)buyShopMat(m);return true;}
  var item=itemById(btn.getAttribute("data-id"));
  if(!item)return true;
  if(act==="buy")buyItem(item);
  else if(act==="equip")equipItem(item);
  else if(act==="unequip")unequipItem(item);
  else if(act==="use")usePotion(item.id);
  else if(act==="quickfill"){growFilled=true;growResult=null;renderGrow();SFX.equip();}
  else if(act==="enhancePlan")enhanceWeapon(item,Number(btn.getAttribute("data-times"))||1);
  else if(act==="enhance")enhanceWeapon(item,1);
  else if(act==="enhance10")enhanceWeapon(item,10);
  else if(act==="breakthrough")breakthroughWeapon(item);
  else if(act==="refine")refineWeapon(item);
  else if(act==="forge")forgeItem(item);
  return true;
}
$("shopList").addEventListener("click",function(e){
  if(Date.now()-shopDragSuppressClickAt<400)return;
  if(e.target.closest&&e.target.closest("button[data-act]")){shopActionClick(e);return;}
  var card=e.target.closest?e.target.closest(".item[data-id]"):null;
  if(card&&card.getAttribute("data-id")!==shopSelId){
    shopSelId=card.getAttribute("data-id");
    renderShop();SFX.equip();
  }
});
$("detailFoot").addEventListener("click",shopActionClick);
$("forgeList").addEventListener("click",function(e){
  if(Date.now()-shopDragSuppressClickAt<400)return;
  if(e.target.closest&&e.target.closest("button[data-act]")){shopActionClick(e);return;}
  var card=e.target.closest?e.target.closest(".item[data-id]"):null;
  if(card&&card.getAttribute("data-id")!==forgeSelId){
    forgeSelId=card.getAttribute("data-id");
    renderForge();SFX.equip();
  }
});
$("forgeDetailFoot").addEventListener("click",shopActionClick);
$("bagList").addEventListener("click",function(e){
  if(Date.now()-shopDragSuppressClickAt<400)return;
  if(e.target.closest&&e.target.closest("button[data-act]")){shopActionClick(e);return;}
  var mat=e.target.closest?e.target.closest(".item[data-mat-id]"):null;
  if(mat&&mat.getAttribute("data-mat-id")!==bagMatSelId){
    bagMatSelId=mat.getAttribute("data-mat-id");
    renderBag();SFX.equip();return;
  }
  var card=e.target.closest?e.target.closest(".item[data-id]"):null;
  if(card&&card.getAttribute("data-id")!==bagSelId){
    bagSelId=card.getAttribute("data-id");
    renderBag();SFX.equip();
  }
});
$("bagDetailFoot").addEventListener("click",shopActionClick);
$("growMain").addEventListener("click",function(e){
  if(e.target.closest&&e.target.closest("button[data-grow-result]")){
    growResult=null;renderGrow();return;}
  var tab=e.target.closest?e.target.closest("button[data-grow-tab]"):null;
  if(tab){growTab=tab.getAttribute("data-grow-tab");growFilled=false;growResult=null;
    renderGrow();SFX.equip();return;}
  shopActionClick(e);
});   /* 養成介面：分頁籤切換＋操作卡 */
$("growList").addEventListener("click",function(e){
  var card=e.target.closest?e.target.closest("button[data-grow-id]"):null;
  if(card&&card.getAttribute("data-grow-id")!==growSelId){
    growSelId=card.getAttribute("data-grow-id");growFilled=false;growResult=null;
    renderGrow();$("growMain").scrollTop=0;SFX.equip();
  }
});
/* 搖桿 */
(function(){
  var base=$("joyBase"),knob=$("joyKnob");
  function setKnob(dx,dy){knob.style.transform="translate(calc(-50% + "+dx+"px),calc(-50% + "+dy+"px))"}
  base.addEventListener("pointerdown",function(e){
    e.preventDefault();audio();
    joy.active=true;joy.id=e.pointerId;
    base.setPointerCapture(e.pointerId);move(e);
  });
  function move(e){
    if(!joy.active||e.pointerId!==joy.id)return;
    var r=base.getBoundingClientRect();
    var sd=stageDelta(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));
    var dx=sd.x,dy=sd.y;
    /* 行程跟著放大後的圓盤走（約盤徑 36%），推滿一樣疾跑 */
    var d=Math.hypot(dx,dy),max=Math.max(42,base.offsetWidth*0.36);
    if(d>max){dx*=max/d;dy*=max/d;}
    joy.x=dx/max;joy.y=dy/max;
    setKnob(dx,dy);
  }
  base.addEventListener("pointermove",move);
  function end(e){
    if(e.pointerId!==joy.id)return;
    joy.active=false;joy.id=null;joy.x=0;joy.y=0;setKnob(0,0);
  }
  base.addEventListener("pointerup",end);
  base.addEventListener("pointercancel",end);
})();
/* 拖曳轉視角（畫面右半部 / 滑鼠） */
(function(){
  var dragging=false,lx=0,ly=0,pid=null,moved=0,btnDown=0,lockingClick=false;
  var el=renderer.domElement;
  el.addEventListener("contextmenu",function(e){e.preventDefault();});
  el.addEventListener("pointerdown",function(e){
    audio();
    dragging=true;pid=e.pointerId;lx=e.clientX;ly=e.clientY;moved=0;
    btnDown=e.button;lockingClick=false;
    if(e.pointerType==="mouse"&&e.button===0&&mouseLockEnabled&&!mouseLocked&&
       G.playing&&!G.over&&!lockUiOpen()){
      lockingClick=true;              /* 這一下只負責鎖定，不觸發普攻 */
      tryMouseLock();
    }else if(e.pointerType==="mouse"&&G.playing&&!anyMenuOpen()){
      if(e.button===2)startCharge("mouse");            /* 右鍵按住蓄力 */
      else if(e.button===0){
        holdAttack.pendingSince=performance.now();     /* 左鍵按住連招 */
        holdAttack.pendingMoved=0;holdAttack.source="mouse";
      }
    }
  });
  /* 鎖定中：滑鼠移動直接轉視角（方向與拖曳一致：右移往右看、下移俯角變大） */
  document.addEventListener("mousemove",function(e){
    if(!mouseLocked||!G.playing||G.over||lockUiOpen())return;
    G.camYaw-=(e.movementX||0)*CFG.camera.mouseYaw;
    G.camPitch=clamp(G.camPitch+(e.movementY||0)*CFG.camera.mousePitch,0.06,1.15);
  });
  el.addEventListener("pointermove",function(e){
    if(!dragging||e.pointerId!==pid)return;
    var rawX=e.clientX-lx,rawY=e.clientY-ly;lx=e.clientX;ly=e.clientY;
    moved+=Math.abs(rawX)+Math.abs(rawY);
    if(holdAttack.pendingSince)holdAttack.pendingMoved=moved;
    var sd=stageDelta(rawX,rawY),dx=sd.x,dy=sd.y;
    G.camYaw-=dx*0.0052;
    G.camPitch=clamp(G.camPitch+dy*0.004,0.06,1.15);
  });
  function end(e){
    if(e.pointerId!==pid)return;
    dragging=false;
    if(lockingClick){lockingClick=false;btnDown=0;return;}
    if(e.pointerType==="mouse"){
      if(btnDown===2)releaseCharge();                  /* 右鍵放開施放蓄力 */
      else if(btnDown===0){
        var wasHold=holdAttack.active&&holdAttack.source==="mouse";
        if(holdAttack.source==="mouse"){holdAttack.active=false;holdAttack.source=null;}
        holdAttack.pendingSince=0;
        if(!wasHold&&moved<6&&G.playing)doAttack();    /* 滑鼠輕點攻擊 */
      }
    }
    btnDown=0;
  }
  el.addEventListener("pointerup",end);
  el.addEventListener("pointercancel",function(e){
    if(e.pointerId!==pid)return;
    dragging=false;btnDown=0;lockingClick=false;
    if(holdAttack.source==="mouse"){holdAttack.active=false;holdAttack.source=null;}
    holdAttack.pendingSince=0;
    cancelCharge();
  });
  el.addEventListener("wheel",function(e){
    if(anyMenuOpen())return;
    G.camDist=clamp(G.camDist+e.deltaY*0.01,5,15);
  },{passive:true});
})();
addEventListener("resize",applyLayout);
addEventListener("orientationchange",function(){setTimeout(applyLayout,60);setTimeout(applyLayout,320);setTimeout(applyLayout,800);});
if(window.visualViewport){
  visualViewport.addEventListener("resize",applyLayout);
  /* 縮放後平移可見區也要把舞台拉回填滿（applyLayout 內判 scale） */
  visualViewport.addEventListener("scroll",function(){
    if(visualViewport.scale>1.01)applyLayout();
  });
}
$("qAuto").addEventListener("click",function(){setQualityMode("auto");toast("畫質：自動調節");});
$("qSmooth").addEventListener("click",function(){setQualityMode("smooth");toast("畫質：流暢優先");});
$("qFine").addEventListener("click",function(){setQualityMode("fine");toast("畫質：精緻優先");});
$("perfBar").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-perf]"):null;
  if(!btn)return;
  setPerfMeter(btn.getAttribute("data-perf")==="1");SFX.equip();
});
$("camBar").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-cam]"):null;
  if(!btn)return;
  G.camDist=parseFloat(btn.getAttribute("data-cam"))||10.2;
  Array.prototype.forEach.call($("camBar").children,function(b){
    var on=b===btn;
    b.classList.toggle("on",on);
  });
  SFX.equip();
});
$("mouseLockBar").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-lock]"):null;
  if(!btn)return;
  mouseLockEnabled=btn.getAttribute("data-lock")==="1";
  if(!mouseLockEnabled)exitMouseLock();
  refreshMouseLockUI();saveGame();SFX.equip();
  toast(mouseLockEnabled?"滑鼠鎖定視角：開（點畫面鎖定）":"滑鼠鎖定視角：關（拖曳轉視角）");
});
/* 音量滑桿/靜音：即時套用＋存檔（AUDIO_CFG，save.js v2） */
$("musicVol").addEventListener("input",function(e){
  setAudioSettings({music:(parseInt(e.target.value,10)||0)/100});saveGame();
});
$("sfxVol").addEventListener("input",function(e){
  setAudioSettings({sfx:(parseInt(e.target.value,10)||0)/100});saveGame();
});
$("sfxVol").addEventListener("change",function(){SFX.pickup();});
$("muteBar").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-mute]"):null;
  if(!btn)return;
  setAudioSettings({muted:btn.getAttribute("data-mute")==="1"});
  saveGame();
  toast(AUDIO_CFG.muted?"🔇 已靜音":"🔊 已取消靜音");
  if(!AUDIO_CFG.muted)SFX.pickup();
});
refreshAudioUI();
$("fullscreenBtn").addEventListener("click",function(){
  toggleFullscreen();SFX.equip();
  setTimeout(refreshFullscreenBtn,350);
});
refreshFullscreenBtn();
$("diffBar").addEventListener("click",function(e){
  var btn=e.target.closest?e.target.closest("button[data-diff]"):null;
  if(btn)setDifficulty(parseInt(btn.getAttribute("data-diff"),10));
});
refreshDiffUI();
