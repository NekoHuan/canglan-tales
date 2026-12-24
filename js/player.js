/* 《蒼嵐物語》js/player.js — 玩家層：移動與姿勢動畫更新。依賴：core/state/combat 狀態。對外：updatePlayer。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 更新：玩家 ================= */
var walkPhase=0,moveBlend=0;
function updatePlayer(dt){
  var dir=G.ultAnim>0?null:inputDir();
  var mag=dir?dir.mag:0;
  var sprint=!!(dir&&(keys.ShiftLeft||keys.ShiftRight)&&G.stamina>1&&G.grounded);
  G.sprinting=sprint;
  if(sprint)G.stamina=Math.max(0,G.stamina-dt*15);
  else G.stamina=Math.min(100,G.stamina+dt*(G.gliding?4:14));
  G.slowT=Math.max(0,(G.slowT||0)-dt);
  var topSpeed=(G.gliding?10:(sprint?9.6:6.5))*(G.speedMul||1)*(G.slowT>0?0.52:1)*((typeof chargeState!=="undefined"&&chargeState.active)?0.38:1);
  var prevVx=G.vx,prevVz=G.vz;
  if(G.dashT>0){
    /* 衝刺：爆發後衰減的速度曲線，方向鎖定 */
    G.dashT-=dt;
    var dp=1-Math.max(0,G.dashT)/G.dashTotal;
    var dashSpeed=G.dashPeak*Math.pow(1-dp,0.62)+3.2;
    G.vx=G.dashX*dashSpeed;
    G.vz=G.dashZ*dashSpeed;
    G.face=angLerp(G.face,Math.atan2(G.dashX,G.dashZ),1-Math.exp(-dt*22));
    /* 殘影 + 風痕 */
    G.ghostT-=dt;
    if(G.ghostT<=0&&!reduced){G.ghostT=0.052;dashGhost(skillState?ELEM[skillState.elem].color:0x7dd3fc);}
    if(Math.random()<dt*70)
      burst(new THREE.Vector3(G.px-G.dashX*0.5+rand(-0.35,0.35),G.py+rand(0.4,1.6),G.pz-G.dashZ*0.5+rand(-0.35,0.35)),
        0xbfe9ff,1,0.4,0.34,0.3,0.25);
    if(G.dashT<=0){G.vx*=0.42;G.vz*=0.42;}   /* 衝刺結束保留部分動量滑出 */
  }else{
    /* 目標速度 → 以加速度趨近：起步漸快、停步滑行、轉彎畫弧 */
    var tx=dir?dir.x*topSpeed*mag:0;
    var tz=dir?dir.z*topSpeed*mag:0;
    var accel=G.grounded?(dir?7.5:8.5):2.6;   /* 空中控制較弱，更有重量感 */
    var k=1-Math.exp(-dt*accel);
    G.vx=lerp(G.vx,tx,k);
    G.vz=lerp(G.vz,tz,k);
    if(Math.hypot(G.vx,G.vz)<0.04&&!dir){G.vx=0;G.vz=0;}
  }
  var speedNow=Math.hypot(G.vx,G.vz);
  G.px+=G.vx*dt;
  G.pz+=G.vz*dt;
  /* 面朝移動方向，轉速隨速度調整；急轉時身體側傾（bank） */
  if(speedNow>0.55&&G.atkAnim<=0&&G.ultAnim<=0){
    var wantFace=Math.atan2(G.vx,G.vz);
    var diff=((wantFace-G.face)%TAU+TAU*1.5)%TAU-Math.PI;
    var turnRate=clamp(11-speedNow*0.45,5.5,11);
    G.face=angLerp(G.face,wantFace,1-Math.exp(-dt*turnRate));
    var bankTarget=clamp(-diff*clamp(speedNow/7,0,1)*0.85,-0.5,0.5);
    G.bank=lerp(G.bank,bankTarget,1-Math.exp(-dt*7));
  }else{
    G.bank=lerp(G.bank,0,1-Math.exp(-dt*6));
  }
  /* 前傾量：由加速度與速度決定，起步前撲、煞車後仰 */
  var accelFwd=((G.vx-prevVx)*Math.sin(G.face)+(G.vz-prevVz)*Math.cos(G.face))/Math.max(dt,0.001);
  var leanTarget=clamp(speedNow*0.016+accelFwd*0.006,-0.16,0.34)+(G.dashT>0?0.34:0);
  G.lean=lerp(G.lean,leanTarget,1-Math.exp(-dt*8));
  /* 步頻與實際速度綁定，腳步不打滑 */
  if(G.grounded&&speedNow>0.4){
    var prevStep=Math.floor(walkPhase/Math.PI);
    walkPhase+=dt*speedNow*1.62;
    if(Math.floor(walkPhase/Math.PI)!==prevStep&&speedNow>3.4){
      /* 落腳揚塵 */
      burst(new THREE.Vector3(G.px+rand(-0.22,0.22),G.py+0.1,G.pz+rand(-0.22,0.22)),
        0xe8f3d8,sprint||G.dashT>0?4:2,0.9,0.42,0.22,0.9);
    }
    /* 急停／反向煞車揚塵 */
    if(dir&&speedNow>5&&(dir.x*G.vx+dir.z*G.vz)/speedNow<-0.35&&Math.random()<dt*24)
      burst(new THREE.Vector3(G.px,G.py+0.12,G.pz),0xf3ead2,3,1.4,0.45,0.26,1.1);
  }
  moveBlend=lerp(moveBlend,clamp(speedNow/6.5,0,1.25),1-Math.exp(-dt*7));
  /* 世界邊界與碰撞 */
  var dc=Math.hypot(G.px,G.pz);
  if(dc>WORLD_R-14){G.px*=(WORLD_R-14)/dc;G.pz*=(WORLD_R-14)/dc;
    if(Math.random()<dt*0.5)toast("前方是不可逾越的山脈");}
  colliders.forEach(function(c){
    var dx=G.px-c.x,dz=G.pz-c.z,d=Math.hypot(dx,dz),min=c.r+0.42;
    if(d<min&&d>0.001&&G.py<groundH(c.x,c.z)+2.2){
      G.px=c.x+dx/d*min;G.pz=c.z+dz/d*min;
    }
  });
  /* 重力 / 跳躍 / 滑翔 */
  var gy=groundH(G.px,G.pz);
  if(!G.grounded){
    if(G.gliding){
      G.vy=lerp(G.vy,-1.7,1-Math.pow(0.01,dt));
      G.stamina-=dt*7;
      if(G.stamina<=0){G.gliding=false;hero.glider.visible=false;toast("體力耗盡！");}
      if(Math.random()<dt*22)
        burst(new THREE.Vector3(G.px+rand(-1,1),G.py+1.6,G.pz+rand(-1,1)),0xe0f2fe,1,0.4,0.5,0.3,-0.5);
    }else G.vy-=23*dt;
    G.py+=G.vy*dt;
    if(G.py<=gy){
      if(G.vy<-4)G.landT=0.24;   /* 落地緩衝（屈膝下沉） */
      G.py=gy;G.vy=0;G.grounded=true;
      if(G.gliding){G.gliding=false;hero.glider.visible=false;}
      burst(new THREE.Vector3(G.px,G.py+0.12,G.pz),0xffffff,7,1.4,0.35,0.24,1);
    }
  }else{
    G.py=lerp(G.py,gy,1-Math.pow(0.00001,dt));
    if(gy<G.py-1.6){G.grounded=false;G.vy=0;} /* 走下懸崖 */
  }
  /* 計時器 */
  G.atkCd=Math.max(0,G.atkCd-dt);
  if(G.atkBuffered&&G.atkCd<=0){G.atkBuffered=false;doAttack();}
  var prevComboT=G.comboT;
  G.comboT=Math.max(0,G.comboT-dt);
  if(prevComboT>0&&G.comboT<=0)updateComboHud();
  if(G.comboT>0)$("comboBarFill").style.width=(G.comboT/G.comboWindow*100)+"%";
  G.skillCd=Math.max(0,G.skillCd-dt);
  if(G.atkBuffT>0){G.atkBuffT-=dt;if(G.atkBuffT<=0){G.atkBuffT=0;toast("力量藥劑效果結束");}updateHUD();}
  G.hurtT=Math.max(0,G.hurtT-dt);
  G.invuln=Math.max(0,G.invuln-dt);
  updateHurtVignette(dt);
  if(G.skillCd>0)updateSkillCd();else if($("skillCd").style.display!=="none")updateSkillCd();
  /* 寶箱互動（靠近自動開啟） */
  chests.forEach(function(ch){
    if(ch.opened)return;
    if(Math.hypot(ch.x-G.px,ch.z-G.pz)<2.1){
      ch.opened=true;SFX.chest();
      var gems=ch.rich?60:25,coins=ch.rich?300:130;
      G.gems+=gems;G.coins+=coins;G.hp=Math.min(G.maxHp,G.hp+180);
      var chestLoot=[grantOre(ch.rich?6:3)];
      if(Math.random()<(ch.rich?0.5:0.2))chestLoot.push(grantRandomCore());
      if(ch.rich&&Math.random()<0.3)chestLoot.push(grantRandomDup());
      toast("開啟"+(ch.rich?"珍貴":"普通")+"寶箱！星石 +"+gems+" · 金幣 +"+coins+" · "+chestLoot.join("・"));
      burst(new THREE.Vector3(ch.x,groundH(ch.x,ch.z)+1,ch.z),0xfbbf24,36,3,0.9,0.36,4.5);
      questEvent("chest");updateHUD();saveGame();
    }
  });
  /* 拾取 */
  pickups.forEach(function(p){
    if(p.taken)return;
    var d=Math.hypot(p.x-G.px,p.z-G.pz);
    if(d<3.2&&p.kind==="energy"){ /* 能量微粒自動飛向玩家 */
      p.x=lerp(p.x,G.px,dt*6);p.z=lerp(p.z,G.pz,dt*6);
      p.group.position.x=p.x;p.group.position.z=p.z;
    }
    if(d<1.35){
      p.taken=true;scene.remove(p.group);disposeObj(p.group);SFX.pickup();
      if(p.kind==="apple"){
        var heal=Math.round(G.maxHp*0.22);
        G.hp=Math.min(G.maxHp,G.hp+heal);
        dmgNum(new THREE.Vector3(G.px,G.py+2.2,G.pz),"+"+heal,"heal");
        toast("吃下蘋果，回復生命");
        setTimeout(function(){
          var aa=rand(0,TAU),qq=clampWorld(G.px+Math.cos(aa)*rand(20,45),G.pz+Math.sin(aa)*rand(20,45));
          addPickup("apple",qq.x,qq.z);
        },14000);
      }else if(p.kind==="star"){
        G.stars++;G.gems+=15;G.energy=clamp(G.energy+25,0,100);
        toast("收集星輝！星石 +15（共 "+G.stars+" 顆）");
        burst(new THREE.Vector3(p.x,groundH(p.x,p.z)+1.2,p.z),0x67e8f9,30,3,0.8,0.34,4);
        questEvent("star");saveGame();
      }else{
        G.energy=clamp(G.energy+9,0,100);
      }
      updateHUD();
    }
  });
  /* 區域偵測：進入新區域提示＋委託進度 */
  var zn=zoneAt(G.px,G.pz);
  if(zn.id!==G.zoneId){
    G.zoneId=zn.id;
    $("zoneName").textContent="📍 "+zn.icon+" "+zn.name;
    var zoneBoss=enemies.filter(function(en){
      return en.boss&&!en.dead&&zoneAt(en.homeX,en.homeZ).id===zn.id;})[0];
    var zoneElites=enemies.filter(function(en){
      return en.elite&&!en.boss&&!en.dead&&zoneAt(en.homeX,en.homeZ).id===zn.id;}).length;
    showRegionBanner(zn);
    toast(zn.icon+" 進入【"+zn.name+"】— "+zn.desc+
      (zoneBoss?"　💀 區域 Boss「"+zoneBoss.def.name+"」在此！":"")+
      (zoneElites?"　👑 精英怪 ×"+zoneElites:""));
    if(!G.zonesVisited[zn.id]){
      G.zonesVisited[zn.id]=true;
      if(zn.id!=="plain")questEvent("zone");
    }
  }
  animateHero(dt);
}
/* ===== 姿勢捕捉與混合（收招／起手過渡共用） ===== */
function capturePose(){
  function r(o){return {x:o.rotation.x,y:o.rotation.y,z:o.rotation.z}}
  return {
    hipsP:{x:hero.hips.position.x,y:hero.hips.position.y,z:hero.hips.position.z},
    hipsR:r(hero.hips),torsoR:r(hero.torso),headR:r(hero.head),
    armL:r(hero.armL),armR:r(hero.armR),foreL:r(hero.foreL),foreR:r(hero.foreR),
    legL:r(hero.legL),legR:r(hero.legR),shinL:r(hero.shinL),shinR:r(hero.shinR),
    swordR:r(hero.weaponR),skirtS:hero.skirt.scale.x,
    groupY:hero.group.position.y-G.py,groupRY:hero.group.rotation.y-G.face
  };
}
function blendPose(from,w){
  function br(obj,f){
    obj.rotation.x=angLerp(obj.rotation.x,f.x,w);
    obj.rotation.y=angLerp(obj.rotation.y,f.y,w);
    obj.rotation.z=angLerp(obj.rotation.z,f.z,w);
  }
  br(hero.hips,from.hipsR);br(hero.torso,from.torsoR);br(hero.head,from.headR);
  br(hero.armL,from.armL);br(hero.armR,from.armR);
  br(hero.foreL,from.foreL);br(hero.foreR,from.foreR);
  br(hero.legL,from.legL);br(hero.legR,from.legR);
  br(hero.shinL,from.shinL);br(hero.shinR,from.shinR);
  br(hero.weaponR,from.swordR);
  hero.hips.position.x=lerp(hero.hips.position.x,from.hipsP.x,w);
  hero.hips.position.y=lerp(hero.hips.position.y,from.hipsP.y,w);
  hero.hips.position.z=lerp(hero.hips.position.z,from.hipsP.z,w);
  var fs=lerp(hero.skirt.scale.x,from.skirtS,w);
  hero.skirt.scale.set(fs,1,fs);hero.skirtTrim.scale.set(fs,fs,1);
  hero.group.position.y=lerp(hero.group.position.y,G.py+from.groupY,w);
  hero.group.rotation.y=angLerp(hero.group.rotation.y,G.face+from.groupRY,w);
}
function startRecover(dur,flourish){
  recoverState={t:dur,dur:dur,pose:capturePose(),flourish:flourish||0};
}
var tailSwing={x:0.25,v:0},capeSwing={x:0.16,v:0};
function springTo(state,target,stiff,damp,dt){
  var f=(target-state.x)*stiff-state.v*damp;
  state.v+=f*dt;state.x+=state.v*dt;
  return state.x;
}
function animateHero(dt){
  hero.group.position.set(G.px,G.py,G.pz);
  hero.group.rotation.y=G.face;
  hero.group.rotation.z=G.bank*0.55;
  var t=G.time;
  var speedNow=Math.hypot(G.vx,G.vz);
  var run=clamp(speedNow/9.6,0,1.18);          /* 0 站立 → 1 疾跑 → >1 衝刺 */
  var runAmp=clamp(speedNow/6.5,0,1.15);
  var dashing=G.dashT>0;
  G.landT=Math.max(0,G.landT-dt);
  var landSquash=G.landT>0?Math.sin(G.landT/0.24*Math.PI):0;
  var ph=walkPhase;
  var swing=Math.sin(ph)*0.92*runAmp;
  /* 腿：髖部擺動 + 膝蓋在擺動期彎曲、支撐期伸直 */
  hero.legL.rotation.x=swing;
  hero.legR.rotation.x=-swing;
  hero.shinL.rotation.x=(0.14+Math.max(0,-Math.cos(ph))*1.18)*runAmp+landSquash*0.85;
  hero.shinR.rotation.x=(0.14+Math.max(0,Math.cos(ph))*1.18)*runAmp+landSquash*0.85;
  hero.legL.rotation.z=0.045;hero.legR.rotation.z=-0.045;
  /* 髖部：上下彈跳、左右搖擺、與肩膀反向扭轉 */
  var bob=Math.abs(Math.cos(ph))*0.085*runAmp;
  hero.hips.position.y=0.98+bob-landSquash*0.17+Math.sin(t*2.1)*0.013*(1-runAmp);
  hero.hips.position.x=Math.sin(ph)*0.045*runAmp;
  hero.hips.rotation.y=-Math.sin(ph)*0.15*runAmp;
  hero.hips.rotation.z=Math.cos(ph)*0.055*runAmp+G.bank*0.3;
  hero.hips.rotation.x=G.lean*0.45+landSquash*0.3;
  /* 軀幹：前傾（加速度驅動）+ 反向扭轉 + 呼吸 */
  var breathe=Math.sin(t*2.3)*0.02*(1-runAmp);
  hero.torso.rotation.x=G.lean+(G.gliding?0.5:0)+breathe+landSquash*0.22;
  hero.torso.rotation.y=Math.sin(ph)*0.17*runAmp;
  hero.torso.rotation.z=-Math.cos(ph)*0.045*runAmp-G.bank*0.35;
  /* 頭部穩定：抵銷軀幹俯仰，跑動時微微點頭 */
  hero.head.rotation.x=-G.lean*0.62+Math.sin(ph*2)*0.035*runAmp;
  hero.head.rotation.y=Math.sin(t*0.7)*0.09*(1-runAmp);
  hero.head.rotation.z=G.bank*0.4;
  /* 披風與雙馬尾：彈簧跟隨，速度越快飄得越高，帶滯後擺動 */
  var capeTarget=0.16+run*0.85+(dashing?0.55:0)+(G.gliding?0.55:0)-G.vy*0.012;
  hero.cape.rotation.x=springTo(capeSwing,capeTarget,46,7.5,dt)+Math.sin(t*11)*0.045*runAmp;
  hero.cape.rotation.z=Math.sin(ph)*0.1*runAmp+G.bank*0.6;
  var tailTarget=0.22+run*0.95+(dashing?0.5:0)-G.vy*0.014;
  var tailX=springTo(tailSwing,tailTarget,58,6.8,dt);
  hero.tails[0].rotation.x=tailX+Math.sin(ph*2+0.6)*0.09*runAmp+Math.sin(t*3.1)*0.05;
  hero.tails[1].rotation.x=tailX+Math.cos(ph*2)*0.09*runAmp+Math.cos(t*2.7)*0.05;
  hero.tails[0].rotation.z=0.12+G.bank*0.7+Math.sin(ph)*0.07*runAmp;
  hero.tails[1].rotation.z=-0.12+G.bank*0.7-Math.sin(ph)*0.07*runAmp;
  /* 裙襬隨速度張開並旋轉飄動 */
  var flare=1+run*0.22+(dashing?0.16:0);
  hero.skirt.scale.set(flare,1,flare);
  hero.skirtTrim.scale.set(flare,flare,1);
  hero.skirt.rotation.y=Math.sin(ph)*0.14*runAmp;
  hero.gem.rotation.y+=dt*2.4;
  /* 持劍待機：站定時是自然的備戰姿勢——側身、右手屈肘提劍斜指上方，
     左手放鬆、雙腿微前後站，呼吸帶動劍尖輕晃；跑起來才切換成擺臂跑姿。
     收招混合的目標就是這個姿勢，所以不會再跳回「拿木棒」的預設樣子。 */
  var idleW=(G.grounded&&!dashing)?clamp(1-runAmp*1.7,0,1):0;
  hero.armL.rotation.set(lerp(-swing*0.82,0.14+Math.sin(t*2.3+0.7)*0.035,idleW),0,
    lerp(0.17+run*0.1,0.34,idleW));
  hero.armR.rotation.set(lerp(swing*0.82-0.22,-0.38+Math.sin(t*2.3)*0.03,idleW),0,
    lerp(-0.17-run*0.1,-0.14,idleW));
  hero.foreL.rotation.x=lerp(-0.35-runAmp*0.75+Math.max(0,Math.sin(ph))*0.3*runAmp,-0.58,idleW);
  hero.foreR.rotation.x=lerp(-0.5-runAmp*0.42+Math.max(0,-Math.sin(ph))*0.25*runAmp,-0.62,idleW);
  hero.torso.rotation.y+=idleW*-0.2;
  hero.hips.rotation.y+=idleW*0.13;
  hero.hips.position.y-=idleW*0.035;
  hero.legL.rotation.x+=idleW*0.16;hero.shinL.rotation.x+=idleW*0.2;
  hero.legR.rotation.x-=idleW*0.2;hero.shinR.rotation.x+=idleW*0.24;
  hero.head.rotation.z+=idleW*Math.sin(t*0.9)*0.045;
  /* 待機握持依武器不同：弓左手前舉、法器右手托掌、太刀手按刀柄、
     大錘/大劍/聖錘扛肩、雙短劍雙手垂側、長槍斜持 */
  if(idleW>0.02){
    var wt=hero.weaponType();
    function idleArm(arm,fore,ax,az,fx2){
      arm.rotation.x=lerp(arm.rotation.x,ax,idleW);
      arm.rotation.z=lerp(arm.rotation.z,az,idleW);
      fore.rotation.x=lerp(fore.rotation.x,fx2,idleW);
    }
    if(wt==="bow"){
      idleArm(hero.armL,hero.foreL,-1.45,0.25,-0.12);
      idleArm(hero.armR,hero.foreR,-0.5,-0.35,-1.15);
    }else if(wt==="orb"){
      idleArm(hero.armR,hero.foreR,-0.95,-0.55,-0.85);
      idleArm(hero.armL,hero.foreL,0.25,0.5,-0.75);
    }else if(wt==="katana"){
      idleArm(hero.armR,hero.foreR,0.32,-0.3,-0.55);
      idleArm(hero.armL,hero.foreL,0.2,0.42,-0.5);
    }else if(wt==="hammer"||wt==="greatsword"||wt==="mace"){
      idleArm(hero.armR,hero.foreR,-2.15,-0.55,-1.9);
      idleArm(hero.armL,hero.foreL,0.3,0.45,-0.6);
    }else if(wt==="daggers"){
      idleArm(hero.armR,hero.foreR,0.18,-0.42,-0.4);
      idleArm(hero.armL,hero.foreL,0.18,0.42,-0.4);
    }else if(wt==="spear"){
      idleArm(hero.armR,hero.foreR,-0.75,-0.3,-0.9);
      idleArm(hero.armL,hero.foreL,-0.35,0.55,-1.05);
    }
  }
  /* 劍身角度隨狀態平滑轉換：戰鬥時揮砍角度、待機斜舉、跑步斜垂身側 */
  var inCombat=G.atkAnim>0||G.skillAnim>0||G.ultAnim>0;
  var wtype=hero.weaponType();
  /* 每把武器的待機/戰鬥握持角度：扛肩、按刀、斜持槍、垂雙劍… */
  var WANG={dual:[1.05,Math.PI/2.15],daggers:[2.5,2.2],greatsword:[2.75,Math.PI/2.15],
    spear:[0.72,Math.PI/2.3],katana:[-2.35,Math.PI/2.15],orb:[1.2,1.2],
    bow:[1.2,1.2],hammer:[2.85,Math.PI/2.15],mace:[2.6,Math.PI/2.15]}[wtype]||[1.05,Math.PI/2.15];
  var swordTX=inCombat?WANG[1]:lerp(1.28,WANG[0],idleW);
  var swordTZ=inCombat?0:lerp(-0.18,-0.08,idleW);
  var swordK=1-Math.exp(-dt*(inCombat?16:9));
  hero.weaponR.rotation.x=lerp(hero.weaponR.rotation.x,swordTX,swordK);
  hero.weaponR.rotation.z=lerp(hero.weaponR.rotation.z,swordTZ,swordK);
  hero.weaponR.rotation.y=lerp(hero.weaponR.rotation.y,idleW*0.18,swordK);
  /* 法器水晶球浮空旋轉＋上下漂浮；弓箭在攻擊/戰技時搭在弦上 */
  if(hero.orbFloat.visible){
    hero.orbSpin.rotation.y+=dt*2.4;
    hero.orbFloat.position.y=0.82+Math.sin(t*2.6)*0.055+(inCombat?0.1:0);
    hero.orbFloat.position.x=0.46+Math.sin(t*1.7)*0.03;
  }
  if(hero.bowArrow)
    hero.bowArrow.visible=(wtype==="bow"&&
      ((G.atkAnim>0&&G.atkAnim>G.atkDur*0.45)||G.skillAnim>0));
  /* 劍首雙色飄帶隨速度與呼吸擺動 */
  hero.ribbons[0].rotation.x=0.25+run*0.9+Math.sin(t*5.2)*0.16*(0.4+runAmp);
  hero.ribbons[1].rotation.x=0.25+run*0.9+Math.cos(t*4.6)*0.16*(0.4+runAmp);
  hero.ribbons[0].rotation.z=-0.22-Math.sin(ph)*0.12*runAmp;
  hero.ribbons[1].rotation.z=0.22+Math.cos(ph)*0.12*runAmp;
  /* 腰後長飄帶／臉側髮束／編髮：次級跟隨擺動，速度越快飄得越高 */
  if(hero.flow)hero.flow.forEach(function(f){
    f.obj.rotation.x=f.baseX+(run*0.8+(dashing?0.4:0)-G.vy*0.012)*f.k
      +Math.sin(t*3.4+f.phase)*(0.05+runAmp*0.13)*f.k;
    f.obj.rotation.z=f.baseZ+Math.sin(t*2.6+f.phase*1.7)*(0.04+runAmp*0.09)*f.k
      +G.bank*0.55*f.k;
  });
  if(hero.tick)hero.tick(t,dt,run,runAmp,dashing);
  /* 劍芯光紋跟隨劍身元素發光 */
  if(hero.weaponType()==="dual"){
    hero.bladeCore.material.color.copy(hero.blade.material.emissive);
    hero.bladeCore.material.opacity=clamp(0.3+hero.blade.material.emissiveIntensity*0.36,0,0.95);
  }
  if(typeof chargeState!=="undefined"&&chargeState.active&&G.atkAnim<=0){
    /* 蓄力姿勢：壓低重心、武器後拉蓄勢，階數越高抖動越強 */
    var chK=clamp(chargeState.t/1.2,0,1);
    hero.hips.position.y-=0.10+chK*0.10;
    hero.torso.rotation.x+=0.28+chK*0.22;
    hero.torso.rotation.y-=0.45+chK*0.3;
    hero.armR.rotation.set(-2.5-chK*0.5+Math.sin(t*30)*0.03*chK,0,-0.5);
    hero.foreR.rotation.x=-0.9;
    hero.armL.rotation.set(0.55,0,0.75);hero.foreL.rotation.x=-0.7;
    hero.legL.rotation.x=0.75;hero.shinL.rotation.x=1.05;
    hero.legR.rotation.x=-0.65;hero.shinR.rotation.x=0.35;
    hero.head.rotation.x-=0.3;
  }
  if(G.ultAnim>0){
    G.ultAnim-=dt;
    var ut=G.ultDurCur-Math.max(0,G.ultAnim);      /* 大招進行時間 */
    ultPose(ut,G.ultDurCur);
    if(G.ultAnim<=0)startRecover(0.42,0.6);
  }else if(G.skillAnim>0){
    /* 戰技姿勢剪影依武器完全不同：
       風=水平鑽頭旋身、火=雙手重劈衝鋒、冰=單腳芭蕾迴旋、
       雷=壓低瞬身、光=浮空祈禱、雙生=雙螺旋旋身 */
    G.skillAnim-=dt;
    var sf=1-Math.max(0,G.skillAnim)/SKILL_DUR;
    var skElem=skillState?skillState.elem:"wind";
    var skWelem=skillState?skillState.welem:weaponElem();
    var sweep=Math.sin(sf*Math.PI*3);
    hero.skirt.scale.set(1.45,1,1.45);hero.skirtTrim.scale.set(1.45,1.45,1);
    hero.cape.rotation.x=1.25;hero.tails[0].rotation.x=1.35;hero.tails[1].rotation.x=1.35;
    if(skElem==="wind"){
      /* 水平旋身如鑽頭，繞龍捲飛行 */
      hero.group.rotation.y=G.face+sf*TAU*3.2;
      hero.group.position.y=G.py+0.55+Math.sin(sf*Math.PI)*0.75;
      hero.torso.rotation.x=1.02;
      hero.armR.rotation.set(-2.05,0,-0.12);hero.foreR.rotation.x=-0.04;
      hero.armL.rotation.set(0.95+sweep*0.3,0,0.75);hero.foreL.rotation.x=-0.4;
      hero.head.rotation.x=-0.62;
      hero.legL.rotation.x=0.85;hero.shinL.rotation.x=1.25;
      hero.legR.rotation.x=-0.7;hero.shinR.rotation.x=0.45;
    }else if(skElem==="fire"){
      /* 雙手舉劍衝鋒→砸地 */
      var fslam=sf<0.42?sf/0.42:1;
      var fdown=sf<0.62?0:Math.min(1,(sf-0.62)/0.2);
      hero.group.position.y=G.py+Math.sin(Math.min(1,sf*1.2)*Math.PI)*0.85;
      hero.armR.rotation.set(lerp(-1.4,-3.15,fslam)+fdown*3.9,0,-0.35);
      hero.foreR.rotation.x=-0.22;
      hero.armL.rotation.set(lerp(-0.6,-2.85,fslam)+fdown*3.8,0,0.55);hero.foreL.rotation.x=-0.45;
      hero.torso.rotation.x=lerp(0.55,-0.3,fslam)+fdown*1.15;
      hero.head.rotation.x=lerp(-0.35,-0.45,fslam)+fdown*0.8;
      hero.legL.rotation.x=0.9;hero.shinL.rotation.x=1.15;
      hero.legR.rotation.x=-0.85;hero.shinR.rotation.x=0.35;
      hero.hips.position.y-=0.1+fdown*0.12;
    }else if(skElem==="ice"){
      /* 單腳芭蕾迴旋，雙臂舒展如雪花 */
      hero.group.rotation.y=G.face+sf*TAU*2.4;
      hero.group.position.y=G.py+Math.sin(sf*Math.PI)*0.5;
      hero.armR.rotation.set(-2.65,0,-1.05);hero.foreR.rotation.x=-0.14;
      hero.armL.rotation.set(-2.15,0,1.4);hero.foreL.rotation.x=-0.26;
      hero.torso.rotation.x=-0.18;hero.head.rotation.x=-0.46;hero.head.rotation.z=0.18;
      hero.legL.rotation.x=0.1;hero.shinL.rotation.x=0.16;
      hero.legR.rotation.x=-1.0;hero.shinR.rotation.x=1.9;
    }else if(skElem==="thunder"){
      /* 壓到最低的瞬身姿態，瞬移間殘影連閃 */
      hero.group.rotation.y=G.face+sweep*0.55;
      hero.group.position.y=G.py+Math.abs(Math.sin(sf*Math.PI*4))*0.22;
      hero.torso.rotation.x=0.95;
      hero.armR.rotation.set(-2.3+sweep*1.7,0,-1.25);hero.foreR.rotation.x=-0.35;
      hero.armL.rotation.set(1.15-sweep*0.8,0,0.95);hero.foreL.rotation.x=-0.8;
      hero.head.rotation.x=-0.6;
      hero.legL.rotation.x=1.05;hero.shinL.rotation.x=1.3;
      hero.legR.rotation.x=-0.9;hero.shinR.rotation.x=0.28;
      hero.hips.position.y-=0.3;
      if(Math.random()<dt*44&&!reduced)dashGhost(0xfacc15);
    }else if(skElem==="water"){
      /* 浮空推掌：雙掌交替推出水波、緩慢旋轉 */
      hero.group.rotation.y=G.face+sf*TAU*1.3;
      hero.group.position.y=G.py+0.55+Math.sin(sf*Math.PI)*0.8;
      hero.armR.rotation.set(-1.9+sweep*0.45,0,-0.5);hero.foreR.rotation.x=-0.35-Math.max(0,sweep)*0.5;
      hero.armL.rotation.set(-1.9-sweep*0.45,0,0.5);hero.foreL.rotation.x=-0.35-Math.max(0,-sweep)*0.5;
      hero.torso.rotation.x=-0.12;hero.head.rotation.x=-0.4;
      hero.legL.rotation.x=0.5;hero.shinL.rotation.x=1.3;
      hero.legR.rotation.x=-0.3;hero.shinR.rotation.x=0.95;
    }else if(skElem==="grass"){
      /* 拉弓連射：左手持弓前舉、右手反覆拉弦 */
      hero.group.position.y=G.py+Math.sin(sf*Math.PI)*0.25;
      hero.armL.rotation.set(-1.55,0,0.22);hero.foreL.rotation.x=-0.08;
      var draw=Math.abs(Math.sin(sf*Math.PI*2.5));
      hero.armR.rotation.set(lerp(-1.5,-0.75,draw),0,-0.55);
      hero.foreR.rotation.x=lerp(-0.15,-2.25,draw);
      hero.torso.rotation.x=0.08;hero.torso.rotation.y=0.5;
      hero.head.rotation.x=-0.22;hero.head.rotation.y=-0.45;
      hero.legL.rotation.x=0.65;hero.shinL.rotation.x=0.85;
      hero.legR.rotation.x=-0.6;hero.shinR.rotation.x=0.4;
      hero.hips.position.y-=0.14;
    }else if(skElem==="rock"){
      /* 扛錘躍起砸地：舉錘→加速下砸→震地收勢 */
      var rslam=sf<0.34?sf/0.34:1;
      var rdown=sf<0.5?0:Math.min(1,(sf-0.5)/0.18);
      hero.group.position.y=G.py+Math.sin(Math.min(1,sf*1.5)*Math.PI)*1.0;
      hero.armR.rotation.set(lerp(-1.6,-3.2,rslam)+rdown*4.0,0,-0.35);
      hero.foreR.rotation.x=-0.25;
      hero.armL.rotation.set(lerp(-0.7,-2.95,rslam)+rdown*3.9,0,0.55);hero.foreL.rotation.x=-0.5;
      hero.torso.rotation.x=lerp(0.45,-0.38,rslam)+rdown*1.25;
      hero.head.rotation.x=lerp(-0.3,-0.48,rslam)+rdown*0.85;
      hero.legL.rotation.x=0.95;hero.shinL.rotation.x=1.2;
      hero.legR.rotation.x=-0.85;hero.shinR.rotation.x=0.35;
      hero.hips.position.y-=0.12+rdown*0.14;
    }else if(skElem==="light"){
      /* 浮空祈禱：雙手合十高舉、緩慢旋轉升降 */
      hero.group.rotation.y=G.face+sf*TAU*1.1;
      hero.group.position.y=G.py+0.75+Math.sin(sf*Math.PI)*0.95;
      hero.armR.rotation.set(-3.05,0,-0.16);hero.foreR.rotation.x=-0.5;
      hero.armL.rotation.set(-3.05,0,0.16);hero.foreL.rotation.x=-0.5;
      hero.torso.rotation.x=-0.24;hero.head.rotation.x=-0.52;
      hero.legL.rotation.x=0.55;hero.shinL.rotation.x=1.45;
      hero.legR.rotation.x=-0.3;hero.shinR.rotation.x=1.05;
    }
    if(Math.random()<dt*60)
      elemBurst(new THREE.Vector3(G.px+rand(-0.9,0.9),G.py+rand(0.3,1.9),G.pz+rand(-0.9,0.9)),
        skWelem==="dual"&&Math.random()<0.5?"fire":skElem,2,1.2,0.5,0.34,1.6);
    if(G.skillAnim<=0)startRecover(0.45,1);
}else if(G.atkAnim>0){
    /* 普攻姿勢剪影依武器完全不同：風貼地連刺、火跳起雙手重劈、
       冰單腳迴旋、雷壓低反手瞬斬、光祈禱浮空、雙生火風交替 */
    G.atkAnim-=dt;
    var af=clamp(1-Math.max(0,G.atkAnim)/G.atkDur,0,1);
    var arc=Math.sin(af*Math.PI);
    var e=swingEase(af);
    var stgElem=stageElem(G.combo);
    setBladeGlow(stgElem,ELEM[stgElem].color,stgElem==="fusion"?1.9:1.55);
    var pose=(curCombo()[G.combo]||{}).pose||"windStab";
    var spinE=af<0.5?2*af*af:1-Math.pow(-2*af+2,2)/2;
    var thrustE=af<0.28?-(af/0.28)*0.25:lerp(-0.25,1,1-Math.pow(1-(af-0.28)/0.72,3));
    var th=clamp(thrustE,0,1);
    var chopE=af<0.38?-(af/0.38)*0.32:lerp(-0.32,1,Math.pow((af-0.38)/0.62,1.7));
    var ce=clamp(chopE,0,1);
    if(pose==="windStab"||pose==="windTriple"){
      /* 低身疾刺：軀幹幾乎水平、劍直刺前方；三連刺手臂快速伸縮三次 */
      var stabOsc=pose==="windTriple"?Math.abs(Math.sin(af*Math.PI*3)):th;
      hero.torso.rotation.x=0.78+stabOsc*0.22;
      hero.torso.rotation.y=lerp(0.5,-0.35,th);
      hero.armR.rotation.set(-1.95,0,-0.05);
      hero.foreR.rotation.x=lerp(-1.5,-0.03,stabOsc);
      hero.armL.rotation.set(lerp(-0.3,1.25,th),0,0.55);hero.foreL.rotation.x=-0.4;
      hero.legL.rotation.x=0.95;hero.shinL.rotation.x=1.05;
      hero.legR.rotation.x=-0.95;hero.shinR.rotation.x=0.18;
      hero.hips.position.y-=0.22+arc*0.04;hero.head.rotation.x=-0.55;
      hero.group.position.y=G.py+arc*0.14;
    }else if(pose==="windLowSpin"||pose==="windCyclone"){
      /* 貼地旋身／躍空龍捲：水平旋轉、雙臂張開如風車 */
      hero.group.rotation.y=G.face+spinE*TAU*(pose==="windCyclone"?1.6:1.15);
      hero.group.position.y=G.py+arc*(pose==="windCyclone"?0.85:0.16);
      hero.torso.rotation.x=pose==="windCyclone"?0.55:0.82;
      hero.armR.rotation.set(-1.7,0,-1.5);hero.foreR.rotation.x=-0.05;
      hero.armL.rotation.set(-1.7,0,1.5);hero.foreL.rotation.x=-0.05;
      hero.legL.rotation.x=0.9;hero.shinL.rotation.x=1.3;
      hero.legR.rotation.x=-0.85;hero.shinR.rotation.x=0.4;
      hero.hips.position.y-=pose==="windCyclone"?0.02:0.24;
      hero.skirt.scale.set(1.5,1,1.5);hero.skirtTrim.scale.set(1.5,1.5,1);
    }else if(pose==="windDashThrust"||pose==="dualWindThrust"){
      /* 貫風突刺：全身拉成一線 */
      hero.torso.rotation.x=0.62+th*0.3;
      hero.torso.rotation.y=lerp(0.6,-0.3,th);
      hero.armR.rotation.set(-1.85,0,-0.08);
      hero.foreR.rotation.x=lerp(-1.6,-0.02,th);
      hero.armL.rotation.set(lerp(-0.5,1.35,th),0,0.5);hero.foreL.rotation.x=-0.3;
      hero.legL.rotation.x=0.85;hero.shinL.rotation.x=0.9;
      hero.legR.rotation.x=-1.0;hero.shinR.rotation.x=0.15;
      hero.hips.position.y-=0.14;hero.head.rotation.x=-0.45;
      hero.group.position.y=G.py+arc*0.2;
    }else if(pose==="fireLeapChop"){
      /* 跳起雙手重劈：躍空舉劍→加速砸落 */
      hero.group.position.y=G.py+Math.max(0,-chopE)*1.15;
      hero.armR.rotation.set(lerp(-3.15,0.8,ce),0,lerp(-0.2,-0.5,ce));
      hero.foreR.rotation.x=lerp(-0.3,-0.06,ce);
      hero.armL.rotation.set(lerp(-2.85,0.95,ce),0,lerp(0.55,0.45,ce));hero.foreL.rotation.x=-0.5;
      hero.torso.rotation.x=lerp(-0.34,0.85,ce);hero.torso.rotation.y=lerp(0.3,-0.2,ce);
      hero.head.rotation.x=lerp(-0.4,0.38,ce);
      hero.legL.rotation.x=lerp(0.85,-0.65,ce);hero.shinL.rotation.x=lerp(1.3,0.45,ce);
      hero.legR.rotation.x=lerp(-0.55,0.75,ce);hero.shinR.rotation.x=lerp(0.7,1.05,ce);
      hero.hips.position.y-=Math.sin(Math.min(1,af*1.6)*Math.PI)*0.16;
    }else if(pose==="fireDragUpper"||pose==="dualFire2"){
      /* 拖地火浪上撩：劍尖擦地由下往上掀起 */
      hero.armR.rotation.set(lerp(1.05,-2.9,e),0,lerp(-0.9,0.7,e));
      hero.foreR.rotation.x=lerp(-0.15,-0.5,e);
      hero.torso.rotation.x=lerp(0.72,-0.3,e);hero.torso.rotation.y=lerp(0.85,-0.8,e);
      hero.head.rotation.x=lerp(0.3,-0.42,e);
      hero.armL.rotation.set(lerp(-1.4,0.9,e),0,0.9);hero.foreL.rotation.x=-0.6;
      hero.legL.rotation.x=lerp(-0.6,0.4,e);hero.shinL.rotation.x=0.5;
      hero.legR.rotation.x=lerp(0.7,-0.35,e);hero.shinR.rotation.x=0.65;
      hero.hips.position.y-=0.12+Math.sin(Math.min(1,af*1.4)*Math.PI)*0.08;
      hero.group.position.y=G.py+arc*0.3;
    }else if(pose==="dualFire1"){
      /* 炎牙橫斬：大開大闔水平橫掃＋火浪 */
      hero.armR.rotation.set(lerp(-1.85,-1.15,e),0,lerp(-1.45,1.15,e));
      hero.foreR.rotation.x=lerp(-0.75,-0.08,e);
      hero.torso.rotation.y=lerp(-0.95,0.9,e);hero.torso.rotation.x=0.3+arc*0.14;
      hero.armL.rotation.set(lerp(0.7,-1.25,e),0,0.85);hero.foreL.rotation.x=-0.85;
      hero.legL.rotation.x=0.6;hero.shinL.rotation.x=0.65;
      hero.legR.rotation.x=-0.45;hero.shinR.rotation.x=0.35;
      hero.hips.position.y-=0.06+arc*0.06;
    }else if(pose==="fireHeavySpin"){
      /* 沉重旋身：慢速大迴旋、雙手握劍拖出火環 */
      hero.group.rotation.y=G.face+spinE*TAU;
      hero.group.position.y=G.py+arc*0.12;
      hero.torso.rotation.x=0.42;hero.torso.rotation.y=0.3;
      hero.armR.rotation.set(-1.35,0,-1.55);hero.foreR.rotation.x=-0.12;
      hero.armL.rotation.set(-1.15,0,1.15);hero.foreL.rotation.x=-0.55;
      hero.legL.rotation.x=0.75;hero.shinL.rotation.x=0.95;
      hero.legR.rotation.x=-0.65;hero.shinR.rotation.x=0.55;
      hero.hips.position.y-=0.18;
      hero.skirt.scale.set(1.42,1,1.42);hero.skirtTrim.scale.set(1.42,1.42,1);
    }else if(pose==="dualWindSpin"){
      hero.group.rotation.y=G.face+spinE*TAU*1.3;
      hero.group.position.y=G.py+arc*0.42;
      hero.torso.rotation.x=0.34;
      hero.armR.rotation.set(-1.75,0,-1.45);hero.foreR.rotation.x=-0.06;
      hero.armL.rotation.set(-1.55,0,1.35);hero.foreL.rotation.x=-0.2;
      hero.legL.rotation.x=0.8;hero.shinL.rotation.x=1.2;
      hero.legR.rotation.x=-0.7;hero.shinR.rotation.x=0.5;
      hero.skirt.scale.set(1.48,1,1.48);hero.skirtTrim.scale.set(1.48,1.48,1);
    }else if(pose==="iceGlideSweep"){
      /* 單腳滑行橫掃：一腳伸直如冰刀、身體側傾 */
      hero.group.rotation.z=0.34*arc;
      hero.armR.rotation.set(lerp(-1.6,-1.1,e),0,lerp(-1.65,1.35,e));
      hero.foreR.rotation.x=lerp(-0.5,-0.04,e);
      hero.torso.rotation.y=lerp(-1.05,1.0,e);hero.torso.rotation.x=0.16;
      hero.torso.rotation.z=-0.28*arc;
      hero.armL.rotation.set(lerp(0.6,-1.5,e),0,1.25);hero.foreL.rotation.x=-0.25;
      hero.legL.rotation.x=0.25;hero.shinL.rotation.x=0.3;
      hero.legR.rotation.x=-1.15;hero.shinR.rotation.x=0.06;
      hero.hips.position.y-=0.08;hero.head.rotation.z=0.24*arc;hero.head.rotation.x=-0.2;
    }else if(pose==="icePirouette"){
      /* 芭蕾迴旋：單腳站立、雙臂舒展、另一腳勾起 */
      hero.group.rotation.y=G.face+spinE*TAU*1.5;
      hero.group.position.y=G.py+arc*0.22;
      hero.armR.rotation.set(-2.55,0,-0.95);hero.foreR.rotation.x=-0.15;
      hero.armL.rotation.set(-2.0,0,1.35);hero.foreL.rotation.x=-0.28;
      hero.torso.rotation.x=-0.14;hero.head.rotation.x=-0.38;hero.head.rotation.z=0.16;
      hero.legL.rotation.x=0.12;hero.shinL.rotation.x=0.18;
      hero.legR.rotation.x=-0.95;hero.shinR.rotation.x=1.85;
      hero.skirt.scale.set(1.5,1,1.5);hero.skirtTrim.scale.set(1.5,1.5,1);
    }else if(pose==="iceCrescent"){
      /* 新月上撩：踢腿與劍同步畫出新月 */
      hero.armR.rotation.set(lerp(0.7,-2.8,e),0,lerp(-1.0,0.8,e));
      hero.foreR.rotation.x=lerp(-0.3,-0.45,e);
      hero.torso.rotation.x=lerp(0.4,-0.32,e);hero.torso.rotation.y=lerp(0.8,-0.8,e);
      hero.head.rotation.x=lerp(0.15,-0.4,e);
      hero.armL.rotation.set(lerp(-1.3,0.8,e),0,1.05);hero.foreL.rotation.x=-0.4;
      hero.legL.rotation.x=0.15;hero.shinL.rotation.x=0.25;
      hero.legR.rotation.x=lerp(0.5,-1.5,e);hero.shinR.rotation.x=lerp(0.7,0.1,e);
      hero.group.position.y=G.py+arc*0.38;
    }else if(pose==="iceLunge"){
      /* 優雅突刺：擊劍式弓步、左臂後展 */
      hero.torso.rotation.x=0.34+th*0.26;
      hero.torso.rotation.y=lerp(0.65,-0.35,th);
      hero.armR.rotation.set(-1.7,0,-0.1);
      hero.foreR.rotation.x=lerp(-1.55,-0.03,th);
      hero.armL.rotation.set(lerp(-0.6,1.5,th),0,0.95);hero.foreL.rotation.x=-0.15;
      hero.legL.rotation.x=1.0;hero.shinL.rotation.x=1.0;
      hero.legR.rotation.x=-1.05;hero.shinR.rotation.x=0.08;
      hero.hips.position.y-=0.16;hero.head.rotation.x=-0.32;
    }else if(pose==="boltBlink1"||pose==="boltBlink2"){
      /* 瞬身反手斬：壓到最低、反手斜斬左右交替 */
      var dirS=pose==="boltBlink1"?1:-1;
      hero.armR.rotation.set(lerp(-2.5,-0.55,e),0,lerp(-1.35*dirS,1.25*dirS,e));
      hero.foreR.rotation.x=lerp(-1.0,-0.08,e);
      hero.torso.rotation.y=lerp(-1.0*dirS,0.95*dirS,e);
      hero.torso.rotation.x=0.72+arc*0.2;
      hero.armL.rotation.set(lerp(1.1,-1.1,e),0,1.0*dirS);hero.foreL.rotation.x=-0.85;
      hero.legL.rotation.x=1.0;hero.shinL.rotation.x=1.25;
      hero.legR.rotation.x=-0.8;hero.shinR.rotation.x=0.3;
      hero.hips.position.y-=0.26+arc*0.04;
      hero.head.rotation.x=-0.5;hero.head.rotation.z=arc*0.26*dirS;
    }else if(pose==="boltStormSpin"){
      hero.group.rotation.y=G.face+spinE*TAU*1.4;
      hero.group.position.y=G.py+arc*0.3;
      hero.torso.rotation.x=0.58;
      hero.armR.rotation.set(-1.6,0,-1.55);hero.foreR.rotation.x=-0.06;
      hero.armL.rotation.set(-1.45,0,1.45);hero.foreL.rotation.x=-0.3;
      hero.legL.rotation.x=0.9;hero.shinL.rotation.x=1.2;
      hero.legR.rotation.x=-0.75;hero.shinR.rotation.x=0.45;
      hero.hips.position.y-=0.2;
      hero.skirt.scale.set(1.45,1,1.45);hero.skirtTrim.scale.set(1.45,1.45,1);
      if(Math.random()<dt*60)
        elemBurst(new THREE.Vector3(G.px+rand(-0.9,0.9),G.py+rand(0.3,1.8),G.pz+rand(-0.9,0.9)),"thunder",2,1.3,0.4,0.34,1.7);
    }else if(pose==="boltBlinkThrust"){
      hero.torso.rotation.x=0.8+th*0.25;
      hero.torso.rotation.y=lerp(0.7,-0.4,th);
      hero.armR.rotation.set(-2.0,0,-0.05);
      hero.foreR.rotation.x=lerp(-1.65,-0.02,th);
      hero.armL.rotation.set(lerp(-0.4,1.45,th),0,0.6);hero.foreL.rotation.x=-0.35;
      hero.legL.rotation.x=0.95;hero.shinL.rotation.x=1.1;
      hero.legR.rotation.x=-1.05;hero.shinR.rotation.x=0.12;
      hero.hips.position.y-=0.22;hero.head.rotation.x=-0.55;
    }else if(pose==="holyPraySlash"){
      /* 祈禱橫斬：雙手合十舉劍→展開橫斬 */
      var pray=af<0.32?af/0.32:1;
      hero.armR.rotation.set(lerp(-2.9,-1.3,e),0,lerp(-0.18,1.05,e));
      hero.foreR.rotation.x=lerp(-0.55,-0.1,e);
      hero.armL.rotation.set(lerp(-2.9,-0.9,e),0,lerp(0.18,1.0,e));
      hero.foreL.rotation.x=lerp(-0.55,-0.35,e);
      hero.torso.rotation.x=lerp(-0.22,0.24,e);hero.torso.rotation.y=lerp(0,0.75,e);
      hero.head.rotation.x=lerp(-0.42,-0.08,e);
      hero.legL.rotation.x=0.45;hero.shinL.rotation.x=0.75;
      hero.legR.rotation.x=-0.4;hero.shinR.rotation.x=0.5;
      hero.group.position.y=G.py+arc*0.34+pray*0.1;
    }else if(pose==="holyHaloRing"){
      /* 聖環迴旋：雙臂在頭頂畫圓、緩慢浮空旋轉 */
      hero.group.rotation.y=G.face+spinE*TAU;
      hero.group.position.y=G.py+0.32+arc*0.42;
      hero.armR.rotation.set(-2.85+Math.sin(af*TAU)*0.3,0,-0.55);
      hero.foreR.rotation.x=-0.45;
      hero.armL.rotation.set(-2.85-Math.sin(af*TAU)*0.3,0,0.55);
      hero.foreL.rotation.x=-0.45;
      hero.torso.rotation.x=-0.18;hero.head.rotation.x=-0.45;
      hero.legL.rotation.x=0.55;hero.shinL.rotation.x=1.35;
      hero.legR.rotation.x=-0.35;hero.shinR.rotation.x=0.85;
      hero.skirt.scale.set(1.5,1,1.5);hero.skirtTrim.scale.set(1.5,1.5,1);
    }else if(pose==="holyAscend"){
      /* 升天斬：浮空上升、劍由下往上挑起光柱 */
      hero.group.position.y=G.py+af*0.85;
      hero.armR.rotation.set(lerp(0.85,-3.05,e),0,lerp(-0.85,0.35,e));
      hero.foreR.rotation.x=lerp(-0.25,-0.4,e);
      hero.torso.rotation.x=lerp(0.45,-0.38,e);hero.torso.rotation.y=lerp(0.7,-0.55,e);
      hero.head.rotation.x=lerp(0.2,-0.48,e);
      hero.armL.rotation.set(lerp(-1.2,0.7,e),0,1.1);hero.foreL.rotation.x=-0.3;
      hero.legL.rotation.x=lerp(0.6,0.25,e);hero.shinL.rotation.x=lerp(0.8,1.3,e);
      hero.legR.rotation.x=lerp(-0.4,-0.15,e);hero.shinR.rotation.x=lerp(0.5,1.0,e);
    }else if(pose==="holySpear"){
      /* 聖槍貫刺：雙手握劍如長槍 */
      hero.torso.rotation.x=0.42+th*0.3;
      hero.torso.rotation.y=lerp(0.55,-0.3,th);
      hero.armR.rotation.set(-1.8,0,-0.22);
      hero.foreR.rotation.x=lerp(-1.5,-0.05,th);
      hero.armL.rotation.set(-1.65,0,0.3);
      hero.foreL.rotation.x=lerp(-1.7,-0.55,th);
      hero.legL.rotation.x=0.9;hero.shinL.rotation.x=0.95;
      hero.legR.rotation.x=-0.95;hero.shinR.rotation.x=0.18;
      hero.hips.position.y-=0.12;hero.head.rotation.x=-0.38;
      hero.group.position.y=G.py+arc*0.22;
    }else if(pose==="orbPush"||pose==="orbPush2"||pose==="orbDragon"){
      /* 法器推掌：單掌/雙掌推出水泡，身體微微浮起 */
      var both=pose==="orbDragon";
      var push=th;
      hero.armR.rotation.set(lerp(-0.9,-1.85,push),0,-0.35);
      hero.foreR.rotation.x=lerp(-1.5,-0.12,push);
      if(both||pose==="orbPush2"){
        hero.armL.rotation.set(lerp(-0.9,-1.8,push),0,0.35);
        hero.foreL.rotation.x=lerp(-1.5,-0.15,push);
      }else{
        hero.armL.rotation.set(lerp(-1.6,0.7,push),0,0.7);hero.foreL.rotation.x=-0.6;
      }
      hero.torso.rotation.x=lerp(-0.08,0.32,push);
      hero.torso.rotation.y=lerp(0.4,-0.25,push);
      hero.head.rotation.x=-0.3;
      hero.legL.rotation.x=0.45;hero.shinL.rotation.x=0.9;
      hero.legR.rotation.x=-0.4;hero.shinR.rotation.x=0.6;
      hero.group.position.y=G.py+arc*0.3;
    }else if(pose==="orbRing"){
      /* 潮汐水環：雙臂展開旋身推開水波 */
      hero.group.rotation.y=G.face+spinE*TAU*1.2;
      hero.group.position.y=G.py+arc*0.45;
      hero.armR.rotation.set(-1.65,0,-1.5);hero.foreR.rotation.x=-0.1;
      hero.armL.rotation.set(-1.65,0,1.5);hero.foreL.rotation.x=-0.1;
      hero.torso.rotation.x=-0.1;hero.head.rotation.x=-0.38;
      hero.legL.rotation.x=0.55;hero.shinL.rotation.x=1.25;
      hero.legR.rotation.x=-0.45;hero.shinR.rotation.x=0.8;
      hero.skirt.scale.set(1.5,1,1.5);hero.skirtTrim.scale.set(1.5,1.5,1);
    }else if(pose==="bowShot"||pose==="bowDouble"||pose==="bowFan"||pose==="bowCharge"){
      /* 拉弓射箭：前段拉弦蓄力（蓄力箭拉更久）、後段放弦手臂後甩 */
      var drawF=pose==="bowCharge"?0.62:0.42;
      var drawing=af<drawF;
      var dp=drawing?af/drawF:1;
      var rel=drawing?0:Math.min(1,(af-drawF)/0.18);
      var shake=pose==="bowCharge"&&drawing&&dp>0.7?Math.sin(af*90)*0.02:0;
      hero.armL.rotation.set(-1.55+shake,0,0.22);hero.foreL.rotation.x=-0.08;
      hero.armR.rotation.set(lerp(-1.55,-0.8,dp)+rel*0.35,0,-0.55);
      hero.foreR.rotation.x=lerp(-0.12,-2.3,dp)+rel*1.5;
      hero.torso.rotation.x=0.1;hero.torso.rotation.y=0.52-rel*0.2;
      hero.head.rotation.x=-0.24;hero.head.rotation.y=-0.5;
      hero.legL.rotation.x=0.7;hero.shinL.rotation.x=0.9;
      hero.legR.rotation.x=-0.65;hero.shinR.rotation.x=0.38;
      hero.hips.position.y-=0.16;
    }else if(pose==="hammerSlam"){
      /* 扛肩砸地：躍起舉錘→加速砸落，落地深蹲 */
      hero.group.position.y=G.py+Math.max(0,-chopE)*0.95;
      hero.armR.rotation.set(lerp(-3.2,0.85,ce),0,lerp(-0.25,-0.5,ce));
      hero.foreR.rotation.x=lerp(-0.35,-0.08,ce);
      hero.armL.rotation.set(lerp(-2.95,1.0,ce),0,lerp(0.6,0.45,ce));hero.foreL.rotation.x=-0.55;
      hero.torso.rotation.x=lerp(-0.38,0.9,ce);hero.torso.rotation.y=lerp(0.3,-0.2,ce);
      hero.head.rotation.x=lerp(-0.42,0.4,ce);
      hero.legL.rotation.x=lerp(0.9,-0.7,ce);hero.shinL.rotation.x=lerp(1.35,0.5,ce);
      hero.legR.rotation.x=lerp(-0.6,0.8,ce);hero.shinR.rotation.x=lerp(0.75,1.1,ce);
      hero.hips.position.y-=Math.sin(Math.min(1,af*1.6)*Math.PI)*0.2;
    }else if(pose==="hammerSweep"){
      /* 橫掃崩岩：雙手握錘大開大闔橫掃 */
      hero.armR.rotation.set(lerp(-1.7,-1.05,e),0,lerp(-1.6,1.3,e));
      hero.foreR.rotation.x=lerp(-0.6,-0.1,e);
      hero.armL.rotation.set(lerp(-1.5,-0.9,e),0,lerp(-0.9,1.15,e));
      hero.foreL.rotation.x=lerp(-1.1,-0.4,e);
      hero.torso.rotation.y=lerp(-1.0,0.95,e);hero.torso.rotation.x=0.38+arc*0.14;
      hero.head.rotation.z=arc*0.2;
      hero.legL.rotation.x=0.7;hero.shinL.rotation.x=0.8;
      hero.legR.rotation.x=-0.55;hero.shinR.rotation.x=0.45;
      hero.hips.position.y-=0.14+arc*0.05;
    }else if(pose==="hammerSpin"){
      /* 旋風錘擊：抱錘慢速大迴旋 */
      hero.group.rotation.y=G.face+spinE*TAU*1.15;
      hero.group.position.y=G.py+arc*0.1;
      hero.torso.rotation.x=0.48;hero.torso.rotation.y=0.35;
      hero.armR.rotation.set(-1.45,0,-1.6);hero.foreR.rotation.x=-0.15;
      hero.armL.rotation.set(-1.25,0,1.2);hero.foreL.rotation.x=-0.6;
      hero.legL.rotation.x=0.85;hero.shinL.rotation.x=1.05;
      hero.legR.rotation.x=-0.75;hero.shinR.rotation.x=0.6;
      hero.hips.position.y-=0.22;
      hero.skirt.scale.set(1.45,1,1.45);hero.skirtTrim.scale.set(1.45,1.45,1);
    }else{
      /* 終結段：依武器不同——風鑽頭橫旋、火雙手砸地、冰雪花下墜、
         雷天雷指地、光祈禱審判、雙生炎凰俯衝 */
      var finPose=pose;
      if(af<0.45){
        var f=af/0.45,ee=f*f*(3-2*f);
        var rise=finPose==="windDrillFin"?0.7:(finPose==="holyJudgeFin"||finPose==="orbFin"?1.5:(finPose==="bowFin"?1.1:1.3));
        hero.group.position.y=G.py+ee*rise;
        if(finPose==="windDrillFin"){
          hero.group.rotation.y=G.face+ee*TAU*2.2;
          hero.torso.rotation.x=lerp(0.3,1.15,ee);
          hero.armR.rotation.set(-2.0,0,-0.1);hero.foreR.rotation.x=-0.05;
          hero.armL.rotation.set(0.9,0,0.7);hero.foreL.rotation.x=-0.4;
          hero.legL.rotation.x=0.7;hero.shinL.rotation.x=1.1;
          hero.legR.rotation.x=-0.6;hero.shinR.rotation.x=0.5;
        }else if(finPose==="iceSnowFin"){
          hero.group.rotation.y=G.face+ee*TAU*1.2;
          hero.armR.rotation.set(lerp(-1.4,-2.7,ee),0,lerp(-0.8,-1.05,ee));hero.foreR.rotation.x=-0.15;
          hero.armL.rotation.set(lerp(-1.2,-2.7,ee),0,lerp(0.9,1.05,ee));hero.foreL.rotation.x=-0.15;
          hero.torso.rotation.x=lerp(0.1,-0.3,ee);hero.head.rotation.x=-0.42;
          hero.legL.rotation.x=0.3;hero.shinL.rotation.x=0.5;
          hero.legR.rotation.x=-0.95;hero.shinR.rotation.x=1.7;
        }else if(finPose==="boltSkyFin"){
          hero.armR.rotation.set(lerp(-1.2,-3.2,ee),0,-0.12);hero.foreR.rotation.x=-0.12;
          hero.armL.rotation.set(lerp(0.2,-0.7,ee),0,1.15);hero.foreL.rotation.x=-0.6;
          hero.torso.rotation.x=lerp(0.2,-0.36,ee);hero.head.rotation.x=-0.5;
          hero.legL.rotation.x=0.8;hero.shinL.rotation.x=1.25;
          hero.legR.rotation.x=-0.5;hero.shinR.rotation.x=0.7;
        }else if(finPose==="holyJudgeFin"){
          hero.armR.rotation.set(lerp(-1.0,-3.05,ee),0,lerp(-0.6,-0.16,ee));hero.foreR.rotation.x=-0.5;
          hero.armL.rotation.set(lerp(0.1,-3.05,ee),0,lerp(0.5,0.16,ee));hero.foreL.rotation.x=-0.5;
          hero.torso.rotation.x=lerp(0.1,-0.3,ee);hero.head.rotation.x=-0.5;
          hero.legL.rotation.x=0.5;hero.shinL.rotation.x=1.4;
          hero.legR.rotation.x=-0.3;hero.shinR.rotation.x=1.0;
        }else if(finPose==="orbFin"){
          /* 雙掌托舉海嘯水球 */
          hero.armR.rotation.set(lerp(-1.2,-2.9,ee),0,lerp(-0.6,-0.3,ee));hero.foreR.rotation.x=-0.55;
          hero.armL.rotation.set(lerp(-0.4,-2.9,ee),0,lerp(0.5,0.3,ee));hero.foreL.rotation.x=-0.55;
          hero.torso.rotation.x=lerp(0.1,-0.3,ee);hero.head.rotation.x=-0.48;
          hero.legL.rotation.x=0.5;hero.shinL.rotation.x=1.35;
          hero.legR.rotation.x=-0.3;hero.shinR.rotation.x=0.95;
        }else if(finPose==="bowFin"){
          /* 跃起朝天拉滿弓 */
          hero.armL.rotation.set(lerp(-1.55,-2.4,ee),0,0.3);hero.foreL.rotation.x=-0.1;
          hero.armR.rotation.set(lerp(-1.2,-1.0,ee),0,-0.65);
          hero.foreR.rotation.x=lerp(-0.4,-2.35,ee);
          hero.torso.rotation.x=lerp(0.1,-0.35,ee);hero.torso.rotation.y=0.55;
          hero.head.rotation.x=-0.55;hero.head.rotation.y=-0.4;
          hero.legL.rotation.x=0.65;hero.shinL.rotation.x=0.95;
          hero.legR.rotation.x=-0.5;hero.shinR.rotation.x=0.55;
        }else{ /* fireSlamFin / dualFin / hammerFin：雙手舉武器過頭 */
          hero.armR.rotation.set(lerp(-1.2,-3.1,ee),0,lerp(-0.7,-0.2,ee));
          hero.foreR.rotation.x=lerp(-0.8,-0.28,ee);
          hero.armL.rotation.set(lerp(0.2,-2.65,ee),0,lerp(0.5,0.75,ee));hero.foreL.rotation.x=-0.6;
          hero.torso.rotation.x=lerp(0.15,-0.32,ee);hero.torso.rotation.y=lerp(-0.4,0.5,ee);
          hero.head.rotation.x=lerp(0,-0.4,ee);
          hero.legL.rotation.x=lerp(0.3,0.85,ee);hero.shinL.rotation.x=lerp(0.4,1.25,ee);
          hero.legR.rotation.x=lerp(-0.3,-0.55,ee);hero.shinR.rotation.x=lerp(0.3,0.75,ee);
        }
        hero.skirt.scale.set(1.35,1,1.35);hero.skirtTrim.scale.set(1.35,1.35,1);
      }else{
        var f2=(af-0.45)/0.55,se=f2*f2*(0.4+0.6*f2);
        if(finPose==="windDrillFin"){
          hero.group.rotation.y=G.face+TAU*2.2+f2*TAU*2.6;
          hero.group.position.y=G.py+lerp(0.7,0.15,se);
          hero.torso.rotation.x=1.15;
          hero.armR.rotation.set(-2.0,0,-0.1);hero.foreR.rotation.x=-0.05;
          hero.armL.rotation.set(0.9,0,0.7);
          hero.legL.rotation.x=0.7;hero.shinL.rotation.x=1.1;
          hero.legR.rotation.x=-0.6;hero.shinR.rotation.x=0.5;
        }else if(finPose==="orbFin"){
          hero.group.position.y=G.py+lerp(1.5,0.3,se);
          hero.armR.rotation.set(lerp(-2.9,-1.7,se),0,lerp(-0.3,-0.6,se));hero.foreR.rotation.x=lerp(-0.55,-0.1,se);
          hero.armL.rotation.set(lerp(-2.9,-1.7,se),0,lerp(0.3,0.6,se));hero.foreL.rotation.x=lerp(-0.55,-0.1,se);
          hero.torso.rotation.x=lerp(-0.3,0.5,se);hero.head.rotation.x=lerp(-0.48,0.15,se);
          hero.legL.rotation.x=lerp(0.5,-0.4,se);hero.shinL.rotation.x=lerp(1.35,0.55,se);
          hero.legR.rotation.x=lerp(-0.3,0.5,se);hero.shinR.rotation.x=lerp(0.95,0.9,se);
        }else if(finPose==="bowFin"){
          hero.group.position.y=G.py+lerp(1.1,0.1,se);
          hero.armL.rotation.set(lerp(-2.4,-1.55,se),0,0.25);hero.foreL.rotation.x=-0.1;
          hero.armR.rotation.set(lerp(-1.0,-0.45,se),0,-0.7);
          hero.foreR.rotation.x=lerp(-2.35,-0.5,se);
          hero.torso.rotation.x=lerp(-0.35,0.25,se);hero.torso.rotation.y=lerp(0.55,0.35,se);
          hero.head.rotation.x=lerp(-0.55,-0.15,se);
          hero.legL.rotation.x=lerp(0.65,0.4,se);hero.shinL.rotation.x=lerp(0.95,0.7,se);
          hero.legR.rotation.x=lerp(-0.5,-0.4,se);hero.shinR.rotation.x=lerp(0.55,0.5,se);
        }else if(finPose==="holyJudgeFin"){
          hero.group.position.y=G.py+lerp(1.5,0.35,se);
          hero.armR.rotation.set(lerp(-3.05,0.55,se),0,lerp(-0.16,-0.4,se));hero.foreR.rotation.x=-0.15;
          hero.armL.rotation.set(lerp(-3.05,0.7,se),0,lerp(0.16,0.45,se));hero.foreL.rotation.x=-0.3;
          hero.torso.rotation.x=lerp(-0.3,0.62,se);hero.head.rotation.x=lerp(-0.5,0.25,se);
          hero.legL.rotation.x=lerp(0.5,-0.45,se);hero.shinL.rotation.x=lerp(1.4,0.5,se);
          hero.legR.rotation.x=lerp(-0.3,0.55,se);hero.shinR.rotation.x=lerp(1.0,0.95,se);
        }else{
          hero.group.position.y=G.py+lerp(1.3,0,Math.min(1,se*1.3));
          hero.armR.rotation.set(lerp(-3.1,0.85,se),0,lerp(-0.2,-0.5,se));
          hero.foreR.rotation.x=lerp(-0.28,-0.06,se);
          hero.armL.rotation.set(lerp(-2.65,1.0,se),0,lerp(0.75,0.5,se));hero.foreL.rotation.x=-0.45;
          hero.torso.rotation.x=lerp(-0.32,0.85,se);hero.torso.rotation.y=lerp(0.5,-0.4,se);
          hero.head.rotation.x=lerp(-0.4,0.36,se);
          hero.legL.rotation.x=lerp(0.85,-0.65,se);hero.shinL.rotation.x=lerp(1.25,0.45,se);
          hero.legR.rotation.x=lerp(-0.55,0.7,se);hero.shinR.rotation.x=lerp(0.75,1.05,se);
          hero.hips.position.y-=Math.sin(Math.min(1,f2*1.5)*Math.PI)*0.18;
        }
      }
      if(Math.random()<dt*70){
        var bp=new THREE.Vector3(G.px+rand(-0.8,0.8),G.py+rand(0.2,2.0),G.pz+rand(-0.8,0.8));
        elemBurst(bp,stgElem,2,0.7,0.5,0.34,1.6);
      }
    }
    if(G.atkAnim<=0){
      var cst=curCombo()[G.combo]||{};
      startRecover(cst.final?0.52:0.4,cst.flourish==null?1:cst.flourish);
    }
}else if(dashing){
    /* 衝刺姿態：身體前傾壓低、雙臂後掠、雙腿拖曳 */
    hero.torso.rotation.x=0.58;
    hero.head.rotation.x=-0.42;
    hero.armL.rotation.set(0.95,0,0.42);
    hero.armR.rotation.set(0.8,0,-0.5);
    hero.foreL.rotation.x=-0.25;hero.foreR.rotation.x=-0.35;
    hero.legL.rotation.x=0.78;hero.shinL.rotation.x=1.25;
    hero.legR.rotation.x=-0.42;hero.shinR.rotation.x=0.5;
    hero.hips.position.y=0.9;
  }else if(!G.grounded){
    if(G.gliding){
      hero.armL.rotation.set(-0.4,0,1.25);hero.armR.rotation.set(-0.4,0,-1.25);
      hero.foreL.rotation.x=-0.15;hero.foreR.rotation.x=-0.15;
      hero.legL.rotation.x=0.3;hero.shinL.rotation.x=0.35;
      hero.legR.rotation.x=0.12;hero.shinR.rotation.x=0.5;
    }else if(G.vy>1.5){
      /* 上升：手臂上舉、雙腿蹬伸 */
      hero.armL.rotation.set(-2.6,0,0.6);hero.armR.rotation.set(-1.5,0,-0.8);
      hero.foreL.rotation.x=-0.3;hero.foreR.rotation.x=-0.55;
      hero.legL.rotation.x=0.5;hero.shinL.rotation.x=0.9;
      hero.legR.rotation.x=-0.45;hero.shinR.rotation.x=0.35;
    }else{
      /* 下落：手臂張開平衡、雙腿準備落地 */
      var fall=clamp(-G.vy/12,0,1);
      hero.armL.rotation.set(-1.4-fall*0.7,0,0.95);
      hero.armR.rotation.set(-0.9-fall*0.5,0,-1.0);
      hero.foreL.rotation.x=-0.45;hero.foreR.rotation.x=-0.6;
      hero.legL.rotation.x=0.42;hero.shinL.rotation.x=0.55+fall*0.4;
      hero.legR.rotation.x=-0.25;hero.shinR.rotation.x=0.4+fall*0.3;
    }
  }
  /* 起手混合：從捕捉到的上一姿勢順入攻擊動作（連段銜接也不跳幀） */
  if(atkBlendState&&(G.atkAnim>0||G.skillAnim>0||G.ultAnim>0)){
    atkBlendState.t-=dt;
    var bp=clamp(1-atkBlendState.t/atkBlendState.dur,0,1);
    blendPose(atkBlendState.pose,1-bp*bp*(3-2*bp));
    if(atkBlendState.t<=0)atkBlendState=null;
  }
  /* 收招混合：揮劍收尾姿勢先短暫停留（follow-through），
     再以 smoothstep 平滑回到持劍待機／跑姿，劍身帶一點收劍旋花。
     期間可自由移動、衝刺或接下一段，不會鎖操作、後搖不拖沓。 */
  if(recoverState&&G.atkAnim<=0&&G.skillAnim<=0&&G.ultAnim<=0){
    recoverState.t-=dt;
    var rp=clamp(1-recoverState.t/recoverState.dur,0,1);
    blendPose(recoverState.pose,1-rp*rp*(3-2*rp));
    hero.weaponR.rotation.z+=Math.sin(rp*Math.PI)*0.85*recoverState.flourish*(1-rp*0.35);
    hero.weaponR.rotation.x+=Math.sin(rp*Math.PI*0.5)*0.3*recoverState.flourish;
    if(!(typeof chargeState!=="undefined"&&chargeState.active)){
      var gm=heroGlowMat();
      gm.emissiveIntensity=lerp(gm.emissiveIntensity,idleGlowIntensity(),1-Math.exp(-dt*5));
      hero._glow="recover";
    }
    if(recoverState.t<=0)recoverState=null;
  }
  if(G.ultAnim<=0&&!skillState&&G.atkAnim<=0&&!recoverState
    &&!(typeof chargeState!=="undefined"&&chargeState.active))
    setBladeGlow("idle",idleGlowColor,idleGlowIntensity());
  /* 受擊回饋：角色短暫壓扁回彈（不再整隻消失閃爍，避免看起來像全屏閃） */
  var hurtK=G.hurtT>0?Math.sin(Math.min(1,G.hurtT/0.35)*Math.PI):0;
  hero.group.scale.set(1.08*(1+hurtK*0.06),1.08*(1-hurtK*0.09),1.08*(1+hurtK*0.06));
}
