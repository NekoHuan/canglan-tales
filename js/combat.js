/* 《蒼嵐物語》js/combat.js — 戰鬥：普攻連擊、蓄力、戰技、大招
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 玩家招式 ================= */
function nearestEnemy(maxD){
  var best=null,bd=maxD;
  enemies.forEach(function(e){
    if(e.dead)return;
    var d=Math.hypot(e.x-G.px,e.z-G.pz);
    if(d<bd){bd=d;best=e}
  });
  return best;
}
/* 目前輸入方向（世界座標單位向量），無輸入回傳 null */
function inputDir(){
  var ix=joy.x,iz=joy.y;
  /* 移動只用 WASD；方向鍵改為轉動視角（見主迴圈） */
  if(keys.KeyA)ix-=1;
  if(keys.KeyD)ix+=1;
  if(keys.KeyW)iz-=1;
  if(keys.KeyS)iz+=1;
  var mag=Math.hypot(ix,iz);
  if(mag<0.12)return null;
  if(mag>1){ix/=mag;iz/=mag;mag=1;}
  var fwdX=-Math.sin(G.camYaw),fwdZ=-Math.cos(G.camYaw);
  var rightX=Math.cos(G.camYaw),rightZ=-Math.sin(G.camYaw);
  var wx=rightX*ix+fwdX*(-iz),wz=rightZ*ix+fwdZ*(-iz);
  var wl=Math.hypot(wx,wz);
  return {x:wx/wl,z:wz/wl,mag:mag};
}
/* 衝刺：方向鎖定、速度先爆發後衰減，帶殘影與 FOV 衝擊 */
function startDash(dirX,dirZ,dur,peak){
  G.dashX=dirX;G.dashZ=dirZ;
  G.dashTotal=dur;G.dashT=dur;G.dashPeak=peak;
  G.ghostT=0;
  G.face=Math.atan2(dirX,dirZ);
  if(!reduced)G.fovKick=Math.max(G.fovKick,7);
}
/* ===== 武器專屬普攻連擊 =====
   每把武器的段數、節奏、揮劍姿勢（pose）、位移與特效形狀（fx）都不同，
   不只是換顏色：炎嵐雙生劍保留火→火→風→風→融合五段；疾風短劍六段
   疾刺旋身（最快）；烈焰長劍四段沉重下劈（每段最痛）；霜華冰劍五段
   優雅橫掃＋冰晶迴旋；雷霆之刃五段瞬身殘影＋落雷；星輝聖劍五段
   聖光圓環＋光柱。連續點擊在時間窗內銜接，揮劍中先按會預輸入。 */
var COMBOS={
  /* 炎嵐雙生劍：火（垂直火浪）→ 風（水平風痕）→ 雙螺旋終結，保留招牌五段 */
  dual:[
    {mult:1.00,dur:0.30,range:3.3,arc:1.45,knock:3.4,lunge:4.6,pose:"dualFire1",fx:"dualFire1",flourish:1},
    {mult:1.18,dur:0.32,range:3.3,arc:1.30,knock:4.0,lunge:4.2,pose:"dualFire2",fx:"dualFire2",flourish:-1},
    {mult:1.28,dur:0.34,range:3.7,arc:Math.PI,knock:4.2,lunge:3.0,pose:"dualWindSpin",fx:"dualWindSpin",pull:0.3,flourish:1},
    {mult:1.42,dur:0.30,range:4.2,arc:0.85,knock:5.5,lunge:9.5,pose:"dualWindThrust",fx:"dualWindThrust",lock:8.5,flourish:-1},
    {mult:2.35,dur:0.56,range:4.5,arc:1.80,knock:11,lunge:6.0,pose:"dualFin",fx:"dualCross",final:true,flourish:0.7}
  ],
  /* 烈焰長劍：四段慢而沉重——跳劈、拖地火浪上撩、重旋、雙手砸地 */
  fire:[
    {mult:1.25,dur:0.46,range:3.5,arc:1.35,knock:6.0,lunge:4.4,pose:"fireLeapChop",fx:"flameWallFx",move:"heavy",flourish:1},
    {mult:1.45,dur:0.50,range:3.7,arc:1.15,knock:7.0,lunge:3.2,pose:"fireDragUpper",fx:"flameUpperFx",move:"heavy",flourish:-1},
    {mult:1.60,dur:0.58,range:4.1,arc:Math.PI,knock:8.0,lunge:2.2,pose:"fireHeavySpin",fx:"flameRingFx",move:"heavy",flourish:1},
    {mult:2.75,dur:0.74,range:4.7,arc:1.85,knock:14,lunge:5.6,pose:"fireSlamFin",fx:"fireCross",final:true,move:"heavy",flourish:0.7}
  ],
  /* 疾風短劍：六段最快——低身連刺、貼地旋、三連刺、躍空龍捲、貫風、鑽頭終結 */
  wind:[
    {mult:0.78,dur:0.18,range:3.2,arc:0.95,knock:2.0,lunge:6.0,pose:"windStab",fx:"windStreakFx",lock:7.5,move:"hop",flourish:1},
    {mult:0.85,dur:0.20,range:3.5,arc:Math.PI,knock:2.5,lunge:3.2,pose:"windLowSpin",fx:"windSpiralFx",pull:0.35,move:"hop",flourish:-1},
    {mult:0.98,dur:0.20,range:3.3,arc:0.85,knock:2.5,lunge:6.4,pose:"windTriple",fx:"windStreak3Fx",lock:7.5,move:"hop",flourish:1},
    {mult:1.08,dur:0.26,range:3.7,arc:Math.PI,knock:3.5,lunge:4.2,pose:"windCyclone",fx:"windCycloneFx",pull:0.38,move:"hop",flourish:-1},
    {mult:1.28,dur:0.24,range:4.3,arc:0.82,knock:5.0,lunge:10.5,pose:"windDashThrust",fx:"windPierceFx",lock:8.5,move:"hop",flourish:1},
    {mult:2.15,dur:0.48,range:4.5,arc:1.70,knock:11,lunge:6.4,pose:"windDrillFin",fx:"windCross",final:true,flourish:0.7}
  ],
  /* 霜華冰劍：冰上滑行迴旋——單腳橫掃、芭蕾迴旋、新月上撩、優雅突刺、雪花砸落 */
  ice:[
    {mult:1.00,dur:0.36,range:3.6,arc:1.70,knock:3.0,lunge:3.4,pose:"iceGlideSweep",fx:"iceFanFx",move:"glide",flourish:1},
    {mult:1.14,dur:0.44,range:3.9,arc:Math.PI,knock:3.5,lunge:2.4,pose:"icePirouette",fx:"iceOrbitFx",move:"glide",flourish:-1},
    {mult:1.24,dur:0.36,range:3.5,arc:1.20,knock:4.0,lunge:3.8,pose:"iceCrescent",fx:"iceCrescentFx",move:"glide",flourish:1},
    {mult:1.40,dur:0.34,range:4.3,arc:0.80,knock:5.0,lunge:8.2,pose:"iceLunge",fx:"icePierceFx",lock:8.5,move:"glide",flourish:-1},
    {mult:2.35,dur:0.62,range:4.6,arc:1.80,knock:10,lunge:5.2,pose:"iceSnowFin",fx:"iceCross",final:true,flourish:0.7}
  ],
  /* 雷霆之刃：折線瞬移——閃到敵人側面交替斬、電網旋身、穿身突刺、天雷砸落 */
  thunder:[
    {mult:1.08,dur:0.21,range:3.4,arc:1.35,knock:3.0,lunge:7.0,pose:"boltBlink1",fx:"boltSlashFx",lock:10,move:"blink",flourish:1},
    {mult:1.18,dur:0.21,range:3.4,arc:1.35,knock:3.5,lunge:7.0,pose:"boltBlink2",fx:"boltSlash2Fx",lock:10,move:"blink",flourish:-1},
    {mult:1.34,dur:0.30,range:3.9,arc:Math.PI,knock:5.0,lunge:3.0,pose:"boltStormSpin",fx:"boltWebFx",flourish:1},
    {mult:1.55,dur:0.25,range:4.4,arc:0.85,knock:6.0,lunge:11.0,pose:"boltBlinkThrust",fx:"boltPierceFx",lock:10.5,move:"blink",flourish:-1},
    {mult:2.50,dur:0.58,range:4.7,arc:1.85,knock:12,lunge:6.0,pose:"boltSkyFin",fx:"boltCross",final:true,flourish:0.7}
  ],
  /* 星輝聖劍：浮空祈禱——祈禱橫斬、頭頂聖環、升天斬、聖槍、審判光柱 */
  light:[
    {mult:1.04,dur:0.38,range:3.5,arc:1.50,knock:3.5,lunge:3.2,pose:"holyPraySlash",fx:"holyHaloFx",move:"float",flourish:1},
    {mult:1.18,dur:0.46,range:4.0,arc:Math.PI,knock:4.0,lunge:1.8,pose:"holyHaloRing",fx:"holyOrbitFx",move:"float",flourish:-1},
    {mult:1.30,dur:0.38,range:3.6,arc:1.25,knock:4.5,lunge:3.6,pose:"holyAscend",fx:"holyAscendFx",move:"float",flourish:1},
    {mult:1.45,dur:0.36,range:4.3,arc:0.85,knock:5.5,lunge:8.0,pose:"holySpear",fx:"holyPierceFx",lock:8.5,move:"float",flourish:-1},
    {mult:2.40,dur:0.64,range:4.7,arc:1.85,knock:11,lunge:5.2,pose:"holyJudgeFin",fx:"holyCross",final:true,flourish:0.7}
  ],
  /* 潮汐法器：遠程水泡——單發、雙發、水環推怪、水龍彈、海嘯水球 */
  water:[
    {mult:0.95,dur:0.34,range:3.4,arc:1.2,knock:3.0,lunge:0.6,pose:"orbPush",fx:"orbBubbleFx",lock:17,proj:{kind:"bubble",count:1,speed:25},flourish:1},
    {mult:1.05,dur:0.36,range:3.4,arc:1.2,knock:3.0,lunge:0.6,pose:"orbPush2",fx:"orbBubble2Fx",lock:17,proj:{kind:"bubble",count:2,speed:25,spread:0.13},flourish:-1},
    {mult:1.18,dur:0.44,range:4.4,arc:Math.PI,knock:6.5,lunge:0,pose:"orbRing",fx:"orbRingFx",pull:-0.35,flourish:1},
    {mult:1.42,dur:0.42,range:3.6,arc:1.1,knock:7.0,lunge:0.8,pose:"orbDragon",fx:"orbDragonFx",lock:18,proj:{kind:"bubble",count:1,speed:27,big:true,splash:2.4},flourish:-1},
    {mult:2.25,dur:0.62,range:4.6,arc:1.8,knock:11,lunge:1.2,pose:"orbFin",fx:"waterCross",final:true,lock:18,flourish:0.7}
  ],
  /* 翠藤長弓：遠程藤蔓箭——速射、雙箭、散射、貫穿蓄力、箭雨終結 */
  grass:[
    {mult:1.00,dur:0.32,range:3.4,arc:1.1,knock:2.5,lunge:0.2,pose:"bowShot",fx:"bowShotFx",lock:19,proj:{kind:"arrow",count:1,speed:36},flourish:1},
    {mult:1.10,dur:0.36,range:3.4,arc:1.1,knock:2.5,lunge:0.2,pose:"bowDouble",fx:"bowDoubleFx",lock:19,proj:{kind:"arrow",count:2,speed:36,spread:0.11},flourish:-1},
    {mult:1.20,dur:0.40,range:3.4,arc:1.1,knock:3.0,lunge:0.2,pose:"bowFan",fx:"bowFanFx",lock:19,proj:{kind:"arrow",count:3,speed:35,spread:0.2},flourish:1},
    {mult:1.55,dur:0.54,range:3.8,arc:0.9,knock:8.0,lunge:0.4,pose:"bowCharge",fx:"bowChargeFx",lock:20,proj:{kind:"arrow",count:1,speed:44,pierce:true,big:true},flourish:-1},
    {mult:2.30,dur:0.64,range:4.6,arc:1.8,knock:10,lunge:1.0,pose:"bowFin",fx:"grassCross",final:true,lock:19,flourish:0.7}
  ],
  /* 崩岩大錘：四段最慢最重——扛肩砸地、橫掃、旋風錘、崩山裂地 */
  rock:[
    {mult:1.38,dur:0.52,range:3.9,arc:1.4,knock:10,lunge:3.8,pose:"hammerSlam",fx:"rockSlamFx",move:"heavy",flourish:1},
    {mult:1.58,dur:0.56,range:4.1,arc:1.7,knock:11,lunge:2.8,pose:"hammerSweep",fx:"rockSweepFx",move:"heavy",flourish:-1},
    {mult:1.75,dur:0.66,range:4.5,arc:Math.PI,knock:12,lunge:2.0,pose:"hammerSpin",fx:"rockSpinFx",move:"heavy",flourish:1},
    {mult:2.95,dur:0.82,range:5.1,arc:1.9,knock:18,lunge:5.4,pose:"hammerFin",fx:"rockCross",final:true,move:"heavy",flourish:0.7}
  ]
};
function curCombo(){return COMBOS[weaponElem()]||COMBOS.dual;}
var finisherState=null;
/* 收招過渡：攻擊結束姿勢平滑混合回持劍待機，不再瞬間跳回預設姿勢 */
var recoverState=null,atkBlendState=null;
function heroGlowMat(){
  return hero.weaponGlowMats[hero.weaponType()]||hero.blade.material;
}
function setGlow(color,intensity){
  var m=heroGlowMat();
  if(m.emissive)m.emissive=new THREE.Color(color);
  m.emissiveIntensity=intensity;
}
function setBladeGlow(key,color,intensity){
  if(hero._glow===key)return;
  hero._glow=key;
  setGlow(color,intensity);
}
/* 揮劍緩動：先小幅蓄勢回拉，再快速揮出 */
function swingEase(p){
  if(p<0.22)return -0.18*(p/0.22);
  var q=(p-0.22)/0.78;
  return -0.18+1.18*(1-Math.pow(1-q,3));
}
function updateComboHud(){
  var hud=$("comboHud"),btn=$("btnAtk");
  var cfg=ELEM[weaponElem()];
  var pipsEl=$("comboPips");
  if(pipsEl.children.length!==cfg.stageElems.length){
    pipsEl.innerHTML=cfg.stageElems.map(function(){return "<i></i>";}).join("");
  }
  var pips=pipsEl.children;
  for(var i=0;i<pips.length;i++){
    var pe=cfg.stageElems[i];
    pips[i].style.background=pe==="fusion"
      ?"linear-gradient(135deg,#f97316 45%,#14b8a6 55%)":ELEM[pe].css;
    var last=i===pips.length-1;
    pips[i].style.width=last?"17px":"14px";
    pips[i].style.height=last?"17px":"14px";
  }
  if(G.comboT<=0){hud.className="";btn.className="abtn";return;}
  hud.className="show";
  $("comboName").textContent=cfg.stages[G.combo];
  $("comboName").style.color=ELEM[cfg.stageElems[G.combo]].css;
  for(var j=0;j<pips.length;j++)
    pips[j].className=(j<=G.combo?"on":"");
  btn.className="abtn elem-"+(G.comboNext>=0?cfg.stageElems[G.comboNext]:cfg.stageElems[0]);
  $("comboBarFill").style.width=(G.comboT/G.comboWindow*100)+"%";
}
function swingSfx(elem,stage){
  if(elem==="fire"||elem==="fusion")SFX.fireSwing(stage%2);
  else if(elem==="wind")SFX.windSwing(stage%2);
  else if(elem==="ice")SFX.iceSwing(stage%2);
  else if(elem==="thunder")SFX.thunderSwing(stage%2);
  else if(elem==="light")SFX.lightSwing(stage%2);
  else if(elem==="water")SFX.waterSwing(stage%2);
  else if(elem==="grass")SFX.grassSwing(stage%2);
  else if(elem==="rock")SFX.rockSwing(stage%2);
  else SFX.swing(stage);
}
function resetCombo(){
  G.comboT=0;G.comboNext=-1;G.atkBuffered=false;
  updateComboHud();
}
/* ===== 玩家遠程投射物：法器水泡（追蹤）／長弓藤蔓箭（直射、可貫穿） ===== */
var playerProjectiles=[];
function firePlayerProjectile(kind,angle,opts){
  opts=opts||{};
  var fx=Math.sin(angle),fz=Math.cos(angle);
  var sx=G.px+fx*0.7,sz=G.pz+fz*0.7,sy=G.py+1.35;
  var mesh;
  if(kind==="bubble"){
    var r=(opts.big?0.42:0.26)*(opts.scale||1);
    mesh=new THREE.Group();
    var ball=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),
      new THREE.MeshPhongMaterial({color:0x60a5fa,transparent:true,opacity:0.66,
        shininess:140,specular:0xffffff,emissive:0x2563eb,emissiveIntensity:0.8}));
    mesh.add(ball);
    var core=new THREE.Mesh(new THREE.OctahedronGeometry(r*0.45),
      new THREE.MeshStandardMaterial({color:0xbfdbfe,emissive:0x3b82f6,emissiveIntensity:1.4}));
    mesh.add(core);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.25,r*0.1,8,24),
      new THREE.MeshBasicMaterial({color:0x93c5fd,transparent:true,opacity:0.85,
        depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.rotation.x=Math.PI/2.3;mesh.add(ring);
  }else{ /* arrow */
    mesh=new THREE.Group();
    var shaft=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1.05,7),
      new THREE.MeshLambertMaterial({color:0x8a5a33}));
    shaft.rotation.x=Math.PI/2;mesh.add(shaft);
    var head=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.34,7),
      new THREE.MeshStandardMaterial({color:0x4ade80,emissive:0x16a34a,emissiveIntensity:0.9}));
    head.rotation.x=Math.PI/2;head.position.z=0.68;mesh.add(head);
    [-1,1].forEach(function(sd){
      var fl=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.34,5),
        new THREE.MeshBasicMaterial({color:0x86efac,transparent:true,opacity:0.95,
          side:THREE.DoubleSide,depthWrite:false}));
      fl.scale.z=0.35;fl.position.set(0.07*sd,0,-0.5);
      fl.rotation.x=-Math.PI/2;fl.rotation.z=sd*0.6;mesh.add(fl);
    });
    if(opts.scale)mesh.scale.setScalar(opts.scale);
    else if(opts.big)mesh.scale.setScalar(1.5);
  }
  mesh.position.set(sx,sy,sz);
  mesh.rotation.y=angle;
  mesh.renderOrder=15;
  scene.add(mesh);
  playerProjectiles.push({mesh:mesh,kind:kind,
    vel:new THREE.Vector3(fx*(opts.speed||28),opts.vy||0.4,fz*(opts.speed||28)),
    t:0,life:opts.life||1.6,dmg:opts.dmg||totalAtk(),crit:!!opts.crit,
    knock:opts.knock||3,elem:opts.elem||"water",power:opts.power||1,
    pierce:!!opts.pierce,splash:opts.splash||0,homing:opts.homing||null,
    fxScale:opts.fxScale||1,hitSet:{},grav:opts.grav||0});
}
function projectileHit(pp,e){
  var crit=pp.crit||Math.random()<critChance(0.22);
  damageEnemy(e,pp.dmg*(crit?1.8:1),crit,pp.knock,
    Math.atan2(pp.vel.x,pp.vel.z),pp.elem);
  if(crit)SFX.crit();
  if(!e.dead)applyStatus(e,pp.elem,pp.power);
  SFX.hit();
  if(pp.splash>0){
    var cx=e.x,cz=e.z;
    elemBurst(new THREE.Vector3(cx,e.y+1,e.z),pp.elem,
      Math.round(36*(pp.fxScale>1.2?2.1:pp.fxScale<0.9?0.6:1)),
      3.6*pp.fxScale,0.7,0.44*pp.fxScale,4.5*pp.fxScale);
    ringFx(new THREE.Vector3(cx,e.y,cz),ELEM[pp.elem].color,pp.splash,0.55,groundH(cx,cz)+0.2);
    groundSig(pp.elem,cx,cz,pp.splash,0.9);
    enemies.forEach(function(o){
      if(o===e||o.dead)return;
      if(Math.hypot(o.x-cx,o.z-cz)<pp.splash+o.def.radius*o.scale){
        damageEnemy(o,pp.dmg*0.6,false,pp.knock*0.8,Math.atan2(o.x-cx,o.z-cz),pp.elem);
        if(!o.dead)applyStatus(o,pp.elem,pp.power);
      }
    });
  }
}
function updatePlayerProjectiles(dt){
  for(var i=playerProjectiles.length-1;i>=0;i--){
    var pp=playerProjectiles[i];pp.t+=dt;
    var m=pp.mesh;
    if(pp.homing&&!pp.homing.dead){
      var tx=pp.homing.x-m.position.x,tz=pp.homing.z-m.position.z;
      var ty=(pp.homing.y+1.0*pp.homing.scale)-m.position.y;
      var tl=Math.hypot(tx,ty,tz)||1,sp=pp.vel.length();
      pp.vel.x=lerp(pp.vel.x,tx/tl*sp,1-Math.exp(-dt*5.5));
      pp.vel.y=lerp(pp.vel.y,ty/tl*sp,1-Math.exp(-dt*5.5));
      pp.vel.z=lerp(pp.vel.z,tz/tl*sp,1-Math.exp(-dt*5.5));
    }
    if(pp.grav)pp.vel.y-=pp.grav*dt;
    m.position.addScaledVector(pp.vel,dt);
    if(pp.kind==="arrow")m.rotation.y=Math.atan2(pp.vel.x,pp.vel.z);
    else m.rotation.y+=dt*6;
    if(Math.random()<0.85)
      elemBurst(m.position.clone(),pp.elem,pp.fxScale>1.2?5:2,
        0.4*pp.fxScale,0.45*pp.fxScale,0.32*pp.fxScale,0.5);
    var dead=false;
    for(var j=0;j<enemies.length;j++){
      var e=enemies[j];
      if(e.dead||pp.hitSet[j])continue;
      var d=Math.hypot(e.x-m.position.x,e.z-m.position.z);
      if(d<0.95+e.def.radius*e.scale&&
         Math.abs(m.position.y-(e.y+1.0*e.scale))<1.9){
        pp.hitSet[j]=true;
        projectileHit(pp,e);
        if(!pp.pierce){dead=true;break;}
      }
    }
    if(!dead&&m.position.y<=groundH(m.position.x,m.position.z)+0.25){
      elemBurst(m.position.clone(),pp.elem,pp.splash?30:12,2.6,0.55,0.38,3.2);
      if(pp.splash>0){
        var gx=m.position.x,gz=m.position.z;
        groundSig(pp.elem,gx,gz,pp.splash,0.9);
        enemies.forEach(function(o){
          if(o.dead)return;
          if(Math.hypot(o.x-gx,o.z-gz)<pp.splash+o.def.radius*o.scale){
            damageEnemy(o,pp.dmg*0.7,false,pp.knock*0.8,Math.atan2(o.x-gx,o.z-gz),pp.elem);
            if(!o.dead)applyStatus(o,pp.elem,pp.power);
          }
        });
      }
      dead=true;
    }
    if(dead||pp.t>pp.life){
      scene.remove(m);disposeObj(m);playerProjectiles.splice(i,1);
    }
  }
}
function doAttack(){
  if(!G.playing||G.ultAnim>0||skillState||anyMenuOpen())return;
  if(G.atkCd>0){G.atkBuffered=true;return;}   /* 預輸入：揮劍中先按，收招自動銜接 */
  var combo=curCombo();
  var stage=(G.comboT>0&&G.comboNext>=0)?G.comboNext:0;
  var st=combo[stage];
  atkBlendState={t:0.11,dur:0.11,pose:capturePose()};
  recoverState=null;
  var target=nearestEnemy(st.lock||6.5);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  G.combo=stage;
  G.comboNext=stage<combo.length-1?stage+1:-1;
  G.atkDur=st.dur;G.atkAnim=st.dur;
  G.atkCd=st.dur*0.78+(st.final?0.16:0);
  G.comboWindow=st.dur+0.8;G.comboT=G.comboWindow;
  var se=stageElem(stage),sec=ELEM[se];
  swingSfx(se,stage);
  /* ===== 位移方式依武器完全不同 =====
     雷=折線瞬移到敵人側面；冰=冰上滑行繞行；光=浮空小跳；
     風=貼地疾跳；火=沉重踏步（動量大、擊退大）。 */
  var blinked=false;
  if(st.move==="blink"){
    var ox=G.px,oz=G.pz,oy=G.py;
    if(target&&Math.hypot(target.x-G.px,target.z-G.pz)>1.7){
      /* 閃到敵人左／右側交替，形成折線軌跡 */
      var side=(stage%2===0)?1:-1;
      var baseA=Math.atan2(G.px-target.x,G.pz-target.z);
      var na=baseA+side*2.25;
      G.px=target.x+Math.sin(na)*2.05;
      G.pz=target.z+Math.cos(na)*2.05;
    }else{
      G.px+=Math.sin(G.face)*4.6;G.pz+=Math.cos(G.face)*4.6;
    }
    G.py=groundH(G.px,G.pz);
    if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
    if(!reduced)dashGhost(0xfacc15);
    zigzagFx(new THREE.Vector3(ox,oy+1.1,oz),new THREE.Vector3(G.px,G.py+1.1,G.pz),0xfde047,0.55,0.3);
    zigzagFx(new THREE.Vector3(ox,oy+0.5,oz),new THREE.Vector3(G.px,G.py+0.5,G.pz),0xa855f7,0.7,0.3);
    elemBurst(new THREE.Vector3(ox,oy+1,oz),"thunder",16,2.6,0.4,0.36,2.4);
    G.vx=Math.sin(G.face)*2.2;G.vz=Math.cos(G.face)*2.2;
    blinked=true;
    SFX.zap();
  }
  var fx=Math.sin(G.face),fz=Math.cos(G.face);
  var px2=-fz,pz2=fx;                       /* 垂直方向 */
  var center=new THREE.Vector3(G.px,G.py+1.15,G.pz);
  var front=new THREE.Vector3(G.px+fx*1.9,G.py+1.15,G.pz+fz*1.9);
  var P=new THREE.Vector3(G.px,G.py,G.pz);
  var i,a;
  switch(st.fx){
    /* ---------- 炎嵐雙生：火浪與風痕交替，終結雙螺旋 ---------- */
    case "dualFire1":
      flameWaveFx(G.px+fx*1.2,G.pz+fz*1.2,G.face,2.5,2.7,0.5);
      slashArc(P,G.face,0xff7b1c,1.25,0.35,1,0.26,1.55,0.75);
      streakFx(G.px+px2*0.9,G.py+1.5,G.pz+pz2*0.9,G.face+1.35,0x5eead4,13,2.4,0.34);
      groundSig("fire",G.px+fx*2.1,G.pz+fz*2.1,2.5,0.8);
      elemBurst(front,"fire",22,2.8,0.55,0.4,3.4);
      break;
    case "dualFire2":
      flameWaveFx(G.px+fx*1.4,G.pz+fz*1.4,G.face,2.3,3.4,0.55);
      slashArc(P,G.face,0xffd166,1.3,-0.9,-1,0.28,1.7,0.7);
      streakFx(G.px-px2*0.9,G.py+0.8,G.pz-pz2*0.9,G.face-1.2,0x2dd4bf,13,2.4,0.34);
      elemPillar(G.px+fx*2.6,G.pz+fz*2.6,3.6,0.85,0.8,"fire");
      elemBurst(front,"fire",26,2.8,0.6,0.42,4.6);
      break;
    case "dualWindSpin":
      helixFx(G.px,G.py+0.1,G.pz,"fusion",1.55,3.0,0.62,2.2);
      groundSig("fusion",G.px,G.pz,3.3,0.9);
      for(i=0;i<4;i++){a=G.face+i/4*TAU;
        streakFx(G.px,G.py+1.0+i*0.22,G.pz,a+Math.PI/2,0x5eead4,15,2.8,0.36);}
      elemBurst(center,"wind",26,3.4,0.55,0.38,3.2);
      break;
    case "dualWindThrust":
      windBlade(G.px+fx*1.2,G.py+1.3,G.pz+fz*1.2,G.face,20,1.15,0x99f6e4,"wind");
      streakFx(G.px-px2*0.7,G.py+1.05,G.pz-pz2*0.7,G.face,0xffb020,19,3.2,0.4);
      streakFx(G.px+px2*0.7,G.py+1.55,G.pz+pz2*0.7,G.face,0x5eead4,19,3.2,0.4);
      slashArc(P,G.face,0x99f6e4,1.05,1.35,1,0.22,0.45,1.5);
      if(!reduced)dashGhost(0x2dd4bf);
      break;
    /* ---------- 烈焰長劍：垂直火浪牆＋熔岩裂紋 ---------- */
    case "flameWallFx":
      flameWaveFx(G.px+fx*1.3,G.pz+fz*1.3,G.face,3.0,3.6,0.62);
      slashArc(new THREE.Vector3(G.px,G.py+0.5,G.pz),G.face,0xff7b1c,1.5,1.5,1,0.34,1.9,0.62);
      groundSig("fire",G.px+fx*2.4,G.pz+fz*2.4,3.2,1.15);
      elemBurst(front,"fire",38,3.2,0.7,0.46,5.2);
      if(!reduced)G.shake=Math.max(G.shake,0.2);
      break;
    case "flameUpperFx":
      flameWaveFx(G.px+fx*1.6,G.pz+fz*1.6,G.face,2.6,4.4,0.66);
      slashArc(P,G.face,0xffd166,1.45,-1.05,-1,0.36,1.95,0.6);
      for(i=1;i<=3;i++)
        elemPillar(G.px+fx*(1.2+i*1.15),G.pz+fz*(1.2+i*1.15),2.4+i*1.1,0.8,0.85,"fire");
      groundSig("fire",G.px+fx*2.2,G.pz+fz*2.2,2.9,1.05);
      elemBurst(front,"fire",40,3.2,0.72,0.46,6);
      if(!reduced)G.shake=Math.max(G.shake,0.22);
      break;
    case "flameRingFx":
      for(i=0;i<6;i++){a=i/6*TAU+0.3;
        elemPillar(G.px+Math.cos(a)*3.1,G.pz+Math.sin(a)*3.1,rand(2.8,4.2),0.85,0.9,"fire");}
      flameWaveFx(G.px,G.pz,G.face+2.2,3.6,3.0,0.6);
      slashArc(P,G.face,0xff7b1c,1.7,0.1,1,0.4,1.5,1.15);
      groundSig("fire",G.px,G.pz,4.3,1.3);
      elemBurst(center,"fire",52,4.2,0.75,0.46,4.4);
      if(!reduced)G.shake=Math.max(G.shake,0.26);
      break;
    /* ---------- 疾風短劍：水平風痕＋螺旋 ---------- */
    case "windStreakFx":
      for(i=-1;i<=1;i++)
        streakFx(G.px+px2*i*0.55,G.py+1.15+i*0.28,G.pz+pz2*i*0.55,G.face,
          i?0x5eead4:0xecfdf5,22,3.4,0.36);
      slashArc(P,G.face,0x2dd4bf,0.95,1.45,1,0.16,0.32,1.65);
      elemBurst(front,"wind",12,2.4,0.4,0.32,1.8);
      break;
    case "windSpiralFx":
      helixFx(G.px,G.py+0.05,G.pz,"wind",1.7,2.6,0.55,2.6);
      groundSig("wind",G.px,G.pz,3.4,0.85);
      for(i=0;i<5;i++){a=i/5*TAU;
        streakFx(G.px+Math.cos(a)*1.6,G.py+0.7+(i%3)*0.4,G.pz+Math.sin(a)*1.6,a+Math.PI/2,0x5eead4,16,2.8,0.36);}
      elemBurst(center,"wind",28,3.6,0.5,0.36,3);
      break;
    case "windStreak3Fx":
      for(i=-2;i<=2;i++)
        streakFx(G.px,G.py+1.2+Math.abs(i)*0.16,G.pz,G.face+i*0.17,
          i%2?0x5eead4:0xecfdf5,23,3.6,0.38);
      slashArc(P,G.face,0x2dd4bf,1.0,1.3,1,0.18,0.35,1.6);
      if(!reduced)dashGhost(0x2dd4bf);
      elemBurst(front,"wind",16,2.6,0.42,0.32,2);
      break;
    case "windCycloneFx":
      tornadoFx(new THREE.Vector3(G.px+fx*1.6,0,G.pz+fz*1.6),false,"wind");
      helixFx(G.px,G.py+0.2,G.pz,"wind",1.9,3.4,0.7,3);
      groundSig("wind",G.px,G.pz,3.8,1.0);
      for(i=0;i<6;i++){a=i/6*TAU;
        streakFx(G.px,G.py+1.6,G.pz,a,0x99f6e4,15,3.0,0.4);}
      elemBurst(center,"wind",36,4,0.6,0.38,3.6);
      break;
    case "windPierceFx":
      windBlade(G.px+fx*1.2,G.py+1.3,G.pz+fz*1.2,G.face,22,1.05,0x99f6e4,"wind");
      for(i=-1;i<=1;i++)
        streakFx(G.px+px2*i*0.8,G.py+1.3+i*0.3,G.pz+pz2*i*0.8,G.face,0xecfdf5,24,4.2,0.42);
      slashArc(P,G.face,0x99f6e4,1.05,1.45,1,0.2,0.3,1.8);
      if(!reduced)dashGhost(0x2dd4bf);
      break;
    /* ---------- 霜華冰劍：雪花結晶＋冰面 ---------- */
    case "iceFanFx":
      snowflakeFx(G.px+fx*2.3,G.py+1.35,G.pz+fz*2.3,G.face,0.85,0.7);
      slashArc(P,G.face,0x7dd3fc,1.35,0.4,1,0.3,0.85,1.35);
      for(i=-2;i<=2;i++){a=G.face+i*0.42;
        elemPillar(G.px+Math.sin(a)*2.9,G.pz+Math.cos(a)*2.9,2.0+ (2-Math.abs(i))*0.7,0.55,0.85,"ice");}
      groundSig("ice",G.px+fx*1.6,G.pz+fz*1.6,3.0,1.1);
      elemBurst(front,"ice",24,2.6,0.65,0.38,2.8);
      break;
    case "iceOrbitFx":
      shardOrbitFx(G.px,G.py+1.15,G.pz,"ice",2.15,9,1.0);
      snowflakeFx(G.px,G.py+2.5,G.pz,G.face,1.05,0.9);
      groundSig("ice",G.px,G.pz,4.1,1.35);
      helixFx(G.px,G.py+0.05,G.pz,"ice",1.8,2.9,0.85,2);
      elemBurst(center,"ice",36,3.4,0.7,0.4,3);
      break;
    case "iceCrescentFx":
      slashArc(P,G.face,0xe0f2fe,1.4,-0.95,-1,0.32,1.75,0.68);
      snowflakeFx(G.px+fx*2.4,G.py+2.0,G.pz+fz*2.4,G.face,0.75,0.65);
      elemPillar(G.px+fx*2.7,G.pz+fz*2.7,3.9,0.8,0.95,"ice");
      groundSig("ice",G.px+fx*2.0,G.pz+fz*2.0,2.6,1.0);
      elemBurst(front,"ice",28,2.8,0.65,0.4,4.6);
      break;
    case "icePierceFx":
      streakFx(G.px,G.py+1.35,G.pz,G.face,0xe0f2fe,21,4.0,0.42);
      streakFx(G.px+px2*0.5,G.py+1.05,G.pz+pz2*0.5,G.face,0x7dd3fc,19,3.4,0.4);
      snowflakeFx(G.px+fx*3.8,G.py+1.4,G.pz+fz*3.8,G.face,0.95,0.8);
      elemPillar(G.px+fx*3.8,G.pz+fz*3.8,4.2,0.9,1.0,"ice");
      if(!reduced)dashGhost(0x7dd3fc);
      break;
    /* ---------- 雷霆之刃：鋸齒電弧＋電網 ---------- */
    case "boltSlashFx":
    case "boltSlash2Fx":
      var dirS=st.fx==="boltSlashFx"?1:-1;
      zigzagFx(new THREE.Vector3(G.px-px2*2.2*dirS,G.py+2.0,G.pz-pz2*2.2*dirS),
               new THREE.Vector3(G.px+fx*2.4,G.py+0.7,G.pz+fz*2.4),0xfde047,0.5,0.3);
      zigzagFx(new THREE.Vector3(G.px-px2*1.8*dirS,G.py+0.6,G.pz-pz2*1.8*dirS),
               new THREE.Vector3(G.px+fx*2.2,G.py+1.9,G.pz+fz*2.2),0xa855f7,0.55,0.3);
      slashArc(P,G.face,0xfacc15,1.3,0.8*dirS,dirS,0.2,0.7,1.35);
      groundSig("thunder",G.px,G.pz,2.7,0.75);
      elemBurst(front,"thunder",22,3.2,0.45,0.38,3);
      SFX.zap();
      break;
    case "boltWebFx":
      groundSig("thunder",G.px,G.pz,4.4,1.15);
      shardOrbitFx(G.px,G.py+1.1,G.pz,"thunder",2.3,8,0.9);
      for(i=0;i<5;i++){a=i/5*TAU+rand(-0.3,0.3);
        lightningFx(new THREE.Vector3(G.px+Math.cos(a)*3.2,G.py+7.5,G.pz+Math.sin(a)*3.2),
                    new THREE.Vector3(G.px+Math.cos(a)*3.2,G.py+0.4,G.pz+Math.sin(a)*3.2),0xfde047);}
      slashArc(P,G.face,0xfacc15,1.6,0.15,1,0.3,0.65,1.4);
      elemBurst(center,"thunder",42,4.2,0.55,0.42,3.6);
      SFX.zap();
      break;
    case "boltPierceFx":
      zigzagFx(new THREE.Vector3(G.px,G.py+1.35,G.pz),
               new THREE.Vector3(G.px+fx*6.2,G.py+1.2,G.pz+fz*6.2),0xffffff,0.65,0.34);
      zigzagFx(new THREE.Vector3(G.px,G.py+0.8,G.pz),
               new THREE.Vector3(G.px+fx*5.6,G.py+1.7,G.pz+fz*5.6),0xfacc15,0.7,0.34);
      lightningFx(new THREE.Vector3(G.px+fx*4.2,G.py+7.5,G.pz+fz*4.2),
                  new THREE.Vector3(G.px+fx*4.2,G.py+0.4,G.pz+fz*4.2),0xfde047);
      groundSig("thunder",G.px+fx*3.2,G.pz+fz*3.2,3.0,0.85);
      elemBurst(front,"thunder",26,3.4,0.5,0.4,3);
      SFX.zap();
      break;
    /* ---------- 星輝聖劍：同心聖環＋羽毛＋垂直光柱 ---------- */
    case "holyHaloFx":
      haloFx(G.px+fx*2.1,G.py+1.35,G.pz+fz*2.1,G.face,0xfde68a,2.5,0.7);
      haloFx(G.px+fx*2.1,G.py+1.35,G.pz+fz*2.1,G.face,0xfffbeb,1.6,0.6);
      slashArc(P,G.face,0xfbbf24,1.3,0.45,1,0.32,1.05,1.2);
      featherFx(G.px+fx*1.6,G.py+2.6,G.pz+fz*1.6,6,1.3);
      groundSig("light",G.px,G.pz,3.1,1.15);
      elemBurst(front,"light",26,2.8,0.7,0.4,3.6);
      break;
    case "holyOrbitFx":
      shardOrbitFx(G.px,G.py+1.5,G.pz,"light",2.3,9,1.1);
      haloFx(G.px,G.py+2.75,G.pz,0,0xfde68a,1.7,0.95,true);
      haloFx(G.px,G.py+0.35,G.pz,0,0xfbbf24,3.4,0.9,true);
      groundSig("light",G.px,G.pz,4.4,1.45);
      featherFx(G.px,G.py+3.2,G.pz,10,2.0);
      elemPillar(G.px,G.pz,5.2,1.15,1.05,"light");
      elemBurst(center,"light",40,3.6,0.8,0.42,4.4);
      break;
    case "holyAscendFx":
      helixFx(G.px,G.py+0.05,G.pz,"light",1.6,3.6,0.85,2.2);
      slashArc(P,G.face,0xfffbeb,1.35,-1.0,-1,0.34,1.8,0.66);
      haloFx(G.px+fx*2.3,G.py+2.4,G.pz+fz*2.3,G.face,0xfde68a,2.0,0.7);
      featherFx(G.px,G.py+2.8,G.pz,8,1.5);
      groundSig("light",G.px,G.pz,3.0,1.1);
      elemBurst(front,"light",30,2.8,0.72,0.42,5);
      break;
    case "holyPierceFx":
      streakFx(G.px,G.py+1.4,G.pz,G.face,0xfffbeb,20,4.2,0.44);
      haloFx(G.px+fx*3.4,G.py+1.4,G.pz+fz*3.4,G.face,0xfde68a,2.3,0.75);
      elemPillar(G.px+fx*3.8,G.pz+fz*3.8,4.6,0.95,1.0,"light");
      featherFx(G.px+fx*2.6,G.py+2.8,G.pz+fz*2.6,6,1.1);
      if(!reduced)dashGhost(0xfde68a);
      break;
    /* ---------- 潮汐法器：水泡與潮汐水環 ---------- */
    case "orbBubbleFx":
    case "orbBubble2Fx":
    case "orbDragonFx":
      haloFx(G.px+fx*1.1,G.py+1.35,G.pz+fz*1.1,G.face,0x93c5fd,st.fx==="orbDragonFx"?2.6:1.7,0.5);
      groundSig("water",G.px,G.pz,2.4,0.8);
      elemBurst(new THREE.Vector3(G.px+fx*0.8,G.py+1.35,G.pz+fz*0.8),"water",18,2.4,0.55,0.38,2.6);
      break;
    case "orbRingFx":
      haloFx(G.px,G.py+0.5,G.pz,0,0x93c5fd,4.6,0.75,true);
      haloFx(G.px,G.py+1.3,G.pz,0,0x3b82f6,3.4,0.65,true);
      groundSig("water",G.px,G.pz,4.6,1.1);
      helixFx(G.px,G.py+0.05,G.pz,"water",2.0,3.2,0.8,2.2);
      elemBurst(center,"water",40,3.8,0.7,0.42,4.2);
      break;
    /* ---------- 翠藤長弓：拉弓放箭的藤蔓光痕 ---------- */
    case "bowShotFx":
    case "bowDoubleFx":
    case "bowFanFx":
    case "bowChargeFx":
      streakFx(G.px+fx*1.0,G.py+1.35,G.pz+fz*1.0,G.face,0x86efac,26,3.2,0.34);
      groundSig("grass",G.px,G.pz,2.3,0.75);
      elemBurst(new THREE.Vector3(G.px+fx*0.7,G.py+1.35,G.pz+fz*0.7),"grass",14,2.2,0.5,0.36,2.2);
      if(st.fx==="bowChargeFx"){
        haloFx(G.px+fx*1.2,G.py+1.35,G.pz+fz*1.2,G.face,0x4ade80,2.4,0.55);
        if(!reduced)G.shake=Math.max(G.shake,0.16);
      }
      break;
    /* ---------- 崩岩大錘：震地裂紋＋岩柱 ---------- */
    case "rockSlamFx":
      groundSig("rock",G.px+fx*2.2,G.pz+fz*2.2,3.6,1.25);
      elemPillar(G.px+fx*2.4,G.pz+fz*2.4,3.4,1.0,0.9,"rock");
      slashArc(P,G.face,0xd97706,1.5,1.5,1,0.36,1.8,0.7);
      elemBurst(front,"rock",40,3.4,0.75,0.46,5);
      SFX.slam();
      if(!reduced)G.shake=Math.max(G.shake,0.3);
      break;
    case "rockSweepFx":
      slashArc(P,G.face,0xe8b06a,1.65,0.25,1,0.38,0.85,1.5);
      groundSig("rock",G.px,G.pz,4.0,1.15);
      for(i=-2;i<=2;i++){a=G.face+i*0.5;
        elemPillar(G.px+Math.sin(a)*3.2,G.pz+Math.cos(a)*3.2,rand(2.2,3.6),0.75,0.85,"rock");}
      elemBurst(center,"rock",44,3.8,0.75,0.46,4.4);
      if(!reduced)G.shake=Math.max(G.shake,0.32);
      break;
    case "rockSpinFx":
      groundSig("rock",G.px,G.pz,4.8,1.35);
      for(i=0;i<7;i++){a=i/7*TAU+0.3;
        elemPillar(G.px+Math.cos(a)*3.7,G.pz+Math.sin(a)*3.7,rand(3,4.6),0.9,0.95,"rock");}
      slashArc(P,G.face,0xd97706,1.8,0.1,1,0.42,0.9,1.6);
      elemBurst(center,"rock",56,4.4,0.8,0.48,4.8);
      SFX.slam();
      if(!reduced)G.shake=Math.max(G.shake,0.38);
      break;
    /* ---------- 終結段：每把武器招牌形狀全開 ---------- */
    default:
      if(se==="fusion")SFX.windSwing(1);
      slashArc(new THREE.Vector3(G.px,G.py+0.3,G.pz),G.face,sec.color,1.55,0.85,1,0.36,
        se==="wind"?0.4:1.5,se==="wind"?1.7:0.85);
      slashArc(new THREE.Vector3(G.px,G.py+0.3,G.pz),G.face,
        se==="fusion"?0x2dd4bf:sec.light,1.55,-0.85,-1,0.36,
        se==="wind"?0.4:1.5,se==="wind"?1.7:0.85);
      if(se==="fusion"||se==="wind")helixFx(G.px,G.py+0.05,G.pz,se,1.9,3.8,0.85,2.8);
      if(se==="ice")snowflakeFx(G.px,G.py+2.7,G.pz,G.face,1.35,1.0);
      if(se==="light"){haloFx(G.px,G.py+2.9,G.pz,0,0xfde68a,2.0,1.0,true);
        featherFx(G.px,G.py+3.4,G.pz,12,2.0);}
      if(se==="thunder")zigzagFx(new THREE.Vector3(G.px,G.py+5.5,G.pz),
        new THREE.Vector3(G.px+fx*2.6,G.py+0.5,G.pz+fz*2.6),0xffffff,0.7,0.4);
      if(se==="fire")flameWaveFx(G.px+fx*1.2,G.pz+fz*1.2,G.face,3.4,4.2,0.7);
      if(se==="water"){haloFx(G.px,G.py+2.6,G.pz,0,0x93c5fd,2.4,0.9,true);
        helixFx(G.px,G.py+0.05,G.pz,"water",1.9,3.8,0.9,2.4);}
      if(se==="grass"){for(i=0;i<7;i++)
        streakFx(G.px,G.py+1.6,G.pz,G.face+(i-3)*0.16,0x86efac,20,3.6,0.5,0.7);}
      if(se==="rock"){groundSig("rock",G.px,G.pz,4.6,1.3);SFX.slam();}
      groundSig(se,G.px,G.pz,3.6,1.1);
      elemBurst(center,se,48,3.4,0.65,0.44,4);
      finisherState={t:0,face:G.face,boom:false,elem:se,phoenix:null,
        cx:(se==="water"||se==="grass")&&target?target.x:null,
        cz:(se==="water"||se==="grass")&&target?target.z:null};
      break;
  }
  swingFx(se,!!st.final,front);   /* 複合揮擊層：碎片＋終結閃光/衝擊環/光源 */
  /* 前踏／滑行／浮空位移 */
  if(!blinked){
    if(st.move==="glide"){
      var side2=(stage%2===0)?1:-1;
      G.vx+=fx*st.lunge*0.62+px2*side2*4.6;
      G.vz+=fz*st.lunge*0.62+pz2*side2*4.6;
    }else if(st.move==="float"){
      G.vx+=fx*st.lunge;G.vz+=fz*st.lunge;
      if(G.grounded){G.vy=3.4;G.grounded=false;}
    }else{
      G.vx+=fx*st.lunge;G.vz+=fz*st.lunge;
    }
  }
  /* 遠程武器：真的發射投射物，自動瞄準鎖定的最近敵人 */
  if(st.proj){
    var pc=st.proj;
    for(var pi=0;pi<pc.count;pi++){
      var off=pc.count>1?(pi-(pc.count-1)/2)*(pc.spread||0.12):0;
      firePlayerProjectile(pc.kind,G.face+off,{
        speed:pc.speed,big:pc.big,pierce:pc.pierce,splash:pc.splash||0,
        dmg:totalAtk()*st.mult*rand(0.92,1.1),knock:st.knock,elem:se,
        power:1,homing:pc.kind==="bubble"?target:null});
    }
    updateComboHud();
    return;
  }
  var hitAny=false;
  enemies.forEach(function(e){
    if(e.dead)return;
    var dx=e.x-G.px,dz=e.z-G.pz,d=Math.hypot(dx,dz);
    if(d>st.range+e.def.radius*e.scale)return;
    var ang=Math.atan2(dx,dz);
    var diff=Math.abs(((ang-G.face)%TAU+TAU*1.5)%TAU-Math.PI);
    if(diff>st.arc&&d>1.3)return;
    var crit=Math.random()<critChance(st.final?0.35:0.22);
    var dmg=totalAtk()*st.mult*rand(0.9,1.12)*(crit?1.8:1);
    damageEnemy(e,dmg,crit,st.knock,G.face,se);
    hitAny=true;
    if(crit)SFX.crit();
    if(e.dead)return;
    applyStatus(e,se,st.final?2:1);
    if(st.pull&&!e.def.boss){
      e.x+=(G.px-e.x)*st.pull;e.z+=(G.pz-e.z)*st.pull;
    }
  });
  if(hitAny){
    SFX.hit();
    if(!reduced){
      G.shake=Math.max(G.shake,clamp(st.mult*0.09,0.07,0.26));
      if(st.final)G.hitStop=Math.max(G.hitStop,0.05);
    }
  }
  updateComboHud();
}

/* ================= 蓄力攻擊（九把武器專屬）＋按住連招 =================
   桌機：左鍵按住＝普攻連招自動接段循環；右鍵按住蓄力、放開施放。
   手機：點按攻擊鈕連招；長按攻擊鈕蓄力、放開施放。
   蓄力 0.6 秒一階（×2.6）、1.2 秒滿階（×4.0），未滿一階放開 ×1.7；
   蓄力時移速降至 38%。畫面不放進度圈與階段文字，玩家看角色狀態：
   武器發光與匯聚粒子隨蓄力變亮變密，滿階武器明顯閃光一下。 */
var CHARGE_NAMES={dual:"炎嵐十字斬",wind:"交叉疾風突進斬",fire:"熔岩跳劈",
  ice:"霜華貫穿突刺",thunder:"居合瞬影斬",water:"巨型潮汐泡",
  grass:"貫穿藤蔓蓄力箭",rock:"崩岩震地波",light:"聖光審判光束"};
var chargeState={active:false,t:0,tier:0,full:false,source:null,fxT:0,flash:0};
var chargeFlashT=0;   /* 滿階釋放閃光計時（借用 ultFlash 覆蓋層淡出） */
/* 蓄力光源：跟著角色，蓄越久照亮角色與腳邊地面越明顯（滿階閃一下） */
var chargeLight=new THREE.PointLight(0xffffff,0,7.5,1.8);
scene.add(chargeLight);
var holdAttack={active:false,source:null,pendingSince:0,pendingMoved:0};
var btnPress=null;
function canCharge(){
  return G.playing&&!G.over&&G.ultAnim<=0&&!skillState&&!anyMenuOpen();
}
function startCharge(source,alreadyHeld){
  if(chargeState.active||!canCharge())return false;
  chargeState.active=true;chargeState.t=alreadyHeld||0;
  chargeState.tier=0;chargeState.full=false;chargeState.source=source;
  chargeState.fxT=0;chargeState.flash=0;
  holdAttack.active=false;holdAttack.pendingSince=0;
  resetCombo();
  return true;
}
function cancelCharge(){
  chargeState.active=false;chargeState.t=0;chargeState.tier=0;chargeState.flash=0;
  chargeLight.intensity=0;
  setGlow(idleGlowColor,idleGlowIntensity());hero._glow="idle";
}
function releaseCharge(){
  if(!chargeState.active)return;
  var tier=chargeState.tier;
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
  var tier=chargeState.t>=1.2?2:(chargeState.t>=0.6?1:0);
  var elem=weaponElem(),dmgElem=elem==="dual"?"fusion":elem;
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
  var crit=Math.random()<critChance(0.28);
  damageEnemy(e,totalAtk()*mult*rand(0.94,1.1)*(crit?1.8:1),crit,knock,G.face,elem);
  if(crit)SFX.crit();
  if(!e.dead)applyStatus(e,elem,power);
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
  var elem=weaponElem(),dmgElem=elem==="dual"?"fusion":elem;
  var mult=[1.7,2.6,4.0][tier],power=tier>=2?3:2;
  var ranged=elem==="water"||elem==="grass";
  var target=nearestEnemy(ranged?20:12);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  var fx=Math.sin(G.face),fz=Math.cos(G.face),px2=-fz,pz2=fx;
  var center=new THREE.Vector3(G.px,G.py+1.2,G.pz);
  var front=new THREE.Vector3(G.px+fx*2.2,G.py+1.2,G.pz+fz*2.2);
  var P=new THREE.Vector3(G.px,G.py,G.pz);
  /* 兩階特效明顯拉開：一階較小較快（粒子約半、尺寸八成、存活短），
     滿階更大更華麗（粒子近兩倍、尺寸放大、衝擊波＋震屏＋拖尾＋亮色）。
     傷害倍率維持 [1.7,2.6,4.0] 不變。 */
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
      G.vx+=fx*(11+tier*2.5);G.vz+=fz*(11+tier*2.5);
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
      G.vx+=fx*6.5;G.vz+=fz*6.5;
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
      G.vx+=fx*8.5;G.vz+=fz*8.5;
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
    case "thunder": /* 居合瞬移斬 */
      var ox=G.px,oz=G.pz,oy=G.py;
      if(target){G.px=target.x+fx*2.3;G.pz=target.z+fz*2.3;}
      else{G.px+=fx*7.5;G.pz+=fz*7.5;}
      G.py=groundH(G.px,G.pz);
      zigzagFx(new THREE.Vector3(ox,oy+1.3,oz),new THREE.Vector3(G.px,G.py+1.3,G.pz),0xffffff,0.8*fxS,0.4*fxD);
      zigzagFx(new THREE.Vector3(ox,oy+0.7,oz),new THREE.Vector3(G.px,G.py+0.7,G.pz),0xfacc15,0.85*fxS,0.4*fxD);
      if(full){zigzagFx(new THREE.Vector3(ox,oy+1.9,oz),new THREE.Vector3(G.px,G.py+1.9,G.pz),0xa855f7,1.1,0.55);
        for(i=0;i<6;i++){a=i/6*TAU;
          lightningFx(new THREE.Vector3(G.px+Math.cos(a)*3.6,G.py+8.5,G.pz+Math.sin(a)*3.6),
            new THREE.Vector3(G.px+Math.cos(a)*3.6,G.py+0.4,G.pz+Math.sin(a)*3.6),i%2?0xfde047:0xffffff);}}
      slashArc(P,G.face,full?0xfde047:0xfacc15,1.7*fxS,0.9,1,0.28*fxD,0.75,1.7*fxS);
      if(full)slashArc(P,G.face,0xa855f7,1.95,-0.9,-1,0.38,0.8,1.9);
      groundSig("thunder",G.px,G.pz,3.8*fxS,1.0*fxD);
      lightningFx(new THREE.Vector3(G.px,G.py+8,G.pz),new THREE.Vector3(G.px,G.py+0.4,G.pz),0xfde047);
      elemBurst(center,"thunder",fxN(52),4.4*fxS,0.6*fxD,0.44*fxS,3.8*fxS);
      if(!reduced){dashGhost(0xfacc15);if(full)dashGhost(0xa855f7);}
      SFX.zap();
      /* 路徑上與落點周圍都吃傷害 */
      hit=chargeCircle(G.px,G.pz,4.2+tier*0.6,mult,"thunder",10,power);
      enemies.forEach(function(e){
        if(e.dead)return;
        var dx=e.x-ox,dz=e.z-oz,along=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
        if(along>0&&along<9&&side<1.9)hit=chargeHit(e,mult*0.85,"thunder",8,power)||hit;
      });
      break;
    case "water": /* 巨型水泡爆裂：一階小泡快飛、滿階巨泡＋雙環＋水柱 */
      haloFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,full?0xbfdbfe:0x93c5fd,3.0*fxS,0.55*fxD);
      if(full){haloFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,0x67e8f9,4.4,0.8);
        helixFx(G.px,G.py+0.05,G.pz,"water",2.4,4.6,1.0,2.8);}
      firePlayerProjectile("bubble",G.face,{speed:full?17:23,vy:1.6,big:true,
        scale:full?2.1:0.85,fxScale:fxS,
        splash:4.6+tier*1.1,life:2.2,dmg:totalAtk()*mult,knock:12,elem:"water",
        power:power,homing:target});
      elemBurst(front,"water",fxN(44),3.4*fxS,0.7*fxD,0.46*fxS,4*fxS);
      hit=true;
      break;
    case "grass": /* 貫穿蓄力箭：一階細箭快射、滿階巨箭＋藤蔓拖尾 */
      haloFx(G.px+fx*1.3,G.py+1.4,G.pz+fz*1.3,G.face,full?0xbbf7d0:0x4ade80,2.7*fxS,0.55*fxD);
      if(full)haloFx(G.px+fx*1.3,G.py+1.4,G.pz+fz*1.3,G.face,0x86efac,4.0,0.8);
      firePlayerProjectile("arrow",G.face,{speed:full?40:52,vy:0.15,big:true,pierce:true,
        scale:full?2.6:1.05,fxScale:fxS,
        life:1.5,dmg:totalAtk()*mult,knock:9,elem:"grass",power:power});
      streakFx(G.px+fx*1.2,G.py+1.4,G.pz+fz*1.2,G.face,0x86efac,30,4.6*fxS,0.45*fxD);
      if(full)for(i=-2;i<=2;i++)streakFx(G.px+fx*1.2,G.py+1.4+Math.abs(i)*0.2,G.pz+fz*1.2,
        G.face+i*0.09,i%2?0x4ade80:0xbbf7d0,34,5.4,0.6);
      elemBurst(front,"grass",fxN(34),3*fxS,0.6*fxD,0.42*fxS,3*fxS);
      hit=true;
      break;
    case "rock": /* 震地衝擊波 */
      groundSig("rock",G.px,G.pz,(5.6+tier)*fxS,1.6*fxD);
      ringFx(new THREE.Vector3(G.px,G.py,G.pz),full?0xfcd34d:0xd97706,(6.2+tier*1.2)*fxS,0.7*fxD,G.py+0.2);
      if(full)ringFx(new THREE.Vector3(G.px,G.py,G.pz),0xd97706,8.6,0.95,G.py+0.26);
      for(i=0;i<(full?14:5);i++){a=i/(full?14:5)*TAU+0.25;
        elemPillar(G.px+Math.cos(a)*(3.6+tier*0.5)*fxS,G.pz+Math.sin(a)*(3.6+tier*0.5)*fxS,
          rand(3.6,5.6)*fxS,1.0*fxS,1.05*fxD,"rock");}
      elemBurst(center,"rock",fxN(72),5*fxS,0.85*fxD,0.5*fxS,5.4*fxS);
      SFX.slam();if(!reduced)G.shake=Math.max(G.shake,full?0.72:0.34);
      hit=chargeCircle(G.px,G.pz,5.6+tier*1.1,mult,"rock",15,power);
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
    default: /* dual 炎嵐十字斬：火浪與風痕交叉 */
      G.vx+=fx*7.5;G.vz+=fz*7.5;
      flameWaveFx(G.px+fx*2.0,G.pz+fz*2.0,G.face,3.2*fxS,3.8*fxS,0.65*fxD);
      if(full){flameWaveFx(G.px+fx*1.2,G.pz+fz*1.2,G.face-0.55,4.2,4.8,0.85);
        flameWaveFx(G.px+fx*1.2,G.pz+fz*1.2,G.face+0.55,4.2,4.8,0.85);}
      slashArc(P,G.face,full?0xffb020:0xff7b1c,1.6*fxS,0.85,1,0.34*fxD,1.5,1.0*fxS);
      slashArc(P,G.face,full?0x99f6e4:0x2dd4bf,1.6*fxS,-0.85,-1,0.34*fxD,0.55,1.8*fxS);
      if(full)slashArc(P,G.face,0xffffff,1.95,0,1,0.45,0.6,2.1);
      helixFx(G.px,G.py+0.1,G.pz,"fusion",2.1*fxS,3.8*fxS,0.8*fxD,3);
      groundSig("fusion",G.px+fx*2.4,G.pz+fz*2.4,4.0*fxS,1.25*fxD);
      elemBurst(front,"fire",fxN(36),3.6*fxS,0.7*fxD,0.44*fxS,4.4*fxS);
      elemBurst(front,"wind",fxN(36),3.6*fxS,0.7*fxD,0.44*fxS,4.4*fxS);
      if(!reduced){dashGhost(0xf59e0b);if(full){dashGhost(0xff7b1c);dashGhost(0x2dd4bf);}}
      hit=chargeArc(5.2+tier*0.7,1.65,mult,"fusion",12,power);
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
  if(hit){SFX.hit();if(!reduced&&full)G.hitStop=Math.max(G.hitStop,0.06);}
  updateComboHud();
  $("comboName").textContent=CHARGE_NAMES[elem];   /* 只留招式名，不標階段 */
  $("comboHud").classList.add("show");
}

/* 中斷終結段（放大招／死亡／重置）時也要回收小鳳凰，
   直接把 finisherState 設 null 會讓鳳凰孤兒留在場上（已修 BUG） */
function clearFinisher(){
  if(finisherState&&finisherState.phoenix)fadeConstruct(finisherState.phoenix);
  finisherState=null;
}
/* 終結段時間軸：躍起蓄勢 → 落地屬性爆發（形狀依武器：火柱／龍捲／
   冰晶環／落雷／聖光柱），第二段範圍傷害 */
function updateFinisher(dt){
  if(!finisherState)return;
  var u=finisherState;u.t+=dt;
  var fe=u.elem||"fusion",fec=ELEM[fe];
  var flash=u.t>0.26&&u.t<0.58?Math.sin((u.t-0.26)/0.32*Math.PI)*0.55:0;
  $("ultFlash").style.opacity=String(reduced?flash*0.35:flash);
  if(u.t<0.3&&Math.random()<dt*80){
    var bp=new THREE.Vector3(G.px+rand(-0.7,0.7),G.py+rand(0.4,2.1),G.pz+rand(-0.7,0.7));
    elemBurst(bp,fe,2,0.6,0.45,0.34,1.8);
  }
  /* 炎嵐終結：小炎凰繞身一圈俯衝 */
  if(fe==="fusion"&&u.t>=0.05&&!u.phoenix&&!u.boom){
    u.phoenix=buildPhoenix("fire");
    u.phoenix.scale.setScalar(0.62);
    scene.add(u.phoenix);
    startTrail(u.phoenix,0xff8c3a,0.7,0.95,0);   /* 小炎凰 ribbon 拖尾 */
  }
  if(u.phoenix){
    registerConstruct(u.phoenix,0.85);   /* 看門狗：被打斷也會自動淡出回收 */
    var pa=u.face+u.t*11,pr=2.6-u.t*2.2;
    u.phoenix.position.set(G.px+Math.sin(pa)*pr,
      Math.max(G.py+2.3-u.t*2.6,groundH(G.px+Math.sin(pa)*pr,G.pz+Math.cos(pa)*pr)+0.95),
      G.pz+Math.cos(pa)*pr);
    u.phoenix.rotation.y=pa+Math.PI/2;u.phoenix.rotation.z=0.55;
    var flap=Math.sin(u.t*26)*0.65;
    u.phoenix.userData.wings[0].rotation.z=flap;
    u.phoenix.userData.wings[1].rotation.z=-flap;
    if(Math.random()<0.85)
      elemBurst(u.phoenix.position.clone(),Math.random()<0.5?"fire":"wind",4,0.8,0.55,0.42,0.5);
  }
  if(u.t>=0.3&&!u.boom){
    u.boom=true;
    if(u.phoenix){fadeConstruct(u.phoenix);u.phoenix=null;}
    var fx=Math.sin(u.face),fz=Math.cos(u.face);
    var cx=u.cx!=null?u.cx:G.px+fx*2.0,cz=u.cz!=null?u.cz:G.pz+fz*2.0,cy=groundH(cx,cz);
    var center=new THREE.Vector3(cx,cy+1.0,cz);
    if(fe==="ice")SFX.iceBoom();else if(fe==="thunder")SFX.thunderBoom();
    else if(fe==="light")SFX.lightBoom();else if(fe==="wind")SFX.windBoom();
    else if(fe==="water")SFX.waterBoom();else if(fe==="grass")SFX.grassBoom();
    else if(fe==="rock")SFX.rockBoom();
    else SFX.fusionBoom();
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
      healPlayer(G.maxHp*0.08,false);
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
      healPlayer(G.maxHp*0.06,false);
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
    }else{ /* fusion：雙螺旋柱＋雙色龍捲 */
      helixFx(cx,cy+0.05,cz,"fusion",2.7,6.0,1.25,3.4);
      tornadoFx(new THREE.Vector3(cx,0,cz),true,"fusion");
      elemPillar(cx,cz,5.2,1.35,1.05,"fire");
      for(i=0;i<8;i++)
        streakFx(cx,cy+1.2+(i%3)*0.55,cz,i/8*TAU,i%2?0x5eead4:0xffb020,17,3.6,0.5);
    }
    if(!reduced){G.shake=Math.max(G.shake,0.38);G.fovKick=Math.max(G.fovKick,6);}
    var radius=fe==="wind"?5.4:(fe==="light"||fe==="water"||fe==="grass"?5.4:(fe==="rock"?5.6:4.8));
    var hitAny=false;
    enemies.forEach(function(e){
      if(e.dead)return;
      var d=Math.hypot(e.x-cx,e.z-cz);
      if(d>radius+e.def.radius*e.scale)return;
      var crit=Math.random()<critChance(0.3);
      damageEnemy(e,totalAtk()*1.0*refineMul()*rand(0.92,1.12)*(crit?1.8:1),crit,12,
        Math.atan2(e.x-cx,e.z-cz),fe);
      hitAny=true;
      if(!e.dead)applyStatus(e,fe,2);
    });
    if(hitAny&&!reduced)G.hitStop=Math.max(G.hitStop,0.045);
  }
  if(u.t>=0.62){
    $("ultFlash").style.opacity="0";
    if(u.phoenix){fadeConstruct(u.phoenix);u.phoenix=null;}
    finisherState=null;
  }
}
var SKILL_DUR=1.18;
var skillState=null;
var windLight=new THREE.PointLight(0x2dd4bf,0,34,1.5);
scene.add(windLight);
function skillDamage(cx,cz,radius,mult,knock,pull,elem,power){
  enemies.forEach(function(e){
    if(e.dead)return;
    var d=Math.hypot(e.x-cx,e.z-cz);
    if(d<radius+e.def.radius*e.scale){
      var crit=Math.random()<critChance(0.28);
      damageEnemy(e,totalAtk()*mult*refineMul()*rand(0.92,1.12)*(crit?1.8:1),crit,knock,
        Math.atan2(e.x-cx,e.z-cz),elem||"wind");
      if(!e.dead)applyStatus(e,elem||"wind",power||1);
      if(pull&&!e.dead&&!e.def.boss){
        e.x+=(cx-e.x)*pull;e.z+=(cz-e.z)*pull;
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
  $("skName").textContent=cfg.skill.name;
  $("skSub").textContent=sec.name.split("").join(" ")+" 屬 性 ・ 元 素 戰 技";
  bannerStyle($("skName"),se);
  flashStyle($("skillFlash"),se);
  var banner=$("skillBanner");
  banner.classList.remove("show");void banner.offsetWidth;banner.classList.add("show");
  setGlow(sec.color,1.7);hero._glow="skill";
  castFx(welem==="dual"?"fusion":se,cx,groundH(cx,cz),cz,false);
  if(!reduced){G.fovKick=Math.max(G.fovKick,8);G.shake=Math.max(G.shake,0.14);}
  /* ===== 起手演出與位移：每把武器結構完全不同 ===== */
  if(se==="wind"){
    /* 風：衝向龍捲中心外圍，之後繞圈螺旋斬 */
    startDash(fx,fz,0.26,19);
    groundSig(welem==="dual"?"fusion":"wind",cx,cz,4.6,1.5);
    helixFx(cx,groundH(cx,cz)+0.1,cz,welem==="dual"?"fusion":"wind",2.2,4.6,1.15,3);
    for(var i=-1;i<=1;i++)
      streakFx(G.px,G.py+1.2+i*0.3,G.pz,G.face+i*0.22,0x99f6e4,20,3.6,0.45);
    if(welem==="dual")
      for(var di=0;di<3;di++)
        streakFx(G.px,G.py+0.8+di*0.45,G.pz,G.face+(di-1)*0.3,0xffb020,18,3.2,0.45);
  }else if(se==="fire"){
    /* 火：直線炎爆衝鋒，沿路裂地留火痕 */
    startDash(fx,fz,0.4,26);
    flameWaveFx(G.px+fx*1.4,G.pz+fz*1.4,G.face,3.4,3.8,0.7);
    groundSig("fire",G.px,G.pz,3.4,1.2);
    if(!reduced)dashGhost(0xff7b1c);
    elemBurst(new THREE.Vector3(G.px,G.py+1,G.pz),"fire",40,3.4,0.7,0.44,4.4);
  }else if(se==="ice"){
    /* 冰：原地迴旋，冰面由腳下擴散（不位移） */
    G.vx*=0.25;G.vz*=0.25;
    groundSig("ice",G.px,G.pz,5.6,1.9);
    snowflakeFx(G.px,G.py+3.0,G.pz,G.face,1.5,1.3);
    shardOrbitFx(G.px,G.py+1.2,G.pz,"ice",2.5,10,1.35);
    helixFx(G.px,G.py+0.05,G.pz,"ice",2.1,3.6,1.25,2.2);
    elemBurst(new THREE.Vector3(G.px,G.py+1,G.pz),"ice",42,3.2,0.8,0.42,3.4);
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
   雙生=雙螺旋龍捲＋炎凰火痕。 */
function updateSkill(dt){
  if(!skillState)return;
  var u=skillState;u.t+=dt;
  var cx=u.cx,cz=u.cz,cy=u.cy;
  var se=u.elem||"wind",sec=ELEM[se],mult=u.cfg?u.cfg.mult:[1.25,0.75,0.75,1.55],
      pull=u.cfg?u.cfg.pull:0.3;
  var dur=SKILL_DUR,frac=u.t/dur;
  windLight.intensity=frac<0.75?2.4+Math.sin(u.t*18)*0.5:Math.max(0,2.4-(frac-0.75)*9);
  var playerCenter=(se==="ice"||se==="light"||se==="thunder"||se==="water"||se==="rock");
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
      u.welem==="dual"&&Math.random()<0.5?"fire":se,3,0.8,0.7,0.38,3.4);
  }
  var i,aa;
  if(se==="wind"){
    /* 繞龍捲中心螺旋移動，風痕沿切線飛出 */
    if(frac>0.14&&frac<0.82){
      u.orbitA+=dt*7.2;
      var orad=3.1-Math.sin(frac*Math.PI)*0.7;
      G.px=cx+Math.sin(u.orbitA)*orad;
      G.pz=cz+Math.cos(u.orbitA)*orad;
      G.py=groundH(G.px,G.pz);
      G.face=u.orbitA+Math.PI/2;
      G.vx=0;G.vz=0;G.dashT=0;
      if(Math.random()<dt*46)
        streakFx(G.px,G.py+rand(0.7,1.9),G.pz,u.orbitA+Math.PI/2,
          u.welem==="dual"&&Math.random()<0.45?0xffb020:0x5eead4,17,3.2,0.4);
      if(!reduced&&Math.random()<dt*22)dashGhost(u.welem==="dual"?0xff8c3a:0x2dd4bf);
    }
    if(frac>=0.16&&!u.f1){
      u.f1=true;SFX.windSlash();
      tornadoFx(new THREE.Vector3(cx,0,cz),true,u.welem==="dual"?"fusion":"wind");
      skillDamage(cx,cz,5.2,mult[0],5,pull*0.8,se,1);
      if(!reduced)G.shake=Math.max(G.shake,0.2);
    }
    if(frac>=0.42&&!u.f2){
      u.f2=true;SFX.windSlash();
      helixFx(cx,cy+0.1,cz,u.welem==="dual"?"fusion":"wind",2.7,5.4,0.85,3.2);
      skillDamage(cx,cz,5.6,mult[1],2.5,pull,se,1);
    }
    if(frac>=0.66&&!u.f3){
      u.f3=true;
      groundSig(u.welem==="dual"?"fusion":"wind",cx,cz,5.8,1.2);
      skillDamage(cx,cz,5.9,mult[2],2.5,pull,se,2);
    }
    if(frac>=0.86&&!u.f4){
      u.f4=true;SFX.windBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.42);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),se,110,7,1.0,0.5,7.5);
      if(u.welem==="dual")elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"fire",60,6,0.9,0.46,6.5);
      groundSig(u.welem==="dual"?"fusion":"wind",cx,cz,7.6,1.5);
      for(i=0;i<12;i++)
        streakFx(cx,cy+1.0+(i%4)*0.55,cz,i/12*TAU,
          u.welem==="dual"&&i%2?0xffb020:0x99f6e4,18,4.0,0.52);
      skillDamage(cx,cz,7.0,mult[3],12,0,se,2);
    }
  }else if(se==="fire"){
    /* 衝鋒沿路留下熔岩裂紋與火柱 */
    u.trailT-=dt;
    if(frac<0.55&&u.trailT<=0){
      u.trailT=0.09;
      groundSig("fire",G.px,G.pz,2.3,1.0);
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
      u.f4=true;SFX.fusionBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.5);G.fovKick=Math.max(G.fovKick,9);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"fire",130,7.5,1.1,0.52,8);
      groundSig("fire",cx,cz,7.4,1.8);
      for(i=0;i<4;i++)flameWaveFx(cx,cz,G.face+i/4*TAU,4.6,4.8,0.85);
      elemPillar(cx,cz,8.2,2.1,1.2,"fire");
      skillDamage(cx,cz,7.0,mult[3],14,0,se,2);
    }
  }else if(se==="ice"){
    /* 冰面三段擴散：半徑逐段變大，雪花結晶在頭頂旋轉 */
    cx=G.px;cz=G.pz;cy=G.py;
    if(frac>=0.18&&!u.f1){
      u.f1=true;SFX.freeze();
      groundSig("ice",cx,cz,4.2,1.5);
      for(i=0;i<7;i++){aa=i/7*TAU;
        elemPillar(cx+Math.cos(aa)*2.9,cz+Math.sin(aa)*2.9,rand(2.6,3.8),0.7,1.0,"ice");}
      skillDamage(cx,cz,4.4,mult[0],3,0,se,2);
    }
    if(frac>=0.45&&!u.f2){
      u.f2=true;SFX.iceBoom();
      groundSig("ice",cx,cz,6.2,1.6);
      snowflakeFx(cx,cy+3.4,cz,G.face,1.9,1.15);
      for(i=0;i<10;i++){aa=i/10*TAU+0.3;
        elemPillar(cx+Math.cos(aa)*4.7,cz+Math.sin(aa)*4.7,rand(3.2,4.8),0.85,1.05,"ice");}
      skillDamage(cx,cz,6.2,mult[1]+mult[2]*0.5,4,0,se,2);
      if(!reduced)G.shake=Math.max(G.shake,0.26);
    }
    if(frac>=0.82&&!u.f4){
      u.f4=true;SFX.iceBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.46);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"ice",125,7,1.1,0.5,7);
      groundSig("ice",cx,cz,8.4,2.0);
      snowflakeFx(cx,cy+3.8,cz,G.face,2.5,1.35);
      elemPillar(cx,cz,8.0,2.0,1.25,"ice");
      for(i=0;i<12;i++){aa=i/12*TAU+0.2;
        elemPillar(cx+Math.cos(aa)*6.0,cz+Math.sin(aa)*6.0,rand(3.6,5.6),0.95,1.1,"ice");}
      skillDamage(cx,cz,7.4,mult[3],11,0,se,2);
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
        G.px=tgt.x+Math.sin(na)*2.1;G.pz=tgt.z+Math.cos(na)*2.1;
        G.face=Math.atan2(tgt.x-G.px,tgt.z-G.pz);
      }else{
        var zig=G.face+(bi%2?0.85:-0.85);
        G.px+=Math.sin(zig)*5.2;G.pz+=Math.cos(zig)*5.2;
      }
      G.py=groundH(G.px,G.pz);G.vx=0;G.vz=0;
      if(!reduced)dashGhost(0xfacc15);
      zigzagFx(new THREE.Vector3(ox,oy+1.15,oz),new THREE.Vector3(G.px,G.py+1.15,G.pz),0xffffff,0.65,0.36);
      zigzagFx(new THREE.Vector3(ox,oy+0.55,oz),new THREE.Vector3(G.px,G.py+0.55,G.pz),0xa855f7,0.8,0.36);
      lightningFx(new THREE.Vector3(G.px,G.py+7.5,G.pz),new THREE.Vector3(G.px,G.py+0.4,G.pz),0xfde047);
      groundSig("thunder",G.px,G.pz,3.1,0.9);
      slashArc(new THREE.Vector3(G.px,G.py,G.pz),G.face,0xfacc15,1.5,0.85*(bi%2?-1:1),bi%2?-1:1,0.24,0.7,1.4);
      elemBurst(new THREE.Vector3(G.px,G.py+1.1,G.pz),"thunder",30,3.6,0.5,0.42,3.4);
      SFX.zap();swingSfx("thunder",bi);
      skillDamage(G.px,G.pz,4.6,mult[Math.min(bi,2)]*0.95,5,0,se,2);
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
      healPlayer(G.maxHp*0.035,false);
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
      healPlayer(G.maxHp*0.12,false);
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
      healPlayer(G.maxHp*0.04,false);
    }
    if(frac>=0.46&&!u.f2){
      u.f2=true;
      haloFx(cx,cy+1.1,cz,0,0x3b82f6,6.6,0.9,true);
      groundSig("water",cx,cz,6.8,1.6);
      for(i=0;i<8;i++){aa=i/8*TAU+0.3;
        elemPillar(cx+Math.cos(aa)*4.8,cz+Math.sin(aa)*4.8,rand(3,4.6),0.85,1.0,"water");}
      skillDamage(cx,cz,6.4,mult[1]+mult[2]*0.5,8,-0.35,se,2);
      healPlayer(G.maxHp*0.05,false);
      if(!reduced)G.shake=Math.max(G.shake,0.24);
    }
    if(frac>=0.84&&!u.f4){
      u.f4=true;SFX.waterBoom();
      if(!reduced){G.shake=Math.max(G.shake,0.44);G.fovKick=Math.max(G.fovKick,8);}
      elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"water",125,7,1.1,0.5,7.5);
      groundSig("water",cx,cz,8.6,2.0);
      haloFx(cx,cy+0.7,cz,0,0xbfdbfe,8.2,1.1,true);
      elemPillar(cx,cz,8.4,2.0,1.25,"water");
      healPlayer(G.maxHp*0.1,false);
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
/* ================= 大招（每把武器專屬演出，見 ULT_DUR_BY / ULT_SCRIPTS） ================= */
var ULT_DUR=2.35;   /* 舊預設值，實際時長依武器（G.ultDurCur） */
var ultState=null;
var fireLight=new THREE.PointLight(0xff7722,0,38,1.5);
scene.add(fireLight);
function fireMat(color,opacity){
  return new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:opacity==null?0.95:opacity,
    depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
}
/* 炎凰本體用實色火焰，避免加色混合過曝成白色 */
function flameSolid(color,opacity){
  return new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:opacity==null?0.96:opacity,
    depthWrite:false,side:THREE.DoubleSide});
}
/* 炎凰：發光的火焰鳳凰，翅膀可拍動 */
var PHOENIX_PALETTE={
  fire:[0xffb020,0xf97316,0xdc2626],wind:[0x99f6e4,0x14b8a6,0x0f766e],
  ice:[0xe0f2fe,0x38bdf8,0x0369a1],thunder:[0xfde047,0xa855f7,0x6d28d9],
  light:[0xfffbeb,0xfbbf24,0xd97706]
};
function buildPhoenix(elem){
  var g=new THREE.Group();
  var pal=PHOENIX_PALETTE[elem]||PHOENIX_PALETTE.fire;
  var core=pal[0],mid=pal[1],deep=pal[2];
  var body=new THREE.Mesh(new THREE.SphereGeometry(0.62,18,14),flameSolid(mid,0.92));
  body.scale.set(0.82,0.78,1.85);g.add(body);
  var belly=new THREE.Mesh(new THREE.SphereGeometry(0.46,16,12),flameSolid(core,0.95));
  belly.scale.set(0.8,0.72,1.7);belly.position.set(0,-0.1,0.12);g.add(belly);
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.4,16,12),flameSolid(mid,0.95));
  head.position.set(0,0.34,1.18);g.add(head);
  var beak=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.72,8),flameSolid(core,1));
  beak.rotation.x=Math.PI/2;beak.position.set(0,0.26,1.72);g.add(beak);
  [-1,1].forEach(function(s){
    var eye=new THREE.Mesh(new THREE.SphereGeometry(0.075,10,8),
      new THREE.MeshBasicMaterial({color:0xfff6d8}));
    eye.position.set(0.2*s,0.46,1.44);g.add(eye);
    /* 頭冠羽 */
    for(var i=0;i<3;i++){
      var crest=new THREE.Mesh(new THREE.ConeGeometry(0.09,0.72-i*0.13,6),flameSolid(deep,0.9));
      crest.position.set(0.1*s,0.78+i*0.06,0.98-i*0.16);
      crest.rotation.x=-0.65-i*0.22;crest.rotation.z=0.22*s;
      g.add(crest);
    }
  });
  /* 翅膀：三層羽毛扇，樞紐在肩部 */
  var wings=[];
  [-1,1].forEach(function(s){
    var wing=new THREE.Group();wing.position.set(0.42*s,0.28,0.25);
    for(var i=0;i<5;i++){
      var len=2.5-i*0.34;
      var feather=new THREE.Mesh(new THREE.ConeGeometry(0.3-i*0.03,len,6),
        flameSolid(i<2?mid:deep,0.88));
      feather.scale.z=0.32;
      feather.position.set(s*(0.55+i*0.42),0.08*i,-0.14*i);
      feather.rotation.z=s*(Math.PI/2+0.34-i*0.17);
      wing.add(feather);
    }
    var cover=new THREE.Mesh(new THREE.SphereGeometry(0.55,14,10),flameSolid(mid,0.9));
    cover.scale.set(1.5,0.42,0.95);cover.position.set(0.72*s,0.1,0.02);
    wing.add(cover);
    g.add(wing);wings.push(wing);
  });
  /* 尾羽：五條長焰拖尾 */
  var tails=[];
  for(var i=-2;i<=2;i++){
    var tail=new THREE.Mesh(new THREE.ConeGeometry(0.19,2.9-Math.abs(i)*0.42,7),
      flameSolid(i===0?core:(Math.abs(i)===1?mid:deep),0.88));
    tail.scale.z=0.4;
    tail.position.set(i*0.3,-0.08,-2.15);
    tail.rotation.x=-Math.PI/2+0.13;
    tail.rotation.z=i*0.16;
    g.add(tail);tails.push(tail);
  }
  g.scale.setScalar(1.22);
  g.renderOrder=16;
  g.userData.wings=wings;g.userData.tails=tails;
  return g;
}
/* ================= 大招：每把武器專屬演出 =================
   觸發共通流程（原神式元素爆發感）：短暫慢動作＋鏡頭拉近特寫＋
   大招名稱橫幅（無黑邊），之後鏡頭依武器
   拉遠／環繞／俯瞰／低角度，每把的動作編排、節奏與特效幾何都不同：
   風=躍起旋轉多龍捲環繞、火=蓄力跳劈火柱依序噴發＋鳳凰俯衝、
   冰=槍尖點地冰面擴散＋巨型雪花墜落、雷=收刀靜止→瞬移連斬殘影、
   水=水晶球升空巨泡包敵＋治癒雨、草=向天射箭箭雨＋藤蔓竄出綁怪、
   岩=砸地石柱陣＋護盾結界、光=權杖高舉聖環＋光柱逐一落下、
   炎嵐雙生=火鳳與龍捲雙螺旋衝天。 */
var ULT_DUR_BY={wind:2.7,fire:3.0,ice:3.1,thunder:2.3,water:3.1,
  grass:2.9,rock:2.8,light:3.2,dual:3.3};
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
  lightRise:[-3.05,-0.85,-0.12, -3.05,0.85,-0.12, -0.32,0,-0.55, 0.4,0.85, 0.4,0.85],
  dualSpin:[-1.7,-1.35,-0.2, -1.7,1.35,-0.2, 0.1,0,-0.3, 0.6,1.2, -0.45,0.9],
  dualCross:[-2.5,-0.9,-0.5, -0.4,1.2,-0.4, 0.35,-0.6,-0.4, 0.8,1.1, -0.6,0.5],
  dualWing:[-2.35,-1.5,-0.15, -2.35,1.5,-0.15, -0.3,0,-0.52, 0.45,0.95, -0.35,0.7]
};
/* 每把大招的角色動作編排（ut=大招進行秒數） */
function ultPose(ut,dur){
  var we=ultState?ultState.welem:weaponElem();
  var P=ULT_POSE;
  hero.skirt.scale.set(1.34,1,1.34);hero.skirtTrim.scale.set(1.34,1.34,1);
  hero.cape.rotation.x=1.15;
  if(we==="wind"){
    /* 低身蓄勢 → 躍起雙劍張開高速旋轉 → 旋身落地交叉雙劍 */
    if(ut<0.5){ultLerpPose(P.idle,P.windCrouch,ultSeg(ut,0,0.5));
      hero.group.position.y=G.py-ultSeg(ut,0,0.5)*0.22;hero.hips.position.y-=ultSeg(ut,0,0.5)*0.2;}
    else if(ut<1.9){var f=ultSeg(ut,0.5,0.85);ultLerpPose(P.windCrouch,P.windSpin,f);
      hero.group.rotation.y=G.face+(ut-0.5)*9.5;
      hero.group.position.y=G.py+Math.sin(clamp((ut-0.5)/1.4,0,1)*Math.PI)*2.1;}
    else{var f2=ultSeg(ut,1.9,2.25);ultLerpPose(P.windSpin,P.windLand,f2);
      hero.group.rotation.y=G.face+1.4*TAU+ (1-f2)*1.2;
      hero.group.position.y=G.py+(1-f2)*0.5;hero.hips.position.y-=Math.sin(f2*Math.PI)*0.16;}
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
      hero.group.position.x=tg.x;hero.group.position.z=tg.z;
      hero.group.position.y=groundH(tg.x,tg.z)+0.25;
      hero.group.rotation.y=tg.face;
      ultLerpPose(idx%2?P.thunderSlash2:P.thunderSlash,
                  idx%2?P.thunderSlash:P.thunderSlash2,
                  clamp(((ut-0.65)%0.21)/0.21,0,1));
      hero.hips.position.y-=0.18;
      if(Math.random()<0.75&&!reduced)dashGhost(0xfacc15);
    }else{
      hero.group.position.x=G.px;hero.group.position.z=G.pz;hero.group.position.y=G.py;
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
  }else{ /* dual 炎嵐雙生 */
    /* 旋身躍起 → 交叉斬 → 雙臂如翼懸空 → 落地 */
    if(ut<0.9){var fdu=ultSeg(ut,0,0.9);ultLerpPose(P.idle,P.dualSpin,fdu);
      hero.group.rotation.y=G.face+fdu*TAU*1.5;
      hero.group.position.y=G.py+Math.sin(fdu*Math.PI*0.72)*1.9;}
    else if(ut<1.7){var fdc=ultSeg(ut,0.9,1.25);ultLerpPose(P.dualSpin,P.dualCross,fdc);
      hero.group.position.y=G.py+1.9+Math.sin((ut-0.9)*3.6)*0.14;}
    else if(ut<2.6){var fdw=ultSeg(ut,1.7,2.1);ultLerpPose(P.dualCross,P.dualWing,fdw);
      hero.group.position.y=G.py+1.9;
      hero.armR.rotation.z=-1.5+Math.sin(ut*7)*0.16;
      hero.armL.rotation.z=1.5-Math.sin(ut*7)*0.16;}
    else{var fdd=ultSeg(ut,2.6,dur);ultLerpPose(P.dualWing,P.idle,fdd);
      hero.group.position.y=G.py+(1-fdd)*1.9;}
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
  if(we==="wind")return {distMul:back.distMul*1.12,yawOff:back.yawOff+(t-0.55)*1.45,
    pitchOff:0.08*k,lookY:2.3,follow:8};
  if(we==="fire")return {distMul:back.distMul,yawOff:back.yawOff+Math.sin((t-0.55)*1.6)*0.4,
    pitchOff:-0.14*k,lookY:2.5,follow:8};
  if(we==="ice")return {distMul:back.distMul*1.14,yawOff:back.yawOff+(t-0.55)*0.32,
    pitchOff:0.34*k,lookY:2.2,follow:7};
  if(we==="thunder"){
    if(t<0.65)return {distMul:0.46,yawOff:2.05,pitchOff:-0.05,lookY:1.3,follow:18};
    var idx=Math.floor((t-0.65)/0.21);
    return {distMul:t<1.5?1.18:1.5,yawOff:idx*0.85,pitchOff:0.05,lookY:1.9,follow:20};
  }
  if(we==="water")return {distMul:back.distMul*0.94,yawOff:back.yawOff+(t-0.55)*0.55,
    pitchOff:0.1*k,lookY:2.7,follow:7};
  if(we==="grass")return {distMul:back.distMul*1.05,yawOff:back.yawOff+0.3*k,
    pitchOff:0.3*k,lookY:3.1,follow:7};
  if(we==="rock")return {distMul:back.distMul,yawOff:back.yawOff-0.35*k,
    pitchOff:-0.17*k,lookY:2.1,follow:9};
  if(we==="light")return {distMul:back.distMul*1.18,yawOff:back.yawOff+(t-0.55)*0.28,
    pitchOff:0.3*k,lookY:3.0,follow:7};
  return {distMul:back.distMul*1.14,yawOff:back.yawOff+(t-0.55)*0.85,
    pitchOff:0.12*k,lookY:2.8,follow:8};   /* dual */
}

/* 大招專屬幾何：藤蔓柱／石柱（走 pillar 特效的竄起收縮曲線） */
function vineFx(x,z,height,life){
  var g=new THREE.Group();
  for(var i=0;i<3;i++){
    var a=i/3*TAU;
    var vine=new THREE.Mesh(new THREE.ConeGeometry(0.34,height,6),
      new THREE.MeshStandardMaterial({color:i?0x22c55e:0x15803d,roughness:0.7,
        emissive:0x14532d,emissiveIntensity:0.5,transparent:true,opacity:0.95}));
    vine.position.set(Math.cos(a)*0.4,height/2,Math.sin(a)*0.4);
    vine.rotation.z=Math.cos(a)*0.32;vine.rotation.x=-Math.sin(a)*0.32;
    g.add(vine);
    var leaf=new THREE.Mesh(new THREE.SphereGeometry(0.34,8,6),
      new THREE.MeshStandardMaterial({color:0x86efac,roughness:0.6,
        emissive:0x16a34a,emissiveIntensity:0.55,transparent:true,opacity:0.95}));
    leaf.scale.set(1,0.45,1);
    leaf.position.set(Math.cos(a)*0.85,height*0.72,Math.sin(a)*0.85);
    g.add(leaf);
  }
  g.position.set(x,groundH(x,z),z);g.renderOrder=14;
  scene.add(g);
  effects.push({obj:g,t:0,life:life||1.2,kind:"pillar",spin:rand(2,4)});
  elemBurst(new THREE.Vector3(x,groundH(x,z)+0.5,z),"grass",14,2.2,0.8,0.4,4.5);
}
function rockSpikeFx(x,z,height,life){
  var g=new THREE.Group();
  var spike=new THREE.Mesh(new THREE.ConeGeometry(rand(0.75,1.05),height,5),
    new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:0.95,flatShading:true,
      emissive:0xb45309,emissiveIntensity:0.28,transparent:true,opacity:0.98}));
  spike.position.y=height/2;
  spike.rotation.z=rand(-0.16,0.16);spike.rotation.x=rand(-0.16,0.16);
  g.add(spike);
  var base=new THREE.Mesh(new THREE.DodecahedronGeometry(0.85,0),
    new THREE.MeshStandardMaterial({color:0x6b5d4f,roughness:1,flatShading:true,
      transparent:true,opacity:0.98}));
  base.position.y=0.3;base.scale.y=0.55;
  g.add(base);
  g.position.set(x,groundH(x,z)-0.25,z);g.renderOrder=14;
  g.traverse(function(n){if(n.material)fxGroundFadeMat(n.material,groundH(x,z));});
  scene.add(g);
  effects.push({obj:g,t:0,life:life||1.3,kind:"pillar",spin:rand(0.6,1.4)});
  burst(new THREE.Vector3(x,groundH(x,z)+0.4,z),0xd6c7a8,16,2.6,0.8,0.4,5);
}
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
      var crit=Math.random()<critChance(0.35);
      damageEnemy(e,totalAtk()*mult*refineMul()*rand(0.92,1.12)*(crit?1.8:1),crit,knock,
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
  scorch.renderOrder=6;scorch.frustumCulled=false;
  scorch.userData.sharedGeo=true;
  scene.add(scorch);
  effects.push({obj:scorch,t:0,life:3.2,kind:"scorch",maxR:radius*0.96,elem:u.elem});
}
function ultMeteorRain(u,elem,count){
  var uec=ELEM[elem];
  for(var i=0;i<count;i++){
    var ma=rand(0,TAU),md=rand(1.5,10);
    var mx=u.cx+Math.cos(ma)*md,mz=u.cz+Math.sin(ma)*md;
    var geo=(elem==="ice"||elem==="grass")?new THREE.ConeGeometry(rand(0.3,0.46),rand(1.1,1.6),6)
      :(elem==="rock"?new THREE.DodecahedronGeometry(rand(0.4,0.6),0)
      :new THREE.SphereGeometry(rand(0.34,0.54),12,10));
    var meteor=new THREE.Mesh(geo,fireMat(uec.light,0.98));
    if(elem==="ice"||elem==="grass")meteor.rotation.x=Math.PI;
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
  if(u.phoenix){fadeConstruct(u.phoenix);u.phoenix=null;}
}
function doUlt(){
  if(anyMenuOpen())return;
  /* 🧪 測試期：大招 0 秒 CD、完全不消耗能量，可無限連放
     （正式版恢復：能量滿 100 才能放、放完歸零） */
  if(!G.playing)return;
  if(!TEST_MODE&&G.energy<100){
    toast("大招能量 "+Math.floor(G.energy)+" / 100，攻擊怪物累積能量");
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
  G.atkAnim=0;resetCombo();clearFinisher();   /* 終結小鳳凰一併淡出回收 */
  G.vx=0;G.vz=0;G.dashT=0;
  var target=nearestEnemy(13);
  if(target)G.face=Math.atan2(target.x-G.px,target.z-G.pz);
  G.ultElemCur=ue;
  ultState={t:0,cx:G.px,cz:G.pz,cy:groundH(G.px,G.pz),face:G.face,
    elem:ue,welem:welem,cfg:cfg.ult,dur:G.ultDurCur,
    ev:{},constructs:[],phoenix:null,emberT:0,flashT:-9,spawnT:0,orbiters:null};
  if(welem==="thunder"){
    /* 瞬移連斬目標：最近 4 隻敵人身側，不足用環形空位補 */
    var near=enemies.filter(function(e){return !e.dead;})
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
  $("ultName").textContent=cfg.ult.name;
  $("ultSub").textContent=uec.name.split("").join(" ")+" 屬 性 ・ 元 素 爆 發";
  bannerStyle($("ultName"),ue);
  flashStyle($("ultFlash"),ue);
  var banner=$("ultBanner");
  banner.classList.remove("show");void banner.offsetWidth;banner.classList.add("show");
  setGlow(uec.color,1.6);hero._glow="ult";
  groundSig(welem==="dual"?"fusion":ue,G.px,G.pz,4.6,1.6);
  castFx(welem==="dual"?"fusion":ue,G.px,G.py,G.pz,true);   /* 起手爆發環＋向心匯聚 */
  elemBurst(new THREE.Vector3(G.px,G.py+0.6,G.pz),ue,36,2.8,0.9,0.42,5);
  fireLight.color=new THREE.Color(uec.color);
  fireLight.position.set(G.px,G.py+2.6,G.pz);
  updateHUD();
}
/* ---- 風・蒼嵐颶風劍陣：四道龍捲環繞推進後匯聚 ---- */
function ultWind(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"spin",0.5,function(){
    SFX.windBoom();
    tornadoFx(new THREE.Vector3(cx,0,cz),true,"wind",2.1);
    helixFx(cx,cy+0.05,cz,"wind",2.6,5.6,1.9,3.4);
    u.orbiters=[];
  });
  [0.62,0.86,1.1,1.34].forEach(function(tt,i){
    ultEv(u,"orb"+i,tt,function(){
      var a=i/4*TAU+0.5;
      var g=tornadoFx(new THREE.Vector3(cx+Math.cos(a)*7.2,0,cz+Math.sin(a)*7.2),
        false,"wind",1.75);
      u.orbiters.push({obj:g,a:a,t0:u.t});
      for(var j=0;j<5;j++)
        streakFx(cx,cy+rand(0.8,3.6),cz,rand(0,TAU),0x99f6e4,18,4.4,0.55);
      SFX.windSwing&&SFX.windSwing(i%2);
    });
  });
  if(u.orbiters)u.orbiters.forEach(function(o){
    var f=clamp((u.t-o.t0)/0.95,0,1);
    var ang=o.a+(u.t-o.t0)*2.7,r=lerp(7.2,2.6,f*f);
    o.obj.position.x=cx+Math.cos(ang)*r;
    o.obj.position.z=cz+Math.sin(ang)*r;
  });
  ultEv(u,"climax",1.62,function(){
    SFX.windBoom();ultFlash(u);
    if(!reduced){G.shake=Math.max(G.shake,0.4);G.fovKick=Math.max(G.fovKick,8);}
    tornadoFx(new THREE.Vector3(cx,0,cz),true,"wind",1.15);
    helixFx(cx,cy+0.05,cz,"wind",3.8,8.2,1.3,4);
    for(var i=0;i<18;i++)
      streakFx(cx,cy+rand(0.6,4.6),cz,i/18*TAU,0x99f6e4,20,4.8,0.6);
    ringFx(new THREE.Vector3(cx,cy,cz),0x2dd4bf,12.5,1.0,cy+0.22);
    groundSig("wind",cx,cz,10.5,2.4);
    elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"wind",110,7,1.15,0.52,8);
    ultDamage(11.5,um[0],10);
  });
  ultEv(u,"second",2.05,function(){
    for(var i=0;i<12;i++)
      streakFx(cx,cy+rand(0.6,4),cz,rand(0,TAU),0xecfdf5,19,4.4,0.55);
    ringFx(new THREE.Vector3(cx,cy,cz),0x99f6e4,9.5,0.8,cy+0.26);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10);
  });
}
/* ---- 火・烈焰鳳凰天翔：火柱依序噴發＋鳳凰俯衝跳劈 ---- */
function ultFire(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  var fx=Math.sin(u.face),fz=Math.cos(u.face);
  ultEv(u,"phoenix",0.55,function(){
    SFX.phoenix();
    u.phoenix=buildPhoenix("fire");
    scene.add(u.phoenix);
    groundSig("fire",cx,cz,7.6,2.2);
  });
  [0.8,1.05,1.3].forEach(function(tt,i){
    ultEv(u,"crack"+i,tt,function(){
      var d=3.2+i*3.1;
      elemPillar(cx+fx*d,cz+fz*d,5.5+i*1.6,1.5,1.05,"fire");
      flameWaveFx(cx+fx*(d-1.6),cz+fz*(d-1.6),u.face,4.6,4.6,0.8);
      SFX.crackle&&SFX.crackle();
      if(!reduced)G.shake=Math.max(G.shake,0.2+i*0.06);
    });
  });
  if(u.phoenix&&u.t<1.95){
    var pt=clamp((u.t-0.55)/1.4,0,1);
    var ang=u.face+pt*Math.PI*2.6,rad=lerp(2.4,7.8,pt);
    var px,py,pz;
    if(u.t<1.6){
      px=cx+Math.sin(ang)*rad;pz=cz+Math.cos(ang)*rad;
      py=cy+lerp(5.2,3.4,pt)+Math.sin(pt*Math.PI*4)*0.4;
      u.phoenix.rotation.y=ang+Math.PI/2;u.phoenix.rotation.z=0.6;
    }else{ /* 俯衝向正前方落點 */
      var df=clamp((u.t-1.6)/0.35,0,1);
      px=lerp(u.phoenix.position.x,cx+fx*7.5,df*0.55);
      pz=lerp(u.phoenix.position.z,cz+fz*7.5,df*0.55);
      py=lerp(u.phoenix.position.y,cy+0.7,df*0.6);
      u.phoenix.rotation.y=u.face;u.phoenix.rotation.z=0.1;u.phoenix.rotation.x=0.5;
    }
    py=Math.max(py,groundH(px,pz)+1.15);   /* 俯衝最低點在地面之上，不穿地被切 */
    u.phoenix.position.set(px,py,pz);
    var flap=Math.sin(u.t*17)*0.62;
    u.phoenix.userData.wings[0].rotation.z=flap;
    u.phoenix.userData.wings[1].rotation.z=-flap;
    if(Math.random()<0.85)elemBurst(new THREE.Vector3(px,py-0.2,pz),"fire",6,1.1,0.72,0.52,0.7);
  }
  ultEv(u,"slam",1.95,function(){
    if(u.phoenix){fadeConstruct(u.phoenix);u.phoenix=null;}
    SFX.fireBoom();ultFlash(u);
    if(!reduced){G.shake=0.66;G.fovKick=Math.max(G.fovKick,10);}
    var center=new THREE.Vector3(cx+fx*3.4,cy+0.6,cz+fz*3.4);
    elemBurst(center,"fire",140,7.5,1.25,0.56,8.5);
    burst(center,0x5b3a1e,36,6,0.9,0.42,6.5);
    for(var i=-1;i<=1;i++)flameWaveFx(cx,cz,u.face+i*0.55,5.6,5.6,1.0);
    elemPillar(cx+fx*7.5,cz+fz*7.5,10,2.8,1.4,"fire");
    ringFx(new THREE.Vector3(cx,cy,cz),0xff7b1c,12.5,1.05,cy+0.22);
    groundSig("fire",cx,cz,10.5,2.6);
    ultDamage(11.5,um[0],13);
    ultMeteorRain(u,"fire",9);
  });
  ultEv(u,"second",2.45,function(){
    for(var j=0;j<7;j++){
      var qa=j/7*TAU+0.4,qr=rand(3.4,7.6);
      elemPillar(cx+Math.cos(qa)*qr,cz+Math.sin(qa)*qr,rand(3.6,5.6),1.15,0.95,"fire");
    }
    ultDamage(9.5,um[1],9);
    ultScorch(u,10.4);
  });
}
/* ---- 冰・極寒冰晶天墜：冰面擴散＋巨型雪花墜落碎裂 ---- */
function ultIce(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"touch",0.55,function(){
    SFX.freeze();
    groundSig("ice",cx,cz,9.2,2.6);
    ringFx(new THREE.Vector3(cx,cy,cz),0x7dd3fc,9,1.1,cy+0.2);
    snowflakeFx(cx,cy+2.6,cz,u.face,1.7,1.2);
  });
  for(var i=0;i<8;i++)(function(i){
    ultEv(u,"spike"+i,0.62+i*0.09,function(){
      var a=i/8*TAU+0.3;
      elemPillar(cx+Math.cos(a)*5.6,cz+Math.sin(a)*5.6,rand(3,4.6),0.85,1.15,"ice");
    });
  })(i);
  ultEv(u,"crystal",1.15,function(){
    SFX.iceBoom&&SFX.iceBoom();
    var crystal=buildSnowflake(2.4,0xe0f2fe);
    crystal.position.set(cx,cy+9.2,cz);
    crystal.renderOrder=16;
    fxGroundFadeMat(crystal.userData.mat,cy);
    scene.add(crystal);
    u.crystal=crystal;u.constructs.push(crystal);
    shardOrbitFx(cx,cy+2.4,cz,"ice",4.4,12,1.5);
  });
  if(u.crystal&&u.t<2.05){
    var cf=clamp((u.t-1.15)/0.9,0,1);
    u.crystal.rotation.z+=dt*2.3;
    u.crystal.rotation.y=u.face;
    u.crystal.position.y=lerp(cy+9.2,cy+3.2,cf*cf);
    u.crystal.scale.setScalar(2.4+cf*1.1);
    if(Math.random()<0.7)elemBurst(u.crystal.position.clone(),"ice",3,1.2,0.7,0.4,0.4);
  }
  ultEv(u,"shatter",2.05,function(){
    if(u.crystal){fadeConstruct(u.crystal);u.crystal=null;}
    SFX.iceBoom();ultFlash(u);
    if(!reduced){G.shake=0.55;G.fovKick=Math.max(G.fovKick,9);}
    snowflakeFx(cx,cy+3.4,cz,u.face,3.6,1.5);
    elemPillar(cx,cz,11,2.9,1.5,"ice");
    for(var i=0;i<14;i++){
      var a=i/14*TAU+rand(-0.13,0.13),r=rand(4.2,9.4);
      elemPillar(cx+Math.cos(a)*r,cz+Math.sin(a)*r,rand(4.2,7.6),rand(1,1.5),rand(1,1.35),"ice");
    }
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"ice",130,7.2,1.2,0.54,8);
    ringFx(new THREE.Vector3(cx,cy,cz),0x38bdf8,12.5,1.05,cy+0.22);
    groundSig("ice",cx,cz,11,2.6);
    ultDamage(11.5,um[0],11);
  });
  ultEv(u,"second",2.55,function(){
    snowflakeFx(cx,cy+2.8,cz,u.face+0.6,2.4,1.2);
    ultMeteorRain(u,"ice",8);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
/* ---- 雷・雷霆萬鈞：收刀靜止→瞬移連斬→天雷收尾 ---- */
function ultThunder(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  if(u.t<0.65&&Math.random()<dt*22){
    var a=rand(0,TAU);
    zigzagFx(new THREE.Vector3(cx+Math.cos(a)*1.6,cy+rand(0.3,2),cz+Math.sin(a)*1.6),
             new THREE.Vector3(cx,cy+1.1,cz),0xfde047,0.3,0.22);
    if(Math.random()<0.4)SFX.zap();
  }
  ultEv(u,"still",0.12,function(){groundSig("thunder",cx,cz,8.6,1.8);});
  [0.65,0.86,1.07,1.28].forEach(function(tt,i){
    ultEv(u,"slash"+i,tt,function(){
      var tg=u.slashTargets[i];
      SFX.thunderSwing(i%2);SFX.zap();
      lightningFx(new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+10,tg.ez),
                  new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+0.4,tg.ez),0xfde047);
      slashArc(new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+0.4,tg.ez),
        tg.face,i%2?0xa855f7:0xfde047,1.9,i%2?-0.7:0.7,i%2?-1:1,0.32);
      zigzagFx(new THREE.Vector3(tg.x,groundH(tg.x,tg.z)+1.3,tg.z),
               new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+1.1,tg.ez),0xffffff,0.45,0.3);
      elemBurst(new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+1,tg.ez),
        "thunder",34,4.6,0.85,0.46,5);
      ultDamageAt(tg.ex,tg.ez,4.6,um[0]*0.42,7,"thunder");
      if(!reduced)G.shake=Math.max(G.shake,0.24);
    });
  });
  ultEv(u,"final",1.55,function(){
    SFX.thunderBoom();ultFlash(u);
    if(!reduced){G.shake=0.6;G.fovKick=Math.max(G.fovKick,10);}
    elemPillar(cx,cz,10.5,2.7,1.35,"thunder");
    for(var i=0;i<14;i++){
      var a=rand(0,TAU),r=rand(0.5,9.5);
      lightningFx(new THREE.Vector3(cx+Math.cos(a)*r,cy+11,cz+Math.sin(a)*r),
                  new THREE.Vector3(cx+Math.cos(a)*r,cy+0.4,cz+Math.sin(a)*r),
                  i%3?0xfde047:0xffffff);
    }
    var tops=[];
    for(var j=0;j<7;j++){
      var ta=j/7*TAU+0.3;
      tops.push(new THREE.Vector3(cx+Math.cos(ta)*6.8,cy+5.4,cz+Math.sin(ta)*6.8));
    }
    for(var k=0;k<tops.length;k++)
      zigzagFx(tops[k],tops[(k+1)%tops.length],0xa855f7,0.55,0.7);
    groundSig("thunder",cx,cz,10.5,2.2);
    ringFx(new THREE.Vector3(cx,cy,cz),0xfacc15,12,0.95,cy+0.22);
    elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"thunder",120,7.4,1.1,0.52,8);
    ultDamage(11.5,um[1]*1.25,12);
    ultScorch(u,10);
  });
}
/* ---- 水・深海潮汐：巨泡升空包敵＋治癒雨 ---- */
function ultWater(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"orb",0.6,function(){
    SFX.waterBoom();
    u.bubble=bubbleMesh(1.15);
    u.bubble.position.set(cx,cy+3.1,cz);
    scene.add(u.bubble);u.constructs.push(u.bubble);
    groundSig("water",cx,cz,9,2.4);
    haloFx(cx,cy+0.7,cz,0,0x93c5fd,6.4,1.3,true);
  });
  if(u.bubble&&u.t<1.95){
    var bf=clamp((u.t-0.6)/1.35,0,1);
    u.bubble.position.y=cy+3.1+bf*3.4+Math.sin(u.t*3.2)*0.12;
    u.bubble.scale.setScalar(1+bf*1.25);
    u.bubble.rotation.y+=dt*1.8;
    if(Math.random()<0.6)elemBurst(u.bubble.position.clone(),"water",3,1.1,0.8,0.42,0.6);
  }
  ultEv(u,"trap",1.25,function(){
    u.trapBubbles=[];
    enemies.forEach(function(e){
      if(e.dead||u.trapBubbles.length>=7)return;
      if(Math.hypot(e.x-cx,e.z-cz)<11.5){
        var b=bubbleMesh(1.05*e.scale);
        b.position.set(e.x,e.y+1.1*e.scale,e.z);
        scene.add(b);u.constructs.push(b);
        u.trapBubbles.push({obj:b,e:e});
        applyStatus(e,"water",3);
      }
    });
    SFX.potion();
  });
  if(u.trapBubbles)u.trapBubbles.forEach(function(tb){
    if(!tb.e.dead)tb.obj.position.set(tb.e.x,tb.e.y+1.35*tb.e.scale+Math.sin(u.t*5)*0.1,tb.e.z);
    tb.obj.rotation.y+=dt*2.4;
  });
  ultEv(u,"burst",1.95,function(){
    if(u.bubble){fadeConstruct(u.bubble);u.bubble=null;}
    (u.trapBubbles||[]).forEach(function(tb){
      fadeConstruct(tb.obj);
      elemBurst(tb.obj.position.clone(),"water",26,3.6,0.85,0.46,4.5);
    });
    u.trapBubbles=[];
    SFX.waterBoom();ultFlash(u);
    if(!reduced){G.shake=0.42;G.fovKick=Math.max(G.fovKick,8);}
    haloFx(cx,cy+1.1,cz,0,0xbfdbfe,8.2,1.3,true);
    haloFx(cx,cy+2.8,cz,0,0x93c5fd,5.4,1.15,true);
    elemPillar(cx,cz,11,2.9,1.45,"water");
    for(var i=0;i<10;i++){
      var a=i/10*TAU+0.25;
      elemPillar(cx+Math.cos(a)*6.8,cz+Math.sin(a)*6.8,rand(5,7.6),1.2,1.25,"water");
    }
    helixFx(cx,cy+0.05,cz,"water",3.8,8.6,1.5,3);
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"water",120,7,1.2,0.54,8.5);
    ultDamage(11.5,um[0],11);
    healPlayer(G.maxHp*0.22,false);
  });
  if(u.t>=2.3&&u.t<3.0&&Math.random()<dt*36){ /* 治癒雨 */
    var ra=rand(0,TAU),rr=Math.sqrt(Math.random())*8.5;
    elemBurst(new THREE.Vector3(cx+Math.cos(ra)*rr,cy+rand(3.5,5.5),cz+Math.sin(ra)*rr),
      "water",2,0.4,0.9,0.4,-1.5);
  }
  ultEv(u,"second",2.55,function(){
    ringFx(new THREE.Vector3(cx,cy,cz),0x3b82f6,9.5,0.85,cy+0.24);
    ultDamage(9.5,um[1],8);
    healPlayer(G.maxHp*0.08,false);
    ultScorch(u,10.2);
  });
}
/* ---- 草・翠綠箭雨：向天射箭→箭雨＋藤蔓竄出綁怪 ---- */
function ultGrass(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"draw",0.5,function(){
    groundSig("grass",cx,cz,9.2,2.4);
    helixFx(cx,cy+0.05,cz,"grass",2.8,5.8,1.7,2.6);
    shardOrbitFx(cx,cy+2.2,cz,"grass",3.4,10,1.5);
  });
  ultEv(u,"shoot",0.95,function(){
    SFX.grassSwing(1);
    streakFx(cx,cy+2.2,cz,u.face,0x86efac,3,5.5,0.6,-1.35);
    haloFx(cx,cy+8.6,cz,0,0x86efac,5.2,1.1,true);
    elemBurst(new THREE.Vector3(cx,cy+8.4,cz),"grass",50,4.4,0.95,0.48,2.5);
  });
  if(u.t>=1.25&&u.t<2.1){ /* 箭雨：藤箭從天而降 */
    u.spawnT-=dt;
    if(u.spawnT<=0){
      u.spawnT=0.05;
      ultMeteorRain(u,"grass",2);
      if(Math.random()<0.4)SFX.grassSwing(Math.random()<0.5?0:1);
    }
  }
  ultEv(u,"vines",1.45,function(){
    SFX.grassBoom();
    var n=0;
    enemies.forEach(function(e){
      if(e.dead||n>=8)return;
      if(Math.hypot(e.x-cx,e.z-cz)<11.5){
        vineFx(e.x,e.z,rand(3.6,5.2),1.5);n++;
        applyStatus(e,"grass",3);
      }
    });
    for(var i=0;i<10;i++){
      var a=i/10*TAU+0.2;
      vineFx(cx+Math.cos(a)*6.6,cz+Math.sin(a)*6.6,rand(4.2,6.4),1.35);
    }
  });
  ultEv(u,"climax",1.95,function(){
    SFX.grassBoom();ultFlash(u);
    if(!reduced){G.shake=0.45;G.fovKick=Math.max(G.fovKick,8);}
    elemPillar(cx,cz,9.8,2.5,1.35,"grass");
    ringFx(new THREE.Vector3(cx,cy,cz),0x22c55e,12.5,1.0,cy+0.22);
    groundSig("grass",cx,cz,11,2.4);
    elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"grass",120,7,1.15,0.52,8);
    ultDamage(11.5,um[0],10);
  });
  ultEv(u,"second",2.4,function(){
    ultMeteorRain(u,"grass",7);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
/* ---- 岩・崩山裂地：雙砸石柱陣＋隕石錘＋護盾結界 ---- */
function ultRock(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"raise",0.45,function(){
    groundSig("rock",cx,cz,9.6,2.4);
    elemBurst(new THREE.Vector3(cx,cy+0.5,cz),"rock",40,3.4,0.95,0.48,5.5);
  });
  ultEv(u,"slam1",1.15,function(){
    SFX.rockBoom();SFX.slam();ultFlash(u);
    if(!reduced){G.shake=0.62;G.fovKick=Math.max(G.fovKick,8);}
    for(var i=0;i<8;i++){
      var a=i/8*TAU+0.25;
      rockSpikeFx(cx+Math.cos(a)*4.6,cz+Math.sin(a)*4.6,rand(3.8,5.4),1.5);
    }
    ringFx(new THREE.Vector3(cx,cy,cz),0xd97706,10.5,0.95,cy+0.22);
    burst(new THREE.Vector3(cx,cy+0.6,cz),0xd6c7a8,70,6.4,1.05,0.5,7);
    ultDamage(10,um[0]*0.62,12);
  });
  ultEv(u,"slam2",1.6,function(){
    SFX.rockBoom();
    if(!reduced)G.shake=Math.max(G.shake,0.55);
    for(var i=0;i<12;i++){
      var a=i/12*TAU+rand(-0.12,0.12),r=rand(7,9.6);
      rockSpikeFx(cx+Math.cos(a)*r,cz+Math.sin(a)*r,rand(4.6,7.4),1.4);
    }
    groundSig("rock",cx,cz,11,2.4);
    ultDamage(11.5,um[0]*0.72,12);
  });
  ultEv(u,"meteor",1.62,function(){
    var rock=new THREE.Mesh(new THREE.DodecahedronGeometry(2.05,0),
      new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:0.95,flatShading:true,
        emissive:0xb45309,emissiveIntensity:0.6}));
    rock.position.set(cx,cy+10.5,cz);
    rock.renderOrder=16;
    scene.add(rock);
    u.meteorRock=rock;u.constructs.push(rock);
  });
  if(u.meteorRock&&u.t<1.98){
    var mf=clamp((u.t-1.62)/0.36,0,1);
    u.meteorRock.position.y=lerp(cy+10.5,cy+2.0,mf*mf);
    u.meteorRock.rotation.y+=dt*3.2;u.meteorRock.rotation.x+=dt*1.8;
    if(Math.random()<0.8)elemBurst(u.meteorRock.position.clone(),"rock",4,1,0.6,0.44,0.5);
  }
  ultEv(u,"impact",1.98,function(){
    if(u.meteorRock){fadeConstruct(u.meteorRock);u.meteorRock=null;}
    SFX.rockBoom();ultFlash(u);
    if(!reduced){G.shake=0.8;G.fovKick=Math.max(G.fovKick,11);}
    elemPillar(cx,cz,10.5,3.1,1.4,"rock");
    ringFx(new THREE.Vector3(cx,cy,cz),0xfcd34d,13,1.05,cy+0.22);
    burst(new THREE.Vector3(cx,cy+0.8,cz),0x8a7a68,90,7.6,1.15,0.54,8.5);
    ultDamage(11.5,um[1],14);
    /* 護盾結界：金色半透明罩＋護盾值 */
    G.shield=Math.min(G.maxHp*0.22,G.shield+G.maxHp*0.18);
    G.shieldT=8;updateHUD();
    var barrier=new THREE.Mesh(new THREE.SphereGeometry(2.5,24,16),
      new THREE.MeshBasicMaterial({color:0xfcd34d,transparent:true,opacity:0.3,
        depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
    barrier.position.set(G.px,G.py+1.5,G.pz);
    barrier.renderOrder=16;
    fxGroundFadeMat(barrier.material,groundH(G.px,G.pz));
    scene.add(barrier);
    u.barrier=barrier;u.constructs.push(barrier);
    ultScorch(u,10.6);
  });
  if(u.barrier){
    u.barrier.position.set(G.px,G.py+1.5,G.pz);
    fxSetGroundY(u.barrier.material,groundH(G.px,G.pz));
    u.barrier.rotation.y+=dt*1.6;
    u.barrier.material.opacity=Math.max(0,0.3-(u.t-1.98)*0.3);
  }
}
/* ---- 光・聖光審判：聖環降臨＋光柱逐一落下 ---- */
function ultLight(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"halo",0.65,function(){
    SFX.lightBoom();
    var halo=new THREE.Group();
    [3.6,2.7,1.8].forEach(function(hr,hi){
      var ring=new THREE.Mesh(new THREE.TorusGeometry(hr,0.13,10,48),
        new THREE.MeshBasicMaterial({color:hi%2?0xfffbeb:0xfde68a,transparent:true,
          opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending}));
      ring.rotation.x=Math.PI/2;ring.position.y=hi*0.85;ring.renderOrder=16;
      halo.add(ring);
    });
    halo.position.set(cx,cy+7.6,cz);
    scene.add(halo);
    u.haloGroup=halo;u.constructs.push(halo);
    groundSig("light",cx,cz,9.2,2.6);
    featherFx(cx,cy+7.4,cz,24,4.6);
  });
  if(u.haloGroup&&u.t<2.3){
    var hf=clamp((u.t-0.65)/1.65,0,1);
    u.haloGroup.rotation.y+=dt*1.9;
    u.haloGroup.position.y=lerp(cy+7.6,cy+4.2,hf);
  }
  if(u.t>=1.45&&u.t<2.3){ /* 光柱依螺旋逐一審判 */
    u.spawnT-=dt;
    if(u.spawnT<=0){
      u.spawnT=0.085;
      u.pillarN=(u.pillarN||0)+1;
      var ja=u.pillarN/10*TAU*2+0.4,jr=3.4+(u.pillarN%3)*2.6;
      var jx=cx+Math.cos(ja)*jr,jz=cz+Math.sin(ja)*jr;
      elemPillar(jx,jz,rand(7.5,10.5),1.3,1.05,"light");
      haloFx(jx,groundH(jx,jz)+0.5,jz,0,0xfffbeb,2,0.8,true);
      featherFx(jx,groundH(jx,jz)+6,jz,3,1.1);
      if(Math.random()<0.6)SFX.lightSwing(u.pillarN%2);
    }
  }
  ultEv(u,"climax",2.3,function(){
    if(u.haloGroup){fadeConstruct(u.haloGroup);u.haloGroup=null;}
    SFX.lightBoom();ultFlash(u);
    if(!reduced){G.shake=0.45;G.fovKick=Math.max(G.fovKick,9);}
    haloFx(cx,cy+4.8,cz,0,0xfffbeb,3.6,1.4,true);
    haloFx(cx,cy+1.7,cz,0,0xfde68a,6.8,1.25,true);
    elemPillar(cx,cz,12,3.1,1.55,"light");
    for(var i=0;i<9;i++){
      var a=i/9*TAU+0.25;
      elemPillar(cx+Math.cos(a)*6.6,cz+Math.sin(a)*6.6,rand(5.5,8.2),1.25,1.25,"light");
    }
    featherFx(cx,cy+7.8,cz,32,5.6);
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"light",120,7,1.2,0.54,8.5);
    ringFx(new THREE.Vector3(cx,cy,cz),0xfbbf24,12.5,1.05,cy+0.22);
    groundSig("light",cx,cz,11,2.6);
    ultDamage(11.5,um[0],11);
    healPlayer(G.maxHp*0.25,false);
  });
  ultEv(u,"second",2.75,function(){
    featherFx(cx,cy+6.5,cz,18,4.6);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
/* ---- 炎嵐雙生・焚天炎凰劍域：火鳳繞龍捲雙螺旋衝天 ---- */
function ultDual(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"summon",0.55,function(){
    SFX.phoenix();SFX.windBoom();
    u.phoenix=buildPhoenix("fire");
    scene.add(u.phoenix);
    tornadoFx(new THREE.Vector3(cx,0,cz),true,"fusion",2.3);
    helixFx(cx,cy+0.05,cz,"fusion",3.1,7,2.1,3.6);
    groundSig("fusion",cx,cz,8.6,2.4);
  });
  if(u.phoenix&&u.t<2.0){
    var pt=clamp((u.t-0.55)/1.45,0,1);
    var ang=u.face+pt*TAU*1.7,rad=lerp(4.6,2.2,pt);
    var px=cx+Math.sin(ang)*rad,pz=cz+Math.cos(ang)*rad;
    var py=cy+lerp(1.6,7.6,pt*pt);
    if(u.t>=1.7){ /* 衝天後俯衝回中心 */
      var df=clamp((u.t-1.7)/0.3,0,1);
      px=lerp(px,cx,df);pz=lerp(pz,cz,df);py=lerp(py,cy+0.8,df*df);
      u.phoenix.rotation.x=0.55;
    }
    u.phoenix.position.set(px,py,pz);
    u.phoenix.rotation.y=ang+Math.PI/2;
    u.phoenix.rotation.z=0.55;
    var flap=Math.sin(u.t*17)*0.62;
    u.phoenix.userData.wings[0].rotation.z=flap;
    u.phoenix.userData.wings[1].rotation.z=-flap;
    if(Math.random()<0.85)
      elemBurst(new THREE.Vector3(px,py-0.2,pz),Math.random()<0.5?"fire":"wind",6,1.1,0.72,0.52,0.7);
  }
  ultEv(u,"climax",2.0,function(){
    if(u.phoenix){fadeConstruct(u.phoenix);u.phoenix=null;}
    SFX.fireBoom();SFX.windBoom();ultFlash(u);
    if(!reduced){G.shake=0.68;G.fovKick=Math.max(G.fovKick,11);}
    helixFx(cx,cy+0.05,cz,"fusion",4,9,1.5,4.2);
    tornadoFx(new THREE.Vector3(cx,0,cz),true,"fusion",1.3);
    elemPillar(cx,cz,10,2.8,1.45,"fire");
    for(var i=0;i<18;i++)
      streakFx(cx,cy+rand(0.7,4.6),cz,i/18*TAU,i%2?0x5eead4:0xffb020,19,4.6,0.62);
    for(var j=0;j<8;j++){
      var a=j/8*TAU+0.3;
      elemPillar(cx+Math.cos(a)*6.4,cz+Math.sin(a)*6.4,rand(4.6,6.8),1.15,1.2,
        j%2?"wind":"fire");
    }
    ringFx(new THREE.Vector3(cx,cy,cz),0xff8c3a,13,1.05,cy+0.22);
    groundSig("fusion",cx,cz,11.5,2.6);
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"fire",80,7.4,1.2,0.54,8.5);
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"wind",70,7,1.15,0.5,8);
    ultDamage(12,um[0],13);
  });
  ultEv(u,"second",2.55,function(){
    ultMeteorRain(u,"fire",6);
    for(var i=0;i<10;i++)
      streakFx(cx,cy+rand(0.7,4),cz,rand(0,TAU),0x5eead4,19,4.4,0.55);
    ultDamage(10,um[1],9);
    ultScorch(u,10.6);
  });
}
var ULT_SCRIPTS={wind:ultWind,fire:ultFire,ice:ultIce,thunder:ultThunder,
  water:ultWater,grass:ultGrass,rock:ultRock,light:ultLight,dual:ultDual};
function updateUlt(dt){
  if(!ultState)return;
  var u=ultState;u.t+=dt;
  var ue=u.elem,uec=ELEM[ue];
  /* 屬性光強度曲線 */
  var glow=u.t<0.55?u.t/0.55*1.7:(u.t<u.dur-0.7?1.9+Math.sin(u.t*14)*0.3
    :Math.max(0,1.9-(u.t-(u.dur-0.7))*3.2));
  fireLight.intensity=glow;
  fireLight.position.set(G.px,G.py+3,G.pz);
  /* 高潮閃光 */
  var ft=u.t-u.flashT;
  var flash=ft>=0&&ft<0.55?Math.sin(ft/0.55*Math.PI)*0.85:0;
  $("ultFlash").style.opacity=String(reduced?flash*0.35:flash);
  /* 蓄力匯聚粒子（各屬性節奏不同） */
  u.emberT-=dt;
  if(u.emberT<=0){
    u.emberT=u.welem==="thunder"?0.09:0.055;
    if(u.t<0.6){
      var a=rand(0,TAU),r=rand(2.4,4.2);
      elemBurst(new THREE.Vector3(u.cx+Math.cos(a)*r,u.cy+rand(0.2,1.4),u.cz+Math.sin(a)*r),
        ue,3,0.7,0.75,0.36,3.4);
    }else if(u.t>1.2&&u.t<u.dur-0.25){
      var a2=rand(0,TAU),r2=Math.sqrt(Math.random())*9.5;
      elemBurst(new THREE.Vector3(u.cx+Math.cos(a2)*r2,u.cy+0.3,u.cz+Math.sin(a2)*r2),
        ue,3,0.5,1.0,0.38,3.6);
      if(ue==="fire"&&Math.random()<0.25)SFX.crackle&&SFX.crackle();
    }
  }
  if(u.phoenix&&!u.phoenix.userData.trailOn){   /* 構裝 ribbon 拖尾 */
    u.phoenix.userData.trailOn=true;
    startTrail(u.phoenix,ue==="wind"?0x5eead4:0xff8c3a,1.15,2.4,0);
  }
  if(u.phoenix&&Math.random()<dt*22)   /* 構裝拖尾粒子 */
    spawnShards(u.phoenix.position.clone(),u.welem==="dual"?"fusion":ue,3,0.7,0.6,1.1,0.6,"radial");
  var script=ULT_SCRIPTS[u.welem]||ultFire;
  script(u,dt);
  /* 所有構裝登記看門狗：演出結束前必回收，被打斷也一樣 */
  var remain=Math.max(0.4,u.dur-u.t)+0.7;
  if(u.phoenix)registerConstruct(u.phoenix,remain);
  (u.constructs||[]).forEach(function(o){registerConstruct(o,remain);});
  if(u.t>=u.dur){
    finaleFx(u.welem==="dual"?"fusion":ue,u.cx,u.cz,true);   /* 收尾大衝擊波＋法陣＋粒子雨 */
    if(!reduced)G.hitStop=Math.max(G.hitStop,0.05);
    clearUltConstructs(u);
    fireLight.intensity=0;
    $("ultFlash").style.opacity="0";
    setGlow(idleGlowColor,idleGlowIntensity());
    hero._glow=null;
    ultState=null;
  }
}
function doJump(){
  if(!G.playing||anyMenuOpen())return;
  if(G.grounded){
    G.vy=8.6;G.grounded=false;G.gliding=false;SFX.jump();
    burst(new THREE.Vector3(G.px,G.py+0.15,G.pz),0xffffff,8,1.6,0.4,0.26,1.2);
  }else if(!G.gliding&&G.vy<2.5){
    G.gliding=true;hero.glider.visible=true;SFX.skill();
    toast("滑翔中！拖曳視角、搖桿控制方向");
  }else if(G.gliding){
    G.gliding=false;hero.glider.visible=false;
  }
}
function doDash(){
  if(!G.playing||G.stamina<18||G.ultAnim>0||anyMenuOpen())return;
  G.stamina-=18;G.invuln=Math.max(G.invuln,0.38);
  if(G.atkAnim>0||recoverState)startRecover(0.24,0.5);  /* 衝刺取消後搖也要平滑過渡 */
  atkBlendState=null;
  resetCombo();G.atkAnim=0;   /* 衝刺取消普攻後搖與連擊 */
  /* 朝搖桿／按鍵方向衝刺，沒輸入就朝面朝方向 */
  var dir=inputDir();
  if(dir)startDash(dir.x,dir.z,0.34,25);
  else startDash(Math.sin(G.face),Math.cos(G.face),0.34,25);
  noiseBurst(0.26,0.12,1100);
  tone(620,1240,0.2,"sine",0.05);
  burst(new THREE.Vector3(G.px,G.py+0.35,G.pz),0xe0f2fe,14,2.4,0.42,0.3,1.4);
  updateHUD();
}
function updateSkillCd(){
  var el=$("skillCd");
  if(!TEST_MODE&&G.skillCd>0){el.style.display="flex";el.textContent=Math.ceil(G.skillCd);}
  else el.style.display="none";
  $("btnSkill").classList.toggle("ready",(TEST_MODE||G.skillCd<=0)&&G.playing);
}
