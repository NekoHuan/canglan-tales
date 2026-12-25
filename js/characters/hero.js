/* 《蒼嵐物語》js/characters/hero.js — 角色組裝層
   職責：把目前角色的人體 rig（humanoid.js＋各角色模組）與持久部件
   （8 把武器模型/法器/滑翔翼/商店飾品）組裝成 hero 物件，
   供動畫/戰鬥/UI 共用同一介面。切換角色時只重建人體 rig，
   武器與飾品重新掛到新骨架，裝備狀態不丟。
   依賴：humanoid.js 與八位角色模組先載入。對外：hero、buildHero。 */
function buildHero(){
  var white=0xf7f8ff,navy=0x1c2c72,azure=0x2f7bff,
      silver=0xc9d4ea,gold=0xe6b355;
  var flowTargets=[]; /* 飾品次級擺動，掛到目前 rig.flow */
  var weaponR=new THREE.Group();weaponR.position.set(0,-0.235,0.01);
  weaponR.rotation.x=Math.PI/2.15;
  
  var weaponL=new THREE.Group();weaponL.position.set(0,-0.235,0.01);
  
  function bladeMesh(w,len,color,glow,curve){
    var sh=new THREE.Shape(),cv=curve||0;
    sh.moveTo(-w,0);sh.lineTo(w,0);
    sh.quadraticCurveTo(w+cv,len*0.62,w*0.55+cv,len*0.86);
    sh.quadraticCurveTo(w*0.3+cv,len*0.96,cv,len);
    sh.quadraticCurveTo(-w*0.55+cv*0.6,len*0.88,-w*0.85,len*0.55);
    sh.quadraticCurveTo(-w,len*0.3,-w,0);
    /* 加厚＋大倒角：刃面有脊線分面，不再是扁平薄片 */
    var geo=new THREE.ExtrudeGeometry(sh,{depth:0.042,bevelEnabled:true,
      bevelThickness:0.02,bevelSize:0.016,bevelSegments:2,curveSegments:10});
    geo.translate(0,0,-0.021);
    /* 頂點色金屬漸層：刃脊深、刃口亮、近尖更亮，避免整片
       單色塑膠感（截圖薄荷色玩具刃） */
    var base=new THREE.Color(color);
    var dark=base.clone().multiplyScalar(0.42);
    var edge=base.clone().lerp(new THREE.Color(0xffffff),0.55);
    var posA=geo.attributes.position,cols=[],tmpC=new THREE.Color();
    for(var vi=0;vi<posA.count;vi++){
      var fx=Math.min(1,Math.abs(posA.getX(vi)-cv*posA.getY(vi)/len)/w);
      var fy=Math.max(0,Math.min(1,posA.getY(vi)/len));
      tmpC.copy(dark).lerp(edge,Math.pow(fx,1.6)*0.85+fy*0.25);
      cols.push(tmpC.r,tmpC.g,tmpC.b);
    }
    geo.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
    return H.mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,
      metalness:0.82,roughness:0.34,
      emissive:glow,emissiveIntensity:0.35}));
  }
  function gripParts(g,guardColor,gripColor,gemColor,guardW){
    var guard=H.cone(0.055,guardW||0.34,guardColor,0,0.16,0,8);
    guard.scale.z=0.45;guard.rotation.z=Math.PI/2;g.add(guard);
    g.add(H.cyl(0.032,0.032,0.24,gripColor,0,0,0,10));
    [-0.07,0.02].forEach(function(ry){g.add(H.torus(0.035,0.01,silver,0,ry,0));});
    var pom=H.gem(gemColor,0.045,gemColor);pom.position.y=-0.16;g.add(pom);
  }
  var weaponModels={};
  var weaponGlowMats={};
  /* 風・雙短劍：雙手同向正握（左手反握會一上一下，2026-12-24
     使用者截圖回報怪，取消），收窄深青鋼刃＋青色寶石 */
  (function(){
    function dagger(){
      var g=new THREE.Group();
      var b=bladeMesh(0.036,0.58,0x0f9d8a,0x14b8a6,0.045);b.position.y=0.17;b.material.emissiveIntensity=0.30;g.add(b);
      [-1,1].forEach(function(sd){ /* 羽翼護手：三片青綠羽 */
        for(var fi=0;fi<3;fi++){var fe=H.panel(0.20-fi*0.035,0.045,0x0d9488,0x99f6e4,1.5);
          fe.position.set(sd*(0.07+fi*0.035),0.20-fi*0.035,-0.01);
          fe.rotation.z=sd*(1.15+fi*0.28);g.add(fe);}});
      gripParts(g,0x0f766e,0x1c1917,0x2dd4bf,0.20);
      var rib=H.panel(0.20,0.04,0x0f766e,0x5eead4,1.2);
      rib.position.set(0.04,-0.15,0);rib.rotation.z=0.3;g.add(rib);
      g.userData.blade=b;return g;
    }
    var dR=dagger();weaponR.add(dR);   /* 初始武器：預設顯示 */
    var dL=dagger();
    dL.rotation.z=-0.12;weaponL.add(dL);
    weaponModels.daggers=[dR,dL];
    weaponGlowMats.daggers=dR.userData.blade.material;
  })();
  /* 火・雙手大劍：寬厚巨刃、長握把、熔岩核心 */
  (function(){
    var g=new THREE.Group();
    var b=bladeMesh(0.092,1.34,0xc2410c,0xff5a00,0);b.position.y=0.24;b.material.emissiveIntensity=0.42;g.add(b);
    [-1,1].forEach(function(sd){ /* 刃側火焰紋：上竄火舌 */
      [0.55,0.95,1.32].forEach(function(fy,fi){
        var fl=H.cone(0.045-fi*0.008,0.30-fi*0.05,fi%2?0xffd166:0xff7b1c,sd*0.10,fy,0,7);
        fl.scale.z=0.4;fl.rotation.z=-sd*0.55;g.add(fl);});});
    var core=H.cyl(0.02,0.032,1.08,0xff7b1c,0,0.8,0,8);
    core.material=new THREE.MeshBasicMaterial({color:0xff8c1a,transparent:true,opacity:0.85});
    g.add(core);
    gripParts(g,0x9a3412,0x431407,0xffd166,0.52);
    [-1,1].forEach(function(sd){
      var horn=H.cone(0.06,0.3,0xf59e0b,0.26*sd,0.22,0,8);
      horn.scale.z=0.45;horn.rotation.z=-0.9*sd;g.add(horn);
    });
    g.scale.setScalar(1.02);g.visible=false;weaponR.add(g);
    weaponModels.greatsword=g;weaponGlowMats.greatsword=b.material;
  })();
  /* 冰・長槍：長槍桿＋冰晶槍頭＋雪花護手，握點在槍桿下段 */
  (function(){
    var g=new THREE.Group();
    g.add(H.cyl(0.03,0.034,2.05,0x2e7fb8,0,0.55,0,10));
    [0.05,0.62,1.12].forEach(function(sy,si){ /* 桿身冰晶簇 */
      [-1,1].forEach(function(sd){var sh=H.cone(0.035,0.20-si*0.03,0xa5f3fc,sd*0.055,sy,0,6);
        sh.scale.z=0.55;sh.rotation.z=-sd*0.9;g.add(sh);});});
    [-0.3,0.25,0.8].forEach(function(ry){g.add(H.torus(0.037,0.011,silver,0,ry,0));});
    var tip=H.mesh(new THREE.ConeGeometry(0.075,0.62,6),
      new THREE.MeshStandardMaterial({color:0x9fdcf5,metalness:0.75,
        roughness:0.3,emissive:0x0284c7,emissiveIntensity:0.35}));
    tip.position.y=1.86;g.add(tip);
    var tipGem=H.gem(0x38bdf8,0.06,0x0284c7);tipGem.position.y=1.52;g.add(tipGem);
    [-1,1].forEach(function(sd){
      var wing=H.cone(0.055,0.3,0xbae6fd,0.13*sd,1.42,0,6);
      wing.scale.z=0.4;wing.rotation.z=-1.25*sd;g.add(wing);
      var rib=H.panel(0.34,0.055,0x0369a1,0x7dd3fc,1.3);
      rib.position.set(0.05*sd,1.38,0);rib.rotation.z=0.28*sd;g.add(rib);
    });
    var butt=H.gem(0xa5f3fc,0.045,0x38bdf8);butt.position.y=-0.52;g.add(butt);
    g.visible=false;weaponR.add(g);
    weaponModels.spear=g;weaponGlowMats.spear=tip.material;
  })();
  /* 雷・太刀：細長微彎刀身、圓鍔、纏繩握把（無刀鞘） */
  (function(){
    var g=new THREE.Group();
    var b=bladeMesh(0.027,1.02,0x8b5cc7,0xa855f7,0.09);b.position.y=0.2;b.material.emissiveIntensity=0.34;g.add(b);
    for(var zi=0;zi<5;zi++){ /* 刃面紫電弧：折線電光段 */
      var seg=H.cyl(0.008,0.008,0.20,0xe9d5ff,(zi%2?0.035:-0.01)+zi*0.012,0.38+zi*0.17,0.035,5);
      seg.material=new THREE.MeshBasicMaterial({color:0xd8b4fe});
      seg.rotation.z=(zi%2?-0.65:0.65);g.add(seg);}
    var tsuba=H.cyl(0.085,0.085,0.026,0x4c1d95,0,0.17,0,18);g.add(tsuba);
    g.add(H.cyl(0.03,0.03,0.28,0x1e1b2e,0,0,0,10));
    [-0.09,-0.02,0.05].forEach(function(ry){g.add(H.torus(0.037,0.009,0xa855f7,0,ry,0));});
    var pom=H.gem(0xa855f7,0.036,0x7e22ce);pom.position.y=-0.18;g.add(pom);
    g.visible=false;weaponR.add(g);
    weaponModels.katana=g;weaponGlowMats.katana=b.material;
  })();
  /* 水・法器：浮空水晶球＋金環＋環繞小水滴（掛軀幹，不握在手上） */
  var orbFloat=new THREE.Group();orbFloat.position.set(0.46,0.82,0.12);
  var orbSpin=new THREE.Group();orbFloat.add(orbSpin);
  (function(){
    var ball=H.mesh(new THREE.SphereGeometry(0.17,24,18),
      new THREE.MeshPhongMaterial({color:0x60a5fa,transparent:true,opacity:0.72,
        shininess:140,specular:0xffffff,emissive:0x2563eb,emissiveIntensity:0.65}));
    orbSpin.add(ball);
    var core=H.mesh(new THREE.OctahedronGeometry(0.085),
      new THREE.MeshStandardMaterial({color:0xbfdbfe,emissive:0x3b82f6,
        emissiveIntensity:1.5,roughness:0.2}));
    orbSpin.add(core);
    var ring=H.mesh(new THREE.TorusGeometry(0.25,0.022,10,36),H.toon(gold));
    ring.rotation.x=Math.PI/2.4;orbSpin.add(ring);
    var ring2=H.mesh(new THREE.TorusGeometry(0.29,0.013,8,36),H.toon(silver));
    ring2.rotation.x=Math.PI/1.7;ring2.rotation.y=0.6;orbSpin.add(ring2);
    for(var i=0;i<3;i++){
      var a=i/3*TAU;
      var drop=H.mesh(new THREE.SphereGeometry(0.045,12,10),
        new THREE.MeshStandardMaterial({color:0x93c5fd,emissive:0x2563eb,
          emissiveIntensity:1.1,roughness:0.2}));
      drop.position.set(Math.cos(a)*0.3,Math.sin(a*2)*0.06,Math.sin(a)*0.3);
      drop.scale.y=1.35;orbSpin.add(drop);
    }
    [0,1].forEach(function(wi){ /* 波紋環 */
      var wv=H.mesh(new THREE.TorusGeometry(0.21+wi*0.07,0.012,8,40),
        new THREE.MeshBasicMaterial({color:0x7dd3fc,transparent:true,opacity:0.75-wi*0.25}));
      wv.rotation.x=Math.PI/2+wi*0.35;wv.position.y=-0.14-wi*0.07;orbSpin.add(wv);});
    for(var bi=0;bi<6;bi++){var ba=bi/6*TAU; /* 環繞泡泡 */
      var bb=H.mesh(new THREE.SphereGeometry(0.022+(bi%3)*0.01,10,8),
        new THREE.MeshPhongMaterial({color:0xbae6fd,transparent:true,opacity:0.65,
          shininess:160,specular:0xffffff,emissive:0x0284c7,emissiveIntensity:0.5}));
      bb.position.set(Math.cos(ba)*0.34,Math.sin(ba*3)*0.12,Math.sin(ba)*0.34);orbSpin.add(bb);}
    orbFloat.visible=false;
    weaponModels.orb=orbFloat;weaponGlowMats.orb=ball.material;
  })();
  /* 草・長弓：左手持弓，彎曲弓臂＋弓弦＋葉飾，箭在拉弓時出現 */
  var bowArrow=null;
  (function(){
    var g=new THREE.Group();
    var limbMat=H.toon(0x2f7a3d);
    [-1,1].forEach(function(sd){
      var limb=H.mesh(new THREE.TorusGeometry(0.62,0.035,8,20,1.5),limbMat,0,0,0);
      limb.rotation.z=sd>0?-0.35:Math.PI+0.35;
      limb.position.y=sd*0.08;g.add(limb);
      var tipG=H.gem(0x22c55e,0.04,0x16a34a);
      tipG.position.set(0.1,sd*0.72,0);g.add(tipG);
      var leaf=H.panel(0.2,0.07,0x16a34a,0x86efac,1.6);
      leaf.position.set(0.16,sd*0.42,0);leaf.rotation.z=sd*0.9;g.add(leaf);
    });
    [-0.55,-0.28,0.28,0.55].forEach(function(vy,vi){ /* 藤蔓纏弓+葉 */
      var vn=H.torus(0.045,0.011,0x22c55e,0.02,vy,0);vn.rotation.x=0.5;g.add(vn);
      var lf=H.panel(0.16,0.06,0x16a34a,0xbbf7d0,1.6);
      lf.position.set(0.13,vy+0.05,0);lf.rotation.z=(vi%2?2.2:0.9);g.add(lf);
      if(vi%2){var fw=H.gem(0xfbcfe8,0.032,0xec4899);fw.position.set(0.1,vy-0.06,0.03);g.add(fw);}});
    g.add(H.cyl(0.042,0.042,0.22,0x14532d,0,0,0,10));
    var centerGem=H.gem(0x4ade80,0.055,0x16a34a);
    centerGem.position.set(0.05,0,0);g.add(centerGem);
    var string=H.mesh(new THREE.CylinderGeometry(0.006,0.006,1.42,5),
      new THREE.MeshBasicMaterial({color:0xfef9c3}),0.1,0,0);
    g.add(string);
    bowArrow=new THREE.Group();
    var shaft=H.cyl(0.014,0.014,0.85,0x8a5a33,0,0,0,7);
    shaft.rotation.z=Math.PI/2;bowArrow.add(shaft);
    var head2=H.cone(0.035,0.14,0x4ade80,0.48,0,0,7);
    head2.rotation.z=-Math.PI/2;bowArrow.add(head2);
    [-1,1].forEach(function(sd){
      var fl=H.panel(0.14,0.05,0x16a34a,0xbbf7d0,1.4);
      fl.position.set(-0.36,0,0.02*sd);fl.rotation.z=1.35;fl.rotation.y=sd*0.7;
      bowArrow.add(fl);
    });
    bowArrow.position.set(0.1,0,0);bowArrow.visible=false;g.add(bowArrow);
    g.rotation.x=0.15;g.visible=false;weaponL.add(g);
    weaponModels.bow=g;weaponGlowMats.bow=centerGem.material;
  })();
  /* 岩・大錘：長柄＋巨大石錘頭＋熔紋寶石 */
  (function(){
    var g=new THREE.Group();
    g.add(H.cyl(0.036,0.042,1.35,0x5b3a1e,0,0.42,0,10));
    [-0.12,0.05,0.55].forEach(function(ry){g.add(H.torus(0.045,0.012,0x78716c,0,ry,0));});
    var headG2=new THREE.Group();headG2.position.y=1.18;g.add(headG2);
    var stoneMat=new THREE.MeshStandardMaterial({color:0x9a7a4e,roughness:0.95,
      emissive:0xb45309,emissiveIntensity:0.35,flatShading:true});
    var head3=H.mesh(new THREE.DodecahedronGeometry(0.34,0),stoneMat,0,0,0);
    head3.scale.set(1.35,1,1);headG2.add(head3);
    [-1,1].forEach(function(sd){
      var cap=H.mesh(new THREE.CylinderGeometry(0.24,0.28,0.14,8),H.toon(0x57534e),0.44*sd,0,0);
      cap.rotation.z=Math.PI/2;headG2.add(cap);
      var spike=H.cone(0.07,0.22,0xa8a29e,0.58*sd,0,0,6);
      spike.rotation.z=-Math.PI/2*sd;headG2.add(spike);
    });
    var crack=H.gem(0xf59e0b,0.09,0xd97706);crack.position.set(0,0.1,0.3);headG2.add(crack);
    [-0.18,0.05,0.24].forEach(function(vx,vi){ /* 金紋礦脈 */
      var vein=H.cyl(0.014,0.014,0.42-vi*0.07,0xfbbf24,vx,0.02,0.30,6);
      vein.material=new THREE.MeshBasicMaterial({color:0xfcd34d});
      vein.rotation.z=0.7-vi*0.55;headG2.add(vein);});
    [-1,1].forEach(function(sd){var rk=H.cone(0.09,0.26,0xb08954,sd*0.22,0.34,0,6);
      rk.rotation.z=-sd*0.5;headG2.add(rk);});
    var pom2=H.sph(0.055,0x57534e,0,-0.3,0);g.add(pom2);
    g.visible=false;weaponR.add(g);
    weaponModels.hammer=g;weaponGlowMats.hammer=stoneMat;
  })();
  /* 光・聖錘權杖：金柄＋聖光錘頭＋星星寶石＋小翅膀 */
  (function(){
    var g=new THREE.Group();
    g.add(H.cyl(0.032,0.036,1.15,gold,0,0.4,0,10));
    [-0.1,0.12,0.62].forEach(function(ry){g.add(H.torus(0.04,0.011,white,0,ry,0));});
    var headG3=new THREE.Group();headG3.position.y=1.08;g.add(headG3);
    var maceMat=new THREE.MeshStandardMaterial({color:0xfff3c4,roughness:0.25,
      metalness:0.55,emissive:0xf59e0b,emissiveIntensity:0.55});
    var ball2=H.mesh(new THREE.SphereGeometry(0.21,20,16),maceMat,0,0,0);
    ball2.scale.set(1.25,0.95,0.95);headG3.add(ball2);
    for(var i=0;i<6;i++){
      var a=i/6*TAU;
      var fl2=H.cone(0.055,0.24,white,Math.cos(a)*0.27,Math.sin(a)*0.2,0,6);
      fl2.rotation.z=a-Math.PI/2;headG3.add(fl2);
    }
    [-1,1].forEach(function(sd){
      var wing=H.panel(0.34,0.13,white,0xfde68a,1.2);
      wing.position.set(0.2*sd,0.12,-0.05);wing.rotation.z=sd*1.9;headG3.add(wing);
    });
    var star=H.gem(0xfff7d6,0.1,0xfbbf24);star.position.y=0.34;star.scale.y=1.5;headG3.add(star);
    var pom3=H.gem(0xfbbf24,0.045,0xf59e0b);pom3.position.y=-0.24;g.add(pom3);
    g.visible=false;weaponR.add(g);
    weaponModels.mace=g;weaponGlowMats.mace=maceMat;
  })();
  var curWeaponType="daggers";
  /* VRM 模式逐把校正：scale 把原始模型（雙短劍全長 1.13m、
     大劍 2.01m、長槍 2.74m…）縮到合理尺寸（短劍約 0.50m、
     大劍/錘約 1.05m 不過身高 2/3、長槍約 1.44m、弓高約
     1.10m）；gripY 是握把中心在武器局部 Y 的位置，同步時
     對齊掌心。tweak 為額外旋轉（弓弦朝向射手）。 */
  /* tilt：刃向由指節方向往手指方向傾的弧度。待機雙臂垂放時
     短劍刃朝前下（雙手一致）、長武器斜前、弓往上立直。 */
  var WEAPON_VRM={
    daggers:{scale:0.46,gripY:0,tilt:1.12},
    greatsword:{scale:0.55,gripY:0,tilt:0.85},
    spear:{scale:0.50,gripY:-0.05,tilt:0.8},
    katana:{scale:0.58,gripY:0,tilt:1.02},
    orb:{scale:0.73,gripY:0,tilt:0},
    bow:{scale:0.68,gripY:0,tilt:-0.55,tweak:[0,Math.PI,0]},
    hammer:{scale:0.52,gripY:-0.02,tilt:0.85},
    mace:{scale:0.57,gripY:0,tilt:0.85}
  };
  function applyWeaponScale(){
    var on=(typeof vrmModel!=="undefined"&&vrmModel);
    var cfg=WEAPON_VRM[curWeaponType]||{scale:0.6};
    var s=on?cfg.scale:1;
    weaponR.scale.setScalar(s);weaponL.scale.setScalar(s);
    orbFloat.scale.setScalar(on?(WEAPON_VRM.orb.scale):1);
  }
  /* 選角預覽只看人：武器根節點（含法器及其發光材質）全隱藏；
     切換角色/武器時 setWeaponType 仍尊重此旗標，離開選角才還原。 */
  var weaponsHidden=false;
  function setWeaponType(type){
    curWeaponType=type||"daggers";
    applyWeaponScale();
    Object.keys(weaponModels).forEach(function(k){
      var m=weaponModels[k];
      if(Array.isArray(m))m.forEach(function(o){o.visible=(k===curWeaponType);});
      else m.visible=(k===curWeaponType);
    });
    if(bowArrow)bowArrow.visible=false;
    weaponR.visible=!weaponsHidden;
    weaponL.visible=!weaponsHidden;
    if(weaponsHidden){orbFloat.visible=false;}
  }

  var accGroups={};
  (function buildAccessories(){
    /* 粉紅大蝴蝶結：左耳 */
    var bowG=H.bow(0xff8fab,0xffc2d4,1.25);
    bowG.position.set(-0.30,0.42,0.10);bowG.rotation.set(-0.15,-0.35,0.3);
    bowG.visible=false;flowTargets.push([bowG,2.6,0.35]);
    accGroups.acc_bow=bowG;
    /* 金鈴鐺項圈：脖子前方，鈴鐺會晃 */
    var bellG=new THREE.Group();
    var collar=H.torus(0.115,0.026,0xdc2626,0,0.60,0.01);
    collar.rotation.x=Math.PI/2-0.35;bellG.add(collar);
    var bell=H.sph(0.055,gold,0,0.50,0.155,1,0.92,1);bellG.add(bell);
    bellG.add(H.sph(0.018,0x92400e,0,0.462,0.185));
    var bellBand=H.torus(0.056,0.008,0xb45309,0,0.50,0.155);
    bellBand.rotation.x=0.5;bellG.add(bellBand);
    bellG.visible=false;
    accGroups.acc_bell=bellG;
    /* 疾風羽飾：右耳三片青色羽毛 */
    var featherG=new THREE.Group();
    featherG.position.set(0.33,0.44,0.02);
    [[0,0.30,0x2dd4bf,-0.5],[0.05,0.24,0x99f6e4,-0.95],[-0.05,0.22,0x14b8a6,-0.15]].forEach(function(f){
      var fe=H.panel(f[1],0.085,f[2],0xecfdf5,1.6);
      fe.position.set(f[0],0.02,0);fe.rotation.z=f[3]+Math.PI;fe.rotation.y=0.3;
      featherG.add(fe);
    });
    var fgem=H.gem(0x2dd4bf,0.026,0x0d9488);fgem.position.set(0,0.03,0.04);featherG.add(fgem);
    featherG.visible=false;flowTargets.push([featherG,0.6,0.5]);
    accGroups.acc_feather=featherG;
    /* 星石耳環：左耳垂下的紫色星星（發光） */
    var starG=new THREE.Group();
    starG.position.set(-0.345,0.34,0.05);
    starG.add(H.cyl(0.006,0.006,0.13,silver,0,-0.05,0,6));
    var starMesh=H.mesh(new THREE.OctahedronGeometry(0.055),
      new THREE.MeshStandardMaterial({color:0xc4b5fd,emissive:0x8b5cf6,emissiveIntensity:1.3,roughness:0.2}));
    starMesh.position.y=-0.16;starMesh.scale.y=1.35;starG.add(starMesh);
    var star2=H.mesh(new THREE.OctahedronGeometry(0.032),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xf59e0b,emissiveIntensity:1.1,roughness:0.2}));
    star2.position.set(0.05,-0.10,0.01);starG.add(star2);
    starG.visible=false;flowTargets.push([starG,4.1,0.6]);
    accGroups.acc_star=starG;
    /* 月亮髮夾：額頭側金色月亮＋小星星 */
    var moonG=new THREE.Group();
    moonG.position.set(0.20,0.47,0.20);moonG.rotation.set(-0.3,0.45,-0.4);
    var moon=H.mesh(new THREE.TorusGeometry(0.062,0.026,10,24,Math.PI*1.45),
      new THREE.MeshStandardMaterial({color:0xfde68a,emissive:0xd97706,emissiveIntensity:0.55,roughness:0.3,metalness:0.4}));
    moon.rotation.z=2.2;moonG.add(moon);
    var mstar=H.mesh(new THREE.OctahedronGeometry(0.034),
      new THREE.MeshStandardMaterial({color:0xfff7d6,emissive:0xfbbf24,emissiveIntensity:1.2,roughness:0.2}));
    mstar.position.set(0.075,0.055,0.01);moonG.add(mstar);
    moonG.visible=false;flowTargets.push([moonG,1.8,0.3]);
    accGroups.acc_moon=moonG;
  })();
  var glider=new THREE.Group();glider.position.set(0,0.46,-0.16);glider.visible=false;
  [-1,1].forEach(function(s){
    var wing=H.panel(1.85,0.62,white,0xbcd2ff,0.5);
    wing.position.set(0.08*s,0,0);
    wing.rotation.z=s*1.42;wing.rotation.y=s*0.12;
    glider.add(wing);
    var wing2=H.panel(1.30,0.44,navy,azure,0.5);
    wing2.position.set(0.06*s,-0.14,-0.05);
    wing2.rotation.z=s*1.30;
    glider.add(wing2);
    glider.add(H.piping([[0,0.02,0.02],[0.95*s,0.28,0.02],[1.78*s,0.10,0.02]],0.018,silver));
  });
  

  function recolorPanel(m,len,cTop,cBot){
    var pos=m.geometry.attributes.position,cols=[];
    var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
    for(var i=0;i<pos.count;i++){
      var f=clamp(-pos.getY(i)/len,0,1);
      tmp.copy(a).lerp(b,f*f*(3-2*f));
      cols.push(tmp.r,tmp.g,tmp.b);
    }
    m.geometry.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
    m.geometry.attributes.color.needsUpdate=true;
  }
  var group=new THREE.Group();
  var rig=null,currentId=null;

  /* ===== 現成模型（CC0 VRoid）切換 =====
     程序 rig 只作骨骼姿勢來源、永遠不可見；畫面永遠只顯示正式
     VRM 模型並每幀 retarget。武器/飾品仍掛 proxy 樞紐
     （動畫邏輯不改），只把位置同步到對應骨骼錨點。 */
  var vrmModel=null,vrmRetarget=null,vrmForId=null,vrmToken=0;
  var vrmBuiltCache={},vrmPending=false,vrmFade=1,vrmFadeMats=[],vrmPendingSince=0,proxyShown=false;
  var vrmReadyWaiters=[]; /* 等正式模型就緒才進世界 */
  var modelLoadArmed=false; /* 載入瘦身：init 確認存檔角色前不抓任何模型，
     只載上次玩的那位；另一位等選角切換才載（載入中等待） */
  function setModelLoading(on){
    var el=document.getElementById("modelLoading");
    if(el)el.classList.toggle("on",!!on);
  }
  /* 程序人偶永遠不可見：載入中隱藏全部程序網格（含武器飾品） */
  function setRigMeshesVisible(v){
    if(!v)proxyShown=false;
    if(!rig)return;
    rig.group.traverse(function(o){if(o.isMesh)o.visible=v;});
  }
  function persistentRoots(){
    var roots=[weaponR,weaponL,orbFloat,glider];
    Object.keys(accGroups).forEach(function(k){roots.push(accGroups[k]);});
    return roots;
  }
  function setProxyVisible(v){
    proxyShown=!!v;
    if(!rig)return;
    var roots=persistentRoots();
    rig.group.traverse(function(o){
      if(!o.isMesh)return;
      var n=o,keep=false;
      while(n){if(roots.indexOf(n)>=0){keep=true;break;}n=n.parent;}
      if(!keep)o.visible=v;
    });
  }
  function detachVrm(){
    if(vrmModel&&vrmModel.group.parent)
      vrmModel.group.parent.remove(vrmModel.group);
    vrmModel=null;vrmRetarget=null;vrmForId=null;
    applyWeaponScale();
    setProxyVisible(false);
    /* 載入期間隱藏過的武器/飾品網格還原（群組旗標再決定露不露） */
    persistentRoots().forEach(function(r){
      r.traverse(function(o){if(o.isMesh)o.visible=true;});
    });
    setWeaponType(curWeaponType); /* 程序人偶永遠不可見 */
  }
  function attachVrm(def,model){
    detachVrm();
    vrmModel=model;vrmForId=def.id;
    /* 可見性保證：掛載即強制可見、位置歸零、縮放合理，不留白點 */
    model.group.visible=true;
    model.group.position.set(0,0,0);
    if(!(model.group.scale.x>0.2&&model.group.scale.x<5))
      model.group.scale.setScalar(1);
    model.group.traverse(function(o){o.visible=true;});
    group.add(model.group);
    /* proxy 樞紐世界旋轉需先以目前姿勢建立參考；retarget 內部
       以 A-pose 與 proxy 目前旋轉為參考，選角/待機姿勢接近中立 */
    vrmRetarget=createVrmRetarget(model,rig,group);
    if(vrmRetarget.setFist)vrmRetarget.setFist(!weaponsHidden);
    /* 武器逐把縮放至合理尺寸（見 WEAPON_VRM） */
    applyWeaponScale();
    setProxyVisible(false);
    /* 不做淡入：半透明材質先隱形、描邊殼先露會變白色斑點；
       模型就緒直接完整顯示 */
    vrmFade=1;vrmFadeMats=[];
    model.group.traverse(function(o){
      var mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
      mats.forEach(function(m){
        if(vrmFadeMats.indexOf(m)<0){
          m.userData._fadeTransparent=m.transparent;
          m.userData._fadeOpacity=m.opacity;
          /* 不透明材質不開 transparent：開了會深度排序破圖變白色幽靈斑點 */
          m.opacity=m.userData._fadeOpacity==null?1:m.userData._fadeOpacity;
        }
      });
    });
    flushModelWaiters(def.id);
  }
  function flushModelWaiters(id){
    var rest=[];
    vrmReadyWaiters.forEach(function(w){
      if(w.id===id)w.cb();else rest.push(w);
    });
    vrmReadyWaiters=rest;
  }
  function modelReady(id){
    return !!vrmModel&&vrmForId===(id||currentId);
  }
  function whenModelReady(id,cb){
    id=id||currentId;
    if(modelReady(id)){cb();return;}
    vrmReadyWaiters.push({id:id,cb:cb});
    /* 所選角色尚未在載入就立刻啟動（快取已建好則直接掛載） */
    if(currentId===id&&!vrmPending)tryLoadVrm({id:id,name:id});
  }
  function tryLoadVrm(def){
    var token=++vrmToken;
    if(!modelLoadArmed){ /* 尚未確認要玩哪位：先隱藏＋載入中，不抓模型檔 */
      vrmPending=true;setRigMeshesVisible(false);setModelLoading(true);return;
    }
    if(typeof VRM_MODEL_IDS==="undefined"||!VRM_MODEL_IDS[def.id]){
      vrmPending=false;setModelLoading(false);setProxyVisible(false);return;
    }
    if(vrmBuiltCache[def.id]){
      vrmPending=false;setModelLoading(false);
      attachVrm(def,vrmBuiltCache[def.id]);return;
    }
    /* 未就緒：程序人偶保持隱藏、顯示轉圈；進世界由按鈕等待
       正式模型就緒，世界中永遠只顯示正式模型 */
    vrmPending=true;vrmPendingSince=performance.now();
    setRigMeshesVisible(false);setModelLoading(true);
    loadVrmData(def.id,null,function(err,data){
      var model=null;
      if(!err&&data){
        try{model=buildVrmModel(data);vrmBuiltCache[def.id]=model;}
        catch(e){model=null;}
      }
      if(token!==vrmToken)return; /* 已切換角色，丟棄（快取保留） */
      vrmPending=false;setModelLoading(false);
      if(model&&currentId===def.id)attachVrm(def,model);
      else if(currentId===def.id){
        /* 載入失敗不露程序人偶：保持隱藏並自動重試正式模型 */
        setProxyVisible(false);setModelLoading(true);
        if(typeof toast==="function")toast("模型載入失敗，正在重試…");
        setTimeout(function(){
          if(currentId===def.id&&!vrmModel&&!vrmPending)tryLoadVrm(def);
        },1500);
      }
    });
  }
  /* 只預載上次玩的那位（資料＋建模先完成）；另一位選角切換時
     才由 tryLoadVrm 按需載入，期間顯示載入中、永不露程序人偶 */
  function preloadCharacters(id){
    if(typeof VRM_MODEL_IDS==="undefined"||!VRM_MODEL_IDS[id])return;
    if(vrmBuiltCache[id])return;
    loadVrmData(id,null,function(err,data){
      if(err||!data||vrmBuiltCache[id])return;
      try{
        vrmBuiltCache[id]=buildVrmModel(data);
        if(currentId===id&&vrmPending)tryLoadVrm({id:id,name:id});
      }catch(e){}
    });
  }
  /* init 讀完存檔後呼叫：確認角色才開始載模型，且只載這一位 */
  function armModelLoad(id){
    modelLoadArmed=true;
    if(currentId!==id&&typeof charById==="function")
      hero.setCharacterVisual(charById(id)); /* 與存檔角色對齊才載 */
    else tryLoadVrm({id:id,name:id});
    preloadCharacters(id);
  }
  function syncAttachment(obj,bone,offset){
    if(!obj||!bone||!obj.parent)return;
    var desired=new THREE.Vector3();
    bone.getWorldPosition(desired);
    if(offset){
      var gq=group.getWorldQuaternion(new THREE.Quaternion());
      var gs=group.getWorldScale(new THREE.Vector3()).x||1;
      desired.add(offset.clone().multiplyScalar(gs).applyQuaternion(gq));
    }
    obj.parent.updateWorldMatrix(true,false);
    obj.position.copy(obj.parent.worldToLocal(desired));
  }
  /* 武器握持同步：握把中心對齊掌心（手腕->中指根 55%）。
     刃向（武器局部 +Y）以指節線（小指根->食指根，朝拇指側）
     為準再往手指方向傾 tilt：拇指骨位置左右鏡像會讓雙刃
     向內 splay 夾角約 49°，指節線左右夾角僅約 6°（node
     量測四位一致），雙手刃向才一致。刃寬（+X）沿手指方向、
     刃面法線（+Z）= X×Y。side 為 VRM 側別：proxy weaponR
     （+x 側）對 VRM leftHand，weaponL 對 right。 */
  function syncWeapon(obj,side){
    if(!obj||!obj.parent||!vrmModel)return;
    var b=vrmModel.bones;
    var hand=b[side+"Hand"],mid=b[side+"MiddleProximal"],
        idx=b[side+"IndexProximal"],lit=b[side+"LittleProximal"];
    if(!hand||!mid||!idx||!lit)return;
    var wrist=hand.getWorldPosition(new THREE.Vector3());
    var midP=mid.getWorldPosition(new THREE.Vector3());
    var palm=wrist.clone().lerp(midP,0.55);
    var a=midP.clone().sub(wrist).normalize(); /* 手指方向 */
    var cfg0=WEAPON_VRM[curWeaponType]||{tilt:0.6};
    var t=idx.getWorldPosition(new THREE.Vector3())
      .sub(lit.getWorldPosition(new THREE.Vector3()));
    t.addScaledVector(a,-t.dot(a)).normalize(); /* 指節線->拇指側 */
    if(t.lengthSq()<0.5)return;
    var tilt=cfg0.tilt||0;
    t.multiplyScalar(Math.cos(tilt))
     .addScaledVector(a,Math.sin(tilt)).normalize(); /* 刃向 */
    /* 刃寬軸改取與刃向正交的手指方向分量，保持正交基底 */
    var x=a.clone().addScaledVector(t,-a.dot(t)).normalize();
    var z=new THREE.Vector3().crossVectors(x,t).normalize();
    var m=new THREE.Matrix4().makeBasis(x,t,z);
    var desiredQ=new THREE.Quaternion().setFromRotationMatrix(m);
    var cfg=WEAPON_VRM[curWeaponType]||{scale:0.6,gripY:0};
    if(cfg.tweak)desiredQ.multiply(new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(cfg.tweak[0],cfg.tweak[1],cfg.tweak[2])));
    var gs=group.getWorldScale(new THREE.Vector3()).x||1;
    var bladeDir=new THREE.Vector3(0,1,0).applyQuaternion(desiredQ);
    var origin=palm.addScaledVector(bladeDir,
      -(cfg.gripY||0)*obj.scale.x*gs);
    obj.parent.updateWorldMatrix(true,false);
    obj.position.copy(obj.parent.worldToLocal(origin));
    var parentQ=obj.parent.getWorldQuaternion(new THREE.Quaternion());
    obj.quaternion.copy(parentQ.invert().multiply(desiredQ));
  }

  var hero={group:group,baseScale:1.05,
    weaponR:weaponR,weaponL:weaponL,orbFloat:orbFloat,orbSpin:orbSpin,
    bowArrow:bowArrow,weaponGlowMats:weaponGlowMats,
    weaponModels:weaponModels,accGroups:accGroups,glider:glider,
    weaponType:function(){return curWeaponType;},
    setWeaponVisual:function(v,type){setWeaponType(type);},
    setWeaponsHidden:function(hidden){
      weaponsHidden=!!hidden;
      setWeaponType(curWeaponType);
      if(vrmRetarget&&vrmRetarget.setFist)vrmRetarget.setFist(!weaponsHidden);
    },
    weaponsHidden:function(){return weaponsHidden;},
    setCloakVisual:function(v){
      if(!rig)return;
      recolorPanel(rig.cloak,0.62,v.top,v.bot);
      recolorPanel(rig.cloakIn,0.54,v.inTop,v.inBot);
      rig.cloakGems.forEach(function(gm){
        gm.material.color=new THREE.Color(v.gem);
        gm.material.emissive=new THREE.Color(v.gem);
      });
      rig.cape.scale.set(v.sx||1,v.sy||1,1);
    },
    setAccessoryVisual:function(id){
      Object.keys(accGroups).forEach(function(k){
        accGroups[k].visible=(k===id);});
    },
    setCharacterVisual:function(def){
      if(!def)return;
      if(rig&&currentId===def.id)return;
      detachVrm();vrmToken++;
      /* 摘下持久部件，重建人體 rig 後重新掛上 */
      [weaponR,weaponL,orbFloat,glider].forEach(function(o){
        if(o.parent)o.parent.remove(o);});
      Object.keys(accGroups).forEach(function(k){
        var o=accGroups[k];if(o.parent)o.parent.remove(o);});
      if(rig){group.remove(rig.group);rig.dispose();}
      rig=buildHumanoid(def);currentId=def.id;
      group.add(rig.group);
      rig.foreR.add(weaponR);rig.foreL.add(weaponL);
      rig.torso.add(orbFloat);
      rig.torso.add(glider);
      accGroups.acc_bow.position.set(-0.20,0.42,0.08);
      rig.head.add(accGroups.acc_bow);
      rig.torso.add(accGroups.acc_bell);
      accGroups.acc_feather.position.set(0.22,0.44,0.0);
      rig.head.add(accGroups.acc_feather);
      accGroups.acc_star.position.set(-0.23,0.30,0.04);
      rig.head.add(accGroups.acc_star);
      accGroups.acc_moon.position.set(0.14,0.45,0.15);
      rig.head.add(accGroups.acc_moon);
      flowTargets.forEach(function(f){rig.addFlow(f[0],f[1],f[2]);});
      hero.hips=rig.hips;hero.torso=rig.torso;hero.head=rig.head;
      hero.armL=rig.armL;hero.armR=rig.armR;
      hero.foreL=rig.foreL;hero.foreR=rig.foreR;
      hero.legL=rig.legL;hero.legR=rig.legR;
      hero.shinL=rig.shinL;hero.shinR=rig.shinR;
      hero.skirt=rig.skirt;hero.skirtTrim=rig.skirtTrim;
      hero.cape=rig.cape;hero.gem=rig.gem;hero.tails=rig.tails;
      hero.flow=rig.flow;hero.tick=rig.tick;
      hero.baseScale=def.scale||1.05;
      group.scale.setScalar(hero.baseScale);
      setWeaponType(curWeaponType);
      tryLoadVrm(def);
    },
    species:function(){return currentId;},
    charId:function(){return currentId;},
    vrmActive:function(){return !!vrmModel;},
    preloadCharacters:preloadCharacters,armModelLoad:armModelLoad,
    modelReady:modelReady,
    whenModelReady:whenModelReady,
    updateVrm:function(dt){
      /* 每幀保證：正式模型可見、程序人偶永遠不可見 */
      group.visible=true;
      if(!(group.scale.x>0.3&&group.scale.x<4)||!isFinite(group.scale.x))
        group.scale.setScalar(hero.baseScale||1.05);
      if(vrmModel){
        if(vrmModel.group.parent!==group)group.add(vrmModel.group);
        vrmModel.group.visible=true;
        if(!(vrmModel.group.scale.x>0.2&&vrmModel.group.scale.x<5))
          vrmModel.group.scale.setScalar(1);
      }
      if(proxyShown)setProxyVisible(false); /* 程序人偶永遠不可見 */
      if(vrmFade<1){
        var fdt=(isFinite(dt)&&dt>0)?Math.min(dt,0.05):1/60;
        vrmFade=Math.min(1,vrmFade+fdt/0.28);
        vrmFadeMats.forEach(function(m){
          m.opacity=(m.userData._fadeOpacity==null?1:m.userData._fadeOpacity)*vrmFade;
          if(vrmFade>=1){m.opacity=m.userData._fadeOpacity==null?1:m.userData._fadeOpacity;
            m.transparent=!!m.userData._fadeTransparent;}
        });
        if(vrmFade>=1)vrmFadeMats=[];
      }
      if(!vrmModel||!vrmRetarget)return;
      vrmRetarget.update(dt,null);
      group.updateMatrixWorld(true);
      var b=vrmModel.bones;
      syncWeapon(weaponR,"left");
      syncWeapon(weaponL,"right");
      /* 偏移以 VRM 骨骼實測為準：head 骨 y≈1.41、頭頂≈1.64，
         chest y≈1.25；舊值沿用 proxy 樞紐座標會浮在頭頂上方 */
      syncAttachment(orbFloat,b.chest,new THREE.Vector3(0.42,-0.15,0.12));
      syncAttachment(glider,b.chest,new THREE.Vector3(0,0.10,-0.20));
      syncAttachment(accGroups.acc_bow,b.head,new THREE.Vector3(-0.16,0.16,0.04));
      syncAttachment(accGroups.acc_feather,b.head,new THREE.Vector3(0.18,0.18,0));
      syncAttachment(accGroups.acc_star,b.head,new THREE.Vector3(-0.19,0.10,0.04));
      syncAttachment(accGroups.acc_moon,b.head,new THREE.Vector3(0.12,0.20,0.08));
      syncAttachment(accGroups.acc_bell,b.chest,new THREE.Vector3(0,-0.28,0.10));
    }
  };
  hero.setCharacterVisual(CHARACTERS[0]);
  var rimLight=new THREE.DirectionalLight(0xbfe0ff,0.55);
  rimLight.position.set(-2.5,3.5,-3.5);group.add(rimLight);
  rimLight.target.position.set(0,1.2,0);group.add(rimLight.target);
  return hero;
}
var hero=buildHero();
scene.add(hero.group);
