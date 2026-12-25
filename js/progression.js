/* 《蒼嵐物語》js/progression.js — 成長/體驗層（第二批）：
   每日＋區域委託板、首次操作提示、怪物圖鑑、成就牆、星輝兌換、
   NPC 功能選項、死亡/升級橫幅。依賴：data/state/ui（執行期才呼叫）。
   載入期不碰 DOM（node 冒煙測試可直接載入純函式部分）；
   DOM 綁定在檔尾以 typeof document 防護。
   存檔：G.board/G.tutorial/G.codex/G.achievements/G.stats（save.js v2）。 */

/* ================= 委託板：每日（依日期種子）＋區域（可重複） =================
   每日委託每天 3 條、隔日重置（未領獎勵不保留）；
   區域委託每區 1 條、領獎後可再接（獎勵隨區域強度）。
   事件來源：boardEvent 由擊殺/開箱/收集星輝/游泳/進入區域等掛點呼叫。 */
function boardDayStr(d){
  d=d||new Date();
  var m=d.getMonth()+1,dd=d.getDate();
  return d.getFullYear()+"-"+(m<10?"0":"")+m+"-"+(dd<10?"0":"")+dd;
}
function boardSeed(str){
  var h=2166136261;
  for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
  return function(){h=Math.imul(h^h>>>15,2246822519);h^=h>>>13;
    return ((h>>>0)%100000)/100000;};
}
var BOARD_DAILY_POOL=[
  {event:"kill",need:12,text:"擊敗任意怪物",coins:260,gems:20,ore:3},
  {event:"kill",need:20,text:"清剿原野上的怪物",coins:420,gems:30,ore:5},
  {event:"elite",need:1,text:"擊敗任一精英怪",coins:380,gems:35,ore:6},
  {event:"boss",need:1,text:"擊敗任一區域 Boss",coins:700,gems:60,ore:10},
  {event:"zoneKill",need:8,text:"在指定區域擊敗怪物",coins:340,gems:25,ore:4},
  {event:"zoneKill",need:10,text:"巡邏指定區域並擊敗怪物",coins:420,gems:30,ore:5},
  {event:"swim",need:1,text:"到星湖游泳一次",coins:180,gems:15,ore:2},
  {event:"zoneEnter",need:2,text:"造訪兩個不同區域",coins:260,gems:20,ore:3},
  {event:"pray",need:1,text:"在風之神像祈禱一次",coins:180,gems:15,ore:2},
  {event:"nightKill",need:6,text:"夜幕下擊敗怪物",coins:380,gems:28,ore:4},
  {event:"eliteNoPotion",need:1,text:"不喝藥水擊敗任一精英怪",coins:520,gems:45,ore:8},
  {event:"swimBuoy",need:1,text:"游到星湖中央的浮標",coins:300,gems:22,ore:3},
  {event:"npcTalk",need:1,text:"跟竹翁聊聊",coins:200,gems:16,ore:2,npc:"竹翁"},
  {event:"npcTalk",need:3,text:"跟風鈴村居民聊聊",coins:320,gems:24,ore:3},
  {event:"portal",need:3,text:"造訪三個不同傳送點",coins:340,gems:26,ore:4}
];
function makeDailyQuests(day){
  var rnd=boardSeed("canglan-"+day),pool=BOARD_DAILY_POOL.slice(),out=[];
  for(var i=0;i<3&&pool.length;i++){
    var t=pool.splice(Math.floor(rnd()*pool.length),1)[0];
    var q={id:"d"+i+"_"+t.event,kind:"daily",event:t.event,need:t.need,
      count:0,state:"available",text:t.text,
      coins:t.coins,gems:t.gems,ore:t.ore,zone:null,
      npc:t.npc||null,seen:[],potionUsed:false};
    if(t.event==="zoneKill"){
      var zn=ZONES[1+Math.floor(rnd()*(ZONES.length-1))];
      q.zone=zn.id;q.text=t.text+"（"+zn.icon+" "+zn.name+"）";
      q.coins=Math.round(q.coins*zn.power);q.gems=Math.round(q.gems*zn.power);
    }
    out.push(q);
  }
  return out;
}
/* 六區委託各有特色：用現有系統拼目標，不只是數擊敗隻數 */
var REGIONAL_QUESTS={
  plain:{event:"npcTalk",need:3,text:"跟風鈴村居民聊聊"},
  forest:{event:"nightKill",need:6,text:"夜晚在🌲 翠影森林擊敗怪物"},
  lake:{event:"swimBuoy",need:1,text:"游到星湖中央的浮標"},
  snow:{event:"nightKill",need:6,text:"夜晚在❄️ 霜雪高原擊敗怪物"},
  volcano:{event:"eliteNoPotion",need:1,text:"不喝藥水擊敗熔火火山的精英怪"},
  ruins:{event:"boss",need:1,text:"擊敗古代遺跡的石像魔像"}
};
function makeRegionalQuests(){
  return ZONES.map(function(zn){
    var t=REGIONAL_QUESTS[zn.id]||{event:"zoneKill",need:10,
      text:"在"+zn.icon+" "+zn.name+"擊敗怪物"};
    return {id:"r_"+zn.id,kind:"regional",event:t.event,zone:zn.id,
      need:t.need,count:0,state:"available",text:t.text,
      coins:Math.round(220*zn.power),gems:Math.round(16*zn.power),
      ore:Math.round(3*zn.power),npc:null,seen:[],potionUsed:false};
  });
}
function ensureBoard(){
  var today=boardDayStr();
  if(!G.board||typeof G.board!=="object")
    G.board={day:today,daily:makeDailyQuests(today),regional:makeRegionalQuests()};
  if(!Array.isArray(G.board.regional)||!G.board.regional.length)
    G.board.regional=makeRegionalQuests();
  else{ /* 舊存檔遷移：未接取的區域委託換成新特色目標；
           進行中/可領獎的舊委託保留，領完下次接取即新目標 */
    var fresh=makeRegionalQuests();
    G.board.regional=fresh.map(function(nq){
      var old=null;
      G.board.regional.forEach(function(o){if(o.id===nq.id)old=o;});
      if(old&&(old.state==="active"||old.state==="done"))return old;
      return nq;
    });
  }
  if(G.board.day!==today||!Array.isArray(G.board.daily)){
    G.board.day=today;
    G.board.daily=makeDailyQuests(today);   /* 每日重置，區域進度保留 */
  }
  return G.board;
}
function boardAllQuests(){
  var b=ensureBoard();
  return b.daily.concat(b.regional);
}
function boardQuestById(id){
  var all=boardAllQuests();
  for(var i=0;i<all.length;i++)if(all[i].id===id)return all[i];
  return null;
}
function acceptBoardQuest(id){
  var q=boardQuestById(id);
  if(!q||q.state!=="available")return false;
  q.state="active";q.count=0;q.seen=[];q.potionUsed=false;
  SFX.equip();renderBoard();saveGame();
  return true;
}
function claimBoardQuest(id){
  var q=boardQuestById(id);
  if(!q||q.state!=="done")return false;
  G.coins+=q.coins;G.gems+=q.gems;
  if(typeof INV!=="undefined"&&INV.mats)INV.mats.ore+=q.ore;
  if(!G.stats)G.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
  G.stats.boardDone=(G.stats.boardDone||0)+1;
  /* 區域委託領獎後回到可接取（可重複）；每日委託領完即完成（隔日重置） */
  q.state=(q.kind==="regional")?"available":"claimed";
  q.count=0;q.seen=[];q.potionUsed=false;
  SFX.questDone();
  toast("委託獎勵：金幣 +"+q.coins+"・星石 +"+q.gems+"・⛏️精鍛礦 +"+q.ore);
  updateHUD();renderBoard();checkAchievements();saveGame();
  return true;
}
/* 事件掛點：kill{zone,elite,boss,night} / chest / star / swim /
   swimBuoy / zoneEnter{zone} / pray / npcTalk{npc} / portal{zone} /
   potion（喝藥水，影響不喝藥水打精英的委託） */
function boardEvent(ev,ctx){
  ctx=ctx||{};
  var changed=false;
  boardAllQuests().forEach(function(q){
    if(q.state!=="active"||q.count>=q.need)return;
    if(ev==="potion"&&q.event==="eliteNoPotion"&&!q.potionUsed){
      q.potionUsed=true;changed=true;return;
    }
    var hit=false;
    if(q.event==="kill"&&ev==="kill")hit=true;
    else if(q.event==="zoneKill"&&ev==="kill"&&ctx.zone===q.zone)hit=true;
    else if(q.event==="nightKill"&&ev==="kill"&&ctx.night&&
            (!q.zone||ctx.zone===q.zone))hit=true;
    else if(q.event==="elite"&&ev==="kill"&&ctx.elite)hit=true;
    else if(q.event==="eliteNoPotion"&&ev==="kill"&&ctx.elite&&
            (!q.zone||q.kind==="daily"||ctx.zone===q.zone)){
      if(q.potionUsed){ /* 喝過藥水這隻不算，下一隻重新乾淨挑戰 */
        q.potionUsed=false;changed=true;
        toast("🍶 喝過藥水，這隻不算——下一隻精英再挑戰");
      }else hit=true;
    }
    else if(q.event==="boss"&&ev==="kill"&&ctx.boss&&
            (q.kind==="daily"||!q.zone||ctx.zone===q.zone))hit=true;
    else if(q.event==="npcTalk"&&ev==="npcTalk"){
      if(q.npc)hit=(ctx.npc===q.npc);
      else{ /* 跟不同居民聊：同一位不重複計 */
        q.seen=q.seen||[];
        if(ctx.npc&&q.seen.indexOf(ctx.npc)<0){q.seen.push(ctx.npc);hit=true;}
      }
    }
    else if(q.event==="portal"&&ev==="portal"){
      q.seen=q.seen||[];
      if(ctx.zone&&q.seen.indexOf(ctx.zone)<0){q.seen.push(ctx.zone);hit=true;}
    }
    else if(q.event===ev&&(ev==="chest"||ev==="star"||ev==="swim"||
             ev==="swimBuoy"||ev==="pray"||ev==="zoneEnter"))hit=true;
    if(!hit)return;
    q.count=Math.min(q.need,q.count+1);changed=true;
    if(q.count>=q.need){
      q.state="done";
      SFX.questDone();
      toast("📋 委託完成：「"+q.text+"」");
    }
  });
  if(changed){if(G.boardOpen)renderBoard();saveGame();}
  return changed;
}
function boardReadyCount(){
  return boardAllQuests().filter(function(q){return q.state==="done";}).length;
}

/* ================= 圖鑑 / 成就 ================= */
var ACHIEVEMENTS=[
  {id:"firstKill",icon:"⚔️",name:"初試身手",desc:"擊敗第一隻怪物",metric:"kills",target:1},
  {id:"kills50",icon:"🗡️",name:"原野守護者",desc:"累計擊敗 50 隻怪物",metric:"kills",target:50},
  {id:"kills200",icon:"👑",name:"傳說騎士",desc:"累計擊敗 200 隻怪物",metric:"kills",target:200},
  {id:"elite1",icon:"✨",name:"精英獵手",desc:"擊敗一隻精英怪",metric:"eliteKills",target:1},
  {id:"boss1",icon:"🏆",name:"屠龍者之路",desc:"擊敗任一區域 Boss",metric:"bossKills",target:1},
  {id:"boss5",icon:"🐉",name:"六區霸主",desc:"累計擊敗 Boss 5 次",metric:"bossKills",target:5},
  {id:"stars5",icon:"🌟",name:"星輝收集者",desc:"收集 5 顆星輝",metric:"stars",target:5},
  {id:"stars14",icon:"💫",name:"星輝全收集",desc:"收集全部 14 顆星輝",metric:"stars",target:14},
  {id:"chests3",icon:"🧰",name:"尋寶獵人",desc:"開啟 3 個寶箱",metric:"chests",target:3},
  {id:"zones6",icon:"🗺️",name:"踏遍六區",desc:"造訪全部六大區域",metric:"zones",target:6},
  {id:"level10",icon:"📈",name:"嶄露頭角",desc:"等級達到 Lv.10",metric:"level",target:10},
  {id:"level20",icon:"🔥",name:"名震原野",desc:"等級達到 Lv.20",metric:"level",target:20},
  {id:"codex10",icon:"📖",name:"怪物學者",desc:"圖鑑解鎖 10 種怪物",metric:"codex",target:10},
  {id:"codexAll",icon:"🦉",name:"萬物圖鑑",desc:"圖鑑解鎖全部怪物",metric:"codex",target:19},
  {id:"swim1",icon:"🏊",name:"星湖泳者",desc:"在星湖游泳一次",metric:"swims",target:1},
  {id:"board5",icon:"📋",name:"委託達人",desc:"完成委託板委託 5 次",metric:"boardDone",target:5},
  {id:"board20",icon:"🎖️",name:"風鈴村的英雄",desc:"完成委託板委託 20 次",metric:"boardDone",target:20}
];
function achSnapshot(){
  var st=G.stats||{};
  return {kills:G.kills||0,stars:G.stars||0,level:G.level||1,
    chests:st.chests||0,bossKills:st.bossKills||0,eliteKills:st.eliteKills||0,
    swims:st.swims||0,boardDone:st.boardDone||0,
    zones:Object.keys(G.zonesVisited||{}).length,
    codex:Object.keys(G.codex||{}).filter(function(k){return G.codex[k]>0;}).length};
}
function checkAchievements(){
  if(!G.achievements)G.achievements={};
  var snap=achSnapshot(),newOnes=[];
  ACHIEVEMENTS.forEach(function(a){
    if(G.achievements[a.id])return;
    if((snap[a.metric]||0)>=a.target){
      G.achievements[a.id]=Date.now();
      newOnes.push(a);
    }
  });
  if(newOnes.length){
    SFX.achieve();
    toast("🏅 成就解鎖：「"+newOnes[0].name+"」"+
      (newOnes.length>1?" 等 "+newOnes.length+" 項":""));
    if(G.boardOpen)renderBoard();
    saveGame();
  }
  return newOnes;
}
/* 擊殺掛點（enemies.killEnemy 呼叫）：圖鑑計數＋統計＋委託＋成就 */
function recordKill(e){
  if(!G.codex)G.codex={};
  if(!G.stats)G.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
  var typeId=e.type||e.typeId||e.id||null;
  if(typeId&&MONSTER_TYPES[typeId]){
    var first=!G.codex[typeId];
    G.codex[typeId]=(G.codex[typeId]||0)+1;
    if(first)toast("📖 圖鑑解鎖：「"+MONSTER_TYPES[typeId].name+"」");
  }
  if(e.boss)G.stats.bossKills=(G.stats.bossKills||0)+1;
  if(e.elite&&!e.boss)G.stats.eliteKills=(G.stats.eliteKills||0)+1;
  var zn=(typeof zoneAt==="function")?zoneAt(e.x,e.z).id:G.zoneId;
  boardEvent("kill",{zone:zn,elite:!!e.elite,boss:!!e.boss,
    night:(typeof nightFactor!=="undefined"&&nightFactor>0.55)});
  checkAchievements();
}
/* 圖鑑介紹（照原神生物誌：一句短介紹，不寫生命/攻擊數值） */
var CODEX_DESC={
  slime:"隨風蹦跳的凝膠生物，頭頂嫩芽，性情溫和卻會撞人。",
  maskbeast:"戴著木面具的小獸，喜歡躲在草叢裡突然竄出。",
  wolf:"原野上成群出沒的魔狼，盯上獵物便緊追不放。",
  shroom:"長著蕈傘的圓滾生物，受驚時會噴出孢子。",
  eye:"漂浮在空中的魔眼，總是靜靜盯著路過的旅人。",
  boar:"森林裡橫衝直撞的野豬，脾氣比獠牙還硬。",
  spider:"盤踞樹冠的毒蛛，垂著絲線等待獵物經過。",
  crab:"湖畔的巨蟹，揮舞大螯守著自己的地盤。",
  frog:"星湖邊的跳跳蛙，一蹦一跳難以捉摸。",
  snowman:"雪原上滾動的雪球怪，越滾越大顆。",
  penguin:"冰晶凝成的企鵝，在雪地裡滑行如飛。",
  lavaslime:"熔岩凝聚的史萊姆，靠近便能感受到熱氣。",
  imp:"火山裡的小惡魔，喜歡惡作劇般噴吐火苗。",
  skeleton:"遺跡中徘徊的骷髏劍士，仍守著早已消逝的王國。",
  ancienttree:"翠影森林深處的古樹之王，根鬚遍布整片林地。",
  tideguard:"星湖的潮汐守衛，掀起浪潮驅逐闖入者。",
  frostqueen:"霜雪高原的女王，揮手便降下漫天冰雪。",
  lavadragon:"熔火火山的巨龍，吐息能融化岩石。",
  golem:"古代遺跡的石像魔像，沉睡千年仍不容侵犯。"};
var BOSS_ZONE={ancienttree:"forest",tideguard:"lake",frostqueen:"snow",
  lavadragon:"volcano",golem:"ruins"};
function codexEntries(){
  return Object.keys(MONSTER_TYPES).map(function(id){
    var m=MONSTER_TYPES[id],n=(G.codex&&G.codex[id])||0;
    var elem=m.boss?(BOSS_ELEM[id]||null):null;
    var zoneIds=m.boss?[BOSS_ZONE[id]]:[];
    if(!m.boss){
      for(var z in ZONE_POOLS)
        if(ZONE_POOLS[z].indexOf(id)>=0)zoneIds.push(z);
      if(zoneIds.length)elem=ZONE_ELEM[zoneIds[0]];
    }
    var zones=zoneIds.map(function(zid){
      var zn=ZONES.filter(function(x){return x.id===zid;})[0];
      return zn?zn.name:zid;}).join("、");
    return {id:id,name:m.name,boss:!!m.boss,count:n,unlocked:n>0,
      elem:elem,desc:CODEX_DESC[id]||"",zones:zones};
  });
}

/* ================= 星輝兌換出口 =================
   星輝（G.stars，收集計數）兌換星石/材料；兌換消耗星輝計數，
   已收集星輝的實體不會重生（starsTaken 存檔不變），總量 14 顆，
   兌換表以「出口」為目的、數值保守，不暴改經濟。 */
var STAR_EXCHANGE=[
  {id:"gems",icon:"💎",name:"星石",qty:40,cost:1,rare:3},
  {id:"ore",icon:"⛏️",name:"精鍛礦",qty:12,cost:1,rare:2},
  {id:"core",icon:"🔮",name:"隨機元素核",qty:2,cost:2,rare:4},
  {id:"coins",icon:"🪙",name:"金幣",qty:600,cost:1,rare:2}
];
function exchangeStar(id){
  var item=null;
  STAR_EXCHANGE.forEach(function(x){if(x.id===id)item=x;});
  if(!item)return false;
  if((G.stars||0)<item.cost){SFX.deny();toast("星輝不足（目前 "+(G.stars||0)+" 顆）");return false;}
  G.stars-=item.cost;
  var got="";
  if(id==="gems"){G.gems+=40;got="星石 +40";}
  else if(id==="coins"){G.coins+=600;got="金幣 +600";}
  else if(id==="ore"){INV.mats.ore+=12;got="⛏️精鍛礦 +12";}
  else if(id==="core"){
    var a=grantRandomCore(),b=grantRandomCore();
    got=a+"・"+b;
  }
  SFX.buy();
  toast("✨ 星輝兌換："+got+"（剩 "+G.stars+" 顆）");
  updateHUD();renderBoard();saveGame();
  return true;
}

/* ================= 開局教學（照原神流程） =================
   城門外醒來→依序教移動/鏡頭/攻擊/蓄力/戰技/大招/互動：
   一次只出現一條（下方中央血條上方小膠囊），做完該動作淡出換下一條；
   全部完成或進城（首條主線完成）即結束，存檔記錄不再重播，重新開始才重播。 */
var TUTORIAL_STEPS=[
  {id:"move",    pc:"WASD 移動",            touch:"左搖桿移動"},
  {id:"camera",  pc:"滑鼠／方向鍵 轉動視角", touch:"拖曳畫面 轉動視角"},
  {id:"attack",  pc:"J 普通攻擊",           touch:"點攻擊鈕 普通攻擊"},
  {id:"charge",  pc:"按住右鍵 蓄力攻擊",     touch:"長按攻擊鈕 蓄力攻擊"},
  {id:"skill",   pc:"E 戰技",               touch:"點戰技鈕 施放戰技"},
  {id:"ult",     pc:"Q 大招",               touch:"點大招鈕 施放大招"},
  {id:"interact",pc:"靠近村民按 F 對話",     touch:"靠近村民 點對話提示"}
];
var tutorialState={idx:-1,waitT:1.2,active:false,camYaw0:0,camPitch0:0};
function tutorialDone(id){
  return !!(G.tutorial&&G.tutorial.done&&G.tutorial.done[id]);
}
function markTutorial(id){
  if(!G.tutorial)G.tutorial={done:{}};
  if(!G.tutorial.done)G.tutorial.done={};
  if(!G.tutorial.done[id]){G.tutorial.done[id]=true;saveGame();}
}
function tutorialTouch(){
  return typeof window!=="undefined"&&window.matchMedia&&
    window.matchMedia("(pointer:coarse)").matches&&
    !window.matchMedia("(pointer:fine)").matches;
}
function tutorialPerformed(id){
  if(id==="move")return Math.hypot(G.vx||0,G.vz||0)>2.2;
  if(id==="camera"){
    var dy=Math.abs((G.camYaw||0)-tutorialState.camYaw0);
    dy=Math.min(dy,Math.PI*2-dy);
    return dy+Math.abs((G.camPitch||0)-tutorialState.camPitch0)>0.35;
  }
  if(id==="attack")return G.atkAnim>0||G.combo>0;
  if(id==="charge")
    return typeof chargeState!=="undefined"&&chargeState.active;
  if(id==="skill")return G.skillAnim>0;
  if(id==="ult")return G.ultAnim>0;
  if(id==="interact")
    return typeof npcDialogNpc!=="undefined"&&!!npcDialogNpc;
  return false;
}
function hideTutorialSnack(){
  tutorialState.active=false;tutorialState.idx=-1;
  if(typeof document!=="undefined"){
    var el=document.getElementById("tutorialSnack");
    if(el)el.classList.remove("show");
  }
}
function updateTutorial(dt){
  if(typeof document==="undefined")return;
  /* 只在開局（首條主線「前往風鈴村」未完成）進行；進城即結束，
     舊存檔已進城者不重播。 */
  if(!G.playing||G.over||G.questIdx>0){
    if(tutorialState.active)hideTutorialSnack();
    return;
  }
  if(anyMenuOpen())return;   /* 開介面時暫停教學，關閉後續接同一條 */
  if(tutorialState.active){
    var cur=TUTORIAL_STEPS[tutorialState.idx];
    if(tutorialPerformed(cur.id)){
      markTutorial(cur.id);
      hideTutorialSnack();
      tutorialState.waitT=0.45;   /* 淡出後短暫間隔再出下一條 */
    }
    return;
  }
  tutorialState.waitT-=dt;
  if(tutorialState.waitT>0)return;
  for(var i=0;i<TUTORIAL_STEPS.length;i++){
    var s=TUTORIAL_STEPS[i];
    if(tutorialDone(s.id))continue;
    tutorialState.idx=i;tutorialState.active=true;
    tutorialState.camYaw0=G.camYaw||0;
    tutorialState.camPitch0=G.camPitch||0;
    var el=document.getElementById("tutorialSnack");
    if(el){
      document.getElementById("tutorialText").textContent=
        tutorialTouch()?s.touch:s.pc;
      el.classList.add("show");
    }
    return;
  }
}

/* ================= 死亡畫面 / 升級橫幅 ================= */
var levelBannerTimer=null;
function showLevelBanner(level){
  if(typeof document==="undefined")return;
  var el=document.getElementById("levelBanner");
  if(!el)return;
  document.getElementById("levelBannerLv").textContent="Lv."+level;
  el.classList.remove("show");
  void el.offsetWidth;               /* 重啟 CSS 動畫 */
  el.classList.add("show");
  clearTimeout(levelBannerTimer);
  levelBannerTimer=setTimeout(function(){el.classList.remove("show");},2600);
}
function showDeathOverlay(){
  if(typeof document==="undefined")return;
  var el=document.getElementById("deathOverlay");
  if(el)el.classList.add("show");
}
function hideDeathOverlay(){
  if(typeof document==="undefined")return;
  var el=document.getElementById("deathOverlay");
  if(el)el.classList.remove("show");
}

/* ================= 委託板面板（委託／圖鑑／成就／兌換） ================= */
var boardTab="quests",boardSelId=null,codexSelId=null;
var QUEST_DESC={kill:"原野上的魔物愈來愈不安分，擊敗牠們，讓旅人能安心通行。",
  zoneKill:"前往指定區域巡邏，擊敗盤據在那裡的怪物。",
  elite:"精英怪出沒，實力遠勝一般魔物，擊敗牠證明你的身手。",
  boss:"區域霸主盤據深處，擊敗牠將大大提升冒險者的名聲。",
  swim:"到星湖湖畔暢游一次，感受湖水的清涼。",
  zoneEnter:"造訪不同區域，拓展你的冒險地圖。",
  pray:"在風之神像前祈禱，接受風的祝福。",
  nightKill:"夜幕低垂時魔物更活躍，在夜色中擊敗牠們。",
  eliteNoPotion:"不靠藥水，憑身手擊敗精英怪。喝了藥水就換下一隻再挑戰。",
  swimBuoy:"游向星湖中央的浮標，觸碰它再游回來。",
  npcTalk:"到風鈴村找居民聊聊，聽聽村裡的消息。",
  portal:"使用地圖傳送，造訪不同的傳送點。"};
function questStateLabel(q){
  return q.state==="available"?"可接取":q.state==="active"?"進行中":
    q.state==="done"?"可領獎":"已完成";
}
function questListItemHtml(q){
  return '<button class="questItem'+(q.id===boardSelId?" sel":"")+
    (q.state==="done"?" ready":"")+'" data-qsel="'+q.id+'">'+
    '<span class="questItemMain"><b>'+q.text+"</b></span>"+
    '<span class="questState st-'+q.state+'">'+questStateLabel(q)+"</span></button>";
}
function questDetailHtml(q){
  if(!q)return '<div class="questDetailEmpty">選擇左側委託查看詳情</div>';
  var btn=q.state==="available"
    ?'<button class="boardBtn questAccept" data-act="accept" data-id="'+q.id+'">接取委託</button>'
    :q.state==="active"
    ?'<button class="boardBtn questAccept" disabled>進行中 '+q.count+" / "+q.need+"</button>"
    :q.state==="done"
    ?'<button class="boardBtn questAccept claim" data-act="claim" data-id="'+q.id+'">領取獎勵</button>'
    :'<button class="boardBtn questAccept" disabled>已完成</button>';
  var pct=q.need?Math.round(Math.min(1,q.count/q.need)*100):0;
  return '<h3 class="questTitle">'+q.text+"</h3>"+
    '<p class="questDesc">'+(QUEST_DESC[q.event]||"完成委託，領取獎勵。")+"</p>"+
    '<div class="questGoal"><span>目標</span><b>'+q.count+" / "+q.need+"</b></div>"+
    '<div class="questBar"><i style="width:'+pct+'%"></i></div>'+
    '<div class="questRewards">'+
    '<span class="rewardCell"><i>🪙</i><b>'+q.coins+'</b><small>金幣</small></span>'+
    '<span class="rewardCell"><i>💎</i><b>'+q.gems+'</b><small>星石</small></span>'+
    '<span class="rewardCell"><i>⛏️</i><b>'+q.ore+'</b><small>精鍛礦</small></span></div>'+
    '<div class="questDetailFoot">'+btn+"</div>";
}
function questCardHtml(q){
  var btn=q.state==="available"
    ?'<button class="boardBtn" data-act="accept" data-id="'+q.id+'">接取</button>'
    :q.state==="active"
    ?'<button class="boardBtn" disabled>進行中 '+q.count+" / "+q.need+"</button>"
    :q.state==="done"
    ?'<button class="boardBtn claim" data-act="claim" data-id="'+q.id+'">領獎勵</button>'
    :'<button class="boardBtn" disabled>已完成</button>';
  return '<div class="boardCard'+(q.state==="done"?" ready":"")+'">'+
    '<div class="boardCardMain"><b>'+q.text+"</b>"+
    '<span class="boardReward">🪙'+q.coins+"・💎"+q.gems+"・⛏️"+q.ore+"</span>"+

    (zn?'<span class="boardZone">'+zn.icon+" "+zn.name+"</span>":"")+
    "</div>"+(q.state==="active"||q.state==="done"
      ?'<span class="boardProg">'+q.count+" / "+q.need+"</span>":"")+btn+"</div>";
}
function renderBoard(){
  if(typeof document==="undefined")return;
  var body=document.getElementById("boardContent");
  if(!body)return;
  Array.prototype.forEach.call(
    document.querySelectorAll("#boardTabs button"),function(b){
      b.classList.toggle("on",b.getAttribute("data-btab")===boardTab);
    });
  var html="";
  if(boardTab==="quests"){
    var b=ensureBoard();
    if(!boardQuestById(boardSelId))boardSelId=b.daily[0]?b.daily[0].id:null;
    html='<div class="questLayout"><div class="questList">'+
      '<div class="questGroup">每日委託</div>'+
      b.daily.map(questListItemHtml).join("")+
      '<div class="questGroup">區域委託</div>'+
      b.regional.map(questListItemHtml).join("")+
      '</div><div class="questDetail">'+
      questDetailHtml(boardQuestById(boardSelId))+"</div></div>";
  }else if(boardTab==="codex"){
    /* 原神生物誌式：左縮圖格牆（名稱在格下、未解鎖？灰階格）＋右大圖詳情 */
    var entries=codexEntries();
    var got=entries.filter(function(e){return e.unlocked;}).length;
    var sel=null;
    entries.forEach(function(e){if(e.id===codexSelId)sel=e;});
    if(!sel){sel=entries.filter(function(e){return e.unlocked;})[0]||entries[0];
      codexSelId=sel?sel.id:null;}
    var detail="";
    if(sel&&sel.unlocked){
      var el=sel.elem&&ELEM[sel.elem];
      detail='<div class="codexBigIcon">'+(sel.elem?ELEM_EMOJI[sel.elem]:"👾")+"</div>"+
        '<h3 class="codexName">'+sel.name+(sel.boss?" 👑":"")+"</h3>"+
        (el?'<span class="codexElem" style="background:'+el.css+'">'+
          ELEM_EMOJI[sel.elem]+" "+el.name+"</span>":"")+
        '<p class="codexDesc">'+sel.desc+"</p>"+
        '<div class="codexRows">'+
        '<div class="codexRow"><span>出現區域</span><b>'+sel.zones+"</b></div>"+
        '<div class="codexRow"><span>已擊敗</span><b>'+sel.count+" 次</b></div></div>";
    }else if(sel){
      detail='<div class="codexBigIcon locked">？</div>'+
        '<h3 class="codexName locked">？？？</h3>';
    }
    html='<div class="codexHead"><h3>怪物圖鑑</h3>'+
      '<span class="codexCount">'+got+" / "+entries.length+"</span></div>"+
      '<div class="codexLayout"><div class="codexGrid">'+
      entries.map(function(e){
        if(!e.unlocked)
          return '<button class="codexCell locked'+(e.id===codexSelId?" sel":"")+
            '" data-csel="'+e.id+'" aria-label="？？？">'+
            '<span class="codexCellIcon">？</span>'+
            '<span class="codexCellName">？？？</span></button>';
        return '<button class="codexCell'+(e.id===codexSelId?" sel":"")+
          '" data-csel="'+e.id+'" aria-label="'+e.name+'">'+
          '<span class="codexCellIcon">'+(e.elem?ELEM_EMOJI[e.elem]:"👾")+"</span>"+
          '<span class="codexCellName">'+e.name+"</span></button>";
      }).join("")+'</div><div class="codexDetail">'+detail+"</div></div>";
  }else if(boardTab==="ach"){
    var snap=achSnapshot();
    var doneN=ACHIEVEMENTS.filter(function(a){
      return G.achievements&&G.achievements[a.id];}).length;
    html="<h3>🏅 成就牆 <small>"+doneN+" / "+ACHIEVEMENTS.length+
      "</small></h3><div class=\"achGrid\">"+
      ACHIEVEMENTS.map(function(a){
        var done=!!(G.achievements&&G.achievements[a.id]);
        var cur=Math.min(snap[a.metric]||0,a.target);
        var pct=a.target?Math.round(Math.min(1,cur/a.target)*100):0;
        return '<div class="achCard'+(done?" done":" locked")+'">'+
          '<div class="achIcon">'+a.icon+'</div><div class="achMain"><b>'+a.name+"</b>"+
          '<span class="achDesc">'+a.desc+"</span></div>"+
          '<div class="achState">'+(done
            ?'<span class="achCheck" role="img" aria-label="已完成">✓</span>'+(G.achievements[a.id]>1?'<span class="achDate">'+new Date(G.achievements[a.id]).toLocaleDateString()+"</span>":"")
            :'<span class="achProg">'+cur+" / "+a.target+"</span>"+
             '<span class="achBar"><i style="width:'+pct+'%"></i></span>')+
          "</div></div>";
      }).join("")+"</div>";
  }else{
    /* 原神塵輝兌換式：格子圖示＋名稱×數量，價格在格子下方（星輝圖示＋數字），無敘述句 */
    html='<div class="exHead"><h3>星輝兌換</h3>'+
      '<span class="exWallet">✨ '+(G.stars||0)+'</span></div><div class="exGrid">'+
      STAR_EXCHANGE.map(function(x){
        var can=(G.stars||0)>=x.cost;
        return '<button class="exCell rare'+x.rare+(can?"":" cant")+
          '" data-act="exchange" data-id="'+x.id+'"'+(can?"":" disabled")+
          ' aria-label="兌換'+x.name+" ×"+x.qty+'">'+
          '<span class="exIcon">'+x.icon+'</span>'+
          '<span class="exName">'+x.name+" ×"+x.qty+'</span>'+
          '<span class="exPrice">✨ '+x.cost+'</span></button>';
      }).join("")+"</div>";
  }
  body.innerHTML=html;
  if(typeof bindBoardScroll==="function")bindBoardScroll();
}
function openBoard(tab){
  if(tab)boardTab=tab;
  if(G.boardOpen){renderBoard();return;}
  exitMouseLock();
  if(G.mapOpen)closeMap();
  if(G.settingsOpen)closeSettings();
  if(G.shopOpen)closeShop();
  if(G.forgeOpen)closeForge();
  if(G.growOpen)closeGrow(false);
  if(G.bagOpen)closeBag();
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  G.boardOpen=true;
  if(typeof clearAllInput==="function")clearAllInput();
  document.getElementById("board").classList.add("open");
  document.body.classList.add("board-open");
  renderBoard();
  audio();SFX.equip();
}
function closeBoard(){
  G.boardOpen=false;
  document.getElementById("board").classList.remove("open");
  document.body.classList.remove("board-open");
  if(typeof resumeGameInput==="function")resumeGameInput();
  updateHUD();
}
function toggleBoard(){if(G.boardOpen)closeBoard();else openBoard("quests");}

/* ================= NPC 功能選項 =================
   對話框下方按鈕真的開功能：雜貨商→商店/兌換、村長→委託板、
   學者→圖鑑、麵包師→回復、巡邏員→地圖/區域委託。 */
function npcOptions(def){
  var byName={
    "阿焰":[{label:"🛒 雜貨商店",act:"shop"},
            {label:"🔨 鐵匠鋪鍛造",act:"forge"},
            {label:"✨ 星輝兌換",act:"exchange"}],
    "竹翁":[{label:"📋 查看委託板",act:"board"}],
    "星野":[{label:"📖 怪物圖鑑",act:"codex"}],
    "米菲":[{label:"🍞 吃麵包回復",act:"bread"}],
    "鈴音":[{label:"🗺️ 開啟地圖",act:"map"},
            {label:"📋 區域委託",act:"board"}]
  };
  return byName[def.name]||[];
}
function renderNpcOptions(npc){
  if(typeof document==="undefined")return;
  var box=document.getElementById("npcOptions");
  if(!box)return;
  var opts=npcOptions(npc.def).concat([{label:"離開",act:"leave"}]);
  box.innerHTML=opts.map(function(o,i){
    return '<button type="button" class="npcOptBtn" data-npc-act="'+o.act+
      '" aria-label="'+o.label+'（快捷鍵 '+(i+1)+'）"><kbd aria-hidden="true">'+(i+1)+
      "</kbd>"+o.label+"</button>";
  }).join("");
  box.style.display="flex";
}
function npcOptionAction(act){
  if(typeof closeNpcDialog==="function")closeNpcDialog();
  if(act==="shop")openShop();
  else if(act==="forge")openForge();
  else if(act==="exchange")openBoard("exchange");
  else if(act==="board")openBoard("quests");
  else if(act==="codex")openBoard("codex");
  else if(act==="map")openMap();
  else if(act==="bread"){
    var healed=healPlayer(Math.round(G.maxHp*0.5),false);
    SFX.potion();
    toast(healed>0?"🍞 米菲的胡蘿蔔麵包，回復 "+Math.round(healed)+" 生命"
      :"🍞 生命已滿，麵包留著下次吃");
    updateHUD();
  }
}

/* ===== Bus 訂閱：戰鬥統計（第三批接上 combat:cast/finale） =====
   只做本局統計（不入存檔、不影響玩法數值），供除錯/未來成就使用；
   同時訂閱第二批的 enemy:kill / player:levelup。 */
var COMBAT_STATS={casts:0,finales:0,kills:0,levelups:0,byElem:{}};
if(typeof Bus!=="undefined"){
  Bus.on("combat:cast",function(d){
    COMBAT_STATS.casts++;
    var el=(d&&d.elem)||"wind";
    COMBAT_STATS.byElem[el]=(COMBAT_STATS.byElem[el]||0)+1;
  });
  Bus.on("combat:finale",function(){COMBAT_STATS.finales++;});
  Bus.on("enemy:kill",function(){COMBAT_STATS.kills++;});
  Bus.on("player:levelup",function(){COMBAT_STATS.levelups++;});
}

/* ================= DOM 綁定（瀏覽器限定） ================= */
if(typeof document!=="undefined"){
  document.addEventListener("DOMContentLoaded",function(){});
  var bindBoard=function(){
    var close=document.getElementById("boardClose");
    if(close)close.addEventListener("click",function(){closeBoard();SFX.equip();});
    var panel=document.getElementById("board");
    if(panel)panel.addEventListener("pointerdown",function(e){
      if(e.target===panel)closeBoard();
    });
    var tabs=document.getElementById("boardTabs");
    if(tabs)tabs.addEventListener("click",function(e){
      var btn=e.target.closest?e.target.closest("button[data-btab]"):null;
      if(!btn)return;
      boardTab=btn.getAttribute("data-btab");
      SFX.equip();renderBoard();
    });
    var content=document.getElementById("boardContent");
    if(content)content.addEventListener("click",function(e){
      var sel=e.target.closest?e.target.closest("button[data-qsel]"):null;
      if(sel){boardSelId=sel.getAttribute("data-qsel");SFX.equip();renderBoard();return;}
      var csel=e.target.closest?e.target.closest("button[data-csel]"):null;
      if(csel){codexSelId=csel.getAttribute("data-csel");SFX.equip();renderBoard();return;}
      var btn=e.target.closest?e.target.closest("button[data-act]"):null;
      if(!btn||btn.disabled)return;
      var act=btn.getAttribute("data-act"),id=btn.getAttribute("data-id");
      if(act==="accept")acceptBoardQuest(id);
      else if(act==="claim")claimBoardQuest(id);
      else if(act==="exchange")exchangeStar(id);
    });
    var btnBoard=document.getElementById("btnBoard");
    if(btnBoard)btnBoard.addEventListener("pointerdown",function(e){
      e.preventDefault();e.stopPropagation();audio();toggleBoard();
    });
    var npcBox=document.getElementById("npcOptions");
    if(npcBox)npcBox.addEventListener("pointerdown",function(e){e.stopPropagation();});
    if(npcBox)npcBox.addEventListener("click",function(e){
      var btn=e.target.closest?e.target.closest("button[data-npc-act]"):null;
      if(btn)npcOptionAction(btn.getAttribute("data-npc-act"));
    });
    var tut=document.getElementById("tutorialSnack");
    if(tut)tut.addEventListener("click",function(){
      if(tutorialState.active){
        markTutorial(TUTORIAL_STEPS[tutorialState.idx].id);
        hideTutorialSnack();tutorialState.waitT=0.45;
      }
    });
  };
  /* classic script 在 body 尾端載入，DOM 已就緒；仍防護 readyState */
  if(document.readyState==="loading")
    document.addEventListener("DOMContentLoaded",bindBoard);
  else bindBoard();
}
