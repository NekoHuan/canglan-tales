/* 《蒼嵐物語》js/world/atmosphere.js — 氛圍/遠景/道路/草叢/環境粒子（由 js/world.js 純切分，載入順序見 index.html；classic script 共享全域） */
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
  [[0,-3],[-1,6],[-3,16],[-5,28],[-4,42],[-1,56]],
  [[26,20],[26,34],[26,44],[26,56],[24,72]]   /* 南城門主街＋城外出生小徑 */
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
  var plaza=new THREE.Mesh(new THREE.CircleGeometry(9.6,38),
    new THREE.MeshLambertMaterial({color:0xc9b48c,transparent:true,opacity:0.92,
      depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  plaza.rotation.x=-Math.PI/2;
  plaza.position.set(26,groundH(26,20)+0.09,20);
  plaza.receiveShadow=true;plaza.renderOrder=2;
  scene.add(plaza);
})();
/* ---- 玩家周圍分塊回收的密集草叢（InstancedMesh，依區域配色＋風吹搖曳） ---- */
/* 草叢分塊參數見 CFG.world.grassCell/grassRad/grassCap */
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
  var slots=(CFG.world.grassRad*2+1)*(CFG.world.grassRad*2+1);
  grassMesh=new THREE.InstancedMesh(geo,matG,slots*CFG.world.grassCap);
  grassMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  grassMesh.receiveShadow=true;
  grassMesh.frustumCulled=false;
  scene.add(grassMesh);
  for(var s=slots-1;s>=0;s--)grassFreeSlots.push(s);
})();
var _grassDummy=new THREE.Object3D(),_grassCol=new THREE.Color();
function fillGrassCell(cx,cz,slot){
  var perCell=Math.max(24,Math.floor(CFG.world.grassCap*vegDensity));
  var base=slot*CFG.world.grassCap;
  for(var i=0;i<CFG.world.grassCap;i++){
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
    var x=cx*CFG.world.grassCell+hashRand(cseed)*CFG.world.grassCell+(hashRand(seed)-0.5)*2.4;
    var z=cz*CFG.world.grassCell+hashRand(cseed+13)*CFG.world.grassCell+(hashRand(seed+13)-0.5)*2.4;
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
  var cx=Math.floor(px/CFG.world.grassCell),cz=Math.floor(pz/CFG.world.grassCell);
  if(force||!grassCenter||grassCenter.cx!==cx||grassCenter.cz!==cz){
    grassCenter={cx:cx,cz:cz};
    var want={};
    for(var dx=-CFG.world.grassRad;dx<=CFG.world.grassRad;dx++)
      for(var dz=-CFG.world.grassRad;dz<=CFG.world.grassRad;dz++)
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
  if(grassMesh&&grassCenter)updateGrassChunks(grassCenter.cx*CFG.world.grassCell,grassCenter.cz*CFG.world.grassCell,true);
}
/* ---- 環境粒子：飄雪／花瓣／螢火蟲／火星／泡泡（依區域混合參數） ---- */
var ambPoints=null,ambPos=null,ambSeed=null,ambMat=null;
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
  ambPos=new Float32Array(CFG.world.ambN*3);
  ambSeed=new Float32Array(CFG.world.ambN*3);
  for(var i=0;i<CFG.world.ambN;i++){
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
  if(ambPoints)ambPoints.geometry.setDrawRange(0,Math.floor(CFG.world.ambN*v));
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
    for(var i=0;i<CFG.world.ambN;i++){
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
  if(window.__lavaCore)  /* 熔岩芯呼吸：改透明度脈動（幾何為世界座標，不縮放位移） */
    window.__lavaCore.material.opacity=0.9+Math.sin(G.time*2.2)*0.07;
  lavaLight.intensity=(3.1+Math.sin(G.time*3.1)*0.45+Math.sin(G.time*7.3)*0.22)*(0.85+0.55*nightFactor);
  statueLight.intensity=(1.6+Math.sin(G.time*2.4)*0.3)*(0.8+0.8*nightFactor);
}
