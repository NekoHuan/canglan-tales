/* 《蒼嵐物語》js/world.js — 世界：區域、安全區、材質、場景裝飾、氛圍、風鈴村與 NPC
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 世界：六大區域 =================
   地圖半徑 150 → 252（面積約 2.8 倍）。六區：風之原野（中央）、
   翠影森林（西北）、星湖湖畔（西南）、霜雪高原（北）、
   熔火火山（東南）、古代遺跡（東北）。每區地形高度、地表顏色、
   裝飾、怪物與 Boss 都不同；小地圖同步畫出區域色塊與 Boss 標記。 */
var WORLD_R=252;
var LAKE={x:-128,z:98,r:36};
/* power＝區域強度分級：神像所在的風之原野最弱（×1），
   森林→湖畔→雪原→火山→遺跡逐區提高，與五段怪物強度倍率疊乘，
   獎勵同步提高（見 spawnEnemy / killEnemy）。 */
var ZONES=[
  {id:"plain",elem:"wind",  name:"風之原野", icon:"🌿",x:0,   z:12,  r:108,power:1.0,
   ground:0x63b84a,ground2:0xa8dd6e,map:"rgba(116,195,86,.55)",
   desc:"史萊姆與魔狼的家園，怪物最弱"},
  {id:"forest",elem:"grass", name:"翠影森林", icon:"🌲",x:-140,z:-80, r:88,power:1.35,
   ground:0x2e7d46,ground2:0x4da85e,map:"rgba(34,110,60,.6)",
   desc:"野豬衝鋒、毒蛛吐絲，小心蕈獸"},
  {id:"lake",elem:"water",   name:"星湖湖畔", icon:"💧",x:-135,z:105, r:90,power:1.6,
   ground:0x6fbf6a,ground2:0xd9c98a,map:"rgba(80,180,160,.55)",
   desc:"巨蟹與跳跳蛙在湖邊出沒"},
  {id:"snow",elem:"ice",   name:"霜雪高原", icon:"❄️",x:30,  z:-190,r:90,power:2.0,
   ground:0xdde4fb,ground2:0xa9b8ec,map:"rgba(210,232,250,.75)",
   desc:"霜雪女王的領地，雪球怪與冰企鵝守衛"},
  {id:"volcano",elem:"fire",name:"熔火火山", icon:"🌋",x:170, z:100, r:88,power:2.5,
   ground:0x3e2f2c,ground2:0x6e4434,map:"rgba(160,70,40,.6)",
   desc:"熔火巨龍盤踞，熔岩史萊姆與火小惡魔"},
  {id:"ruins",elem:"rock",  name:"古代遺跡", icon:"🏛️",x:135, z:-110,r:88,power:2.9,
   ground:0xb8a888,ground2:0x9aa87a,map:"rgba(200,180,130,.6)",
   desc:"骷髏劍士與浮游魔眼，石像魔像守護祭壇"}
];
/* 每區一座傳送門：gate＝門的實體位置，dest＝傳送抵達點（門前空地）；
   原野傳送門就在風之神像旁，抵達點即神像旁的出生點。
   雪原／火山／遺跡的門設在區域入口（離 Boss 競技場與精英領地遠），
   一傳送不會直接撞上精英或 Boss。 */
var PORTALS=[
  {zoneId:"plain",  x:7.5, z:-9,  dx:0,    dz:-4.2, color:0x2dd4bf,css:"#0d9488"},
  {zoneId:"forest", x:-140,z:-78, dx:-140, dz:-70.5,color:0x22c55e,css:"#16a34a"},
  {zoneId:"lake",   x:-158,z:128, dx:-158, dz:135.5,color:0x3b82f6,css:"#2563eb"},
  {zoneId:"snow",   x:30,  z:-148,dx:30,   dz:-140.5,color:0x38bdf8,css:"#0284c7"},
  {zoneId:"volcano",x:128, z:72,  dx:128,  dz:79.5, color:0xff7b1c,css:"#ea580c"},
  {zoneId:"ruins",  x:98,  z:-78, dx:98,   dz:-70.5,color:0xd97706,css:"#92400e"}
];
function zoneById(id){for(var i=0;i<ZONES.length;i++)if(ZONES[i].id===id)return ZONES[i];return ZONES[0];}
function portalOf(zoneId){for(var i=0;i<PORTALS.length;i++)if(PORTALS[i].zoneId===zoneId)return PORTALS[i];return PORTALS[0];}
/* ================= 安全區 =================
   傳送門與風之神像周圍半徑 SAFE_R：精英怪與 Boss 的生成／重生點都在
   圈外，巡邏與追擊不得進入；圈內最多幾隻小怪。
   風鈴村（中心 26,20、半徑 VILLAGE_R）更嚴格：所有怪物都不生成、
   不巡邏、不追擊進村，玩家在村內時怪物解仇恨返回領地、投射物失效。 */
var SAFE_R=32,VILLAGE_R=20;
var SAFE_SPOTS=PORTALS.map(function(pt){
  return {zoneId:pt.zoneId,x:(pt.x+pt.dx)/2,z:(pt.z+pt.dz)/2};
});
SAFE_SPOTS.push({zoneId:"statue",x:0,z:-9});   /* 風之神像同樣安全 */
var VILLAGE_SPOT={zoneId:"village",x:26,z:20,r:VILLAGE_R};
SAFE_SPOTS.push(VILLAGE_SPOT);                 /* 風鈴村安全區 */
function safeSpotAt(x,z,pad){
  var best=null,bd=1e9;
  for(var i=0;i<SAFE_SPOTS.length;i++){
    var s=SAFE_SPOTS[i],r=(s.r||SAFE_R)+(pad||0),d=Math.hypot(x-s.x,z-s.z);
    if(d<r&&d<bd){bd=d;best=s;}
  }
  return best;
}
function playerInSafe(){
  return typeof G!=="undefined"&&!!G&&!!safeSpotAt(G.px,G.pz,0);
}
function villageSpotAt(x,z,pad){
  return Math.hypot(x-VILLAGE_SPOT.x,z-VILLAGE_SPOT.z)<VILLAGE_R+(pad||0);
}
function playerInVillage(){
  return typeof G!=="undefined"&&!!G&&villageSpotAt(G.px,G.pz,0);
}
/* 把點推到所有安全圈外（各圈半徑+margin），回傳新座標 */
function pushOutOfSafe(x,z,margin){
  for(var i=0;i<SAFE_SPOTS.length;i++){
    var s=SAFE_SPOTS[i],r=(s.r||SAFE_R)+(margin||0);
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
  var r=VILLAGE_R+(margin||0);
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
    if(Math.hypot(e.x-cx,e.z-cz)>=SAFE_R+20&&
       Math.hypot(e.x-G.px,e.z-G.pz)>=54)return;
    if(e.telegraph&&typeof clearTelegraph==="function")clearTelegraph(e);
    e.x=e.homeX;e.z=e.homeZ;e.state="idle";e.windup=0;
    e.knockX=0;e.knockZ=0;e.chargeT=0;e.leapT=0;e.leapY=0;
    e.y=groundH(e.x,e.z)+(e.def.flying?2.3:0);
    e.group.position.set(e.x,e.y,e.z);
    e.group.scale.setScalar(e.scale);
  });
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
  window.__lakeMat=lake.material;
  window.__lakeY=lake.position.y;
  /* 火山口熔岩池 */
  var lava=new THREE.Mesh(new THREE.CircleGeometry(15,36),
    new THREE.MeshBasicMaterial({color:0xff6a00}));
  lava.rotation.x=-Math.PI/2;lava.position.set(182,groundH(182,112)+0.35,112);
  scene.add(lava);
  var lavaCore=new THREE.Mesh(new THREE.CircleGeometry(9,30),
    new THREE.MeshBasicMaterial({color:0xffc21a}));
  lavaCore.rotation.x=-Math.PI/2;lavaCore.position.set(182,groundH(182,112)+0.45,112);
  scene.add(lavaCore);
  window.__lavaCore=lavaCore;
  /* 雪原冰湖 */
  var ice=new THREE.Mesh(new THREE.CircleGeometry(17,36),
    new THREE.MeshPhongMaterial({color:0xbfe6fa,transparent:true,opacity:0.85,shininess:220,specular:0xffffff}));
  ice.rotation.x=-Math.PI/2;ice.position.set(-8,groundH(-8,-168)+0.55,-168);
  scene.add(ice);
})();

/* ================= 材質工具 ================= */
function mat(color,rough,metal){return new THREE.MeshStandardMaterial({color:color,roughness:rough==null?0.8:rough,metalness:metal||0})}
function lam(color){return new THREE.MeshLambertMaterial({color:color})}
function box(w,h,d,color,x,y,z){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}
function sph(r,color,x,y,z,sx,sy,sz){
  var m=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),lam(color));
  m.position.set(x||0,y||0,z||0);m.scale.set(sx||1,sy||1,sz||1);m.castShadow=true;return m;
}
function cone(r,h,color,x,y,z,seg){
  var m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||10),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}
function cyl(rt,rb,h,color,x,y,z,seg){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}

/* ================= 場景裝飾（InstancedMesh 批量繪製） =================
   地圖變大後裝飾數量翻倍，全部改用 InstancedMesh：樹幹／樹冠／岩石／
   草花／水晶各一個 draw call，手機也跑得動。每區植被不同：
   森林深綠松林＋巨菇、雪原雪松＋冰晶、湖畔蘆葦、火山黑曜尖塔＋熔岩岩、
   遺跡石柱群、原野櫻花樹與花海。 */
var colliders=[]; /* {x,z,r} */
function scatterPos(minR,maxR){
  for(var t=0;t<40;t++){
    var a=rand(0,TAU),d=rand(minR,maxR),x=Math.cos(a)*d,z=Math.sin(a)*d;
    if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+5)continue;
    return {x:x,z:z};
  }
  return {x:20,z:20};
}
function scatterIn(zone,maxD){
  for(var t=0;t<50;t++){
    var a=rand(0,TAU),d=Math.sqrt(Math.random())*(maxD||zone.r*0.92);
    var x=zone.x+Math.cos(a)*d,z=zone.z+Math.sin(a)*d;
    if(Math.hypot(x,z)>WORLD_R-18)continue;
    if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+4)continue;
    if(Math.hypot(x,z-2)<17)continue;                 /* 出生點淨空 */
    if(Math.hypot(x-26,z-20)<21)continue;             /* 風鈴村範圍淨空（房屋/廣場） */
    var bad=false;
    for(var i=1;i<FLAT_SPOTS.length;i++)
      if(Math.hypot(x-FLAT_SPOTS[i].x,z-FLAT_SPOTS[i].z)<17)bad=true;
    if(bad)continue;                                   /* Boss 競技場淨空 */
    return {x:x,z:z};
  }
  return {x:zone.x+20,z:zone.z+20};
}
(function decorate(){
  var dummy=new THREE.Object3D(),tmpC=new THREE.Color();
  function instanced(geo,material,list,shadow){
    if(!list.length)return null;
    var im=new THREE.InstancedMesh(geo,material,list.length);
    list.forEach(function(it,i){
      dummy.position.set(it.x,it.y,it.z);
      dummy.rotation.set(it.rx||0,it.ry||0,it.rz||0);
      dummy.scale.set(it.sx||it.s||1,it.sy||it.s||1,it.sz||it.s||1);
      dummy.updateMatrix();
      im.setMatrixAt(i,dummy.matrix);
      if(it.color!=null)im.setColorAt(i,tmpC.setHex(it.color));
    });
    if(im.instanceColor)im.instanceColor.needsUpdate=true;
    im.castShadow=!!shadow;im.receiveShadow=true;
    scene.add(im);
    return im;
  }
  var Z={plain:ZONES[0],forest:ZONES[1],lake:ZONES[2],snow:ZONES[3],volcano:ZONES[4],ruins:ZONES[5]};
  /* ---- 樹木：層疊樹冠（松樹四層＋雪帶、闊葉多層球冠＋高光頂） ---- */
  var trunks=[],roundCanopy=[],pineCanopy=[],snowBands=[];
  var branches=[];
  function tree(x,z,s,pine,colors,snowy){
    var y=groundH(x,z);
    trunks.push({x:x,y:y+1.0*s-0.1,z:z,sx:0.9*s,sy:1.25*s,sz:0.9*s,ry:rand(0,TAU),
      rz:rand(-0.05,0.05),color:snowy?0x5a4636:0x7a5230});
    var c=colors[randi(0,colors.length-1)];
    tmpC.setHex(c).offsetHSL(rand(-0.02,0.02),rand(-0.04,0.06),rand(-0.03,0.03));
    var cMid=tmpC.getHex();
    var cLight=tmpC.clone().offsetHSL(0.01,0,0.10).getHex();
    var cDark=tmpC.clone().offsetHSL(-0.01,0.02,-0.08).getHex();
    var lean=rand(-0.14,0.14);
    if(pine){
      /* 五層錯落松冠，層間微偏移不死板 */
      var layers=[[1.18,2.2,cDark],[0.98,3.15,cMid],[0.78,4.05,cMid],[0.56,4.9,cLight],[0.34,5.65,cLight]];
      layers.forEach(function(L,li){
        pineCanopy.push({x:x+lean*li*s*0.4,y:y+L[1]*s,z:z+rand(-0.05,0.05)*s,
          sx:L[0]*s,sy:(1.0-li*0.09)*s,sz:L[0]*s,ry:rand(0,TAU),color:L[2]});
      });
      if(snowy){
        snowBands.push({x:x,y:y+3.05*s,z:z,sx:0.98*s,sy:0.30*s,sz:0.98*s,color:0xf2f0ff});
        snowBands.push({x:x+lean*0.8*s,y:y+3.95*s,z:z,sx:0.78*s,sy:0.27*s,sz:0.78*s,color:0xeceaff});
        snowBands.push({x:x+lean*1.2*s,y:y+4.82*s,z:z,sx:0.56*s,sy:0.23*s,sz:0.56*s,color:0xf7f5ff});
        snowBands.push({x:x+lean*1.6*s,y:y+6.05*s,z:z,sx:0.20*s,sy:0.16*s,sz:0.20*s,color:0xffffff});
      }
    }else{
      /* 圓冠樹：大小球冠錯落＋枝幹撐開，顏色深淺變化 */
      branches.push({x:x+0.42*s,y:y+1.95*s,z:z,s:s,rz:-0.62,ry:rand(0,TAU),color:0x6b4a2e});
      branches.push({x:x-0.4*s,y:y+2.05*s,z:z+0.15*s,s:s*0.9,rz:0.66,ry:rand(0,TAU),color:0x6b4a2e});
      roundCanopy.push({x:x,y:y+3.15*s,z:z,sx:1.05*s,sy:0.95*s,sz:1.05*s,color:cMid});
      roundCanopy.push({x:x+0.95*s,y:y+2.5*s,z:z+0.35*s,s:0.72*s,color:cDark});
      roundCanopy.push({x:x-0.9*s,y:y+2.65*s,z:z-0.4*s,s:0.66*s,color:cMid});
      roundCanopy.push({x:x+0.2*s,y:y+4.0*s,z:z-0.15*s,s:0.64*s,color:cLight});
      roundCanopy.push({x:x-0.45*s,y:y+2.25*s,z:z+0.85*s,s:0.52*s,color:cDark});
      roundCanopy.push({x:x+0.65*s,y:y+3.55*s,z:z+0.6*s,s:0.5*s,color:cLight});
      roundCanopy.push({x:x-0.7*s,y:y+3.4*s,z:z+0.45*s,s:0.46*s,color:cMid});
    }
    colliders.push({x:x,z:z,r:0.55*s});
  }
  var i,p;
  for(i=0;i<58;i++){p=scatterIn(Z.plain);tree(p.x,p.z,rand(0.85,1.7),false,[0x3f9e4d,0x55b84a,0x2e8b57,0xf2a7c3,0xf2a7c3]);}
  for(i=0;i<22;i++){p=scatterIn(Z.plain);tree(p.x,p.z,rand(0.9,1.6),true,[0x1e7a4c,0x25955c]);}
  for(i=0;i<110;i++){p=scatterIn(Z.forest);tree(p.x,p.z,rand(1.0,2.0),true,[0x14532d,0x1b6b3a,0x0f5132],Math.random()<0.18);}
  for(i=0;i<38;i++){p=scatterIn(Z.forest);tree(p.x,p.z,rand(0.9,1.7),false,[0x2e7d46,0x3f9e4d,0x66bb6a]);}
  for(i=0;i<11;i++){p=scatterIn(Z.forest,62);tree(p.x,p.z,rand(2.4,3.4),false,[0x1b6b3a,0x2e7d46]);} /* 森林巨樹 */
  for(i=0;i<42;i++){p=scatterIn(Z.lake);tree(p.x,p.z,rand(0.85,1.6),false,[0x2eaa7a,0x4dbb8a,0xf2c7d9]);}
  for(i=0;i<72;i++){p=scatterIn(Z.snow);tree(p.x,p.z,rand(0.95,1.85),true,[0x3d5a6e,0x2e4a5e,0x4a6b7a,0x35586b],true);}
  for(i=0;i<20;i++){p=scatterIn(Z.ruins);tree(p.x,p.z,rand(0.8,1.5),false,[0xc98a3a,0xb87333,0x8a9a5b]);}
  instanced(new THREE.CylinderGeometry(0.15,0.27,1.9,7),lam(0xffffff),trunks,true);
  instanced(new THREE.CylinderGeometry(0.06,0.11,1.5,6),lam(0xffffff),branches,true);
  /* 遠樹剪影環：島嶼邊緣一圈深色樹影，霧裡形成景深 */
  var farTrees=[];
  for(i=0;i<110;i++){
    var fta=i/110*TAU+rand(-0.03,0.03),ftr=rand(236,264);
    var ftx=Math.cos(fta)*ftr,ftz=Math.sin(fta)*ftr,fts=rand(1.6,3.0);
    farTrees.push({x:ftx,y:groundH(ftx,ftz)+2.6*fts,z:ftz,
      sx:fts,sy:fts*rand(1.1,1.5),sz:fts,ry:rand(0,TAU),
      color:[0x2c4a3e,0x35584a,0x274036][randi(0,2)]});
  }
  instanced(new THREE.ConeGeometry(1.25,3.4,8),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),farTrees,false);
  instanced(new THREE.SphereGeometry(1.35,14,11),lam(0xffffff),roundCanopy,true);
  instanced(new THREE.ConeGeometry(1.35,2.6,9),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),pineCanopy,true);
  instanced(new THREE.ConeGeometry(1.05,0.85,9),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),snowBands,false);
  /* ---- 岩石 ---- */
  var rocks=[];
  var rockCols={plain:0x8d939c,forest:0x6b7a6e,lake:0x9aa5a1,snow:0xc7d6e2,volcano:0x3a2c28,ruins:0xb0a58e};
  ZONES.forEach(function(zn){
    var n=zn.id==="volcano"?34:24;
    for(var j=0;j<n;j++){
      var q=scatterIn(zn),r=rand(0.5,2.1);
      rocks.push({x:q.x,y:groundH(q.x,q.z)+r*0.35,z:q.z,
        sx:r,sy:r*0.75,sz:r,rx:rand(0,3),ry:rand(0,3),rz:rand(0,3),color:rockCols[zn.id]});
      if(r>0.95)colliders.push({x:q.x,z:q.z,r:r*0.85});
    }
  });
  instanced(new THREE.DodecahedronGeometry(1,0),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),rocks,true);
  /* ---- 草與花（靜態散佈；玩家周圍另有分塊回收的密集草叢） ---- */
  var grassList=[],flowerList=[];
  [Z.plain,Z.forest,Z.lake,Z.ruins].forEach(function(zn){
    for(var j=0;j<720;j++){
      var q=scatterIn(zn),s=rand(0.35,0.8);
      grassList.push({x:q.x,y:groundH(q.x,q.z)+0.15*s,z:q.z,s:s,
        rx:rand(-0.18,0.18),ry:rand(0,TAU),rz:rand(-0.18,0.18),
        color:zn.id==="forest"?0x2e7d46:(zn.id==="ruins"?0x9aa87a:0x4da843)});
    }
  });
  var flowerCols=[0xff7eb6,0xffd34d,0xffffff,0xc4b5fd,0xff9f6e];
  [Z.plain,Z.lake,Z.forest].forEach(function(zn){
    for(var j=0;j<330;j++){
      var q=scatterIn(zn);
      flowerList.push({x:q.x,y:groundH(q.x,q.z)+0.3,z:q.z,sx:1,sy:0.75,sz:1,
        color:flowerCols[randi(0,flowerCols.length-1)]});
    }
  });
  window.__densityMeshes=window.__densityMeshes||[];
  [instanced(new THREE.ConeGeometry(0.13,0.5,5),lam(0xffffff),grassList,false),
   instanced(new THREE.SphereGeometry(0.09,8,6),lam(0xffffff),flowerList,false)
  ].forEach(function(m){if(m){m.userData.fullCount=m.count;window.__densityMeshes.push(m);}});
  /* ---- 森林巨菇 ---- */
  var mushStem=[],mushCap=[];
  for(i=0;i<46;i++){
    p=scatterIn(Z.forest);var ms=rand(0.7,1.9),my=groundH(p.x,p.z);
    mushStem.push({x:p.x,y:my+0.42*ms,z:p.z,s:ms,color:0xf3e5c8});
    mushCap.push({x:p.x,y:my+0.92*ms,z:p.z,sx:ms,sy:0.55*ms,sz:ms,
      color:[0x7c3aed,0xdc2626,0x0d9488][randi(0,2)]});
  }
  instanced(new THREE.CylinderGeometry(0.3,0.42,0.85,9),lam(0xffffff),mushStem,true);
  instanced(new THREE.SphereGeometry(0.72,12,9),lam(0xffffff),mushCap,true);
  /* ---- 湖畔蘆葦 ---- */
  var reeds=[];
  for(i=0;i<150;i++){
    var ra=rand(0,TAU),rd=LAKE.r+rand(-2.5,5);
    var rx2=LAKE.x+Math.cos(ra)*rd,rz2=LAKE.z+Math.sin(ra)*rd;
    var rs=rand(0.8,1.7);
    reeds.push({x:rx2,y:groundH(rx2,rz2)+0.65*rs,z:rz2,sx:0.5*rs,sy:rs,sz:0.5*rs,
      rx:rand(-0.14,0.14),rz:rand(-0.14,0.14),color:0x3d9970});
  }
  var reedMesh=instanced(new THREE.ConeGeometry(0.09,1.3,5),lam(0xffffff),reeds,false);
  if(reedMesh){reedMesh.userData.fullCount=reedMesh.count;window.__densityMeshes.push(reedMesh);}
  /* ---- 水晶（雪原冰晶／火山熔晶／遺跡紫晶） ---- */
  var crystals=[];
  [[Z.snow,0x9fdcff,40],[Z.volcano,0xff8c3a,34],[Z.ruins,0xc4b5fd,28],[Z.forest,0x5eead4,18]].forEach(function(cfg){
    for(var j=0;j<cfg[2];j++){
      var q=scatterIn(cfg[0]),s=rand(0.35,1.25);
      crystals.push({x:q.x,y:groundH(q.x,q.z)+0.55*s,z:q.z,sx:s,sy:s*1.9,sz:s,
        rx:rand(-0.3,0.3),ry:rand(0,TAU),rz:rand(-0.3,0.3),color:cfg[1]});
    }
  });
  instanced(new THREE.OctahedronGeometry(0.5),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.2,metalness:0.1,
      emissive:0x555555,emissiveIntensity:0.35}),crystals,false);
  /* ---- 火山黑曜尖塔與熔岩岩 ---- */
  var spikes=[],lavaRocks=[];
  for(i=0;i<82;i++){
    p=scatterIn(Z.volcano);var ss=rand(0.8,2.6);
    spikes.push({x:p.x,y:groundH(p.x,p.z)+1.1*ss,z:p.z,sx:ss,sy:ss,sz:ss,
      rx:rand(-0.22,0.22),rz:rand(-0.22,0.22),color:0x2b2126});
    if(ss>1.7)colliders.push({x:p.x,z:p.z,r:0.7*ss});
  }
  for(i=0;i<44;i++){
    p=scatterIn(Z.volcano,64);var ls=rand(0.3,0.9);
    lavaRocks.push({x:p.x,y:groundH(p.x,p.z)+0.3*ls,z:p.z,s:ls,
      rx:rand(0,3),ry:rand(0,3),color:0xff6a00});
  }
  instanced(new THREE.ConeGeometry(0.85,2.6,6),lam(0xffffff),spikes,true);
  instanced(new THREE.DodecahedronGeometry(0.7,0),
    new THREE.MeshBasicMaterial({color:0xffffff}),lavaRocks,false);
  /* ---- 遺跡石柱群（魔像祭壇） ---- */
  var ruinX=135,ruinZ=-122,pillars=[],caps=[];
  for(i=0;i<9;i++){
    var pa=i/9*TAU,px2=ruinX+Math.cos(pa)*13.5,pz2=ruinZ+Math.sin(pa)*13.5;
    var ph=rand(2.6,6.2),py2=groundH(px2,pz2);
    pillars.push({x:px2,y:py2+ph/2,z:pz2,sx:1,sy:ph/4.4,sz:1,ry:rand(0,TAU),color:0xd8d2c2});
    caps.push({x:px2,y:py2+ph+0.2,z:pz2,s:1,ry:rand(0,TAU),color:0xcac2ae});
    colliders.push({x:px2,z:pz2,r:0.9});
  }
  for(i=0;i<12;i++){ /* 散落的斷柱 */
    p=scatterIn(Z.ruins);var bh=rand(0.8,2.4);
    pillars.push({x:p.x,y:groundH(p.x,p.z)+bh/2,z:p.z,sx:0.9,sy:bh/4.4,sz:0.9,
      rz:Math.random()<0.4?Math.PI/2.2:0,ry:rand(0,TAU),color:0xcfc6ae});
  }
  instanced(new THREE.CylinderGeometry(0.55,0.68,4.4,10),lam(0xffffff),pillars,true);
  instanced(new THREE.BoxGeometry(1.5,0.4,1.5),lam(0xffffff),caps,true);
  var altarY=groundH(ruinX,ruinZ);
  var altar=cyl(3.2,3.7,0.7,0xd8d2c2,ruinX,altarY+0.35,ruinZ,20);
  altar.receiveShadow=true;scene.add(altar);
  /* 雪原冰柱群（霜雪女王王座） */
  var icePillars=[];
  for(i=0;i<8;i++){
    var ia=i/8*TAU,ix=30+Math.cos(ia)*13,iz=-202+Math.sin(ia)*13;
    var ih=rand(3,6.5);
    icePillars.push({x:ix,y:groundH(ix,iz)+ih/2,z:iz,sx:1,sy:ih/4,sz:1,
      rx:rand(-0.12,0.12),rz:rand(-0.12,0.12),color:0xbfe6fa});
    colliders.push({x:ix,z:iz,r:0.8});
  }
  instanced(new THREE.ConeGeometry(0.8,4,6),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.25,transparent:true,opacity:0.9}),
    icePillars,true);
  /* 神像 / 傳送錨點（出生點後方） */
  var statue=new THREE.Group();
  statue.add(cyl(1.5,1.9,0.6,0xd8d2c2,0,0.3,0,14));
  statue.add(cyl(0.42,0.6,2.6,0xe6e0cf,0,1.9,0,10));
  var orb=new THREE.Mesh(new THREE.OctahedronGeometry(0.55),
    new THREE.MeshStandardMaterial({color:0x2dd4bf,emissive:0x0d9488,emissiveIntensity:0.9,roughness:0.25}));
  orb.position.y=3.9;orb.name="statueOrb";statue.add(orb);
  statue.add(cone(0.5,1.1,0xe6e0cf,-0.95,2.9,0,6));
  statue.add(cone(0.5,1.1,0xe6e0cf,0.95,2.9,0,6));
  statue.position.set(0,groundH(0,-9),-9);
  scene.add(statue);colliders.push({x:0,z:-9,r:1.7});
  window.__statueOrb=orb;
  /* 回復神像標示：名稱牌＋地面回復光圈＋光柱，一看就知道用途 */
  (function(){
    var c=document.createElement("canvas");c.width=512;c.height=128;
    var g=c.getContext("2d");
    g.fillStyle="rgba(6,60,52,.78)";
    g.beginPath();if(g.roundRect)g.roundRect(56,8,400,112,28);else g.rect(56,8,400,112);g.fill();
    g.strokeStyle="rgba(94,234,212,.95)";g.lineWidth=5;g.stroke();
    g.textAlign="center";
    g.fillStyle="#ecfdf5";g.font="900 52px 'PingFang TC','Microsoft JhengHei',sans-serif";
    g.fillText("🕊️ 風之神像",256,62);
    g.fillStyle="#99f6e4";g.font="800 34px 'PingFang TC','Microsoft JhengHei',sans-serif";
    g.fillText("靠近回復生命",256,106);
    var tex=new THREE.CanvasTexture(c);
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
    sp.scale.set(5.6,1.4,1);sp.position.set(0,groundH(0,-9)+5.6,-9);sp.renderOrder=21;
    sp.visible=false;   /* 開場畫面不露場景標籤，開始冒險後才顯示 */
    scene.add(sp);
    var gy=groundH(0,-9);
    var disc=new THREE.Mesh(new THREE.CircleGeometry(5.2,44),
      new THREE.MeshBasicMaterial({color:0x2dd4bf,transparent:true,opacity:0.16,depthWrite:false,blending:THREE.AdditiveBlending}));
    disc.rotation.x=-Math.PI/2;disc.position.set(0,gy+0.14,-9);disc.renderOrder=7;
    scene.add(disc);
    var ring=new THREE.Mesh(new THREE.RingGeometry(4.85,5.2,48),
      new THREE.MeshBasicMaterial({color:0x5eead4,transparent:true,opacity:0.9,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.rotation.x=-Math.PI/2;ring.position.set(0,gy+0.16,-9);ring.renderOrder=8;
    scene.add(ring);
    var ring2=new THREE.Mesh(new THREE.RingGeometry(2.5,2.72,40),
      new THREE.MeshBasicMaterial({color:0xecfdf5,transparent:true,opacity:0.75,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring2.rotation.x=-Math.PI/2;ring2.position.set(0,gy+0.16,-9);ring2.renderOrder=8;
    scene.add(ring2);
    var pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.7,11,18,1,true),
      new THREE.MeshBasicMaterial({color:0x99f6e4,transparent:true,opacity:0.14,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    pillar.position.set(0,gy+5.5,-9);pillar.renderOrder=9;
    scene.add(pillar);
    window.__statueFx={disc:disc,ring:ring,ring2:ring2,pillar:pillar,sign:sp};
  })();
  /* ---- 傳送門（每區一座）：石柱門框＋發光圓環＋光柱（不掛名稱牌，
     靠近時畫面下方有小字提示，見 updatePortals） ---- */
  window.__portals=[];
  PORTALS.forEach(function(pt){
    var gy=groundH(pt.x,pt.z);
    var gate=new THREE.Group();gate.position.set(pt.x,gy,pt.z);
    var stone=0xd8d2c2;
    [-1.9,1.9].forEach(function(off){
      gate.add(cyl(0.42,0.58,4.6,stone,off,2.3,0,10));
      gate.add(cyl(0.72,0.85,0.5,stone,off,0.25,0,10));
      var cry=new THREE.Mesh(new THREE.OctahedronGeometry(0.42),
        new THREE.MeshStandardMaterial({color:pt.color,emissive:pt.color,emissiveIntensity:0.85,roughness:0.25}));
      cry.position.set(off,5.05,0);gate.add(cry);
      colliders.push({x:pt.x+off,z:pt.z,r:0.75});
      if(!gate.userData.crys)gate.userData.crys=[];
      gate.userData.crys.push(cry);
    });
    var beam=box(5.4,0.55,0.9,stone,0,4.85,0);gate.add(beam);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(1.55,0.13,12,40),
      new THREE.MeshStandardMaterial({color:pt.color,emissive:pt.color,emissiveIntensity:1.1,roughness:0.3}));
    ring.position.set(0,2.45,0);gate.add(ring);
    var disc=new THREE.Mesh(new THREE.CircleGeometry(1.45,36),
      new THREE.MeshBasicMaterial({color:pt.color,transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    disc.position.set(0,2.45,0);disc.renderOrder=8;gate.add(disc);
    var pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.1,13,18,1,true),
      new THREE.MeshBasicMaterial({color:pt.color,transparent:true,opacity:0.13,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    pillar.position.set(0,6.5,0);pillar.renderOrder=9;gate.add(pillar);
    var gring=new THREE.Mesh(new THREE.RingGeometry(2.5,2.85,44),
      new THREE.MeshBasicMaterial({color:pt.color,transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    gring.rotation.x=-Math.PI/2;gring.position.set(0,0.16,0);gring.renderOrder=8;gate.add(gring);
    scene.add(gate);
    window.__portals.push({zoneId:pt.zoneId,x:pt.x,z:pt.z,gy:gy,color:pt.color,
      ring:ring,disc:disc,pillar:pillar,gring:gring,crys:gate.userData.crys});
  });
  /* 雲（共用材質，顏色跟著區域氛圍走） */
  window.__clouds=[];
  window.__cloudMat=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,
    opacity:0.66,depthWrite:false,fog:false});
  for(i=0;i<34;i++){
    var cl=new THREE.Group();
    for(var k=0;k<6;k++){
      var b=new THREE.Mesh(new THREE.SphereGeometry(rand(4.5,9.5),14,10),window.__cloudMat);
      b.position.set(k*rand(4.2,6.5)-13,rand(-0.9,1.1),rand(-3.2,3.2));
      b.scale.y=0.36;cl.add(b);
    }
    cl.position.set(rand(-380,380),rand(64,112),rand(-380,380));
    cl.renderOrder=1;
    scene.add(cl);window.__clouds.push(cl);
  }
})();


/* ================= 畫面大升級：氛圍／遠景／小徑／植被／環境粒子 =================
   參考線上遊戲的畫面語言：天空漸層＋區域霧色（跨區平滑混合）、暖色低角度
   太陽與長影、遠山剪影、密集地面草叢、發光光源與飄浮粒子。
   桌機畫質優先：密度預設全開，自動畫質只在嚴重掉幀時降（見主迴圈）。 */
var sunDirVec=new THREE.Vector3(0.72,0.52,0.32).normalize(),nightFactor=0;
var vegDensity,fxDensity;
if(typeof vegDensity==="undefined")vegDensity=1;
if(typeof fxDensity==="undefined")fxDensity=1;
function hashRand(seed){
  var x=Math.imul((seed|0)^((seed|0)>>>16),2246822519);
  x^=x>>>13;x=Math.imul(x,3266489917);x^=x>>>16;
  return (x>>>0)/4294967296;
}
/* 每區氛圍：天空/霧/陽光/半球光/曝光 + 環境粒子（顏色、升降、大小） */
var MOODS={
  plain:  {top:0x4a9be0,hor:0xf7e3b0,fog:0xd8ecc8,fogNear:70,fogFar:345,
           sun:0xffe3ae,sunI:1.72,hemiSky:0xbfe3ff,hemiGnd:0x6fae56,hemiI:0.8,expo:1.14,
           pColor:0xfff2b8,pFall:-0.55,pSize:0.30,pOpacity:0.55},   /* 花瓣/光塵 */
  forest: {top:0x35618e,hor:0xbfe3c0,fog:0x9fc9a8,fogNear:42,fogFar:235,
           sun:0xfff0c0,sunI:1.38,hemiSky:0x9fd4b0,hemiGnd:0x2e5d3a,hemiI:0.72,expo:1.1,
           pColor:0xb8ffb0,pFall:0.05,pSize:0.34,pOpacity:0.9},     /* 螢火蟲 */
  lake:   {top:0x3d8fd9,hor:0xcfeef7,fog:0xbfe0ea,fogNear:62,fogFar:335,
           sun:0xfff3d0,sunI:1.62,hemiSky:0xc4e8ff,hemiGnd:0x5f9e7a,hemiI:0.8,expo:1.13,
           pColor:0xbfeaff,pFall:0.7,pSize:0.36,pOpacity:0.65},     /* 泡泡光點 */
  snow:   {top:0x6a6fc4,hor:0xeccfe8,fog:0xc3c8ee,fogNear:52,fogFar:305,
           sun:0xffd9c0,sunI:1.5,hemiSky:0xb9c2f2,hemiGnd:0x8a90c8,hemiI:0.88,expo:1.09,
           pColor:0xffffff,pFall:-2.3,pSize:0.34,pOpacity:0.95},    /* 飄雪 */
  volcano:{top:0x3a2430,hor:0xc46a42,fog:0x8a5a4a,fogNear:38,fogFar:250,
           sun:0xffb37a,sunI:1.52,hemiSky:0x9a6a5a,hemiGnd:0x3a2620,hemiI:0.62,expo:1.06,
           pColor:0xffa050,pFall:1.7,pSize:0.3,pOpacity:0.95},      /* 火星餘燼 */
  ruins:  {top:0x5b4a8a,hor:0xf2c99a,fog:0xcbb4d8,fogNear:52,fogFar:305,
           sun:0xffd9a8,sunI:1.52,hemiSky:0xc4b5e8,hemiGnd:0x7a6a4a,hemiI:0.74,expo:1.11,
           pColor:0xffe9b0,pFall:-0.4,pSize:0.3,pOpacity:0.6}       /* 暮光塵 */
};
ZONES.forEach(function(zn){
  var m=MOODS[zn.id];
  ["top","hor","fog","sun","hemiSky","hemiGnd","pColor"].forEach(function(k){
    m[k+"C"]=new THREE.Color(m[k]);
  });
});
var _moodTmp={top:new THREE.Color(),hor:new THREE.Color(),fog:new THREE.Color(),
  sun:new THREE.Color(),hemiSky:new THREE.Color(),hemiGnd:new THREE.Color(),
  pColor:new THREE.Color()};
function blendMood(x,z,out){
  var wSum=0;
  ["top","hor","fog","sun","hemiSky","hemiGnd","pColor"].forEach(function(k){
    _moodTmp[k].setRGB(0,0,0);
  });
  out.fogNear=0;out.fogFar=0;out.sunI=0;out.hemiI=0;out.expo=0;
  out.pFall=0;out.pSize=0;out.pOpacity=0;
  ZONES.forEach(function(zn){
    var w=zoneWeight(zn,x,z)+0.015,m=MOODS[zn.id];
    wSum+=w;
    ["top","hor","fog","sun","hemiSky","hemiGnd","pColor"].forEach(function(k){
      _moodTmp[k].r+=m[k+"C"].r*w;_moodTmp[k].g+=m[k+"C"].g*w;_moodTmp[k].b+=m[k+"C"].b*w;
    });
    out.fogNear+=m.fogNear*w;out.fogFar+=m.fogFar*w;out.sunI+=m.sunI*w;
    out.hemiI+=m.hemiI*w;out.expo+=m.expo*w;
    out.pFall+=m.pFall*w;out.pSize+=m.pSize*w;out.pOpacity+=m.pOpacity*w;
  });
  ["top","hor","fog","sun","hemiSky","hemiGnd","pColor"].forEach(function(k){
    out[k].copy(_moodTmp[k]).multiplyScalar(1/wSum);
  });
  ["fogNear","fogFar","sunI","hemiI","expo","pFall","pSize","pOpacity"].forEach(function(k){
    out[k]/=wSum;
  });
  return out;
}
var moodTarget={top:new THREE.Color(),hor:new THREE.Color(),fog:new THREE.Color(),
  sun:new THREE.Color(),hemiSky:new THREE.Color(),hemiGnd:new THREE.Color(),
  pColor:new THREE.Color(),fogNear:70,fogFar:345,sunI:1.7,hemiI:0.8,expo:1.14,
  pFall:-0.5,pSize:0.3,pOpacity:0.6};
var mountainFarMat,mountainNearMat;
/* 遠山剪影環＋近丘：fog:false、顏色跟著氛圍走，永遠是柔和的背景層。
   閃爍修正：雪帽錐面原本與山體錐面完全共面（同斜率同頂點）→ z-fighting；
   現在雪帽略放大並抬高、像一層積雪蓋在山面上。兩層山材質加 polygonOffset
   拉開深度，錐體半徑收斂減少互相穿插的共面面積。 */
(function buildMountains(){
  mountainFarMat=new THREE.MeshLambertMaterial({color:0x8a94c8,flatShading:true,fog:false,
    polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});
  mountainNearMat=new THREE.MeshLambertMaterial({color:0x6a7ab0,flatShading:true,fog:false,
    polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
  var capMat=new THREE.MeshLambertMaterial({color:0xf0ecff,flatShading:true,fog:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  var i,a,r,h,coneM,cap,baseR;
  for(i=0;i<30;i++){
    a=i/30*TAU+hashRand(i*3.1)*0.14;
    r=415+hashRand(i*7.7)*95;
    h=95+hashRand(i*5.3)*95;
    baseR=72+hashRand(i*9.1)*52;
    coneM=new THREE.Mesh(new THREE.ConeGeometry(baseR,h,6),mountainFarMat);
    coneM.position.set(Math.cos(a)*r,h/2-26,Math.sin(a)*r);
    coneM.rotation.y=hashRand(i*4.4)*TAU;
    scene.add(coneM);
    if(h>128){
      cap=new THREE.Mesh(new THREE.ConeGeometry(baseR*0.36,h*0.36,6),capMat);
      cap.scale.set(1.06,1,1.06);   /* 雪帽比山面略外凸，不共面 */
      cap.position.set(coneM.position.x,h-26-h*0.18+0.5,coneM.position.z);
      cap.rotation.y=coneM.rotation.y;
      scene.add(cap);
    }
  }
  for(i=0;i<22;i++){
    a=i/22*TAU+0.11+hashRand(i*6.2)*0.12;
    r=318+hashRand(i*8.8)*40;
    h=42+hashRand(i*3.9)*44;
    coneM=new THREE.Mesh(new THREE.ConeGeometry(48+hashRand(i*2.2)*38,h,6),mountainNearMat);
    coneM.position.set(Math.cos(a)*r,h/2-20,Math.sin(a)*r);
    coneM.rotation.y=hashRand(i*5.5)*TAU;
    scene.add(coneM);
  }
})();
/* 放射狀道路網（3D 土路與大小地圖共用同一份路線）：村莊樞紐連接各區 */
var ROAD_LINES=[
  [[26,20],[10,8],[0,-4],[-30,-30],[-70,-55],[-110,-70],[-138,-76]],
  [[26,20],[2,26],[-36,48],[-78,72],[-108,98],[-132,120],[-152,130]],
  [[26,20],[28,-16],[30,-60],[30,-104],[30,-140]],
  [[26,20],[52,-8],[74,-38],[92,-66],[98,-76]],
  [[26,20],[52,36],[80,52],[106,64],[126,72]],
  [[-2,-6],[3,-5.5],[8,-3],[13,2],[18,9],[22.5,15],[26,20]],
  [[0,-3],[-1,6],[-3,16],[-5,28],[-4,42],[-1,56]]
];
/* ---- 土路小徑：神像→傳送門→風鈴村、放射道路連接各區、傳送門前引道 ---- */
(function buildPaths(){
  var c=document.createElement("canvas");c.width=c.height=128;
  var g=c.getContext("2d");
  var grad=g.createLinearGradient(0,0,128,0);
  grad.addColorStop(0,"rgba(203,178,127,0)");
  grad.addColorStop(0.22,"rgba(203,178,127,.88)");
  grad.addColorStop(0.5,"rgba(216,192,140,.96)");
  grad.addColorStop(0.78,"rgba(203,178,127,.88)");
  grad.addColorStop(1,"rgba(203,178,127,0)");
  g.fillStyle=grad;g.fillRect(0,0,128,128);
  for(var i=0;i<900;i++){
    var v=140+Math.floor(Math.random()*90);
    g.fillStyle="rgba("+v+","+(v-18)+","+(v-52)+",.55)";
    g.fillRect(Math.random()*128,Math.random()*128,1.6,1.6);
  }
  var tex=new THREE.CanvasTexture(c);
  tex.wrapT=THREE.RepeatWrapping;
  var pathMat=new THREE.MeshLambertMaterial({map:tex,transparent:true,
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
  function ribbon(points,width){
    var curve=new THREE.CatmullRomCurve3(points.map(function(p){
      return new THREE.Vector3(p[0],0,p[1]);
    }));
    var len=curve.getLength(),seg=Math.max(8,Math.floor(len/2.2));
    var pos=[],uv=[],idx=[],dist=0,prev=null;
    for(var i=0;i<=seg;i++){
      var t=i/seg,p=curve.getPoint(t),tan=curve.getTangent(t);
      var nx=-tan.z,nz=tan.x,nl=Math.hypot(nx,nz)||1;nx/=nl;nz/=nl;
      if(prev)dist+=Math.hypot(p.x-prev.x,p.z-prev.z);
      prev=p;
      var w=width/2*(0.92+0.16*Math.sin(t*22));
      var lx=p.x+nx*w,lz=p.z+nz*w,rx=p.x-nx*w,rz=p.z-nz*w;
      pos.push(lx,groundH(lx,lz)+0.09,lz,rx,groundH(rx,rz)+0.09,rz);
      uv.push(0,dist/3.4,1,dist/3.4);
      if(i<seg){var b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2);}
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);geo.computeVertexNormals();
    var m=new THREE.Mesh(geo,pathMat);
    m.receiveShadow=true;m.renderOrder=2;
    scene.add(m);
  }
  ROAD_LINES.forEach(function(line,li){
    ribbon(line,li<5?2.7:3.0);
  });
  PORTALS.forEach(function(pt){
    if(pt.zoneId==="plain")return;
    var zn=zoneById(pt.zoneId);
    var dx=zn.x-pt.dx,dz=zn.z-pt.dz,dl=Math.hypot(dx,dz)||1;
    dx/=dl;dz/=dl;
    ribbon([[pt.dx,pt.dz],[pt.dx+dx*11-dz*2,pt.dz+dz*11+dx*2],
            [pt.dx+dx*22,pt.dz+dz*22],[pt.dx+dx*34+dz*3,pt.dz+dz*34-dx*3]],2.8);
    var apron=new THREE.Mesh(new THREE.CircleGeometry(4.4,26),
      new THREE.MeshLambertMaterial({color:0xcbb27f,transparent:true,opacity:0.5,
        depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
    var ax=(pt.x+pt.dx)/2,az=(pt.z+pt.dz)/2;
    apron.rotation.x=-Math.PI/2;
    apron.position.set(ax,groundH(ax,az)+0.08,az);
    apron.receiveShadow=true;apron.renderOrder=2;
    scene.add(apron);
  });
  /* 村莊廣場石板地 */
  var plaza=new THREE.Mesh(new THREE.CircleGeometry(7.6,34),
    new THREE.MeshLambertMaterial({color:0xc9b48c,transparent:true,opacity:0.92,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  plaza.rotation.x=-Math.PI/2;
  plaza.position.set(26,groundH(26,20)+0.09,20);
  plaza.receiveShadow=true;plaza.renderOrder=2;
  scene.add(plaza);
})();
/* ---- 玩家周圍分塊回收的密集草叢（InstancedMesh，依區域配色＋風吹搖曳） ---- */
var GRASS_CELL=16,GRASS_RAD=2,GRASS_CAP=440;
var grassMesh=null,grassTime={value:0},grassSlots={},grassFreeSlots=[],grassCenter=null,grassQueue=[];
var GRASS_COLORS={
  plain:[0x6fbf4a,0x8fd45e,0x57b84a,0xb8dd6e,0xd4e88a,0x9ccc4e],
  forest:[0x1e6b3a,0x2e7d46,0x14532d,0x3f9e4d],
  lake:[0x2eaa7a,0x4dbb8a,0x57b84a,0x8fd4a8],
  snow:[0xeef2ff,0xdfe6ff,0xc9d4f7,0xf7f3ff,0xbcc9f2],
  volcano:[0x5a4038,0x6e4a3a,0x8a5a3a,0xff7b3a],
  ruins:[0xc2b280,0xa8a06a,0x9aa87a,0xd8c98a]
};
(function buildGrass(){
  var pos=[],col=[],nor=[];
  for(var b=0;b<3;b++){
    var a=b*Math.PI/3,ca=Math.cos(a),sa=Math.sin(a);
    var w=0.06,h=0.34,bend=0.09;   /* 草葉縮小：不再滿地尖刺 */
    var verts=[[-w,0,0,0.55],[w,0,0,0.55],[bend,h,0,1.32]];
    verts.forEach(function(v){
      pos.push(v[0]*ca,v[1],-v[0]*sa);
      col.push(v[3],v[3],v[3]);
      nor.push(0,1,0);
    });
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
  geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
  var matG=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  matG.onBeforeCompile=function(shader){
    shader.uniforms.uGrassTime=grassTime;
    shader.vertexShader="uniform float uGrassTime;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\n"+
      "#ifdef USE_INSTANCING\n"+
      "float gSway=sin(uGrassTime*1.7+instanceMatrix[3][0]*0.34+instanceMatrix[3][2]*0.27);\n"+
      "transformed.x+=gSway*position.y*0.16;\n"+
      "transformed.z+=cos(uGrassTime*1.3+instanceMatrix[3][0]*0.22)*position.y*0.09;\n"+
      "#endif\n");
  };
  matG.customProgramCacheKey=function(){return "grassSway";};
  var slots=(GRASS_RAD*2+1)*(GRASS_RAD*2+1);
  grassMesh=new THREE.InstancedMesh(geo,matG,slots*GRASS_CAP);
  grassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grassMesh.receiveShadow=true;
  grassMesh.frustumCulled=false;
  scene.add(grassMesh);
  for(var s=slots-1;s>=0;s--)grassFreeSlots.push(s);
})();
var _grassDummy=new THREE.Object3D(),_grassCol=new THREE.Color();
function fillGrassCell(cx,cz,slot){
  var perCell=Math.max(24,Math.floor(GRASS_CAP*vegDensity));
  var base=slot*GRASS_CAP;
  for(var i=0;i<GRASS_CAP;i++){
    var idx=base+i;
    if(i>=perCell){
      _grassDummy.position.set(0,-60,0);_grassDummy.scale.set(0,0,0);
      _grassDummy.rotation.set(0,0,0);_grassDummy.updateMatrix();
      grassMesh.setMatrixAt(idx,_grassDummy.matrix);
      continue;
    }
    var seed=cx*374761+cz*668265+i*97;
    /* 成簇分布：每格約 30 個草簇中心，葉片聚在簇內、簇間留呼吸感 */
    var cluster=i%30,cseed=cx*374761+cz*668265+cluster*131071;
    var x=cx*GRASS_CELL+hashRand(cseed)*GRASS_CELL+(hashRand(seed)-0.5)*2.4;
    var z=cz*GRASS_CELL+hashRand(cseed+13)*GRASS_CELL+(hashRand(seed+13)-0.5)*2.4;
    var zn=zoneAt(x,z);
    var hide=Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+0.6||
             Math.hypot(x-26,z-20)<7.4||                 /* 廣場不長草 */
             Math.hypot(x,z+9)<3.2;                      /* 神像光圈 */
    var tall=zn.id==="snow"?1.3:(zn.id==="lake"?1.45:(zn.id==="volcano"?0.68:1));
    var s=(0.55+hashRand(seed+29)*0.6)*tall;
    _grassDummy.position.set(x,groundH(x,z)-0.03,z);
    _grassDummy.rotation.set((hashRand(seed+41)-0.5)*0.35,hashRand(seed+53)*TAU,
      (hashRand(seed+67)-0.5)*0.35);
    _grassDummy.scale.set(hide?0:s,s*(0.85+hashRand(seed+71)*0.6),hide?0:s);
    _grassDummy.updateMatrix();
    grassMesh.setMatrixAt(idx,_grassDummy.matrix);
    var palette=GRASS_COLORS[zn.id]||GRASS_COLORS.plain;
    _grassCol.setHex(palette[Math.floor(hashRand(seed+83)*palette.length)]);
    _grassCol.offsetHSL(0,0,(hashRand(seed+97)-0.5)*0.07);
    grassMesh.setColorAt(idx,_grassCol);
  }
  grassMesh.instanceMatrix.needsUpdate=true;
  if(grassMesh.instanceColor)grassMesh.instanceColor.needsUpdate=true;
}
function updateGrassChunks(px,pz,force,budgetCap){
  if(!grassMesh)return;
  var cx=Math.floor(px/GRASS_CELL),cz=Math.floor(pz/GRASS_CELL);
  if(force||!grassCenter||grassCenter.cx!==cx||grassCenter.cz!==cz){
    grassCenter={cx:cx,cz:cz};
    var want={};
    for(var dx=-GRASS_RAD;dx<=GRASS_RAD;dx++)
      for(var dz=-GRASS_RAD;dz<=GRASS_RAD;dz++)
        want[(cx+dx)+","+(cz+dz)]={cx:cx+dx,cz:cz+dz,
          d:Math.abs(dx)+Math.abs(dz)};
    if(force)grassQueue.length=0;
    Object.keys(grassSlots).forEach(function(key){
      if(!want[key]||force){
        grassFreeSlots.push(grassSlots[key]);
        delete grassSlots[key];
      }
    });
    /* 新區塊排入佇列、由近而遠分幀填充，避免首幀/跨區時卡頓 */
    Object.keys(want).sort(function(a,b){return want[a].d-want[b].d;})
    .forEach(function(key){
      if(grassSlots[key]==null&&grassFreeSlots.length){
        var slot=grassFreeSlots.pop();
        grassSlots[key]=slot;
        grassQueue.push({cx:want[key].cx,cz:want[key].cz,slot:slot});
      }
    });
  }
  var budget=budgetCap||6;
  while(grassQueue.length&&budget-->0){
    var job=grassQueue.shift();
    fillGrassCell(job.cx,job.cz,job.slot);
  }
}
function setVegDensity(v){
  vegDensity=v;
  if(grassMesh&&grassCenter)updateGrassChunks(grassCenter.cx*GRASS_CELL,grassCenter.cz*GRASS_CELL,true);
}
/* ---- 環境粒子：飄雪／花瓣／螢火蟲／火星／泡泡（依區域混合參數） ---- */
var AMB_N=1000,ambPoints=null,ambPos=null,ambSeed=null,ambMat=null;
function softDotTexture(){
  var c=document.createElement("canvas");c.width=c.height=64;
  var g=c.getContext("2d");
  var gr=g.createRadialGradient(32,32,2,32,32,30);
  gr.addColorStop(0,"rgba(255,255,255,1)");
  gr.addColorStop(0.45,"rgba(255,255,255,.75)");
  gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}
var glowTex=softDotTexture();
(function buildAmbient(){
  ambPos=new Float32Array(AMB_N*3);
  ambSeed=new Float32Array(AMB_N*3);
  for(var i=0;i<AMB_N;i++){
    ambPos[i*3]=rand(-48,48);
    ambPos[i*3+1]=rand(0,34);
    ambPos[i*3+2]=rand(-48,48);
    ambSeed[i*3]=rand(0,TAU);
    ambSeed[i*3+1]=rand(0.55,1.45);
    ambSeed[i*3+2]=rand(0.4,1.3);
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(ambPos,3));
  ambMat=new THREE.PointsMaterial({size:0.32,map:glowTex,transparent:true,opacity:0.6,
    color:0xfff2b8,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
  ambPoints=new THREE.Points(geo,ambMat);
  ambPoints.frustumCulled=false;
  ambPoints.renderOrder=6;
  scene.add(ambPoints);
})();
function setFxDensity(v){
  fxDensity=v;
  if(ambPoints)ambPoints.geometry.setDrawRange(0,Math.floor(AMB_N*v));
}
/* 湖面波光點 */
var lakeSparkle=null;
(function buildLakeSparkle(){
  var n=150,pos=new Float32Array(n*3);
  for(var i=0;i<n;i++){
    var a=rand(0,TAU),d=Math.sqrt(Math.random())*(LAKE.r-3);
    pos[i*3]=LAKE.x+Math.cos(a)*d;
    pos[i*3+1]=(window.__lakeY||0)+0.14;
    pos[i*3+2]=LAKE.z+Math.sin(a)*d;
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  lakeSparkle=new THREE.Points(geo,new THREE.PointsMaterial({size:0.5,map:glowTex,
    transparent:true,opacity:0.55,color:0xd8f4ff,depthWrite:false,
    blending:THREE.AdditiveBlending,sizeAttenuation:true}));
  lakeSparkle.frustumCulled=false;
  scene.add(lakeSparkle);
})();
/* 固定發光光源：神像青光、火山口橙光（村莊暖光在村莊模組） */
var statueLight=new THREE.PointLight(0x5eead4,1.7,30,1.5);
statueLight.position.set(0,groundH(0,-9)+4.6,-9);
scene.add(statueLight);
var lavaLight=new THREE.PointLight(0xff7722,3.2,95,1.5);
lavaLight.position.set(182,groundH(182,112)+7,112);
scene.add(lavaLight);
/* 每幀氛圍更新：霧/天空/光照平滑混合、草叢分塊、環境粒子、湖光熔岩 */
var _nightCols={top:new THREE.Color(0x16224d),hor:new THREE.Color(0x4a4468),
  fog:new THREE.Color(0x2a3558),moon:new THREE.Color(0xafc4ff)};
function updateAtmosphere(dt){
  if(typeof G==="undefined"||!G)return;
  blendMood(G.px,G.pz,moodTarget);
  /* 晝夜循環（約 12 分鐘一輪）：太陽角度/天空/霧/光照隨時間變，
     夜間保留月光與環境光，戰鬥辨識不受影響，燈火與水晶更醒目 */
  var cyc=((G.time+150)%720)/720,ang=cyc*TAU,elev=Math.sin(ang);
  var daylight=clamp((elev+0.14)/0.42,0,1);
  daylight=daylight*daylight*(3-2*daylight);
  nightFactor=1-daylight;
  sunDirVec.set(Math.cos(ang)*0.85,Math.max(elev,0.16),0.42).normalize();
  skyUniforms.sunDir.value.copy(sunDirVec);
  skyUniforms.moonDir.value.set(-Math.cos(ang)*0.8,Math.max(-elev,0.22)+0.25,-0.42).normalize();
  skyUniforms.nightF.value=nightFactor;
  ["top","hor","fog"].forEach(function(key){
    moodTarget[key].multiplyScalar(0.36+0.64*daylight)
      .lerp(_nightCols[key],nightFactor*0.52);
  });
  moodTarget.sun.lerp(_nightCols.moon,nightFactor*0.68);
  moodTarget.sunI*=0.36+0.64*daylight;
  moodTarget.hemiI*=0.6+0.4*daylight;
  moodTarget.expo*=0.94+0.06*daylight;
  var k=1-Math.exp(-dt*1.9);
  scene.fog.color.lerp(moodTarget.fog,k);
  scene.fog.near=lerp(scene.fog.near,moodTarget.fogNear,k);
  scene.fog.far=lerp(scene.fog.far,moodTarget.fogFar,k);
  skyUniforms.topColor.value.lerp(moodTarget.top,k);
  skyUniforms.horizonColor.value.lerp(moodTarget.hor,k);
  skyUniforms.sunColor.value.lerp(moodTarget.sun,k);
  sun.color.lerp(moodTarget.sun,k);
  sun.intensity=lerp(sun.intensity,moodTarget.sunI,k);
  hemiLight.color.lerp(moodTarget.hemiSky,k);
  hemiLight.groundColor.lerp(moodTarget.hemiGnd,k);
  hemiLight.intensity=lerp(hemiLight.intensity,moodTarget.hemiI,k);
  renderer.toneMappingExposure=lerp(renderer.toneMappingExposure,moodTarget.expo,k);
  if(window.__cloudMat)
    window.__cloudMat.color.copy(skyUniforms.horizonColor.value).lerp(_moodTmp.top.setHex(0xffffff),0.55);
  if(mountainFarMat)
    mountainFarMat.color.copy(skyUniforms.topColor.value).lerp(skyUniforms.horizonColor.value,0.62);
  if(mountainNearMat)
    mountainNearMat.color.copy(skyUniforms.topColor.value).lerp(skyUniforms.horizonColor.value,0.34);
  grassTime.value+=dt;
  updateGrassChunks(G.px,G.pz,false);
  /* 環境粒子環繞玩家回收 */
  if(ambPoints){
    var fall=moodTarget.pFall,t=G.time;
    var gy=G.py;
    for(var i=0;i<AMB_N;i++){
      var ix=i*3;
      var sway=Math.sin(t*ambSeed[i*3+2]+ambSeed[i*3])*dt*1.15*ambSeed[i*3+1];
      ambPos[ix]+=sway+dt*0.55;
      ambPos[ix+1]+=fall*ambSeed[i*3+1]*dt+
        (Math.abs(fall)<0.2?Math.sin(t*1.4+ambSeed[i*3])*dt*0.5:0);
      ambPos[ix+2]+=Math.cos(t*ambSeed[i*3+2]*0.8+ambSeed[i*3])*dt*0.9;
      if(ambPos[ix]<G.px-48)ambPos[ix]+=96;else if(ambPos[ix]>G.px+48)ambPos[ix]-=96;
      if(ambPos[ix+2]<G.pz-48)ambPos[ix+2]+=96;else if(ambPos[ix+2]>G.pz+48)ambPos[ix+2]-=96;
      if(ambPos[ix+1]<gy-1.5)ambPos[ix+1]=gy+rand(24,36);
      else if(ambPos[ix+1]>gy+38)ambPos[ix+1]=gy+rand(0.5,3);
    }
    ambPoints.geometry.attributes.position.needsUpdate=true;
    ambMat.color.lerp(moodTarget.pColor,k);
    ambMat.size=lerp(ambMat.size,moodTarget.pSize,k);
    var blink=Math.abs(fall)<0.2?(0.72+0.28*Math.sin(t*2.6)):1;
    ambMat.opacity=lerp(ambMat.opacity,moodTarget.pOpacity*blink,k);
  }
  if(window.__lakeMat)
    window.__lakeMat.opacity=0.74+Math.sin(G.time*1.7)*0.055;
  if(lakeSparkle)
    lakeSparkle.material.opacity=0.34+0.3*(0.5+0.5*Math.sin(G.time*2.9));
  if(window.__lavaCore){
    var lp=1+Math.sin(G.time*2.2)*0.045;
    window.__lavaCore.scale.set(lp,lp,1);
  }
  lavaLight.intensity=(3.1+Math.sin(G.time*3.1)*0.45+Math.sin(G.time*7.3)*0.22)*(0.85+0.55*nightFactor);
  statueLight.intensity=(1.6+Math.sin(G.time*2.4)*0.3)*(0.8+0.8*nightFactor);
}
/* ================= 風鈴村＋動物 NPC（線上遊戲的村莊感） =================
   神像東南方的小村莊：房屋、攤位、路燈、旗幟、炊煙；五位動物村民
   頭頂名牌＋任務驚嘆號，會在村裡走動待機，靠近按 F／點提示對話。 */
var VILLAGE={x:26,z:20};
var villageFlags=[],villageSmoke=[],villageGlows=[],npcs=[],npcNear=null,npcDialogNpc=null;
function nameplateSprite(name,title){
  var c=document.createElement("canvas");c.width=384;c.height=128;
  var g=c.getContext("2d");
  g.fillStyle="rgba(10,22,42,.72)";
  g.beginPath();
  if(g.roundRect)g.roundRect(42,26,300,76,24);else g.rect(42,26,300,76);
  g.fill();
  g.strokeStyle="rgba(253,230,138,.9)";g.lineWidth=4;g.stroke();
  g.textAlign="center";
  g.fillStyle="#ffffff";g.font="900 42px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.fillText(name,192,70);
  g.fillStyle="#fde68a";g.font="800 27px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.fillText(title,192,98);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({
    map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
  sp.scale.set(2.7,0.9,1);sp.renderOrder=20;
  return sp;
}
function questMarkSprite(){
  var c=document.createElement("canvas");c.width=c.height=96;
  var g=c.getContext("2d");
  g.textAlign="center";
  g.font="900 76px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.shadowColor="rgba(217,119,6,.95)";g.shadowBlur=16;
  g.fillStyle="#fbbf24";g.fillText("!",48,76);
  g.shadowBlur=0;g.fillStyle="#fff7d6";g.fillText("!",48,74);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({
    map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}));
  sp.scale.set(0.62,0.62,1);sp.renderOrder=21;
  return sp;
}
function glowSprite(color,scale,opacity){
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:color,
    transparent:true,opacity:opacity==null?0.75:opacity,depthWrite:false,
    blending:THREE.AdditiveBlending}));
  sp.scale.set(scale,scale,1);sp.renderOrder=10;
  return sp;
}
(function buildVillage(){
  var gy0=groundH(VILLAGE.x,VILLAGE.z);
  var wallCols=[0xf7ead2,0xf3e2c2,0xeef0e2,0xf9e8dd,0xe8eef7,0xf7ead2,0xf3e8f0];
  var roofCols=[0xb5502e,0x2e7d7b,0x8a4a6e,0xc46a2e,0x4a6b9e,0xa83e2e,0x5b7d3a];
  var houses=[
    {x:16.5,z:9.5,ry:0.65,s:1.0},{x:24,z:6.5,ry:0.12,s:1.12},
    {x:33.5,z:8.5,ry:-0.55,s:0.95},{x:38,z:17.5,ry:-1.25,s:1.08},
    {x:34.5,z:29.5,ry:-2.25,s:1.0},{x:25,z:34,ry:3.05,s:1.15},
    {x:15.5,z:28.5,ry:2.35,s:0.92}
  ];
  function house(h,idx){
    var g=new THREE.Group();
    var gy=groundH(h.x,h.z);
    g.position.set(h.x,gy,h.z);g.rotation.y=h.ry;g.scale.setScalar(h.s);
    var wall=wallCols[idx%wallCols.length],roof=roofCols[idx%roofCols.length];
    var timber=0x6b4a2e;
    g.add(box(4.9,0.55,4.3,0x9a938a,0,0.26,0));                 /* 石基座 */
    g.add(box(4.6,2.7,4.0,wall,0,1.85,0));                      /* 牆身 */
    [[-2.22,-1.92],[2.22,-1.92],[-2.22,1.92],[2.22,1.92]].forEach(function(p){
      g.add(box(0.3,2.75,0.3,timber,p[0],1.85,p[1]));           /* 木柱 */
    });
    g.add(box(4.75,0.3,4.15,timber,0,3.22,0));                  /* 樑 */
    var roofMesh=new THREE.Mesh(new THREE.ConeGeometry(3.75,2.25,4),
      new THREE.MeshLambertMaterial({color:roof,flatShading:true}));
    roofMesh.position.y=4.5;roofMesh.rotation.y=Math.PI/4;
    roofMesh.scale.set(1,1,0.88);roofMesh.castShadow=true;
    g.add(roofMesh);
    g.add(box(2.6,0.24,0.4,timber,0,5.62,0));                   /* 屋脊 */
    var chim=box(0.62,1.5,0.62,0xa85848,1.35,5.0,-0.8);g.add(chim);
    /* 炊煙 */
    for(var si=0;si<3;si++){
      var smoke=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,
        color:0xf4f6fa,transparent:true,opacity:0.3,depthWrite:false}));
      smoke.scale.set(0.9,0.9,1);
      g.add(smoke);
      villageSmoke.push({sp:smoke,house:g,phase:si/3+idx*0.17,
        lx:1.35,ly:5.85,lz:-0.8});
    }
    /* 門＋窗（暖光） */
    g.add(box(1.05,1.95,0.14,0x5d3d24,-0.95,1.45,2.03));
    g.add(sph(0.09,0xf6c453,-0.58,1.45,2.13));
    var winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
    [[1.15,2.02,0],[ -1.95,0.6,Math.PI/2],[1.95,-0.7,-Math.PI/2]].forEach(function(wp){
      var win=new THREE.Mesh(new THREE.PlaneGeometry(0.92,0.92),winMat);
      if(wp[2]===0)win.position.set(wp[0],2.15,2.03);
      else{win.position.set(wp[0]>0?2.32:-2.32,2.15,wp[1]);win.rotation.y=wp[2];}
      g.add(win);
      var frame=box(1.08,0.13,0.1,timber,0,0,0);
      frame.position.copy(win.position);frame.position.y+=0.52;
      frame.rotation.y=win.rotation.y;g.add(frame);
    });
    /* 門前小燈＋花箱 */
    var lamp=glowSprite(0xffc46b,1.5,0.65);
    lamp.position.set(-0.15,2.75,2.35);g.add(lamp);
    villageGlows.push({sp:lamp,base:0.65,phase:idx*1.7});
    g.add(box(1.5,0.34,0.4,0x7a5230,1.15,1.5,2.16));
    [0xff7eb6,0xffd34d,0xff9f6e,0xc4b5fd].forEach(function(fc,fi){
      g.add(sph(0.17,fc,0.62+fi*0.36,1.78,2.2));
    });
    scene.add(g);
    colliders.push({x:h.x,z:h.z,r:2.85*h.s});
  }
  houses.forEach(house);
  /* 廣場水井 */
  (function well(){
    var g=new THREE.Group();
    g.position.set(VILLAGE.x,groundH(VILLAGE.x,VILLAGE.z),VILLAGE.z);
    g.add(cyl(1.15,1.3,1.0,0xa8a29a,0,0.5,0,14));
    var water=new THREE.Mesh(new THREE.CircleGeometry(0.95,18),
      new THREE.MeshPhongMaterial({color:0x2ea8d8,shininess:200,specular:0xffffff}));
    water.rotation.x=-Math.PI/2;water.position.y=0.92;g.add(water);
    g.add(box(0.2,2.3,0.2,0x6b4a2e,-1.05,1.55,0));
    g.add(box(0.2,2.3,0.2,0x6b4a2e,1.05,1.55,0));
    var wr=new THREE.Mesh(new THREE.ConeGeometry(1.85,0.95,4),
      new THREE.MeshLambertMaterial({color:0xb5502e,flatShading:true}));
    wr.position.y=3.1;wr.rotation.y=Math.PI/4;wr.castShadow=true;g.add(wr);
    g.add(cyl(0.09,0.09,2.1,0x8a6a44,0,2.45,0,8)).children;
    g.children[g.children.length-1].rotation.z=Math.PI/2;
    var gl=glowSprite(0xffc46b,2.0,0.55);gl.position.set(0,2.2,0);g.add(gl);
    villageGlows.push({sp:gl,base:0.55,phase:0.6});
    scene.add(g);
    colliders.push({x:VILLAGE.x,z:VILLAGE.z,r:1.55});
  })();
  /* 市集攤位（條紋遮棚＋貨物） */
  function stall(x,z,ry,c1,c2){
    var g=new THREE.Group();
    g.position.set(x,groundH(x,z),z);g.rotation.y=ry;
    g.add(box(2.7,0.95,1.25,0x8a6a44,0,0.55,0));
    [[-1.3,-0.55],[1.3,-0.55],[-1.3,0.55],[1.3,0.55]].forEach(function(p){
      g.add(cyl(0.07,0.07,2.5,0x6b4a2e,p[0],1.25,p[1],7));
    });
    var c=document.createElement("canvas");c.width=128;c.height=32;
    var cg=c.getContext("2d");
    for(var i=0;i<8;i++){cg.fillStyle=i%2?c1:c2;cg.fillRect(i*16,0,16,32);}
    var awn=new THREE.Mesh(new THREE.BoxGeometry(3.15,0.1,1.85),
      new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c)}));
    awn.position.set(0,2.62,0.08);awn.rotation.x=0.24;awn.castShadow=true;
    g.add(awn);
    var fruitCols=[0xff5a4e,0xffb020,0x7ed957,0xc4b5fd,0xff7eb6];
    for(var fi=0;fi<7;fi++)
      g.add(sph(0.21,fruitCols[fi%fruitCols.length],-1.05+fi*0.35,1.22,(fi%2?0.26:-0.2)));
    g.add(cyl(0.42,0.48,0.85,0x9a6b3f,1.75,0.43,0.35,11));    /* 木桶 */
    g.add(box(0.8,0.8,0.8,0xb08a56,-1.8,0.4,0.3));            /* 木箱 */
    scene.add(g);
    colliders.push({x:x,z:z,r:1.65});
  }
  stall(20.5,15.5,0.85,"#d94f3d","#fff3e0");
  stall(31.5,24.5,-2.2,"#2e7d7b","#fff3e0");
  /* 路燈（廣場四角＋進村小徑） */
  function lampPost(x,z){
    var g=new THREE.Group();
    g.position.set(x,groundH(x,z),z);
    g.add(cyl(0.09,0.13,3.1,0x3e4c5e,0,1.55,0,8));
    g.add(box(0.5,0.62,0.5,0x2e3a4a,0,3.35,0));
    var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.27,12,10),
      new THREE.MeshBasicMaterial({color:0xffe2a0}));
    bulb.position.y=3.35;g.add(bulb);
    var cap=new THREE.Mesh(new THREE.ConeGeometry(0.55,0.45,4),
      new THREE.MeshLambertMaterial({color:0x2e3a4a,flatShading:true}));
    cap.position.y=3.85;cap.rotation.y=Math.PI/4;g.add(cap);
    var gl=glowSprite(0xffc46b,3.1,0.6);gl.position.y=3.35;g.add(gl);
    villageGlows.push({sp:gl,base:0.6,phase:x*0.7+z});
    scene.add(g);
    colliders.push({x:x,z:z,r:0.32});
  }
  lampPost(20.5,14.5);lampPost(31.5,14.5);lampPost(20.5,25.5);lampPost(31.5,25.5);
  lampPost(12.5,1.5);lampPost(18,8.5);
  /* 旗幟柱＋三角旗串（廣場上空） */
  function flagPole(x,z,color){
    var g=new THREE.Group();
    g.position.set(x,groundH(x,z),z);
    g.add(cyl(0.08,0.11,5.6,0x6b4a2e,0,2.8,0,8));
    var flag=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.95,6,1),
      new THREE.MeshLambertMaterial({color:color,side:THREE.DoubleSide}));
    flag.position.set(0.92,5.05,0);flag.castShadow=true;
    g.add(flag);
    villageFlags.push({mesh:flag,phase:x+z,base:flag.geometry.attributes.position.array.slice()});
    scene.add(g);
    colliders.push({x:x,z:z,r:0.3});
  }
  flagPole(21,20,0x2dd4bf);
  flagPole(31,20,0xf59e0b);
  (function bunting(){
    var cols=[0xff7eb6,0xffd34d,0x2dd4bf,0xc4b5fd,0xff9f6e];
    var a=new THREE.Vector3(21,groundH(21,20)+5.5,20);
    var b=new THREE.Vector3(31,groundH(31,20)+5.5,20);
    for(var i=1;i<14;i++){
      var t=i/14;
      var p=a.clone().lerp(b,t);p.y-=Math.sin(t*Math.PI)*1.15;
      var tri=new THREE.Mesh(new THREE.ConeGeometry(0.3,0.62,3),
        new THREE.MeshLambertMaterial({color:cols[i%cols.length],side:THREE.DoubleSide,flatShading:true}));
      tri.position.copy(p);tri.position.y-=0.3;tri.rotation.x=Math.PI;
      scene.add(tri);
      villageFlags.push({mesh:tri,phase:i*0.7,bunting:true});
    }
  })();
  /* 柵欄花園＋乾草堆＋路牌 */
  (function fences(){
    var posts=[],rails=[];
    function fenceRun(x1,z1,x2,z2){
      var len=Math.hypot(x2-x1,z2-z1),n=Math.max(2,Math.floor(len/1.15));
      for(var i=0;i<=n;i++){
        var t=i/n,x=lerp(x1,x2,t),z=lerp(z1,z2,t);
        posts.push({x:x,y:groundH(x,z)+0.42,z:z,ry:Math.atan2(x2-x1,z2-z1),color:0xa87c50});
      }
      var mx=(x1+x2)/2,mz=(z1+z2)/2;
      [0.62,0.32].forEach(function(hy){
        rails.push({x:mx,y:groundH(mx,mz)+hy,z:mz,
          ry:Math.atan2(x2-x1,z2-z1),sx:1,sy:1,sz:len,color:0xb08a56});
      });
    }
    fenceRun(13.5,13,13.5,24);fenceRun(13.5,24,19,27.5);
    fenceRun(33,12.5,38.5,13.5);fenceRun(19,32.5,24,36.5);
    var dummy=new THREE.Object3D(),tmpC2=new THREE.Color();
    function inst(geo,list){
      var im=new THREE.InstancedMesh(geo,lam(0xffffff),list.length);
      list.forEach(function(it,i){
        dummy.position.set(it.x,it.y,it.z);
        dummy.rotation.set(0,it.ry||0,0);
        dummy.scale.set(it.sx||1,it.sy||1,it.sz||1);
        dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
        im.setColorAt(i,tmpC2.setHex(it.color));
      });
      im.castShadow=true;im.receiveShadow=true;scene.add(im);
    }
    inst(new THREE.BoxGeometry(0.14,0.88,0.14),posts);
    inst(new THREE.BoxGeometry(0.09,0.13,1),rails);
    var hay=cyl(0.85,0.95,1.15,0xe3c878,36.5,groundH(36.5,24)+0.58,24,12);
    scene.add(hay);colliders.push({x:36.5,z:24,r:1.05});
    var sign=new THREE.Group();
    sign.position.set(10.5,groundH(10.5,-1),-1);sign.rotation.y=0.7;
    sign.add(cyl(0.09,0.11,2.5,0x6b4a2e,0,1.25,0,8));
    sign.add(box(1.7,0.42,0.1,0xa87c50,0.55,2.15,0));
    sign.add(box(1.45,0.42,0.1,0x96703f,-0.45,1.62,0));
    scene.add(sign);colliders.push({x:10.5,z:-1,r:0.3});
  })();
  /* 村莊暖光 */
  var vLight=new THREE.PointLight(0xffc46b,2.3,36,1.5);
  vLight.position.set(VILLAGE.x,gy0+5,VILLAGE.z);
  scene.add(vLight);
  window.__villageLight=vLight;
})();
/* ---- 動物 NPC ---- */
function buildNpcBody(def){
  var g=new THREE.Group();
  var fur=def.fur,outfit=def.outfit;
  var body=sph(0.52,outfit,0,0.78,0,1,1.12,0.92);g.add(body);
  g.add(sph(0.4,def.belly||0xfff6e8,0,0.72,0.3,0.82,1.0,0.55));
  var head=new THREE.Group();head.position.set(0,1.62,0);g.add(head);
  head.add(sph(0.47,fur,0,0,0,1,0.94,0.96));
  head.add(sph(0.26,def.belly||0xfff6e8,0,-0.14,0.34,1.05,0.72,0.8)); /* 口鼻 */
  head.add(sph(0.075,0x33303a,0,-0.05,0.56));                        /* 鼻子 */
  [-0.17,0.17].forEach(function(ex){
    head.add(sph(0.085,0x22202c,ex,0.1,0.4));
    head.add(sph(0.03,0xffffff,ex+0.03,0.14,0.47));
    head.add(sph(0.09,0xffb7c9,ex*1.9,-0.08,0.34,1,0.6,0.5));        /* 腮紅 */
  });
  if(def.species==="rabbit"){
    [-0.2,0.2].forEach(function(ex){
      var ear=sph(0.14,fur,ex,0.72,-0.04,0.62,2.5,0.4);
      ear.rotation.z=ex>0?-0.14:0.14;head.add(ear);
      head.add(sph(0.08,0xffc9d9,ex,0.7,0.03,0.5,2.2,0.3));
    });
    g.add(sph(0.2,0xffffff,0,0.62,-0.5));                            /* 尾巴球 */
  }else if(def.species==="fox"){
    [-0.27,0.27].forEach(function(ex){
      var ear=cone(0.19,0.52,fur,ex,0.52,0,6);
      ear.rotation.z=ex>0?-0.22:0.22;head.add(ear);
    });
    var tail=sph(0.3,fur,0,0.62,-0.62,0.85,1.5,0.85);
    tail.rotation.x=0.7;g.add(tail);
    g.add(sph(0.2,0xffffff,0,0.98,-0.86));
  }else if(def.species==="panda"){
    [-0.34,0.34].forEach(function(ex){
      head.add(sph(0.17,0x2b2b33,ex,0.4,0));
      head.add(sph(0.15,0x2b2b33,ex*0.62,0.1,0.38,0.85,1.15,0.45));  /* 黑眼圈 */
    });
  }else if(def.species==="owl"){
    [-0.24,0.24].forEach(function(ex){
      var tuft=cone(0.13,0.42,fur,ex,0.52,0,6);
      tuft.rotation.z=ex>0?-0.3:0.3;head.add(tuft);
      var wing=sph(0.3,fur,ex*2.1,0.85,-0.05,0.42,1.35,0.8);
      wing.rotation.z=ex>0?-0.25:0.25;g.add(wing);
    });
    head.add(cone(0.11,0.24,0xf59e0b,0,-0.08,0.52,6)).children;
    head.children[head.children.length-1].rotation.x=Math.PI/2;
  }else if(def.species==="deer"){
    [-0.3,0.3].forEach(function(ex){
      var ear=sph(0.15,fur,ex,0.34,0,1.15,0.55,0.45);
      ear.rotation.z=ex>0?-0.5:0.5;head.add(ear);
      var ant=cyl(0.035,0.05,0.62,0xc9a06a,ex*0.62,0.66,-0.05,6);
      ant.rotation.z=ex>0?-0.42:0.42;head.add(ant);
      var ant2=cyl(0.028,0.04,0.4,0xc9a06a,ex*0.95,0.82,-0.05,6);
      ant2.rotation.z=ex>0?-0.95:0.95;head.add(ant2);
    });
    g.add(sph(0.11,0xf6c453,0,1.18,0.48));                           /* 鈴鐺 */
  }
  var armL=new THREE.Group(),armR=new THREE.Group();
  armL.position.set(-0.52,1.08,0);armR.position.set(0.52,1.08,0);
  armL.add(sph(0.17,fur,0,-0.3,0,0.75,1.7,0.75));
  armR.add(sph(0.17,fur,0,-0.3,0,0.75,1.7,0.75));
  g.add(armL);g.add(armR);
  [-0.22,0.22].forEach(function(fx){
    g.add(sph(0.19,def.shoe||0x4a3524,fx,0.12,0.12,1,0.55,1.45));
  });
  g.traverse(function(o){if(o.isMesh)o.castShadow=true;});
  return {group:g,head:head,armL:armL,armR:armR};
}
var NPC_DEFS=[
  {name:"米菲",title:"麵包師",species:"rabbit",fur:0xfff1f7,outfit:0xf472b6,shoe:0x9d174d,
   home:{x:20.5,z:17.5},lines:["剛出爐的胡蘿蔔麵包最香了！冒險前先吃飽，體力才夠衝刺喔。",
   "聽說霜雪高原的雪兔跳得比我還高，真想去看看。"]},
  {name:"阿焰",title:"雜貨商",species:"fox",fur:0xe86a2a,outfit:0x0d9488,shoe:0x5d3d24,
   home:{x:29.5,z:22.5},lines:["藥水、裝備都備齊了嗎？右上角的商店隨時歡迎你。",
   "熔火火山的熔晶最值錢，但巨龍可不好惹，量力而為啊。"]},
  {name:"竹翁",title:"村長",species:"panda",fur:0xf8fafc,outfit:0x166534,shoe:0x2b2b33,
   home:{x:26,z:16.5},lines:["歡迎來到風鈴村。風之神像就在村外西北方，累了就去祈禱回復。",
   "六大區域都有傳送門，靠近時按 M 開地圖就能傳送。村裡是安全區，怪物進不來，安心休息吧。"]},
  {name:"星野",title:"學者",species:"owl",fur:0x7c5cbf,outfit:0x4c1d95,shoe:0x2e1065,
   home:{x:23,z:25},lines:["元素克制可是學問：克制對方傷害 ×1.5。設定裡有完整的克制表。",
   "古代遺跡的石像魔像守著祭壇，牠的絕招都有紅色預警，記得閃開。"]},
  {name:"鈴音",title:"巡邏員",species:"deer",fur:0xb7793f,outfit:0x92400e,shoe:0x451a03,
   home:{x:8,z:3},lines:["我負責巡邏神像到村莊這條路，這一帶怪物最弱，新手安心練等。",
   "精英怪頭上有皇冠、腳下有金環，掉落特別豐富，準備好再挑戰。"]}
];
NPC_DEFS.forEach(function(def,i){
  var built=buildNpcBody(def);
  var x=def.home.x,z=def.home.z;
  built.group.position.set(x,groundH(x,z),z);
  var plate=nameplateSprite(def.name,def.title);
  plate.position.y=2.62;built.group.add(plate);
  var mark=questMarkSprite();
  mark.position.y=3.32;built.group.add(mark);
  scene.add(built.group);
  npcs.push({def:def,group:built.group,head:built.head,armL:built.armL,armR:built.armR,
    mark:mark,x:x,z:z,face:rand(0,TAU),state:"idle",t:rand(1,3),
    tx:x,tz:z,phase:rand(0,TAU),lineIdx:0,walkPhase:0});
});
function talkToNpc(npc){
  if(!npc||typeof G==="undefined"||!G.playing)return;
  exitMouseLock();
  npcDialogNpc=npc;
  $("npcDialogName").innerHTML=npc.def.name+"<small>"+npc.def.title+"</small>";
  $("npcDialogText").textContent=npc.def.lines[npc.lineIdx%npc.def.lines.length];
  npc.lineIdx++;
  $("npcDialog").classList.add("show");
  if(typeof SFX!=="undefined")SFX.pickup();
}
function closeNpcDialog(){
  npcDialogNpc=null;
  var d=$("npcDialog");if(d)d.classList.remove("show");
}
function updateVillage(dt){
  var t=(typeof G!=="undefined"&&G)?G.time:0;
  villageFlags.forEach(function(f){
    if(f.bunting){
      f.mesh.rotation.z=Math.sin(t*2.2+f.phase)*0.24;
      f.mesh.rotation.y=Math.sin(t*1.7+f.phase)*0.3;
      return;
    }
    var posA=f.mesh.geometry.attributes.position;
    for(var i=0;i<posA.count;i++){
      var bx=f.base[i*3];
      posA.setZ(i,Math.sin(t*5.2+f.phase+bx*2.6)*0.13*(bx+0.85)/1.7);
    }
    posA.needsUpdate=true;
  });
  villageSmoke.forEach(function(s){
    var p=(t*0.14+s.phase)%1;
    s.sp.position.set(s.lx+p*1.5,s.ly+p*2.6,s.lz+p*0.5);
    var sc=0.8+p*1.9;
    s.sp.scale.set(sc,sc,1);
    s.sp.material.opacity=0.32*(1-p);
  });
  villageGlows.forEach(function(gl){
    gl.sp.material.opacity=gl.base*(0.5+0.85*nightFactor)*(0.86+0.14*Math.sin(t*3.4+gl.phase));
  });
  if(window.__villageLight)
    window.__villageLight.intensity=1.7+1.15*nightFactor+Math.sin(t*3.2)*0.18;
  /* NPC 走動待機＋名牌驚嘆號浮動 */
  var nearest=null,nd=1e9;
  npcs.forEach(function(npc){
    npc.mark.position.y=3.32+Math.sin(t*2.6+npc.phase)*0.09;
    var pd=(typeof G!=="undefined"&&G)?Math.hypot(G.px-npc.x,G.pz-npc.z):1e9;
    if(pd<nd){nd=pd;nearest=npc;}
    var talking=npcDialogNpc===npc;
    if(talking||pd<3.6){
      /* 面向玩家站定 */
      if(typeof G!=="undefined"&&G){
        var want=Math.atan2(G.px-npc.x,G.pz-npc.z);
        npc.face=angLerp(npc.face,want,1-Math.exp(-dt*7));
      }
      npc.armL.rotation.x=lerp(npc.armL.rotation.x,Math.sin(t*2+npc.phase)*0.12,dt*6);
      npc.armR.rotation.x=lerp(npc.armR.rotation.x,-Math.sin(t*2+npc.phase)*0.12,dt*6);
      npc.group.position.y=groundH(npc.x,npc.z)+Math.abs(Math.sin(t*2.2+npc.phase))*0.03;
    }else{
      npc.t-=dt;
      if(npc.state==="idle"){
        npc.armL.rotation.x=Math.sin(t*1.6+npc.phase)*0.1;
        npc.armR.rotation.x=-Math.sin(t*1.6+npc.phase)*0.1;
        npc.head.rotation.y=Math.sin(t*0.55+npc.phase)*0.42;
        if(npc.t<=0){
          npc.state="walk";npc.t=rand(4,9);
          var a=rand(0,TAU),d=rand(2.5,7.5);
          npc.tx=clamp(npc.def.home.x+Math.cos(a)*d,8,42);
          npc.tz=clamp(npc.def.home.z+Math.sin(a)*d,-4,40);
          if(Math.hypot(npc.tx-VILLAGE.x,npc.tz-VILLAGE.z)<2.6){
            npc.tx+=3.4;npc.tz+=2.2;
          }
        }
      }else{
        var dx=npc.tx-npc.x,dz=npc.tz-npc.z,dist=Math.hypot(dx,dz);
        if(dist<0.35||npc.t<=0){
          npc.state="idle";npc.t=rand(2.2,5.5);
        }else{
          var sp=1.25;
          npc.x+=dx/dist*sp*dt;npc.z+=dz/dist*sp*dt;
          npc.face=angLerp(npc.face,Math.atan2(dx,dz),1-Math.exp(-dt*6));
          npc.walkPhase+=dt*7.5;
          npc.armL.rotation.x=Math.sin(npc.walkPhase)*0.62;
          npc.armR.rotation.x=-Math.sin(npc.walkPhase)*0.62;
          npc.head.rotation.y=lerp(npc.head.rotation.y,0,dt*5);
        }
      }
      npc.group.position.y=groundH(npc.x,npc.z)+
        (npc.state==="walk"?Math.abs(Math.sin(npc.walkPhase))*0.07:0);
    }
    npc.group.position.x=npc.x;
    npc.group.position.z=npc.z;
    npc.group.rotation.y=npc.face;
  });
  npcNear=(typeof G!=="undefined"&&G&&G.playing&&nearest&&nd<4.2)?nearest:null;
  var prompt=$("npcPrompt");
  if(prompt){
    if(npcNear&&!npcDialogNpc&&typeof anyMenuOpen==="function"&&!anyMenuOpen()){
      $("npcPromptText").textContent="💬 "+npcNear.def.name+"・"+npcNear.def.title;
      $("npcPromptHint").innerHTML=snackHintHtml("F","點此對話","對話");
      prompt.classList.add("show");
    }else prompt.classList.remove("show");
  }
  if(npcDialogNpc&&typeof G!=="undefined"&&G&&
     Math.hypot(G.px-npcDialogNpc.x,G.pz-npcDialogNpc.z)>6.5)
    closeNpcDialog();
}
