/* 《蒼嵐物語》js/player/move.js — 玩家層：移動與姿勢動畫更新。依賴：core/state/combat 狀態。對外：updatePlayer。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 更新：玩家 ================= */
var walkPhase=0,moveBlend=0;
/* 碰撞推出＋沿牆滑動：消掉朝牆速度分量，不彈跳、不卡死 */
function resolveOneCollider(c){
    var dx=G.px-c.x,dz=G.pz-c.z,d=Math.hypot(dx,dz),min=c.r+0.42;
    if(d>=min)return;
    if(c.y==null)c.y=groundH(c.x,c.z);
    if(G.py>=c.y+(c.h||2.6))return;
    var nx,nz;
    if(d>0.001){nx=dx/d;nz=dz/d;}
    else{nx=Math.sin(G.face);nz=Math.cos(G.face);} /* 正中心：朝面朝推出 */
    G.px=c.x+nx*min;G.pz=c.z+nz*min;
    var vn=G.vx*nx+G.vz*nz;
    if(vn<0){G.vx-=vn*nx;G.vz-=vn*nz;}
    var in2=(G.ix||0)*nx+(G.iz||0)*nz;
    if(in2<0){G.ix-=in2*nx;G.iz-=in2*nz;}
}
function resolveColliders(){
  colliders.forEach(resolveOneCollider);
  /* NPC 與怪物身體：動態碰撞，推出玩家並沿身體滑開，不穿越、不卡死 */
  if(typeof npcs!=="undefined")npcs.forEach(function(n){
    if(!n.group)return;
    resolveOneCollider({x:n.group.position.x,z:n.group.position.z,r:0.52,y:groundH(n.group.position.x,n.group.position.z),h:2.2});
  });
  if(typeof enemies!=="undefined")enemies.forEach(function(e){
    if(e.dead||!e.group)return;
    var er=Math.max(0.42,(e.def.radius||0.7)*e.scale*0.82);
    var beforeX=G.px,beforeZ=G.pz;
    resolveOneCollider({x:e.x,z:e.z,r:er,y:groundH(e.x,e.z),h:3.2*e.scale});
    /* 怪物也退開一半，避免持續把玩家推著走；Boss 體型大只退玩家 */
    if(!e.boss&&(G.px!==beforeX||G.pz!==beforeZ)){
      e.x-=(G.px-beforeX)*0.45;e.z-=(G.pz-beforeZ)*0.45;
      e.group.position.x=e.x;e.group.position.z=e.z;
    }
  });
}
function updatePlayer(dt){
  dt=clamp(isFinite(dt)?dt:0,0,1/30); /* 單幀位移上限防瞬移 */
  var dir=G.ultAnim>0?null:inputDir();
  var mag=dir?dir.mag:0;
  var sprint=!!(dir&&(keys.ShiftLeft||keys.ShiftRight)&&G.stamina>0&&
    !G.staminaExhausted&&(G.grounded||G.swimming));
  G.sprinting=sprint;
  /* 體力共用池：疾跑/游泳/滑翔持續消耗，停用延遲 1 秒後回復；
     游泳耗盡不溺死，只剩慢速划水，留給玩家上岸。 */
  var staminaDraining=false;
  if(sprint){drainStamina(dt*(G.swimming?CFG.stamina.swimSprint:CFG.stamina.sprint));staminaDraining=true;}
  else if(G.swimming&&dir){drainStamina(dt*CFG.stamina.swim);staminaDraining=true;}
  else if(G.gliding){drainStamina(dt*CFG.stamina.glide);staminaDraining=true;}
  updateStamina(dt,staminaDraining);
  if(staminaDraining||G.stamina<CFG.stamina.max)updateHUD();
  G.slowT=Math.max(0,(G.slowT||0)-dt);
  var topSpeed=(G.swimming?(sprint?5.8:(G.staminaExhausted?2.6:4.3)):(G.gliding?10:(sprint?8.2:5.6)))*(G.speedMul||1)*(G.slowT>0?0.52:1)*((typeof chargeState!=="undefined"&&chargeState.active)?0.38:1);
  var prevVx=G.vx,prevVz=G.vz;
  if(G.blink){ /* 平滑瞬身插值：easeInOut，結束停在目標點不跳位 */
    var bl=G.blink;bl.t+=dt;
    var bf=clamp(bl.t/bl.dur,0,1),be=bf<0.5?2*bf*bf:1-Math.pow(-2*bf+2,2)/2;
    G.px=lerp(bl.x0,bl.x1,be);G.pz=lerp(bl.z0,bl.z1,be);
    if(G.grounded||G.swimming)G.py=groundH(G.px,G.pz); /* 空中瞬身不把高度瞬間拉到地面 */
    G.face=angLerp(bl.face0,bl.face1,be);
    G.vx=0;G.vz=0;G.ix=0;G.iz=0;
    if(bf>=1)G.blink=null;
  }
  if(G.blink){
    /* 瞬身期間不累積輸入速度，結束不會突然彈出 */
  }else if(G.dashT>0){
    /* 衝刺：爆發後衰減的速度曲線，方向鎖定 */
    G.dashT-=dt;
    var dp=1-Math.max(0,G.dashT)/G.dashTotal;
    var dashSpeed=G.dashPeak*Math.pow(1-dp,0.62)+3.2;
    if(G.swimming)dashSpeed=Math.min(dashSpeed,7.5); /* 水中衝刺受阻力 */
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
    var accel=G.swimming?3.4:(G.grounded?(dir?7.5:14):(dir?3.4:0.6)); /* 空中無輸入保留動量，不煞停滑落 */
    var k=1-Math.exp(-dt*accel);
    G.vx=lerp(G.vx,tx,k);
    G.vz=lerp(G.vz,tz,k);
    if(Math.hypot(G.vx,G.vz)<0.28&&!dir&&G.grounded&&G.dashT<=0){G.vx=0;G.vz=0;} /* 只按方向鍵轉視角時站穩，不殘留漂移 */
  }
  /* 速度硬上限（衝刺除外）：任何倍率/累積都不能超速瞬移 */
  if(G.dashT<=0){var vCap=topSpeed*1.12,vNow=Math.hypot(G.vx,G.vz);
    if(vNow>vCap&&vNow>0){G.vx*=vCap/vNow;G.vz*=vCap/vNow;}}
  var speedNow=Math.hypot(G.vx,G.vz);
  /* 衝量衰減：突進總位移有界（≈衝量/9），連段不會一路滑出原位 */
  G.ix=(G.ix||0)*Math.exp(-dt*9);G.iz=(G.iz||0)*Math.exp(-dt*9);
  if(Math.hypot(G.ix,G.iz)<0.05){G.ix=0;G.iz=0;}
  var stepX=G.blink?0:(G.vx+G.ix)*dt,stepZ=G.blink?0:(G.vz+G.iz)*dt;
  /* 子步進整合：掉幀/衝刺時拆成 ≤0.18m 小步逐段碰撞，
     不再用單幀上限把位移截斷（截斷會讓速度忽快忽慢像瞬移） */
  var stepLen=Math.hypot(stepX,stepZ),subN=Math.max(1,Math.ceil(stepLen/0.18));
  for(var si=0;si<subN;si++){
    G.px+=stepX/subN;G.pz+=stepZ/subN;
    resolveColliders();
  }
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
    walkPhase+=dt*speedNow*2.2; /* 步頻=速度/步幅，支撐腳不滑 */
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
  if(dc>CFG.world.radius-14){G.px*=(CFG.world.radius-14)/dc;G.pz*=(CFG.world.radius-14)/dc;
    if(Math.random()<dt*0.5)toast("前方是不可逾越的山脈");}
  resolveColliders();
  /* 重力 / 跳躍 / 滑翔 / 游泳（星湖水面浮力） */
  var gy=groundH(G.px,G.pz);
  var waterY=(typeof waterAt==="function")?waterAt(G.px,G.pz):null;
  G.swimT=Math.max(0,(G.swimT||0)-dt);
  if(!G.swimming&&waterY!==null&&gy<waterY-0.9&&G.py<=waterY-0.3){
    /* 入水：浮力接管（落水速度先衰減），滑翔收起 */
    G.swimming=true;G.grounded=false;
    if(G.gliding){G.gliding=false;hero.glider.visible=false;}
    G.vy*=0.22;
    SFX.splash();
    burst(new THREE.Vector3(G.px,waterY+0.15,G.pz),0x7dd3fc,18,2.2,0.6,0.3,2.6);
    ringFx(new THREE.Vector3(G.px,waterY,G.pz),0x7dd3fc,2.2,0.7,waterY+0.06);
    if(G.swimT<=0){
      G.swimT=12;
      if(!G.stats)G.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
      G.stats.swims=(G.stats.swims||0)+1;
      if(typeof boardEvent==="function")boardEvent("swim",{});
      if(typeof checkAchievements==="function")checkAchievements();
    }
    toast("🏊 游泳中");
  }
  if(G.swimming){
    if(waterY===null||gy>=waterY-0.72){
      /* 上岸：湖床升到近水面（淺灘/岸邊）就站回地面 */
      G.swimming=false;G.grounded=true;G.vy=0;G.py=Math.max(gy,G.py);
      if(waterY!==null){
        SFX.splash();
        burst(new THREE.Vector3(G.px,G.py+0.2,G.pz),0xbae6fd,10,1.6,0.45,0.26,1.8);
      }
    }else{
      /* 浮力：向水面下 0.82 處的漂浮線彈簧趨近＋輕微波浪起伏 */
      var floatY=waterY-0.82+Math.sin(G.time*2.1)*0.05;
      var vyWant=clamp((floatY-G.py)*3.4,-3.2,3.2);
      G.vy=lerp(G.vy,vyWant,1-Math.exp(-dt*5));
      G.py+=G.vy*dt;
      if(speedNow>0.6){
        walkPhase+=dt*speedNow*2.1;   /* 划水節奏與速度綁定 */
        if(Math.random()<dt*7)
          burst(new THREE.Vector3(G.px+rand(-0.5,0.5),waterY+0.1,G.pz+rand(-0.5,0.5)),
            0xbae6fd,2,1.1,0.45,0.22,1.4);
        if(Math.random()<dt*1.1)
          ringFx(new THREE.Vector3(G.px,waterY,G.pz),0x7dd3fc,1.7,0.8,waterY+0.05);
      }
    }
  }
  if(G.swimming){
    /* 游到星湖中央浮標（委託目標） */
    if(Math.hypot(G.px-LAKE.x,G.pz-LAKE.z)<3.2&&
       typeof boardEvent==="function")boardEvent("swimBuoy",{});
    /* 游泳中不走重力分支 */
  }else if(!G.grounded){
    if(G.gliding){
      G.vy=lerp(G.vy,-1.7,1-Math.pow(0.01,dt));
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
    G.py=gy>G.py?gy:lerp(G.py,gy,1-Math.exp(-dt*11.5)); /* 上坡直接貼地不沉入、下坡平滑 */
    if(gy<G.py-1.6){G.grounded=false;G.vy=0;} /* 走下懸崖 */
  }
  /* 土狼時間＋跳躍預輸入：邊緣晚按/落地前先按都不吃跳 */
  G.coyoteT=G.grounded?0.12:Math.max(0,(G.coyoteT||0)-dt);
  if(G.jumpBufT>0){G.jumpBufT-=dt;
    if(G.grounded&&G.jumpBufT>0){G.jumpBufT=0;doJump();}}
  G.dashCd=Math.max(0,(G.dashCd||0)-dt);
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
      if(ch.rich||Math.random()<0.35)
        chestLoot.push(grantRandomEquipment(null));
      toast("開啟"+(ch.rich?"珍貴":"普通")+"寶箱！星石 +"+gems+" · 金幣 +"+coins+" · "+chestLoot.join("・"));
      burst(new THREE.Vector3(ch.x,groundH(ch.x,ch.z)+1,ch.z),0xfbbf24,36,3,0.9,0.36,4.5);
      questEvent("chest");
      if(!G.stats)G.stats={chests:0,bossKills:0,eliteKills:0,swims:0,boardDone:0};
      G.stats.chests=(G.stats.chests||0)+1;
      if(typeof boardEvent==="function")boardEvent("chest",{});
      if(typeof checkAchievements==="function")checkAchievements();
      updateHUD();saveGame();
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
        questEvent("star");
        if(typeof boardEvent==="function")boardEvent("star",{});
        if(typeof checkAchievements==="function")checkAchievements();
        saveGame();
      }else{
        G.energy=clamp(G.energy+9,0,100);
      }
      updateHUD();
    }
  });
  /* 開局引導：首條主線「前往風鈴村」，追蹤顯示距離，進城門/城內完成 */
  if(QUESTS[G.questIdx]&&QUESTS[G.questIdx].event==="village"){
    var vd=Math.hypot(G.px-26,G.pz-20);
    if(vd<CFG.world.villageR)questEvent("village");
    else{
      var vtxt=Math.round(vd)+"m";
      if(G._villageDistTxt!==vtxt){G._villageDistTxt=vtxt;$("questProg").textContent=vtxt;}
    }
  }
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
    if(typeof boardEvent==="function")boardEvent("zoneEnter",{zone:zn.id});
    toast(zn.icon+" 進入【"+zn.name+"】— "+zn.desc+
      (zoneBoss?"　💀 區域 Boss「"+zoneBoss.def.name+"」在此！":"")+
      (zoneElites?"　👑 精英怪 ×"+zoneElites:""));
    if(!G.zonesVisited[zn.id]){
      G.zonesVisited[zn.id]=true;
      if(zn.id!=="plain")questEvent("zone");
      if(typeof checkAchievements==="function")checkAchievements();
    }
  }
  /* 最終地面保證：任何技能/衝量/碰撞推出後都不低於地形 */
  var gyFinal=groundH(G.px,G.pz);
  if(G.py<gyFinal){G.py=gyFinal;if(G.vy<0)G.vy=0;if(!G.swimming)G.grounded=true;}
  animateHero(dt);
}
