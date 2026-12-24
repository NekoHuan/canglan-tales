/* 《蒼嵐物語》js/combat/ult.js — 大招共用/姿勢/鏡頭/起手收尾（由 js/combat.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 大招（每把武器專屬演出，見 ULT_DUR_BY / ULT_SCRIPTS） ================= */
var ULT_DUR=2.35;   /* 舊預設值，實際時長依武器（G.ultDurCur） */
var ultState=null;
var fireLight=chargeLight; /* 共用戰鬥光源，見 charge.js */
function fireMat(color,opacity){
  return new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:opacity==null?0.95:opacity,
    depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
}
/* ================= 大招：每把武器專屬演出 =================
   觸發共通流程（原神式元素爆發感）：短暫慢動作＋鏡頭拉近特寫＋
   大招名稱橫幅（無黑邊），之後鏡頭依武器
   拉遠／環繞／俯瞰／低角度，每把的動作編排、節奏與特效幾何都不同：
   風=穿梭連斬、火=隕石墜地重劈、冰=雪花懸停碎裂、
   雷=收刀靜止→瞬移連斬殘影、水=巨泡包敵＋治癒雨、
   草=向天射箭箭雨＋藤蔓竄出綁怪、岩=砸地石柱陣＋護盾結界、
   光=聖環升空＋光柱逐一審判。 */
function ultSeg(ut,a,b){
  var f=clamp((ut-a)/(b-a),0,1);
  return f*f*(3-2*f);
}
function ultLerpPose(from,to,f){
  hero.armR.rotation.set(lerp(from[0],to[0],f),0,lerp(from[1],to[1],f));
  hero.foreR.rotation.x=lerp(from[2],to[2],f);
  hero.armL.rotation.set(lerp(from[3],to[3],f),0,lerp(from[4],to[4],f));
  hero.foreL.rotation.x=lerp(from[5],to[5],f);
  hero.torso.rotation.x=lerp(from[6],to[6],f);
  hero.torso.rotation.y=lerp(from[7],to[7],f);
  hero.head.rotation.x=lerp(from[8],to[8],f);
  hero.legL.rotation.x=lerp(from[9],to[9],f);
  hero.shinL.rotation.x=lerp(from[10],to[10],f);
  hero.legR.rotation.x=lerp(from[11],to[11],f);
  hero.shinR.rotation.x=lerp(from[12],to[12],f);
}
/* 姿勢表：[armRx,armRz,foreRx, armLx,armLz,foreLx, torsoX,torsoY,headX,
            legLx,shinLx, legRx,shinRx] */
var ULT_POSE={
  idle:[-0.4,-0.3,-0.5, 0.2,0.35,-0.45, 0.08,0,0, 0.05,0.12, -0.05,0.12],
  windCrouch:[0.95,-0.85,-0.25, 0.95,0.85,-0.25, 0.72,0,-0.5, 1.05,1.35, -0.75,0.4],
  windSpin:[-1.55,-1.5,-0.08, -1.55,1.5,-0.08, 0.14,0,-0.28, 0.55,1.15, -0.4,0.85],
  windLand:[-0.75,-1.15,-0.9, -0.75,1.15,-0.9, 0.42,0.3,-0.35, 0.85,1.2, -0.6,0.5],
  fireRaise:[-3.15,-0.28,-0.3, -2.9,0.55,-0.55, -0.36,0.35,-0.48, 0.6,1.0, -0.35,0.55],
  fireSlam:[0.85,-0.5,-0.08, 0.95,0.5,-0.3, 0.78,-0.3,0.32, -0.6,0.4, 0.65,1.0],
  fireStand:[-2.2,-0.55,-1.85, 0.25,0.45,-0.6, -0.1,-0.25,-0.22, 0.3,0.4, -0.3,0.4],
  iceKneel:[-0.35,-0.25,-0.15, -0.9,0.6,-0.7, 0.55,0.2,0.42, 1.25,2.0, -0.85,1.9],
  iceRise:[-2.75,-1.05,-0.14, -2.75,1.05,-0.14, -0.34,0,-0.55, 0.35,0.7, -0.5,1.15],
  iceThrust:[-3.1,-0.18,-0.05, 0.65,0.95,-0.5, -0.28,-0.4,-0.5, 0.7,0.8, -0.65,0.45],
  thunderStill:[0.42,-0.42,-1.05, 0.3,0.5,-0.85, 0.5,0.45,0.38, 0.95,1.3, -0.8,0.45],
  thunderSlash:[-2.35,-1.3,-0.3, 1.1,0.95,-0.8, 0.85,-0.5,-0.55, 1.05,1.3, -0.9,0.3],
  thunderSlash2:[-0.6,-1.45,-0.2, -2.2,1.1,-0.6, 0.7,0.65,-0.5, -0.85,0.4, 1.0,1.25],
  thunderEnd:[0.42,-0.42,-1.05, 0.3,0.5,-0.85, 0.32,0.3,0.3, 0.55,0.8, -0.5,0.5],
  waterFloat:[-2.8,-0.4,-0.65, -2.8,0.4,-0.65, -0.26,0,-0.5, 0.85,1.9, 0.85,1.9],
  waterPush:[-1.85,-0.75,-0.12, -1.85,0.75,-0.12, 0.18,0,-0.32, 0.5,1.25, -0.3,0.9],
  grassAim:[-1.2,-0.72,-2.35, -2.4,0.28,-0.08, -0.34,0.55,-0.58, 1.0,1.7, -0.7,1.6],
  grassRelease:[-0.5,-1.25,-0.35, -2.35,0.3,-0.08, -0.3,0.4,-0.55, 0.7,1.2, -0.55,1.0],
  grassStand:[-0.35,-0.4,-0.5, -0.9,0.35,-0.25, -0.12,0.15,-0.45, 0.25,0.35, -0.25,0.35],
  rockRaise:[-3.18,-0.3,-0.32, -2.95,0.6,-0.6, -0.4,0.3,-0.46, 0.7,1.1, -0.5,0.65],
  rockSlam:[0.95,-0.45,-0.1, 1.0,0.45,-0.35, 0.85,-0.25,0.36, -0.65,0.45, 0.7,1.05],
  rockFlex:[-2.9,-1.15,-0.9, -2.9,1.15,-0.9, -0.32,0,-0.5, 0.45,0.6, -0.45,0.6],
  lightPray:[-0.95,-0.18,-2.2, -0.95,0.18,-2.2, 0.42,0,0.45, 1.2,1.95, -0.8,1.85],
  lightRise:[-3.05,-0.85,-0.12, -3.05,0.85,-0.12, -0.32,0,-0.55, 0.4,0.85, 0.4,0.85]

};
/* 每把大招的角色動作編排（ut=大招進行秒數） */
function ultPose(ut,dur){
  var we=ultState?ultState.welem:weaponElem();
  var P=ULT_POSE;
  hero.skirt.scale.set(1.34,1,1.34);hero.skirtTrim.scale.set(1.34,1.34,1);
  hero.cape.rotation.x=1.15;
  if(we==="wind"){
    /* 低身蓄勢 → 化身旋風在敵群間連續穿梭斬（殘影） → 落回原地交叉雙劍 */
    var dtg=ultState&&ultState.dashTargets?ultState.dashTargets:[];
    if(ut<0.55){ultLerpPose(P.idle,P.windCrouch,ultSeg(ut,0,0.55));
      hero.group.position.y=G.py-ultSeg(ut,0,0.55)*0.22;hero.hips.position.y-=ultSeg(ut,0,0.55)*0.2;}
    else if(ut<1.95&&dtg.length){
      var seg=clamp(Math.floor((ut-0.55)/0.28),0,dtg.length-1);
      var sf=clamp(((ut-0.55)%0.28)/0.28,0,1);
      var from=seg===0?{x:G.px,z:G.pz}:dtg[seg-1];
      var to=dtg[seg];
      var ease=sf<0.5?2*sf*sf:1-Math.pow(-2*sf+2,2)/2;
      hero.group.position.x=lerp(from.x,to.x,ease);
      hero.group.position.z=lerp(from.z,to.z,ease);
      hero.group.position.y=lerp(groundH(from.x,from.z),groundH(to.x,to.z),ease)
        +Math.sin(sf*Math.PI)*0.85;
      hero.group.rotation.y=to.face+(ut-0.55)*7.5;
      ultLerpPose(P.windSpin,P.windSpin,1);
      if(Math.random()<0.8&&!reduced)dashGhost(0x2dd4bf);
    }
    else{var f2=ultSeg(ut,1.95,2.3);ultLerpPose(P.windSpin,P.windLand,f2);
      var last=dtg.length?dtg[dtg.length-1]:{x:G.px,z:G.pz};
      hero.group.position.x=lerp(last.x,G.px,f2);
      hero.group.position.z=lerp(last.z,G.pz,f2);
      hero.group.rotation.y=G.face+(1-f2)*1.4;
      hero.group.position.y=G.py+(1-f2)*0.6;hero.hips.position.y-=Math.sin(f2*Math.PI)*0.16;}
  }else if(we==="fire"){
    /* 雙手舉大劍蓄力 → 跳劈砸地單膝跪 → 扛劍起身 */
    if(ut<0.75){ultLerpPose(P.idle,P.fireRaise,ultSeg(ut,0,0.75));
      hero.group.position.y=G.py+ultSeg(ut,0.45,0.75)*1.15;}
    else if(ut<1.6){ultLerpPose(P.fireRaise,P.fireRaise,1);
      hero.group.position.y=G.py+1.15+Math.sin(clamp((ut-0.75)/0.85,0,1)*Math.PI)*1.5;
      hero.group.rotation.y=G.face+Math.sin((ut-0.75)*3.2)*0.22;}
    else if(ut<1.95){var fs=ultSeg(ut,1.6,1.95);ultLerpPose(P.fireRaise,P.fireSlam,fs*fs);
      hero.group.position.y=G.py+(1-fs*fs)*2.0;hero.hips.position.y-=fs*0.24;}
    else{var fr=ultSeg(ut,2.25,dur);ultLerpPose(P.fireSlam,P.fireStand,fr);
      hero.group.position.y=G.py;hero.hips.position.y-=(1-fr)*0.24;}
  }else if(we==="ice"){
    /* 槍尖點地單膝跪 → 緩緩升起雙臂舒展 → 槍指蒼穹 → 旋身落地 */
    if(ut<0.7){ultLerpPose(P.idle,P.iceKneel,ultSeg(ut,0,0.7));
      hero.hips.position.y-=ultSeg(ut,0,0.7)*0.34;}
    else if(ut<1.7){var fi=ultSeg(ut,0.7,1.7);ultLerpPose(P.iceKneel,P.iceRise,fi);
      hero.group.position.y=G.py+fi*1.7;hero.hips.position.y-=(1-fi)*0.34;
      hero.group.rotation.y=G.face+fi*1.1;}
    else if(ut<2.35){var ft=ultSeg(ut,1.7,2.05);ultLerpPose(P.iceRise,P.iceThrust,ft);
      hero.group.position.y=G.py+1.7+Math.sin(clamp((ut-1.7)/0.65,0,1)*Math.PI)*0.35;}
    else{var fd=ultSeg(ut,2.35,dur);ultLerpPose(P.iceThrust,P.idle,fd);
      hero.group.rotation.y=G.face+1.1+fd*TAU;
      hero.group.position.y=G.py+(1-fd)*1.7;}
  }else if(we==="thunder"){
    /* 收刀入鞘靜止蓄勢 → 瞬移到敵人身側連斬（殘影） → 背對收刀 */
    var targets=ultState&&ultState.slashTargets?ultState.slashTargets:[];
    if(ut<0.65){ultLerpPose(P.idle,P.thunderStill,ultSeg(ut,0,0.4));
      hero.hips.position.y-=0.22;hero.group.position.y=G.py;}
    else if(ut<1.5){
      var idx=Math.min(targets.length-1,Math.floor((ut-0.65)/0.21));
      var tg=targets[Math.max(0,idx)]||{x:G.px,z:G.pz,face:G.face};
      var prevT=idx>0?targets[idx-1]:{x:G.px,z:G.pz};
      var tf=clamp(((ut-0.65)%0.21)/0.21,0,1);
      var te=tf<0.5?2*tf*tf:1-Math.pow(-2*tf+2,2)/2; /* 平滑插值不跳位 */
      hero.group.position.x=lerp(prevT.x,tg.x,te);
      hero.group.position.z=lerp(prevT.z,tg.z,te);
      hero.group.position.y=lerp(groundH(prevT.x,prevT.z),groundH(tg.x,tg.z),te)+0.25;
      hero.group.rotation.y=tg.face;
      ultLerpPose(idx%2?P.thunderSlash2:P.thunderSlash,
                  idx%2?P.thunderSlash:P.thunderSlash2,
                  clamp(((ut-0.65)%0.21)/0.21,0,1));
      hero.hips.position.y-=0.18;
      if(Math.random()<0.75&&!reduced)dashGhost(0xfacc15);
    }else{
      var lastT=targets.length?targets[targets.length-1]:{x:G.px,z:G.pz};
      var rf=ultSeg(ut,1.5,1.85);
      hero.group.position.x=lerp(lastT.x,G.px,rf);
      hero.group.position.z=lerp(lastT.z,G.pz,rf);
      hero.group.position.y=lerp(groundH(lastT.x,lastT.z)+0.25,G.py,rf);
      hero.group.rotation.y=G.face+Math.PI;   /* 背對敵人收刀 */
      ultLerpPose(P.thunderSlash,P.thunderEnd,ultSeg(ut,1.5,1.85));
      hero.hips.position.y-=0.14;
    }
  }else if(we==="water"){
    /* 盤腿浮空雙掌托舉 → 雙掌推出巨泡 → 緩緩降落 */
    if(ut<1.0){var fw=ultSeg(ut,0,1.0);ultLerpPose(P.idle,P.waterFloat,fw);
      hero.group.position.y=G.py+fw*1.55;hero.group.rotation.y=G.face+fw*1.6;}
    else if(ut<1.9){ultLerpPose(P.waterFloat,P.waterFloat,1);
      hero.group.position.y=G.py+1.55+Math.sin((ut-1.0)*4.2)*0.12;
      hero.group.rotation.y=G.face+1.6+(ut-1.0)*1.15;}
    else if(ut<2.35){var fp=ultSeg(ut,1.9,2.2);ultLerpPose(P.waterFloat,P.waterPush,fp);
      hero.group.position.y=G.py+1.55;}
    else{var fwd=ultSeg(ut,2.35,dur);ultLerpPose(P.waterPush,P.idle,fwd);
      hero.group.position.y=G.py+(1-fwd)*1.55;}
  }else if(we==="grass"){
    /* 單膝跪拉滿弓朝天 → 放箭手臂彈開 → 站起仰望箭雨 */
    if(ut<0.85){ultLerpPose(P.idle,P.grassAim,ultSeg(ut,0,0.85));
      hero.hips.position.y-=ultSeg(ut,0,0.85)*0.3;}
    else if(ut<1.15){ultLerpPose(P.grassAim,P.grassRelease,ultSeg(ut,0.85,1.0));
      hero.hips.position.y-=0.3;}
    else{var fg=ultSeg(ut,1.15,1.9);ultLerpPose(P.grassRelease,P.grassStand,fg);
      hero.hips.position.y-=(1-fg)*0.3;}
  }else if(we==="rock"){
    /* 雙手扛錘過頭蓄力微顫 → 砸地 → 再砸 → 雙臂高舉 */
    if(ut<0.8){ultLerpPose(P.idle,P.rockRaise,ultSeg(ut,0,0.8));
      hero.group.position.y=G.py+ultSeg(ut,0.5,0.8)*0.95;
      hero.hips.position.y-=Math.sin(ut*34)*0.012;}
    else if(ut<1.15){var frk=ultSeg(ut,0.8,1.15);ultLerpPose(P.rockRaise,P.rockSlam,frk*frk);
      hero.group.position.y=G.py+(1-frk*frk)*0.95;hero.hips.position.y-=frk*0.26;}
    else if(ut<1.6){var frk2=ultSeg(ut,1.15,1.6);
      ultLerpPose(P.rockSlam,P.rockRaise,Math.sin(frk2*Math.PI)*0.75);
      hero.group.position.y=G.py+Math.sin(frk2*Math.PI)*0.8;
      hero.hips.position.y-=(1-Math.sin(frk2*Math.PI))*0.26;}
    else{var frk3=ultSeg(ut,1.9,dur);ultLerpPose(P.rockSlam,P.rockFlex,frk3);
      hero.hips.position.y-=(1-frk3)*0.26;}
  }else if(we==="light"){
    /* 單膝跪地雙手祈禱 → 浮空升起雙臂展開 → 緩緩降落 */
    if(ut<0.8){ultLerpPose(P.idle,P.lightPray,ultSeg(ut,0,0.8));
      hero.hips.position.y-=ultSeg(ut,0,0.8)*0.34;}
    else if(ut<1.9){var fl=ultSeg(ut,0.8,1.9);ultLerpPose(P.lightPray,P.lightRise,fl);
      hero.group.position.y=G.py+fl*1.9;hero.hips.position.y-=(1-fl)*0.34;}
    else{ultLerpPose(P.lightRise,P.lightRise,1);
      var fld=ultSeg(ut,2.5,dur);
      hero.group.position.y=G.py+(1-fld)*1.9+Math.sin(ut*3.4)*0.08*(1-fld);}
  }else{
    ultLerpPose(P.idle,P.idle,1);
  }
}
/* 大招鏡頭腳本：特寫 → 依武器環繞/俯瞰/低角度/跳切 */
function ultCamParams(u){
  var t=u.t,we=u.welem;
  if(t<0.55){ /* 觸發特寫：快速拉近＋繞到側前方 */
    var f=ultSeg(t,0,0.55);
    return {distMul:lerp(1,0.4,f),yawOff:2.05*f,pitchOff:-0.06*f,lookY:1.45,follow:17};
  }
  var k=clamp((t-0.55)/0.5,0,1);       /* 特寫切回戰鬥鏡頭的過渡 */
  var back={distMul:lerp(0.4,1.42,k),yawOff:2.05*(1-k),pitchOff:0,lookY:2.4,follow:9};
  if(we==="wind")return {distMul:back.distMul*1.22,yawOff:back.yawOff+(t-0.55)*0.55,
    pitchOff:0.16*k,lookY:1.9,follow:15};   /* 橫向跟隨穿梭，鏡頭快跟不甩頭 */
  if(we==="fire")return {distMul:back.distMul*1.08,yawOff:back.yawOff+0.35*k,
    pitchOff:(t<1.95?-0.12:0.24)*k,lookY:t<1.95?2.9:1.4,follow:8};   /* 先仰看躍起、墜地後俯瞰裂紋 */
  if(we==="ice")return {distMul:back.distMul*1.14,yawOff:back.yawOff+(t-0.55)*0.32,
    pitchOff:0.42*k,lookY:2.8,follow:7};   /* 俯瞰＋看向懸停雪花 */
  if(we==="thunder"){
    if(t<0.65)return {distMul:0.46,yawOff:2.05,pitchOff:-0.05,lookY:1.3,follow:18};
    var idx=Math.floor((t-0.65)/0.21);
    return {distMul:t<1.5?1.18:1.5,yawOff:idx*0.85,pitchOff:0.05,lookY:1.9,follow:20};
  }
  if(we==="water")return {distMul:back.distMul*0.94,yawOff:back.yawOff+(t-0.55)*0.55,
    pitchOff:0.2*k,lookY:2.9,follow:7};
  if(we==="grass")return {distMul:back.distMul*1.05,yawOff:back.yawOff+0.3*k,
    pitchOff:0.4*k,lookY:2.4,follow:7};   /* 俯瞰多點散布 */
  if(we==="rock")return {distMul:back.distMul,yawOff:back.yawOff-0.35*k,
    pitchOff:-0.17*k,lookY:2.1,follow:9};
  if(we==="light")return {distMul:back.distMul*1.18,yawOff:back.yawOff+(t-0.55)*0.28,
    pitchOff:0.38*k,lookY:3.4,follow:7};   /* 看向空中聖環 */
  return {distMul:back.distMul*1.18,yawOff:back.yawOff+(t-0.55)*0.8,
    pitchOff:0.22*k,lookY:3.2,follow:8};
}

/* 大招專屬幾何：藤蔓螺旋／不規則岩刺簇（形態實作在 fx/particles.js elemPillar 分派，
   不再用完美對稱錐體；此處只保留大招呼叫介面） */
function vineFx(x,z,height,life){elemPillar(x,z,height,1.1,life||1.2,"grass");}
function rockSpikeFx(x,z,height,life){elemPillar(x,z,height,1.15,life||1.3,"rock");}
function bubbleMesh(r){
  var g=new THREE.Group();
  var core=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),
    new THREE.MeshPhongMaterial({color:0x60a5fa,transparent:true,opacity:0.5,
      shininess:160,specular:0xffffff,emissive:0x2563eb,emissiveIntensity:0.75}));
  g.add(core);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.32,0.09,8,40),
    new THREE.MeshBasicMaterial({color:0xbfdbfe,transparent:true,opacity:0.9,
      depthWrite:false,blending:THREE.AdditiveBlending}));
  ring.rotation.x=Math.PI/2.4;g.add(ring);
  g.renderOrder=16;
  return g;
}
function ultDamageAt(x,z,radius,mult,knock,elem){
  enemies.forEach(function(e){
    if(e.dead)return;
    var d=Math.hypot(e.x-x,e.z-z);
    if(d<radius+e.def.radius*e.scale){
      var crit=Math.random()<critChance(CFG.combat.critRateUlt);
      damageEnemy(e,totalAtk()*mult*refineMul()*rand(CFG.combat.dmgRandSkill[0],CFG.combat.dmgRandSkill[1])*(crit?CFG.combat.critMul:1),crit,knock,
        Math.atan2(e.x-x,e.z-z),elem);
      if(!e.dead)applyStatus(e,elem,3);
    }
  });
}
function ultDamage(radius,mult,knock){
  var ue=ultState.elem||"fire";
  ultDamageAt(ultState.cx,ultState.cz,radius,mult,knock,ue);
  if(ue==="wind")enemies.forEach(function(e){   /* 颶風把敵人捲向中心 */
    if(e.dead||e.def.boss)return;
    var d=Math.hypot(e.x-ultState.cx,e.z-ultState.cz);
    if(d<radius+2){e.x+=(ultState.cx-e.x)*0.35;e.z+=(ultState.cz-e.z)*0.35;}
  });
}
function ultEv(u,key,t,fn){
  if(u.t>=t&&!u.ev[key]){u.ev[key]=1;fn();}
}
function ultFlash(u){u.flashT=u.t;}
function ultScorch(u,radius){
  var uec=ELEM[u.elem];
  if(!fxPlaneGeo)fxPlaneGeo=new THREE.PlaneGeometry(2,2,28,28);
  var scorchMat=fxDiscMaterial();
  scorchMat.uniforms.uColor.value.setHex(uec.color);
  scorchMat.uniforms.uLift.value=0.12;
  var scorch=new THREE.Mesh(fxPlaneGeo,scorchMat);
  scorch.rotation.x=-Math.PI/2;
  scorch.position.set(u.cx,u.cy+0.13,u.cz);
  scorch.scale.setScalar(radius);
  scorch.renderOrder=11;scorch.frustumCulled=false;
  scorch.userData.sharedGeo=true;
  scene.add(scorch);
  effects.push({obj:scorch,t:0,life:3.2,kind:"scorch",maxR:radius*0.96,elem:u.elem});
}
function ultMeteorRain(u,elem,count){
  var uec=ELEM[elem];
  for(var i=0;i<count;i++){
    var ma=rand(0,TAU),md=rand(1.5,10);
    var mx=u.cx+Math.cos(ma)*md,mz=u.cz+Math.sin(ma)*md;
    var geo=(elem==="ice")?new THREE.ConeGeometry(rand(0.3,0.46),rand(1.1,1.6),6)
      :(elem==="grass"?new THREE.DodecahedronGeometry(rand(0.38,0.55),0)
      :(elem==="rock"?new THREE.DodecahedronGeometry(rand(0.4,0.6),0)
      :new THREE.SphereGeometry(rand(0.34,0.54),12,10)));
    var meteor=new THREE.Mesh(geo,fireMat(uec.light,0.98));
    if(elem==="ice")meteor.rotation.x=Math.PI;
    meteor.scale.set(0.85,1.5,0.85);
    meteor.position.set(mx+rand(-2.2,2.2),groundH(mx,mz)+rand(8.5,11.5),mz+rand(-2.2,2.2));
    meteor.renderOrder=15;
    scene.add(meteor);
    var mv=new THREE.Vector3(mx-meteor.position.x,0,mz-meteor.position.z);
    mv.y=-rand(13,17);
    effects.push({obj:meteor,vel:mv,t:0,life:2.2,kind:"meteor",elem:elem});
  }
}
function clearUltConstructs(u){
  if(!u)return;
  (u.constructs||[]).forEach(function(o){fadeConstruct(o);});
  u.constructs=[];
}
function doUlt(){
  if(anyMenuOpen())return;
  /* 🧪 測試期：大招 0 秒 CD、完全不消耗能量，可無限連放
     （正式版恢復：能量滿 100 才能放、放完歸零） */
  if(!G.playing)return;
  if(!TEST_MODE&&G.energy<100){
    toast("大招能量 "+Math.floor(G.energy)+" / 100");
    return;
  }
  if(G.ultAnim>1.0)return;   /* 演出前段不可打斷，尾段可連放下一發 */
  if(ultState){clearUltConstructs(ultState);ultState=null;$("ultFlash").style.opacity="0";}
  endSkillState();G.skillAnim=0;
  if(!TEST_MODE)G.energy=0;
  var welem=weaponElem(),cfg=ELEM[welem],ue=cfg.ultElem,uec=ELEM[ue];
  G.ultDurCur=ULT_DUR_BY[welem]||2.6;
  G.ultAnim=G.ultDurCur;G.invuln=Math.max(G.invuln,G.ultDurCur+0.25);
  atkBlendState={t:0.18,dur:0.18,pose:capturePose()};recoverState=null;
  G.atkAnim=0;resetCombo();clearFinisher();
  G.vx=0;G.vz=0;G.dashT=0;
  var target=nearestEnemy(13);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  G.ultElemCur=ue;
  ultState={t:0,cx:G.px,cz:G.pz,cy:groundH(G.px,G.pz),face:G.face,
    elem:ue,welem:welem,cfg:cfg.ult,dur:G.ultDurCur,
    ev:{},constructs:[],emberT:0,flashT:-9,spawnT:0,orbiters:null};
  if(welem==="wind"){
    /* 穿梭斬目標：最近 5 隻敵人身側，不足用前方弧形空位補 */
    var wnear=enemies.filter(function(e){return !e.dead&&Math.hypot(e.x-G.px,e.z-G.pz)<9;}) /* 距離上限防穿梭跳位 */
      .sort(function(a,b){
        return Math.hypot(a.x-G.px,a.z-G.pz)-Math.hypot(b.x-G.px,b.z-G.pz);})
      .slice(0,5);
    ultState.dashTargets=wnear.map(function(e){
      var d=Math.hypot(G.px-e.x,G.pz-e.z)||1;
      var px=e.x+(G.px-e.x)/d*1.8,pz=e.z+(G.pz-e.z)/d*1.8;
      return {x:px,z:pz,face:Math.atan2(e.x-px,e.z-pz),ex:e.x,ez:e.z};
    });
    while(ultState.dashTargets.length<5){
      var wa=G.face+(ultState.dashTargets.length-2)*0.55;
      var wx=G.px+Math.sin(wa)*6.5,wz=G.pz+Math.cos(wa)*6.5;
      ultState.dashTargets.push({x:wx,z:wz,face:wa,ex:wx+Math.sin(wa)*1.8,ez:wz+Math.cos(wa)*1.8});
    }
  }
  if(welem==="thunder"){
    /* 瞬移連斬目標：最近 4 隻敵人身側，不足用環形空位補 */
    var near=enemies.filter(function(e){return !e.dead&&Math.hypot(e.x-G.px,e.z-G.pz)<9;})
      .sort(function(a,b){
        return Math.hypot(a.x-G.px,a.z-G.pz)-Math.hypot(b.x-G.px,b.z-G.pz);})
      .slice(0,4);
    ultState.slashTargets=near.map(function(e){
      var d=Math.hypot(G.px-e.x,G.pz-e.z)||1;
      var px=e.x+(G.px-e.x)/d*1.7,pz=e.z+(G.pz-e.z)/d*1.7;
      return {x:px,z:pz,face:Math.atan2(e.x-px,e.z-pz),ex:e.x,ez:e.z};
    });
    while(ultState.slashTargets.length<4){
      var a=G.face+ultState.slashTargets.length/4*TAU;
      var qx=G.px+Math.sin(a)*5,qz=G.pz+Math.cos(a)*5;
      ultState.slashTargets.push({x:qx,z:qz,face:a+Math.PI,ex:qx+Math.sin(a)*2,ez:qz+Math.cos(a)*2});
    }
  }
  if(ue==="fire")SFX.fireCharge();
  else if(ue==="wind")SFX.windCharge();
  else if(ue==="ice"){SFX.iceSwing(1);SFX.freeze();}
  else if(ue==="thunder"){SFX.thunderSwing(1);SFX.zap();}
  else if(ue==="water"){SFX.waterSwing(1);SFX.potion();}
  else if(ue==="grass"){SFX.grassSwing(1);}
  else if(ue==="rock"){SFX.rockSwing(1);SFX.slam();}
  else{SFX.lightSwing(1);SFX.chest();}
  /* 觸發演出：慢動作特寫＋名稱橫幅（無黑邊遮罩） */
  G.ultCineT=reduced?0:0.5;
  $("ultName").textContent="大招";
  $("ultSub").textContent="";
  bannerStyle($("ultName"),ue);
  flashStyle($("ultFlash"),ue);
  var banner=$("ultBanner");
  banner.classList.remove("show");void banner.offsetWidth;banner.classList.add("show");
  setGlow(uec.color,1.6);hero._glow="ult";
  ultOpener(welem,ue);   /* 起手每把不同，不再共用圓法陣＋爆發環 */
  fireLight.color=new THREE.Color(uec.color);
  fireLight.position.set(G.px,G.py+2.6,G.pz);
  updateHUD();
}
/* 大招起手：每把不同，不再共用「圓法陣＋爆發環」模板。
   只有水保留漣漪地面圖案；雷是靜默（什麼都不放，先靜後爆）。 */
function ultOpener(welem,ue){
  var x=G.px,z=G.pz,y=G.py;
  if(welem==="wind"){
    for(var i=0;i<10;i++)streakFx(x,y+rand(0.5,2.2),z,i/10*TAU,0x99f6e4,15,3.6,0.5);
  }else if(welem==="fire"){
    spawnShards(new THREE.Vector3(x,y+1.2,z),"fire",34,4.4,0.65,1.1,2.2,"inward");
  }else if(welem==="ice"){
    snowflakeFx(x,y+3.4,z,G.face,1.15,1.0);
    spawnShards(new THREE.Vector3(x,y+1,z),"ice",22,2.6,0.9,0.9,-0.5,"rain");
  }else if(welem==="thunder"){
    zigzagFx(new THREE.Vector3(x,y+2.6,z),new THREE.Vector3(x,y+0.9,z),0xfde047,0.35,0.3);
  }else if(welem==="water"){
    groundSig("water",x,z,4.8,1.8);   /* 漣漪波紋：水專屬地面圖案 */
    haloFx(x,y+0.35,z,0,0x93c5fd,3.4,1.0,true);
  }else if(welem==="grass"){
    spawnShards(new THREE.Vector3(x,y+0.4,z),"grass",30,2.4,1.0,1.0,4.2,"radial");
    bloomFx(x+Math.sin(G.face)*2.2,z+Math.cos(G.face)*2.2,0.8,1.2);
  }else if(welem==="rock"){
    burst(new THREE.Vector3(x,y+0.3,z),0xd6c7a8,34,3.6,0.8,0.45,3.4);
    crackLinesFx("rock",x,z,G.face,4.6,1.3,2.6);
  }else if(welem==="light"){
    haloFx(x,y+3.6,z,0,0xfde68a,2.6,1.1,true);   /* 空中聖環先行，非地面法陣 */
    featherFx(x,y+3.4,z,12,2.2);
  }
  pulseLight(new THREE.Vector3(x,y+1.6,z),ELEM[ue].color,2.6,0.5);
}
/* 大招收尾：每把不同殘留，不再共用 finaleFx（衝擊波＋法陣＋粒子雨）。 */
function ultFinale(u){
  var cx=u.cx,cz=u.cz,cy=u.cy,we=u.welem;
  if(we==="wind"){
    for(var i=0;i<14;i++)streakFx(cx,cy+rand(0.5,3.4),cz,i/14*TAU,0xecfdf5,19,4.4,0.55);
  }else if(we==="fire"){
    spawnShards(new THREE.Vector3(cx,cy+0.4,cz),"fire",36,2.4,1.2,1.1,4.6,"radial");
    groundDecalFx(cx,cz,"fire",4.2);
  }else if(we==="ice"){
    spawnShards(new THREE.Vector3(cx,cy+4.6,cz),"ice",34,2.2,1.15,1.0,-1.2,"rain");
    groundDecalFx(cx,cz,"ice",4.4);
  }else if(we==="thunder"){
    lightningFx(new THREE.Vector3(G.px,G.py+10,G.pz),
                new THREE.Vector3(G.px,G.py+0.4,G.pz),0xfde047);
    spawnShards(new THREE.Vector3(G.px,G.py+1,G.pz),"thunder",20,3.6,0.7,0.95,3.4,"radial");
  }else if(we==="water"){
    haloFx(cx,cy+0.3,cz,0,0xbfdbfe,7.6,1.15,true);
    haloFx(cx,cy+0.55,cz,0,0x93c5fd,5.2,1.0,true);
    spawnShards(new THREE.Vector3(cx,cy+3.8,cz),"water",30,2.0,1.1,0.95,-1.6,"rain");
  }else if(we==="grass"){
    spawnShards(new THREE.Vector3(cx,cy+0.5,cz),"grass",34,2.6,1.2,1.05,4.0,"radial");
    bloomFx(cx+rand(-3,3),cz+rand(-3,3),1.0,1.5);
    bloomFx(cx+rand(-4,4),cz+rand(-4,4),0.8,1.4);
  }else if(we==="rock"){
    burst(new THREE.Vector3(cx,cy+0.5,cz),0xd6c7a8,44,4.6,1.0,0.5,4.6);
    groundDecalFx(cx,cz,"rock",4.6);
  }else if(we==="light"){
    featherFx(cx,cy+6.4,cz,26,5.0);
    haloFx(cx,cy+4.6,cz,0,0xfffbeb,4.4,1.2,true);
  }
}
