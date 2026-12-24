/* 《蒼嵐物語》js/main/start.js — 存檔套用/開始/死亡復活/重置（由 js/main.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* 存檔收集/讀寫/遷移在 js/save.js；此處只負責把存檔套用到遊戲狀態。 */
function applySave(s){
  var tpl=testInventory(),si=s.inv||{};
  INV=tpl;
  /* 存檔遷移：已移除的舊武器（w_dual 炎嵐雙生劍）等不存在的 id
     一律丟棄；裝備中若是舊武器，自動改裝初始疾風雙短劍。 */
  if(si.owned&&typeof si.owned==="object"){
    INV.owned={};
    Object.keys(si.owned).forEach(function(k){
      if(si.owned[k]&&itemById(k))INV.owned[k]=true;});
  }
  if(si.equip){
    INV.equip.weapon=itemById(si.equip.weapon)?si.equip.weapon:"w_wind";
    INV.equip.armor=itemById(si.equip.armor)?si.equip.armor:"a_navy";
    INV.equip.acc=(si.equip.acc&&itemById(si.equip.acc))?si.equip.acc:null;
  }
  if(si.potions)Object.keys(tpl.potions).forEach(function(k){
    if(typeof si.potions[k]==="number")INV.potions[k]=si.potions[k];});
  if(si.grow)Object.keys(si.grow).forEach(function(k){
    if(INV.grow[k]&&si.grow[k])INV.grow[k]={
      lv:clamp(si.grow[k].lv|0||1,1,WEAPON_MAX_LV),
      stars:clamp(si.grow[k].stars|0,0,2),
      rank:clamp(si.grow[k].rank|0||1,1,5)};});
  if(si.dup)Object.keys(si.dup).forEach(function(k){
    if(k in INV.dup&&typeof si.dup[k]==="number")INV.dup[k]=si.dup[k];});
  if(si.mats){
    if(typeof si.mats.ore==="number")INV.mats.ore=si.mats.ore;
    if(si.mats.cores)Object.keys(si.mats.cores).forEach(function(k){
      if(typeof si.mats.cores[k]==="number")INV.mats.cores[k]=si.mats.cores[k];});
  }
  G.level=Math.max(1,s.level|0||1);
  G.xp=num(s.xp,0);G.xpNeed=num(s.xpNeed,100);
  G.atk=num(s.atk,95+(G.level-1)*16);
  G.energy=clamp(num(s.energy,35),0,100);
  G.coins=num(s.coins,0);G.gems=num(s.gems,0);
  G.kills=num(s.kills,0);G.stars=num(s.stars,0);G.wave=Math.max(1,s.wave|0||1);
  G.questIdx=clamp(s.questIdx|0,0,QUESTS.length-1);
  G.questCount=num(s.questCount,0);G.golemDown=!!s.golemDown;
  if(s.zonesVisited&&typeof s.zonesVisited==="object")G.zonesVisited=s.zonesVisited;
  /* v2 體驗欄位（舊存檔由 migrateSave 補預設；此處再防禦式套用） */
  if(typeof setAudioSettings==="function")setAudioSettings(s.audio);
  G.board=(s.board&&typeof s.board==="object")?s.board:null;
  G.tutorial=(s.tutorial&&s.tutorial.done)?s.tutorial:{done:{}};
  G.codex=(s.codex&&typeof s.codex==="object")?s.codex:{};
  G.achievements=(s.achievements&&typeof s.achievements==="object")?s.achievements:{};
  G.stats=Object.assign({chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0},
    (s.stats&&typeof s.stats==="object")?s.stats:{});
  if(typeof ensureBoard==="function")ensureBoard(); /* 每日委託跨日重置 */
  G.charId=charById(s.charId).id;      /* 舊動物角色由 migrateSave 遷移；無角色資料 → 預設嵐音 */
  G.nickname=sanitizeNickname(s.nickname);
  hero.setCharacterVisual(charById(G.charId));
  updateCharacterLabels();
  diffIdx=clamp(s.diffIdx|0,0,DIFFS.length-1);refreshDiffUI();
  mouseLockEnabled=s.mouseLock!==false;refreshMouseLockUI();
  recalcStats();
  G.hp=clamp(num(s.hp,G.maxHp),1,G.maxHp);
  applyEquipmentVisuals();
  var openedIds={};(s.chests||[]).forEach(function(id){openedIds[id]=true;});
  chests.forEach(function(ch){
    if(openedIds[ch.cid]){ch.opened=true;ch.anim=1;ch.lid.rotation.x=-1.9;}
  });
  var starIds={};(s.starsTaken||[]).forEach(function(id){starIds[id]=true;});
  pickups.forEach(function(p){
    if(p.kind==="star"&&starIds[p.sid]&&!p.taken){
      p.taken=true;scene.remove(p.group);disposeObj(p.group);
    }
  });
  var q=clampWorld(num(s.px,SPAWN_X),num(s.pz,SPAWN_Z));
  G.px=q.x;G.pz=q.z;G.py=groundH(G.px,G.pz);G.vy=0;
  G.face=num(s.face,Math.PI);
  var zn=zoneAt(G.px,G.pz);G.zoneId=zn.id;
  $("zoneName").textContent="📍 "+zn.icon+" "+zn.name;
  updateHUD();updateQuest();
}
function refreshCardButtons(){
  var s=readSave();
  if(s){
    var def=charById(s.charId),nick=sanitizeNickname(s.nickname);
    $("startBtn").textContent="繼續冒險（Lv."+Math.max(1,s.level|0||1)+"）";
    $("changeCharBtn").style.display="block";
    $("newGameBtn").style.display="block";
    $("saveHint").style.display="block";
    $("cardDesc").textContent=nick+"・"+def.name+"（"+charTitle(def)+"）的開放世界冒險";
  }else{
    $("startBtn").textContent="開始冒險";
    $("changeCharBtn").style.display="none";
    $("newGameBtn").style.display="none";
    $("saveHint").style.display="none";
    $("cardDesc").textContent="選擇你的角色，展開開放世界冒險";
  }
}
/* 離開頁面時保存（切到背景／關閉分頁） */
addEventListener("pagehide",function(){saveGame();});
document.addEventListener("visibilitychange",function(){
  if(document.visibilityState==="hidden")saveGame();
});

/* ================= 開始 / 死亡復活 / 重置 ================= */
function startGame(){
  audio();
  /* 嘗試鎖定橫屏（部分瀏覽器需全螢幕，失敗就靠旋轉提示） */
  try{
    if(screen.orientation&&screen.orientation.lock){
      var p=screen.orientation.lock("landscape");
      if(p&&p.catch)p.catch(function(){});
    }
  }catch(e){}
  saveArmed=true;saveGame();
  if(playerInSafe())clearSafeArrival(G.px,G.pz);
  playT=0;fpsAcc=0;fpsN=0;fpsCool=0;
  G.playing=true;G.over=false;
  selectOpen=false;nicknameOpen=false;
  if(typeof restoreWorldAfterSelect==="function")restoreWorldAfterSelect();
  document.body.classList.add("started");
  if(window.__statueFx)window.__statueFx.sign.visible=true;
  $("card").style.display="none";
  $("charSelect").classList.remove("open");
  $("nickOverlay").classList.remove("open");
  updateCharacterLabels();updateNameTag();
  /* 鏡頭歸位到角色後方 */
  G.camYaw=G.face+Math.PI;
  camera.position.set(G.px+Math.sin(G.camYaw)*G.camDist,G.py+4,G.pz+Math.cos(G.camYaw)*G.camDist);
  if(typeof ensureBoard==="function"){
    ensureBoard();
    var readyN=(typeof boardReadyCount==="function")?boardReadyCount():0;
    if(readyN>0)setTimeout(function(){
      if(G.playing&&!anyMenuOpen())
        toast("📋 有 "+readyN+" 條委託可領獎勵（按 L 開委託板）");
    },5200);
  }
  toast("委託："+QUESTS[G.questIdx].text);
  updateHUD();updateQuest();
  setTimeout(function(){
    if(G.playing&&!anyMenuOpen())toast("🧪 測試期：全裝備開放＋戰技大招無CD無消耗，自由換武器連放比較！");
  },3400);
}
/* 死亡不再整場重置：倒下後直接在風之神像復活，
   生命全滿、等級／裝備／委託等進度全部保留。 */
var deathReviveTimer=null;
function gameOver(){
  if(G.over)return;
  G.over=true;G.hp=0;G.swimming=false;updateHUD();
  Bus.emit("player:death",{});
  /* 倒下時大招／終結構裝全部淡出回收，不留在原地 */
  if(ultState){clearUltConstructs(ultState);ultState=null;}
  clearFinisher();
  fireLight.intensity=0;$("ultFlash").style.opacity="0";
  SFX.die();SFX.deathSting();
  burst(new THREE.Vector3(G.px,G.py+1.4,G.pz),0xffffff,50,4,1.2,0.4,5);
  hero.group.rotation.x=-Math.PI/2.3;
  toast(sanitizeNickname(G.nickname)+"倒下了……風之神像的光芒包覆了你");
  /* 死亡畫面：深藍淡出＋金邊面板；可按鈕立即復活，4.2 秒後自動復活 */
  if(typeof showDeathOverlay==="function")showDeathOverlay();
  clearTimeout(deathReviveTimer);
  deathReviveTimer=setTimeout(reviveAtStatue,4200);
}
function reviveAtStatue(){
  if(!G.over)return;
  clearTimeout(deathReviveTimer);deathReviveTimer=null;
  if(typeof hideDeathOverlay==="function")hideDeathOverlay();
  G.px=SPAWN_X;G.pz=SPAWN_Z;G.py=groundH(SPAWN_X,SPAWN_Z);G.vy=0;G.face=Math.PI;
  G.vx=0;G.vz=0;G.dashT=0;G.gliding=false;hero.glider.visible=false;
  G.combo=0;G.comboT=0;updateComboHud();G.atkAnim=0;G.skillAnim=0;G.ultAnim=0;
  hero.group.rotation.x=0;hero.group.visible=true;
  recalcStats();G.hp=G.maxHp;G.stamina=100;G.invuln=2.5;G.over=false;
  G.zoneId="plain";$("zoneName").textContent="📍 🌿 風之原野";
  clearSafeArrival(0,-9);   /* 神像周圍同樣是安全區 */
  G.camYaw=G.face+Math.PI;
  camera.position.set(G.px+Math.sin(G.camYaw)*G.camDist,G.py+4,
    G.pz+Math.cos(G.camYaw)*G.camDist);
  burst(new THREE.Vector3(G.px,G.py+1.2,G.pz),0x5eead4,46,3,1.1,0.4,4);
  ringFx(new THREE.Vector3(G.px,G.py,G.pz),0x5eead4,4.5,0.9,G.py+0.15);
  if(typeof lightBeamFx==="function")lightBeamFx(G.px,G.pz,8,1.4,1.4);
  SFX.reviveChime();
  Bus.emit("player:revive",{});
  toast("🕊️ 在風之神像復活，生命全回復（進度保留）");
  updateHUD();saveGame();
}
function resetGame(){
  enemies.forEach(function(e){scene.remove(e.group);disposeObj(e.group)});
  enemies.length=0;
  projectiles.forEach(function(p){scene.remove(p.mesh);disposeObj(p.mesh)});
  projectiles.length=0;
  pickups.forEach(function(p){if(!p.taken){scene.remove(p.group);disposeObj(p.group)}});
  pickups.length=0;
  chests.forEach(function(ch){scene.remove(ch.group);disposeObj(ch.group)});
  chests.length=0;
  colliders=colliders.filter(function(c){return !c.chest;});
  respawnQueue.length=0;updateBossRespawnHud();
  G.px=SPAWN_X;G.pz=SPAWN_Z;G.py=groundH(SPAWN_X,SPAWN_Z);G.vy=0;G.face=Math.PI;
  G.hp=1200;G.maxHp=1200;G.stamina=100;G.energy=35;
  G.level=1;G.xp=0;G.xpNeed=100;G.atk=95;
  G.gems=0;G.coins=0;G.kills=0;G.stars=0;G.wave=1;
  G.atkBuffT=0;G.shield=0;G.shieldT=0;closeShop();
  playerProjectiles.forEach(function(pp){scene.remove(pp.mesh);disposeObj(pp.mesh)});playerProjectiles.length=0;
  INV=testInventory();   /* 測試期：重置後仍全裝備擁有 */
  G.zoneId="plain";G.zonesVisited={plain:true};G.killStreak=0;
  $("zoneName").textContent="📍 🌿 風之原野";
  G.charId="lanyin";G.nickname="冒險者";
  hero.setCharacterVisual(charById("lanyin"));updateCharacterLabels();
  recalcStats();applyEquipmentVisuals();
  G.combo=0;G.comboT=0;G.comboNext=-1;G.atkBuffered=false;G.atkAnim=0;G.hitStop=0;
  G.atkCd=0;G.skillCd=0;G.ultAnim=0;G.invuln=0;G.gliding=false;
  clearFinisher();updateComboHud();
  G.vx=0;G.vz=0;G.dashT=0;G.bank=0;G.lean=0;G.fovKick=0;
  if(ultState)clearUltConstructs(ultState);
  ultState=null;fireLight.intensity=0;$("ultFlash").style.opacity="0";
  G.ultCineT=0;closeSettings();
  skillState=null;windLight.intensity=0;$("skillFlash").style.opacity="0";G.skillAnim=0;
  setGlow(idleGlowColor,idleGlowIntensity());hero._glow=null;
  G.questIdx=0;G.questCount=0;G.golemDown=false;G.grounded=true;
  /* 第二批進度重置（音量設定保留，不隨新遊戲清掉） */
  G.board=null;G.tutorial={done:{}};G.codex={};G.achievements={};
  G.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
  G.swimming=false;G.boardOpen=false;
  if(typeof hideDeathOverlay==="function")hideDeathOverlay();
  if(typeof hideTutorialSnack==="function")hideTutorialSnack();
  hero.glider.visible=false;hero.group.rotation.x=0;hero.group.visible=true;
  starSeq=0;   /* 星輝重新編號，與新存檔一致 */
  placeWorldItems();
  spawnInitial();
  updateHUD();updateQuest();
}
$("startBtn").addEventListener("click",startButtonAction);
$("btnRevive").addEventListener("click",function(){audio();reviveAtStatue();});
$("changeCharBtn").addEventListener("click",function(){audio();openCharacterSelect("change");});
/* 重新開始：二次確認才清存檔，避免誤觸 */
var newGameArmT=0;
$("newGameBtn").addEventListener("click",function(){
  var btn=$("newGameBtn"),now=Date.now();
  if(now<newGameArmT){
    newGameArmT=0;btn.classList.remove("confirm");btn.textContent="重新開始";
    openCharacterSelect("restart"); /* 確認暱稱後才清存檔，取消可保留原進度 */
  }else{
    newGameArmT=now+3500;btn.classList.add("confirm");
    btn.textContent="確定清除存檔？再按一次";
    setTimeout(function(){
      if(Date.now()>=newGameArmT){
        btn.classList.remove("confirm");btn.textContent="重新開始";
      }
    },3600);
  }
});

