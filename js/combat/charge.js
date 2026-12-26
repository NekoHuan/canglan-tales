/* 《蒼嵐物語》js/combat/charge.js — 蓄力攻擊/終結段（由 js/combat.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 蓄力攻擊（八把武器專屬）＋按住連招 =================
   桌機：左鍵按住＝普攻連招自動接段循環；右鍵按住蓄力、放開施放。
   手機：點按攻擊鈕連招；長按攻擊鈕蓄力、放開施放。
   蓄力 0.6 秒一階（×2.6）、1.2 秒滿階（×4.0），未滿一階放開只出
   弱擊（×1.0、狀態 power1、擊退減半）；蓄力消耗體力（依武器種類，
   雙手大劍/大錘按住持續消耗），體力不足或疲勞中不能蓄力，
   連點右鍵無法無限強擊。蓄力時移速降至 38%。畫面不放進度圈與階段文字，玩家看角色狀態：
   武器發光與匯聚粒子隨蓄力變亮變密，滿階武器明顯閃光一下。 */
var chargeState={active:false,t:0,tier:0,full:false,source:null,fxT:0,flash:0,paid:0,heavy:false};
var _chargeKnockMul=1,_staminaToastT=0;
var chargeFlashT=0;   /* 滿階釋放閃光計時（借用 ultFlash 覆蓋層淡出） */
/* 戰鬥共用光源：蓄力/戰技/大招同時只亮一招，共用同一盞
   （windLight/fireLight 為別名），少兩盞點光源的 shader 成本 */
var chargeLight=new THREE.PointLight(0xffffff,0,34,1.6);
scene.add(chargeLight);
var holdAttack={active:false,source:null,pendingSince:0,pendingMoved:0};
var btnPress=null;
function canCharge(){
  return G.playing&&!G.over&&G.ultAnim<=0&&!skillState&&!anyMenuOpen();
}
function startCharge(source,alreadyHeld){
  if(chargeState.active||!canCharge())return false;
  var w=curWeapon(),wtype=w?w.wtype:"daggers";
  var heavy=isHeavyCharge(wtype);
  var cost=heavy?CFG.stamina.heavyMin:chargeStaminaCost(wtype);
  if(G.staminaExhausted||G.stamina<cost){
    if(G.time-_staminaToastT>1.6){_staminaToastT=G.time;toast("體力不足");}
    return false;
  }
  chargeState.heavy=heavy;chargeState.paid=0;
  if(!heavy){spendStamina(cost);chargeState.paid=cost;updateHUD();}
  chargeState.active=true;chargeState.t=alreadyHeld||0;
  chargeState.tier=0;chargeState.full=false;chargeState.source=source;
  chargeState.fxT=0;chargeState.flash=0;
  holdAttack.active=false;holdAttack.pendingSince=0;
  resetCombo();
  return true;
}
function cancelCharge(){
  if(chargeState.paid){ /* 中斷蓄力退還已付體力（重武器持續消耗不退） */
    G.stamina=Math.min(CFG.stamina.max,G.stamina+chargeState.paid);
    chargeState.paid=0;updateHUD();
  }
  chargeState.active=false;chargeState.t=0;chargeState.tier=0;chargeState.flash=0;
  chargeLight.intensity=0;
  setGlow(idleGlowColor,idleGlowIntensity());hero._glow="idle";
}
function releaseCharge(){
  if(!chargeState.active)return;
  var tier=chargeState.tier;
  chargeState.paid=0; /* 已施放，體力不退 */
  cancelCharge();
  doChargeAttack(tier);
}
function updateCharge(dt){
  if(chargeFlashT>0){
    chargeFlashT=Math.max(0,chargeFlashT-dt);
    if(!ultState&&!finisherState)
      $("ultFlash").style.opacity=String(reduced?chargeFlashT*0.8:chargeFlashT*1.9);
  }
  /* 左鍵/J 按住超過 0.16 秒且沒拖曳轉視角 → 開始自動連招 */
  if(holdAttack.pendingSince&&!holdAttack.active){
    if(performance.now()-holdAttack.pendingSince>160&&holdAttack.pendingMoved<10){
      holdAttack.active=true;holdAttack.pendingSince=0;
      doAttack();
    }else if(holdAttack.pendingMoved>=10)holdAttack.pendingSince=0;
  }
  if(holdAttack.active&&G.playing&&!anyMenuOpen()&&G.atkCd<=0&&G.ultAnim<=0&&!skillState)
    doAttack();
  /* 手機長按攻擊鈕 0.28 秒 → 進入蓄力（蓄力時間從按下起算） */
  if(btnPress&&!btnPress.charging&&performance.now()-btnPress.t>280){
    if(startCharge("touch",(performance.now()-btnPress.t)/1000))btnPress.charging=true;
    else btnPress=null;
  }
  if(!chargeState.active)return;
  if(!canCharge()){cancelCharge();return;}
  chargeState.t+=dt;
  if(chargeState.heavy){ /* 雙手大劍/大錘：按住持續消耗，耗盡自動放出 */
    drainStamina(CFG.stamina.heavyDrain*dt);updateHUD();
    if(G.stamina<=0){releaseCharge();return;}
  }
  var tier=chargeState.t>=1.2?2:(chargeState.t>=0.6?1:0);
  var elem=weaponElem(),dmgElem=elem;
  if(tier>chargeState.tier){
    chargeState.tier=tier;
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),ELEM[dmgElem].color,0.9+tier*0.3,0.4,G.py+0.18);
    SFX.pickup();
  }
  if(tier>=2&&!chargeState.full){
    chargeState.full=true;
    chargeState.flash=1;   /* 滿階：武器明顯閃光一下，之後維持最亮並輕微脈動 */
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),0xffe9a8,1.4,0.55,G.py+0.2);
    haloFx(G.px,G.py+0.9,G.pz,0,0xffe9a8,0.75,0.6,true);
    elemBurst(new THREE.Vector3(G.px,G.py+1.3,G.pz),dmgElem,36,3,0.6,0.42,3.4);
    SFX.levelup();
  }
  /* 角色狀態即提示：蓄越久武器越亮、光源越強、粒子越密越大顆 */
  var chK=clamp(chargeState.t/1.2,0,1);
  chargeState.flash=Math.max(0,chargeState.flash-dt*3.2);
  var pulse=chargeState.full?0.35+Math.sin(G.time*14)*0.3:Math.sin(G.time*9)*0.12*chK;
  var gm=heroGlowMat();
  if(gm.emissive)gm.emissive.setHex(chargeState.flash>0.55?0xffe9a8:ELEM[dmgElem].color);
  gm.emissiveIntensity=idleGlowIntensity()+0.45+chK*2.3+pulse+chargeState.flash*2.6;
  hero._glow="charge";
  chargeLight.color.setHex(chargeState.flash>0.55?0xffe9a8:ELEM[dmgElem].color);
  chargeLight.position.set(G.px,G.py+1.25,G.pz);
  chargeLight.intensity=0.35+chK*1.9+pulse*0.7+chargeState.flash*2.4;
  chargeState.fxT-=dt;
  if(chargeState.fxT<=0){
    chargeState.fxT=0.16;
    /* 腳邊小光環低調保留，隨蓄力略放大 */
    haloFx(G.px,G.py+0.22,G.pz,0,ELEM[dmgElem].color,0.5+chK*0.35,0.34,true);
    chargeGatherFx(dmgElem,chK);   /* 向心匯聚粒子，蓄越久越密 */
  }
  if(Math.random()<dt*(30+chK*95)){
    var a=rand(0,TAU),r=rand(0.3,0.6);
    elemBurst(new THREE.Vector3(G.px+Math.cos(a)*r,G.py+rand(0.15,0.85),G.pz+Math.sin(a)*r),
      dmgElem,2,0.35,0.55,0.32+chK*0.26,2.6+chK*1.6);
  }
}
function chargeHit(e,mult,elem,knock,power){
  var crit=Math.random()<critChance(CFG.combat.critRateCharge);
  damageEnemy(e,totalAtk()*mult*rand(CFG.combat.dmgRandCharge[0],CFG.combat.dmgRandCharge[1])*(crit?CFG.combat.critMul:1),crit,knock*_chargeKnockMul,G.face,elem);
  if(crit)SFX.crit();
  if(!e.dead)applyStatus(e,elem,power,"charge");
  return true;
}
function chargeArc(range,arc,mult,elem,knock,power){
  var hit=false;
  enemies.forEach(function(e){
    if(e.dead)return;
    var dx=e.x-G.px,dz=e.z-G.pz,d=Math.hypot(dx,dz);
    if(d>range+e.def.radius*e.scale)return;
    var diff=Math.abs(((Math.atan2(dx,dz)-G.face)%TAU+TAU*1.5)%TAU-Math.PI);
    if(diff>arc&&d>1.4)return;
    hit=chargeHit(e,mult,elem,knock,power)||hit;
  });
  return hit;
}
function chargeLine(len,width,mult,elem,knock,power){
  var fx=Math.sin(G.face),fz=Math.cos(G.face),hit=false;
  enemies.forEach(function(e){
    if(e.dead)return;
    var dx=e.x-G.px,dz=e.z-G.pz;
    var along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
    if(along<-0.5||along>len||side>width+e.def.radius*e.scale)return;
    hit=chargeHit(e,mult,elem,knock,power)||hit;
  });
  return hit;
}
function chargeCircle(cx,cz,r,mult,elem,knock,power){
  var hit=false;
  enemies.forEach(function(e){
    if(e.dead)return;
    if(Math.hypot(e.x-cx,e.z-cz)>r+e.def.radius*e.scale)return;
    hit=chargeHit(e,mult,elem,knock,power)||hit;
  });
  return hit;
}
function doChargeAttack(tier){
  if(!canCharge())return;
  var elem=weaponElem(),dmgElem=elem;
  var mult=[1.0,2.6,4.0][tier],power=tier>=2?3:(tier===1?2:1);
  _chargeKnockMul=tier===0?0.45:1; /* 輕點弱擊擊退/削霸體大幅降低 */
  var ranged=elem==="water"||elem==="grass";
  var target=nearestEnemy(ranged?20:12);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  var fx=Math.sin(G.face),fz=Math.cos(G.face),px2=-fz,pz2=fx;
  var center=new THREE.Vector3(G.px,G.py+1.2,G.pz);
  var front=new THREE.Vector3(G.px+fx*2.2,G.py+1.2,G.pz+fz*2.2);
  var P=new THREE.Vector3(G.px,G.py,G.pz);
  /* 兩階特效明顯拉開：一階較小較快（粒子約半、尺寸八成、存活短），
     滿階更大更華麗（粒子近兩倍、尺寸放大、衝擊波＋震屏＋拖尾＋亮色）。
     傷害倍率 [1.0,2.6,4.0]：未蓄階只是弱擊。 */
  var full=tier>=2;
  var fxN=function(n){return Math.max(4,Math.round(n*(full?1.9:tier===1?0.55:0.38)));};
  var fxS=full?1.38:(tier===1?0.8:0.68);          /* 尺寸倍率 */
  var fxD=full?1.4:(tier===1?0.78:0.7);           /* 存活時間倍率：一階更快消失 */
  var fxCol=full?ELEM[dmgElem].light:ELEM[dmgElem].color;   /* 滿階顏色更亮 */
  /* 單發強力攻擊：終結段姿勢＋短暫後搖，不接連招（一階出招更快） */
  var combo=curCombo();
  G.combo=combo.length-1;G.comboNext=-1;
  G.atkDur=full?0.74:0.5;G.atkAnim=G.atkDur;G.atkCd=full?0.78:0.54;
  G.comboWindow=0.9;G.comboT=0.9;
  atkBlendState={t:0.1,dur:0.1,pose:capturePose()};
  recoverState=null;
  /* 放開瞬間武器帶著蓄滿的亮光揮出，收招後由 idle 發光接回 */
  setGlow(full?0xffe9a8:ELEM[dmgElem].color,full?4.4:tier===1?2.2:1.6);
  hero._glow="chargeAtk";
  swingSfx(dmgElem,2);
  var hit=false,i,a;
  switch(elem){
    case "wind": /* 交叉突進斬：雙劍交叉衝過敵陣 */
      addImpulse(fx*(7+tier*1.5),fz*(7+tier*1.5));
      slashArc(P,G.face,full?0x99f6e4:0x2dd4bf,1.35*fxS,0.85,1,0.3*fxD,0.5,1.9*fxS);
      slashArc(P,G.face,0xecfdf5,1.35*fxS,-0.85,-1,0.3*fxD,0.5,1.9*fxS);
      if(full){slashArc(P,G.face,0xffffff,1.7,0,1,0.42,0.55,2.2);
        helixFx(G.px,G.py+0.05,G.pz,"wind",2.3,4.4,1.0,3.2);}
      for(i=full?-4:-1;i<=(full?4:1);i++)streakFx(G.px,G.py+1.25+Math.abs(i)*0.18,G.pz,G.face+i*0.15,
        i%2?0x5eead4:0xecfdf5,full?30:26,4.6*fxS,0.42*fxD);
      tornadoFx(new THREE.Vector3(G.px+fx*2.4,0,G.pz+fz*2.4),full,"wind",1.1*fxD);
      if(full)tornadoFx(new THREE.Vector3(G.px-fx*1.6,0,G.pz-fz*1.6),false,"wind",0.9);
      elemBurst(front,"wind",fxN(34),3.6*fxS,0.7*fxD,0.44*fxS,4);
      if(!reduced){dashGhost(0x2dd4bf);if(full)dashGhost(0x99f6e4);}
      hit=chargeArc(4.6+tier*0.7,1.5,mult,"wind",9,power);
      break;
    case "fire": /* 跳劈熔岩衝擊 */
      addImpulse(fx*6.5,fz*6.5);
      if(G.grounded){G.vy=full?7.4:5.6;G.grounded=false;}
      flameWaveFx(G.px+fx*2.4,G.pz+fz*2.4,G.face,(3.6+tier)*fxS,4.6*fxS,0.72*fxD);
      if(full){flameWaveFx(G.px+fx*1.4,G.pz+fz*1.4,G.face-0.5,4.6,5.2,0.85);
        flameWaveFx(G.px+fx*1.4,G.pz+fz*1.4,G.face+0.5,4.6,5.2,0.85);}
      groundSig("fire",G.px+fx*3.2,G.pz+fz*3.2,(4.2+tier*0.8)*fxS,1.4*fxD);
      for(i=0;i<(full?9:3);i++){a=G.face+(i-(full?4:1))*0.42;
        elemPillar(G.px+Math.sin(a)*4.2*fxS,G.pz+Math.cos(a)*4.2*fxS,
          rand(3.4,5.4)*fxS,0.95*fxS,1.0*fxD,"fire");}
      elemBurst(front,"fire",fxN(64),4.4*fxS,0.8*fxD,0.48*fxS,6*fxS);
      SFX.slam();if(!reduced)G.shake=Math.max(G.shake,full?0.62:0.3);
      hit=chargeCircle(G.px+fx*3.2,G.pz+fz*3.2,4.3+tier*0.8,mult,"fire",13,power);
      break;
    case "ice": /* 貫穿突刺凍結直線 */
      addImpulse(fx*6,fz*6);
      streakFx(G.px,G.py+1.35,G.pz,G.face,0xe0f2fe,full?32:26,6.5*fxS,0.5*fxD);
      if(full)for(i=-2;i<=2;i++)streakFx(G.px,G.py+1.1+Math.abs(i)*0.22,G.pz,
        G.face+i*0.1,i%2?0x7dd3fc:0xffffff,30,5.6,0.55);
      snowflakeFx(G.px+fx*5.2,G.py+1.45,G.pz+fz*5.2,G.face,1.35*fxS,1.0*fxD);
      if(full)snowflakeFx(G.px+fx*2.6,G.py+1.9,G.pz+fz*2.6,G.face+0.7,1.5,1.15);
      for(i=1;i<=(full?8:3);i++)elemPillar(G.px+fx*i*1.9,G.pz+fz*i*1.9,
        (3.2+i*0.55)*fxS,0.75*fxS,1.0*fxD,"ice");
      groundSig("ice",G.px+fx*4.6,G.pz+fz*4.6,3.6*fxS,1.3*fxD);
      elemBurst(front,"ice",fxN(46),3.6*fxS,0.75*fxD,0.44*fxS,3.6*fxS);
      if(!reduced){dashGhost(0x7dd3fc);if(full)dashGhost(0xe0f2fe);}
      hit=chargeLine(10.5+tier*1.6,1.7,mult,"ice",8,power);
      break;
    case "thunder": /* 雷暴收刀斬：原地收刀蓄電→前方扇形雷暴（不位移） */
      G.vx*=0.2;G.vz*=0.2;
      slashArc(P,G.face,full?0xfde047:0xfacc15,1.8*fxS,0.35,1,0.32*fxD,0.85,1.9*fxS);
      if(full)slashArc(P,G.face,0xa855f7,2.05,-0.35,-1,0.42,0.9,2.1);
      for(i=full?-4:-2;i<=(full?4:2);i++){
        a=G.face+i*(full?0.3:0.36);
        var tx2=G.px+Math.sin(a)*(full?7.6:5.4),tz2=G.pz+Math.cos(a)*(full?7.6:5.4);
        zigzagFx(new THREE.Vector3(G.px,G.py+1.35,G.pz),
          new THREE.Vector3(tx2,groundH(tx2,tz2)+1.0,tz2),
          i%2?0xa855f7:0xffffff,0.65*fxS,0.42*fxD);
        lightningFx(new THREE.Vector3(tx2,groundH(tx2,tz2)+8.5,tz2),
          new THREE.Vector3(tx2,groundH(tx2,tz2)+0.4,tz2),i%2?0xffffff:0xfde047);
      }
      if(full)for(i=0;i<6;i++){a=i/6*TAU+0.3;
        lightningFx(new THREE.Vector3(G.px+Math.cos(a)*3.8,G.py+8.5,G.pz+Math.sin(a)*3.8),
          new THREE.Vector3(G.px+Math.cos(a)*3.8,G.py+0.4,G.pz+Math.sin(a)*3.8),0xfde047);}
      groundSig("thunder",G.px+fx*(full?4.4:3.2),G.pz+fz*(full?4.4:3.2),(full?5.6:4.0)*fxS,1.15*fxD);
      elemBurst(front,"thunder",fxN(56),4.6*fxS,0.62*fxD,0.44*fxS,3.8*fxS);
      SFX.zap();
      hit=chargeArc(full?8.6:6.2,full?1.2:0.85,mult,"thunder",10,power);
      break;
    case "water": /* 巨型水泡爆裂：一階小泡快飛、滿階巨泡＋雙環＋水柱 */
      haloFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,full?0xbfdbfe:0x93c5fd,3.0*fxS,0.55*fxD);
      if(full){haloFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,0x67e8f9,4.4,0.8);
        helixFx(G.px,G.py+0.05,G.pz,"water",2.4,4.6,1.0,2.8);}
      firePlayerProjectile("bubble",G.face,{speed:full?17:23,vy:1.6,big:true,
        scale:full?2.1:0.85,fxScale:fxS,
        splash:4.6+tier*1.1,life:2.2,dmg:totalAtk()*mult,knock:12*_chargeKnockMul,elem:"water",
        power:power,homing:target});
      elemBurst(front,"water",fxN(44),3.4*fxS,0.7*fxD,0.46*fxS,4*fxS);
      hit=true;
      break;
    case "grass": /* 貫穿蓄力箭：一階細箭快射、滿階巨箭＋藤蔓拖尾 */
      haloFx(G.px+fx*1.3,G.py+1.4,G.pz+fz*1.3,G.face,full?0xbbf7d0:0x4ade80,2.7*fxS,0.55*fxD);
      if(full)haloFx(G.px+fx*1.3,G.py+1.4,G.pz+fz*1.3,G.face,0x86efac,4.0,0.8);
      firePlayerProjectile("arrow",G.face,{speed:full?40:52,vy:0.15,big:true,pierce:true,
        scale:full?2.6:1.05,fxScale:fxS,
        life:1.5,dmg:totalAtk()*mult,knock:9*_chargeKnockMul,elem:"grass",power:power});
      streakFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,0x86efac,30,4.6*fxS,0.45*fxD);
      if(full)for(i=-2;i<=2;i++)streakFx(G.px+fx*1.2,G.py+1.4+Math.abs(i)*0.2,G.pz+fz*1.2,
        G.face+i*0.09,i%2?0x4ade80:0xbbf7d0,34,5.4,0.6);
      elemBurst(front,"grass",fxN(34),3*fxS,0.6*fxD,0.42*fxS,3*fxS);
      hit=true;
      break;
    case "rock": /* 裂地推進：向前直線裂地，岩晶簇逐排推進（一階短、滿階長） */
      G.vx*=0.25;G.vz*=0.25;
      var rows=full?7:4;
      crackLinesFx("rock",G.px,G.pz,G.face,full?13.5:8.5,1.5*fxD,0.85);
      for(i=1;i<=rows;i++){
        (function(row){
          fxAfter(row*0.055,function(){
            var rx=G.px+fx*row*1.85,rz=G.pz+fz*row*1.85;
            elemPillar(rx,rz,(3.2+row*0.5)*fxS,0.95*fxS,1.05*fxD,"rock");
            elemPillar(rx+px2*1.5,rz+pz2*1.5,rand(2.2,3.4)*fxS,0.7*fxS,0.95*fxD,"rock");
            elemPillar(rx-px2*1.5,rz-pz2*1.5,rand(2.2,3.4)*fxS,0.7*fxS,0.95*fxD,"rock");
            groundSig("rock",rx,rz,2.6*fxS,1.1*fxD);
          });
        })(i);
      }
      slashArc(P,G.face,full?0xfcd34d:0xd97706,1.6*fxS,1.35,1,0.36*fxD,1.7,0.75);
      elemBurst(front,"rock",fxN(66),4.8*fxS,0.85*fxD,0.5*fxS,5.2*fxS);
      SFX.slam();if(!reduced)G.shake=Math.max(G.shake,full?0.66:0.34);
      hit=chargeLine(full?13.5:8.5,2.0,mult,"rock",15,power);
      break;
    case "light": /* 聖光光束 */
      for(i=1;i<=(full?9:4);i++){
        elemPillar(G.px+fx*i*2.3,G.pz+fz*i*2.3,5.6*fxS,1.15*fxS,1.05*fxD,"light");
        haloFx(G.px+fx*i*2.3,G.py+1.5,G.pz+fz*i*2.3,G.face,full?0xfffbeb:0xfde68a,2.4*fxS,0.7*fxD);
      }
      streakFx(G.px,G.py+1.5,G.pz,G.face,0xfffbeb,full?36:30,7.5*fxS,0.55*fxD);
      if(full)for(i=-2;i<=2;i++)streakFx(G.px,G.py+1.5+Math.abs(i)*0.24,G.pz,
        G.face+i*0.08,i%2?0xfde68a:0xffffff,34,6.8,0.65);
      featherFx(G.px+fx*3,G.py+3.4,G.pz+fz*3,fxN(14),2.4*fxS);
      groundSig("light",G.px+fx*6,G.pz+fz*6,4.6*fxS,1.4*fxD);
      elemBurst(front,"light",fxN(58),4*fxS,0.8*fxD,0.46*fxS,5*fxS);
      hit=chargeLine(15+tier*2,2.1,mult,"light",10,power);
      break;
  }
  /* 共通收尾層：滿階雙衝擊波＋地面印記＋放射拖尾＋震屏＋閃光；
     一階只有一圈小衝擊波，俐落收招 */
  if(full){
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),fxCol,7.6,0.85,G.py+0.22);
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),0xffe9a8,5.2,0.65,G.py+0.3);
    haloFx(G.px,G.py+1.3,G.pz,0,fxCol,3.4,0.8,true);
    groundSig(dmgElem,G.px,G.pz,6.4,1.7);
    for(i=0;i<14;i++)streakFx(G.px,G.py+0.7+(i%3)*0.55,G.pz,i/14*TAU,
      i%2?fxCol:0xffffff,21,5.2,0.6);
    elemBurst(center,dmgElem,70,5.6,1.0,0.52,6.5);
    if(!reduced){G.shake=Math.max(G.shake,0.55);G.fovKick=Math.max(G.fovKick,7);}
    flashStyle($("ultFlash"),dmgElem);chargeFlashT=0.32;
    SFX.levelup();
  }else{
    ringFx(new THREE.Vector3(G.px,G.py,G.pz),ELEM[dmgElem].color,3.4,0.45,G.py+0.2);
    if(!reduced)G.shake=Math.max(G.shake,0.16);
  }
  if(full)finaleFx(dmgElem,G.px,G.pz,false);   /* 滿階收尾層：雙衝擊波＋法陣＋粒子雨 */
  else castFx(dmgElem,G.px,G.py,G.pz,false);
  if(hit){SFX.hit();if(!reduced&&full){G.hitStop=Math.max(G.hitStop,CFG.combat.hitStopChargeFull);G.fovPunch=Math.max(G.fovPunch||0,CFG.combat.fovPunchFinal);}}
  updateComboHud();
  $("comboHud").classList.add("show");
}

/* 中斷終結段（放大招／死亡／重置）時清掉終結狀態 */
function clearFinisher(){
  finisherState=null;
}
/* 終結段時間軸：躍起蓄勢 → 落地屬性爆發（形狀依武器：火柱／龍捲／
   冰晶環／落雷／聖光柱），第二段範圍傷害 */
function updateFinisher(dt){
  if(!finisherState)return;
  var u=finisherState;u.t+=dt;
  var fe=u.elem||"wind",fec=ELEM[fe];
  var flash=u.t>0.26&&u.t<0.58?Math.sin((u.t-0.26)/0.32*Math.PI)*0.55:0;
  $("ultFlash").style.opacity=String(reduced?flash*0.35:flash);
  if(u.t<0.3&&Math.random()<dt*80){
    var bp=new THREE.Vector3(G.px+rand(-0.7,0.7),G.py+rand(0.4,2.1),G.pz+rand(-0.7,0.7));
    elemBurst(bp,fe,2,0.6,0.45,0.34,1.8);
  }
  if(u.t>=0.3&&!u.boom){
    u.boom=true;
    var fx=Math.sin(u.face),fz=Math.cos(u.face);
    var cx=u.cx!=null?u.cx:G.px+fx*2.0,cz=u.cz!=null?u.cz:G.pz+fz*2.0,cy=groundH(cx,cz);
    var center=new THREE.Vector3(cx,cy+1.0,cz);
    if(fe==="ice")SFX.iceBoom();else if(fe==="thunder")SFX.thunderBoom();
    else if(fe==="light")SFX.lightBoom();else if(fe==="wind")SFX.windBoom();
    else if(fe==="water")SFX.waterBoom();else if(fe==="grass")SFX.grassBoom();
    else if(fe==="rock")SFX.rockBoom();
    else SFX.heavyBoom();
    elemBurst(center,fe,128,6.2,0.95,0.47,6.5);
    groundSig(fe,cx,cz,fe==="light"||fe==="ice"?6.4:5.8,1.7);
    var i,a;
    if(fe==="wind"){
      /* 三道龍捲環繞＋水平風痕齊射 */
      tornadoFx(new THREE.Vector3(cx,0,cz),true,"wind");
      for(i=0;i<3;i++){a=i/3*TAU+0.5;
        tornadoFx(new THREE.Vector3(cx+Math.cos(a)*4.2,0,cz+Math.sin(a)*4.2),false,"wind");}
      helixFx(cx,cy+0.1,cz,"wind",2.6,5.2,1.1,3.2);
      for(i=0;i<10;i++)
        streakFx(cx,cy+1.1+(i%3)*0.5,cz,i/10*TAU,0x99f6e4,18,3.8,0.5);
    }else if(fe==="ice"){
      /* 巨型雪花砸落碎裂成冰錐森林 */
      snowflakeFx(cx,cy+3.1,cz,u.face,2.15,1.25);
      elemPillar(cx,cz,6.2,1.45,1.15,"ice");
      for(i=0;i<9;i++){
        a=i/9*TAU+0.35;
        elemPillar(cx+Math.cos(a)*3.9,cz+Math.sin(a)*3.9,rand(3.2,4.8),0.9,1.05,"ice");
      }
      shardOrbitFx(cx,cy+1.6,cz,"ice",3.4,11,1.2);
    }else if(fe==="thunder"){
      /* 電網全開＋天雷柱群 */
      elemPillar(cx,cz,5.6,1.3,1.0,"thunder");
      for(i=0;i<8;i++){
        a=rand(0,TAU);var lr=rand(1,5.2);
        lightningFx(new THREE.Vector3(cx+Math.cos(a)*lr,cy+8.5,cz+Math.sin(a)*lr),
                    new THREE.Vector3(cx+Math.cos(a)*lr,cy+0.4,cz+Math.sin(a)*lr),0xfde047);
        zigzagFx(new THREE.Vector3(cx,cy+2.6,cz),
                 new THREE.Vector3(cx+Math.cos(a)*lr,cy+0.6,cz+Math.sin(a)*lr),0xa855f7,0.5,0.4);
      }
      shardOrbitFx(cx,cy+1.5,cz,"thunder",3.2,9,1.1);
    }else if(fe==="light"){
      /* 聖環審判：同心環＋光柱＋羽毛雨 */
      haloFx(cx,cy+3.4,cz,0,0xfde68a,2.6,1.25,true);
      haloFx(cx,cy+1.2,cz,0,0xfffbeb,4.6,1.1,true);
      elemPillar(cx,cz,7.2,1.7,1.25,"light");
      for(i=0;i<6;i++){
        a=i/6*TAU+0.3;
        elemPillar(cx+Math.cos(a)*4.0,cz+Math.sin(a)*4.0,rand(4,5.6),1.0,1.1,"light");
      }
      featherFx(cx,cy+5.2,cz,18,3.6);
      healPlayer(G.maxHp*0.08*refineSpecMul("light"),false);
    }else if(fe==="fire"){
      /* 熔岩裂地：火浪牆環＋火柱 */
      for(i=0;i<4;i++)
        flameWaveFx(cx,cz,u.face+i/4*TAU,4.2,4.4,0.85);
      elemPillar(cx,cz,5.6,1.5,1.05,"fire");
      for(i=0;i<6;i++){
        a=u.face+i/6*TAU+0.4;
        elemPillar(cx+Math.sin(a)*3.4,cz+Math.cos(a)*3.4,rand(3,4.4),0.85,0.95,"fire");
      }
    }else if(fe==="water"){
      /* 海嘯水球砸落：水柱環＋波紋擴散＋治癒 */
      haloFx(cx,cy+0.6,cz,0,0x93c5fd,5.6,1.0,true);
      haloFx(cx,cy+1.8,cz,0,0x3b82f6,3.8,0.9,true);
      elemPillar(cx,cz,6.4,1.7,1.1,"water");
      for(i=0;i<8;i++){
        a=i/8*TAU+0.3;
        elemPillar(cx+Math.cos(a)*4.2,cz+Math.sin(a)*4.2,rand(3.4,5),0.9,1.0,"water");
      }
      helixFx(cx,cy+0.05,cz,"water",2.8,5.4,1.1,2.6);
      healPlayer(G.maxHp*0.06*refineSpecMul("water"),false);
    }else if(fe==="grass"){
      /* 萬箭藤雨：箭矢從天而降＋藤蔓柱破土 */
      for(i=0;i<14;i++){
        a=rand(0,TAU);var gr=rand(0.5,5.2);
        streakFx(cx+Math.cos(a)*gr,cy+rand(4.5,6.5),cz+Math.sin(a)*gr,
          a,0x86efac,4,3.4,0.55,2.6);
        elemPillar(cx+Math.cos(a)*gr,cz+Math.sin(a)*gr,rand(2.6,4.2),0.7,0.95,"grass");
      }
      shardOrbitFx(cx,cy+1.6,cz,"grass",3.4,11,1.15);
    }else if(fe==="rock"){
      /* 崩山裂地：巨型岩柱＋裂紋全開＋強震 */
      elemPillar(cx,cz,7.2,2.0,1.2,"rock");
      for(i=0;i<9;i++){
        a=i/9*TAU+0.25;
        elemPillar(cx+Math.cos(a)*4.4,cz+Math.sin(a)*4.4,rand(3.6,5.6),1.0,1.05,"rock");
      }
      ringFx(new THREE.Vector3(cx,cy,cz),0xd97706,7.5,0.9,cy+0.2);
      SFX.rockBoom();
      if(!reduced)G.shake=Math.max(G.shake,0.55);
    }
    if(!reduced){G.shake=Math.max(G.shake,0.38);G.fovKick=Math.max(G.fovKick,6);}
    var radius=fe==="wind"?5.4:(fe==="light"||fe==="water"||fe==="grass"?5.4:(fe==="rock"?5.6:4.8));
    var hitAny=false;
    enemies.forEach(function(e){
      if(e.dead)return;
      var d=Math.hypot(e.x-cx,e.z-cz);
      if(d>radius+e.def.radius*e.scale)return;
      var crit=Math.random()<critChance(CFG.combat.critRateFinisher);
      damageEnemy(e,totalAtk()*1.0*refineMul()*rand(CFG.combat.dmgRandSkill[0],CFG.combat.dmgRandSkill[1])*(crit?CFG.combat.critMul:1),crit,12,
        Math.atan2(e.x-cx,e.z-cz),fe);
      hitAny=true;
      if(!e.dead)applyStatus(e,fe,2,"charge");
    });
    if(hitAny&&!reduced)G.hitStop=Math.max(G.hitStop,CFG.combat.hitStopFinisher);
  }
  if(u.t>=0.62){
    $("ultFlash").style.opacity="0";
    finisherState=null;
  }
}
