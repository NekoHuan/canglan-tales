/* 《蒼嵐物語》js/main/loop.js — 主程式層：主迴圈（時間縮放平滑）、鏡頭、選角、存檔套用、初始化。
   依賴：全部系統（含 js/save.js）。對外：loop、applySave。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 鏡頭與主迴圈 ================= */
/* 鏡頭防穿牆距離：回傳不穿障礙的鏡頭距離（平滑拉近/回遠） */
function camClipDistance(dt,wantDist,camYaw,camPitch,snap){
  var dirX=Math.sin(camYaw),dirZ=Math.cos(camYaw);
  var cosP=Math.max(0.25,Math.cos(camPitch)),tanP=Math.tan(camPitch);
  var horiz=wantDist*cosP,limit=horiz;
  var oy=G.py+1.6;
  if(typeof colliders!=="undefined"){
    for(var i=0;i<colliders.length;i++){
      var c=colliders[i],rr=c.r+0.38;
      var dx=c.x-G.px,dz=c.z-G.pz;
      var reach=horiz+rr;
      if(dx*dx+dz*dz>reach*reach)continue;          /* 快速排除：太遠 */
      var along=dx*dirX+dz*dirZ;                    /* 投影到鏡頭方向 */
      if(along<-rr||along>horiz+rr)continue;
      var perp2=dx*dx+dz*dz-along*along;
      if(perp2>rr*rr)continue;                      /* 射線沒碰到圓 */
      var entry=along-Math.sqrt(rr*rr-perp2);       /* 進入障礙的水平距離 */
      if(entry>=limit)continue;
      if(c.y==null)c.y=groundH(c.x,c.z);
      if(oy+tanP*Math.max(0,entry)>c.y+(c.h||2.6)+0.25)continue; /* 射線高過障礙頂 */
      /* entry<=0＝障礙就貼在角色背後，鏡頭直接拉到最近，不穿過去 */
      limit=entry;
    }
  }
  var target=Math.max(1.15,Math.min(wantDist,limit/cosP-0.15));
  if(snap||G.camClipSm===undefined)G.camClipSm=target;
  else{
    /* 拉近快（不穿牆）、回遠慢（不彈跳） */
    var rate=target<G.camClipSm?16:3.2;
    G.camClipSm=lerp(G.camClipSm,target,1-Math.exp(-dt*rate));
    if(target<G.camClipSm-0.02&&G.camClipSm>target+0.6)
      G.camClipSm=target+0.6;                       /* 硬上限：平滑也不許深入障礙 */
  }
  return Math.min(wantDist,G.camClipSm);
}
function updateCamera(dt){
  if(!G.playing&&typeof selectOpen!=="undefined"&&selectOpen){
    /* 選角預覽：角色正面朝鏡頭、清晰站在世界場景中（置中偏左，
       右側資訊卡）；不自動轉圈，只輕輕左右擺動看得到臉，
       拖曳可旋轉，放開約 1.6 秒後緩慢回正。 */
    if(previewDrag)previewIdle=0;
    else if(!reduced){
      previewIdle+=dt;
      if(previewIdle>1.6){
        var frontYaw=Math.round(previewYaw/TAU)*TAU+Math.sin(G.time*0.55)*0.32;
        previewYaw=angLerp(previewYaw,frontYaw,1-Math.exp(-dt*2.2));
      }
    }
    /* 全身入框：VRM 模型高約 1.67m，fov46/dist2.6 可見高約
       2.21m，角色佔畫面高約 75%，頭頂與腳底都留邊（勿裁頭） */
    var dist=viewW<760?2.95:2.6;
    camera.fov=46;camera.aspect=viewW/viewH;camera.updateProjectionMatrix();
    camera.position.set(G.px,G.py+1.18,G.pz+dist);
    camera.lookAt(G.px+(viewW<760?0.5:0.62),G.py+0.92,G.pz);
    hero.group.position.set(G.px,G.py+Math.sin(G.time*2.1)*0.025,G.pz);
    hero.group.rotation.set(0,previewYaw,0);
    hero.hips.position.set(0,0.978+Math.sin(G.time*2.1)*0.008,0);
    hero.hips.rotation.set(0,0.04,0);
    hero.torso.rotation.set(Math.sin(G.time*2.3)*0.02,-0.06,0);
    hero.head.rotation.set(0,Math.sin(G.time*0.7)*0.08,Math.sin(G.time*0.9)*0.04);
    /* 無武器預覽：雙臂自然垂放、前臂只微彎，不握拳舉手 */
    hero.armR.rotation.set(-0.03+Math.sin(G.time*2.3)*0.015,0,0.10);
    hero.foreR.rotation.x=-0.10;
    hero.armL.rotation.set(-0.03+Math.sin(G.time*2.3+0.7)*0.015,0,-0.10);
    hero.foreL.rotation.x=-0.10;
    hero.legL.rotation.set(0,0,-0.05);hero.shinL.rotation.x=0.02;
    hero.legR.rotation.set(0,0,0.05);hero.shinR.rotation.x=0.02;
    hero.tails[0].rotation.x=0.25+Math.sin(G.time*3)*0.08;
    hero.tails[1].rotation.x=0.25+Math.cos(G.time*2.6)*0.08;
    hero.cape.rotation.x=0.2+Math.sin(G.time*2.4)*0.07;
    if(hero.tick)hero.tick(G.time,dt,0,0,false);
    if(hero.updateVrm)hero.updateVrm(dt);
    updateNameTag(); /* 暱稱即時預覽在角色頭上 */
    return;
  }
  if(!G.playing){
    if(Math.abs(camera.fov-baseFov())>0.02){
      camera.fov=baseFov();camera.updateProjectionMatrix();
    }
    /* 主畫面展示：鏡頭在主角前方緩慢擺動，神像與原野在背景 */
    var a=Math.sin(G.time*0.22)*0.42;
    var cx=G.px+Math.sin(a)*6.4,cz=G.pz+Math.cos(a)*6.4;
    camera.position.set(cx,G.py+2.5+Math.sin(G.time*0.35)*0.25,cz);
    camera.lookAt(G.px+(viewW>760?2.7:0),G.py+1.45,G.pz);
    hero.group.position.set(G.px,G.py,G.pz);
    hero.group.rotation.y=a*0.55;
    hero.tails[0].rotation.x=0.25+Math.sin(G.time*3)*0.08;
    hero.tails[1].rotation.x=0.25+Math.cos(G.time*2.6)*0.08;
    hero.cape.rotation.x=0.2+Math.sin(G.time*2.4)*0.07;
    hero.hips.position.y=0.978+Math.sin(G.time*2.1)*0.008;
    /* 主畫面展示：自然站立，雙臂垂放微彎、雙腳著地微開 */
    hero.armR.rotation.set(-0.08+Math.sin(G.time*2.3)*0.02,0,0.12);
    hero.foreR.rotation.x=-0.28;
    hero.armL.rotation.set(-0.08+Math.sin(G.time*2.3+0.7)*0.02,0,-0.12);
    hero.foreL.rotation.x=-0.28;
    hero.torso.rotation.y=-0.06;hero.hips.rotation.y=0.04;
    hero.legL.rotation.set(0,0,-0.05);hero.shinL.rotation.x=0.02;
    hero.legR.rotation.set(0,0,0.05);hero.shinR.rotation.x=0.02;
    hero.head.rotation.z=Math.sin(G.time*0.9)*0.045;
    hero.weaponR.rotation.set(1.05,0.18,-0.08);
    if(hero.updateVrm)hero.updateVrm(dt);
    return;
  }
  var dist=G.camDist*(viewW<560&&viewH>viewW?1.12:1);
  var ultCam=(G.ultAnim>0&&ultState)?ultCamParams(ultState):null;
  if(ultCam)dist*=ultCam.distMul;                  /* 大招專屬鏡頭 */
  else if(G.dashT>0)dist*=1.1;
  /* 鏡頭距離平滑：衝刺/大招起訖不再瞬間拉遠拉近（跳變感來源） */
  var camSnap=G.camDistSm===undefined;             /* 進遊戲/傳送/復活首幀直接定位 */
  if(camSnap)G.camDistSm=dist;
  G.camDistSm=lerp(G.camDistSm,dist,1-Math.exp(-dt*6));dist=G.camDistSm;
  var camYaw=G.camYaw+(ultCam?ultCam.yawOff:0);
  var camPitch=clamp(G.camPitch+(ultCam?ultCam.pitchOff:0),0.02,1.25);
  /* 鏡頭防穿牆：角色→鏡頭射線對 colliders（房屋/樹/石/城牆等圓柱）
     做 2D 線段-圓求交＋高度檢查，被擋時鏡頭拉近到障礙前、離開後平滑回遠，
     不穿進建築、不整屏被屋頂擋住。先以距離平方快速排除遠處碰撞物，
     每幀只對少數候選做完整計算，不全掃描昂貴運算。 */
  dist=camClipDistance(dt,dist,camYaw,camPitch,camSnap);
  var cx=G.px+Math.sin(camYaw)*Math.cos(camPitch)*dist;
  var cz=G.pz+Math.cos(camYaw)*Math.cos(camPitch)*dist;
  var cy=G.py+1.7+Math.sin(camPitch)*dist;
  cy=Math.max(cy,groundH(cx,cz)+0.7);
  /* 衝刺時鏡頭微微滯後，營造速度感；平時緊跟；大招依腳本 */
  /* 鏡頭位置直接落在軌道上（距離已平滑）：方向鍵輪流轉時
     不因位置 lerp 切弦縮距而看起來角色繞圈漂浮；角色位置/朝向不受影響 */
  camera.position.set(cx,cy,cz);
  if(G.shake>0){
    G.shake=Math.max(0,G.shake-dt*1.6);
    G.shakeT=(G.shakeT||0)+dt;
    /* 衰減震盪曲線取代隨機抖動，震感有彈性不僵硬 */
    camera.position.x+=Math.sin(G.shakeT*71)*G.shake*0.32;
    camera.position.y+=Math.cos(G.shakeT*83)*G.shake*0.27;
  }
  /* FOV 衝擊：衝刺／疾跑／大招爆發時短暫拉寬 */
  G.fovKick=Math.max(0,G.fovKick-dt*26);
  /* FOV punch-in：終結/滿蓄命中瞬間微推近再回彈（與拉寬的 fovKick 相反） */
  G.fovPunch=Math.max(0,(G.fovPunch||0)-dt*14);
  var fovTarget=baseFov()+G.fovKick-G.fovPunch+(G.sprinting?3.2:0)+(G.ultAnim>0?4:0);
  if(Math.abs(camera.fov-fovTarget)>0.02){
    camera.fov=lerp(camera.fov,fovTarget,1-Math.exp(-dt*9));
    camera.updateProjectionMatrix();
  }
  /* 注視點朝移動方向微偏，看得到前方路 */
  var lookAhead=G.dashT>0?1.6:0.55;
  /* 注視點平滑：瞬身/衝刺時鏡頭不硬切 */
  if(!G.camLook)G.camLook={x:G.px,y:G.py+1.5,z:G.pz};
  var lk=1-Math.exp(-dt*24);
  G.camLook.x=lerp(G.camLook.x,G.px+G.vx*0.06*lookAhead,lk);
  G.camLook.y=lerp(G.camLook.y,G.py+(ultCam?ultCam.lookY:1.5),lk);
  G.camLook.z=lerp(G.camLook.z,G.pz+G.vz*0.06*lookAhead,lk);
  camera.lookAt(G.camLook.x,G.camLook.y,G.camLook.z);
  /* 太陽跟隨玩家保持陰影清晰（方向隨晝夜循環，低角度時長影） */
  sun.position.set(G.px+sunDirVec.x*95,G.py+sunDirVec.y*95+16,G.pz+sunDirVec.z*95);
  sun.target.position.set(G.px,G.py,G.pz);
}
/* ================= 回復神像 =================
   出生點後方的石造神像（青色水晶）：站在地面光圈內持續回復生命；
   靠近顯示底部小提示，按 F 或點提示膠囊可全回復＋20 秒攻擊祝福（冷卻 60 秒）。 */
var STATUE_POS={x:0,z:-9};
var statueState={prayCd:0,healTick:0,near:false};
function prayAtStatue(){
  if(!G.playing||anyMenuOpen())return;
  var d=Math.hypot(G.px-STATUE_POS.x,G.pz-STATUE_POS.z);
  if(d>7.5){toast("要靠近風之神像");return;}
  if(statueState.prayCd>0){
    toast("神像祝福冷卻中，還要 "+Math.ceil(statueState.prayCd)+" 秒");
    SFX.deny();return;
  }
  statueState.prayCd=60;
  var healed=G.maxHp-G.hp;
  G.hp=G.maxHp;
  G.atkBuffT=Math.max(G.atkBuffT,20);
  var gy=groundH(STATUE_POS.x,STATUE_POS.z);
  groundSig("light",STATUE_POS.x,STATUE_POS.z,6.4,2.0);
  haloFx(STATUE_POS.x,gy+4.4,STATUE_POS.z,0,0x5eead4,2.6,1.4,true);
  haloFx(G.px,G.py+2.6,G.pz,0,0xfde68a,1.8,1.2,true);
  featherFx(G.px,G.py+4.4,G.pz,16,2.2);
  elemPillar(STATUE_POS.x,STATUE_POS.z,8.5,1.5,1.4,"light");
  elemBurst(new THREE.Vector3(G.px,G.py+1.3,G.pz),"light",60,3.6,1.0,0.46,5);
  if(healed>=1)
    dmgNum(new THREE.Vector3(G.px,G.py+2.4,G.pz),"+"+Math.round(healed),"heal");
  toast("🕊️ 祝福：攻擊 +30%");;
  SFX.chest();SFX.levelup();
  if(typeof boardEvent==="function")boardEvent("pray",{});
  updateHUD();
}
function updateStatue(dt){
  statueState.prayCd=Math.max(0,statueState.prayCd-dt);
  var d=Math.hypot(G.px-STATUE_POS.x,G.pz-STATUE_POS.z);
  var near=G.playing&&d<8.5&&!anyMenuOpen();
  statueState.near=near;
  var prompt=$("statuePrompt");
  if(near){
    prompt.classList.add("show");
    var full=G.hp>=G.maxHp-0.5;
    $("statuePromptText").textContent=full
      ?"🕊️ 風之神像・生命全滿"
      :"🕊️ 風之神像・回復中";
    var hint=statueState.prayCd>0
      ?"祈禱冷卻 "+Math.ceil(statueState.prayCd)+"s"
      :snackHintHtml("F","點此祈禱全回復","祈禱全回復");
    if(statueState.hintHtml!==hint){
      statueState.hintHtml=hint;
      $("statuePromptHint").innerHTML=hint;
    }
    prompt.disabled=statueState.prayCd>0;
  }else prompt.classList.remove("show");
  /* 站在光圈內：每 0.5 秒回復 7% 生命上限，跳 +數字與治療粒子 */
  if(G.playing&&d<5.2&&G.hp<G.maxHp){
    statueState.healTick-=dt;
    if(Math.random()<dt*26)
      burst(new THREE.Vector3(G.px+rand(-0.7,0.7),G.py+rand(0.2,1.2),G.pz+rand(-0.7,0.7)),
        0x5eead4,2,0.5,0.75,0.34,2.6);
    if(statueState.healTick<=0){
      statueState.healTick=0.5;
      healPlayer(G.maxHp*0.07,false);
      ringFx(new THREE.Vector3(G.px,G.py,G.pz),0x5eead4,2.2,0.55,G.py+0.18);
    }
  }
}
function updateAmbient(dt){
  if(window.__buoy){ /* 星湖浮標隨波起伏 */
    window.__buoy.position.y=(window.__lakeY||0)+Math.sin(G.time*1.6)*0.12;
    window.__buoy.rotation.z=Math.sin(G.time*1.3)*0.08;
    window.__buoy.rotation.x=Math.cos(G.time*1.1)*0.06;
  }
  window.__clouds.forEach(function(cl){
    cl.position.x+=dt*1.35;
    if(cl.position.x>400)cl.position.x=-400;
  });
  if(window.__statueOrb){
    window.__statueOrb.rotation.y+=dt*1.4;
    window.__statueOrb.position.y=3.9+Math.sin(G.time*1.8)*0.14;
  }
  pickups.forEach(function(p){
    if(p.taken)return;
    p.t+=dt;
    p.group.rotation.y+=dt*(p.group.userData.spin?2.2:0.6);
    p.group.position.y=groundH(p.x,p.z)+Math.sin(p.t*2.6)*0.09;
  });
  chests.forEach(function(ch){
    if(ch.opened&&ch.anim<1){
      ch.anim=Math.min(1,ch.anim+dt*2.4);
      ch.lid.rotation.x=-ch.anim*1.9;
    }
  });
  /* 神像光圈呼吸脈動＋上升光粒（回復邏輯在 updateStatue） */
  if(window.__statueFx){
    var sf=window.__statueFx,pulse=0.5+Math.sin(G.time*2.6)*0.5;
    sf.ring.material.uniforms.uOpacity.value=0.6+pulse*0.35;
    sf.ring2.material.uniforms.uOpacity.value=0.42+pulse*0.38;
    sf.disc.material.uniforms.uOpacity.value=0.13+pulse*0.1;
    sf.pillar.material.uniforms.uOpacity.value=0.26+pulse*0.16;
    sf.pillar.material.uniforms.uTime.value=G.time;
    if(sf.motes)sf.motes.material.uniforms.uTime.value=G.time;
    var rs=1+Math.sin(G.time*2.6)*0.035;
    sf.ring.scale.set(rs,rs,1);
    if(Math.random()<dt*9)
      burst(new THREE.Vector3(rand(-3.6,3.6),groundH(0,-9)+0.35,-9+rand(-3.6,3.6)),
        0x5eead4,1,0.35,1.15,0.3,2.4);
  }
}
/* ===== 武器收納（原神式，2026-12-24 使用者要求）=====
   世界中平常不拿武器（隱藏武器、手指放鬆、待機手臂
   自然垂放）；普攻/蓄力/戰技/大招/終結時才出現，動作結束
   約 2.5 秒後自動收起。切換武器短暫顯示約 1.6 秒。
   選角/主畫面/死亡一律收納。介面開啟時主迴圈提早 return，
   計時凍結，關閉介面後切換武器會被偵測到並短暫顯示。 */
var weaponStowT=0,weaponStowPrevType=hero.weaponType();
function updateWeaponStow(dt){
  var wt=hero.weaponType();
  if(wt!==weaponStowPrevType){
    weaponStowPrevType=wt;
    if(G.playing&&!G.over)weaponStowT=Math.max(weaponStowT,1.6);
  }
  var combat=G.playing&&!G.over&&(G.atkAnim>0||G.skillAnim>0||
    G.ultAnim>0||(typeof chargeState!=="undefined"&&chargeState.active)||
    (typeof finisherState!=="undefined"&&!!finisherState));
  if(combat)weaponStowT=2.5;
  else weaponStowT=Math.max(0,weaponStowT-dt);
  var show=combat||weaponStowT>0;
  if(typeof selectOpen!=="undefined"&&selectOpen)show=false;
  if(hero.weaponsHidden()===show)hero.setWeaponsHidden(!show);
}
var lastT=performance.now(),mmT=0,frameNo=0,fpsAcc=0,fpsN=0,fpsCool=0,saveT=0,playT=0,slowFrames=0;
function loop(now){
  requestAnimationFrame(loop);
  try{
    var dtRaw=(now-lastT)/1000;
    if(!isFinite(dtRaw)||dtRaw<0)dtRaw=0;
    var dt=Math.min(1/30,dtRaw); /* dt clamp：掉幀不跳步瞬移 */
    lastT=now;
    frameNo++;
    /* 弱 GPU 看門狗：開始畫面期間幀時持續過長就直接降到流暢檔，
       避免軟體渲染/舊顯卡被精緻檔拖到無法操作（桌機幀時正常不受影響） */
    if(!G.playing&&qualityMode==="auto"&&qualityTier<2&&dtRaw>0.001){
      slowFrames=(dtRaw>0.11)?(slowFrames||0)+1:0;
      if(slowFrames>=14){slowFrames=0;applyQuality(2);}
    }
    if(window.__sky)window.__sky.position.copy(camera.position);
    if(!shadowHalf||frameNo%2===0)renderer.shadowMap.needsUpdate=true;
    var menuOpen=anyMenuOpen();
    saveT+=dt;if(saveT>=5){saveT=0;if(G.playing)saveGame();} /* 定期自動存檔 */
    /* 自動畫質：量測實際幀時，掉幀降級、順暢升級（切換後冷卻數秒避免抖動） */
    /* 桌機優先：預設精緻全開，只在嚴重掉幀（平均低於約 36fps）才降級。
       進場前 3.5 秒不量測：載入尖峰不是真的掉幀，誤判降級會重配
       陰影貼圖＋重填草叢，反而更卡。 */
    if(G.playing)playT+=dtRaw;
    if(qualityMode==="auto"&&G.playing&&!menuOpen&&playT>3.5&&dtRaw>0&&dtRaw<0.25){
      fpsAcc+=dtRaw*1000;fpsN++;fpsCool-=dtRaw;
      if(fpsN>=120){
        var avgMs=fpsAcc/fpsN;fpsAcc=0;fpsN=0;
        if(avgMs>27.5&&qualityTier<QUALITY_TIERS.length-1&&fpsCool<=0){
          applyQuality(qualityTier+1);fpsCool=3;
          if(!qualityToastShown){qualityToastShown=true;
            toast("✨ 已自動調整畫質");}
        }else if(avgMs<13.5&&qualityTier>0&&fpsCool<=0&&playT>18){
          applyQuality(qualityTier-1);fpsCool=5;
        }
      }
    }
    if(typeof updateAudio==="function")updateAudio(dtRaw); /* BGM/環境音（選單開啟也持續） */
    if(typeof perfTick==="function")perfTick(dtRaw,menuOpen); /* 效能儀表（預設隱藏） */
    if(menuOpen){renderer.render(scene,camera);return;} /* 商店／養成／設定開啟時暫停遊戲 */
    /* 時間縮放平滑進出：hitstop/大招慢動作不再瞬間切換速度 */
    if(G.hitStop>0)G.hitStop-=dt;
    if(G.ultCineT>0)G.ultCineT-=dt;
    var tsTarget=G.hitStop>0?0.14:(G.ultCineT>0?CFG.combat.slowMoUlt:1);
    G.timeScale=lerp(G.timeScale==null?1:G.timeScale,tsTarget,
      1-Math.exp(-dt*(tsTarget<1?26:9)));   /* 進入快、回復緩 */
    dt*=G.timeScale;
    G.time+=dt;
    updateWeaponStow(dtRaw); /* 攻擊輸入已在幀間設定，先亮武器再跑動畫 */
    var wdt=dt;
    if(G.playing&&!G.over){
      updateCharge(dt);
      updatePlayer(dt);
      updateSkill(dt);
      updateUlt(dt);
      updateFinisher(dt);
      if(typeof updateBossArenas==="function")updateBossArenas(wdt);
      updateEnemies(wdt);
      updatePlayerProjectiles(wdt);
      if(G.shield>0){G.shieldT-=dt;if(G.shieldT<=0){G.shield=Math.max(0,G.shield-dt*G.maxHp*0.05);if(G.shield===0)updateHUD();}}
      updateRespawns(dt);
      updateStatue(dt);
      updatePortals(dt);
    }else if(!G.playing){
      /* 主畫面敵人閒逛展示 */
      updateEnemies(dt*0.6);
    }
    updateEffects(wdt);
    if(!G.playing&&!warmDone)runWarmup();
    updateAmbient(dt);
    updateAtmosphere(dt);   /* 區域氛圍/草叢/環境粒子 */
    updateVillage(dt);      /* 風鈴村旗幟炊煙＋NPC 走動對話提示 */
    if(typeof updateTutorial==="function")updateTutorial(dt); /* 首次操作提示 */
    /* 方向鍵轉視角（原神式）：左右旋轉鏡頭、上下調整俯仰，按住持續轉；
       介面開啟時主迴圈已提早 return，不會轉。速度適中不暈。 */
    /* camYaw 增大＝視線往左轉（與拖曳 camYaw-=dx 一致）：
       按 → 要往右看所以減、按 ← 往左看所以加；↑↓ 與拖曳上下同向（↑抬頭、↓低頭） */
    if(keys.ArrowLeft)G.camYaw+=dt*CFG.camera.arrowYaw;
    if(keys.ArrowRight)G.camYaw-=dt*CFG.camera.arrowYaw;
    if(keys.ArrowUp)G.camPitch=clamp(G.camPitch-dt*CFG.camera.arrowPitch,0.06,1.15);
    if(keys.ArrowDown)G.camPitch=clamp(G.camPitch+dt*CFG.camera.arrowPitch,0.06,1.15);
    updateCamera(dt);
    if(typeof updateNameTag==="function")updateNameTag();
    updateDmg(dt);
    mmT+=dt;
    if(mmT>0.12){mmT=0;drawMinimap();}
    if(typeof updateCharBackdrop==="function")updateCharBackdrop(dt);
    /* 開始畫面背景隔幀渲染即可，省電也讓載入更快；進遊戲後全幀率 */
    if(G.playing||frameNo%2===0)renderer.render(scene,camera);
  }catch(err){
    var d=$("err");d.style.display="block";
    d.textContent="發生錯誤："+err.message;
  }
}


/* Bus 訂閱（第三批）：收尾鏡頭微推——只用 Math.max 疊加，
   不會蓋掉蓄力滿階/大招既有的 fovPunch；reduced-motion 時不作用。 */
if(typeof Bus!=="undefined"){
  Bus.on("combat:finale",function(d){
    if(typeof G!=="undefined"&&G&&!reduced)
      G.fovPunch=Math.max(G.fovPunch||0,CFG.combat.fovPunchFinal*0.5);
  });
}
