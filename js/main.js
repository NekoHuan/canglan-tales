/* 《蒼嵐物語》js/main.js — 主程式層：主迴圈（時間縮放平滑）、鏡頭、選角、存檔、初始化。
   依賴：全部系統。對外：loop、saveGame/readSave。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 鏡頭與主迴圈 ================= */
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
    var dist=viewW<760?4.85:4.7;
    camera.fov=50;camera.aspect=viewW/viewH;camera.updateProjectionMatrix();
    camera.position.set(G.px,G.py+1.66,G.pz+dist);
    camera.lookAt(G.px+(viewW<760?0.62:0.82),G.py+1.38,G.pz);
    hero.group.position.set(G.px,G.py+Math.sin(G.time*2.1)*0.025,G.pz);
    hero.group.rotation.set(0,previewYaw,0);
    hero.hips.position.set(0,0.945+Math.sin(G.time*2.1)*0.015,0);
    hero.hips.rotation.set(0,0.13,0);
    hero.torso.rotation.set(Math.sin(G.time*2.3)*0.02,-0.2,0);
    hero.head.rotation.set(0,Math.sin(G.time*0.7)*0.08,Math.sin(G.time*0.9)*0.04);
    hero.armR.rotation.set(-0.38+Math.sin(G.time*2.3)*0.03,0,-0.14);
    hero.foreR.rotation.x=-0.62;
    hero.armL.rotation.set(0.14,0,0.34);
    hero.foreL.rotation.x=-0.58;
    hero.legL.rotation.x=0.16;hero.shinL.rotation.x=0.2;
    hero.legR.rotation.x=-0.2;hero.shinR.rotation.x=0.24;
    hero.weaponR.rotation.set(1.05,0.18,-0.08);
    hero.tails[0].rotation.x=0.25+Math.sin(G.time*3)*0.08;
    hero.tails[1].rotation.x=0.25+Math.cos(G.time*2.6)*0.08;
    hero.cape.rotation.x=0.2+Math.sin(G.time*2.4)*0.07;
    hero.ribbons[0].rotation.x=0.25+Math.sin(G.time*5.2)*0.14;
    hero.ribbons[1].rotation.x=0.25+Math.cos(G.time*4.6)*0.14;
    if(hero.tick)hero.tick(G.time,dt,0,0,false);
    if(hero.weaponType()==="dual"){
      hero.bladeCore.material.color.copy(hero.blade.material.emissive);
      hero.bladeCore.material.opacity=0.45+Math.sin(G.time*3)*0.12;
    }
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
    hero.hips.position.y=0.945+Math.sin(G.time*2.1)*0.015;
    /* 主畫面展示：持劍備戰姿勢，炎嵐雙生劍斜舉身側 */
    hero.armR.rotation.set(-0.38+Math.sin(G.time*2.3)*0.03,0,-0.14);
    hero.foreR.rotation.x=-0.62;
    hero.armL.rotation.set(0.14,0,0.34);
    hero.foreL.rotation.x=-0.58;
    hero.torso.rotation.y=-0.2;hero.hips.rotation.y=0.13;
    hero.legL.rotation.x=0.16;hero.shinL.rotation.x=0.2;
    hero.legR.rotation.x=-0.2;hero.shinR.rotation.x=0.24;
    hero.head.rotation.z=Math.sin(G.time*0.9)*0.045;
    hero.weaponR.rotation.set(1.05,0.18,-0.08);
    hero.ribbons[0].rotation.x=0.25+Math.sin(G.time*5.2)*0.14;
    hero.ribbons[1].rotation.x=0.25+Math.cos(G.time*4.6)*0.14;
    hero.bladeCore.material.color.copy(hero.blade.material.emissive);
    hero.bladeCore.material.opacity=0.45+Math.sin(G.time*3)*0.12;
    return;
  }
  var dist=G.camDist*(viewW<560&&viewH>viewW?1.12:1);
  var ultCam=(G.ultAnim>0&&ultState)?ultCamParams(ultState):null;
  if(ultCam)dist*=ultCam.distMul;                  /* 大招專屬鏡頭 */
  else if(G.dashT>0)dist*=1.1;
  var camYaw=G.camYaw+(ultCam?ultCam.yawOff:0);
  var camPitch=clamp(G.camPitch+(ultCam?ultCam.pitchOff:0),0.02,1.25);
  var cx=G.px+Math.sin(camYaw)*Math.cos(camPitch)*dist;
  var cz=G.pz+Math.cos(camYaw)*Math.cos(camPitch)*dist;
  var cy=G.py+1.7+Math.sin(camPitch)*dist;
  cy=Math.max(cy,groundH(cx,cz)+0.7);
  /* 衝刺時鏡頭微微滯後，營造速度感；平時緊跟；大招依腳本 */
  var follow=ultCam?ultCam.follow:(G.dashT>0?5.5:11);
  var k=1-Math.exp(-dt*follow);
  camera.position.x=lerp(camera.position.x,cx,k);
  camera.position.y=lerp(camera.position.y,cy,1-Math.exp(-dt*8));
  camera.position.z=lerp(camera.position.z,cz,k);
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
  camera.lookAt(G.px+G.vx*0.06*lookAhead,G.py+(ultCam?ultCam.lookY:1.5),G.pz+G.vz*0.06*lookAhead);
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
  if(d>7.5){toast("要靠近風之神像才能祈禱（出生點後方光圈）");return;}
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
  toast("🕊️ 風之神像祝福：生命全回復・攻擊 +30%（20 秒）");
  SFX.chest();SFX.levelup();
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
    sf.ring.material.opacity=0.65+pulse*0.35;
    sf.ring2.material.opacity=0.45+pulse*0.4;
    sf.disc.material.opacity=0.11+pulse*0.09;
    sf.pillar.material.opacity=0.09+pulse*0.09;
    var rs=1+Math.sin(G.time*2.6)*0.035;
    sf.ring.scale.set(rs,rs,1);
    if(Math.random()<dt*9)
      burst(new THREE.Vector3(rand(-3.6,3.6),groundH(0,-9)+0.35,-9+rand(-3.6,3.6)),
        0x5eead4,1,0.35,1.15,0.3,2.4);
  }
}
var lastT=performance.now(),mmT=0,frameNo=0,fpsAcc=0,fpsN=0,fpsCool=0,saveT=0,playT=0,slowFrames=0;
function loop(now){
  requestAnimationFrame(loop);
  try{
    var dtRaw=(now-lastT)/1000;
    var dt=Math.min(0.05,dtRaw);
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
            toast("✨ 已自動調整畫質保持流暢（設定可改）");}
        }else if(avgMs<13.5&&qualityTier>0&&fpsCool<=0&&playT>18){
          applyQuality(qualityTier-1);fpsCool=5;
        }
      }
    }
    if(menuOpen){renderer.render(scene,camera);return;} /* 商店／養成／設定開啟時暫停遊戲 */
    /* 時間縮放平滑進出：hitstop/大招慢動作不再瞬間切換速度 */
    if(G.hitStop>0)G.hitStop-=dt;
    if(G.ultCineT>0)G.ultCineT-=dt;
    var tsTarget=G.hitStop>0?0.14:(G.ultCineT>0?CFG.combat.slowMoUlt:1);
    G.timeScale=lerp(G.timeScale==null?1:G.timeScale,tsTarget,
      1-Math.exp(-dt*(tsTarget<1?26:9)));   /* 進入快、回復緩 */
    dt*=G.timeScale;
    G.time+=dt;
    var wdt=dt;
    if(G.playing&&!G.over){
      updateCharge(dt);
      updatePlayer(dt);
      updateSkill(dt);
      updateUlt(dt);
      updateFinisher(dt);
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


/* ================= 選角＋暱稱流程 =================
   開始冒險（無存檔）／重新開始 → 選角 → 輸入暱稱 → 進遊戲；
   繼續冒險直接用存檔角色與暱稱；開始畫面「更換角色」可換角
   不重置進度。選角預覽即時套用外觀（能力相同），取消會還原原角色；
   確認前不寫存檔（saveGame 在選角／暱稱開啟時暫停）。 */
var selectOpen=false,nicknameOpen=false,selectMode="new",selectIdx=0;
var selectOriginal=null,previewYaw=0,previewDrag=null,previewIdle=0,selectBound=false;
var pendingNickname="";
function sanitizeNickname(v){
  var t=String(v==null?"":v).trim().slice(0,8);
  return t||"冒險者";
}
function updateCharacterLabels(){
  var def=charById(G.charId),nick=sanitizeNickname(G.nickname);
  G.nickname=nick;
  if($("shopTitle"))$("shopTitle").textContent=nick+"的裝備商店";
  if($("bagTitle"))$("bagTitle").textContent=nick+"的背包";
  if($("status"))$("status").setAttribute("aria-label",nick+"（"+def.name+"・"+def.species+"）生命狀態");
  if($("nameTag"))$("nameTag").textContent=nick;
}
function applyCharacter(id,keepRatio){
  var def=charById(id);
  var ratio=G.maxHp>0?clamp(G.hp/G.maxHp,0,1):1;
  G.charId=def.id;
  hero.setCharacterVisual(def);
  recalcStats();
  if(keepRatio)G.hp=clamp(Math.round(G.maxHp*ratio),G.playing&&!G.over?1:0,G.maxHp);
  updateCharacterLabels();
  updateHUD();
  updateNameTag();
  return def;
}
function updateNameTag(){
  var tag=$("nameTag");if(!tag)return;
  if(!G.playing||G.over||selectOpen||nicknameOpen){tag.style.display="none";return;}
  var lift={cat:3.02,fox:3.08,rabbit:3.42,panda:3.08,owl:3.14,deer:3.38,penguin:2.96}[G.charId]||3.02;
  _v.set(G.px,G.py+lift,G.pz).project(camera);
  if(_v.z>1||_v.x<-1.05||_v.x>1.05||_v.y<-1.05||_v.y>1.05){tag.style.display="none";return;}
  tag.textContent=sanitizeNickname(G.nickname);
  tag.style.display="block";
  tag.style.left=((_v.x*0.5+0.5)*viewW)+"px";
  tag.style.top=((-_v.y*0.5+0.5)*viewH)+"px";
}
function buildCharRail(){
  var rail=$("charRail");
  if(!rail||rail.children.length)return;
  CHARACTERS.forEach(function(def,i){
    var btn=document.createElement("button");
    btn.type="button";btn.className="charChoice";btn.dataset.idx=i;
    btn.setAttribute("role","option");
    btn.setAttribute("aria-label",def.name+"・"+def.species);
    btn.style.setProperty("--choiceAccent",def.accent);
    btn.innerHTML='<span class="avatar" style="background:linear-gradient(145deg,'+
      def.accent+','+def.accent2+')">'+def.icon+'</span><b>'+def.name+
      '</b><span>'+def.species+'</span>';
    rail.appendChild(btn);
  });
}
function renderCharSelect(){
  var def=CHARACTERS[selectIdx];
  applyCharacter(def.id,true);       /* 預覽即時換外觀（能力不變） */
  var overlay=$("charSelect");
  overlay.style.setProperty("--accent",def.accent);
  overlay.style.setProperty("--accent2",def.accent2);
  setCharBackdrop(def.id);   /* 每位角色專屬元素背景，平滑交叉淡入 */
  $("charSpecies").textContent=def.icon+" "+def.species;
  $("charName").textContent=def.name;
  $("charDesc").textContent=def.desc;
  var rail=$("charRail");
  Array.prototype.forEach.call(rail.children,function(btn,i){
    var on=i===selectIdx;
    btn.classList.toggle("on",on);
    btn.setAttribute("aria-selected",on?"true":"false");
    if(on&&btn.scrollIntoView){
      try{btn.scrollIntoView({behavior:reduced?"auto":"smooth",inline:"center",block:"nearest"});}
      catch(e){btn.scrollIntoView();}
    }
  });
}
/* ===== 選角主題背景：每位角色專屬元素場景（非遊戲地圖）=====
   蒼嵐深藍星夜＋風、緋焰橘紅火焰餘燼、霜糖冰藍粉雪花、
   竹心翠綠竹林光斑、星瞳紫金星空月亮、岩鈴大地棕金山岩、
   潮汐水藍波浪泡泡。全屏漸層＋大剪影＋漂浮粒子，兩層交叉淡入；
   選角期間隱藏整個世界場景，只留角色 3D 本體站在前景。 */
function bdSvg(inner){
  return '<svg class="bdArt" viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+inner+'</svg>';
}
function bdBamboo(x,h,w,color,op){
  var s='<g opacity="'+op+'"><rect x="'+x+'" y="'+(810-h)+'" width="'+w+'" height="'+h+'" rx="'+(w/2)+'" fill="'+color+'"/>';
  for(var y=810-h+70;y<790;y+=86)
    s+='<rect x="'+(x-2)+'" y="'+y+'" width="'+(w+4)+'" height="7" rx="3.5" fill="rgba(2,24,12,.55)"/>';
  for(var i=0;i<6;i++){
    var ly=810-h+40+i*(h/6.5),dir=i%2?1:-1;
    s+='<ellipse cx="'+(x+w/2+dir*(34+((i*29)%26)))+'" cy="'+ly+'" rx="'+(46+((i*17)%22))+
      '" ry="11" fill="'+color+'" transform="rotate('+(dir*-24)+' '+(x+w/2)+' '+ly+')"/>';
  }
  return s+'</g>';
}
var CHAR_BACKDROPS={
  cat:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(56,189,248,.40),rgba(56,189,248,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 58%,rgba(2,6,24,.55) 100%),linear-gradient(180deg,#040a26 0%,#0a2470 46%,#14419b 76%,#081c4e 100%)",
    sun:0xbfe0ff,sunI:1.85,hemiSky:0x9fd4ff,hemiGnd:0x1c2c72,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="1180" cy="128" r="86" fill="rgba(191,224,255,.16)"/><circle cx="1180" cy="128" r="52" fill="rgba(219,238,255,.30)"/>'+
      '<g fill="none" stroke-linecap="round">'+
      '<path d="M-60 560 C 320 470, 520 640, 900 540 S 1360 430, 1520 500" stroke="rgba(125,211,252,.34)" stroke-width="7"/>'+
      '<path d="M-60 640 C 360 560, 620 720, 1010 620 S 1380 540, 1520 600" stroke="rgba(186,230,253,.26)" stroke-width="5"/>'+
      '<path d="M-40 300 C 300 220, 560 360, 940 270 S 1340 200, 1500 250" stroke="rgba(125,211,252,.22)" stroke-width="5"/>'+
      '<path d="M120 720 C 420 660, 760 760, 1180 690" stroke="rgba(224,242,254,.20)" stroke-width="4"/>'+
      '<path d="M240 150 C 520 90, 820 190, 1160 120" stroke="rgba(186,230,253,.18)" stroke-width="4"/></g>'+
      '<path d="M0 810 L0 740 C 300 690, 560 760, 900 716 C 1160 684, 1320 724, 1440 700 L1440 810 Z" fill="rgba(4,14,44,.55)"/>'),
    parts:[["pStar",42,5,13,["#ffffff","#bae6fd","#fde68a"]],["pDot",26,2,4,["#dbeafe"]],["pStreak",7,90,190,null]]},
  fox:{bg:"radial-gradient(ellipse 58% 66% at 42% 42%,rgba(251,146,60,.44),rgba(251,146,60,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(24,4,0,.60) 100%),linear-gradient(180deg,#200503 0%,#6d1a04 44%,#b33c08 76%,#3d0a02 100%)",
    sun:0xffd9a8,sunI:1.9,hemiSky:0xffc79a,hemiGnd:0x7c2d12,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="605" cy="330" r="215" fill="rgba(249,115,22,.20)"/><circle cx="605" cy="330" r="140" fill="rgba(251,191,36,.16)"/>'+
      '<path d="M0 810 L0 700 C60 640 40 580 95 520 C110 590 150 600 175 545 C215 625 260 610 300 540 C330 630 390 640 430 560 C470 645 530 640 575 565 C615 650 680 645 725 560 C765 640 830 640 875 555 C915 640 980 645 1025 560 C1065 645 1130 640 1175 550 C1215 635 1280 640 1325 560 C1365 640 1410 635 1440 585 L1440 810 Z" fill="rgba(124,45,18,.52)"/>'+
      '<path d="M0 810 L0 760 C70 705 55 650 115 600 C130 665 175 675 205 625 C245 700 300 690 340 625 C375 705 440 710 485 635 C525 712 590 708 635 640 C675 715 745 712 790 635 C830 712 900 712 945 632 C985 710 1055 712 1100 635 C1140 712 1210 710 1255 632 C1295 708 1360 710 1405 640 L1440 675 L1440 810 Z" fill="rgba(45,8,1,.72)"/>'),
    parts:[["pDot pRise",52,3,8,["#fdba74","#fbbf24","#fff7ed","#fb923c"]],["pStar",10,6,11,["#fde68a"]]]},
  rabbit:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(249,168,212,.36),rgba(249,168,212,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 58%,rgba(10,20,60,.50) 100%),linear-gradient(180deg,#172554 0%,#2563eb 42%,#38bdf8 74%,#f9a8d4 118%)",
    sun:0xffe4f1,sunI:1.85,hemiSky:0xcfe9ff,hemiGnd:0x9d6b8f,hemiI:1.0,expo:1.14,
    art:bdSvg(
      '<g fill="rgba(224,242,254,.34)"><polygon points="90,810 150,470 215,810"/><polygon points="190,810 235,560 285,810"/>'+
      '<polygon points="1250,810 1315,440 1385,810"/><polygon points="1155,810 1200,575 1250,810"/></g>'+
      '<g fill="rgba(255,255,255,.30)"><polygon points="150,470 178,640 150,810 122,640"/><polygon points="1315,440 1346,630 1315,810 1286,630"/></g>'+
      '<path d="M0 810 L0 748 C240 700, 480 764, 760 728 C1040 692, 1260 744, 1440 716 L1440 810 Z" fill="rgba(255,241,247,.88)"/>'+
      '<path d="M0 810 L0 782 C320 742, 700 792, 1040 762 C1240 746, 1360 766, 1440 756 L1440 810 Z" fill="rgba(255,255,255,.95)"/>'),
    parts:[["pDot pFall",64,3,9,["#ffffff","#e0f2fe","#fce7f3"]],["pStar",14,6,12,["#ffffff","#fbcfe8"]]]},
  panda:{bg:"radial-gradient(ellipse 58% 66% at 42% 38%,rgba(190,242,100,.32),rgba(190,242,100,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(1,16,7,.62) 100%),linear-gradient(180deg,#02180c 0%,#14532d 44%,#1d7a43 76%,#07281a 100%)",
    sun:0xfff3c4,sunI:1.9,hemiSky:0xd9f99d,hemiGnd:0x14532d,hemiI:0.95,expo:1.12,
    art:bdSvg(
      bdBamboo(36,760,30,"rgba(34,197,94,.30)",0.9)+bdBamboo(118,640,22,"rgba(74,222,128,.24)",0.9)+
      bdBamboo(1330,780,32,"rgba(34,197,94,.30)",0.9)+bdBamboo(1246,620,22,"rgba(74,222,128,.22)",0.9)+
      bdBamboo(-16,860,40,"rgba(4,36,20,.78)",1)+bdBamboo(1408,860,42,"rgba(4,36,20,.78)",1)+
      '<path d="M0 810 L0 756 C320 716, 680 776, 1040 738 C1240 718, 1360 740, 1440 728 L1440 810 Z" fill="rgba(3,32,18,.66)"/>'),
    parts:[["pGlow",16,26,74,null],["pLeaf",18,10,18,null],["pDot",22,2,4,["#fef9c3"]]]},
  owl:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(196,181,253,.36),rgba(196,181,253,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 56%,rgba(8,2,28,.62) 100%),linear-gradient(180deg,#12082e 0%,#2e1065 44%,#5b21b6 76%,#1a0b40 100%)",
    sun:0xfde9c8,sunI:1.85,hemiSky:0xc4b5fd,hemiGnd:0x2e1065,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="330" cy="185" r="118" fill="rgba(251,191,36,.18)"/>'+
      '<path d="M392 84 A118 118 0 1 0 392 286 A94 94 0 1 1 392 84 Z" fill="#fcd34d" opacity=".92"/>'+
      '<g stroke="rgba(221,214,254,.45)" stroke-width="2"><polyline points="880,150 960,105 1045,150 1115,95" fill="none"/>'+
      '<polyline points="1050,300 1140,255 1225,300" fill="none"/></g>'+
      '<g fill="#fde68a"><circle cx="880" cy="150" r="5"/><circle cx="960" cy="105" r="6"/><circle cx="1045" cy="150" r="5"/>'+
      '<circle cx="1115" cy="95" r="6"/><circle cx="1050" cy="300" r="5"/><circle cx="1140" cy="255" r="6"/><circle cx="1225" cy="300" r="5"/></g>'+
      '<path d="M0 810 L0 752 C300 706, 620 770, 940 730 C1180 702, 1340 736, 1440 720 L1440 810 Z" fill="rgba(18,6,48,.62)"/>'),
    parts:[["pStar",48,5,13,["#ffffff","#fde68a","#ddd6fe"]],["pDot",30,2,4,["#ede9fe"]],["pStreak",3,80,150,null]]},
  deer:{bg:"radial-gradient(ellipse 58% 66% at 42% 40%,rgba(251,191,36,.38),rgba(251,191,36,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 57%,rgba(24,12,2,.58) 100%),linear-gradient(180deg,#1c1206 0%,#57350f 44%,#a16207 76%,#38200a 100%)",
    sun:0xffe8bd,sunI:1.9,hemiSky:0xfde0a8,hemiGnd:0x6b3f1d,hemiI:0.95,expo:1.12,
    art:bdSvg(
      '<circle cx="1120" cy="168" r="96" fill="rgba(253,230,138,.24)"/><circle cx="1120" cy="168" r="62" fill="rgba(254,243,199,.55)"/>'+
      '<polygon points="0,810 0,560 190,400 350,540 520,380 700,545 880,405 1050,550 1230,420 1440,565 1440,810" fill="rgba(217,119,6,.34)"/>'+
      '<polygon points="0,810 0,650 240,500 430,640 640,490 860,645 1080,505 1280,640 1440,545 1440,810" fill="rgba(146,64,14,.55)"/>'+
      '<polygon points="0,810 0,730 300,610 560,725 840,605 1120,720 1440,630 1440,810" fill="rgba(56,28,6,.82)"/>'+
      '<g fill="rgba(254,243,199,.75)"><polygon points="520,380 552,414 520,432 490,412"/><polygon points="880,405 910,438 880,454 852,436"/></g>'),
    parts:[["pDot pRise",40,3,7,["#fde68a","#fbbf24","#fffbeb"]],["pStar",10,6,11,["#fef3c7"]]]},
  penguin:{bg:"radial-gradient(ellipse 58% 66% at 42% 38%,rgba(103,232,249,.40),rgba(103,232,249,0) 65%),radial-gradient(ellipse 120% 105% at 50% 46%,transparent 57%,rgba(2,20,36,.58) 100%),linear-gradient(180deg,#04263b 0%,#075985 42%,#0284c7 74%,#0e7490 100%)",
    sun:0xd8f4ff,sunI:1.85,hemiSky:0xa5e8ff,hemiGnd:0x075985,hemiI:0.98,expo:1.13,
    art:bdSvg(
      '<circle cx="605" cy="300" r="205" fill="rgba(186,230,253,.16)"/>'+
      '<g fill="none" stroke="rgba(186,230,253,.20)" stroke-width="5" stroke-linecap="round">'+
      '<path d="M-40 250 C 220 205, 420 285, 700 240 S 1180 195, 1490 245"/>'+
      '<path d="M-40 350 C 260 305, 500 385, 800 338 S 1240 298, 1490 342"/></g>'+
      '<path d="M0 810 L0 668 C180 618, 340 700, 540 656 C740 612, 900 696, 1100 652 C1260 618, 1370 656, 1440 640 L1440 810 Z" fill="rgba(8,145,178,.50)"/>'+
      '<path d="M0 810 L0 724 C200 678, 380 750, 580 712 C780 674, 940 748, 1140 710 C1290 682, 1380 712, 1440 700 L1440 810 Z" fill="rgba(3,105,161,.62)"/>'+
      '<path d="M0 724 C200 678, 380 750, 580 712 C780 674, 940 748, 1140 710 C1290 682, 1380 712, 1440 700" fill="none" stroke="rgba(224,242,254,.55)" stroke-width="5" stroke-linecap="round"/>'+
      '<path d="M0 810 L0 782 C260 742, 520 798, 800 768 C1080 738, 1300 782, 1440 762 L1440 810 Z" fill="rgba(8,47,73,.72)"/>'),
    parts:[["pBubble",34,8,30,null],["pDot pRise",24,2,5,["#e0f2fe","#a5f3fc"]],["pStar",8,6,10,["#e0f2fe"]]]}
};
function bdParticlesHtml(theme){
  var html="";
  theme.parts.forEach(function(spec){
    var cls=spec[0],n=spec[1],sMin=spec[2],sMax=spec[3],colors=spec[4];
    for(var i=0;i<n;i++){
      var size=rand(sMin,sMax),left=rand(1,98),top,style="";
      if(cls.indexOf("pRise")>=0||cls.indexOf("pBubble")>=0)top=rand(76,102);
      else if(cls.indexOf("pFall")>=0||cls.indexOf("pLeaf")>=0)top=rand(-6,12);
      else if(cls.indexOf("pStreak")>=0){left=0;top=rand(8,72);}
      else top=rand(3,80);
      style+="left:"+left.toFixed(1)+"%;top:"+top.toFixed(1)+"%;width:"+size.toFixed(0)+
        "px;height:"+(cls.indexOf("pStreak")>=0?3:size).toFixed(0)+"px;";
      if(colors)style+="background:"+colors[randi(0,colors.length-1)]+";";
      if(cls.indexOf("pGlow")>=0)
        style+="background:radial-gradient(circle,rgba(254,249,195,.55),rgba(254,249,195,0) 68%);";
      if(cls.indexOf("pDot")>=0)style+="box-shadow:0 0 8px 2px rgba(255,255,255,.35);";
      style+="--d:"+rand(2.4,11).toFixed(2)+"s;--dl:-"+rand(0,11).toFixed(2)+
        "s;--dx:"+rand(-4,4).toFixed(1)+"cqw;--dy:"+rand(-6,2).toFixed(1)+
        "cqh;--sw:"+rand(0.8,3.4).toFixed(1)+"cqw;--o:"+rand(0.55,0.98).toFixed(2)+";";
      html+='<span class="bdP '+cls+'" style="'+style+'"></span>';
    }
  });
  return html;
}
var bdLayerIdx=0,bdThemeId=null,bdTheme=null,bdWorldHidden=null;
function setCharBackdrop(id){
  var theme=CHAR_BACKDROPS[id]||CHAR_BACKDROPS.cat;
  bdTheme=theme;
  if(bdThemeId===id)return;
  bdThemeId=id;
  var layers=$("charBackdrop").children;
  var next=layers[1-bdLayerIdx],cur=layers[bdLayerIdx];
  next.style.background=theme.bg;
  next.innerHTML=theme.art+bdParticlesHtml(theme)+'<div class="bdShadow"></div>';
  void next.offsetWidth;
  next.classList.add("show");cur.classList.remove("show");
  bdLayerIdx=1-bdLayerIdx;
}
/* 選角時隱藏世界（地圖/怪物/景物/天空），只留角色與燈光；
   記錄每個物件原本的 visible，離開選角時原樣還原。
   選角期間新生成的特效物件由主迴圈每幀補隱藏。 */
function hideWorldForSelect(){
  if(bdWorldHidden)return;
  bdWorldHidden=[];
  scene.children.forEach(function(o){
    if(o===hero.group||o.isLight)return;
    bdWorldHidden.push([o,o.visible]);o.visible=false;
  });
  $("charBackdrop").classList.add("on");
}
function restoreWorldAfterSelect(){
  if(!bdWorldHidden)return;
  bdWorldHidden.forEach(function(pair){pair[0].visible=pair[1];});
  bdWorldHidden=null;bdThemeId=null;
  $("charBackdrop").classList.remove("on");
}
function updateCharBackdrop(dt){
  if(!bdWorldHidden)return;
  scene.children.forEach(function(o){
    if(o===hero.group||o.isLight||!o.visible)return;
    var known=false;
    for(var i=0;i<bdWorldHidden.length;i++)if(bdWorldHidden[i][0]===o){known=true;break;}
    if(!known)bdWorldHidden.push([o,o.visible]);
    o.visible=false;
  });
  /* 主題光照：角色在每種背景下都清晰明亮，切換時平滑過渡 */
  if(bdTheme){
    var k=1-Math.exp(-dt*3.5);
    sun.color.lerp(_bdCol.setHex(bdTheme.sun),k);
    sun.intensity=lerp(sun.intensity,bdTheme.sunI,k);
    hemiLight.color.lerp(_bdCol.setHex(bdTheme.hemiSky),k);
    hemiLight.groundColor.lerp(_bdCol.setHex(bdTheme.hemiGnd),k);
    hemiLight.intensity=lerp(hemiLight.intensity,bdTheme.hemiI,k);
    renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,bdTheme.expo,k);
  }
}
var _bdCol=new THREE.Color();
function switchCharacterTo(idx){
  selectIdx=(idx+CHARACTERS.length)%CHARACTERS.length;
  previewYaw=0;previewIdle=0;   /* 每位角色都從正面開始 */
  renderCharSelect();
  audio();SFX.equip();
}
function openCharacterSelect(mode){
  exitMouseLock();
  buildCharRail();bindCharacterSelect();
  selectMode=mode||"new";
  selectOriginal={charId:G.charId,nickname:G.nickname,
    hpRatio:G.maxHp>0?clamp(G.hp/G.maxHp,0,1):1};
  selectIdx=0;
  CHARACTERS.forEach(function(def,i){if(def.id===G.charId)selectIdx=i;});
  selectOpen=true;nicknameOpen=false;previewYaw=0;previewDrag=null;previewIdle=0;
  keys={};
  hideWorldForSelect();   /* 背景換主題場景，不顯示遊戲地圖 */
  $("card").style.display="none";
  $("nickOverlay").classList.remove("open");
  $("charSelect").classList.add("open");
  renderCharSelect();
}
function closeCharacterSelect(restore){
  if(restore&&selectOriginal){
    G.nickname=selectOriginal.nickname;
    applyCharacter(selectOriginal.charId,true);
    G.hp=clamp(Math.round(G.maxHp*selectOriginal.hpRatio),0,G.maxHp);
    updateHUD();
  }
  selectOpen=false;nicknameOpen=false;previewDrag=null;
  restoreWorldAfterSelect();
  $("charSelect").classList.remove("open");
  $("nickOverlay").classList.remove("open");
  if(!G.playing){
    $("card").style.display="flex";
    refreshCardButtons();
  }
  updateNameTag();
}
function openNickname(){
  exitMouseLock();
  var def=CHARACTERS[selectIdx];
  $("nickAvatar").textContent=def.icon;
  $("nickAvatar").style.background="linear-gradient(145deg,"+def.accent+","+def.accent2+")";
  $("nickCharName").textContent=def.name+"・"+def.species;
  $("nickCharStory").textContent=def.desc.split("。")[0]+"。";
  var input=$("nickInput");
  input.value=selectMode==="change"?sanitizeNickname(G.nickname):pendingNickname;
  updateNickCount();
  nicknameOpen=true;keys={};
  $("nickOverlay").classList.add("open");
  setTimeout(function(){
    try{input.focus({preventScroll:true});input.select();}
    catch(e){input.focus();}
  },60);
}
function closeNickname(){
  nicknameOpen=false;
  var a=document.activeElement;
  if(a&&a.blur)a.blur();
  $("nickOverlay").classList.remove("open");
}
function updateNickCount(){
  var v=$("nickInput").value;
  if(v.length>8){v=v.slice(0,8);$("nickInput").value=v;}
  $("nickCount").textContent=v.length+" / 8";
}
function confirmNickname(){
  var def=CHARACTERS[selectIdx];
  var nick=sanitizeNickname($("nickInput").value);
  pendingNickname=nick==="冒險者"?"":nick;
  var mode=selectMode;
  closeNickname();
  selectOpen=false;
  restoreWorldAfterSelect();
  $("charSelect").classList.remove("open");
  if(mode==="restart"){
    clearSave();resetGame();          /* 確認後才真的清存檔重來 */
  }
  if(mode==="change"){
    applyCharacter(def.id,true);      /* 保留進度與血量比例 */
  }else{
    applyCharacter(def.id,false);
    G.hp=G.maxHp;G.stamina=100;
  }
  G.nickname=nick;
  updateCharacterLabels();
  saveArmed=true;saveGame();
  startGame();
  toast("歡迎，"+nick+"！夥伴是"+def.name+"・"+def.species);
}
function bindCharacterSelect(){
  if(selectBound)return;
  selectBound=true;
  $("charPrev").addEventListener("click",function(){switchCharacterTo(selectIdx-1);});
  $("charNext").addEventListener("click",function(){switchCharacterTo(selectIdx+1);});
  $("charBack").addEventListener("click",function(){audio();SFX.equip();closeCharacterSelect(true);});
  $("charConfirm").addEventListener("click",function(){audio();SFX.equip();openNickname();});
  $("charRail").addEventListener("click",function(e){
    var btn=e.target.closest?e.target.closest(".charChoice"):null;
    if(btn)switchCharacterTo(parseInt(btn.dataset.idx,10)||0);
  });
  $("charRail").addEventListener("wheel",function(e){
    if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){
      e.preventDefault();$("charRail").scrollLeft+=e.deltaY;
    }
  },{passive:false});
  /* 拖曳預覽區旋轉角色（按鈕／資訊卡／底部列表不觸發） */
  var overlay=$("charSelect");
  overlay.addEventListener("pointerdown",function(e){
    if(e.target.closest&&e.target.closest("button,#charInfo,#charRailWrap"))return;
    previewDrag={id:e.pointerId,x:e.clientX,y:e.clientY};
    try{overlay.setPointerCapture(e.pointerId);}catch(err){}
  });
  overlay.addEventListener("pointermove",function(e){
    if(!previewDrag||e.pointerId!==previewDrag.id)return;
    var d=stageDelta(e.clientX-previewDrag.x,e.clientY-previewDrag.y);
    previewYaw+=d.x*0.012;
    previewDrag.x=e.clientX;previewDrag.y=e.clientY;
  });
  function endDrag(e){
    if(previewDrag&&e.pointerId===previewDrag.id){previewDrag=null;previewIdle=0;}
  }
  overlay.addEventListener("pointerup",endDrag);
  overlay.addEventListener("pointercancel",endDrag);
  $("nickInput").addEventListener("input",updateNickCount);
  $("nickBack").addEventListener("click",function(){audio();SFX.equip();closeNickname();});
  $("nickCard").addEventListener("submit",function(e){
    e.preventDefault();audio();confirmNickname();
  });
  $("nickOverlay").addEventListener("pointerdown",function(e){
    e.stopPropagation();
    if(e.target===$("nickOverlay"))closeNickname();
  });
}
function startButtonAction(){
  if(!warmDone)return;
  audio();
  if(readSave())startGame();          /* 繼續冒險：存檔角色＋暱稱直接進 */
  else openCharacterSelect("new");    /* 開始冒險：先選角 */
}

/* ================= 存檔系統（localStorage 自動存檔） =================
   存：等級/經驗/生命/金幣/星石/藥水/材料/裝備與武器養成/委託/
   已開寶箱/已收集星輝/位置/怪物強度。觸發：升級、購物、養成、
   開寶箱、完成委託、切換難度、每 5 秒定期、離開頁面。
   saveArmed 防止開始畫面（尚未開始）把存檔覆寫成初始狀態：
   有存檔並已載入、或已開始遊戲後才允許寫入。 */
var SAVE_KEY="windPlainsSave",SAVE_VERSION=1,saveArmed=false;
function num(v,d){return (typeof v==="number"&&isFinite(v))?v:d;}
function collectSave(){
  return {v:SAVE_VERSION,ts:Date.now(),
    charId:G.charId,nickname:sanitizeNickname(G.nickname),
    level:G.level,xp:G.xp,xpNeed:G.xpNeed,atk:G.atk,hp:Math.round(G.hp),
    energy:Math.round(G.energy),coins:G.coins,gems:G.gems,kills:G.kills,
    stars:G.stars,wave:G.wave,
    questIdx:G.questIdx,questCount:G.questCount,golemDown:G.golemDown,
    zonesVisited:G.zonesVisited,
    px:Math.round(G.px*10)/10,pz:Math.round(G.pz*10)/10,face:G.face,
    diffIdx:diffIdx,mouseLock:mouseLockEnabled,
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
    var s=JSON.parse(raw);
    if(!s||s.v!==SAVE_VERSION)return null;
    return s;
  }catch(e){return null;}
}
function clearSave(){
  try{localStorage.removeItem(SAVE_KEY);}catch(e){}
}
function applySave(s){
  var tpl=testInventory(),si=s.inv||{};
  INV=tpl;
  if(si.owned&&typeof si.owned==="object")INV.owned=si.owned;
  if(si.equip){
    INV.equip.weapon=itemById(si.equip.weapon)?si.equip.weapon:"w_dual";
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
  G.charId=charById(s.charId).id;      /* 舊存檔無角色資料 → 預設貓咪蒼嵐 */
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
    $("cardDesc").textContent=nick+"・"+def.name+"（"+def.species+"）的開放世界冒險";
  }else{
    $("startBtn").textContent="開始冒險";
    $("changeCharBtn").style.display="none";
    $("newGameBtn").style.display="none";
    $("saveHint").style.display="none";
    $("cardDesc").textContent="選擇動物夥伴，展開開放世界冒險";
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
  toast("委託："+QUESTS[G.questIdx].text);
  updateHUD();updateQuest();
  setTimeout(function(){
    if(G.playing&&!anyMenuOpen())toast("🧪 測試期：全裝備開放＋戰技大招無CD無消耗，自由換武器連放比較！");
  },3400);
}
/* 死亡不再整場重置：倒下後直接在風之神像復活，
   生命全滿、等級／裝備／委託等進度全部保留。 */
function gameOver(){
  if(G.over)return;
  G.over=true;G.hp=0;updateHUD();
  /* 倒下時大招／終結構裝全部淡出回收，不留在原地 */
  if(ultState){clearUltConstructs(ultState);ultState=null;}
  clearFinisher();
  fireLight.intensity=0;$("ultFlash").style.opacity="0";
  SFX.die();
  burst(new THREE.Vector3(G.px,G.py+1.4,G.pz),0xffffff,50,4,1.2,0.4,5);
  hero.group.rotation.x=-Math.PI/2.3;
  toast(sanitizeNickname(G.nickname)+"倒下了……風之神像的光芒包覆了你");
  setTimeout(reviveAtStatue,1300);
}
function reviveAtStatue(){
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
  G.charId="cat";G.nickname="冒險者";
  hero.setCharacterVisual(charById("cat"));updateCharacterLabels();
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
  hero.glider.visible=false;hero.group.rotation.x=0;hero.group.visible=true;
  starSeq=0;   /* 星輝重新編號，與新存檔一致 */
  placeWorldItems();
  spawnInitial();
  updateHUD();updateQuest();
}
$("startBtn").addEventListener("click",startButtonAction);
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

/* ================= 進場預熱（消除剛進遊戲的卡頓） =================
   診斷：卡頓來自首次建立資源的尖峰——數十種材質 shader 首次編譯、
   4096 陰影貼圖首次渲染、Canvas 貼圖首次上傳、25 塊草叢首次填充、
   特效粒子池首次建立，全擠在進場頭幾秒；跑一陣子建完就不卡了。
   解法：開始畫面期間把這些工作拆成小步、每幀用約 7ms 分批做完，
   進度條顯示在開始按鈕下方，完成才開放按鈕。 */
var warmQueue=[],warmIdx=0,warmDone=false,warmStartT=0,warmTimer=null;
function warmStep(label,run){warmQueue.push({label:label,run:run});}
function initWarmup(){
  warmStartT=performance.now();
  /* 不只靠 rAF：分頁節流時計時器也能推進預熱，且 7 秒必定放行 */
  warmTimer=setInterval(runWarmup,120);
  setTimeout(finishWarmup,4500);
  /* 無 GPU 的軟體渲染環境編譯全部 shader 會反而更卡：只做輕量步驟。
     真實桌機/手機 GPU 走完整預熱。 */
  if(window.__softwareGL){
    warmStep("繪製地圖",function(){drawMinimap();return true;});
    return;
  }
  ["startBtn","changeCharBtn","newGameBtn"].forEach(function(id){
    var b=$(id);if(b)b.disabled=true;
  });
  /* 草叢：先排入全部 25 塊，再分步填充 */
  if(typeof updateGrassChunks==="function")updateGrassChunks(G.px,G.pz,true,0);
  for(var gi=0;gi<9;gi++)(function(){
    warmStep("鋪設草地",function(){
      updateGrassChunks(G.px,G.pz,false,3);
      return true;
    });
  })();
  /* 貼圖上傳：收集場景裡所有 Canvas 貼圖分批 initTexture */
  var texSet=[];
  scene.traverse(function(o){
    var mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
    mats.forEach(function(m){
      if(m.map&&texSet.indexOf(m.map)<0)texSet.push(m.map);
    });
  });
  for(var ti=0;ti<texSet.length;ti+=8)(function(slice){
    warmStep("載入貼圖",function(){
      slice.forEach(function(t){
        try{renderer.initTexture(t);}catch(e){}
      });
      return true;
    });
  })(texSet.slice(ti,ti+8));
  /* 特效粒子池與招牌特效程式預建（地下施放，玩家看不到） */
  warmStep("準備特效",function(){
    var under=new THREE.Vector3(G.px,-60,G.pz);
    for(var bi=0;bi<28;bi++)burst(under,0xffffff,4,1,0.05,0.3,1);
    ringFx(under,0xffffff,2,0.05,-60);
    slashArc(under,0,0xffffff,1,0.5,1,0.05);
    ["fire","wind","ice","thunder","light","water","grass","rock"].forEach(function(el){
      groundSig(el,G.px,-60,3,0.05);
    });
    tornadoFx(under,false,"wind",0.05);
    return true;
  });
  warmStep("繪製地圖",function(){drawMinimap();return true;});
}
function runWarmup(){
  if(warmDone)return;
  /* 安全上限：預熱再慢也不擋玩家超過 7 秒 */
  if(performance.now()-warmStartT>4500){finishWarmup();return;}
  var t0=performance.now();
  while(warmIdx<warmQueue.length&&performance.now()-t0<7){
    var step=warmQueue[warmIdx];
    var done=true;
    try{done=step.run()!==false;}catch(e){done=true;}
    if(done)warmIdx++;
    else break;   /* 非同步步驟（shader 編譯）等它完成 */
  }
  var pct=warmQueue.length?Math.round(warmIdx/warmQueue.length*100):100;
  var fill=$("warmFill"),txt=$("warmText");
  if(fill)fill.style.width=pct+"%";
  if(txt&&warmIdx<warmQueue.length)
    txt.textContent="正在準備世界… "+warmQueue[warmIdx].label+" "+pct+"%";
  if(warmIdx>=warmQueue.length)finishWarmup();
}
function finishWarmup(){
  if(warmDone)return;
  warmDone=true;
  if(warmTimer){clearInterval(warmTimer);warmTimer=null;}
  ["startBtn","changeCharBtn","newGameBtn"].forEach(function(id){
    var b=$(id);if(b)b.disabled=false;
  });
  var fill=$("warmFill"),txt=$("warmText"),wrap=$("warmWrap");
  if(fill)fill.style.width="100%";
  if(txt)txt.textContent="世界準備完成 ✓";
  if(wrap)setTimeout(function(){wrap.classList.add("done");},700);
}

/* 初始化：先載入存檔（難度要在怪物生成前套用），再生成世界 */
var loadedSave=readSave();
if(loadedSave){applySave(loadedSave);saveArmed=true;}
recalcStats();applyEquipmentVisuals();
spawnInitial();
applyLayout();
updateCharacterLabels();updateHUD();updateQuest();drawMinimap();refreshCardButtons();
initWarmup();
requestAnimationFrame(loop);
