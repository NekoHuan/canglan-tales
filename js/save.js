/* 《蒼嵐物語》js/save.js — 存檔層（main/ 之前載入）
   職責：localStorage 自動存檔的收集/寫入/讀取/清除與逐版遷移。
   存：等級/經驗/生命/金幣/星石/藥水/材料/裝備與武器養成/委託/
   已開寶箱/已收集星輝/位置/怪物強度。觸發：升級、購物、養成、
   開寶箱、完成委託、切換難度、每 5 秒定期、離開頁面（呼叫端在各系統）。
   saveArmed 防止開始畫面（尚未開始）把存檔覆寫成初始狀態：
   有存檔並已載入、或已開始遊戲後才允許寫入。
   套用存檔到遊戲狀態（applySave）在 main/start.js；本檔載入期不碰 DOM，
   純函式 migrateSave 可在 node 測試（tests/smoke.mjs）。 */
var SAVE_KEY="windPlainsSave",SAVE_VERSION=3,saveArmed=false;
function num(v,d){return (typeof v==="number"&&isFinite(v))?v:d;}

/* ===== 逐版遷移鏈 =====
   改存檔格式時：SAVE_VERSION +1，並在 SAVE_MIGRATIONS 加一格
   「舊版號 → 升級函式」（只補/改該版差異，不整包丟棄）。
   讀取時從存檔版號一步步升到現行版；無版號的遠古存檔視為 v0。
   比現行版還新的存檔（例如玩家回退舊版遊戲）也盡力沿用：
   applySave 對每個欄位都有防禦式預設，保留進度勝過整包丟棄。 */
var SAVE_MIGRATIONS={
  /* v0（無版號）→ v1：補版號與容器欄位。 */
  0:function(s){
    if(!s.inv||typeof s.inv!=="object")s.inv={};
    if(!Array.isArray(s.chests))s.chests=[];
    if(!Array.isArray(s.starsTaken))s.starsTaken=[];
    s.v=1;
    return s;
  },
  /* v1 → v2（第二批體驗）：音量設定/委託板/教學標記/圖鑑/成就/統計。
     只補預設值，不動既有進度；board=null 由 ensureBoard 依日期懶生成。 */
  1:function(s){
    if(!s.audio||typeof s.audio!=="object")
      s.audio={music:0.65,sfx:0.9,muted:false};
    if(!("board" in s))s.board=null;
    if(!s.tutorial||typeof s.tutorial!=="object"||!s.tutorial.done)
      s.tutorial={done:{}};
    if(!s.codex||typeof s.codex!=="object")s.codex={};
    if(!s.achievements||typeof s.achievements!=="object")s.achievements={};
    if(!s.stats||typeof s.stats!=="object")
      s.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
    s.v=2;
    return s;
  },
  /* v2 → v3（人類角色系統）：舊七位動物角色遷移到近元素保留角色，
     進度/裝備/暱稱全部保留。已移除四位（緋櫻/雷音/潮歌/岩守）的
     v3 存檔由 migrateSave 開頭的 LEGACY_CHAR_ID_MAP 冪等遷移。 */
  2:function(s){
    s.charId=LEGACY_CHAR_ID_MAP[s.charId]||s.charId||"lanyin";
    s.v=3;
    return s;
  }
};
var LEGACY_CHAR_ID_MAP={xueling:"lanyin",senluo:"lanyin",xingyao:"lanyin",
  cat:"lanyin",fox:"lanyin",rabbit:"lanyin",
  panda:"lanyin",owl:"lanyin",deer:"lanyin",penguin:"lanyin",
  feiying:"lanyin",leiyin:"lanyin",chaoge:"lanyin",yanshou:"lanyin"};
function migrateSave(s){
  if(!s||typeof s!=="object"||Array.isArray(s))return null;
  /* 跨版殘留清理（冪等，每次讀取都跑）：已移除的舊武器
     w_dual 炎嵐雙生劍在 v0/v1 存檔都可能出現，裝備中改裝
     初始疾風雙短劍 w_wind；其餘不存在的 id 由 applySave 過濾。 */
  if(s.inv&&typeof s.inv==="object"){
    var inv=s.inv;
    if(inv.owned&&typeof inv.owned==="object")delete inv.owned.w_dual;
    if(inv.grow&&typeof inv.grow==="object")delete inv.grow.w_dual;
    if(inv.dup&&typeof inv.dup==="object")delete inv.dup.w_dual;
    if(inv.equip&&inv.equip.weapon==="w_dual")inv.equip.weapon="w_wind";
  }
  if(LEGACY_CHAR_ID_MAP[s.charId])s.charId=LEGACY_CHAR_ID_MAP[s.charId];
  var v=(typeof s.v==="number"&&isFinite(s.v))?Math.floor(s.v):0;
  if(v<0)v=0;
  while(v<SAVE_VERSION){
    var step=SAVE_MIGRATIONS[v];
    if(!step)break;               /* 缺遷移步驟：停在該版，仍交給 applySave 防禦式套用 */
    s=step(s);
    var nv=(typeof s.v==="number"&&isFinite(s.v))?Math.floor(s.v):v+1;
    if(nv<=v)break;               /* 防呆：遷移函式沒推進版號就停，避免無限迴圈 */
    v=nv;
  }
  s.v=SAVE_VERSION;
  return s;
}

function collectSave(){
  return {v:SAVE_VERSION,ts:Date.now(),
    charId:G.charId,nickname:sanitizeNickname(G.nickname),
    level:G.level,xp:G.xp,xpNeed:G.xpNeed,atk:G.atk,hp:Math.round(G.hp),
    energy:Math.round(G.energy),coins:G.coins,gems:G.gems,kills:G.kills,
    stars:G.stars,wave:G.wave,
    questIdx:G.questIdx,questCount:G.questCount,questVer:2,golemDown:G.golemDown,
    zonesVisited:G.zonesVisited,
    px:Math.round(G.px*10)/10,pz:Math.round(G.pz*10)/10,face:G.face,
    diffIdx:diffIdx,mouseLock:mouseLockEnabled,
    audio:(typeof AUDIO_CFG!=="undefined")
      ?{music:AUDIO_CFG.music,sfx:AUDIO_CFG.sfx,muted:AUDIO_CFG.muted}
      :{music:0.65,sfx:0.9,muted:false},
    board:G.board||null,tutorial:G.tutorial||{done:{}},
    codex:G.codex||{},achievements:G.achievements||{},
    stats:G.stats||{chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0},
    inv:{owned:INV.owned,equip:INV.equip,potions:INV.potions,
      grow:INV.grow,dup:INV.dup,mats:INV.mats},
    chests:chests.filter(function(c){return c.opened;})
      .map(function(c){return c.cid;}),
    starsTaken:pickups.filter(function(p){return p.kind==="star"&&p.taken;})
      .map(function(p){return p.sid;})};
}
function saveGame(){
  if(!saveArmed)return;
  if(typeof selectOpen!=="undefined"&&(selectOpen||nicknameOpen))return; /* 選角確認前不寫入預覽角色 */
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(collectSave()));}catch(e){}
}
function readSave(){
  try{
    var raw=localStorage.getItem(SAVE_KEY);
    if(!raw)return null;
    return migrateSave(JSON.parse(raw));
  }catch(e){return null;}
}
function clearSave(){
  try{localStorage.removeItem(SAVE_KEY);}catch(e){}
}
