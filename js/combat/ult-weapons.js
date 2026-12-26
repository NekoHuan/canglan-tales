/* 《蒼嵐物語》js/combat/ult-weapons.js — 八把武器大招腳本/跳躍衝刺/COMBAT API（由 js/combat.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ---- 風・疾風連閃：化身旋風在敵群間連續穿梭斬（橫向動態，無中央大物） ---- */
function ultWind(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  var targets=u.dashTargets||[];
  targets.forEach(function(tg,i){
    ultEv(u,"dash"+i,0.62+i*0.27,function(){
      SFX.windSwing&&SFX.windSwing(i%2);
      var gy=groundH(tg.ex,tg.ez);
      slashArc(new THREE.Vector3(tg.ex,gy+0.5,tg.ez),tg.face,
        i%2?0xecfdf5:0x2dd4bf,2.1,i%2?-0.85:0.85,i%2?-1:1,0.34);
      windRing(new THREE.Vector3(tg.ex,gy+0.9,tg.ez),3.4,0.55,1.6,0x99f6e4);
      /* 每站留下持續約 1.2 秒旋風刃環：小額傷害＋輕微聚怪（殘留層次） */
      spawnLingeringZone("windRing",tg.ex,tg.ez,3.2,1.2);
      for(var j=0;j<6;j++)
        streakFx(tg.ex,gy+rand(0.5,2.6),tg.ez,tg.face+rand(-0.9,0.9),
          0x99f6e4,20,4.6,0.5);
      elemBurst(new THREE.Vector3(tg.ex,gy+1,tg.ez),"wind",22,4.6,0.8,0.46,3.6);
      if(!reduced)G.shake=Math.max(G.shake,0.16);
    });
  });
  ultEv(u,"climax",1.95,function(){
    SFX.windBoom();ultFlash(u);
    if(!reduced){G.shake=Math.max(G.shake,0.38);G.fovKick=Math.max(G.fovKick,8);}
    /* 落回中心：水平刃環向外掃，不升中央龍捲 */
    for(var i=0;i<20;i++)
      streakFx(cx,cy+rand(0.5,3.2),cz,i/20*TAU,0xecfdf5,21,5.0,0.6);
    windRing(new THREE.Vector3(cx,cy+1.1,cz),9.5,0.8,2.2,0x2dd4bf);
    windRing(new THREE.Vector3(cx,cy+2.0,cz),7.0,0.7,2.6,0x99f6e4);
    slashArc(new THREE.Vector3(cx,cy+0.5,cz),u.face,0x2dd4bf,3.2,0.5,1,0.42);
    slashArc(new THREE.Vector3(cx,cy+0.5,cz),u.face+Math.PI,0xecfdf5,3.2,-0.5,-1,0.42);
    elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"wind",90,7,1.1,0.52,6);
    ultDamage(11.5,um[0],10);
  });
  ultEv(u,"second",2.3,function(){
    for(var i=0;i<12;i++)
      streakFx(cx,cy+rand(0.5,3.4),cz,rand(0,TAU),0x99f6e4,19,4.4,0.55);
    windRing(new THREE.Vector3(cx,cy+1.4,cz),7.6,0.65,2.0,0x99f6e4);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10);
  });
}
/* ---- 火・隕墜重劈：躍起蓄力→墜地單發重擊，熔岩裂紋扇形放射＋火浪翻捲 ---- */
function ultFire(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  var fx=Math.sin(u.face),fz=Math.cos(u.face);
  [0.85,1.15,1.45].forEach(function(tt,i){
    ultEv(u,"gather"+i,tt,function(){
      /* 空中蓄力：餘燼向劍匯聚，地面只有小裂紋預兆（線條，非圓法陣） */
      spawnShards(new THREE.Vector3(cx,cy+3.4,cz),"fire",20,3.8,0.55,1.05,1.2,"inward");
      crackLinesFx("fire",cx,cz,u.face,3.4+i*1.8,0.9,1.1);
      SFX.crackle&&SFX.crackle();
    });
  });
  ultEv(u,"slam",1.95,function(){
    SFX.fireBoom();ultFlash(u);
    if(!reduced){G.shake=0.7;G.fovKick=Math.max(G.fovKick,10);}
    var lx=cx+fx*2.6,lz=cz+fz*2.6;
    crackLinesFx("fire",lx,lz,u.face,11.5,2.6,1.7);
    crackLinesFx("fire",lx,lz,u.face+Math.PI,6.5,2.2,1.2);
    for(var i=-2;i<=2;i++)
      flameWaveFx(lx,lz,u.face+i*0.42,5.8-Math.abs(i)*0.7,5.2-Math.abs(i)*0.6,1.05);
    elemBurst(new THREE.Vector3(lx,cy+0.7,lz),"fire",150,7.5,1.25,0.56,8.5);
    burst(new THREE.Vector3(lx,cy+0.6,lz),0x5b3a1e,40,6,0.9,0.42,6.5);
    spawnShards(new THREE.Vector3(lx,cy+0.5,lz),"fire",40,5.4,0.9,1.15,6.5,"radial");
    ultDamage(11.5,um[0],13);
  });
  [2.2,2.45].forEach(function(tt,i){
    ultEv(u,"after"+i,tt,function(){
      /* 裂紋沿線依序噴發軟火舌（沿扇形線條，不圍圈） */
      for(var j=0;j<5;j++){
        var d=2.5+j*2.0,off=(j%2?1:-1)*rand(0.4,1.6);
        elemPillar(cx+fx*d+fz*off,cz+fz*d-fx*off,rand(3.8,5.8),1.15,0.9,"fire");
      }
      if(i===1){ultDamage(9.5,um[1],9);ultScorch(u,10.4);}
    });
  });
}
/* ---- 冰・雪花懸停：巨型雪花空中緩旋壓迫→碎裂冰晶雨＋不規則結霜擴散 ---- */
function ultIce(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"frost",0.55,function(){
    SFX.freeze();
    /* 結霜由腳下不規則擴散：散布霜痕＋小雪花紋，非同心法陣 */
    for(var i=0;i<7;i++){
      var a=rand(0,TAU),r=rand(1.5,6.5);
      groundDecalFx(cx+Math.cos(a)*r,cz+Math.sin(a)*r,"ice",rand(2.2,3.6));
    }
    snowflakeFx(cx,cy+2.8,cz,u.face,1.5,1.2);
  });
  for(var i=0;i<6;i++)(function(i){
    ultEv(u,"frost"+i,0.7+i*0.16,function(){
      var a=rand(0,TAU),r=rand(3.5,9.5);
      groundDecalFx(cx+Math.cos(a)*r,cz+Math.sin(a)*r,"ice",rand(2.6,4.2));
      spawnShards(new THREE.Vector3(cx+Math.cos(a)*r,cy+2.6,cz+Math.sin(a)*r),
        "ice",8,1.6,0.9,0.9,-0.8,"rain");
    });
  })(i);
  ultEv(u,"crystal",1.05,function(){
    SFX.iceBoom&&SFX.iceBoom();
    var crystal=buildSnowflake(2.4,0xe0f2fe);
    crystal.position.set(cx,cy+9.6,cz);
    crystal.renderOrder=16;
    fxGroundFadeMat(crystal.userData.mat,cy);
    scene.add(crystal);
    u.crystal=crystal;u.constructs.push(crystal);
    shardOrbitFx(cx,cy+5.4,cz,"ice",4.6,12,1.7);
  });
  if(u.crystal&&u.t<2.05){
    /* 緩慢下降懸停壓迫，不墜地 */
    var cf=clamp((u.t-1.05)/1.0,0,1);
    u.crystal.rotation.z+=dt*1.15;
    u.crystal.rotation.y=u.face+Math.sin(u.t*0.9)*0.35;
    u.crystal.position.y=lerp(cy+9.6,cy+5.6,cf*cf)+Math.sin(u.t*2.6)*0.14;
    u.crystal.scale.setScalar(2.4+cf*1.5);
    if(Math.random()<0.75)elemBurst(u.crystal.position.clone(),"ice",3,1.4,0.85,0.42,0.2);
    if(Math.random()<dt*10)
      spawnShards(new THREE.Vector3(cx+rand(-6,6),cy+5.2,cz+rand(-6,6)),
        "ice",5,1.4,1.0,0.9,-1.0,"rain");
  }
  ultEv(u,"shatter",2.05,function(){
    if(u.crystal){fadeConstruct(u.crystal);u.crystal=null;}
    SFX.iceBoom();ultFlash(u);
    if(!reduced){G.shake=0.5;G.fovKick=Math.max(G.fovKick,9);}
    /* 空中碎裂：雪花殘片在高處散開＋冰晶雨，不長中央冰柱 */
    snowflakeFx(cx,cy+5.6,cz,u.face,3.4,1.4);
    snowflakeFx(cx+3.4,cy+4.4,cz-2.2,u.face+0.7,1.9,1.2);
    snowflakeFx(cx-3.8,cy+4.8,cz+2.6,u.face-0.6,1.7,1.2);
    ultMeteorRain(u,"ice",14);
    for(var i=0;i<9;i++){
      var a=rand(0,TAU),r=rand(2.5,9.8);
      elemPillar(cx+Math.cos(a)*r,cz+Math.sin(a)*r,rand(3.4,6.2),rand(0.9,1.35),rand(1,1.3),"ice");
    }
    elemBurst(new THREE.Vector3(cx,cy+3.4,cz),"ice",120,7,1.2,0.54,4.5);
    ultDamage(11.5,um[0],11);
  });
  ultEv(u,"second",2.55,function(){
    ultMeteorRain(u,"ice",8);
    for(var i=0;i<6;i++){
      var a=rand(0,TAU),r=rand(2,9);
      groundDecalFx(cx+Math.cos(a)*r,cz+Math.sin(a)*r,"ice",rand(2.6,4.0));
    }
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
/* ---- 雷・居合靜默：收刀靜止→瞬移連斬（點線折線）→收刀落雷 ---- */
function ultThunder(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  if(u.t<0.65&&Math.random()<dt*14){
    var a=rand(0,TAU);
    zigzagFx(new THREE.Vector3(cx+Math.cos(a)*1.5,cy+rand(0.3,1.9),cz+Math.sin(a)*1.5),
             new THREE.Vector3(cx,cy+1.05,cz),0xfde047,0.28,0.2);
    if(Math.random()<0.3)SFX.zap();
  }
  [0.65,0.86,1.07,1.28].forEach(function(tt,i){
    ultEv(u,"slash"+i,tt,function(){
      var tg=u.slashTargets[i];
      var prev=i===0?{x:cx,z:cz}:u.slashTargets[i-1];
      SFX.thunderSwing(i%2);SFX.zap();
      /* 折線軌跡：上一落點→本落點的鋸齒線，點線構圖 */
      zigzagFx(new THREE.Vector3(prev.x,groundH(prev.x,prev.z)+1.35,prev.z),
               new THREE.Vector3(tg.x,groundH(tg.x,tg.z)+1.35,tg.z),
               i%2?0xa855f7:0xfde047,0.55,0.42);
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
    if(!reduced){G.shake=0.58;G.fovKick=Math.max(G.fovKick,10);}
    /* 收刀落雷：雷只打在連斬落點與隨機點上，不升中央雷柱、不畫法陣 */
    (u.slashTargets||[]).forEach(function(tg,i){
      lightningFx(new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+11,tg.ez),
                  new THREE.Vector3(tg.ex,groundH(tg.ex,tg.ez)+0.4,tg.ez),
                  i%2?0xa855f7:0xfde047);
      groundDecalFx(tg.ex,tg.ez,"thunder",2.0);
    });
    for(var i=0;i<8;i++){
      var a=rand(0,TAU),r=rand(1.5,9.5);
      lightningFx(new THREE.Vector3(cx+Math.cos(a)*r,cy+11,cz+Math.sin(a)*r),
                  new THREE.Vector3(cx+Math.cos(a)*r,cy+0.4,cz+Math.sin(a)*r),
                  i%3?0xfde047:0xffffff);
    }
    elemBurst(new THREE.Vector3(cx,cy+1.2,cz),"thunder",90,6.8,1.05,0.52,7);
    ultDamage(11.5,um[1]*1.25,12);
    ultScorch(u,10);
  });
}
/* ---- 水・潮汐巨泡：水泡包敵浮空→破裂治癒雨＋漣漪擴散（球體浮空構圖） ---- */
function ultWater(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"orb",0.6,function(){
    SFX.waterBoom();
    u.bubble=bubbleMesh(1.15);
    u.bubble.position.set(cx,cy+3.1,cz);
    scene.add(u.bubble);u.constructs.push(u.bubble);
    haloFx(cx,cy+0.35,cz,0,0x93c5fd,5.6,1.25,true);   /* 漣漪，非光法陣 */
  });
  if(u.bubble&&u.t<1.95){
    var bf=clamp((u.t-0.6)/1.35,0,1);
    u.bubble.position.y=cy+3.1+bf*3.6+Math.sin(u.t*3.2)*0.14;
    u.bubble.scale.setScalar(1+bf*1.5);
    u.bubble.rotation.y+=dt*1.6;
    u.bubble.rotation.z=Math.sin(u.t*2.4)*0.1;
    if(Math.random()<0.6)elemBurst(u.bubble.position.clone(),"water",3,1.1,0.8,0.42,0.6);
    if(Math.random()<dt*7)
      haloFx(cx+rand(-4,4),cy+0.3,cz+rand(-4,4),0,0xbfdbfe,rand(1.6,3.0),0.9,true);
  }
  ultEv(u,"trap",1.25,function(){
    u.trapBubbles=[];
    enemies.forEach(function(e){
      if(e.dead||u.trapBubbles.length>=7)return;
      if(Math.hypot(e.x-cx,e.z-cz)<11.5){
        var b=bubbleMesh(1.05*e.scale);
        b.position.set(e.x,e.y+1.1*e.scale,e.z);
        scene.add(b);u.constructs.push(b);
        u.trapBubbles.push({obj:b,e:e,ph:rand(0,TAU)});
        applyStatus(e,"water",3,"ult");
      }
    });
    SFX.potion();
  });
  if(u.trapBubbles)u.trapBubbles.forEach(function(tb){
    /* 包住的敵人被水泡托著緩緩浮起 */
    if(!tb.e.dead)tb.obj.position.set(tb.e.x,
      tb.e.y+1.5*tb.e.scale+Math.sin(u.t*3.4+tb.ph)*0.16,tb.e.z);
    tb.obj.rotation.y+=dt*2.2;
    tb.obj.rotation.z=Math.sin(u.t*2.8+tb.ph)*0.12;
  });
  ultEv(u,"burst",1.95,function(){
    if(u.bubble){fadeConstruct(u.bubble);u.bubble=null;}
    (u.trapBubbles||[]).forEach(function(tb){
      fadeConstruct(tb.obj);
      elemBurst(tb.obj.position.clone(),"water",30,3.8,0.9,0.48,4.5);
      haloFx(tb.obj.position.x,groundH(tb.obj.position.x,tb.obj.position.z)+0.35,
        tb.obj.position.z,0,0xbfdbfe,3.2,0.95,true);
    });
    u.trapBubbles=[];
    SFX.waterBoom();ultFlash(u);
    if(!reduced){G.shake=0.4;G.fovKick=Math.max(G.fovKick,8);}
    /* 漣漪一圈圈擴散＋水滴雨，不升中央水柱 */
    haloFx(cx,cy+0.3,cz,0,0xbfdbfe,8.6,1.3,true);
    haloFx(cx,cy+0.6,cz,0,0x93c5fd,6.0,1.15,true);
    haloFx(cx,cy+1.0,cz,0,0x60a5fa,3.8,1.0,true);
    spawnShards(new THREE.Vector3(cx,cy+5.6,cz),"water",44,3.2,1.1,1.0,-1.8,"rain");
    elemBurst(new THREE.Vector3(cx,cy+2.2,cz),"water",90,6.2,1.15,0.54,6.5);
    ultDamage(11.5,um[0],11);
    healPlayer(G.maxHp*0.22*refineSpecMul("water"),false);
  });
  if(u.t>=2.3&&u.t<3.0&&Math.random()<dt*36){ /* 治癒雨 */
    var ra=rand(0,TAU),rr=Math.sqrt(Math.random())*8.5;
    elemBurst(new THREE.Vector3(cx+Math.cos(ra)*rr,cy+rand(3.5,5.5),cz+Math.sin(ra)*rr),
      "water",2,0.4,0.9,0.4,-1.5);
  }
  ultEv(u,"second",2.55,function(){
    haloFx(cx,cy+0.3,cz,0,0x93c5fd,9.2,1.1,true);
    haloFx(cx,cy+0.55,cz,0,0xbfdbfe,6.4,0.95,true);
    ultDamage(9.5,um[1],8);
    healPlayer(G.maxHp*0.08*refineSpecMul("water"),false);
    ultScorch(u,10.2);
  });
}
/* ---- 草・森羅箭雨：向天射箭→多點箭雨＋藤蔓綁怪＋花苞綻放（散布構圖） ---- */
function ultGrass(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"draw",0.5,function(){
    spawnShards(new THREE.Vector3(cx,cy+0.5,cz),"grass",28,2.2,1.0,1.0,4.4,"radial");
    bloomFx(cx+rand(-2.5,2.5),cz+rand(-2.5,2.5),0.9,1.4);
    bloomFx(cx+rand(-3.5,3.5),cz+rand(-3.5,3.5),0.7,1.3);
  });
  ultEv(u,"shoot",0.95,function(){
    SFX.grassSwing(1);
    streakFx(cx,cy+2.2,cz,u.face,0x86efac,3,5.5,0.6,-1.35);
    elemBurst(new THREE.Vector3(cx,cy+8.6,cz),"grass",56,4.6,0.95,0.48,2.5);
    spawnShards(new THREE.Vector3(cx,cy+8.2,cz),"grass",26,3.4,1.0,1.0,1.5,"radial");
  });
  if(u.t>=1.25&&u.t<2.1){ /* 箭雨多點散布 */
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
        vineFx(e.x,e.z,rand(3.6,5.2),1.5);
        bloomFx(e.x+rand(-0.8,0.8),e.z+rand(-0.8,0.8),rand(0.8,1.15),1.6);
        n++;
        applyStatus(e,"grass",3,"ult");
      }
    });
    for(var i=0;i<8;i++){
      var a=rand(0,TAU),r=rand(3.5,9.5);
      var vx=cx+Math.cos(a)*r,vz=cz+Math.sin(a)*r;
      vineFx(vx,vz,rand(3.8,6.0),1.35);
      if(i%2===0)bloomFx(vx,vz,rand(0.7,1.0),1.5);
    }
  });
  ultEv(u,"climax",1.95,function(){
    SFX.grassBoom();ultFlash(u);
    if(!reduced){G.shake=0.42;G.fovKick=Math.max(G.fovKick,8);}
    /* 花海綻放＋葉片上湧，不升中央藤柱、不畫圓法陣 */
    for(var i=0;i<7;i++){
      var a=rand(0,TAU),r=rand(1.5,8.5);
      bloomFx(cx+Math.cos(a)*r,cz+Math.sin(a)*r,rand(0.9,1.35),1.7);
    }
    spawnShards(new THREE.Vector3(cx,cy+0.5,cz),"grass",52,4.8,1.15,1.1,6.0,"radial");
    elemBurst(new THREE.Vector3(cx,cy+1.4,cz),"grass",90,6.4,1.1,0.52,6.5);
    ultDamage(11.5,um[0],10);
  });
  ultEv(u,"second",2.4,function(){
    ultMeteorRain(u,"grass",7);
    bloomFx(cx+rand(-4,4),cz+rand(-4,4),1.0,1.5);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
/* ---- 岩・崩山裂地：雙砸石柱陣環列＋隕石墜落＋護盾結界（環列構圖） ---- */
function ultRock(u,dt){
  var cx=u.cx,cz=u.cz,cy=u.cy,um=u.cfg.mult;
  ultEv(u,"raise",0.45,function(){
    burst(new THREE.Vector3(cx,cy+0.4,cz),0xd6c7a8,36,3.2,0.85,0.46,4.2);
    crackLinesFx("rock",cx,cz,u.face,5.2,1.4,3.4);
  });
  ultEv(u,"slam1",1.15,function(){
    SFX.rockBoom();SFX.slam();ultFlash(u);
    if(!reduced){G.shake=0.62;G.fovKick=Math.max(G.fovKick,8);}
    for(var i=0;i<8;i++){
      var a=i/8*TAU+0.25;
      rockSpikeFx(cx+Math.cos(a)*4.6,cz+Math.sin(a)*4.6,rand(3.8,5.4),1.5);
    }
    crackLinesFx("rock",cx,cz,u.face,8.5,1.9,3.6);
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
    crackLinesFx("rock",cx,cz,u.face+0.4,11,2.2,3.8);
    ultDamage(11.5,um[0]*0.72,12);
  });
  ultEv(u,"meteor",1.62,function(){
    var rock=new THREE.Mesh(new THREE.DodecahedronGeometry(2.05,0),
      new THREE.MeshStandardMaterial({color:0x8a7a68,roughness:0.95,flatShading:true,
        emissive:0xb45309,emissiveIntensity:0.6}));
    rock.position.set(cx+3.2,cy+11,cz-2.4);
    rock.renderOrder=16;
    scene.add(rock);
    u.meteorRock=rock;u.constructs.push(rock);
  });
  if(u.meteorRock&&u.t<1.98){
    var mf=clamp((u.t-1.62)/0.36,0,1);
    u.meteorRock.position.x=lerp(cx+3.2,cx,mf);
    u.meteorRock.position.z=lerp(cz-2.4,cz,mf);
    u.meteorRock.position.y=lerp(cy+11,cy+2.0,mf*mf);
    u.meteorRock.rotation.y+=dt*3.2;u.meteorRock.rotation.x+=dt*1.8;
    if(Math.random()<0.8)elemBurst(u.meteorRock.position.clone(),"rock",4,1,0.6,0.44,0.5);
  }
  ultEv(u,"impact",1.98,function(){
    if(u.meteorRock){fadeConstruct(u.meteorRock);u.meteorRock=null;}
    SFX.rockBoom();ultFlash(u);
    if(!reduced){G.shake=0.8;G.fovKick=Math.max(G.fovKick,11);}
    /* 隕石碎裂成放射碎石＋裂紋，不升中央岩柱 */
    burst(new THREE.Vector3(cx,cy+0.8,cz),0x8a7a68,100,7.8,1.15,0.54,8.5);
    spawnShards(new THREE.Vector3(cx,cy+0.6,cz),"rock",44,5.6,0.95,1.15,6.5,"radial");
    crackLinesFx("rock",cx,cz,u.face+0.2,12,2.6,3.8);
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
/* ---- 光・聖光審判：空中聖環升空→光柱逐一審判每個敵人（空中環＋多光柱） ---- */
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
    halo.position.set(cx,cy+6.2,cz);
    scene.add(halo);
    u.haloGroup=halo;u.constructs.push(halo);
    featherFx(cx,cy+6.6,cz,24,4.6);
    /* 審判名單：範圍內敵人逐一被光柱點名，不足用散布點補 */
    u.judgeTargets=enemies.filter(function(e){
      return !e.dead&&Math.hypot(e.x-cx,e.z-cz)<12;})
      .sort(function(a,b){
        return Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz);})
      .slice(0,9).map(function(e){return {x:e.x,z:e.z,e:e};});
    while(u.judgeTargets.length<6){
      var a=rand(0,TAU),r=rand(3,9);
      u.judgeTargets.push({x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,e:null});
    }
  });
  if(u.haloGroup&&u.t<2.3){
    var hf=clamp((u.t-0.65)/1.65,0,1);
    u.haloGroup.rotation.y+=dt*1.9;
    u.haloGroup.position.y=lerp(cy+6.2,cy+8.4,hf)+Math.sin(u.t*2.8)*0.12; /* 聖環升空 */
    var hs=1+hf*0.55;u.haloGroup.scale.set(hs,1,hs);
  }
  if(u.judgeTargets&&u.t>=1.25&&u.t<2.3){
    u.spawnT-=dt;
    if(u.spawnT<=0){
      u.spawnT=0.16;
      u.pillarN=(u.pillarN||0)+1;
      var tg=u.judgeTargets[(u.pillarN-1)%u.judgeTargets.length];
      var jx=tg.e&&!tg.e.dead?tg.e.x:tg.x;
      var jz=tg.e&&!tg.e.dead?tg.e.z:tg.z;
      elemPillar(jx,jz,rand(8,11),1.25,1.0,"light");
      haloFx(jx,groundH(jx,jz)+0.5,jz,0,0xfffbeb,2,0.8,true);
      featherFx(jx,groundH(jx,jz)+6,jz,3,1.1);
      if(Math.random()<0.7)SFX.lightSwing(u.pillarN%2);
    }
  }
  ultEv(u,"climax",2.3,function(){
    if(u.haloGroup){fadeConstruct(u.haloGroup);u.haloGroup=null;}
    SFX.lightBoom();ultFlash(u);
    if(!reduced){G.shake=0.42;G.fovKick=Math.max(G.fovKick,9);}
    /* 聖環在空中綻開：羽毛星芒雨＋每位敵人再挨一柱，不升中央大光柱 */
    haloFx(cx,cy+8.2,cz,0,0xfffbeb,6.4,1.35,true);
    haloFx(cx,cy+6.8,cz,0,0xfde68a,4.6,1.2,true);
    (u.judgeTargets||[]).forEach(function(tg){
      var jx=tg.e&&!tg.e.dead?tg.e.x:tg.x;
      var jz=tg.e&&!tg.e.dead?tg.e.z:tg.z;
      elemPillar(jx,jz,rand(7.5,10),1.15,1.15,"light");
    });
    featherFx(cx,cy+8.4,cz,34,5.8);
    spawnShards(new THREE.Vector3(cx,cy+6.8,cz),"light",40,3.4,1.15,1.05,-0.6,"rain");
    elemBurst(new THREE.Vector3(cx,cy+2.4,cz),"light",80,6.2,1.15,0.54,6);
    ultDamage(11.5,um[0],11);
    healPlayer(G.maxHp*0.25*refineSpecMul("light"),false);
  });
  ultEv(u,"second",2.75,function(){
    featherFx(cx,cy+6.8,cz,20,4.8);
    haloFx(cx,cy+7.4,cz,0,0xfffbeb,5.2,1.1,true);
    ultDamage(9.5,um[1],8);
    ultScorch(u,10.2);
  });
}
var ULT_SCRIPTS={wind:ultWind,fire:ultFire,ice:ultIce,thunder:ultThunder,
  water:ultWater,grass:ultGrass,rock:ultRock,light:ultLight};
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
    if(u.t<0.6&&(u.welem==="fire"||u.welem==="water")){
      var a=rand(0,TAU),r=rand(2.4,4.2);
      elemBurst(new THREE.Vector3(u.cx+Math.cos(a)*r,u.cy+rand(0.2,1.4),u.cz+Math.sin(a)*r),
        ue,3,0.7,0.75,0.36,3.4);
    }else if(u.t>1.2&&u.t<u.dur-0.25&&(u.welem==="fire")){
      var a2=rand(0,TAU),r2=Math.sqrt(Math.random())*9.5;
      elemBurst(new THREE.Vector3(u.cx+Math.cos(a2)*r2,u.cy+0.3,u.cz+Math.sin(a2)*r2),
        ue,3,0.5,1.0,0.38,3.6);
      if(ue==="fire"&&Math.random()<0.25)SFX.crackle&&SFX.crackle();
    }
  }
  var script=ULT_SCRIPTS[u.welem]||ultFire;
  script(u,dt);
  /* 所有構裝登記看門狗：演出結束前必回收，被打斷也一樣 */
  var remain=Math.max(0.4,u.dur-u.t)+0.7;
  (u.constructs||[]).forEach(function(o){registerConstruct(o,remain);});
  if(u.t>=u.dur){
    ultFinale(u);   /* 收尾每把不同殘留，不再共用衝擊波＋法陣 */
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
  if(G.swimming){
    /* 水中躍出：可跳上岸邊，落回深水會再入水 */
    G.swimming=false;G.vy=5.2;G.grounded=false;SFX.splash();
    burst(new THREE.Vector3(G.px,G.py+0.9,G.pz),0x7dd3fc,14,2,0.5,0.28,2.2);
  }else if(G.grounded||(G.coyoteT||0)>0){
    G.coyoteT=0;G.vy=8.6;G.grounded=false;G.gliding=false;SFX.jump();
    burst(new THREE.Vector3(G.px,G.py+0.15,G.pz),0xffffff,8,1.6,0.4,0.26,1.2);
  }else if(!G.gliding&&G.vy>=2.5){
    G.jumpBufT=0.12; /* 上升中先按：落地立刻跳，不吃輸入 */
  }else if(!G.gliding&&G.vy<2.5){
    G.gliding=true;hero.glider.visible=true;SFX.skill();
    toast("滑翔中");
  }else if(G.gliding){
    G.gliding=false;hero.glider.visible=false;
  }
}
function doDash(){
  if(!G.playing||G.stamina<CFG.stamina.dash||G.ultAnim>0||anyMenuOpen()||(G.dashCd||0)>0)return;
  G.dashCd=0.45; /* 衝刺冷卻：連點/連發不連續瞬移 */
  spendStamina(CFG.stamina.dash);G.invuln=Math.max(G.invuln,0.38);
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
  if(G.skillCd>0){
    el.style.display="flex";el.textContent=Math.ceil(G.skillCd);
    el.style.setProperty("--cdPct",clamp(G.skillCd/(G.skillCdMax||1)*100,0,100)+"%");
  }else el.style.display="none";
  $("btnSkill").classList.toggle("ready",G.skillCd<=0&&G.playing);
}

/* ===== COMBAT 對外 API（輸入層只經此入口觸發招式） ===== */
var COMBAT={doAttack:doAttack,startCharge:startCharge,releaseCharge:releaseCharge,doSkill:doSkill,doUlt:doUlt,updateCharge:updateCharge,updateSkill:updateSkill,updateUlt:updateUlt,curCombo:curCombo};
