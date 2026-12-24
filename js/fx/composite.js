/* 《蒼嵐物語》js/fx/composite.js — 複合特效層/命中起手收尾（由 js/fx.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ===== 複合特效層（原神式多層疊加，原創實作）=====
   每次攻擊疊 3-5 層：雙層弧光（slashArc）＋元素專屬形狀碎片
   （spawnShards）＋命中閃光球／地面衝擊環（hitFx）＋地面法陣
   （groundSig）＋池化點光源脈衝（pulseLight）。
   效能護欄：碎片／閃光／衝擊環／弧光全部物件池＋共用幾何，
   碎片同時上限、特效總量上限、低畫質檔粒子減半；
   光源只有固定 2 盞池化燈，絕不 per-effect 新建燈
   （避免燈數變化觸發 shader 重編譯卡頓）。 */
function fxDensityScale(){
  var d=(typeof fxDensity==="number")?fxDensity:1;
  return d<0.6?0.5:d;   /* 自動畫質低檔：特效粒子減半 */
}
function fxCount(n){return Math.max(1,Math.round(n*fxDensityScale()));}
var shardGeoCache={},shardPool=[],fxShardAlive=0;
function shardGeo(shape){
  if(!shardGeoCache[shape]){
    if(shape==="octa")shardGeoCache[shape]=new THREE.OctahedronGeometry(0.16);
    else if(shape==="tetra")shardGeoCache[shape]=new THREE.TetrahedronGeometry(0.17);
    else if(shape==="leaf")shardGeoCache[shape]=new THREE.ConeGeometry(0.11,0.42,5);
    else if(shape==="star")shardGeoCache[shape]=new THREE.OctahedronGeometry(0.15);
    else shardGeoCache[shape]=new THREE.SphereGeometry(0.11,8,6); /* ember/drop */
  }
  return shardGeoCache[shape];
}
/* 元素專屬形狀碎片：火=餘燼上升、冰=菱形冰晶、雷=四面火花、
   水=水滴泡泡上浮、草/風=葉片羽毛旋轉飄、岩=碎石重力墜落、
   光=星芒拉長閃爍。
   mode: radial 放射 / inward 向心匯聚 / rain 粒子雨 / spiral 切線旋轉 */
var SHARD_TEX={ember:"glow",drop:"drop",leaf:"leaf",octa:"crystal",star:"star",tetra:"streak"};
function spawnShards(pos,elem,count,speed,life,size,up,mode){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  count=fxCount(count);
  var cap=fxDensityScale()<1?80:170;
  if(effects.length>240)return;
  for(var i=0;i<count;i++){
    if(fxShardAlive>=cap)return;
    var shape=cfg.shape;
    var solid=(elem==="rock");           /* 只有碎石保留實體，其餘全軟粒子 */
    var key=shape+(solid?"#s":"");
    var entry=null;
    for(var pi=shardPool.length-1;pi>=0;pi--)
      if(shardPool[pi].key===key){entry=shardPool.splice(pi,1)[0];break;}
    if(!entry){
      var obj,mat;
      if(solid){
        obj=new THREE.Mesh(shardGeo(shape),
          new THREE.MeshBasicMaterial({transparent:true,opacity:0.95,depthWrite:false}));
        mat=obj.material;
      }else{
        mat=new THREE.SpriteMaterial({map:FX_TEX[SHARD_TEX[shape]||"glow"],
          transparent:true,opacity:0.95,depthWrite:false});
        obj=new THREE.Sprite(mat);
      }
      obj.renderOrder=16;
      entry={mesh:obj,mat:mat,shape:shape,key:key,solid:solid};
    }
    var m=entry.mesh;
    var colMain=new THREE.Color(i%3===2?cfg.light:cfg.main);
    var colHot=colMain.clone().lerp(new THREE.Color(0xffffff),0.65);
    entry.mat.color.copy(colHot);
    entry.mat.opacity=0;
    entry.mat.blending=cfg.add?THREE.AdditiveBlending:THREE.NormalBlending;
    if(!solid)entry.mat.rotation=rand(0,TAU);
    var sc=(size||1)*rand(0.6,1.45);
    var baseSX,baseSY;
    if(solid){baseSX=baseSY=sc;}
    else if(shape==="star"){baseSX=sc*0.85;baseSY=sc*0.85;}
    else if(shape==="leaf"){baseSX=sc*0.62;baseSY=sc*0.62;}
    else if(shape==="octa"){baseSX=sc*0.55;baseSY=sc*0.78;}
    else if(shape==="tetra"){baseSX=sc*0.8;baseSY=sc*0.8;}
    else{baseSX=sc*0.58;baseSY=sc*0.58;}
    m.scale.set(baseSX*0.2,baseSY*0.2,sc*0.2);
    var a=rand(0,TAU),vel=new THREE.Vector3();
    if(mode==="inward"){
      var r0=rand(1.9,3.1);
      m.position.set(pos.x+Math.cos(a)*r0,pos.y+rand(-0.5,0.9),pos.z+Math.sin(a)*r0);
      vel.set(-Math.cos(a)*(speed||3.4),rand(0.4,1.4),-Math.sin(a)*(speed||3.4));
    }else if(mode==="rain"){
      var rr=Math.sqrt(Math.random())*4.6;
      m.position.set(pos.x+Math.cos(a)*rr,pos.y+rand(3.5,6.5),pos.z+Math.sin(a)*rr);
      vel.set(rand(-0.5,0.5),-rand(3.2,5.2),rand(-0.5,0.5));
    }else if(mode==="spiral"){
      m.position.set(pos.x+rand(-0.4,0.4),pos.y+rand(-0.3,0.6),pos.z+rand(-0.4,0.4));
      vel.set(Math.cos(a)*(speed||3),rand(0.4,1)*(up||2.4),Math.sin(a)*(speed||3));
      vel.x+=-Math.sin(a)*2.6;vel.z+=Math.cos(a)*2.6;
    }else{
      m.position.set(pos.x+rand(-0.25,0.25),pos.y+rand(-0.25,0.35),pos.z+rand(-0.25,0.25));
      var sp=rand(0.35,1)*(speed||3.2);
      vel.set(Math.cos(a)*sp,rand(0.25,1)*(up||3),Math.sin(a)*sp);
    }
    if(solid)m.rotation.set(rand(0,TAU),rand(0,TAU),rand(0,TAU));
    vel.multiplyScalar(rand(0.6,1.45));   /* 速度差異 ±40%+ */
    scene.add(m);
    fxShardAlive++;
    var sDelay=rand(0,0.08);              /* 出生錯開 0-80ms，不齊發 */
    effects.push({obj:m,t:-sDelay,life:(life||0.65)*rand(0.6,1.45)+sDelay,kind:"shard",entry:entry,
      vel:vel,grav:mode==="rain"?1.5:cfg.grav,phase:rand(0,TAU),
      sway:(elem==="grass"||elem==="wind")?1:0,
      spinX:rand(-9,9),spinY:rand(-9,9),baseScale:sc,
      baseSX:baseSX,baseSY:baseSY,colHot:colHot,colMain:colMain});
  }
}
/* 命中閃光（池化）：柔光 sprite 核心＋大範圍低 alpha 光暈，
   邊界完全羽化，取代實心光球的硬邊 */
var flashPool=[];
function flashFx(pos,color,maxR,life){
  if(effects.length>240)return;
  var entry=flashPool.pop();
  if(!entry){
    var g=new THREE.Group();
    var haloMat=new THREE.SpriteMaterial({map:FX_TEX.glow,transparent:true,
      opacity:0.22,depthWrite:false,blending:THREE.AdditiveBlending});
    var halo=new THREE.Sprite(haloMat);halo.renderOrder=15;
    var coreMat=new THREE.SpriteMaterial({map:FX_TEX.glow,transparent:true,
      opacity:0.85,depthWrite:false,blending:THREE.AdditiveBlending});
    var core=new THREE.Sprite(coreMat);core.renderOrder=16;
    g.add(halo);g.add(core);
    entry={group:g,core:core,halo:halo,coreMat:coreMat,haloMat:haloMat};
  }
  entry.coreMat.color.setHex(0xffffff).lerp(new THREE.Color(color),0.45);
  entry.haloMat.color.setHex(color);
  entry.colMain=new THREE.Color(color);
  entry.group.position.copy(pos);
  entry.core.scale.setScalar(0.1);entry.halo.scale.setScalar(0.2);
  scene.add(entry.group);
  effects.push({obj:entry.group,t:0,life:life||0.24,kind:"flash",entry:entry,maxR:maxR||0.9});
}
/* 地面衝擊環（池化、shader）：環帶擴散變薄＋徑向羽化＋噪聲溶散 */
var shockPool=[];
function shockRingFx(x,z,color,maxR,life,y){
  if(effects.length>240)return;
  var entry=shockPool.pop();
  if(!entry){var m0=fxRingMesh();entry={mesh:m0,mat:m0.material};}
  entry.mat.uniforms.uColor.value.setHex(color);
  entry.mat.uniforms.uProgress.value=0;
  entry.mat.uniforms.uOpacity.value=0.95;
  entry.mat.uniforms.uSeed.value=Math.random()*10;
  entry.mesh.rotation.set(-Math.PI/2,0,rand(0,TAU));
  var sgy=groundH(x,z),sy2=(y!=null?y:sgy+0.16);
  entry.mesh.position.set(x,sy2,z);
  entry.mat.uniforms.uConform.value=(sy2<sgy+0.7)?1:0;
  entry.mat.uniforms.uLift.value=Math.max(0.1,sy2-sgy);
  entry.mat.uniforms.uGroundY.value=(sy2<sgy+0.7)?-999:sgy;
  entry.mesh.scale.setScalar(maxR||2.4);
  scene.add(entry.mesh);
  effects.push({obj:entry.mesh,t:0,life:life||0.45,kind:"shockring",entry:entry,maxR:maxR||2.4});
}
/* 池化光源脈衝：全場固定 2 盞，輪替使用，強度快速衰減 */
var fxLights=[],fxLightIdx=0;
for(var _fli=0;_fli<2;_fli++){
  var _fl=new THREE.PointLight(0xffffff,0,11,1.9);
  scene.add(_fl);fxLights.push({light:_fl,t:0,life:0.3,peak:0});
}
function pulseLight(pos,color,peak,life){
  var slot=fxLights[fxLightIdx++%fxLights.length];
  slot.light.color.setHex(color);
  slot.light.position.set(pos.x,pos.y+0.6,pos.z);
  slot.t=0;slot.life=life||0.32;slot.peak=peak||1.4;
  slot.light.intensity=slot.peak;
}
function updateFxLights(dt){
  for(var i=0;i<fxLights.length;i++){
    var s=fxLights[i];
    if(s.light.intensity<=0)continue;
    s.t+=dt;
    var f=s.t/s.life;
    s.light.intensity=f>=1?0:s.peak*(1-f)*(1-f);
  }
}
/* 命中複合回饋：閃光球＋放射碎片＋地面衝擊環＋光源脈衝。
   同幀多目標（大招 AoE）自動節流，避免洗版與效能尖峰。 */

/* ===== 時間軸編排（去僵硬核心）=====
   每招分 anticipation（蓄勢/匯聚）→ burst（爆發）→ linger（殘留），
   層與層錯峰 30-140ms 依序觸發，不再全部同幀齊發。
   排程以遊戲時間推進（吃 hitstop/慢動作縮放，與演出同步）。 */
var fxQueue=[];
function fxAfter(delay,fn){
  if(delay<=0){fn();return;}
  if(fxQueue.length>160)return;
  fxQueue.push({t:delay,fn:fn});
}
function fxProcessQueue(dt){
  for(var i=fxQueue.length-1;i>=0;i--){
    fxQueue[i].t-=dt;
    if(fxQueue[i].t<=0){var fn=fxQueue[i].fn;fxQueue.splice(i,1);fn();}
  }
}
/* 全域風場：方向緩慢漂移，粒子受風與局部渦流影響（次級運動） */
var fxWindAngle=0.8;
function fxWindVec(out){
  out.set(Math.cos(fxWindAngle),0,Math.sin(fxWindAngle))
     .multiplyScalar(CFG.fx.windStrength);
  return out;
}
var _fxWind=new THREE.Vector3();
/* 地面元素殘留 decal（魔獸式）：焦痕/結霜/水漬貼合地形、徑向羽化溶散，池化上限 */
var decalPool=[],decalAlive=0;
function groundDecalFx(x,z,elem,radius){
  if(decalAlive>=CFG.fx.decalCap||effects.length>CFG.fx.effectCap)return;
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var entry=decalPool.pop();
  if(!entry){
    if(!fxPlaneGeo)fxPlaneGeo=new THREE.PlaneGeometry(2,2,28,28);
    var mesh=new THREE.Mesh(fxPlaneGeo,fxDiscMaterial());
    mesh.rotation.x=-Math.PI/2;mesh.renderOrder=11;mesh.userData.sharedGeo=true;
    entry={mesh:mesh,mat:mesh.material};
  }
  entry.mat.uniforms.uColor.value.setHex(cfg.main);
  entry.mat.uniforms.uSeed.value=Math.random()*10;
  entry.mat.uniforms.uLift.value=0.1;
  entry.mat.uniforms.uOpacity.value=0;
  entry.mesh.position.set(x,groundH(x,z)+0.1,z);
  entry.mesh.rotation.z=rand(0,TAU);
  var r=(radius||1.6)*rand(0.85,1.2);
  entry.mesh.scale.set(r*rand(0.85,1.15),r,1);   /* 非等比，殘留形狀不規則 */
  scene.add(entry.mesh);decalAlive++;
  effects.push({obj:entry.mesh,t:0,life:CFG.fx.decalLife*rand(0.8,1.25),
    kind:"decal",entry:entry});
}
/* 範圍圈（魔獸式地面預警/範圍感）：柔和脈動邊界，非硬圈 */
function rangeRingFx(x,z,elem,radius,life){
  if(effects.length>CFG.fx.effectCap)return;
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var entry=ringPool.pop();
  if(!entry){var m0=fxRingMesh();entry={mesh:m0,mat:m0.material};}
  entry.mat.uniforms.uColor.value.setHex(cfg.main);
  entry.mat.uniforms.uSeed.value=Math.random()*10;
  entry.mat.uniforms.uConform.value=1;
  entry.mat.uniforms.uLift.value=0.15;
  entry.mat.uniforms.uGroundY.value=-999;
  entry.mesh.rotation.set(-Math.PI/2,0,rand(0,TAU));
  entry.mesh.position.set(x,groundH(x,z)+0.15,z);
  entry.mesh.scale.setScalar(radius||4);
  scene.add(entry.mesh);
  effects.push({obj:entry.mesh,t:0,life:life||0.85,kind:"range",entry:entry,
    radius:radius||4});
}
/* 元素附著（原神式）：命中後怪物身上元素色光暈＋繞身小粒子，約 0.65 秒溶散 */
var attachPool=[];
function attachFx(enemy,elem,big){
  if(!enemy||enemy.dead||effects.length>CFG.fx.effectCap)return;
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var entry=attachPool.pop();
  if(!entry){
    var g=new THREE.Group(),mats=[];
    for(var i=0;i<3;i++){
      var mat=new THREE.SpriteMaterial({map:FX_TEX.glow,transparent:true,
        opacity:0,depthWrite:false,blending:THREE.AdditiveBlending});
      var sp=new THREE.Sprite(mat);sp.renderOrder=16;g.add(sp);mats.push(mat);
    }
    entry={group:g,mats:mats};
  }
  entry.mats.forEach(function(m,i){m.color.setHex(i===0?cfg.light:cfg.main);});
  scene.add(entry.group);
  effects.push({obj:entry.group,t:0,life:CFG.fx.attachLife,kind:"attach",
    entry:entry,enemy:enemy,elem:elem,big:!!big,phase:rand(0,TAU)});
}
Bus.on("enemy:hit",function(d){attachFx(d.enemy,d.elem,d.big);});

var hitFxWindow={t:-9,n:0};
function hitFx(pos,elem,big){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var now=(typeof G!=="undefined")?G.time:0;
  if(now-hitFxWindow.t>0.09){hitFxWindow.t=now;hitFxWindow.n=0;}
  hitFxWindow.n++;
  if(hitFxWindow.n>6&&!big)return;
  /* 時間軸：閃光(0) → 碎片(+35ms) → 衝擊環(+75ms) → 地面殘留(+110ms) */
  var p0=pos.clone();
  flashFx(p0,cfg.light,big?1.6:0.85,big?0.32:0.22);
  if(hitFxWindow.n<=3||big)pulseLight(p0,cfg.main,big?2.6:1.25,big?0.42:0.28);
  fxAfter(CFG.fx.staggerHit,function(){
    spawnShards(p0,elem,big?15:7,big?4.4:3.1,0.6,big?1.25:0.95,3.4,"radial");});
  fxAfter(CFG.fx.staggerRing,function(){
    shockRingFx(p0.x,p0.z,cfg.main,big?2.9:1.7,0.42);});
  if(big||Math.random()<0.35)fxAfter(CFG.fx.staggerDecal,function(){
    groundDecalFx(p0.x,p0.z,elem,big?2.2:1.4);});
  if(elem==="thunder"&&(big||Math.random()<0.5))
    zigzagFx(new THREE.Vector3(pos.x+rand(-0.5,0.5),pos.y+2.6,pos.z+rand(-0.5,0.5)),
             pos.clone(),0xfde047,0.4,0.2);
  if(elem==="water")shockRingFx(pos.x,pos.z,0x93c5fd,big?2.1:1.25,0.55,pos.y-0.5);
}
/* 揮擊複合層：前方元素碎片＋（終結段）閃光與光源，弧光由 slashArc 雙層負責 */
function swingFx(elem,final,frontPos){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  spawnShards(frontPos,elem,final?16:8,final?4.2:3.2,0.55,final?1.2:0.9,3.0,
    elem==="wind"?"spiral":"radial");
  if(final){
    var fp=frontPos.clone();
    flashFx(fp,cfg.light,1.5,0.3);
    pulseLight(fp,cfg.main,2.4,0.4);
    fxAfter(CFG.fx.staggerRing,function(){shockRingFx(fp.x,fp.z,cfg.main,3.2,0.5);});
    fxAfter(CFG.fx.staggerDecal,function(){groundDecalFx(fp.x,fp.z,elem,1.9);});
  }
}
/* 起手複合層（戰技／大招／蓄力釋放）：向心匯聚＋爆發環＋閃光＋光源 */
function castFx(elem,x,y,z,big){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var c=new THREE.Vector3(x,y+1.15,z);
  Bus.emit("combat:cast",{elem:elem,big:!!big});
  /* anticipation：向心匯聚＋地面範圍圈先行；burst 錯峰後爆發 */
  spawnShards(c,elem,big?30:18,big?4.6:3.8,0.62,1.1,1.2,"inward");
  rangeRingFx(x,z,elem,big?6.4:4.4,big?1.0:0.8);
  var dly=big?CFG.fx.staggerCastBig:CFG.fx.staggerCast;
  fxAfter(dly,function(){
    flashFx(c,cfg.light,big?2.3:1.5,big?0.4:0.3);
    pulseLight(c,cfg.main,big?3.4:2.2,big?0.55:0.42);
    shockRingFx(x,z,cfg.main,big?5.6:3.8,big?0.7:0.55);
  });
  fxAfter(dly+0.07,function(){
    shockRingFx(x,z,cfg.light,big?3.8:2.6,big?0.55:0.45,(y||0)+0.3);});
}
/* 收尾複合層（大招結束／蓄力滿階）：雙衝擊波＋地面法陣＋粒子雨＋光源 */
function finaleFx(elem,x,z,big){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  var gy=groundH(x,z);
  Bus.emit("combat:finale",{elem:elem,big:!!big});
  /* burst：閃光＋主衝擊波 → 法陣/副波(+90ms) → 粒子雨/放射(+180ms) → 殘留 decal */
  flashFx(new THREE.Vector3(x,gy+1.5,z),cfg.light,big?3:2.2,0.45);
  pulseLight(new THREE.Vector3(x,gy+1.6,z),cfg.main,big?4:2.8,0.6);
  shockRingFx(x,z,cfg.main,big?8.5:6.2,0.85,gy+0.2);
  fxAfter(CFG.fx.staggerFinale,function(){
    shockRingFx(x,z,cfg.light,big?6:4.4,0.65,gy+0.34);
    groundSig(elem,x,z,big?6.6:5.2,1.7);
    rangeRingFx(x,z,elem,big?7.2:5.4,1.1);
  });
  fxAfter(CFG.fx.staggerFinale*2,function(){
    spawnShards(new THREE.Vector3(x,gy+0.4,z),elem,big?34:22,2.2,1.15,1.1,1,"rain");
    spawnShards(new THREE.Vector3(x,gy+1.2,z),elem,big?24:16,5.2,0.8,1.15,5,"radial");
  });
  fxAfter(CFG.fx.staggerFinale*3,function(){
    groundDecalFx(x,z,elem,big?4.6:3.4);});
}
/* 蓄力匯聚：粒子向角色向心流動，蓄越久越密（由 updateCharge 節流呼叫） */
function chargeGatherFx(elem,chK){
  spawnShards(new THREE.Vector3(G.px,G.py+1.2,G.pz),elem,
    3+Math.round(chK*7),3.2+chK*2.2,0.5,0.8+chK*0.6,1.0,"inward");
}
