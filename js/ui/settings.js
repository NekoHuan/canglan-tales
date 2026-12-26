/* 《蒼嵐物語》js/ui/settings.js — 設定與操作說明＋設定頁內嵌意見回饋。
   介面模組（自 js/ui.js 拆分）：classic script，依 index.html 順序載入、共享全域；勿改順序。
   對外介面見 hud.js 的 UI_API；設計系統在 css/style.css 檔尾 --ui-* 變數。 */
/* ===== 設定：只留操作方式說明，其餘玩家開介面自己看 ===== */
var settingsTab="ops";
function opsHtml(){
  return '<h3>🎮 說明・操作方式</h3><div class="opsGrid">'+
    '<div><b>左搖桿 / WASD</b>移動</div>'+
    '<div><b>拖曳 / 方向鍵</b>轉動視角</div>'+
    '<div><b>攻擊 / J / 左鍵</b>普攻連擊</div>'+
    '<div><b>蓄力</b>右鍵按住（手機長按攻擊鈕），放開施放</div>'+
    '<div><b>戰技 / E</b>戰技</div>'+
    '<div><b>大招 / Q</b>大招</div>'+
    '<div><b>跳躍 / 空白</b>空中再按一次滑翔</div>'+
    '<div><b>衝刺 / Shift</b>閃避加速</div>'+
    '<div><b>商店 / B</b>藥水與材料</div>'+
    '<div><b>鍛造 / H</b>鐵匠鋪</div>'+
    '<div><b>背包 / I</b>裝備與材料</div>'+
    '<div><b>養成 / G</b>強化・突破・精煉</div>'+
    '<div><b>委託 / L</b>委託・圖鑑・成就</div>'+
    '<div><b>地圖 / M</b>傳送</div>'+
    '<div><b>藥水 / R</b>回復生命</div>'+
    '<div><b>神像 / F</b>祈禱回復</div>'+
    '</div>';
}
function renderSettings(){
  var nav=$("settingsNav").querySelectorAll("button[data-set]");
  nav.forEach(function(b){
    b.classList.toggle("on",b.getAttribute("data-set")===settingsTab);
  });
  var feedback=settingsTab==="feedback";
  $("settingsOptions").hidden=feedback;
  $("settingsContent").hidden=feedback;
  $("feedbackInline").hidden=!feedback;
  if(feedback){
    bindFeedback();
    if(!fbDraft.name)fbDraft.name=sanitizeNickname(G.nickname);
    if(document.activeElement!==$("fbName"))$("fbName").value=fbDraft.name;
    if(document.activeElement!==$("fbText"))$("fbText").value=fbDraft.text;
    fbSync();
  }else{
    $("settingsContent").innerHTML=opsHtml();
  }
  $("settingsMain").scrollTop=0;
  refreshMouseLockUI();
}
/* ===== 意見回饋：直接內嵌設定頁，不開額外彈窗 =====
   按鈕直接 AJAX POST 到 sendm8 轉寄端點，不開新分頁。
   成功才清空文字；失敗保留文字，可直接再按一次重試。 */
var FB_ENDPOINT="https://sendm8.com/f/7ey8ytkxky";
var fbDraft={name:"",text:""};
var fbSending=false,fbBound=false;
/* 回饋自動附診斷資訊（玩家不用填、表單外觀不變）：
   遊戲版本、最近一次錯誤、裝置/瀏覽器，讓回報一次到位。 */
function fbLastError(){
  var rec=window.__lastError||null;
  if(!rec){
    try{rec=JSON.parse(localStorage.getItem("canglan-last-error")||"null");}catch(e){}
  }
  if(!rec||!rec.msg)return "（無）";
  return rec.msg+"｜"+(rec.time||"")+"｜發生於 "+(rec.screen||"")+
    (rec.version?"｜當時版本 "+rec.version:"");
}
function fbDevice(){
  var ua=navigator.userAgent||"";
  var os=/iPhone/.test(ua)?"iPhone":/iPad/.test(ua)?"iPad":
    /Android/.test(ua)?"Android":/Windows/.test(ua)?"Windows":
    /Macintosh|Mac OS/.test(ua)?"Mac":/Linux/.test(ua)?"Linux":"其他裝置";
  var br=/Edg\//.test(ua)?"Edge":/OPR\/|Opera/.test(ua)?"Opera":
    /Firefox\//.test(ua)?"Firefox":/CriOS|Chrome\//.test(ua)?"Chrome":
    /Safari\//.test(ua)?"Safari":"其他瀏覽器";
  return os+"・"+br+"・"+innerWidth+"x"+innerHeight+
    ((window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||
     navigator.standalone?"・主畫面模式":"");
}
function fbFields(){
  var w=curWeapon();
  return {
    name:$("fbName").value.trim()||sanitizeNickname(G.nickname),
    character:charById(G.charId).name+"・"+charById(G.charId).role,
    message:$("fbText").value.trim(),
    level:"Lv."+G.level,
    weapon:w?w.name+" Lv."+growOf(w).lv:"（無）",
    diff:diff().name,
    zone:zoneById(G.zoneId).name,
    version:window.BUILD_VERSION||"（未知）",
    lastError:fbLastError(),
    device:fbDevice()
  };
}
function fbPayload(f){
  return {name:f.name,message:f.message,
    _subject:"《蒼嵐物語》意見回饋",
    "等級":f.level,"武器":f.weapon,"怪物強度":f.diff,"所在區域":f.zone,"角色":f.character,
    "遊戲版本":f.version,"最近錯誤":f.lastError,"裝置":f.device};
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
function bindFeedback(){
  if(fbBound)return;
  fbBound=true;
  $("fbName").addEventListener("input",fbSync);
  $("fbText").addEventListener("input",fbSync);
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
