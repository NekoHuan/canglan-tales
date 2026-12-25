/* 《蒼嵐物語》js/state.js — 狀態層：全域狀態 G（所有權在此建立）、拾取物、HUD。
   依賴：core/world。對外：G、toast、updateHUD、addPickup。存讀在 save.js、套用在 main/start.js。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 拾取物與寶箱 ================= */
var pickups=[],chests=[],starSeq=0;   /* 星輝編號供存檔記錄已收集 */
function addPickup(kind,x,z){
  var g=new THREE.Group(),y=groundH(x,z);
  if(kind==="apple"){
    g.add(sph(0.21,0xe63946,0,0.42,0,1,0.92,1));
    g.add(cyl(0.025,0.035,0.2,0x6b4423,0,0.66,0,6));
    var leaf=sph(0.11,0x3f9e4d,0.1,0.68,0,1,0.4,0.6);leaf.rotation.z=-0.5;g.add(leaf);
  }else if(kind==="star"){ /* 星輝 */
    var star=new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
      new THREE.MeshStandardMaterial({color:0x67e8f9,emissive:0x0891b2,emissiveIntensity:1.2,roughness:0.15}));
    star.position.y=1.15;g.add(star);
    var halo=new THREE.Mesh(new THREE.TorusGeometry(0.52,0.035,8,26),
      new THREE.MeshBasicMaterial({color:0xa5f3fc,transparent:true,opacity:0.8}));
    halo.rotation.x=Math.PI/2.4;halo.position.y=1.15;g.add(halo);
    g.userData.spin=true;
  }else{ /* 能量微粒 */
    var orb=new THREE.Mesh(new THREE.SphereGeometry(0.16,12,10),
      new THREE.MeshStandardMaterial({color:0xc4b5fd,emissive:0x8b5cf6,emissiveIntensity:1.4}));
    orb.position.y=0.75;g.add(orb);
  }
  g.position.set(x,y,z);scene.add(g);
  pickups.push({kind:kind,group:g,x:x,z:z,t:rand(0,TAU),taken:false,
    sid:kind==="star"?starSeq++:-1});
}
function addChest(x,z,rich){
  var g=new THREE.Group(),y=groundH(x,z);
  g.add(box(1.05,0.55,0.72,rich?0x8a5a1e:0x7a4a24,0,0.3,0));
  var lid=new THREE.Group();lid.position.set(0,0.58,-0.36);
  var lidMesh=box(1.05,0.3,0.72,rich?0xa8722a:0x8f5a2e,0,0.15,0.36);lid.add(lidMesh);
  g.add(lid);
  g.add(box(0.16,0.24,0.08,0xfbbf24,0,0.52,0.39));
  g.add(box(1.09,0.1,0.76,0xd9a441,0,0.58,0));
  g.position.set(x,y,z);g.rotation.y=rand(0,TAU);
  scene.add(g);colliders.push({x:x,z:z,r:0.75,h:1.2,chest:true});
  chests.push({group:g,lid:lid,x:x,z:z,rich:!!rich,opened:false,anim:0,
    cid:chests.length});   /* 編號供存檔記錄已開寶箱 */
}
/* 星輝、寶箱、蘋果散布六區：越遠的區域獎勵越好 */
function placeWorldItems(){
  var i,p;
  for(i=0;i<22;i++){p=scatterPos(8,225);addPickup("apple",p.x,p.z);}
  [[26,18],[-34,-30],[12,-62],[40,66],                       /* 原野 */
   [-128,-66],[-158,-96],                                     /* 森林 */
   [-94,76],[-152,128],                                      /* 湖畔 */
   [8,-172],[56,-196],                                        /* 雪原 */
   [146,76],[196,128],                                        /* 火山 */
   [118,-92],[152,-128]].forEach(function(q){                 /* 遺跡 */
    addPickup("star",q[0],q[1]);
  });
  addChest(124,-110,true);       /* 遺跡珍貴寶箱 */
  addChest(-94,128,false);      /* 湖邊 */
  addChest(-146,-58,false);      /* 森林深處 */
  addChest(52,-178,true);        /* 雪原 */
  addChest(150,124,true);        /* 火山 */
  p=scatterPos(24,55);addChest(p.x,p.z,false);
  p=scatterPos(60,110);addChest(p.x,p.z,false);
  p=scatterPos(110,180);addChest(p.x,p.z,true);
}
placeWorldItems();

/* ================= 🧪 測試模式 =================
   TEST_MODE=true 期間：戰技與大招 0 秒 CD、完全不消耗能量，可無限連放，
   方便逐把武器辨識比較普攻／戰技／大招動畫；商店全裝備開放（見 testInventory）。
   【正式版／電腦安裝檔備註】交付前必須主動提醒使用者，並把 TEST_MODE 改回 false
   （恢復 ELEM 內的戰技 CD 與大招 100 能量消耗），同時清空測試裝備只留初始狀態，
   武器等級／突破／精煉與養成材料、同名武器、測試貨幣也一併清空回初始。 */
var TEST_MODE=true;

/* ================= 遊戲狀態 ================= */
/* 出生點＝風鈴村南城門外小徑（26,56），面朝城門與城鎮全景，背後鏡頭淨空；
   選角進入世界/重新開始在此出生，死亡復活回中央廣場噴泉南側（26,24.5）。
   風之神像在城外西北（0,-9）。 */
var STATUE_X=0,STATUE_Z=-9,SPAWN_X=26,SPAWN_Z=56,REVIVE_X=26,REVIVE_Z=24.5;
var G={
  playing:false,over:false,time:0,charId:"lanyin",nickname:"冒險者",
  px:SPAWN_X,pz:SPAWN_Z,py:0,vy:0,face:Math.PI,grounded:true,gliding:false,
  hp:1200,maxHp:1200,stamina:100,energy:35,level:1,xp:0,xpNeed:100,
  atk:95,gems:0,coins:0,kills:0,stars:0,wave:1,
  combo:0,comboT:0,comboNext:-1,comboWindow:1,atkCd:0,atkAnim:0,atkDur:0.34,atkBuffered:false,hitStop:0,
  skillCd:0,skillAnim:0,ultAnim:0,hurtT:0,invuln:0,dashT:0,
  vx:0,vz:0,ix:0,iz:0,coyoteT:0,jumpBufT:0,dashCd:0,dashX:0,dashZ:1,dashTotal:0.32,dashPeak:24,ghostT:0,
  bank:0,lean:0,landT:0,fovKick:0,sprinting:false,
  camYaw:Math.PI,camPitch:0.30,camDist:10.2,shake:0,
  questIdx:0,questCount:0,golemDown:false,zoneId:"plain",zonesVisited:{plain:true},killStreak:0,skillDur:1.18,ultElemCur:"fire",
  shopOpen:false,forgeOpen:false,settingsOpen:false,growOpen:false,bagOpen:false,mapOpen:false,boardOpen:false,ultDurCur:2.35,ultCineT:0,atkBuffT:0,critBonus:0,defPct:0,speedMul:1,energyMul:1,shield:0,shieldT:0,
  /* 第二批（體驗）：游泳/委託板/教學/圖鑑/成就（存檔 v2，邏輯在 progression.js） */
  swimming:false,swimT:0,
  board:null,                       /* ensureBoard() 懶生成（每日+區域委託） */
  tutorial:{done:{}},               /* 首次操作提示已看標記 */
  codex:{},                         /* 怪物 id → 擊敗次數（>0 解鎖圖鑑） */
  achievements:{},                  /* 成就 id → 解鎖時間戳 */
  stats:{chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0}
};
G.py=groundH(G.px,G.pz);
function questEvent(ev){
  var q=QUESTS[G.questIdx];
  if(!q||q.event!==ev)return;
  G.questCount++;
  if(G.questCount>=q.need&&G.questIdx<QUESTS.length-1){
    G.questIdx++;G.questCount=0;
    if(QUESTS[G.questIdx].event==="boss"&&G.golemDown){G.questIdx++;G.questCount=0;}
    G.gems+=30;G.coins+=120;
    toast("委託完成！星石 +30 · 金幣 +120");
    SFX.chest();updateHUD();saveGame();
  }
  updateQuest();
}
function updateQuest(){
  var q=QUESTS[G.questIdx];
  $("questText").textContent=q.text;
  $("questProg").textContent=q.need>900?"已擊敗 "+G.kills+" 隻":(G.questCount+" / "+q.need);
}
var toastTimer=null;
function toast(msg){
  var t=$("toast");t.textContent=msg;t.style.opacity="1";
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){t.style.opacity="0"},2600);
}
function updateHUD(){
  $("hpFill").style.width=clamp(G.hp/G.maxHp*100,0,100)+"%";
  $("hpFill").style.background=G.hp/G.maxHp<0.28?"linear-gradient(90deg,#dc2626,#f97316)":"linear-gradient(90deg,#22c55e,#a3e635)";
  $("stFill").style.width=clamp(G.stamina,0,100)+"%";
  $("uiHp").textContent=Math.ceil(Math.max(0,G.hp))+" / "+G.maxHp;
  $("uiLv").textContent="Lv."+G.level;
  $("uiShield").style.display=G.shield>0?"block":"none";
  if(G.shield>0)$("uiShield").textContent="🛡️"+Math.ceil(G.shield);
  var healCnt=INV.potions.p_heal+INV.potions.p_heal2;
  $("potionCnt").textContent=healCnt;
  $("btnPotion").classList.toggle("empty",healCnt<=0);
  $("buffTag").style.display=G.atkBuffT>0?"flex":"none";
  if(G.atkBuffT>0)$("buffT").textContent=Math.ceil(G.atkBuffT);
  $("btnUlt").classList.toggle("ready",TEST_MODE?G.playing:G.energy>=100);
  $("btnUlt").style.setProperty("--energy",(TEST_MODE?100:clamp(G.energy,0,100))+"%");
  /* 受擊/低血 vignette 由主迴圈平滑驅動（見 updateHurtVignette），不在此硬切 */
}
