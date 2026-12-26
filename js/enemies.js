/* 《蒼嵐物語》js/enemies.js — 敵人層：生成、傷害結算、玩家受擊；經 Bus 發 enemy:hit/player:hurt。
   依賴：data(MONSTER_TYPES/ZONE_POOLS)、fx。對外：enemies、damageEnemy、spawnEnemy。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 敵人 ================= */
var enemies=[],projectiles=[];
/* 重生系統：營地小怪約 19–27 秒重生、Boss 領完星輝之花約 5 秒重生沉睡，
   比舊版波次刷新快約一半，但不會瞬間刷在玩家臉上——玩家太靠近重生點時延後。 */
var respawnQueue=[];
/* Boss 重生秒數見 CFG.enemy.bossRespawn（領完星輝之花後） */
/* 競技場淨空（原神式）：場地＋緩衝帶內不生成/重生/巡邏小怪與精英，
   場內只有 Boss 本體；邊界不用空氣牆，靠行為脫戰（enemy-behavior）。 */
var BOSS_ARENA_CLEAR_PAD=16;   /* 場地半徑外再加的緩衝帶 */
function bossArenaAt(x,z,pad){
  for(var i=0;i<BOSS_ARENAS.length;i++){var a=BOSS_ARENAS[i];
    if(Math.hypot(x-a.x,z-a.z)<a.r+(pad||0))return a;}
  return null;
}
function pushOutOfBossArenas(x,z,pad){
  var a=bossArenaAt(x,z,pad||0);
  if(!a)return{x:x,z:z};
  var dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
  if(d<0.01){dx=1;dz=0;d=1;}
  var rr=a.r+(pad||0)+1.5;
  return{x:a.x+dx/d*rr,z:a.z+dz/d*rr};
}
function spawnEnemy(type,x,z,elite,opts){
  opts=opts||{};
  var def=MONSTER_TYPES[type];
  var isBoss=!!opts.boss;
  /* 安全區守衛：精英／Boss 生成點（＝重生點 home）一律在圈外；
     小怪可以進傳送門圈，但不貼著傳送門／抵達點／神像生成，
     且所有怪物都不生成在風鈴村裡。 */
  if(elite||isBoss){
    var safeQ=pushOutOfSafe(x,z,4);x=safeQ.x;z=safeQ.z;
  }else{
    var vilQ=pushOutOfVillage(x,z,1.5);x=vilQ.x;z=vilQ.z;
    var anchors=[{x:0,z:-9}];
    PORTALS.forEach(function(pt){anchors.push({x:pt.x,z:pt.z});anchors.push({x:pt.dx,z:pt.dz});});
    anchors.forEach(function(a){
      var dx=x-a.x,dz=z-a.z,d=Math.hypot(dx,dz);
      if(d<15){
        if(d<0.01){var ra=rand(0,TAU);dx=Math.cos(ra);dz=Math.sin(ra);d=1;}
        x=a.x+dx/d*16;z=a.z+dz/d*16;
      }
    });
  }
  if(!isBoss){var arenaQ=pushOutOfBossArenas(x,z,BOSS_ARENA_CLEAR_PAD);x=arenaQ.x;z=arenaQ.z;}
  var scale=(isBoss?CFG.enemy.bossScale:(elite?CFG.enemy.eliteScale:1))*rand(0.94,1.08);
  var hpMul=isBoss?(1+(G.wave-1)*CFG.enemy.waveHpBoss):(1+(G.wave-1)*CFG.enemy.waveHp)*(elite?CFG.enemy.eliteHpMul:1);
  var group=def.build();
  group.scale.setScalar(scale);
  var y=groundH(x,z)+(def.flying?2.3:0);
  group.position.set(x,y,z);
  scene.add(group);
  var elem=BOSS_ELEM[type]||ZONE_ELEM[zoneAt(x,z).id]||"wind";
  var zonePower0=zoneAt(x,z).power||1;
  /* 敵人等級（原神式頭頂 Lv.）：依區域強度/階級/波次推導，只顯示不改數值 */
  var level=Math.max(1,Math.round(1+(zonePower0-1)*16+(elite?4:0)+(isBoss?7:0)+(G.wave-1)*2));
  /* 模型分層＋元素核心＋精英/Boss 金冠飾（視覺辨識，頭上不寫字） */
  if(typeof mPolish==="function")mPolish(group,def,elem,elite||isBoss,isBoss);
  var bar=hpBarSprite(level);
  bar.sprite.position.y=def.barY+0.12;
  if(isBoss)bar.sprite.scale.set(2.3,0.71,1);
  else if(elite)bar.sprite.scale.set(1.85,0.57,1);
  group.add(bar.sprite);
  var elemIcon=elemIconSprite(elem);
  elemIcon.position.y=def.barY+0.52;
  group.add(elemIcon);
  if(elite||isBoss){
    var ring=new THREE.Mesh(telegraphPolarGeo(def.radius*1.25,def.radius*1.5),
      fxConformMat(new THREE.MeshBasicMaterial({color:isBoss?0xa855f7:0xf59e0b,transparent:true,opacity:0.85,
        side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),0.14));
    ring.renderOrder=11;ring.frustumCulled=false;
    group.add(ring);
    group.userData.tierRing=ring;
  }
  /* 區域強度分級：依生成位置所在區域，血量×power、攻擊×(1+(power-1)*0.7)，
     與五段怪物強度倍率疊乘；原野（神像附近）power=1 最弱。 */
  var zonePower=zoneAt(x,z).power||1;
  var e={type:type,def:def,group:group,bar:bar,elem:elem,elemIcon:elemIcon,
    x:x,z:z,y:y,scale:scale,zonePower:zonePower,level:level,auraT:0,auraElem:elem,
    hp:def.hp*hpMul*diff().hp*zonePower,maxHp:def.hp*hpMul*diff().hp*zonePower,
    atk:def.atk*(1+(G.wave-1)*CFG.enemy.waveAtk)*(elite&&!isBoss?CFG.enemy.eliteAtkMul:1)*diff().atk*(1+(zonePower-1)*CFG.enemy.zoneAtkFactor),
    face:rand(0,TAU),state:"idle",t:rand(0,TAU),atkCd:rand(0.4,1.2),windup:0,
    flash:0,knockX:0,knockZ:0,elite:!!elite||isBoss,boss:isBoss,dead:false,deathT:0,
    homeX:x,homeZ:z,camp:!!opts.camp,atkCount:0,chargeT:0,leapT:0,leapVy:0,leapY:0,
    burnT:0,burnTick:0,burnDps:0,slowT:0,freezeT:0,stunT:0,rootT:0,armorBreakT:0,
    wanderT:rand(1,4),wanderA:rand(0,TAU),
    bossState:isBoss?"sleeping":null,coreExposeT:0,
    skillCd:rand(3.2,4.6),skillIdx:0,telegraph:null};
  bar.draw(1);
  if(typeof ebInit==="function")ebInit(e);
  enemies.push(e);
  if(!isBoss)burst(new THREE.Vector3(x,y+0.8,z),elite?0xf59e0b:0xa78bfa,
    elite?30:16,2.8,0.65,0.36,3);
  else if(elite)ringFx(new THREE.Vector3(x,y,z),0xf59e0b,4.2,0.8,groundH(x,z)+0.18);
  return e;
}
/* 每區怪物池：波次增援依玩家所在區域出怪 */
function clampWorld(x,z){
  var d=Math.hypot(x,z),max=CFG.world.radius-22;
  if(d>max){x*=max/d;z*=max/d;}
  return {x:x,z:z};
}
function spawnWave(n){
  var pool=ZONE_POOLS[zoneAt(G.px,G.pz).id]||ZONE_POOLS.plain;
  var pSafe=playerInSafe();
  for(var i=0;i<n;i++){
    /* 玩家在傳送門安全圈內時，波次增援一律刷在圈外，不塞滿安全區 */
    var q=null;
    for(var t=0;t<14;t++){
      var a=rand(0,TAU),d=rand(26,40);
      var cand=clampWorld(G.px+Math.cos(a)*d,G.pz+Math.sin(a)*d);
      if(Math.hypot(cand.x-G.px,cand.z-G.pz)<24)continue;
      if(pSafe&&safeSpotAt(cand.x,cand.z,2))continue;
      if(villageSpotAt(cand.x,cand.z,2))continue;   /* 增援不刷進村 */
      if(bossArenaAt(cand.x,cand.z,BOSS_ARENA_CLEAR_PAD))continue;     /* 增援不刷進 Boss 場地＋緩衝帶 */
      q=cand;break;
    }
    if(!q){
      var a2=rand(0,TAU);
      q=clampWorld(G.px+Math.cos(a2)*34,G.pz+Math.sin(a2)*34);
      if(pSafe)q=pushOutOfSafe(q.x,q.z,3);
      q=pushOutOfVillage(q.x,q.z,3);
      q=pushOutOfBossArenas(q.x,q.z,BOSS_ARENA_CLEAR_PAD);
    }
    spawnEnemy(pool[randi(0,pool.length-1)],q.x,q.z,false);
  }
}
function spawnInitial(){
  /* 六區固定營地：探索到哪都有怪打，死了約 20 秒重生。
     佈點原則（傳送門安全圈）：每座傳送門安全圈內只留 2–3 隻小怪，
     且離抵達點 25 以上（不會一落地就被追）；其餘營地都在圈外。
     精英領地離抵達點 43 以上、Boss 61 以上，超出仇恨範圍。 */
  var camps=[
    ["slime",58,36],["slime",-20,14],["slime",6,38],["maskbeast",-34,30],
    ["maskbeast",-38,8],["wolf",30,-14],["wolf",46,6],["shroom",-30,-24],
    /* 翠影森林（圈內：野豬／毒蛛／蕈獸各一） */
    ["boar",-104,-48],["boar",-128,-112],["boar",-166,-58],["spider",-150,-52],
    ["spider",-118,-84],["shroom",-128,-118],["maskbeast",-150,-34],
    /* 星湖湖畔（圈內：巨蟹／浮游魔眼各一） */
    ["crab",-92,78],["crab",-172,112],["crab",-126,186],["frog",-88,92],
    ["frog",-158,92],["frog",-110,62],["eye",-132,142],
    /* 霜雪高原（傳送門在南側入口，圈內：冰企鵝／魔狼各一） */
    ["penguin",-18,-164],["penguin",82,-176],["penguin",-6,-150],
    ["snowman",-30,-196],["snowman",84,-156],["wolf",58,-138],
    /* 熔火火山（傳送門在西南入口，圈內：熔岩史萊姆／面具獸各一） */
    ["lavaslime",148,62],["lavaslime",220,66],["lavaslime",146,158],
    ["imp",124,118],["imp",226,78],["maskbeast",108,98],
    /* 古代遺跡（傳送門在西南入口，圈內：骷髏劍士／蕈獸各一） */
    ["skeleton",78,-118],["skeleton",184,-90],["skeleton",104,-170],
    ["eye",76,-132],["eye",190,-138],["shroom",122,-62]
  ];
  camps.forEach(function(c){spawnEnemy(c[0],c[1],c[2],false,{camp:true});});
  /* 每區常駐一隻精英怪（皇冠標記、體型大、掉落好），死了 45 秒重生；
     領地都在傳送門安全圈外深處，不會守在傳送點旁 */
  [["wolf",40,-20],["boar",-112,-104],["crab",-128,102],
   ["snowman",76,-150],["imp",168,58],["skeleton",88,-158]
  ].forEach(function(c){spawnEnemy(c[0],c[1],c[2],true,{camp:true});});
  /* 五隻區域 Boss（風之原野為新手區，無 Boss；領地皆在安全圈外深處，
     離傳送抵達點 61 以上） */
  BOSS_ARENAS.forEach(function(a){
    spawnEnemy(a.type,a.x,a.z,false,{boss:true,camp:true});
  });
}
function scheduleRespawn(e){
  if(e.boss){
    /* Boss 不走倒數重生：中央出現星輝之花，領完才重生（boss-arena.js） */
    updateBossRespawnHud();
  }else if(e.camp){
    respawnQueue.push({t:e.elite?45:rand(19,27),type:e.type,x:e.homeX,z:e.homeZ,
      camp:true,elite:e.elite});
  }
}
function updateBossRespawnHud(){
  var bosses=respawnQueue.filter(function(r){return r.boss;});
  var el=$("bossRespawn");
  if(!bosses.length){el.style.display="none";return;}
  el.style.display="block";
  el.textContent=bosses.map(function(r){
    return "⏳ "+r.name+" 重生 "+Math.ceil(r.t)+" 秒";
  }).join("　·　");
}
function updateRespawns(dt){
  var hudDirty=false;
  for(var i=respawnQueue.length-1;i>=0;i--){
    var r=respawnQueue[i];
    r.t-=dt;
    if(r.boss)hudDirty=true;
    if(r.t>0)continue;
    if(r.wave){ /* 波次增援 */
      respawnQueue.splice(i,1);
      if(G.playing)spawnWave(r.wave);
      continue;
    }
    if(r.eliteSpawn){
      respawnQueue.splice(i,1);
      if(G.playing){
        var pool=ZONE_POOLS[zoneAt(G.px,G.pz).id]||ZONE_POOLS.plain;
        /* 波次精英不刷進傳送門安全圈，也不貼著玩家出現 */
        var q=null;
        for(var t=0;t<14;t++){
          var a=rand(0,TAU);
          var cand=clampWorld(G.px+Math.cos(a)*30,G.pz+Math.sin(a)*30);
          if(Math.hypot(cand.x-G.px,cand.z-G.pz)<28)continue;
          if(safeSpotAt(cand.x,cand.z,6))continue;
          if(bossArenaAt(cand.x,cand.z,BOSS_ARENA_CLEAR_PAD))continue;
          q=cand;break;
        }
        if(!q){
          var a2=rand(0,TAU);
          q=pushOutOfSafe(G.px+Math.cos(a2)*34,G.pz+Math.sin(a2)*34,6);
          q=clampWorld(q.x,q.z);
          q=pushOutOfBossArenas(q.x,q.z,BOSS_ARENA_CLEAR_PAD);
        }
        var we=spawnEnemy(pool[randi(0,pool.length-1)],q.x,q.z,true);
        toast("精英"+we.def.name+"出現！");
      }
      continue;
    }
    /* 不刷在玩家臉上：太靠近就等玩家離開再重生 */
    if(Math.hypot(G.px-r.x,G.pz-r.z)<(r.boss?26:20)){r.t=2.5;continue;}
    respawnQueue.splice(i,1);
    var spawned=spawnEnemy(r.type,r.x,r.z,!!r.elite,{boss:r.boss,camp:true});
    if(r.boss){
      toast("⚠️ 「"+r.name+"」已重生！");
      SFX.slam();
    }else if(r.elite&&Math.hypot(G.px-r.x,G.pz-r.z)<70){
      toast("精英"+spawned.def.name+"已重生（"+zoneAt(r.x,r.z).name+"）");
    }
  }
  if(hudDirty)updateBossRespawnHud();
}
function damageEnemy(e,dmg,crit,knock,fromAngle,wind){
  if(e.dead)return;
  if(e.boss&&(e.bossState==="sleeping"||e.bossState==="returning")&&typeof wakeBoss==="function")wakeBoss(e,true); /* 先手攻擊永遠喚醒，不受脫戰冷卻 */
  /* 元素克制結算：克制 ×1.5／被克制 ×0.7，破防中再 ×1.25 */
  var match=weaponMatch(e.elem);
  dmg*=match.mul;
  if(e.armorBreakT>0)dmg*=CFG.combat.armorBreakMul;
  e.hp-=dmg;e.flash=0.14;e.hitSquash=1;
  if(!playerInVillage())e.state="chase";
  e.bar.draw(e.hp/e.maxHp);
  e.auraT=2.6;e.auraElem=(typeof wind==="string")?wind:e.elem;
  var pos=e.group.position.clone();pos.y+=e.def.barY*e.scale*0.82;
  var cls=crit?"crit":(typeof wind==="string"?wind:(wind?"wind":""));
  var dmgCls=cls+(match.kind==="strong"?" strong":(match.kind==="weak"?" weak":""));
  dmgNum(pos,String(Math.round(dmg)),dmgCls);
  if(match.kind!=="even"&&G.time-(e._matchT||-9)>0.9){
    e._matchT=G.time;
    var mp=pos.clone();mp.y+=0.55;
    dmgNum(mp,match.kind==="strong"?"克制！":"被克制…",
      match.kind==="strong"?"matchUp":"matchDown");
  }
  if(cls==="fire")fireBurst(pos,crit?16:9,2.4,0.55,0.36,3.4);
  else if(cls==="wind")windBurst(pos,crit?16:10,2.6,0.5,0.34,3.2);
  else if(cls==="ice"||cls==="thunder"||cls==="light"||cls==="water"||cls==="grass"||cls==="rock")
    elemBurst(pos,cls,crit?16:10,2.6,0.5,0.36,3.2);
  else burst(pos,crit?0xffd34d:0xffffff,crit?14:7,2.6,0.4,0.26,2.6);
  /* 命中複合層：閃光＋形狀碎片＋衝擊環＋光源（暴擊/克制加大） */
  hitFx(pos,(typeof wind==="string")?wind:"wind",crit||match.kind==="strong");
  Bus.emit("enemy:hit",{enemy:e,elem:(typeof wind==="string")?wind:"wind",big:crit||match.kind==="strong",crit:crit});
  if(knock){
    var kb=e.boss?knock*CFG.enemy.knockResistBoss:(e.elite?knock*CFG.enemy.knockResistElite:knock); /* 霸體抗擊退 */
    e.knockX+=Math.sin(fromAngle)*kb;
    e.knockZ+=Math.cos(fromAngle)*kb;
  }
  if(typeof ebOnDamaged==="function")ebOnDamaged(e,dmg,crit,knock,fromAngle);
  G.energy=clamp(G.energy+(crit?CFG.combat.energyGainCrit:CFG.combat.energyGain)*(G.energyMul||1),0,100);
  if(e.hp<=0)killEnemy(e);
  updateHUD();
}
function killEnemy(e){
  e.dead=true;e.deathT=0;
  if(e.telegraph)clearTelegraph(e);
  if(typeof ebClearSkill==="function")ebClearSkill(e);
  G.kills++;
  G.energy=clamp(G.energy+(e.boss?25:(e.elite?CFG.combat.energyGainElite:CFG.combat.energyGainKill))*(G.energyMul||1),0,CFG.combat.ultCost);
  /* 獎勵同步區域強度：越強的區域金幣／經驗／星石／材料越多 */
  var rw=diff().reward*(1+((e.zonePower||1)-1)*CFG.enemy.rewardZoneFactor);
  G.coins+=Math.round(e.def.coins*(e.boss?2:(e.elite?6:1))*rw);
  G.xp+=Math.round(e.def.xp*(e.boss?2:(e.elite?4:1))*rw*(1+charPassive("xp")));
  SFX.die();
  var pos=e.group.position.clone();pos.y+=0.9;
  burst(pos,0xc4b5fd,26,3.4,0.8,0.36,3.6);
  if(typeof ebDeathFx==="function")ebDeathFx(e,pos);
  burst(pos,0xfbbf24,14,2.6,0.7,0.3,3);
  ringFx(e.group.position,0xa78bfa,2.4,0.5);
  if(!e.boss&&Math.random()<0.4)addPickup("energy",e.x+rand(-0.6,0.6),e.z+rand(-0.6,0.6));
  if(!e.boss&&Math.random()<0.22)addPickup("apple",e.x+rand(-1,1),e.z+rand(-1,1));
  /* 武器養成材料掉落：小怪精鍛礦（飄字不洗版）；精英/Boss 突破核＋同名武器 */
  if(!e.boss&&!e.elite&&Math.random()<Math.min(0.9,0.35*rw)){
    var oreN=1+(rw>=1.9&&Math.random()<0.5?1:0)+(rw>=3.6?1:0);
    INV.mats.ore+=oreN;
    var op=pos.clone();op.y+=0.7;
    dmgNum(op,"⛏️精鍛礦+"+oreN,"heal");
  }
  if(e.boss){
    /* 原神式獎勵流程：掉落不噴一地，場地中央出現星輝之花，
       走過去互動一次領齊（對應元素武器必掉維持）；委託/圖鑑/成就
       計數在擊敗時照常記（下方 questEvent/recordKill）。 */
    e.bossState="defeated";
    if(typeof spawnBossFlower==="function")spawnBossFlower(e,rw);
    toast("🏆 擊敗「"+e.def.name+"」！星輝之花出現了");
    burst(pos,0xfbbf24,70,5,1.2,0.46,6);
    ringFx(e.group.position,0xfbbf24,8,1);
    G.golemDown=true;questEvent("boss");
  }else if(e.elite){
    var eliteGems=Math.round(35*rw);
    G.gems+=eliteGems;
    var eliteLoot=[grantOre(Math.round(3*rw)),
      grantCore(e.elem,Math.max(1,Math.round(rw*0.8)))];
    if(Math.random()<Math.min(0.85,0.3*rw))eliteLoot.push(grantRandomCore());
    if(Math.random()<0.18)eliteLoot.push(grantRandomEquipment(e.elem));
    toast("擊敗精英"+e.def.name+"！星石 +"+eliteGems+"・"+eliteLoot.join("・"));
    addPickup("apple",e.x+rand(-1,1),e.z+rand(-1,1));
    addPickup("energy",e.x+rand(-0.8,0.8),e.z+rand(-0.8,0.8));
    burst(pos,0xf59e0b,44,4.2,0.95,0.42,5);
    ringFx(e.group.position,0xf59e0b,4.6,0.8);
  }
  questEvent("kill");
  if(typeof recordKill==="function")recordKill(e); /* 圖鑑/委託板/成就 */
  Bus.emit("enemy:kill",{enemy:e});
  scheduleRespawn(e);
  var leveledTo=0;
  while(G.xp>=G.xpNeed){
    G.xp-=G.xpNeed;G.level++;G.xpNeed=Math.round(G.xpNeed*CFG.enemy.xpGrowth);
    G.atk+=CFG.enemy.atkPerLevel;recalcStats();
    G.hp=Math.min(G.maxHp,G.hp+G.maxHp*CFG.enemy.levelHealFrac);
    leveledTo=G.level;
  }
  if(leveledTo){
    /* 升級演出：光柱＋螺旋＋金色橫幅＋音效（多級只演一次最終等級） */
    SFX.levelBanner();
    if(typeof lightBeamFx==="function")lightBeamFx(G.px,G.pz,9,1.5,1.5);
    if(typeof helixFx==="function")
      helixFx(G.px,G.py,G.pz,"light",1.15,3.4,1.3,2.6);
    burst(new THREE.Vector3(G.px,G.py+1.4,G.pz),0xfde68a,42,3,1.1,0.38,5);
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),0xfbbf24,4.5,0.8,G.py+0.15);
    if(typeof showLevelBanner==="function")showLevelBanner(leveledTo);
    Bus.emit("player:levelup",{level:leveledTo});
    if(typeof checkAchievements==="function")checkAchievements();
  }
  /* 波次推進：每擊敗 CFG.enemy.waveSize 隻進一波，增援從 26 米外接近（不刷臉上） */
  G.killStreak++;
  if(G.killStreak>=CFG.enemy.waveSize&&G.playing){
    G.killStreak=0;
    G.wave++;
    toast("第 "+G.wave+" 波怪物接近中！（"+zoneAt(G.px,G.pz).name+"）");
    respawnQueue.push({t:1.1,wave:Math.min(4+G.wave,11)});
    if(G.wave%2===0)respawnQueue.push({t:2.6,eliteSpawn:true});
  }
  updateHUD();updateQuest();saveGame();   /* 含升級後保存 */
}
var _hurtMatchT=-9;
var hurtVigT=0;   /* 受擊邊緣紅暈強度 1→0 平滑衰減 */
/* 原神式低調受擊回饋：只有螢幕邊緣柔和紅暈浮現，中心完全透明，
   不做全屏閃；低血量時邊緣常駐淡淡紅暈並緩慢呼吸。 */
function updateHurtVignette(dt){
  hurtVigT=Math.max(0,hurtVigT-dt*2.2);
  var low=(G.playing&&G.hp/G.maxHp<0.3)?0.45+0.15*Math.sin(G.time*3.2):0;
  var hurt=hurtVigT*hurtVigT*(3-2*hurtVigT);   /* smoothstep 淡出 */
  $("vignette").style.opacity=String(Math.min(0.85,Math.max(low,hurt*0.8)));
}
function hurtPlayer(dmg,fromX,fromZ,src){
  if(!G.playing||G.invuln>0||G.over||anyMenuOpen())return;
  if(playerInVillage())return;   /* 風鈴村是安全區：怪物攻擊打不進村 */
  /* 元素克制（反向）：玩家克制怪物屬性時受傷 ×0.8，被克制 ×1.3 */
  var matchKind="even";
  if(src&&src.elem){
    var m=weaponMatch(src.elem);
    matchKind=m.kind;
    if(m.kind==="strong")dmg*=CFG.counter.strongTaken;
    else if(m.kind==="weak")dmg*=CFG.counter.weakTaken;
  }
  dmg=Math.max(1,Math.round(dmg*(1-(G.defPct||0))*rand(CFG.enemy.hurtDmgRand[0],CFG.enemy.hurtDmgRand[1])));
  /* 岩錘護盾先吸收傷害 */
  if(G.shield>0){
    var absorbed=Math.min(G.shield,dmg);
    G.shield-=absorbed;dmg-=absorbed;
    dmgNum(new THREE.Vector3(G.px,G.py+2.5,G.pz),"🛡️-"+Math.round(absorbed),"rock");
    if(dmg<=0){
      G.invuln=CFG.enemy.shieldInvuln;SFX.hit();updateHUD();return;
    }
  }
  G.hp-=dmg;G.hurtT=0.35;
  G.energy=clamp(G.energy+CFG.combat.energyGainHurt*(G.energyMul||1),0,CFG.combat.ultCost);
  /* 受擊擊退走衝量通道平滑推出（原本完全無擊退、或直接改座標都會跳） */
  if(typeof addImpulse==="function"&&fromX!==undefined){
    var kdx=G.px-fromX,kdz=G.pz-fromZ,kd=Math.hypot(kdx,kdz);
    if(kd>0.01)addImpulse(kdx/kd*2.6,kdz/kd*2.6);
  }G.invuln=CFG.enemy.hurtInvuln;hurtVigT=1;Bus.emit("player:hurt",{dmg:dmg});
  if(matchKind!=="even"&&G.time-_hurtMatchT>1.1){
    _hurtMatchT=G.time;
    dmgNum(new THREE.Vector3(G.px,G.py+2.75,G.pz),
      matchKind==="strong"?"克制抗性！":"被克制！受傷↑",
      matchKind==="strong"?"matchUp":"matchDown");
  }
  if(!reduced)G.shake=Math.max(G.shake,0.12);
  SFX.hurt();
  dmgNum(new THREE.Vector3(G.px,G.py+2.1,G.pz),"-"+dmg,"hurt");
  burst(new THREE.Vector3(G.px,G.py+1.2,G.pz),0xff7b7b,10,2.4,0.45,0.3,2.6);
  updateHUD();
  if(G.hp<=0){G.hp=0;gameOver();}
}
