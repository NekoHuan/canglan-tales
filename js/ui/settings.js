/* 《蒼嵐物語》js/ui/settings.js — 設定與說明（克制表/養成/操作/區域）＋意見回饋表單（方向自適應）。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* ===== 設定：說明文件（元素克制表搬到這裡，不占商店版面） ===== */
var settingsTab="elem";
function elemChartHtml(){
  var mine=weaponElem();
  function chip(e){
    return '<span class="elemChip" style="background:'+ELEM[e].css+'">'+
      ELEM_EMOJI[e]+' '+ELEM[e].name+'</span>';
  }
  var html='<h3>📖 說明・元素克制</h3><div class="elemChart">';
  ELEM_ORDER.forEach(function(e){
    var c=COUNTER[e];
    var isMine=(mine===e);
    html+='<div class="elemRow'+(isMine?" mine":"")+'">'+chip(e)+
      (isMine?'<span class="mineTag">目前武器</span>':"")+
      '<span class="arrow">克制 →</span>'+
      (c.strong.length?c.strong.map(chip).join(" "):'<span>無</span>')+
      '<span class="arrow">被克制 ←</span>'+
      (c.weak.length?c.weak.map(chip).join(" "):'<span>無</span>')+'</div>';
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
    ["精煉","效果","被動提升"],
    ["材料","⛏️ 精鍛礦","打怪・寶箱・購買"],
    ["材料","元素核","精英怪・區域 Boss"],
    ["材料","⚔️ 同名武器","Boss・珍貴寶箱・購買"]
  ];
  var html='<h3>🔨 說明・武器養成</h3><div class="growRows growRowsBox">';
  rows.forEach(function(r){
    html+=growRow(r[0]+"・"+r[1],r[2]);
  });
  return html+'</div>';
}
function opsHtml(){
  return '<h3>🎮 說明・操作方式</h3><div class="opsGrid">'+
    '<div><b>左搖桿 / WASD</b>移動</div>'+
    '<div><b>拖曳 / 方向鍵</b>轉動視角</div>'+
    '<div><b>攻擊 / J / 左鍵</b>普攻連擊</div>'+
    '<div><b>蓄力</b>右鍵按住（手機長按攻擊鈕），放開施放</div>'+
    '<div><b>戰技 / E</b>元素戰技</div>'+
    '<div><b>大招 / Q</b>元素爆發</div>'+
    '<div><b>跳躍 / 空白</b>空中再按一次滑翔</div>'+
    '<div><b>衝刺 / Shift</b>閃避加速</div>'+
    '<div><b>商店 / B</b>裝備與藥水</div>'+
    '<div><b>背包 / I</b>裝備與材料</div>'+
    '<div><b>養成 / G</b>強化・突破・精煉</div>'+
    '<div><b>委託 / L</b>委託・圖鑑・成就</div>'+
    '<div><b>地圖 / M</b>傳送</div>'+
    '<div><b>藥水 / R</b>回復生命</div>'+
    '<div><b>神像 / F</b>祈禱回復</div>'+
    '</div>';
}
function zonesHtml(){
  var rows=[
    ["🌿","風之原野","🌪️ 風"],
    ["🌲","翠影森林","🌿 草"],
    ["💧","星湖湖畔","💧 水"],
    ["❄️","霜雪高原","❄️ 冰"],
    ["🌋","熔火火山","🔥 火"],
    ["🏛️","古代遺跡","🪨 岩"]
  ];
  var html='<h3>🗺️ 說明・區域與怪物</h3>';
  rows.forEach(function(r){
    html+='<div class="zoneRow"><span class="zIcon">'+r[0]+'</span><span><b>'+r[1]+
      '</b>　怪物屬性 '+r[2]+'</span></div>';
  });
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
/* ===== 意見回饋：永遠橫式表單＋按鈕直接送出 =====
   表單跟著遊戲舞台方向（core.js syncFormLayout）：桌機／真橫式
   用橫式寬版面板；手機直式容器時浮層旋轉 90 度與舞台同向，
   鍵盤彈出避讓可見區。關閉後設定還開著、遊戲維持暫停。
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
    character:charById(G.charId).name+"・"+charById(G.charId).role,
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
  syncFormLayout(true); /* 表單永遠橫式，跟著舞台方向 */
  bindFeedback();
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
  fbSetStatus("✉️ 送出中…","");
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
    fbSetStatus("❌ 送出失敗，請再試一次。","err");
    SFX.deny();
    fbSync();
  });
}
