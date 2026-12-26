/* 《蒼嵐物語》js/enemy-behavior.js — 敵人行為層（架構新增層）
   職責：狀態機（巡邏→警戒→追擊→前搖→攻擊→後搖→受擊硬直/擊退/擊飛/倒地→
   脫戰返回）、仇恨/警戒值、攻擊令牌（群體錯峰）、包圍站位、移動個性、
   受擊分級與霸體（poise）、每種怪專屬技能（前搖+地面預警可閃避）、
   Boss 半血階段。enemy-ai.js 只做主迴圈與普攻執行，行為決策集中在此層。
   依賴（皆在執行期呼叫）：enemies/fx/enemy-ai(telegraphMesh)。
   對外：ENEMY_BEHAVIOR、ebInit、ebThink、ebTick、ebOnDamaged、ebTryAttack、
         ebChaseMove、ebMaybeSkill、ebUpdateSkill、ebClearSkill、ebDeathFx。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */

/* ===== 每種怪的行為個性與專屬技能 =====
   move: hop彈跳逼近 / strafe繞圈 / orbit飛行盤旋 / keep遠程保持距離 /
         stalk緩步壓迫 / direct直線追擊
   skill.kind: sector扇形 / circleAt玩家腳下圓 / ringSelf自身圓環 /
         line直線 / volley扇形彈幕 / circles多點圓（皆有紅色預警） */
var ENEMY_BEHAVIOR={
  slime:    {move:"hop",   recover:0.55,poise:26, skill:{name:"彈跳重壓",kind:"circleAt",cd:6.5,r:3.0,dur:0.85,mult:1.25,minD:2.5,maxD:9}},
  maskbeast:{move:"strafe",recover:0.45,poise:34, skill:{name:"面具三連爪",kind:"sector",cd:6,r:4.2,arc:1.5,dur:0.7,mult:1.3,minD:0,maxD:5}},
  wolf:     {move:"strafe",recover:0.5, poise:32, skill:{name:"狼嚎疾襲",kind:"line",cd:7,width:2.6,length:11,dur:0.75,mult:1.35,minD:4,maxD:12,buffPack:true}},
  shroom:   {move:"stalk", recover:0.7, poise:48, skill:{name:"孢子毒雲",kind:"ringSelf",cd:8,r:5.2,dur:0.95,mult:0.8,minD:0,maxD:6,slowPlayer:2.2}},
  eye:      {move:"orbit", recover:0.6, poise:28, skill:{name:"凝視光束",kind:"line",cd:7.5,width:2.2,length:15,dur:0.95,mult:1.4,minD:5,maxD:15}},
  boar:     {move:"direct",recover:0.85,poise:55, skill:{name:"三段狂衝",kind:"line",cd:8,width:3.0,length:13,dur:0.85,mult:1.45,minD:5,maxD:13}},
  spider:   {move:"keep",  recover:0.6, poise:30, skill:{name:"蛛網束縛",kind:"circleAt",cd:7,r:3.2,dur:0.9,mult:0.7,minD:4,maxD:13,slowPlayer:2.6}},
  crab:     {move:"stalk", recover:0.9, poise:80, skill:{name:"巨鉗橫掃",kind:"sector",cd:7,r:5.4,arc:2.0,dur:0.9,mult:1.4,minD:0,maxD:6}},
  frog:     {move:"hop",   recover:0.6, poise:30, skill:{name:"長舌捲擊",kind:"line",cd:6.5,width:2.0,length:10,dur:0.8,mult:1.15,minD:3.5,maxD:10}},
  snowman:  {move:"keep",  recover:0.75,poise:52, skill:{name:"滾雪球",kind:"line",cd:7.5,width:3.4,length:14,dur:0.95,mult:1.4,minD:5,maxD:14}},
  penguin:  {move:"direct",recover:0.7, poise:36, skill:{name:"冰面滑鏟",kind:"line",cd:7,width:2.6,length:11,dur:0.8,mult:1.3,minD:4,maxD:11}},
  lavaslime:{move:"hop",   recover:0.8, poise:62, skill:{name:"熔岩噴發",kind:"circles",cd:8,r:2.9,dur:1.0,mult:1.3,minD:0,maxD:11}},
  imp:      {move:"orbit", recover:0.55,poise:28, skill:{name:"三重火球",kind:"volley",cd:7,r:12,arc:0.9,dur:0.85,mult:1.1,minD:4,maxD:14}},
  skeleton: {move:"strafe",recover:0.5, poise:58, skill:{name:"旋風劍舞",kind:"ringSelf",cd:7,r:4.8,dur:0.85,mult:1.35,minD:0,maxD:5.5}},
  ancienttree:{move:"stalk",recover:1.0,poise:340,skill:null},
  tideguard:{move:"stalk",recover:0.95,poise:360,skill:null},
  golem:    {move:"stalk", recover:1.0, poise:420,skill:null},
  frostqueen:{move:"keep", recover:0.9, poise:380,skill:null},
  lavadragon:{move:"stalk",recover:1.0, poise:460,skill:null}
};
function ebDef(e){return ENEMY_BEHAVIOR[e.type]||{move:"direct",recover:0.6,poise:36,skill:null};}

/* 警戒驚嘆標記（共用貼圖，每隻怪一個 sprite，隨 group 回收） */
var _ebAlertTex=null;
function ebAlertSprite(){
  if(!_ebAlertTex){
    var c=document.createElement("canvas");c.width=c.height=96;
    var g=c.getContext("2d");
    g.font="900 76px sans-serif";g.textAlign="center";g.textBaseline="middle";
    g.lineWidth=12;g.strokeStyle="rgba(120,20,20,.9)";
    g.strokeText("!",48,50);g.fillStyle="#ffd34d";g.fillText("!",48,50);
    _ebAlertTex=new THREE.CanvasTexture(c);
  }
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:_ebAlertTex,transparent:true,depthWrite:false}));
  sp.scale.set(0.85,0.85,1);sp.visible=false;
  return sp;
}
function ebInit(e){
  var b=ebDef(e);
  e.eb={alert:0,alertT:0,recoverT:0,staggerT:0,downT:0,launchY:0,launchVy:0,
    poise:b.poise*(e.boss?1:(e.elite?2.6:1)),poiseMax:b.poise*(e.boss?1:(e.elite?2.6:1)),
    skillCd:rand(3.5,6),aggroCd:0,chaseT:0,poiseIdleT:99,poiseImmuneT:0,skill:null,strafeDir:Math.random()<0.5?-1:1,
    strafeT:rand(1.5,3.5),phase:1,slot:rand(0,TAU),returning:false};
  e.eb.alertMark=ebAlertSprite();
  e.eb.alertMark.position.y=e.def.barY+0.62;
  e.group.add(e.eb.alertMark);
  return e;
}

/* ===== 攻擊令牌：群體錯峰，同時前搖/施技的小怪+精英最多 3 隻 ===== */
function ebAttackers(){
  var n=0;
  for(var i=0;i<enemies.length;i++){var o=enemies[i];
    if(!o.dead&&!o.boss&&(o.windup>0||(o.eb&&o.eb.skill)))n++;}
  return n;
}
function ebTryAttack(e){
  if(e.boss)return true;
  if(ebAttackers()>=3){e.atkCd=Math.max(e.atkCd,0.35+Math.random()*0.3);return false;}
  return true;
}

/* ===== 狀態機決策：巡邏/警戒/追擊/脫戰返回 =====
   回傳 {canAct, moveMul}；實際移動與普攻執行在 enemy-ai。 */
function ebThink(e,dt,dist,aggro,pSafe,pVillage){
  var eb=e.eb;if(!eb)return{canAct:true,moveMul:1};
  eb.recoverT=Math.max(0,eb.recoverT-dt);
  eb.staggerT=Math.max(0,eb.staggerT-dt);
  eb.downT=Math.max(0,eb.downT-dt);
  eb.skillCd=Math.max(0,eb.skillCd-dt);
  eb.aggroCd=Math.max(0,(eb.aggroCd||0)-dt);
  /* 擊飛物理 */
  if(eb.launchY>0||eb.launchVy>0){
    eb.launchVy-=30*dt;eb.launchY=Math.max(0,eb.launchY+eb.launchVy*dt);
    if(eb.launchY<=0&&eb.launchVy<0){eb.launchVy=0;
      if(!e.def.flying)eb.downT=Math.max(eb.downT,0.55);}
  }
  if(e.boss&&e.bossState==="sleeping"){
    eb.alert=0;eb.alertMark.visible=false;
    return{canAct:false,moveMul:0,busy:true,sleeping:true};
  }
  var homeDist=Math.hypot(e.x-e.homeX,e.z-e.homeZ);
  var safeBlock=pVillage||(e.elite&&pSafe);
  /* Boss 場地淨空（原神式行為脫戰，不用空氣牆）：玩家在任一 Boss 場內，
     或非 Boss 怪物自己進了場地（被拉/被擊退進來），一律脫戰退回領地，
     不警戒、不進場圍毆、不貼著看不見的邊界卡住。 */
  var arenaBlock=!e.boss&&typeof bossArenaAt==="function"&&
    (bossArenaAt(G.px,G.pz,0)||bossArenaAt(e.x,e.z,0));
  if(arenaBlock){
    if(e.state==="chase"||e.state==="alert"||bossArenaAt(e.x,e.z,0)){
      e.state="return";eb.returning=true;}
    eb.alert=0;eb.alertMark.visible=false;
    eb.aggroCd=Math.max(eb.aggroCd||0,2.5);
    e.windup=0;ebClearSkill(e);
    if(e.telegraph&&typeof clearTelegraph==="function")clearTelegraph(e);
  }
  if(!G.playing||safeBlock||arenaBlock){
    if(e.state==="chase"||e.state==="alert"){e.state="return";eb.returning=true;eb.aggroCd=2.5;}
    eb.alert=0;eb.alertMark.visible=false;
  }else if(e.state==="idle"||e.state==="return"){
    /* 警戒值：距離越近累積越快，滿了先驚嘆停頓再追擊（原神式）。
       遲滯防震盪：脫戰冷卻中、Boss 回位途中都不重新警戒，
       玩家站原地不動狀態必須穩定，「！」只在進入警戒瞬間出現一次。 */
    var noAggro=eb.aggroCd>0||(e.boss&&e.bossState==="returning");
    if(dist<aggro&&!noAggro){
      eb.alert+=dt*(1.6-dist/aggro*0.9);
      if(eb.alert>=0.55){
        e.state="alert";eb.alertT=e.boss?0.25:0.45;eb.returning=false;
        eb.alertMark.visible=true;
        if(dist<30)SFX.zap();
      }
    }else eb.alert=Math.max(0,eb.alert-dt*0.5);
  }else if(e.state==="alert"){
    eb.alertT-=dt;
    e.face=angLerp(e.face,Math.atan2(G.px-e.x,G.pz-e.z),dt*8);
    if(eb.alertT<=0){e.state="chase";eb.chaseT=0;eb.alertMark.visible=false;}
  }else if(e.state==="chase"){
    /* 遲滯：脫戰半徑明顯大於警戒半徑（Boss 警戒 46/脫戰 56），
       且追擊至少停留 1.2 秒才判脫戰，邊界距離站著不閃爍。
       Boss 牽繩＝競技場：玩家明顯離場才脫戰（boss-arena 同步重置） */
    eb.chaseT=(eb.chaseT||0)+dt;
    var leash=e.boss?56:62,homeLeash=e.boss?46:78;
    if(eb.chaseT>1.2&&(dist>leash||homeDist>homeLeash)){
      e.state="return";eb.returning=true;eb.alert=0;eb.aggroCd=3;
      if(e.boss)e.bossState="returning";}
  }
  if(e.state==="return"){
    /* 脫戰返回領地並緩慢回血、霸體回復 */
    if(e.hp<e.maxHp)e.hp=Math.min(e.maxHp,e.hp+e.maxHp*0.02*dt);
    eb.poise=Math.min(eb.poiseMax,eb.poise+eb.poiseMax*0.1*dt);
    if(homeDist<2.2){e.state="idle";eb.returning=false;}
  }
  /* 霸體回復（原神式）：停打 2.5 秒後才開始回，連點削不完也鎖不住；
     破勢硬直與其後抗打斷期間不扣霸體，避免破勢連鎖永遠不能動。 */
  eb.poiseIdleT=(eb.poiseIdleT||0)+dt;
  eb.poiseImmuneT=Math.max(0,(eb.poiseImmuneT||0)-dt);
  if(e.elite&&eb.staggerT<=0&&eb.poiseIdleT>CFG.poise.regenDelay)
    eb.poise=Math.min(eb.poiseMax,eb.poise+eb.poiseMax*CFG.poise.regenRate*dt);
  var busy=eb.staggerT>0||eb.downT>0||eb.launchY>0.15;
  return{canAct:!busy,moveMul:busy?0:(eb.recoverT>0?0.35:1),busy:busy};
}

/* ===== 移動個性＋包圍站位（追擊中呼叫，實際位移在此） ===== */
function ebChaseMove(e,dt,dist,want,sp){
  var eb=e.eb,b=ebDef(e);
  eb.strafeT-=dt;
  if(eb.strafeT<=0){eb.strafeT=rand(1.6,3.6);eb.strafeDir*=-1;}
  /* 包圍：每隻怪有固定槽位角，逼近時朝槽位點移動而非全擠同一點 */
  var slotA=Math.atan2(G.px-e.x,G.pz-e.z);
  var tx=G.px-Math.sin(slotA+eb.slot*0.35)*want*0.4;
  var tz=G.pz-Math.cos(slotA+eb.slot*0.35)*want*0.4;
  var dx=tx-e.x,dz=tz-e.z,td=Math.hypot(dx,dz)||1;
  var mx=0,mz=0,moving=0;
  var radial=dist>want?1:(e.def.ranged&&dist<want*0.55?-0.75:0);
  if(b.move==="hop"){
    /* 彈跳逼近：一跳一停（用 t 相位門控） */
    var hopPhase=Math.sin(e.t*5.2)>0.15?1:0.12;
    if(radial>0){mx=dx/td*radial*hopPhase;mz=dz/td*radial*hopPhase;moving=hopPhase;}
  }else if(b.move==="strafe"||b.move==="orbit"){
    var tang=(dist<want*1.7)?0.85:0.25;
    mx=dx/td*radial+(-dz/td)*tang*eb.strafeDir;
    mz=dz/td*radial+(dx/td)*tang*eb.strafeDir;
    moving=1;
  }else if(b.move==="keep"){
    mx=dx/td*radial+(-dz/td)*0.5*eb.strafeDir;
    mz=dz/td*radial+(dx/td)*0.5*eb.strafeDir;
    moving=(radial!==0||dist<want*1.5)?1:0.4;
  }else{ /* direct / stalk */
    if(radial>0){mx=dx/td;mz=dz/td;moving=1;}
    else if(radial<0){mx=-dx/td*0.7;mz=-dz/td*0.7;moving=1;}
  }
  var ml=Math.hypot(mx,mz);
  if(ml>0.01){e.x+=mx/ml*sp*dt*Math.min(1,ml);e.z+=mz/ml*sp*dt*Math.min(1,ml);}
  return moving;
}

/* ===== 受擊反應分級＋霸體 =====
   小怪：輕擊小硬直、重擊擊退、擊飛倒地；精英/Boss 有霸體，
   霸體打空才破勢硬直（大窗口）。回傳是否打斷前搖。 */
function ebOnDamaged(e,dmg,crit,knock,fromAngle){
  var eb=e.eb;if(!eb||e.dead)return false;
  /* Boss 場內不打小怪戰：被打到也退場回領地，不圍毆不卡邊界 */
  if(!e.boss&&typeof bossArenaAt==="function"&&
     (bossArenaAt(G.px,G.pz,0)||bossArenaAt(e.x,e.z,0))){
    e.state="return";eb.returning=true;eb.alert=0;eb.aggroCd=2.5;
    eb.alertMark.visible=false;return false;
  }
  eb.alert=1;eb.returning=false;eb.aggroCd=0;eb.chaseT=0;
  if(e.state==="idle"||e.state==="return"||e.state==="alert"){
    e.state="chase";eb.alertMark.visible=false;
  }
  var poiseDmg=(knock||0)*2.2+(crit?6:2)+dmg/Math.max(1,e.maxHp)*80;
  if(e.elite){
    if(eb.staggerT>0||(eb.poiseImmuneT||0)>0)return false; /* 破勢窗口/抗打斷期不扣 */
    eb.poise-=poiseDmg;eb.poiseIdleT=0;
    if(eb.poise<=0){
      eb.poise=eb.poiseMax; /* 窗口結束霸體回滿 */
      eb.staggerT=e.boss?CFG.poise.staggerBoss:CFG.poise.staggerElite;
      eb.poiseImmuneT=eb.staggerT+CFG.poise.immuneAfter;
      e.windup=0;
      if(e.telegraph&&typeof clearTelegraph==="function")clearTelegraph(e);
      ebClearSkill(e);
      var p=e.group.position.clone();p.y+=e.def.barY*e.scale;
      e.coreExposeT=eb.staggerT;   /* 破勢窗口：核心外露發光（enemy-ai 呈現） */
      dmgNum(p,"破勢！","matchUp");
      ringFx(e.group.position,0xffd34d,3.4*e.scale,0.7);
      SFX.crit();
      return true;
    }
    return false; /* 霸體中不硬直、不打斷 */
  }
  if((knock||0)>=9&&!e.def.flying){
    eb.launchVy=6.5;eb.staggerT=Math.max(eb.staggerT,0.5);
    e.windup=0;ebClearSkill(e);return true;
  }
  if((knock||0)>=5||crit){
    eb.staggerT=Math.max(eb.staggerT,crit?0.32:0.42);
    if(e.windup>0){e.windup=0;return true;}
    ebClearSkill(e);return true;
  }
  eb.staggerT=Math.max(eb.staggerT,0.14);
  return false;
}

/* ===== 專屬技能：前搖預警（紅色柔邊範圍）→ 判定 ===== */
function ebMaybeSkill(e,dist,frozen,pSafe){
  var eb=e.eb,b=ebDef(e);
  if(!eb||!b.skill||e.boss||frozen||pSafe||!G.playing)return false;
  if(e.state!=="chase"||eb.skill||e.windup>0||eb.skillCd>0)return false;
  if(eb.staggerT>0||eb.downT>0||eb.recoverT>0)return false;
  var sk=b.skill;
  if(dist<sk.minD||dist>sk.maxD)return false;
  if(!ebTryAttack(e))return false;
  var eliteMul=e.elite?1.25:1;
  var meshes=[],spots=[];
  function addCircle(cx,cz,r){
    spots.push({x:cx,z:cz,r:r});
    var m=telegraphMesh("circle",r);
    m.position.set(cx,groundH(cx,cz)+0.22,cz);scene.add(m);meshes.push(m);
  }
  if(sk.kind==="circleAt")addCircle(G.px,G.pz,sk.r*eliteMul);
  else if(sk.kind==="ringSelf")addCircle(e.x,e.z,sk.r*eliteMul);
  else if(sk.kind==="circles"){
    var n=e.elite?5:3;
    for(var i=0;i<n;i++)
      addCircle(G.px+rand(-4.5,4.5),G.pz+rand(-4.5,4.5),sk.r);
  }else if(sk.kind==="sector"||sk.kind==="volley"){
    var sm=telegraphMesh("sector",sk.r*eliteMul,sk.arc);
    sm.position.set(e.x,groundH(e.x,e.z)+0.22,e.z);sm.rotation.y=e.face;
    scene.add(sm);meshes.push(sm);
  }else if(sk.kind==="line"){
    var lm=telegraphMesh("line",0,0,sk.width*eliteMul,sk.length);
    lm.position.set(e.x,groundH(e.x,e.z)+0.22,e.z);lm.rotation.y=e.face;
    scene.add(lm);meshes.push(lm);
  }
  eb.skill={def:sk,t:0,dur:sk.dur,meshes:meshes,spots:spots,face:e.face,x:e.x,z:e.z,eliteMul:eliteMul};
  /* 技能前搖只靠姿態＋地面預警，不跳招式名稱（原神式） */
  SFX.slam();
  return true;
}
function ebClearSkill(e){
  var eb=e.eb;if(!eb||!eb.skill)return;
  eb.skill.meshes.forEach(function(m){scene.remove(m);disposeObj(m);});
  eb.skill=null;
}
function ebExecSkill(e){
  var eb=e.eb,sk=eb.skill.def,st=eb.skill;
  ebClearSkill(e);
  eb.skillCd=sk.cd*rand(0.9,1.15)*(e.elite?0.8:1);
  eb.recoverT=ebDef(e).recover*1.4;
  e.atkCd=Math.max(e.atkCd,1.0);
  var dmg=e.atk*sk.mult*st.eliteMul,hit=false,i,a;
  var elem=e.elem;
  if(sk.kind==="circleAt"||sk.kind==="ringSelf"||sk.kind==="circles"){
    st.spots.forEach(function(sp){
      elemPillar(sp.x,sp.z,3.6,sp.r*0.4,0.9,elem);
      groundSig(elem,sp.x,sp.z,sp.r*1.05,1.2);
      elemBurst(new THREE.Vector3(sp.x,groundH(sp.x,sp.z)+0.8,sp.z),elem,26,4,0.7,0.4,4.5);
      if(Math.hypot(G.px-sp.x,G.pz-sp.z)<sp.r)hit=true;
    });
    if(hit){
      hurtPlayer(G.grounded?dmg:dmg*0.45,e.x,e.z,e);
      if(sk.slowPlayer){G.slowT=Math.max(G.slowT||0,sk.slowPlayer);
        toast(e.type==="spider"?"🕸️ 被蛛網纏住了，移動變慢！":"🍄 吸入孢子毒雲，移動變慢！");}
    }
  }else if(sk.kind==="sector"){
    for(i=0;i<7;i++){a=st.face+(i/6-0.5)*sk.arc*0.9;
      elemPillar(st.x+Math.sin(a)*sk.r*0.65,st.z+Math.cos(a)*sk.r*0.65,2.6,0.8,0.8,elem);}
    elemBurst(new THREE.Vector3(st.x+Math.sin(st.face)*2.4,groundH(st.x,st.z)+1,st.z+Math.cos(st.face)*2.4),elem,34,4.4,0.7,0.42,3.5);
    var dx=G.px-st.x,dz=G.pz-st.z,dd=Math.hypot(dx,dz);
    var ad=Math.abs(((Math.atan2(dx,dz)-st.face)%TAU+TAU*1.5)%TAU-Math.PI);
    if(dd<sk.r*st.eliteMul&&ad<sk.arc/2)hurtPlayer(dmg,e.x,e.z,e);
  }else if(sk.kind==="line"){
    for(i=1;i<=5;i++){
      var lx=st.x+Math.sin(st.face)*sk.length*i/5,lz=st.z+Math.cos(st.face)*sk.length*i/5;
      elemPillar(lx,lz,rand(2.4,3.8),0.85,0.85,elem);
    }
    e.knockX+=Math.sin(st.face)*13;e.knockZ+=Math.cos(st.face)*13;
    var px=G.px-st.x,pz=G.pz-st.z;
    var along=px*Math.sin(st.face)+pz*Math.cos(st.face);
    var side=Math.abs(px*Math.cos(st.face)-pz*Math.sin(st.face));
    if(along>0&&along<sk.length&&side<sk.width*st.eliteMul/2)
      hurtPlayer(G.grounded?dmg:dmg*0.45,e.x,e.z,e);
    if(sk.buffPack){ /* 狼嚎：附近同伴短暫加速 */
      enemies.forEach(function(o){
        if(o!==e&&!o.dead&&Math.hypot(o.x-e.x,o.z-e.z)<16&&o.eb)
          o.eb.packT=4;
      });
      ringFx(e.group.position,0x5eead4,7,0.8);
    }
  }else if(sk.kind==="volley"){
    SFX.fireBoom();
    var n=e.elite?7:5;
    for(i=0;i<n;i++){
      a=st.face+(i/(n-1)-0.5)*sk.arc;
      var ball=new THREE.Mesh(new THREE.SphereGeometry(0.3,12,10),
        new THREE.MeshBasicMaterial({color:0xff8c3a}));
      ball.position.set(e.x,e.y+0.6*e.scale,e.z);scene.add(ball);
      projectiles.push({mesh:ball,t:0,atk:dmg*0.8,src:e,color:0xff8c3a,
        vel:new THREE.Vector3(Math.sin(a)*13,-0.8,Math.cos(a)*13)});
    }
  }
  if(!reduced&&Math.hypot(G.px-e.x,G.pz-e.z)<18)G.shake=Math.max(G.shake,0.3);
}
/* 技能前搖推進；回傳 true 表示本幀被技能佔用（不移動不普攻） */
function ebUpdateSkill(e,dt,frozen){
  var eb=e.eb;if(!eb||!eb.skill)return false;
  if(frozen)return true;
  eb.skill.t+=dt;
  var pulse=0.55+Math.sin(eb.skill.t*16)*0.45;
  eb.skill.meshes.forEach(function(m){
    m.userData.mats[0].opacity=0.22+pulse*0.3;
    m.userData.mats[1].opacity=0.6+pulse*0.4;
  });
  e.face=eb.skill.face;
  if(eb.skill.t>=eb.skill.dur)ebExecSkill(e);
  return true;
}

/* ===== Boss 階段：半血狂暴（新招解鎖在 enemy-ai 的 BOSS_SKILLS 第三招） ===== */
function ebBossPhase(e){
  var eb=e.eb;if(!eb||!e.boss||eb.phase>=2)return;
  if(e.hp>e.maxHp*0.5)return;
  eb.phase=2;
  e.skillCd=Math.min(e.skillCd,1.2);
  e.coreExposeT=Math.max(e.coreExposeT||0,1.2);
  toast("⚠️ "+e.def.name+" 狂暴了！");
  ringFx(e.group.position,0xef4444,9,1.1);
  ringFx(e.group.position,(ELEM[e.elem]||{}).color||0xef4444,13,1.4);
  elemBurst(new THREE.Vector3(e.x,e.y+2,e.z),e.elem,60,5.5,1.0,0.48,6);
  if(typeof elemPillar==="function")elemPillar(e.x,e.z,7,1.6,1.0,e.elem);
  SFX.heavyBoom();
  if(!reduced)G.shake=Math.max(G.shake,0.5);
}

/* ===== 死亡演出（依種類/元素差異化） ===== */
function ebDeathFx(e,pos){
  var big=e.boss?2.2:(e.elite?1.6:1);
  elemBurst(pos,e.elem,Math.round(30*big),4.2,0.9,0.44,5);
  if(e.type==="slime"||e.type==="lavaslime")
    ringFx(e.group.position,e.type==="lavaslime"?0xff8c3a:0x5eead4,2.8*big,0.6);
  else if(e.type==="skeleton")
    burst(pos,0xf5f0e6,Math.round(26*big),3.6,0.9,0.36,5.5);
  else if(e.def.flying)
    burst(pos,0xc4b5fd,Math.round(30*big),3.2,1.0,0.4,1.5);
  else if(e.type==="shroom")
    elemBurst(pos,"grass",Math.round(24*big),2.6,1.1,0.42,3);
  else if(e.boss)
    ringFx(e.group.position,0xfbbf24,10,1.2);
}
