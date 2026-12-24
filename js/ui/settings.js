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
  var zoneOf={wind:"🌿 風之原野",grass:"🌲 翠影森林",water:"💧 星湖湖畔",
    ice:"❄️ 霜雪高原",fire:"🌋 熔火火山",rock:"🏛️ 古代遺跡",thunder:"（無專屬區域）",light:"（無專屬區域）"};
  var html='<h3>📖 說明・元素克制</h3><div class="elemChart">'+
    '<div class="rules"><b>元素克制規則</b>：用克制屬性打怪，傷害 <b>×1.5</b>（跳「克制！」），怪物打你只剩 <b>×0.8</b>；'+
    '被克制時你的傷害只剩 <b>×0.7</b>（跳「被克制…」），怪物打你變 <b>×1.3</b>。同屬性與無克制關係都是 ×1.0。'+
    '<br>怪物頭頂圖示就是它的屬性，依區域分配（精英與 Boss 同理：森羅古樹🌿草、星湖潮汐守衛💧水、霜雪女王❄️冰、熔火巨龍🔥火、石像魔像🪨岩）。'+
    '<br>✨ 光屬性對所有 ×1.0、永不被克制。'+
    '<br>換武器前先看怪物頭頂圖示，挑克制它的武器，傷害差很多！</div>';
  ELEM_ORDER.forEach(function(e){
    var c=COUNTER[e];
    var isMine=(mine===e);
    html+='<div class="elemRow'+(isMine?" mine":"")+'">'+chip(e)+
      (isMine?'<span class="mineTag">目前武器</span>':"")+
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
    ["精煉","效果","被動提升（戰技與大招傷害＋每把專屬小效果：聚怪／燃燒／控制／連鎖／回血／綁住／護盾）"],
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
    '<div><b>設定 / P</b>元素克制表與本說明；左欄可調音樂／音效音量與靜音</div>'+
    '<div><b>委託 / L</b>每日與區域委託板、怪物圖鑑、成就牆、星輝兌換；風鈴村村民對話也有功能選項（商店／委託／圖鑑）</div>'+
    '<div><b>游泳</b>走進星湖深水自動游泳，Shift 加速、空白躍出，游到岸邊自動上岸</div>'+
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
    ["🌲","翠影森林","🌿 草","野豬會衝鋒、毒蛛吐絲，區域 Boss 是森羅古樹。草屬性怕火與冰。"],
    ["💧","星湖湖畔","💧 水","巨蟹與跳跳蛙在湖邊出沒，區域 Boss 是星湖潮汐守衛。水屬性怕草與雷。"],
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
/* ===== 意見回饋：方向自適應表單＋按鈕直接送出 =====
   表單放在 #stage 之外不旋轉，版式由 core.js syncFormLayout
   依實際 viewport 方向決定：真橫式（桌機／手機瀏覽器橫放，
   鍵盤也是橫式）用橫式寬版面板；只有 iOS App 直式容器
   （舞台強制旋轉、鍵盤跟隨 App 直式、網頁改不了鍵盤方向）
   才用直式浮層與鍵盤同向。開啟時判斷，旋轉／resize 即時
   切換且保留已輸入文字。關閉後設定還開著、遊戲維持暫停。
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
  syncFormLayout(true); /* 開啟時依實際 viewport 方向決定橫式面板／直式浮層 */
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
