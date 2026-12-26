/* 《蒼嵐物語》js/enemy-ai.js — 敵人 AI 主迴圈層：普攻執行/Boss 絕招/投射物更新；
   行為決策（狀態機/警戒/令牌/專屬技能/霸體）在 js/enemy-behavior.js。依賴：enemies/fx/behavior。對外：updateEnemies。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 更新：敵人 ================= */
/* ================= 區域 Boss 絕招 =================
   每隻 Boss 兩招輪替，都有前搖預警：地面紅圈／扇形／直線＋招式名稱提示，
   預警結束才判定傷害，離開範圍或跳起即可閃避（不是碰到就扣血）。 */
/* 極座標格幾何：多圈頂點讓貼地形 shader 能跟著坡面彎，
   取代只有圓心+邊緣頂點的 CircleGeometry（坡地必被切）。
   局部座標：x 右、z 前（扇形以 +z 為中心方向）。 */
function telegraphPolarGeo(rIn,rOut,arc){
  var rings=6,segs=Math.max(10,Math.round((arc||TAU)/TAU*44));
  var a0=arc?(-arc/2):0,pos=[],idx=[];
  for(var i=0;i<=rings;i++){
    var r=rIn+(rOut-rIn)*i/rings;
    for(var j=0;j<=segs;j++){
      var a=a0+(arc||TAU)*j/segs;
      pos.push(Math.sin(a)*r,0,Math.cos(a)*r);
    }
  }
  for(var i2=0;i2<rings;i2++)for(var j2=0;j2<segs;j2++){
    var b=i2*(segs+1)+j2;
    idx.push(b,b+segs+1,b+1,b+1,b+segs+1,b+segs+2);
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(idx);
  return geo;
}
function telegraphMesh(kind,r,arc,width,length){
  var g=new THREE.Group();
  /* 貼地形高度圖材質＋polygonOffset：坡地完整顯示、不 z-fight 閃爍 */
  var fill=fxConformMat(new THREE.MeshBasicMaterial({color:0xef4444,transparent:true,opacity:0.34,
    side:THREE.DoubleSide,depthWrite:false}),0.16);
  var edge=fxConformMat(new THREE.MeshBasicMaterial({color:0xff6b6b,transparent:true,opacity:0.95,
    side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}),0.21);
  edge.polygonOffsetFactor=-6;edge.polygonOffsetUnits=-6;
  function add(geo,mat,order){
    var m=new THREE.Mesh(geo,mat);
    m.renderOrder=order;m.frustumCulled=false;g.add(m);return m;
  }
  if(kind==="circle"){
    add(telegraphPolarGeo(0,r),fill,12);
    add(telegraphPolarGeo(r-0.32,r),edge,13);
    add(telegraphPolarGeo(r*0.45,r*0.45+0.18),edge,13);
  }else if(kind==="sector"){
    add(telegraphPolarGeo(0,r,arc),fill,12);
    add(telegraphPolarGeo(r-0.36,r,arc),edge,13);
  }else if(kind==="line"){
    var plane=add(new THREE.PlaneGeometry(width,length,4,26),fill,12);
    plane.rotation.x=-Math.PI/2;plane.position.z=length/2;
    [-1,1].forEach(function(sd){
      var bar=add(new THREE.PlaneGeometry(0.3,length,1,26),edge,13);
      bar.rotation.x=-Math.PI/2;bar.position.set(sd*(width/2-0.15),0,length/2);
    });
  }
  g.renderOrder=12;
  g.userData.mats=[fill,edge];
  return g;
}
var BOSS_SKILLS={
  ancienttree:[
    {name:"藤蔓橫掃",kind:"sector",r:13,arc:1.45,dur:1.1,mult:1.35,hint:"閃到古樹側面！"},
    {name:"孢子毒雲",kind:"circles",r:3.4,dur:1.1,mult:1.1,hint:"離開孢子紅圈！",slow:2.4},
    {name:"根鬚突刺",kind:"line",width:3.6,length:17,dur:1.0,mult:1.35,hint:"閃開根鬚直線！"},
    {name:"森羅萬象",kind:"circle",at:"boss",r:9.2,dur:1.25,mult:1.4,hint:"跑出藤蔓大紅圈！",phase2:true,slow:1.8}
  ],
  tideguard:[
    {name:"水柱噴發",kind:"circles",r:3.4,dur:1.05,mult:1.2,hint:"離開水柱紅圈！"},
    {name:"潮汐波",kind:"sector",r:14,arc:1.25,dur:1.05,mult:1.35,hint:"閃到守衛側面！"},
    {name:"巨泡束縛",kind:"circle",at:"player",r:4.6,dur:1.1,mult:1.05,hint:"離開巨泡紅圈！",slow:2.8},
    {name:"海嘯環",kind:"circle",at:"boss",r:9.4,dur:1.2,mult:1.4,hint:"跑出海嘯大紅圈！",phase2:true}
  ],
  golem:[
    {name:"重錘震地",kind:"circle",at:"player",r:7.2,dur:1.15,mult:1.5,hint:"快離開紅圈！"},
    {name:"裂地衝擊波",kind:"line",width:3.8,length:17,dur:1.0,mult:1.35,hint:"閃開直線範圍！"},
    {name:"崩山連環震",kind:"circles",r:3.6,dur:1.05,mult:1.3,hint:"離開所有紅圈！",phase2:true}
  ],
  frostqueen:[
    {name:"冰錐齊射",kind:"circles",r:3.3,dur:1.1,mult:1.15,hint:"離開所有紅圈！"},
    {name:"極寒凍結環",kind:"circle",at:"boss",r:8.8,dur:1.25,mult:1.3,hint:"跑出大紅圈！"},
    {name:"霜華扇形冰浪",kind:"sector",r:14,arc:1.15,dur:1.05,mult:1.4,hint:"閃到女王側面！",phase2:true}
  ],
  lavadragon:[
    {name:"扇形吐息",kind:"sector",r:13.5,arc:1.3,dur:1.1,mult:1.45,hint:"閃到巨龍側面！"},
    {name:"熔火隕石",kind:"circles",r:3.7,dur:1.15,mult:1.35,hint:"離開隕石紅圈！"},
    {name:"熔岩裂地衝",kind:"line",width:4.2,length:18,dur:1.0,mult:1.45,hint:"閃開直線範圍！",phase2:true}
  ]
};
function startBossSkill(e){
  var allSkills=BOSS_SKILLS[e.type];
  if(!allSkills)return;
  var phase2=e.eb&&e.eb.phase>=2;
  var skills=phase2?allSkills:allSkills.filter(function(s){return !s.phase2;});
  var sk=skills[e.skillIdx%skills.length];
  e.skillIdx++;
  var meshes=[];
  var spots=[];
  if(sk.kind==="circle"){
    var cx=sk.at==="player"?G.px:e.x,cz=sk.at==="player"?G.pz:e.z;
    spots.push({x:cx,z:cz,r:sk.r});
    var m=telegraphMesh("circle",sk.r);
    m.position.set(cx,groundH(cx,cz)+0.22,cz);
    scene.add(m);meshes.push(m);
  }else if(sk.kind==="circles"){
    var offs=[[0,0],[4.6,1.5],[-4.6,1.5],[1.5,-4.6],[-1.5,4.6]];
    var n=e.type==="lavadragon"?3:((e.type==="golem"||e.type==="tideguard")?4:5);
    for(var i=0;i<n;i++){
      var sx=G.px+offs[i][0]+rand(-0.8,0.8),sz=G.pz+offs[i][1]+rand(-0.8,0.8);
      spots.push({x:sx,z:sz,r:sk.r});
      var mm=telegraphMesh("circle",sk.r);
      mm.position.set(sx,groundH(sx,sz)+0.22,sz);
      scene.add(mm);meshes.push(mm);
    }
  }else if(sk.kind==="sector"){
    var sm=telegraphMesh("sector",sk.r,sk.arc);
    sm.position.set(e.x,groundH(e.x,e.z)+0.22,e.z);
    sm.rotation.y=e.face;
    scene.add(sm);meshes.push(sm);
  }else if(sk.kind==="line"){
    var lm=telegraphMesh("line",0,0,sk.width,sk.length);
    lm.position.set(e.x,groundH(e.x,e.z)+0.22,e.z);
    lm.rotation.y=e.face;
    scene.add(lm);meshes.push(lm);
  }
  e.telegraph={sk:sk,t:0,meshes:meshes,spots:spots,face:e.face,x:e.x,z:e.z,dur:sk.dur*(phase2?0.85:1)};
  var el=$("bossSkill");
  el.textContent="⚠️ "+e.def.name+"・"+sk.name+" — "+sk.hint;
  el.style.display="block";
  SFX.slam();
}
function clearTelegraph(e){
  if(!e.telegraph)return;
  e.telegraph.meshes.forEach(function(m){scene.remove(m);disposeObj(m);});
  e.telegraph=null;
  $("bossSkill").style.display="none";
}
function executeBossSkill(e){
  var tg=e.telegraph,sk=tg.sk;
  clearTelegraph(e);
  e.skillCd=rand(4.4,6.2)*((e.eb&&e.eb.phase>=2)?0.72:1);
  e.atkCd=Math.max(e.atkCd,1.1);
  var dmg=e.atk*sk.mult;
  var hit=false,i,a;
  if(sk.kind==="circle"||sk.kind==="circles"){
    tg.spots.forEach(function(sp){
      var cy=groundH(sp.x,sp.z);
      if(e.type==="frostqueen"){
        elemPillar(sp.x,sp.z,sp.r>5?7.5:5.2,sp.r*0.42,1.1,"ice");
        snowflakeFx(sp.x,cy+3.2,sp.z,e.face,sp.r>5?2.2:1.3,1.0);
        groundSig("ice",sp.x,sp.z,sp.r*1.15,1.4);
      }else if(e.type==="ancienttree"){
        elemPillar(sp.x,sp.z,5.4,1.35,1.1,"grass");
        groundSig("grass",sp.x,sp.z,sp.r*1.15,1.5);
        elemBurst(new THREE.Vector3(sp.x,cy+1.1,sp.z),"grass",46,4.6,0.95,0.46,3.2);
      }else if(e.type==="tideguard"){
        elemPillar(sp.x,sp.z,6.6,1.45,1.1,"water");
        groundSig("water",sp.x,sp.z,sp.r*1.2,1.5);
        elemBurst(new THREE.Vector3(sp.x,cy+1.4,sp.z),"water",52,5,0.9,0.48,5.5);
      }else if(e.type==="lavadragon"){
        elemPillar(sp.x,sp.z,6.4,1.5,1.1,"fire");
        groundSig("fire",sp.x,sp.z,sp.r*1.2,1.5);
        elemBurst(new THREE.Vector3(sp.x,cy+1,sp.z),"fire",52,5.4,0.85,0.48,6.5);
      }else{
        groundSig("rock",sp.x,sp.z,sp.r*1.1,1.5);
        for(i=0;i<7;i++){a=i/7*TAU;
          elemPillar(sp.x+Math.cos(a)*sp.r*0.72,sp.z+Math.sin(a)*sp.r*0.72,
            rand(2.6,4.4),0.8,0.95,"rock");}
        elemBurst(new THREE.Vector3(sp.x,cy+0.8,sp.z),"rock",66,6,0.9,0.48,6);
        burst(new THREE.Vector3(sp.x,cy+0.5,sp.z),0xb08968,40,5,0.85,0.42,5);
      }
      ringFx(new THREE.Vector3(sp.x,cy,sp.z),0xef4444,sp.r,0.6,cy+0.25);
      if(Math.hypot(G.px-sp.x,G.pz-sp.z)<sp.r)hit=true;
    });
    if(e.type==="frostqueen")SFX.iceBoom();
    else if(e.type==="lavadragon")SFX.fireBoom();
    else if(e.type==="ancienttree")SFX.grassBoom();
    else if(e.type==="tideguard")SFX.waterBoom();
    else SFX.slam();
    if(hit){
      hurtPlayer(G.grounded?dmg:dmg*0.45,e.x,e.z,e);
      if(e.type==="frostqueen"&&sk.name==="極寒凍結環"){
        G.slowT=2.6;
        toast("❄️ 被凍結環命中，移動變慢了！");
      }
      if(sk.slow){
        G.slowT=Math.max(G.slowT||0,sk.slow);
        toast(e.type==="tideguard"?"🫧 被巨泡束縛，移動變慢了！":"🌿 孢子纏身，移動變慢了！");
      }
    }
  }else if(sk.kind==="sector"){
    for(i=0;i<11;i++){
      a=tg.face+(i/10-0.5)*sk.arc*0.92;
      var rr=4.5+(i%3)*3.4;
      elemPillar(tg.x+Math.sin(a)*rr,tg.z+Math.cos(a)*rr,rand(4,6.4),1.15,1.1,e.elem);
    }
    if(e.type==="lavadragon")flameWaveFx(tg.x+Math.sin(tg.face)*3,tg.z+Math.cos(tg.face)*3,tg.face,7.5,4.6,0.9);
    groundSig(e.elem,tg.x+Math.sin(tg.face)*7,tg.z+Math.cos(tg.face)*7,6.4,1.6);
    elemBurst(new THREE.Vector3(tg.x+Math.sin(tg.face)*5,groundH(tg.x,tg.z)+1.6,
      tg.z+Math.cos(tg.face)*5),e.elem,80,6,0.95,0.5,5);
    if(e.type==="frostqueen"){SFX.iceBoom();if(Math.hypot(G.px-tg.x,G.pz-tg.z)<sk.r)G.slowT=Math.max(G.slowT||0,1.8);}
    else if(e.type==="ancienttree")SFX.grassBoom();
    else if(e.type==="tideguard")SFX.waterBoom();
    else SFX.fireBoom();
    var dx=G.px-tg.x,dz=G.pz-tg.z,dd=Math.hypot(dx,dz);
    var angDiff=Math.abs(((Math.atan2(dx,dz)-tg.face)%TAU+TAU*1.5)%TAU-Math.PI);
    if(dd<sk.r&&angDiff<sk.arc/2)hurtPlayer(dmg,e.x,e.z,e);
  }else if(sk.kind==="line"){
    for(i=1;i<=6;i++){
      var lx=tg.x+Math.sin(tg.face)*i*2.7,lz=tg.z+Math.cos(tg.face)*i*2.7;
      elemPillar(lx,lz,rand(3.4,5.6),1.05,1.05,e.elem);
      groundSig(e.elem,lx,lz,2.6,1.3);
    }
    burst(new THREE.Vector3(tg.x+Math.sin(tg.face)*8,groundH(tg.x,tg.z)+0.6,
      tg.z+Math.cos(tg.face)*8),e.type==="lavadragon"?0xff8c3a:(e.type==="ancienttree"?0x65c46a:0xb08968),46,5.4,0.9,0.44,5.5);
    if(e.type==="lavadragon")SFX.fireBoom();
    else if(e.type==="ancienttree")SFX.grassBoom();
    else SFX.slam();
    var px=G.px-tg.x,pz=G.pz-tg.z;
    var along=px*Math.sin(tg.face)+pz*Math.cos(tg.face);
    var side=Math.abs(px*Math.cos(tg.face)-pz*Math.sin(tg.face));
    if(along>0&&along<sk.length&&side<sk.width/2)
      hurtPlayer(G.grounded?dmg:dmg*0.45,e.x,e.z,e);
  }
  if(!reduced&&Math.hypot(G.px-e.x,G.pz-e.z)<24)G.shake=Math.max(G.shake,0.5);
}
var bossBarCache="";
function updateEnemies(dt){
  var boss=null;
  var pSafe=playerInSafe();   /* 玩家在傳送門／神像／村莊安全區內 */
  var pVillage=playerInVillage();
  for(var i=enemies.length-1;i>=0;i--){
    var e=enemies[i];
    if(e.dead){
      /* 死亡消散：縮小上浮＋中途元素粒子爆散，不直接消失 */
      e.deathT+=dt;
      if(e.bar)e.bar.sprite.visible=false;
      if(e.elemIcon)e.elemIcon.visible=false;
      if(e.eb&&e.eb.alertMark)e.eb.alertMark.visible=false;
      if(!e._dissolved&&e.deathT>0.22){e._dissolved=true;
        elemBurst(new THREE.Vector3(e.x,e.group.position.y+e.def.barY*e.scale*0.45,e.z),
          e.elem,e.boss?46:22,3.2,0.85,0.4,3.4);}
      e.group.scale.setScalar(Math.max(0.01,e.scale*(1-e.deathT*1.7)));
      e.group.rotation.y+=dt*7;
      e.group.position.y+=dt*1.0;
      if(e.deathT>0.62){scene.remove(e.group);disposeObj(e.group);enemies.splice(i,1);}
      continue;
    }
    e.t+=dt;e.atkCd-=dt;
    /* 燃燒（火屬性大招附加） */
    if(e.burnT>0){
      e.burnT-=dt;e.burnTick-=dt;
      if(Math.random()<dt*14)
        fireBurst(new THREE.Vector3(e.x+rand(-0.4,0.4),e.y+rand(0.3,1.1)*e.scale,e.z+rand(-0.4,0.4)),2,0.5,0.6,0.34,2.4);
      if(e.burnTick<=0){
        e.burnTick=0.5;
        damageEnemy(e,e.burnDps*0.5,false,0,0,"fire");
        if(e.dead)continue;
      }
    }
    /* 冰凍/減速/麻痺狀態 */
    e.slowT=Math.max(0,(e.slowT||0)-dt);
    e.freezeT=Math.max(0,(e.freezeT||0)-dt);
    e.stunT=Math.max(0,(e.stunT||0)-dt);
    e.rootT=Math.max(0,(e.rootT||0)-dt);
    e.armorBreakT=Math.max(0,(e.armorBreakT||0)-dt);
    var frozen=e.freezeT>0||e.stunT>0;
    var eSpeedMul=(frozen||e.rootT>0)?0:(e.slowT>0?(e.elite?0.7:0.45):1);
    if(e.rootT>0&&Math.random()<dt*12)
      elemBurst(new THREE.Vector3(e.x+rand(-0.5,0.5),e.y+rand(0.1,0.9)*e.scale,e.z+rand(-0.5,0.5)),"grass",2,0.5,0.6,0.34,1.0);
    if(e.armorBreakT>0&&Math.random()<dt*8)
      elemBurst(new THREE.Vector3(e.x+rand(-0.4,0.4),e.y+rand(0.4,1.2)*e.scale,e.z+rand(-0.4,0.4)),"rock",2,0.6,0.5,0.32,1.4);
    if((e.freezeT>0||e.slowT>0)&&Math.random()<dt*10)
      elemBurst(new THREE.Vector3(e.x+rand(-0.4,0.4),e.y+rand(0.3,1.1)*e.scale,e.z+rand(-0.4,0.4)),"ice",2,0.5,0.55,0.32,1.2);
    if(e.stunT>0&&Math.random()<dt*16)
      elemBurst(new THREE.Vector3(e.x+rand(-0.4,0.4),e.y+rand(0.6,1.4)*e.scale,e.z+rand(-0.4,0.4)),"thunder",2,0.8,0.35,0.32,1.6);
    var dx=G.px-e.x,dz=G.pz-e.z,dist=Math.hypot(dx,dz);
    var aggro=e.boss?46:(e.elite?34:25);
    /* 行為層狀態機：巡邏→警戒(驚嘆停頓)→追擊→脫戰返回 */
    var ebSt=ebThink(e,dt,dist,aggro,pSafe,pVillage);
    ebBossPhase(e);
    /* 安全區：玩家在傳送門圈內時精英／Boss 解仇恨；玩家在風鈴村內時
       所有怪物都解仇恨、取消蓄力與絕招，返回各自領地。 */
    if((e.elite&&pSafe)||pVillage){
      /* 狀態由行為層轉為脫戰返回，這裡只取消攻擊 */
      if(e.windup>0){e.windup=0;e.group.scale.setScalar(e.scale);}
      if(e.telegraph){clearTelegraph(e);e.skillCd=Math.max(e.skillCd,2.5);}
      ebClearSkill(e);
    }
    var moving=0;
    /* Boss 絕招：預警期間站定蓄力，紅色範圍閃爍，結束才判定 */
    if(e.boss&&e.bossState==="awake"&&G.playing&&!frozen){
      if(e.telegraph){
        e.telegraph.t+=dt;
        var tg=e.telegraph;
        e.face=tg.face;
        var pulse=0.55+Math.sin(e.telegraph.t*16)*0.45;
        tg.meshes.forEach(function(m){
          m.userData.mats[0].opacity=0.24+pulse*0.3;
          m.userData.mats[1].opacity=0.65+pulse*0.35;
        });
        e.group.scale.setScalar(e.scale*(1+Math.sin(e.telegraph.t*20)*0.03));
        if(e.telegraph.t>=(tg.dur||tg.sk.dur)){
          e.group.scale.setScalar(e.scale);
          executeBossSkill(e);
        }
      }else if(dist<30&&!pSafe&&e.state==="chase"){
        e.skillCd-=dt;
        if(e.skillCd<=0&&e.windup<=0)startBossSkill(e);
      }
    }
    if(ebUpdateSkill(e,dt,frozen)){
      /* 專屬技能前搖中：站定、預警閃爍，不移動不普攻 */
    }else if(e.telegraph){
      /* 蓄力中不移動、不普攻 */
    }else if(!ebSt.canAct){
      /* 受擊硬直/擊飛/倒地：不能行動（擊飛高度在位置段套用） */
      e.group.scale.setScalar(e.scale);
    }else if(e.windup>0&&frozen){
      /* 凍結/麻痺中：蓄力被打斷停住 */
      e.group.scale.setScalar(e.scale);
    }else if(e.windup>0){
      /* 蓄力預警 */
      e.windup-=dt;
      e.group.position.x=e.x+rand(-0.03,0.03);
      e.group.position.z=e.z+rand(-0.03,0.03);
      var squash=1+Math.sin(e.t*26)*0.045;
      e.group.scale.set(e.scale*squash,e.scale*(2-squash)*0.96,e.scale*squash);
      if(e.windup<=0){
        e.group.scale.setScalar(e.scale);
        e.atkCount++;
        var atkKind=e.def.attack||(e.def.ranged?"ranged":"melee");
        if(atkKind==="ranged"||atkKind==="spread"){
          SFX.shoot();
          var shots=atkKind==="spread"?3:1;
          for(var si2=0;si2<shots;si2++){
            var from=new THREE.Vector3(e.x,e.y+0.4*e.scale,e.z);
            var to=new THREE.Vector3(G.px,G.py+1.2,G.pz);
            var dir=to.clone().sub(from).normalize();
            if(shots>1){
              var ca=Math.cos((si2-1)*0.22),sa=Math.sin((si2-1)*0.22);
              var ndx=dir.x*ca-dir.z*sa,ndz=dir.x*sa+dir.z*ca;
              dir.x=ndx;dir.z=ndz;
            }
            var ball=new THREE.Mesh(new THREE.SphereGeometry(0.24,12,10),
              new THREE.MeshStandardMaterial({color:e.def.projColor||0xc084fc,
                emissive:e.def.projColor||0x9333ea,emissiveIntensity:1.4}));
            ball.position.copy(from);scene.add(ball);
            projectiles.push({mesh:ball,vel:dir.multiplyScalar(14),t:0,atk:e.atk,src:e,
              color:e.def.projColor||0xc084fc});
          }
        }else if(atkKind==="charger"){
          /* 野豬／企鵝蓄力衝鋒：直線爆衝，撞到才痛 */
          noiseBurst(0.3,0.14,500);tone(180,90,0.3,"sawtooth",0.08);
          e.knockX+=Math.sin(e.face)*17;
          e.knockZ+=Math.cos(e.face)*17;
          e.chargeT=0.5;e.chargeHit=false;
          burst(new THREE.Vector3(e.x,e.y+0.3,e.z),0xd9c98a,14,2.4,0.5,0.32,2);
        }else if(atkKind==="leap"){
          /* 跳跳蛙躍起撲向玩家，落地範圍傷害 */
          SFX.jump();
          e.leapT=0.58;e.leapVy=8.2;e.leapY=0;
          e.knockX+=Math.sin(e.face)*dist*2.0;
          e.knockZ+=Math.cos(e.face)*dist*2.0;
        }else if(atkKind==="bossIce"&&e.atkCount%2===0){
          /* 霜雪女王：放射冰晶彈幕 */
          SFX.iceBoom();
          for(var bi=0;bi<12;bi++){
            var ba=bi/12*TAU+e.t;
            var shard=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.75,6),
              new THREE.MeshStandardMaterial({color:0x9fdcff,emissive:0x38bdf8,emissiveIntensity:1.3}));
            shard.position.set(e.x,e.y+2.6*e.scale,e.z);
            shard.rotation.z=Math.PI/2;shard.rotation.y=-ba;
            scene.add(shard);
            projectiles.push({mesh:shard,t:0,atk:e.atk*0.75,src:e,color:0x9fdcff,
              vel:new THREE.Vector3(Math.sin(ba)*11,-0.6,Math.cos(ba)*11)});
          }
          ringFx(e.group.position,0x7dd3fc,6,0.7);
        }else if(atkKind==="bossFire"&&e.atkCount%2===0){
          /* 熔火巨龍：扇形火球吐息 */
          SFX.fireBoom();
          for(var fi=0;fi<5;fi++){
            var fa=e.face+(fi-2)*0.24;
            var fball=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,10),
              new THREE.MeshBasicMaterial({color:0xff8c3a}));
            fball.position.set(e.x+Math.sin(e.face)*1.6,e.y+2.8*e.scale,e.z+Math.cos(e.face)*1.6);
            scene.add(fball);
            projectiles.push({mesh:fball,t:0,atk:e.atk*0.8,src:e,color:0xff8c3a,
              vel:new THREE.Vector3(Math.sin(fa)*13,-1.2,Math.cos(fa)*13)});
          }
          elemBurst(new THREE.Vector3(e.x+Math.sin(e.face)*1.8,e.y+2.8*e.scale,e.z+Math.cos(e.face)*1.8),
            "fire",30,3.4,0.7,0.44,2.6);
        }else if((atkKind==="bossGrass"||atkKind==="bossWater")&&e.atkCount%2===0){
          /* 森羅古樹孢子彈／潮汐守衛水泡：扇形五發 */
          if(atkKind==="bossGrass")SFX.grassBoom();else SFX.waterBoom();
          for(var gi=0;gi<5;gi++){
            var ga=e.face+(gi-2)*0.24;
            var gball=new THREE.Mesh(new THREE.SphereGeometry(0.3,12,10),
              new THREE.MeshStandardMaterial({color:atkKind==="bossGrass"?0x84cc16:0x38bdf8,
                emissive:atkKind==="bossGrass"?0x4d7c0f:0x0284c7,emissiveIntensity:1.3,
                transparent:atkKind==="bossWater",opacity:atkKind==="bossWater"?0.75:1}));
            gball.position.set(e.x+Math.sin(e.face)*1.5,e.y+2.6*e.scale,e.z+Math.cos(e.face)*1.5);
            scene.add(gball);
            projectiles.push({mesh:gball,t:0,atk:e.atk*0.75,src:e,
              color:atkKind==="bossGrass"?0xa3e635:0x7dd3fc,
              vel:new THREE.Vector3(Math.sin(ga)*12,-0.8,Math.cos(ga)*12)});
          }
          elemBurst(new THREE.Vector3(e.x+Math.sin(e.face)*1.7,e.y+2.6*e.scale,e.z+Math.cos(e.face)*1.7),
            e.elem,28,3.2,0.7,0.44,2.6);
        }else if(atkKind==="slam"||atkKind==="bossIce"||atkKind==="bossFire"||atkKind==="bossGrass"||atkKind==="bossWater"){
          /* 重擊地面：範圍震波（巨蟹鉗擊／熔岩爆裂／Boss 跺地） */
          SFX.slam();
          var slamR=(e.def.slamR||5.2)*e.scale;
          ringFx(e.group.position,e.boss?0xf59e0b:0xf97316,slamR,0.65);
          burst(new THREE.Vector3(e.x,groundH(e.x,e.z)+0.4,e.z),
            e.type==="lavaslime"?0xff8c3a:0xb08968,34,4.5,0.8,0.4,4);
          if(e.type==="lavaslime")
            elemPillar(e.x,e.z,3.2,1.0,0.8,"fire");
          if(e.type==="frostqueen")
            elemPillar(e.x,e.z,4.6,1.4,0.95,"ice");
          if(e.type==="lavadragon")
            elemPillar(e.x,e.z,5.2,1.6,1.0,"fire");
          if(e.type==="ancienttree")
            elemPillar(e.x,e.z,4.8,1.5,1.0,"grass");
          if(e.type==="tideguard")
            elemPillar(e.x,e.z,5.0,1.5,1.0,"water");
          if(!reduced&&dist<16)G.shake=Math.max(G.shake,e.boss?0.45:0.28);
          if(dist<slamR&&G.grounded)hurtPlayer(e.atk,e.x,e.z,e);
          else if(dist<slamR)hurtPlayer(e.atk*0.5,e.x,e.z,e);
        }else{
          /* 撲擊 */
          e.knockX+=Math.sin(e.face)*7.5;
          e.knockZ+=Math.cos(e.face)*7.5;
          if(dist<e.def.range+1.15)hurtPlayer(e.atk,e.x,e.z,e);
        }
        e.atkCd=atkKind==="spread"?2.6:(atkKind==="ranged"?2.3:
          (atkKind==="charger"?2.2:(atkKind==="leap"?2.0:
          (e.boss?2.4:(atkKind==="slam"?2.4:1.5)))));
        /* 攻擊後搖：給玩家反擊窗口（行為層個性值） */
        if(e.eb)e.eb.recoverT=ebDef(e).recover*((e.eb.phase>=2)?0.7:1);
      }
    }else if(e.state==="chase"&&G.playing){
      e.face=angLerp(e.face,Math.atan2(dx,dz),1-Math.pow(0.001,dt*Math.max(eSpeedMul,0.2)));
      var kind2=e.def.attack||(e.def.ranged?"ranged":"melee");
      var want=e.def.ranged?(e.def.keepDist||8.5):
        (kind2==="charger"||kind2==="leap"?e.def.range*0.92:e.def.range*0.85);
      var packMul=(e.eb&&e.eb.packT>0)?1.35:1;
      if(e.eb)e.eb.packT=Math.max(0,(e.eb.packT||0)-dt);
      var sp=e.def.speed*(e.elite&&!e.boss?1.12:1)*eSpeedMul*ebSt.moveMul*packMul*
        ((e.eb&&e.eb.phase>=2)?1.18:1);
      moving=ebChaseMove(e,dt,dist,want,sp);
      /* 專屬技能優先於普攻（有預警）；後搖中不能出招 */
      if(!ebMaybeSkill(e,dist,frozen,pSafe||pVillage)&&
         !frozen&&ebSt.moveMul>=1&&dist<(e.def.ranged?13:e.def.range+0.55)&&e.atkCd<=0&&ebTryAttack(e)){
        e.windup=e.boss?0.8:(kind2==="charger"?0.55:(kind2==="leap"?0.5:
          (kind2==="slam"?0.6:0.45)));
        /* 近戰普攻也給扇形/圓形地面預警（公平閃避） */
        if(e.boss||kind2==="slam"||kind2==="charger"||kind2==="leap")
          ringFx(e.group.position,0xef4444,(e.def.slamR||e.def.range)*e.scale,e.windup);
        else if(!e.def.ranged){
          var wm=telegraphMesh("sector",e.def.range+1.1,1.35);
          wm.position.set(e.x,groundH(e.x,e.z)+0.2,e.z);wm.rotation.y=e.face;
          scene.add(wm);
          (function(mm,life){setTimeout(function(){scene.remove(mm);disposeObj(mm);},life*1000);})(wm,e.windup);
        }
      }
    }else if(e.state==="alert"){
      moving=0; /* 警戒停頓：驚嘆標記顯示中 */
    }else if(e.state==="return"){
      /* 脫戰返回領地（不攻擊） */
      var rhx=e.homeX-e.x,rhz=e.homeZ-e.z;
      e.face=angLerp(e.face,Math.atan2(rhx,rhz),dt*3);
      e.x+=Math.sin(e.face)*e.def.speed*0.75*eSpeedMul*dt;
      e.z+=Math.cos(e.face)*e.def.speed*0.75*eSpeedMul*dt;
      moving=0.7;
    }else{
      /* 閒逛 */
      e.wanderT-=dt;
      if(e.wanderT<=0){e.wanderT=rand(2,5);e.wanderA=rand(0,TAU);}
      var hx=e.homeX-e.x,hz=e.homeZ-e.z;
      if(Math.hypot(hx,hz)>9)e.wanderA=Math.atan2(hx,hz);
      /* 巡邏靠近安全區時轉向回領地：精英／Boss 不進任何安全圈，
         所有怪物都不進風鈴村 */
      if((e.elite&&safeSpotAt(e.x,e.z,7))||villageSpotAt(e.x,e.z,7))
        e.wanderA=Math.atan2(hx,hz);
      /* 巡邏不進 Boss 場地＋緩衝帶：靠近就轉向回領地（行為轉向，非空氣牆） */
      if(!e.boss&&typeof bossArenaAt==="function"&&
         bossArenaAt(e.x,e.z,BOSS_ARENA_CLEAR_PAD+7))
        e.wanderA=Math.atan2(hx,hz);
      e.face=angLerp(e.face,e.wanderA,dt*2*eSpeedMul);
      e.x+=Math.sin(e.face)*e.def.speed*0.32*eSpeedMul*dt;
      e.z+=Math.cos(e.face)*e.def.speed*0.32*eSpeedMul*dt;
      moving=0.4;
    }
    /* 衝鋒命中判定 */
    if(e.chargeT>0){
      e.chargeT-=dt;
      if(Math.random()<dt*40)
        burst(new THREE.Vector3(e.x,e.y+0.25,e.z),0xe8dcc0,2,1,0.4,0.28,1.2);
      if(!e.chargeHit&&dist<1.5+e.def.radius*e.scale){
        e.chargeHit=true;
        hurtPlayer(e.atk*1.25,e.x,e.z,e);
      }
    }
    /* 跳躍撲擊落地 */
    if(e.leapT>0){
      e.leapT-=dt;
      e.leapVy-=26*dt;
      e.leapY=Math.max(0,(e.leapY||0)+e.leapVy*dt);
      if(e.leapT<=0){
        e.leapY=0;
        SFX.slam();
        ringFx(e.group.position,0x4caf50,3.0,0.55);
        burst(new THREE.Vector3(e.x,groundH(e.x,e.z)+0.3,e.z),0xa5d6a7,20,3,0.6,0.34,3);
        if(dist<2.7&&G.grounded)hurtPlayer(e.atk,e.x,e.z,e);
      }
    }
    /* 擊退衰減 */
    e.x+=e.knockX*dt;e.z+=e.knockZ*dt;
    e.knockX*=Math.pow(0.001,dt);e.knockZ*=Math.pow(0.001,dt);
    /* 與其他敵人分離（遠處敵人跳過，省效能） */
    if(dist<65)for(var j=0;j<enemies.length;j++){
      var o=enemies[j];if(o===e||o.dead)continue;
      var sx=e.x-o.x,sz=e.z-o.z,sd=Math.hypot(sx,sz),min=(e.def.radius+o.def.radius)*1.15;
      if(sd<min&&sd>0.01){e.x+=sx/sd*(min-sd)*0.5;e.z+=sz/sd*(min-sd)*0.5;}
    }
    /* 安全區硬邊界：精英／Boss 不得進入任何安全圈；所有怪物無論
       追擊、衝鋒、擊退或被拉扯，都不得進入風鈴村（止步村邊） */
    if(e.elite){
      var safeQ=pushOutOfSafe(e.x,e.z,0.8);
      e.x=safeQ.x;e.z=safeQ.z;
    }else{
      var vilQ2=pushOutOfVillage(e.x,e.z,0.8);
      e.x=vilQ2.x;e.z=vilQ2.z;
    }
    /* Boss 不出自己的場地；非 Boss 不用空氣牆擋（會卡在邊界），
       進場/追進場一律由行為層脫戰退回領地（ebThink arenaBlock） */
    if(e.boss){
      var ba=null;
      for(var bai=0;bai<BOSS_ARENAS.length;bai++)
        if(BOSS_ARENAS[bai].type===e.type)ba=BOSS_ARENAS[bai];
      if(ba){
        var bdx=e.x-ba.x,bdz=e.z-ba.z,bd=Math.hypot(bdx,bdz),bMax=ba.r-1.2;
        if(bd>bMax&&bd>0.01){e.x=ba.x+bdx/bd*bMax;e.z=ba.z+bdz/bd*bMax;}
      }
    }
    /* 位置與動畫 */
    var gy=groundH(e.x,e.z);
    var bob=0;
    if(e.type==="slime"||e.type==="lavaslime")bob=Math.abs(Math.sin(e.t*(moving?7:3)))*0.34*(moving?1:0.4);
    else if(e.def.flying)bob=2.3+Math.sin(e.t*2.4)*0.32;
    else bob=Math.abs(Math.sin(e.t*8))*0.07*moving;
    e.y=gy+bob+(e.leapY||0)+((e.eb&&e.eb.launchY)||0);
    e.group.position.set(e.x,e.y,e.z);
    e.group.rotation.y=e.face;
    if((e.type==="slime"||e.type==="lavaslime")&&e.windup<=0){
      var sq=1+Math.sin(e.t*(moving?7:3))*0.16;
      e.group.scale.set(e.scale*(2-sq)*0.96,e.scale*sq,e.scale*(2-sq)*0.96);
    }
    if(e.type==="wolf"||e.type==="boar")e.group.rotation.x=Math.sin(e.t*9)*0.05*moving;
    if(e.type==="penguin")e.group.rotation.z=Math.sin(e.t*10)*0.16*moving;
    if(e.type==="crab")e.group.rotation.z=Math.sin(e.t*6)*0.07*moving;
    if(e.type==="frog"&&e.leapT<=0)e.group.scale.y=e.scale*(1-Math.max(0,Math.sin(e.t*5))*0.12*moving);
    /* 受擊 squash 彈簧：壓扁→回彈（Boss 幅度減半） */
    if(e.hitSquash>0){
      e.hitSquash=Math.max(0,e.hitSquash-dt*3.4);
      var sqEnv=Math.sin((1-e.hitSquash)*Math.PI)*(e.boss?0.1:0.2);
      e.group.scale.set(e.scale*(1+sqEnv*0.7),e.scale*(1-sqEnv),e.scale*(1+sqEnv*0.7));
    }
    if(e.def.flying)e.group.rotation.z=Math.sin(e.t*3)*0.12;
    /* 倒地/硬直姿態：倒地傾倒、硬直後仰 */
    if(e.eb&&e.eb.downT>0&&!e.def.flying)e.group.rotation.x=-1.15*Math.min(1,e.eb.downT*3);
    else if(e.eb&&e.eb.staggerT>0)e.group.rotation.x=-0.28;
    /* 前搖蓄勢姿態（原神式）：普攻/技能/Boss 絕招蓄力時明顯後仰舉勢，
       元素核心同步脈動發光，玩家看姿態就知道要閃 */
    else if(e.windup>0||e.telegraph||(e.eb&&e.eb.skill)){
      var wprog=e.telegraph?Math.min(1,e.telegraph.t/(e.telegraph.dur||e.telegraph.sk.dur||1))
        :(e.eb&&e.eb.skill?Math.min(1,e.eb.skill.t/e.eb.skill.dur):0.65);
      e.group.rotation.x=-0.3*Math.sin(Math.min(1,wprog)*Math.PI*0.72);
      if(e.group.userData.elemCore){
        var cp=1+Math.sin(e.t*22)*0.45+wprog*0.7;
        e.group.userData.elemCore.scale.setScalar((e.boss?0.17:0.1)*cp);
      }
    }
    else if(e.type!=="wolf"&&e.type!=="boar")e.group.rotation.x=0;
    if(!(e.windup>0||e.telegraph||(e.eb&&e.eb.skill))&&e.group.userData.elemCore)
      e.group.userData.elemCore.scale.setScalar(e.boss?0.17:0.1);
    if(e.group.userData.core)e.group.userData.core.rotation.y+=dt*2;
    if(e.group.userData.tierRing){
      e.group.userData.tierRing.rotation.z+=dt*(e.boss?1.6:2.2);
      e.group.userData.tierRing.material.opacity=0.65+Math.sin(e.t*5)*0.3;
    }
    /* Boss 沉睡：低調呼吸＋核心微光脈動，玩家進場/先手才甦醒 */
    if(e.boss&&e.bossState==="sleeping"){
      var br=1+Math.sin(e.t*1.6)*0.025;
      e.group.scale.set(e.scale,e.scale*br,e.scale);
      e.group.rotation.x=0.12;
      if(e.group.userData.elemCore)
        e.group.userData.elemCore.scale.setScalar(0.13+Math.sin(e.t*1.6)*0.03);
    }
    /* 破勢窗口：核心外露放大發光，玩家看得到反擊時機 */
    e.coreExposeT=Math.max(0,(e.coreExposeT||0)-dt);
    if(e.coreExposeT>0&&e.group.userData.elemCore)
      e.group.userData.elemCore.scale.setScalar((e.boss?0.17:0.1)*(1.9+Math.sin(e.t*18)*0.35));
    /* 距離剔除：遠處怪物不繪製，地圖變大也不拖效能 */
    e.group.visible=dist<(e.boss?135:102);
    /* 受擊閃白 */
    if(e.flash>0){
      e.flash-=dt;
      if(!e._flashed){e._flashed=true;e.group.traverse(function(o){
        if(o.isMesh&&o.material&&o.material.emissive!==undefined&&!o.userData._e){
          o.userData._e=o.material.emissive.getHex();
          o.material=o.material.clone();
          o.material.emissive=new THREE.Color(0xffffff);
          o.material.emissiveIntensity=0.75;
        }
      });}
    }else if(e._flashed){
      e._flashed=false;
      e.group.traverse(function(o){
        if(o.isMesh&&o.userData._e!==undefined){
          o.material.emissive=new THREE.Color(o.userData._e);
          o.material.emissiveIntensity=o.userData._e?0.9:0;
          delete o.userData._e;
        }
      });
    }
    /* 頭頂 Lv.＋細紅血條（原神式）：近距離/交戰才明顯，遠處淡出；
       平常低調（半透明），受擊或交戰中全亮 */
    var engaged=e.state==="chase"||e.windup>0||!!e.telegraph||(e.eb&&!!e.eb.skill);
    var barRange=e.boss?52:36;
    e.bar.sprite.visible=dist<barRange&&!(e.boss&&e.bossState==="sleeping");
    if(e.bar.sprite.visible){
      var fade=dist>barRange*0.72?1-(dist-barRange*0.72)/(barRange*0.28):1;
      e.bar.sprite.material.opacity=Math.max(0.12,fade)*(engaged||e.flash>0||e.hp<e.maxHp?1:0.55);
    }
    /* 元素附著圖示：燃燒/緩速/凍結/麻痺/纏繞/破防或剛受擊附著期間才顯示 */
    e.auraT=Math.max(0,(e.auraT||0)-dt);
    var auraElem=e.burnT>0?"fire":(e.freezeT>0||e.slowT>0?"ice":
      (e.stunT>0?"thunder":(e.rootT>0?"grass":(e.armorBreakT>0?"rock":
      (e.auraT>0?e.auraElem:null)))));
    if(e.elemIcon){
      e.elemIcon.visible=!!auraElem&&dist<40;
      if(auraElem&&e.elemIcon.userData.setElem)e.elemIcon.userData.setElem(auraElem);
    }
    /* 頂部長血條只在真正交戰時出現；安全圈內不跳 */
    if(e.elite&&engaged&&!pSafe&&dist<(e.boss?64:42)&&G.playing&&(!boss||dist<Math.hypot(boss.x-G.px,boss.z-G.pz)))boss=e;
  }
  /* 頂部交戰血條（原神式）：名字・稱號 Lv.等級＋長血條，不寫精英/BOSS/血量數字 */
  if(boss){
    var bName=boss.def.name+(boss.def.title?"・"+boss.def.title:"")+"　Lv."+(boss.level||1);
    var bPct=Math.round(clamp(boss.hp/boss.maxHp*100,0,100)*2)/2;
    if(bossBarCache!==bName+"|"+bPct){
      bossBarCache=bName+"|"+bPct;
      $("bossBar").style.display="block";
      $("bossName").textContent=bName;
      $("bossFill").style.width=bPct+"%";
    }
  }else if(bossBarCache!==""){bossBarCache="";$("bossBar").style.display="none";}
  /* 投射物 */
  for(var k=projectiles.length-1;k>=0;k--){
    var p=projectiles[k];p.t+=dt;
    p.mesh.position.addScaledVector(p.vel,dt);
    if(Math.random()<dt*16)
      burst(p.mesh.position,p.color||0xc084fc,1,0.3,0.35,0.3,0.2);
    if(villageSpotAt(p.mesh.position.x,p.mesh.position.z,0))p.t=99;
    var pd=Math.hypot(p.mesh.position.x-G.px,p.mesh.position.z-G.pz);
    var pyOk=Math.abs(p.mesh.position.y-(G.py+1.1))<1.15;
    if(pd<0.85&&pyOk){hurtPlayer(p.atk,p.mesh.position.x,p.mesh.position.z,p.src);p.t=99;}
    if(p.t>3.2||p.mesh.position.y<groundH(p.mesh.position.x,p.mesh.position.z)){
      burst(p.mesh.position,p.color||0xa855f7,10,2,0.4,0.3,2);
      scene.remove(p.mesh);disposeObj(p.mesh);projectiles.splice(k,1);
    }
  }
}
