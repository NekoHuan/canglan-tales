/* 《蒼嵐物語》js/combat/skill.js — 元素戰技（由 js/combat.js 純切分，載入順序見 index.html；classic script 共享全域） */
var SKILL_DUR=1.18;
var skillState=null;
var windLight=chargeLight; /* 共用戰鬥光源，見 charge.js */
function skillDamage(cx,cz,radius,mult,knock,pull,elem,power){
  enemies.forEach(function(e){
    if(e.dead)return;
    var d=Math.hypot(e.x-cx,e.z-cz);
    if(d<radius+e.def.radius*e.scale){
      var crit=Math.random()<critChance(CFG.combat.critRateSkill);
      damageEnemy(e,totalAtk()*mult*refineMul()*rand(CFG.combat.dmgRandSkill[0],CFG.combat.dmgRandSkill[1])*(crit?CFG.combat.critMul:1),crit,knock,
        Math.atan2(e.x-cx,e.z-cz),elem||"wind");
      if(!e.dead)applyStatus(e,elem||"wind",power||1);
      if(pull&&!e.dead&&!e.def.boss){
        var pullK3=pull*refineSpecMul("wind");
        e.x+=(cx-e.x)*pullK3;e.z+=(cz-e.z)*pullK3;
      }
    }
  });
}
function bannerStyle(el,elem){
  var c=ELEM[elem];
  el.style.background="linear-gradient("+c.css+"40,"+c.css+"40),rgba(8,14,20,.45)";
  el.style.borderColor=c.css+"b3";
  el.style.textShadow="0 0 10px "+c.css+",0 1px 3px rgba(0,0,0,.65)";
}
function flashStyle(el,elem){
  var c=ELEM[elem];
  el.style.background="radial-gradient(circle at 50% 55%,"+c.css+"f2,"+c.css+"8c 42%,"+c.css+"38 72%,transparent 88%)";
}
function endSkillState(){
  if(!skillState)return;
  windLight.intensity=0;
  $("skillFlash").style.opacity="0";
  skillState=null;
}
function doSkill(){
  /* 🧪 測試期：戰技 0 秒 CD、無消耗，可無限連放（正式版恢復 cfg.skill.cd） */
  if(!G.playing||G.ultAnim>0||anyMenuOpen())return;
  if(!TEST_MODE&&G.skillCd>0)return;
  if(skillState&&skillState.t<SKILL_DUR*0.52)return;  /* 演出前半不可打斷，後半可連放 */
  endSkillState();
  var welem=weaponElem(),cfg=ELEM[welem],se=cfg.skillElem,sec=ELEM[se];
  var target=nearestEnemy(11);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  atkBlendState={t:0.12,dur:0.12,pose:capturePose()};recoverState=null;
  SKILL_DUR=cfg.skill.dur||1.1;G.skillDur=SKILL_DUR;
  G.skillCd=TEST_MODE?0:cfg.skill.cd;
  G.skillAnim=SKILL_DUR;G.atkAnim=0;resetCombo();
  G.invuln=Math.max(G.invuln,0.7);
  var fx=Math.sin(G.face),fz=Math.cos(G.face);
  /* 中心點依武器不同：冰/光在自己腳下展開，雷逐隻瞬移，風繞中心螺旋，火直線衝鋒 */
  var cx=G.px,cz=G.pz;
  if(se==="wind"){cx=G.px+fx*3.4;cz=G.pz+fz*3.4;}
  else if(se==="fire"){cx=G.px+fx*4.6;cz=G.pz+fz*4.6;}
  else if(se==="ice"){cx=G.px+fx*5.2;cz=G.pz+fz*5.2;}
  else if(se==="grass"){
    if(target){cx=target.x;cz=target.z;}
    else{cx=G.px+fx*7;cz=G.pz+fz*7;}
  }
  skillState={t:0,cx:cx,cz:cz,cy:groundH(cx,cz),face:G.face,elem:se,welem:welem,cfg:cfg.skill,
    f1:false,f2:false,f3:false,f4:false,blades:0,emberT:0,trailT:0,blinkIdx:0,
    orbitA:Math.atan2(G.px-cx,G.pz-cz),startX:G.px,startZ:G.pz};
  if(se==="fire")SFX.fireCharge();
  else if(se==="ice"){SFX.iceSwing(1);SFX.freeze();}
  else if(se==="thunder"){SFX.thunderSwing(1);SFX.zap();}
  else if(se==="light"){SFX.lightSwing(1);SFX.chest();}
  else if(se==="water"){SFX.waterSwing(1);SFX.potion();}
  else if(se==="grass"){SFX.grassSwing(1);}
  else if(se==="rock"){SFX.rockSwing(1);SFX.slam();}
  else SFX.windCharge();
  $("skName").textContent="戰技";
  $("skSub").textContent=sec.name.split("").join(" ")+" 屬 性 ・ 元 素 戰 技";
  bannerStyle($("skName"),se);
  flashStyle($("skillFlash"),se);
  var banner=$("skillBanner");
  banner.classList.remove("show");void banner.offsetWidth;banner.classList.add("show");
  setGlow(sec.color,1.7);hero._glow="skill";
  castFx(se,cx,groundH(cx,cz),cz,false);
  if(!reduced){G.fovKick=Math.max(G.fovKick,8);G.shake=Math.max(G.shake,0.14);}
  /* ===== 起手演出與位移：每把武器結構完全不同 ===== */
  if(se==="wind"){
    /* 風：衝向龍捲中心外圍，之後繞圈螺旋斬 */
    startDash(fx,fz,0.26,19);
    groundSig("wind",cx,cz,4.6,1.5);
    helixFx(cx,groundH(cx,cz)+0.1,cz,"wind",2.2,4.6,1.15,3);
    for(var i=-1;i<=1;i++)
      streakFx(G.px,G.py+1.2+i*0.3,G.pz,G.face+i*0.22,0x99f6e4,20,3.6,0.45);
  }else if(se==="fire"){
    /* 火：直線炎爆衝鋒，沿路裂地留火痕 */
    startDash(fx,fz,0.4,26);
    flameWaveFx(G.px+fx*1.4,G.pz+fz*1.4,G.face,3.4,3.8,0.7);
    groundSig("fire",G.px,G.pz,3.4,1.2);
    if(!reduced)dashGhost(0xff7b1c);
    elemBurst(new THREE.Vector3(G.px,G.py+1,G.pz),"fire",40,3.4,0.7,0.44,4.4);
  }else if(se==="ice"){
    /* 冰：向前扇形冰面推進（不再原地擴散環，與水潮汐環區分） */
    G.vx*=0.25;G.vz*=0.25;
    snowflakeFx(G.px+fx*3.2,G.py+2.8,G.pz+fz*3.2,G.face,1.4,1.2);
    shardOrbitFx(G.px,G.py+1.2,G.pz,"ice",2.3,9,1.1);
    for(var fi=-2;fi<=2;fi++)
      streakFx(G.px,G.py+1.1,G.pz,G.face+fi*0.34,0xe0f2fe,15,3.6,0.45);
    groundSig("ice",G.px+fx*3.4,G.pz+fz*3.4,3.6,1.4);
    elemBurst(new THREE.Vector3(G.px+fx*2.2,G.py+1,G.pz+fz*2.2),"ice",38,3.2,0.8,0.42,3.4);
  }else if(se==="thunder"){
    /* 雷：不衝鋒，逐隻瞬移到敵人身邊連斬（updateSkill 內執行） */
    G.vx=0;G.vz=0;
    groundSig("thunder",G.px,G.pz,3.6,1.0);
    if(!reduced)dashGhost(0xfacc15);
    elemBurst(new THREE.Vector3(G.px,G.py+1,G.pz),"thunder",36,3.4,0.55,0.42,3.6);
  }else if(se==="light"){
    /* 光：浮空祈禱，聖環在腳下展開（不位移） */
    G.vx*=0.2;G.vz*=0.2;
    if(G.grounded){G.vy=4.6;G.grounded=false;}
    groundSig("light",G.px,G.pz,5.8,2.0);
    haloFx(G.px,G.py+3.1,G.pz,0,0xfde68a,1.9,1.45,true);
    haloFx(G.px,G.py+0.4,G.pz,0,0xfbbf24,3.8,1.2,true);
    featherFx(G.px,G.py+4.2,G.pz,16,2.6);
    elemPillar(G.px,G.pz,6.4,1.35,1.3,"light");
    elemBurst(new THREE.Vector3(G.px,G.py+1.2,G.pz),"light",44,3.2,0.85,0.44,4.6);
  }else if(se==="water"){
    /* 水：浮空展開潮汐環，水波由腳下擴散（不位移） */
    G.vx*=0.25;G.vz*=0.25;
    if(G.grounded){G.vy=3.6;G.grounded=false;}
    groundSig("water",G.px,G.pz,5.8,1.9);
    haloFx(G.px,G.py+0.5,G.pz,0,0x93c5fd,3.6,1.2,true);
    helixFx(G.px,G.py+0.05,G.pz,"water",2.2,4.0,1.3,2.4);
    shardOrbitFx(G.px,G.py+1.4,G.pz,"water",2.4,10,1.35);
    elemBurst(new THREE.Vector3(G.px,G.py+1,G.pz),"water",44,3.2,0.85,0.44,4.4);
  }else if(se==="grass"){
    /* 草：拉弓朝目標區射出纏繞箭，藤蔓在落點破土 */
    G.vx*=0.3;G.vz*=0.3;
    groundSig("grass",cx,cz,5.2,1.7);
    groundSig("grass",G.px,G.pz,2.6,0.9);
    elemBurst(new THREE.Vector3(G.px,G.py+1.3,G.pz),"grass",30,2.8,0.7,0.42,3.4);
  }else if(se==="rock"){
    /* 岩：扛錘躍起，朝前方震地砸落 */
    startDash(fx,fz,0.3,15);
    if(G.grounded){G.vy=5.2;G.grounded=false;}
    groundSig("rock",G.px,G.pz,3.8,1.2);
    elemBurst(new THREE.Vector3(G.px,G.py+0.6,G.pz),"rock",40,3.4,0.75,0.46,4.2);
    SFX.rockSwing(1);
  }
  windLight.color=new THREE.Color(sec.color);
  windLight.position.set(cx,G.py+2.6,cz);
  updateSkillCd();
}
/* 戰技時間軸依武器分岔：
   風=繞龍捲螺旋斬聚怪；火=衝鋒火痕＋終點砸地；冰=冰面三段擴散凍結；
   雷=四段瞬移連斬＋電網終結；光=聖環光柱依序審判＋治癒；
   水=潮汐環、草=藤蔓纏繞、岩=震地。 */
function updateSkill(dt){
  if(!skillState)return;
  var u=skillState;u.t+=dt;
  var cx=u.cx,cz=u.cz,cy=u.cy;
  var se=u.elem||"wind",sec=ELEM[se],mult=u.cfg?u.cfg.mult:[1.25,0.75,0.75,1.55],
      pull=u.cfg?u.cfg.pull:0.3;
  var dur=SKILL_DUR,frac=u.t/dur;
  windLight.intensity=frac<0.75?2.4+Math.sin(u.t*18)*0.5:Math.max(0,2.4-(frac-0.75)*9);
  var playerCenter=(se==="light"||se==="thunder"||se==="water"||se==="rock");
  windLight.position.set(playerCenter?G.px:cx,
    (playerCenter?G.py:cy)+3,
    playerCenter?G.pz:cz);
  var flash=frac>0.62&&frac<0.95?Math.sin((frac-0.62)/0.33*Math.PI)*0.75:0;
  $("skillFlash").style.opacity=String(reduced?flash*0.35:flash);
  u.emberT-=dt;
  if(u.emberT<=0&&frac<0.9){
    u.emberT=0.05;
    var ex=(se==="wind"||se==="fire"||se==="grass")?cx:G.px,ez=(se==="wind"||se==="fire"||se==="grass")?cz:G.pz;
    var a=rand(0,TAU),r=rand(2.2,4.8);
    elemBurst(new THREE.Vector3(ex+Math.cos(a)*r,groundH(ex,ez)+rand(0.2,2.6),ez+Math.sin(a)*r),
      se,3,0.8,0.7,0.38,3.4);
  }
  var i,aa;
  if(se==="wind"){
    /* 繞龍捲中心螺旋移動，風痕沿切線飛出 */
    if(frac>0.14&&frac<0.82){
      u.orbitA+=dt*7.2;
      var orad=3.1-Math.sin(frac*Math.PI)*0.7;
      var otx=cx+Math.sin(u.orbitA)*orad,otz=cz+Math.cos(u.orbitA)*orad;
      var ok=1-Math.exp(-dt*10); /* 平滑趨近軌道點，起手不跳位 */
      G.px=lerp(G.px,otx,ok);G.pz=lerp(G.pz,otz,ok);
      G.py=groundH(G.px,G.pz);
      G.face=u.orbitA+Math.PI/2;
      G.vx=0;G.vz=0;G.dashT=0;
      if(Math.random()<dt*46)
        streakFx(G.px,G.py+rand(0.7,1.9),G.pz,u.orbitA+Math.PI/2,
          0x5eead4,17,3.2,0.4);
      if(!reduced&&Math.random()<dt*22)dashGhost(0x2dd4bf);
    }
    if(frac>=0.16&&!u.f1){
      u.f1=true;SFX.windSlash();
      tornadoFx(new THREE.Vector3(cx,0,cz),true,"wind");
      skillDamage(cx,cz,5.2,mult[0],5,pull*0.8,se,1);
      if(!reduced)G.shake=Math.max(G.shake,0.2);
    }
    if(frac>=0.42&&!u.f2){
      u.f2=true;SFX.windSlash();
      helixFx(cx,cy+0.1,cz,"wind",2.7,5.4,0.85,3.2);
      skillDamage(cx,cz,5.6,mult[1],2.5,pull,se,1);
    }
    if(frac>=0.66&&!u.f3){
      u.f3=true;
      groundSig("wind",cx,cz,5.8,1.2);
      skillDamage(cx,cz,5.9,mult[2],2.5,pull,se,2);
    }
    if(frac>=0.86&&!u.f4){
      u.f4=true;SFX.windBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.42);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),se,110,7,1.0,0.5,7.5);
      groundSig("wind",cx,cz,7.6,1.5);
      for(i=0;i<12;i++)
        streakFx(cx,cy+1.0+(i%4)*0.55,cz,i/12*TAU,
          0x99f6e4,18,4.0,0.52);
      skillDamage(cx,cz,7.0,mult[3],12,0,se,2);
    }
  }else if(se==="fire"){
    /* 衝鋒沿路留下熔岩裂紋與火柱 */
    u.trailT-=dt;
    if(frac<0.55&&u.trailT<=0){
      u.trailT=0.09;
      groundSig("fire",G.px,G.pz,2.3,1.0);
      spawnLingeringZone("fireTrail",G.px,G.pz,1.7,2.6);   /* 衝鋒火痕持續燃燒 */
      if(Math.random()<0.75)elemPillar(G.px+rand(-1,1),G.pz+rand(-1,1),rand(2.4,4.2),0.75,0.85,"fire");
      flameWaveFx(G.px,G.pz,G.face,2.4,2.8,0.5);
    }
    if(frac>=0.3&&!u.f1){
      u.f1=true;SFX.fireBoom();
      cx=G.px+Math.sin(G.face)*2.2;cz=G.pz+Math.cos(G.face)*2.2;cy=groundH(cx,cz);
      u.cx=cx;u.cz=cz;u.cy=cy;
      flameWaveFx(cx,cz,G.face,4.0,5.0,0.8);
      groundSig("fire",cx,cz,5.2,1.6);
      elemPillar(cx,cz,6.8,1.7,1.1,"fire");
      skillDamage(cx,cz,5.4,mult[0],7,0,se,2);
      if(!reduced)G.shake=Math.max(G.shake,0.34);
    }
    if(frac>=0.55&&!u.f2){
      u.f2=true;
      for(i=0;i<6;i++){aa=i/6*TAU+0.4;
        elemPillar(cx+Math.cos(aa)*3.6,cz+Math.sin(aa)*3.6,rand(3.4,5.2),0.95,1.0,"fire");}
      skillDamage(cx,cz,5.8,mult[1],4,0,se,2);
    }
    if(frac>=0.86&&!u.f4){
      u.f4=true;SFX.heavyBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.5);G.fovKick=Math.max(G.fovKick,9);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"fire",130,7.5,1.1,0.52,8);
      groundSig("fire",cx,cz,7.4,1.8);
      for(i=0;i<4;i++)flameWaveFx(cx,cz,G.face+i/4*TAU,4.6,4.8,0.85);
      elemPillar(cx,cz,8.2,2.1,1.2,"fire");
      skillDamage(cx,cz,7.0,mult[3],14,0,se,2);
    }
  }else if(se==="ice"){
    /* 扇形冰面推進：三排冰晶簇逐排向前推進，扇面逐排變寬，命中凍結。
       傷害段數與舊版相近（mult[0]／mult[1]+mult[2]*0.5／mult[3]）。 */
    var ifx=Math.sin(u.face),ifz=Math.cos(u.face);
    var iceRow=function(dist,half,multR,powerR){
      var rx=u.startX+ifx*dist,rz=u.startZ+ifz*dist,ry=groundH(rx,rz);
      groundSig("ice",rx,rz,2.6+half*1.5,1.6);
      groundDecalFx(rx,rz,"ice",2.4+half*1.2);
      for(var k=-half;k<=half;k++){
        var aa2=u.face+k*0.36;
        elemPillar(u.startX+Math.sin(aa2)*dist,u.startZ+Math.cos(aa2)*dist,
          rand(3.0,4.8)+ (half-Math.abs(k))*0.5,0.8,1.05,"ice");
      }
      snowflakeFx(rx,ry+3.0,rz,u.face,1.3+half*0.25,1.0);
      skillDamage(rx,rz,2.8+half*1.35,multR,4,0,se,powerR);
      return {x:rx,z:rz,y:ry};
    };
    if(frac>=0.18&&!u.f1){
      u.f1=true;SFX.freeze();
      iceRow(3.2,1,mult[0],2);
    }
    if(frac>=0.45&&!u.f2){
      u.f2=true;SFX.iceBoom();
      iceRow(5.8,2,mult[1]+mult[2]*0.5,2);
      if(!reduced)G.shake=Math.max(G.shake,0.26);
    }
    if(frac>=0.82&&!u.f4){
      u.f4=true;SFX.iceBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.46);G.fovKick=Math.max(G.fovKick,8);}
      var endP=iceRow(8.6,3,mult[3],2);
      elemBurst(new THREE.Vector3(endP.x,endP.y+1.2,endP.z),"ice",110,6.6,1.05,0.5,6.6);
      snowflakeFx(endP.x,endP.y+3.9,endP.z,u.face,2.4,1.3);
      elemPillar(endP.x,endP.z,7.6,1.9,1.2,"ice");
    }
  }else if(se==="thunder"){
    /* 四段瞬移連斬：逐隻閃到敵人身邊，折線軌跡相連 */
    var blinkTimes=[0.08,0.3,0.52,0.74];
    while(u.blinkIdx<4&&frac>=blinkTimes[u.blinkIdx]){
      var bi=u.blinkIdx;u.blinkIdx++;
      var ox=G.px,oz=G.pz,oy=G.py;
      var cand=enemies.filter(function(en){
        return !en.dead&&Math.hypot(en.x-ox,en.z-oz)<15;})
        .sort(function(a2,b2){
          return Math.hypot(a2.x-ox,a2.z-oz)-Math.hypot(b2.x-ox,b2.z-oz);});
      var tgt=cand.length?cand[bi%cand.length]:null;
      if(tgt){
        var side=(bi%2===0)?1:-1;
        var baseA=Math.atan2(ox-tgt.x,oz-tgt.z);
        var na=baseA+side*2.3;
        var bx2=tgt.x+Math.sin(na)*2.1,bz2=tgt.z+Math.cos(na)*2.1;
        startBlink(bx2,bz2,0.15);
        G.face=Math.atan2(tgt.x-bx2,tgt.z-bz2);
      }else{
        var zig=G.face+(bi%2?0.85:-0.85);
        startBlink(G.px+Math.sin(zig)*3.4,G.pz+Math.cos(zig)*3.4,0.15);
      }
      if(!reduced)dashGhost(0xfacc15);
      zigzagFx(new THREE.Vector3(ox,oy+1.15,oz),new THREE.Vector3(G.blink.x1,G.py+1.15,G.blink.z1),0xffffff,0.65,0.36);
      zigzagFx(new THREE.Vector3(ox,oy+0.55,oz),new THREE.Vector3(G.blink.x1,G.py+0.55,G.blink.z1),0xa855f7,0.8,0.36);
      lightningFx(new THREE.Vector3(G.blink.x1,G.py+7.5,G.blink.z1),new THREE.Vector3(G.blink.x1,G.py+0.4,G.blink.z1),0xfde047);
      groundSig("thunder",G.blink.x1,G.blink.z1,3.1,0.9);
      slashArc(new THREE.Vector3(G.blink.x1,G.py,G.blink.z1),G.face,0xfacc15,1.5,0.85*(bi%2?-1:1),bi%2?-1:1,0.24,0.7,1.4);
      elemBurst(new THREE.Vector3(G.blink.x1,G.py+1.1,G.blink.z1),"thunder",30,3.6,0.5,0.42,3.4);
      SFX.zap();swingSfx("thunder",bi);
      skillDamage(G.blink.x1,G.blink.z1,4.6,mult[Math.min(bi,2)]*0.95,5,0,se,2);
      if(tgt&&!tgt.dead)applyStatus(tgt,"thunder",2);
    }
    if(frac>=0.92&&!u.f4){
      u.f4=true;SFX.thunderBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.5);G.fovKick=Math.max(G.fovKick,9);}
      cx=G.px;cz=G.pz;cy=G.py;
      groundSig("thunder",cx,cz,8.0,1.8);
      lightningFx(new THREE.Vector3(cx,cy+12,cz),new THREE.Vector3(cx,cy+0.4,cz),0xffffff);
      for(i=0;i<8;i++){aa=rand(0,TAU);var tr=rand(1.5,6.4);
        lightningFx(new THREE.Vector3(cx+Math.cos(aa)*tr,cy+9,cz+Math.sin(aa)*tr),
                    new THREE.Vector3(cx+Math.cos(aa)*tr,cy+0.4,cz+Math.sin(aa)*tr),0xfde047);
        zigzagFx(new THREE.Vector3(cx,cy+3.0,cz),
                 new THREE.Vector3(cx+Math.cos(aa)*tr,cy+0.6,cz+Math.sin(aa)*tr),0xa855f7,0.55,0.45);}
      elemPillar(cx,cz,7.4,1.9,1.15,"thunder");
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"thunder",120,7.2,1.0,0.5,7.5);
      skillDamage(cx,cz,7.2,mult[3],13,0,se,2);
    }
  }else if(se==="light"){
    /* 聖環光柱依序降臨審判＋持續治癒 */
    cx=G.px;cz=G.pz;cy=groundH(cx,cz);
    var pillarTimes=[0.16,0.32,0.48,0.64];
    while(u.blades<4&&frac>=pillarTimes[u.blades]){
      var pi=u.blades;u.blades++;
      for(i=0;i<3;i++){
        aa=pi/4*TAU+i/3*TAU+0.4;
        elemPillar(cx+Math.cos(aa)*4.6,cz+Math.sin(aa)*4.6,rand(5,7),1.05,1.15,"light");
      }
      haloFx(cx,cy+2.2+pi*0.7,cz,0,pi%2?0xfffbeb:0xfde68a,3.2+pi*0.9,0.95,true);
      featherFx(cx,cy+5.4,cz,7,3.0);
      SFX.lightSwing(pi%2);
      skillDamage(cx,cz,6.0,mult[1]*0.8,3,0,se,1);
      healPlayer(G.maxHp*0.035*refineSpecMul("light"),false);
    }
    if(frac>=0.2&&!u.f1){
      u.f1=true;
      groundSig("light",cx,cz,6.6,1.8);
      skillDamage(cx,cz,5.6,mult[0],4,0,se,2);
    }
    if(frac>=0.86&&!u.f4){
      u.f4=true;SFX.lightBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.46);G.fovKick=Math.max(G.fovKick,9);}
      elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"light",130,7.2,1.15,0.52,8);
      groundSig("light",cx,cz,8.6,2.1);
      haloFx(cx,cy+4.2,cz,0,0xfffbeb,3.2,1.3,true);
      haloFx(cx,cy+1.4,cz,0,0xfde68a,5.6,1.15,true);
      elemPillar(cx,cz,9.4,2.3,1.35,"light");
      featherFx(cx,cy+6.2,cz,22,4.2);
      healPlayer(G.maxHp*0.12*refineSpecMul("light"),false);
      skillDamage(cx,cz,7.4,mult[3],12,0,se,2);
    }
  }else if(se==="water"){
    /* 潮汐環三段擴散：波紋推怪＋持續治癒 */
    cx=G.px;cz=G.pz;cy=G.py;
    if(frac>=0.16&&!u.f1){
      u.f1=true;SFX.waterBoom();
      haloFx(cx,cy+0.5,cz,0,0x93c5fd,5.2,0.85,true);
      groundSig("water",cx,cz,5.4,1.5);
      skillDamage(cx,cz,5.2,mult[0],7,-0.3,se,2);
      healPlayer(G.maxHp*0.04*refineSpecMul("water"),false);
    }
    if(frac>=0.46&&!u.f2){
      u.f2=true;
      haloFx(cx,cy+1.1,cz,0,0x3b82f6,6.6,0.9,true);
      groundSig("water",cx,cz,6.8,1.6);
      for(i=0;i<8;i++){aa=i/8*TAU+0.3;
        elemPillar(cx+Math.cos(aa)*4.8,cz+Math.sin(aa)*4.8,rand(3,4.6),0.85,1.0,"water");}
      skillDamage(cx,cz,6.4,mult[1]+mult[2]*0.5,8,-0.35,se,2);
      healPlayer(G.maxHp*0.05*refineSpecMul("water"),false);
      if(!reduced)G.shake=Math.max(G.shake,0.24);
    }
    if(frac>=0.84&&!u.f4){
      u.f4=true;SFX.waterBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.44);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"water",125,7,1.1,0.5,7.5);
      groundSig("water",cx,cz,8.6,2.0);
      haloFx(cx,cy+0.7,cz,0,0xbfdbfe,8.2,1.1,true);
      elemPillar(cx,cz,8.4,2.0,1.25,"water");
      healPlayer(G.maxHp*0.1*refineSpecMul("water"),false);
      skillDamage(cx,cz,7.6,mult[3],14,-0.4,se,2);
    }
  }else if(se==="grass"){
    /* 纏繞箭齊射 → 藤蔓在落點破土綁怪 → 花開爆發 */
    if(frac>=0.1&&!u.f1){
      u.f1=true;SFX.grassSwing(1);
      for(i=-2;i<=2;i++){
        firePlayerProjectile("arrow",u.face+i*0.14,{
          speed:36,dmg:totalAtk()*mult[0]*0.55*refineMul(),knock:3,elem:"grass",power:2});
      }
      streakFx(G.px,G.py+1.4,G.pz,u.face,0x86efac,26,3.6,0.4);
    }
    if(frac>=0.42&&!u.f2){
      u.f2=true;SFX.grassBoom();
      groundSig("grass",cx,cz,6.4,1.7);
      for(i=0;i<10;i++){aa=i/10*TAU+0.25;
        elemPillar(cx+Math.cos(aa)*4.4,cz+Math.sin(aa)*4.4,rand(3.2,5),0.8,1.1,"grass");}
      elemPillar(cx,cz,5.6,1.4,1.15,"grass");
      skillDamage(cx,cz,6.2,mult[1]+mult[2]*0.5,3,0,se,2);
      if(!reduced)G.shake=Math.max(G.shake,0.24);
    }
    if(frac>=0.84&&!u.f4){
      u.f4=true;SFX.grassBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.44);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"grass",125,7,1.1,0.5,7.5);
      groundSig("grass",cx,cz,8.4,2.0);
      for(i=0;i<12;i++){aa=i/12*TAU+0.15;
        elemPillar(cx+Math.cos(aa)*5.8,cz+Math.sin(aa)*5.8,rand(3.8,5.8),0.95,1.1,"grass");
        streakFx(cx+Math.cos(aa)*5.8,cy+rand(4,6),cz+Math.sin(aa)*5.8,aa,0x86efac,4,3.2,0.5,2.6);}
      skillDamage(cx,cz,7.4,mult[3],11,0,se,2);
    }
  }else if(se==="rock"){
    /* 震地錘：躍起砸落 → 岩柱環 → 崩山終結，命中累積護盾 */
    cx=G.px;cz=G.pz;cy=G.py;
    if(frac>=0.3&&!u.f1){
      u.f1=true;SFX.rockBoom();
      groundSig("rock",cx,cz,5.6,1.6);
      elemPillar(cx,cz,5.4,1.5,1.05,"rock");
      elemBurst(new THREE.Vector3(cx,cy+0.8,cz),"rock",70,5,0.9,0.48,6);
      skillDamage(cx,cz,5.6,mult[0],11,0,se,2);
      if(!reduced)G.shake=Math.max(G.shake,0.42);
    }
    if(frac>=0.58&&!u.f2){
      u.f2=true;SFX.slam();
      groundSig("rock",cx,cz,7.0,1.7);
      for(i=0;i<8;i++){aa=i/8*TAU+0.3;
        elemPillar(cx+Math.cos(aa)*4.9,cz+Math.sin(aa)*4.9,rand(3.6,5.4),0.95,1.05,"rock");}
      skillDamage(cx,cz,6.6,mult[1]+mult[2]*0.5,9,0,se,2);
      if(!reduced)G.shake=Math.max(G.shake,0.36);
    }
    if(frac>=0.86&&!u.f4){
      u.f4=true;SFX.rockBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.56);G.fovKick=Math.max(G.fovKick,9);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"rock",135,7.4,1.15,0.52,8);
      groundSig("rock",cx,cz,8.8,2.1);
      elemPillar(cx,cz,9.0,2.2,1.3,"rock");
      ringFx(new THREE.Vector3(cx,cy,cz),0xd97706,8.5,0.9,cy+0.2);
      skillDamage(cx,cz,7.8,mult[3],16,0,se,2);
    }
  }
  if(u.t>=SKILL_DUR){
    endSkillState();
    setGlow(idleGlowColor,idleGlowIntensity());
    hero._glow=null;
  }
}
