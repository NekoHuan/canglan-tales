/* 《蒼嵐物語》js/world/terrain.js — 世界層：地形高度、地表、裝飾、氛圍、風鈴村/NPC、安全區邏輯。
   依賴：core、data(ZONES/PORTALS)。對外：groundH/zoneAt/safeSpotAt/updateAtmosphere/updateVillage。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 世界：六大區域 =================
   地圖半徑 150 → 252（面積約 2.8 倍）。六區：風之原野（中央）、
   翠影森林（西北）、星湖湖畔（西南）、霜雪高原（北）、
   熔火火山（東南）、古代遺跡（東北）。每區地形高度、地表顏色、
   裝飾、怪物與 Boss 都不同；小地圖同步畫出區域色塊與 Boss 標記。 */
/* power＝區域強度分級：神像所在的風之原野最弱（×1），
   森林→湖畔→雪原→火山→遺跡逐區提高，與五段怪物強度倍率疊乘，
   獎勵同步提高（見 spawnEnemy / killEnemy）。 */
/* 每區一座傳送門：gate＝門的實體位置，dest＝傳送抵達點（門前空地）；
   原野傳送門就在風之神像旁，抵達點即神像旁的出生點。
   雪原／火山／遺跡的門設在區域入口（離 Boss 競技場與精英領地遠），
   一傳送不會直接撞上精英或 Boss。 */
function zoneById(id){for(var i=0;i<ZONES.length;i++)if(ZONES[i].id===id)return ZONES[i];return ZONES[0];}
function portalOf(zoneId){for(var i=0;i<PORTALS.length;i++)if(PORTALS[i].zoneId===zoneId)return PORTALS[i];return PORTALS[0];}
/* ================= 安全區 =================
   傳送門與風之神像周圍半徑 CFG.world.safeR：精英怪與 Boss 的生成／重生點都在
   圈外，巡邏與追擊不得進入；圈內最多幾隻小怪。
   風鈴村（中心 26,20、半徑 CFG.world.villageR）更嚴格：所有怪物都不生成、
   不巡邏、不追擊進村，玩家在村內時怪物解仇恨返回領地、投射物失效。 */
/* 安全圈/村莊半徑見 CFG.world.safeR / villageR */
var SAFE_SPOTS=PORTALS.map(function(pt){
  return {zoneId:pt.zoneId,x:(pt.x+pt.dx)/2,z:(pt.z+pt.dz)/2};
});
SAFE_SPOTS.push({zoneId:"statue",x:0,z:-9});   /* 風之神像同樣安全 */
var VILLAGE_SPOT={zoneId:"village",x:26,z:20,r:CFG.world.villageR};
SAFE_SPOTS.push(VILLAGE_SPOT);                 /* 風鈴村安全區 */
function safeSpotAt(x,z,pad){
  var best=null,bd=1e9;
  for(var i=0;i<SAFE_SPOTS.length;i++){
    var s=SAFE_SPOTS[i],r=(s.r||CFG.world.safeR)+(pad||0),d=Math.hypot(x-s.x,z-s.z);
    if(d<r&&d<bd){bd=d;best=s;}
  }
  return best;
}
function playerInSafe(){
  return typeof G!=="undefined"&&!!G&&!!safeSpotAt(G.px,G.pz,0);
}
function villageSpotAt(x,z,pad){
  return Math.hypot(x-VILLAGE_SPOT.x,z-VILLAGE_SPOT.z)<CFG.world.villageR+(pad||0);
}
function playerInVillage(){
  return typeof G!=="undefined"&&!!G&&villageSpotAt(G.px,G.pz,0);
}
/* 把點推到所有安全圈外（各圈半徑+margin），回傳新座標 */
function pushOutOfSafe(x,z,margin){
  for(var i=0;i<SAFE_SPOTS.length;i++){
    var s=SAFE_SPOTS[i],r=(s.r||CFG.world.safeR)+(margin||0);
    var dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);
    if(d<r){
      if(d<0.01){dx=1;dz=0;d=1;}
      x=s.x+dx/d*r;z=s.z+dz/d*r;
    }
  }
  return {x:x,z:z};
}
/* 只推到風鈴村外（小怪用：傳送門圈可進、村莊不可進） */
function pushOutOfVillage(x,z,margin){
  var r=CFG.world.villageR+(margin||0);
  var dx=x-VILLAGE_SPOT.x,dz=z-VILLAGE_SPOT.z,d=Math.hypot(dx,dz);
  if(d<r){
    if(d<0.01){dx=1;dz=0;d=1;}
    x=VILLAGE_SPOT.x+dx/d*r;z=VILLAGE_SPOT.z+dz/d*r;
  }
  return {x:x,z:z};
}
/* 傳送抵達／神像復活時：附近若有精英或 Boss，把牠們送回各自領地，
   保證一落地周圍沒有精英／Boss。 */
function clearSafeArrival(cx,cz){
  if(typeof enemies==="undefined"||!enemies)return;
  enemies.forEach(function(e){
    if(e.dead||!e.elite)return;
    if(Math.hypot(e.x-cx,e.z-cz)>=CFG.world.safeR+20&&
       Math.hypot(e.x-G.px,e.z-G.pz)>=54)return;
    if(e.telegraph&&typeof clearTelegraph==="function")clearTelegraph(e);
    e.x=e.homeX;e.z=e.homeZ;e.state="idle";e.windup=0;
    e.knockX=0;e.knockZ=0;e.chargeT=0;e.leapT=0;e.leapY=0;
    e.y=groundH(e.x,e.z)+(e.def.flying?2.3:0);
    e.group.position.set(e.x,e.y,e.z);
    e.group.scale.setScalar(e.scale);
  });
}
/* 星湖水面（游泳判定共用）：湖面圓盤在 groundH(湖心)+2.6，
   只有湖床低於水面 0.35 以上處才算可游泳水域（岸邊淺灘照常走路）。 */
var LAKE_Y=null;
function lakeSurfaceY(){
  if(LAKE_Y===null)LAKE_Y=groundH(LAKE.x,LAKE.z)+2.6;
  return LAKE_Y;
}
function waterAt(x,z){
  if(Math.hypot(x-LAKE.x,z-LAKE.z)>LAKE.r)return null;
  var y=lakeSurfaceY();
  return groundH(x,z)<y-0.35?y:null;
}
function zoneAt(x,z){
  var best=ZONES[0],bs=1e9;
  for(var i=0;i<ZONES.length;i++){
    var zn=ZONES[i],d=Math.hypot(x-zn.x,z-zn.z)/zn.r;
    if(d<bs){bs=d;best=zn;}
  }
  return best;
}
function zoneWeight(zn,x,z){
  var d=Math.hypot(x-zn.x,z-zn.z)/zn.r;
  var w=clamp(1-d,0,1);
  return w*w*(3-2*w);
}
function baseGroundH(x,z){
  var d=Math.sqrt(x*x+z*z);
  var h=Math.sin(x*0.045)*Math.cos(z*0.05)*2.6
      +Math.sin(x*0.013+1.7)*Math.cos(z*0.016)*5.5
      +Math.sin((x+z)*0.09)*0.7;
  var flat=clamp((d-14)/34,0,1);            /* 出生點附近平坦 */
  h*=0.25+0.75*flat;
  /* 各區地勢：雪原高原、火山錐體、遺跡台地、森林丘陵 */
  h+=zoneWeight(ZONES[3],x,z)*8.5;                       /* 霜雪高原 */
  var vd=Math.hypot(x-182,z-112);
  h+=clamp(1-vd/95,0,1)*15;                              /* 火山錐 */
  h-=clamp(1-vd/26,0,1)*5.5;                             /* 火山口凹陷（巨龍巢穴） */
  h+=zoneWeight(ZONES[5],x,z)*5.5;                       /* 遺跡台地 */
  h+=zoneWeight(ZONES[1],x,z)*(2.2+Math.sin(x*0.06)*Math.cos(z*0.055)*1.8);
  var lakeD=Math.hypot(x-LAKE.x,z-LAKE.z);
  h-=clamp(1-lakeD/44,0,1)*5.2;                          /* 星湖湖盆 */
  var rim=clamp((d-216)/42,0,1);                         /* 邊緣山脈隆起 */
  h+=rim*rim*38;
  return h;
}
/* Boss 競技場與出生點壓平，打 Boss 不會卡坡 */
var FLAT_SPOTS=[
  {x:0,z:0,r:20},{x:135,z:-122,r:24},{x:30,z:-202,r:24},{x:182,z:112,r:26},
  {x:-140,z:-78,r:14},{x:-158,z:128,r:14},{x:30,z:-148,r:14},
  {x:128,z:72,r:14},{x:98,z:-78,r:14}
].map(function(s){s.h=baseGroundH(s.x,s.z);return s;});
function groundH(x,z){
  var h=baseGroundH(x,z);
  for(var i=0;i<FLAT_SPOTS.length;i++){
    var s=FLAT_SPOTS[i],d=Math.hypot(x-s.x,z-s.z);
    if(d<s.r){
      var w=clamp(1-d/s.r,0,1);w=w*w*(3-2*w);
      h=lerp(h,s.h,w*0.88);
    }
  }
  return h;
}
(function buildTerrain(){
  var geo=new THREE.PlaneGeometry(660,660,190,190);
  geo.rotateX(-Math.PI/2);
  var pos=geo.attributes.position,colors=[];
  var cSand=new THREE.Color(0xe8d49a),cRock=new THREE.Color(0x8a8f96),
      cSnow=new THREE.Color(0xf4f9ff),cLava=new THREE.Color(0xff5a00),
      cBasalt=new THREE.Color(0x33261f),tmp=new THREE.Color(),zc=new THREE.Color();
  var zoneCols=ZONES.map(function(zn){
    return {a:new THREE.Color(zn.ground),b:new THREE.Color(zn.ground2)};
  });
  for(var i=0;i<pos.count;i++){
    var x=pos.getX(i),z=pos.getZ(i),h=groundH(x,z);
    pos.setY(i,h);
    var n=0.5+0.5*Math.sin(x*0.6+z*0.43)*Math.sin(x*0.21-z*0.37);
    /* 大尺度色塊斑駁：草地有深淺片區、雪地有紫藍陰影帶，不是一整片純色 */
    var patch=0.5+0.5*Math.sin(x*0.055+2.1)*Math.sin(z*0.047-1.3)
             +0.28*Math.sin(x*0.16-z*0.11)*Math.sin(z*0.13+x*0.07);
    var shade=0.82+patch*0.34;
    /* 依區域權重混合地表顏色，區域交界自然過渡 */
    var wSum=0;tmp.setRGB(0,0,0);
    for(var zi=0;zi<ZONES.length;zi++){
      var w=zoneWeight(ZONES[zi],x,z)+0.02;
      zc.copy(zoneCols[zi].a).lerp(zoneCols[zi].b,n);
      tmp.r+=zc.r*w;tmp.g+=zc.g*w;tmp.b+=zc.b*w;wSum+=w;
    }
    tmp.r=tmp.r/wSum*shade;tmp.g=tmp.g/wSum*shade;tmp.b=tmp.b/wSum*(0.9+patch*0.2);
    var lakeD=Math.hypot(x-LAKE.x,z-LAKE.z);
    if(lakeD<LAKE.r+13)tmp.lerp(cSand,clamp(1-(lakeD-LAKE.r)/13,0,1)*0.85);
    /* 火山核心：玄武岩 + 熔岩裂紋 */
    var vd=Math.hypot(x-182,z-112);
    if(vd<62){
      tmp.lerp(cBasalt,clamp(1-vd/62,0,1)*0.75);
      var crack=Math.sin(x*0.85+z*0.4)*Math.sin(z*0.75-x*0.3);
      if(crack>0.82&&vd<48)tmp.lerp(cLava,clamp((crack-0.82)/0.18,0,1)*0.9);
    }
    if(h>16)tmp.lerp(cRock,clamp((h-16)/10,0,1)*0.8);
    if(h>30)tmp.lerp(cSnow,clamp((h-30)/8,0,1));
    colors.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  /* 程序化細節貼圖（灰階斑點）疊在頂點色上，近看有草地/雪面質感 */
  var tc=document.createElement("canvas");tc.width=tc.height=256;
  var tg=tc.getContext("2d");
  tg.fillStyle="#d9d9d9";tg.fillRect(0,0,256,256);
  for(var ti=0;ti<5200;ti++){
    var tv=185+Math.floor(Math.random()*70);
    tg.fillStyle="rgb("+tv+","+tv+","+tv+")";
    tg.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*2.4,1+Math.random()*3.2);
  }
  for(var tj=0;tj<260;tj++){
    var tw=150+Math.floor(Math.random()*60);
    tg.fillStyle="rgba("+tw+","+tw+","+tw+",.5)";
    tg.beginPath();tg.arc(Math.random()*256,Math.random()*256,3+Math.random()*9,0,TAU);tg.fill();
  }
  var groundTex=new THREE.CanvasTexture(tc);
  groundTex.wrapS=groundTex.wrapT=THREE.RepeatWrapping;
  groundTex.repeat.set(110,110);
  groundTex.anisotropy=4;
  var m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true,map:groundTex}));
  m.receiveShadow=true;scene.add(m);
  /* 星湖湖面 */
  var lake=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r,44),
    new THREE.MeshPhongMaterial({color:0x2ea8d8,transparent:true,opacity:0.78,shininess:160,specular:0xbbf0ff}));
  lake.rotation.x=-Math.PI/2;lake.position.set(LAKE.x,groundH(LAKE.x,LAKE.z)+2.6,LAKE.z);
  scene.add(lake);
  /* 星湖中央浮標：委託「游到浮標」的目標，紅白條紋＋小旗 */
  var buoy=new THREE.Group();
  var buoyBody=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.7,0.9,12),
    new THREE.MeshLambertMaterial({color:0xe23b3b}));
  buoyBody.position.y=0.25;buoy.add(buoyBody);
  var buoyBand=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.62,0.3,12),
    new THREE.MeshLambertMaterial({color:0xffffff}));
  buoyBand.position.y=0.35;buoy.add(buoyBand);
  var buoyPole=new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,1.5,6),
    new THREE.MeshLambertMaterial({color:0x8a5a2b}));
  buoyPole.position.y=1.2;buoy.add(buoyPole);
  var buoyFlag=new THREE.Mesh(new THREE.PlaneGeometry(0.85,0.5),
    new THREE.MeshBasicMaterial({color:0xffd34d,side:THREE.DoubleSide}));
  buoyFlag.position.set(0.45,1.72,0);buoy.add(buoyFlag);
  buoy.position.set(LAKE.x,lake.position.y,LAKE.z);
  scene.add(buoy);window.__buoy=buoy;
  window.__lakeMat=lake.material;
  window.__lakeY=lake.position.y;
  /* 自然地表片（冰湖/熔岩池）：不規則湖岸＋貼地形高度＋邊緣羽化融進周圍地面，
     不用平圓片硬切邊緣（看起來像圓毯鋪在地上）。 */
  function naturalPatch(cx,cz,r,colCenter,colEdge,opacity,seed,shininess){
    var rings=7,segs=56,pos=[],col=[],idx=[];
    var cC=new THREE.Color(colCenter),cE=new THREE.Color(colEdge),tmp=new THREE.Color();
    for(var i=0;i<=rings;i++){
      var t=i/rings;
      for(var j=0;j<=segs;j++){
        var ang=j/segs*TAU;
        /* 湖岸半徑隨角度不規則起伏，越靠邊緣起伏越大 */
        var wob=1+t*(0.16*Math.sin(ang*3+seed)+0.11*Math.sin(ang*5+seed*2.7)
          +0.07*Math.sin(ang*9+seed*5.1));
        var rr=r*t*wob;
        var x=cx+Math.cos(ang)*rr,z=cz+Math.sin(ang)*rr;
        pos.push(x,groundH(x,z)+0.14,z);
        /* 中心實色→邊緣融進周圍地面色（羽化帶在外圈 35%） */
        var f=Math.max(0,Math.min(1,(t-0.62)/0.38));
        tmp.copy(cC).lerp(cE,f*f*(3-2*f));
        col.push(tmp.r,tmp.g,tmp.b);
      }
    }
    for(var i2=0;i2<rings;i2++)for(var j2=0;j2<segs;j2++){
      var b=i2*(segs+1)+j2;
      idx.push(b,b+segs+1,b+1,b+1,b+segs+1,b+segs+2);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    var mesh=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({vertexColors:true,
      transparent:true,opacity:opacity,shininess:shininess||0,
      specular:0xffffff,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    mesh.renderOrder=3;scene.add(mesh);
    return mesh;
  }
  /* 火山口熔岩池（熔火巨龍場地中央）：不規則熔岩面，邊緣融進火山岩地 */
  var lava=naturalPatch(182,112,15,0xff6a00,0x4a2c22,0.96,1.7,40);
  var lavaCore=naturalPatch(182,112,8.5,0xffc21a,0xff6a00,0.95,4.2,60);
  window.__lavaCore=lavaCore;
  /* 雪原冰湖：不規則冰面，邊緣羽化融進雪地，不再是一片淺色橢圓 */
  var ice=naturalPatch(-8,-168,17,0xbfe6fa,0xdfe6f2,0.88,2.9,220);
})();

