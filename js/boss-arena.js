/* 《蒼嵐物語》js/boss-arena.js — 世界 Boss 競技場流程層（原神式，原創化）
   流程：Boss 在專屬圓形場地中央沉睡 → 玩家走進場地或先手攻擊甦醒
   （咆哮演出＋頂部名字稱號長血條）→ 場內只有 Boss、地景自然界定 →
   離場太遠/死亡/傳送脫戰回中央回滿再沉睡 → 打贏中央出現星輝之花，
   走近按 F/點提示領獎一次給齊 → 至少 60 秒後 Boss 中央沉睡重生；
   不領獎花留著、Boss 不重生，離開場地一段距離後重置。
   依賴：data(BOSS_ARENAS)、enemies、fx、ui/core(grant*)。對外：
   updateBossArenas、wakeBoss、spawnBossFlower、claimBossFlowerNear、
   resetBossArenas。classic script，enemy-ai 之後、minimap 之前載入。 */

var bossArenaState={};   /* type -> {flower,respawnT,ringMats,built} */
var bossFlowerNear=null;

function arenaOf(type){
  for(var i=0;i<BOSS_ARENAS.length;i++)
    if(BOSS_ARENAS[i].type===type)return BOSS_ARENAS[i];
  return null;
}
function bossOfArena(a){
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i];
    if(e.boss&&e.type===a.type&&!e.dead)return e;
  }
  return null;
}

/* ===== 場地視覺：自然界定（原神式，不畫地面圓圈） =====
   地面材質自然過渡（極淡土色羽化）＋邊緣不規則岩石/元素晶簇地景標記；
   邊界微光只在交戰且玩家靠近邊緣時浮現，平常看不到圈。 */
function buildBossArenas(){
  BOSS_ARENAS.forEach(function(a){
    if(bossArenaState[a.type]&&bossArenaState[a.type].built)return;
    var col=(ELEM[a.elem]||{}).color||0xfbbf24;
    var g=new THREE.Group();
    /* 地面自然過渡：草地→踏實土石地的極淡羽化，無紋路無圓環 */
    var disc=new THREE.Mesh(telegraphPolarGeo(0,a.r*0.98),
      fxConformMat(new THREE.MeshBasicMaterial({color:0x8a7a5c,transparent:true,
        opacity:0.07,side:THREE.DoubleSide,depthWrite:false}),0.08));
    disc.renderOrder=7;disc.frustumCulled=false;g.add(disc);
    /* 邊界微光：平常全透明，交戰靠近邊緣才浮現 */
    var edgeMat=fxConformMat(new THREE.MeshBasicMaterial({color:col,transparent:true,
      opacity:0,side:THREE.DoubleSide,depthWrite:false,
      blending:THREE.AdditiveBlending}),0.15);
    var edge=new THREE.Mesh(telegraphPolarGeo(a.r-2.2,a.r),edgeMat);
    edge.renderOrder=9;edge.frustumCulled=false;g.add(edge);
    /* 地景標記：不規則岩石＋少量元素晶簇，間距高低不一（非整齊石圈） */
    var stoneGeo=new THREE.DodecahedronGeometry(0.8,0);
    var stoneMat=new THREE.MeshStandardMaterial({color:0x8f887d,roughness:0.95});
    var crysMat=new THREE.MeshStandardMaterial({color:col,emissive:col,
      emissiveIntensity:0.55,roughness:0.35});
    for(var i=0;i<14;i++){
      var ang=(i/14)*TAU+((i*53)%10)/10*0.32;
      var rr=a.r+((i*37)%10)/10*3.2;
      var sx=a.x+Math.cos(ang)*rr,sz=a.z+Math.sin(ang)*rr;
      var isCrys=i%5===2;
      var st=new THREE.Mesh(isCrys?new THREE.OctahedronGeometry(0.55):stoneGeo,
        isCrys?crysMat:stoneMat);
      st.position.set(sx-a.x,groundH(sx,sz)-groundH(a.x,a.z)+(isCrys?0.55:0.35),sz-a.z);
      st.scale.set(1,0.8+((i*41)%10)/9,1);
      st.rotation.set(i*0.7,i*1.3,0);
      st.castShadow=true;g.add(st);
    }
    /* 中央微光：Boss 尚未重生時提示（無倒數文字） */
    var glow=new THREE.Mesh(new THREE.SphereGeometry(0.32,14,10),
      new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.0,
        blending:THREE.AdditiveBlending,depthWrite:false}));
    glow.position.y=1.1;g.add(glow);
    g.position.set(a.x,groundH(a.x,a.z),a.z);
    scene.add(g);
    bossArenaState[a.type]={built:true,group:g,edgeMat:edgeMat,centerGlow:glow,
      flower:null,respawnT:0,armed:true};
  });
}
buildBossArenas();

/* ===== 甦醒：進場或先手攻擊觸發，咆哮演出＋交戰 ===== */
function wakeBoss(e,byHit){
  if(!e||e.dead||(e.bossState!=="sleeping"&&e.bossState!=="returning"))return;
  e.bossState="awake";
  e.state="chase";
  if(e.eb){e.eb.alert=1;e.eb.returning=false;
    e.eb.alertMark.visible=true;
    setTimeout(function(){if(e.eb)e.eb.alertMark.visible=false;},650);}
  e.face=Math.atan2(G.px-e.x,G.pz-e.z);
  e.group.rotation.x=0;
  e.group.scale.setScalar(e.scale);
  e.skillCd=Math.max(e.skillCd,2.2);   /* 甦醒先給玩家站位時間，不秒放絕招 */
  e.atkCd=Math.max(e.atkCd,1.2);
  ringFx(e.group.position,(ELEM[e.elem]||{}).color||0xef4444,9,1.0);
  elemBurst(new THREE.Vector3(e.x,e.y+2.2,e.z),e.elem,54,5,0.95,0.46,5.5);
  if(typeof elemPillar==="function")elemPillar(e.x,e.z,6.5,1.5,0.9,e.elem);
  SFX.heavyBoom();
  if(!reduced&&Math.hypot(G.px-e.x,G.pz-e.z)<34)G.shake=Math.max(G.shake,0.42);
}

/* ===== 脫戰重置：回中央、回滿、階段/霸體回復、再沉睡 ===== */
function resetBossToSleep(e){
  var a=arenaOf(e.type);
  if(a){e.x=a.x;e.z=a.z;e.homeX=a.x;e.homeZ=a.z;}
  e.hp=e.maxHp;e.bar.draw(1);
  e.state="idle";e.bossState="sleeping";
  e.windup=0;e.knockX=0;e.knockZ=0;e.coreExposeT=0;
  e.burnT=0;e.slowT=0;e.freezeT=0;e.stunT=0;e.rootT=0;e.armorBreakT=0;
  if(e.telegraph)clearTelegraph(e);
  if(typeof ebClearSkill==="function")ebClearSkill(e);
  if(e.eb){e.eb.phase=1;e.eb.poise=e.eb.poiseMax;e.eb.alert=0;
    e.eb.staggerT=0;e.eb.downT=0;e.eb.recoverT=0;e.eb.alertMark.visible=false;}
  e.group.rotation.x=0.12;
  e.group.scale.setScalar(e.scale);
}
function disengageBoss(e){
  if(e.bossState!=="awake")return;
  e.bossState="returning";
  e.state="return";
  if(e.eb)e.eb.returning=true;
  e.windup=0;
  if(e.telegraph)clearTelegraph(e);
  if(typeof ebClearSkill==="function")ebClearSkill(e);
}

/* ===== 星輝之花：打贏後中央出現，互動領獎一次給齊 ===== */
function buildFlowerMesh(elem){
  var col=(ELEM[elem]||{}).color||0xfbbf24;
  var g=new THREE.Group();
  var stem=new THREE.Mesh(new THREE.CylinderGeometry(0.07,0.11,1.15,8),
    new THREE.MeshStandardMaterial({color:0x3f9e4d,roughness:0.8}));
  stem.position.y=0.58;g.add(stem);
  /* 花苞：中央發光芯＋六片花瓣 */
  var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.34),
    new THREE.MeshStandardMaterial({color:0xfff7d6,emissive:col,
      emissiveIntensity:1.5,roughness:0.2}));
  core.position.y=1.45;g.add(core);g.userData.core=core;
  for(var i=0;i<6;i++){
    var petal=new THREE.Mesh(new THREE.SphereGeometry(0.34,10,8),
      new THREE.MeshStandardMaterial({color:col,emissive:col,
        emissiveIntensity:0.55,roughness:0.45,transparent:true,opacity:0.92}));
    var ang=i/6*TAU;
    petal.position.set(Math.cos(ang)*0.42,1.28,Math.sin(ang)*0.42);
    petal.scale.set(1,0.42,0.62);
    petal.rotation.y=-ang;petal.rotation.z=0.55;
    g.add(petal);
  }
  [-1,1].forEach(function(sd){
    var leaf=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),
      new THREE.MeshStandardMaterial({color:0x4caf50,roughness:0.8}));
    leaf.position.set(0.32*sd,0.5,0);leaf.scale.set(1,0.28,0.5);
    leaf.rotation.z=0.6*sd;g.add(leaf);
  });
  /* 羽化光柱（加色半透明圓柱，上下漸隱靠材質透明度＋脈動） */
  var pillar=new THREE.Mesh(new THREE.CylinderGeometry(0.85,1.35,7.5,20,1,true),
    new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.16,
      side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  pillar.position.y=3.9;g.add(pillar);g.userData.pillar=pillar;
  var halo=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.045,8,30),
    new THREE.MeshBasicMaterial({color:0xfff3c4,transparent:true,opacity:0.85}));
  halo.rotation.x=Math.PI/2;halo.position.y=0.32;g.add(halo);
  g.userData.halo=halo;
  return g;
}
function spawnBossFlower(e,rw){
  var a=arenaOf(e.type);if(!a)return;
  var st=bossArenaState[a.type];
  if(st.flower)removeBossFlower(a,false);
  var mesh=buildFlowerMesh(e.elem);
  mesh.position.set(a.x,groundH(a.x,a.z),a.z);
  scene.add(mesh);
  st.flower={mesh:mesh,x:a.x,z:a.z,elem:e.elem,name:e.def.name,
    rw:rw||1,t:0,arena:a};
  st.respawnT=0;
  ringFx(new THREE.Vector3(a.x,groundH(a.x,a.z),a.z),0xfbbf24,6,1.0);
  burst(new THREE.Vector3(a.x,groundH(a.x,a.z)+1.5,a.z),0xfde68a,42,3.4,1.0,0.4,4.5);
}
function removeBossFlower(a,fx){
  var st=bossArenaState[a.type];
  if(!st||!st.flower)return;
  if(fx)burst(st.flower.mesh.position.clone().add(new THREE.Vector3(0,1.4,0)),
    0xfde68a,36,3.6,0.9,0.42,4);
  scene.remove(st.flower.mesh);disposeObj(st.flower.mesh);
  st.flower=null;
  if(bossFlowerNear&&bossFlowerNear.arena===a)bossFlowerNear=null;
}
function claimBossFlower(f){
  if(!f)return false;
  var rw=f.rw;
  var gems=Math.round(60*rw);
  G.gems+=gems;
  var loot=[grantOre(Math.round(8*rw)),grantCore(f.elem,1+Math.round(rw))];
  var weapon=weaponByElem(f.elem);   /* Boss 必掉對應元素武器（重複轉同名） */
  if(weapon)loot.push(grantEquipment(weapon));
  if(Math.random()<Math.min(0.95,0.6*rw))loot.push(grantRandomCore());
  toast("🌸 星輝之花：星石 +"+gems+"・"+loot.join("・"));
  SFX.chest();
  var pos=new THREE.Vector3(f.x,groundH(f.x,f.z)+1.5,f.z);
  burst(pos,0xfbbf24,64,4.6,1.1,0.44,5.5);
  elemBurst(pos,f.elem,40,4,0.95,0.42,4.5);
  ringFx(new THREE.Vector3(f.x,groundH(f.x,f.z),f.z),0xfbbf24,7,0.9);
  removeBossFlower(f.arena,false);
  /* 領完至少 60 秒後 Boss 才在中央沉睡重生（玩家在場內再延後） */
  bossArenaState[f.arena.type].respawnT=CFG.enemy.bossRespawn;
  updateHUD();saveGame();
  return true;
}
function claimBossFlowerNear(){
  if(bossFlowerNear&&G.playing&&!G.over)return claimBossFlower(bossFlowerNear);
  return false;
}

/* ===== 主更新：觸發/脫戰/邊界環/花/重生 ===== */
function updateBossArenas(dt){
  bossFlowerNear=null;
  BOSS_ARENAS.forEach(function(a){
    var st=bossArenaState[a.type];
    if(!st)return;
    var e=bossOfArena(a);
    var pDist=Math.hypot(G.px-a.x,G.pz-a.z);
    var engaged=!!(e&&e.bossState==="awake");
    /* 邊界微光：只在交戰且玩家靠近邊緣時浮現，平常看不到圈 */
    var wantEdge=(engaged&&pDist>a.r-9)?0.34:0;
    if(st.edgeMat)st.edgeMat.opacity+=(wantEdge-st.edgeMat.opacity)*Math.min(1,dt*3);
    /* 中央微光：等待重生時淡淡脈動 */
    if(st.centerGlow){
      var wantGlow=st.respawnT>0?0.4+Math.sin(performance.now()/420)*0.16:0;
      st.centerGlow.material.opacity+=(wantGlow-st.centerGlow.material.opacity)*Math.min(1,dt*3);
    }
    if(e&&G.playing&&!G.over){
      /* 重生後玩家還在場內不立刻甦醒：先離場再進場（或先手攻擊）才觸發 */
      if(pDist>=a.r-2)st.armed=true;
      if(e.bossState==="sleeping"&&st.armed&&pDist<a.r-2&&!anyMenuOpen())
        wakeBoss(e,false);
      else if(e.bossState==="awake"&&(pDist>a.r+14||playerInSafe()))
        disengageBoss(e);   /* 離場太遠/傳送到安全區：脫戰 */
      else if(e.bossState==="returning"){
        /* 回中央途中加速回血，到位回滿再沉睡 */
        e.hp=Math.min(e.maxHp,e.hp+e.maxHp*0.08*dt);
        e.bar.draw(e.hp/e.maxHp);
        if(Math.hypot(e.x-a.x,e.z-a.z)<2.6)resetBossToSleep(e);
        else if(pDist<a.r-2&&!anyMenuOpen())wakeBoss(e,false);
      }
    }
    if(e&&G.over&&e.bossState==="awake")disengageBoss(e);   /* 玩家死亡重置 */
    /* 星輝之花動畫與領獎提示 */
    if(st.flower){
      var f=st.flower;f.t+=dt;
      f.mesh.rotation.y+=dt*0.7;
      f.mesh.position.y=groundH(f.x,f.z)+Math.sin(f.t*2.2)*0.12;
      if(f.mesh.userData.core){
        f.mesh.userData.core.rotation.y+=dt*2.4;
        var cs=1+Math.sin(f.t*3.4)*0.16;
        f.mesh.userData.core.scale.setScalar(cs);
      }
      if(f.mesh.userData.pillar)
        f.mesh.userData.pillar.material.opacity=0.13+Math.sin(f.t*2.6)*0.05;
      if(f.mesh.userData.halo){
        var hs=1+Math.sin(f.t*2.8)*0.14;
        f.mesh.userData.halo.scale.set(hs,hs,1);
      }
      if(Math.random()<dt*7)
        burst(new THREE.Vector3(f.x+rand(-0.8,0.8),
          groundH(f.x,f.z)+rand(0.6,2.6),f.z+rand(-0.8,0.8)),
          0xfde68a,1,0.35,1.0,0.3,1.6);
      if(G.playing&&!G.over&&pDist<4.6&&!anyMenuOpen())bossFlowerNear=f;
      /* 不領獎離開場地一段距離：花消散、Boss 重置重生 */
      if(G.playing&&pDist>a.r+30){
        removeBossFlower(a,true);
        st.respawnT=CFG.enemy.bossRespawn;
      }
    }
    /* 領完/重置後至少 60 秒重生沉睡；玩家還在場內就延後，避免貼臉刷出 */
    if(st.respawnT>0){
      st.respawnT-=dt;
      if(st.respawnT<=0&&pDist<a.r)st.respawnT=0.5; /* 等玩家離開場地 */
      else if(st.respawnT<=0&&!bossOfArena(a)){
        var nb=spawnEnemy(a.type,a.x,a.z,false,{boss:true,camp:true});
        nb.face=Math.atan2(G.px-a.x,G.pz-a.z);
        st.armed=Math.hypot(G.px-a.x,G.pz-a.z)>=a.r-2;
        burst(new THREE.Vector3(a.x,groundH(a.x,a.z)+1.6,a.z),
          (ELEM[a.elem]||{}).color||0xfbbf24,36,3.4,0.9,0.4,4);
        ringFx(new THREE.Vector3(a.x,groundH(a.x,a.z),a.z),
          (ELEM[a.elem]||{}).color||0xfbbf24,6.5,0.9);
      }
    }
  });
  /* 領獎提示（底部小膠囊，手機可點） */
  var prompt=$("bossFlowerPrompt");
  if(prompt){
    if(bossFlowerNear){
      prompt.classList.add("show");
      var hint=snackHintHtml("F","領取星輝之花","領取星輝之花");
      if(prompt._hint!==hint){prompt._hint=hint;
        $("bossFlowerPromptHint").innerHTML=hint;}
    }else prompt.classList.remove("show");
  }
}
function resetBossArenas(){
  BOSS_ARENAS.forEach(function(a){
    var st=bossArenaState[a.type];
    if(!st)return;
    if(st.flower)removeBossFlower(a,false);
    st.respawnT=0;
  });
  bossFlowerNear=null;
  var prompt=$("bossFlowerPrompt");
  if(prompt)prompt.classList.remove("show");
}
(function(){
  var btn=$("bossFlowerPrompt");
  if(btn)btn.addEventListener("pointerdown",function(ev){
    ev.preventDefault();ev.stopPropagation();audio();
    claimBossFlowerNear();
  });
})();
