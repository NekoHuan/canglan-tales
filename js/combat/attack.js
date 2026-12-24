/* 《蒼嵐物語》js/combat/attack.js — 戰鬥層：普攻/蓄力/戰技/大招邏輯（連段資料在 data.js COMBOS）。
   依賴：fx（只呼叫 FX 時間軸入口）、enemies。對外：COMBAT API（檔尾）。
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
  dur=Math.min(dur,0.38);peak=Math.min(peak,13); /* 位移距離上限，防技能瞬移感 */
  G.dashTotal=dur;G.dashT=dur;G.dashPeak=peak;
  G.ghostT=0;
  G.face=Math.atan2(dirX,dirZ);
  if(!reduced)G.fovKick=Math.max(G.fovKick,7);
}
/* 平滑瞬身：目標點以 ease 插值移動（move.js 逐幀推進），
   距離上限 6m，施放後不跳位；取代直接改 G.px/G.pz。 */
function startBlink(tx,tz,dur){
  var dx=tx-G.px,dz=tz-G.pz,d=Math.hypot(dx,dz);
  if(d>6){tx=G.px+dx/d*6;tz=G.pz+dz/d*6;}
  var dc=Math.hypot(tx,tz),lim=CFG.world.radius-14;
  if(dc>lim){tx*=lim/dc;tz*=lim/dc;}
  /* 落點先推出碰撞體，避免結束當幀被彈出跳位 */
  if(typeof colliders!=="undefined")colliders.forEach(function(c){
    var ax=tx-c.x,az=tz-c.z,ad=Math.hypot(ax,az),min=c.r+0.5;
    if(ad<min&&ad>0.001){tx=c.x+ax/ad*min;tz=c.z+az/ad*min;}
  });
  G.blink={x0:G.px,z0:G.pz,x1:tx,z1:tz,t:0,dur:dur||0.18,
    face0:G.face,face1:d>0.3?Math.atan2(tx-G.px,tz-G.pz):G.face};
  G.vx=0;G.vz=0;G.ix=0;G.iz=0;G.dashT=0;
}
/* 招式突進/擊退走獨立衝量通道：與輸入速度分開，逐幀指數衰減，
   總位移≈衝量/衰減率（有界），不被速度上限瞬砍、也不會滑行不停。 */
function addImpulse(x,z){
  G.ix=clamp((G.ix||0)+x,-11,11);G.iz=clamp((G.iz||0)+z,-11,11);
}
/* ===== 武器專屬普攻連擊 =====
   每把武器的段數、節奏、揮劍姿勢（pose）、位移與特效形狀（fx）都不同，
   不只是換顏色：疾風雙短劍六段疾刺旋身（最快）；烈焰大劍四段沉重
   下劈（每段最痛）；霜華長槍五段
   優雅橫掃＋冰晶迴旋；雷霆之刃五段瞬身殘影＋落雷；星輝聖劍五段
   聖光圓環＋光柱。連續點擊在時間窗內銜接，揮劍中先按會預輸入。 */
function curCombo(){return COMBOS[weaponElem()]||COMBOS.wind;}
var finisherState=null;
/* 收招過渡：攻擊結束姿勢平滑混合回持劍待機，不再瞬間跳回預設姿勢 */
var recoverState=null,atkBlendState=null;
function heroGlowMat(){
  return hero.weaponGlowMats[hero.weaponType()]||hero.weaponGlowMats.daggers;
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
  /* 預備(0-.18 回拉蓄勢)→揮擊(.18-.5 加速)→命中停頓(.5-.62 微過衝)→收招(.62-1 緩收) */
  if(p<0.18){var a=p/0.18;return -0.15*a*a*(3-2*a);}
  if(p<0.5){var q=(p-0.18)/0.32;return -0.15+1.18*q*q*(3-2*q);}
  if(p<0.62)return 1.03;
  var r=(p-0.62)/0.38;return 1.03-0.11*r*r*(3-2*r);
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
    pips[i].style.background=ELEM[pe].css;
    var last=i===pips.length-1;
    pips[i].style.width=last?"17px":"14px";
    pips[i].style.height=last?"17px":"14px";
  }
  if(G.comboT<=0){hud.className="";btn.className="abtn";return;}
  hud.className="show";
  $("comboName").textContent="普攻";
  $("comboName").style.color=ELEM[cfg.stageElems[G.combo]].css;
  for(var j=0;j<pips.length;j++)
    pips[j].className=(j<=G.combo?"on":"");
  btn.className="abtn elem-"+(G.comboNext>=0?cfg.stageElems[G.comboNext]:cfg.stageElems[0]);
  $("comboBarFill").style.width=(G.comboT/G.comboWindow*100)+"%";
}
function swingSfx(elem,stage){
  if(elem==="fire")SFX.fireSwing(stage%2);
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
/* ===== 持續地面區域（池化上限）：風大招旋風刃環殘留／火地面火痕 =====
   windRing：每 0.4 秒小額傷害＋輕微聚怪；fireTrail：站上去持續燃燒。
   由 updatePlayerProjectiles 每幀順帶更新（同為戰鬥 tick）。 */
var lingeringZones=[];
function spawnLingeringZone(kind,x,z,r,life){
  var cap=kind==="windRing"?5:14;
  var n=0;lingeringZones.forEach(function(zn){if(zn.kind===kind)n++;});
  if(n>=cap)return;
  lingeringZones.push({kind:kind,x:x,z:z,r:r,life:life,maxLife:life,tickT:0.15,fxT:0});
  if(kind==="fireTrail")groundDecalFx(x,z,"fire",r*1.15);
}
function updateLingeringZones(dt){
  for(var i=lingeringZones.length-1;i>=0;i--){
    var zn=lingeringZones[i];zn.life-=dt;zn.tickT-=dt;zn.fxT-=dt;
    var gy=groundH(zn.x,zn.z);
    if(zn.fxT<=0){
      zn.fxT=0.28;
      if(zn.kind==="windRing"){
        windRing(new THREE.Vector3(zn.x,gy+0.55,zn.z),zn.r,0.5,1.5,0x99f6e4);
        streakFx(zn.x,gy+rand(0.5,1.8),zn.z,rand(0,TAU),0x5eead4,13,2.8,0.4);
      }else{
        elemPillar(zn.x+rand(-0.7,0.7),zn.z+rand(-0.7,0.7),rand(1.6,2.6),0.55,0.7,"fire");
        elemBurst(new THREE.Vector3(zn.x,gy+0.4,zn.z),"fire",6,1.6,0.6,0.4,3.2);
      }
    }
    if(zn.tickT<=0){
      zn.tickT=zn.kind==="windRing"?0.4:0.5;
      enemies.forEach(function(e){
        if(e.dead)return;
        var d=Math.hypot(e.x-zn.x,e.z-zn.z);
        if(d>zn.r+e.def.radius*e.scale)return;
        if(zn.kind==="windRing"){
          damageEnemy(e,totalAtk()*0.35*refineMul(),false,2,
            Math.atan2(e.x-zn.x,e.z-zn.z),"wind");
          if(!e.dead&&!e.def.boss){
            var pullK=0.16*refineSpecMul("wind");
            e.x+=(zn.x-e.x)*pullK;e.z+=(zn.z-e.z)*pullK;
          }
        }else{
          damageEnemy(e,totalAtk()*0.22,false,1,
            Math.atan2(e.x-zn.x,e.z-zn.z),"fire");
          if(!e.dead)applyStatus(e,"fire",1);
        }
      });
    }
    if(zn.life<=0)lingeringZones.splice(i,1);
  }
}
/* ===== 玩家遠程投射物：法器水泡（追蹤／彈跳）／長弓藤蔓箭（直射、可貫穿） ===== */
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
    fxScale:opts.fxScale||1,hitSet:{},grav:opts.grav||0,
    bounceLeft:opts.bounce||0,vineBurst:!!opts.vineBurst});
}
/* 草散射箭落點：小範圍藤蔓竄出綁怪（無額外傷害，靠綁住控場） */
function vineBurstAt(x,z){
  for(var i=0;i<3;i++){
    var a=rand(0,TAU),r=rand(0.4,1.6);
    elemPillar(x+Math.cos(a)*r,z+Math.sin(a)*r,rand(1.8,2.8),0.55,0.9,"grass");
  }
  groundDecalFx(x,z,"grass",1.7);
  enemies.forEach(function(o){
    if(!o.dead&&Math.hypot(o.x-x,o.z-z)<2.3+o.def.radius*o.scale)
      applyStatus(o,"grass",1);
  });
}
function projectileHit(pp,e){
  var crit=pp.crit||Math.random()<critChance(CFG.combat.critRateProjectile);
  damageEnemy(e,pp.dmg*(crit?CFG.combat.critMul:1),crit,pp.knock,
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
  updateLingeringZones(dt);
  for(var i=playerProjectiles.length-1;i>=0;i--){
    var pp=playerProjectiles[i];pp.t+=dt;
    var m=pp.mesh;
    if(pp.homing&&!pp.homing.dead){
      var tx=pp.homing.x-m.position.x,tz=pp.homing.z-m.position.z;
      var ty=(pp.homing.y+1.0*pp.homing.scale)-m.position.y;
      var tl=Math.hypot(tx,ty,tz)||1,sp=pp.vel.length();
      var hk=pp.bounceLeft>0?3.2:5.5;   /* 彈跳水泡弱追蹤 */
      pp.vel.x=lerp(pp.vel.x,tx/tl*sp,1-Math.exp(-dt*hk));
      pp.vel.y=lerp(pp.vel.y,ty/tl*sp,1-Math.exp(-dt*hk));
      pp.vel.z=lerp(pp.vel.z,tz/tl*sp,1-Math.exp(-dt*hk));
    }
    if(pp.grav)pp.vel.y-=pp.grav*dt;
    m.position.addScaledVector(pp.vel,dt);
    if(pp.kind==="arrow"){m.rotation.order="YXZ";
      m.rotation.y=Math.atan2(pp.vel.x,pp.vel.z);
      m.rotation.x=-Math.atan2(pp.vel.y,Math.hypot(pp.vel.x,pp.vel.z)||1);}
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
        if(pp.vineBurst)vineBurstAt(e.x,e.z);
        if(pp.bounceLeft>0&&!pp.pierce){
          /* 彈跳水泡：跳向附近未命中敵人（最多 3 次，傷害逐跳衰減） */
          var nxt=null,nd=9.5;
          enemies.forEach(function(o,oi){
            if(o.dead||pp.hitSet[oi])return;
            var dd=Math.hypot(o.x-m.position.x,o.z-m.position.z);
            if(dd<nd){nd=dd;nxt=o;}
          });
          if(nxt){
            pp.bounceLeft--;pp.dmg*=0.85;pp.homing=nxt;pp.life+=0.9;
            var sp2=Math.max(19,pp.vel.length());
            var ba=Math.atan2(nxt.x-m.position.x,nxt.z-m.position.z);
            pp.vel.set(Math.sin(ba)*sp2,3.4,Math.cos(ba)*sp2);
            ringFx(new THREE.Vector3(e.x,e.y,e.z),0x93c5fd,1.7,0.45,groundH(e.x,e.z)+0.25);
            break;
          }
        }
        if(!pp.pierce){dead=true;break;}
      }
    }
    if(!dead&&m.position.y<=groundH(m.position.x,m.position.z)+0.25){
      elemBurst(m.position.clone(),pp.elem,pp.splash?30:12,2.6,0.55,0.38,3.2);
      if(pp.vineBurst)vineBurstAt(m.position.x,m.position.z);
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
      var bx=target.x+Math.sin(na)*2.05,bz=target.z+Math.cos(na)*2.05;
      startBlink(bx,bz,0.16);
      G.face=Math.atan2(target.x-bx,target.z-bz);
    }else{
      startBlink(G.px+Math.sin(G.face)*3.2,G.pz+Math.cos(G.face)*3.2,0.16);
    }
    if(!reduced)dashGhost(0xfacc15);
    zigzagFx(new THREE.Vector3(ox,oy+1.1,oz),new THREE.Vector3(G.blink.x1,G.py+1.1,G.blink.z1),0xfde047,0.55,0.3);
    zigzagFx(new THREE.Vector3(ox,oy+0.5,oz),new THREE.Vector3(G.blink.x1,G.py+0.5,G.blink.z1),0xa855f7,0.7,0.3);
    elemBurst(new THREE.Vector3(ox,oy+1,oz),"thunder",16,2.6,0.4,0.36,2.4);
    /* blink 推進中不給速度，結束停在目標點 */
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
      for(i=1;i<=3;i++){
        elemPillar(G.px+fx*(1.2+i*1.15),G.pz+fz*(1.2+i*1.15),2.4+i*1.1,0.8,0.85,"fire");
        /* 拖地火痕：持續燃燒地面（站上去吃燃燒） */
        spawnLingeringZone("fireTrail",G.px+fx*(1.2+i*1.15),G.pz+fz*(1.2+i*1.15),1.55,2.4);
      }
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
    case "holyHaloFx":   /* 星芒錘擊軌跡＋羽毛（聖環保留戰技/大招/終結） */
      slashArc(P,G.face,0xfbbf24,1.3,0.45,1,0.32,1.05,1.2);
      spawnShards(new THREE.Vector3(G.px+fx*2.0,G.py+1.35,G.pz+fz*2.0),"light",12,3.4,0.6,1.15,2.6,"radial");
      streakFx(G.px,G.py+1.7,G.pz,G.face+0.35,0xfffbeb,17,3.4,0.4);
      streakFx(G.px,G.py+1.0,G.pz,G.face-0.3,0xfde68a,15,3.0,0.38);
      featherFx(G.px+fx*1.6,G.py+2.6,G.pz+fz*1.6,7,1.3);
      groundSig("light",G.px,G.pz,3.1,1.15);
      elemBurst(front,"light",26,2.8,0.7,0.4,3.6);
      break;
    case "holyOrbitFx":   /* 星芒繞身＋羽毛雨＋一道天降光束（無聖環） */
      shardOrbitFx(G.px,G.py+1.5,G.pz,"light",2.3,11,1.1);
      groundSig("light",G.px,G.pz,4.4,1.45);
      featherFx(G.px,G.py+3.2,G.pz,12,2.0);
      spawnShards(center,"light",14,3.2,0.7,1.1,3.4,"radial");
      elemPillar(G.px,G.pz,5.2,1.15,1.05,"light");
      elemBurst(center,"light",40,3.6,0.8,0.42,4.4);
      break;
    case "holyAscendFx":
      helixFx(G.px,G.py+0.05,G.pz,"light",1.6,3.6,0.85,2.2);
      slashArc(P,G.face,0xfffbeb,1.35,-1.0,-1,0.34,1.8,0.66);
      spawnShards(new THREE.Vector3(G.px+fx*2.2,G.py+2.2,G.pz+fz*2.2),"light",12,3.0,0.65,1.15,3.8,"radial");
      streakFx(G.px,G.py+1.2,G.pz,G.face,0xfde68a,16,3.6,0.42,-0.7);
      featherFx(G.px,G.py+2.8,G.pz,9,1.5);
      groundSig("light",G.px,G.pz,3.0,1.1);
      elemBurst(front,"light",30,2.8,0.72,0.42,5);
      break;
    case "holyPierceFx":
      streakFx(G.px,G.py+1.4,G.pz,G.face,0xfffbeb,20,4.2,0.44);
      streakFx(G.px+px2*0.55,G.py+1.05,G.pz+pz2*0.55,G.face,0xfde68a,18,3.6,0.4);
      spawnShards(new THREE.Vector3(G.px+fx*3.4,G.py+1.4,G.pz+fz*3.4),"light",12,3.2,0.6,1.15,3.0,"radial");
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
    case "orbBounceFx":   /* 彈跳水泡起手（推怪環留給戰技） */
      haloFx(G.px+fx*1.1,G.py+1.5,G.pz+fz*1.1,G.face,0x67e8f9,2.1,0.55);
      helixFx(G.px,G.py+0.05,G.pz,"water",1.5,2.8,0.7,2.4);
      groundSig("water",G.px,G.pz,2.8,0.9);
      elemBurst(new THREE.Vector3(G.px+fx*0.9,G.py+1.5,G.pz+fz*0.9),"water",26,2.8,0.6,0.42,3.6);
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
      slashArc(new THREE.Vector3(G.px,G.py+0.3,G.pz),G.face,sec.color,1.55,0.85,1,0.36,
        se==="wind"?0.4:1.5,se==="wind"?1.7:0.85);
      slashArc(new THREE.Vector3(G.px,G.py+0.3,G.pz),G.face,
        sec.light,1.55,-0.85,-1,0.36,
        se==="wind"?0.4:1.5,se==="wind"?1.7:0.85);
      if(se==="wind")helixFx(G.px,G.py+0.05,G.pz,se,1.9,3.8,0.85,2.8);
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
      finisherState={t:0,face:G.face,boom:false,elem:se,
        cx:(se==="water"||se==="grass")&&target?target.x:null,
        cz:(se==="water"||se==="grass")&&target?target.z:null};
      break;
  }
  swingFx(se,!!st.final,front);   /* 複合揮擊層：碎片＋終結閃光/衝擊環/光源 */
  /* 前踏／滑行／浮空位移 */
  if(!blinked){
    if(st.move==="glide"){
      var side2=(stage%2===0)?1:-1;
      addImpulse(fx*st.lunge*0.62+px2*side2*2.4,fz*st.lunge*0.62+pz2*side2*2.4);
    }else if(st.move==="float"){
      addImpulse(fx*st.lunge,fz*st.lunge);
      if(G.grounded){G.vy=3.4;G.grounded=false;}
    }else{
      addImpulse(fx*st.lunge,fz*st.lunge);
    }
  }
  /* 遠程武器：真的發射投射物，自動瞄準鎖定的最近敵人 */
  if(st.proj){
    var pc=st.proj;
    for(var pi=0;pi<pc.count;pi++){
      var off=pc.count>1?(pi-(pc.count-1)/2)*(pc.spread||0.12):0;
      /* 草雙箭：一高（拋物線）一低（平射） */
      var arcVy=pc.arcPair?(pi===0?4.6:0.1):undefined;
      var arcGrav=pc.arcPair?(pi===0?10:2.5):0;
      firePlayerProjectile(pc.kind,G.face+off,{
        speed:pc.arcPair&&pi===0?pc.speed*0.92:pc.speed,
        vy:arcVy,grav:arcGrav,
        big:pc.big,pierce:pc.pierce,splash:pc.splash||0,
        bounce:pc.bounce||0,vineBurst:pc.vineBurst,
        dmg:totalAtk()*st.mult*rand(CFG.combat.dmgRandProjectile[0],CFG.combat.dmgRandProjectile[1]),knock:st.knock,elem:se,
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
    var crit=Math.random()<critChance(st.final?CFG.combat.critRateFinal:CFG.combat.critRateNormal);
    var dmg=totalAtk()*st.mult*rand(CFG.combat.dmgRandNormal[0],CFG.combat.dmgRandNormal[1])*(crit?CFG.combat.critMul:1);
    damageEnemy(e,dmg,crit,st.knock,G.face,se);
    hitAny=true;
    if(crit)SFX.crit();
    if(e.dead)return;
    applyStatus(e,se,st.final?2:1);
    if(st.pull&&!e.def.boss){
      var pullK2=st.pull*refineSpecMul("wind");
      e.x+=(G.px-e.x)*pullK2;e.z+=(G.pz-e.z)*pullK2;
    }
  });
  if(hitAny){
    SFX.hit();
    if(!reduced){
      G.shake=Math.max(G.shake,clamp(st.mult*0.09,0.07,0.26));
      if(st.final){G.hitStop=Math.max(G.hitStop,CFG.combat.hitStopFinal);if(!reduced)G.fovPunch=Math.max(G.fovPunch||0,CFG.combat.fovPunchFinal);}
    }
  }
  updateComboHud();
}

