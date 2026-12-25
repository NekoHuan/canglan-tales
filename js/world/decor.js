/* 《蒼嵐物語》js/world/decor.js — 材質工具/場景裝飾（由 js/world.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 材質工具 ================= */
function mat(color,rough,metal){return new THREE.MeshStandardMaterial({color:color,roughness:rough==null?0.8:rough,metalness:metal||0})}
/* 共用材質/幾何快取：城鎮房屋量大，同色同尺寸不重複建立（效能） */
var _lamCache={},_geoCache={};
function lam(color){
  if(!_lamCache[color])_lamCache[color]=new THREE.MeshLambertMaterial({color:color});
  return _lamCache[color];
}
function _geo(key,make){
  if(!_geoCache[key])_geoCache[key]=make();
  return _geoCache[key];
}
function box(w,h,d,color,x,y,z){
  var m=new THREE.Mesh(_geo("b"+w+","+h+","+d,function(){return new THREE.BoxGeometry(w,h,d)}),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}
function sph(r,color,x,y,z,sx,sy,sz){
  var m=new THREE.Mesh(_geo("s"+r,function(){return new THREE.SphereGeometry(r,18,14)}),lam(color));
  m.position.set(x||0,y||0,z||0);m.scale.set(sx||1,sy||1,sz||1);m.castShadow=true;return m;
}
function cone(r,h,color,x,y,z,seg){
  seg=seg||10;
  var m=new THREE.Mesh(_geo("c"+r+","+h+","+seg,function(){return new THREE.ConeGeometry(r,h,seg)}),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}
function cyl(rt,rb,h,color,x,y,z,seg){
  seg=seg||12;
  var m=new THREE.Mesh(_geo("y"+rt+","+rb+","+h+","+seg,function(){return new THREE.CylinderGeometry(rt,rb,h,seg)}),lam(color));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}

/* ================= 世界光柱/光幕羽化（原神式溶散，無硬邊分界） =================
   光柱：alpha 依視角 fresnel（正對鏡頭最亮、輪廓邊緣→0）＋上下漸層溶散
   ＋緩慢上流的明暗帶；地面光圈/光盤：徑向羽化；門內光幕：徑向羽化＋旋流。
   全部 additive、depthWrite:false；uOpacity/uTime 由主迴圈脈動更新。 */
function softPillarMat(color,opacity){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(color)},uOpacity:{value:opacity},uTime:{value:0}},
    vertexShader:"varying vec2 vUv;varying vec3 vN;varying vec3 vV;"+
      "void main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.0);"+
      "vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);"+
      "gl_Position=projectionMatrix*viewMatrix*wp;}",
    fragmentShader:"uniform vec3 uColor;uniform float uOpacity;uniform float uTime;"+
      "varying vec2 vUv;varying vec3 vN;varying vec3 vV;"+
      "void main(){"+
      " float fres=pow(abs(dot(normalize(vN),normalize(vV))),1.7);"+
      " float vert=smoothstep(0.0,0.30,vUv.y)*(1.0-smoothstep(0.45,1.0,vUv.y));"+
      " float flow=0.78+0.34*sin((vUv.y*7.0-uTime*0.55+vUv.x*6.2831)*2.0)"+
      "              *sin(vUv.x*12.566+uTime*0.35);"+
      " vec3 col=mix(uColor,vec3(1.0),fres*0.45);"+
      " gl_FragColor=vec4(col,fres*vert*flow*uOpacity);}",
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending});
}
/* mode:0=光盤(中心亮→邊緣溶散) 1=光圈(環帶兩側羽化) 2=門內光幕(徑向+旋流) */
function softDiscMat(color,opacity,mode){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(color)},uOpacity:{value:opacity},
      uTime:{value:0},uMode:{value:mode||0}},
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;"+
      "gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform vec3 uColor;uniform float uOpacity;uniform float uTime;"+
      "uniform float uMode;varying vec2 vUv;"+
      "void main(){vec2 c=vUv-0.5;float r=length(c)*2.0;float a;"+
      " if(uMode<0.5){a=1.0-smoothstep(0.35,1.0,r);}"+
      " else if(uMode<1.5){a=smoothstep(0.72,0.92,r)*(1.0-smoothstep(0.94,1.0,r));}"+
      " else{float ang=atan(c.y,c.x);"+
      "  float swirl=0.75+0.45*sin(ang*3.0+r*7.0-uTime*1.6);"+
      "  a=(1.0-smoothstep(0.45,1.0,r))*swirl;}"+
      " vec3 col=mix(uColor,vec3(1.0),a*0.35);"+
      " gl_FragColor=vec4(col,a*uOpacity);}",
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending});
}
var _softDotTex=null;
function softDotTex(){
  if(_softDotTex)return _softDotTex;
  var c=document.createElement("canvas");c.width=c.height=64;
  var g=c.getContext("2d"),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(0.4,"rgba(255,255,255,.55)");
  gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  _softDotTex=new THREE.CanvasTexture(c);return _softDotTex;
}
/* 光柱內上升光粒：shader 以 uTime 循環上升，零 CPU 更新（只餵 uTime） */
function pillarMotes(color,radius,height,count){
  count=count||42;
  var pos=new Float32Array(count*3),seed=new Float32Array(count);
  for(var i=0;i<count;i++){
    var a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*radius;
    pos[i*3]=Math.cos(a)*d;pos[i*3+1]=Math.random()*height;pos[i*3+2]=Math.sin(a)*d;
    seed[i]=0.5+Math.random();
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("aSeed",new THREE.BufferAttribute(seed,1));
  var mat=new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(color)},uTime:{value:0},
      uHeight:{value:height},uTex:{value:softDotTex()}},
    vertexShader:"attribute float aSeed;uniform float uTime;uniform float uHeight;"+
      "varying float vFade;"+
      "void main(){vec3 p=position;float t=fract(p.y/uHeight+uTime*0.045*aSeed);"+
      " p.y=t*uHeight;vFade=sin(t*3.14159);"+
      " vec4 mv=modelViewMatrix*vec4(p,1.0);"+
      " gl_PointSize=(140.0*aSeed)/max(1.0,-mv.z);gl_Position=projectionMatrix*mv;}",
    fragmentShader:"uniform vec3 uColor;uniform sampler2D uTex;varying float vFade;"+
      "void main(){vec4 tx=texture2D(uTex,gl_PointCoord);"+
      " gl_FragColor=vec4(mix(uColor,vec3(1.0),0.5),tx.a*vFade*0.75);}",
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  var pts=new THREE.Points(geo,mat);
  pts.frustumCulled=false;pts.renderOrder=10;
  return pts;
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
    if(Math.hypot(x-26,z-20)<34)continue;             /* 城鎮內不散佈寶箱/蘋果 */
    if(Math.abs(x-26)<8&&z>42&&z<74)continue;         /* 出生小徑淨空 */
    return {x:x,z:z};
  }
  return {x:20,z:20};
}
function scatterIn(zone,maxD){
  for(var t=0;t<50;t++){
    var a=rand(0,TAU),d=Math.sqrt(Math.random())*(maxD||zone.r*0.92);
    var x=zone.x+Math.cos(a)*d,z=zone.z+Math.sin(a)*d;
    if(Math.hypot(x,z)>CFG.world.radius-18)continue;
    if(Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r+4)continue;
    if(Math.hypot(x,z-2)<17)continue;                 /* 神像淨空 */
    if(Math.hypot(x-26,z-20)<34)continue;             /* 風鈴村城鎮範圍淨空（城牆/街道/房屋） */
    if(Math.abs(x-26)<8&&z>42&&z<74)continue;         /* 南城門外出生小徑＋鏡頭走廊淨空 */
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
    colliders.push({x:x,z:z,r:0.55*s,h:6*s});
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
  instanced(new THREE.CylinderGeometry(0.15,0.27,1.9,6),lam(0xffffff),trunks,true);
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
  instanced(new THREE.ConeGeometry(1.25,3.4,7),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),farTrees,false);
  instanced(new THREE.SphereGeometry(1.35,10,8),lam(0xffffff),roundCanopy,true);
  instanced(new THREE.ConeGeometry(1.35,2.6,7),
    new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true}),pineCanopy,true);
  instanced(new THREE.ConeGeometry(1.05,0.85,7),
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
      colliders.push({x:q.x,z:q.z,r:Math.max(0.34,r*0.85),h:r*1.5}); /* 所有石頭都有碰撞 */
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
   instanced(new THREE.SphereGeometry(0.09,6,5),lam(0xffffff),flowerList,false)
  ].forEach(function(m){if(m){m.userData.fullCount=m.count;window.__densityMeshes.push(m);}});
  /* ---- 森林巨菇 ---- */
  var mushStem=[],mushCap=[];
  for(i=0;i<46;i++){
    p=scatterIn(Z.forest);var ms=rand(0.7,1.9),my=groundH(p.x,p.z);
    mushStem.push({x:p.x,y:my+0.42*ms,z:p.z,s:ms,color:0xf3e5c8});
    mushCap.push({x:p.x,y:my+0.92*ms,z:p.z,sx:ms,sy:0.55*ms,sz:ms,
      color:[0x7c3aed,0xdc2626,0x0d9488][randi(0,2)]});
    colliders.push({x:p.x,z:p.z,r:0.44*ms,h:1.5*ms});
  }
  instanced(new THREE.CylinderGeometry(0.3,0.42,0.85,9),lam(0xffffff),mushStem,true);
  instanced(new THREE.SphereGeometry(0.72,9,7),lam(0xffffff),mushCap,true);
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
      colliders.push({x:q.x,z:q.z,r:0.4*s,h:1.5*s});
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
    colliders.push({x:p.x,z:p.z,r:0.62*ss,h:2.4*ss});
  }
  for(i=0;i<44;i++){
    p=scatterIn(Z.volcano,64);var ls=rand(0.3,0.9);
    lavaRocks.push({x:p.x,y:groundH(p.x,p.z)+0.3*ls,z:p.z,s:ls,
      rx:rand(0,3),ry:rand(0,3),color:0xff6a00});
    colliders.push({x:p.x,z:p.z,r:0.6*ls,h:1.0*ls});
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
    colliders.push({x:px2,z:pz2,r:0.9,h:7});
  }
  for(i=0;i<12;i++){ /* 散落的斷柱 */
    p=scatterIn(Z.ruins);var bh=rand(0.8,2.4);
    pillars.push({x:p.x,y:groundH(p.x,p.z)+bh/2,z:p.z,sx:0.9,sy:bh/4.4,sz:0.9,
      rz:Math.random()<0.4?Math.PI/2.2:0,ry:rand(0,TAU),color:0xcfc6ae});
    colliders.push({x:p.x,z:p.z,r:0.78,h:Math.max(1.1,bh)});
  }
  instanced(new THREE.CylinderGeometry(0.55,0.68,4.4,10),lam(0xffffff),pillars,true);
  instanced(new THREE.BoxGeometry(1.5,0.4,1.5),lam(0xffffff),caps,true);
  var altarY=groundH(ruinX,ruinZ);
  var altar=cyl(3.2,3.7,0.7,0xd8d2c2,ruinX,altarY+0.35,ruinZ,20);
  altar.receiveShadow=true;scene.add(altar);colliders.push({x:ruinX,z:ruinZ,r:3.45,h:1.6});
  /* 雪原冰柱群（霜雪女王王座） */
  var icePillars=[];
  for(i=0;i<8;i++){
    var ia=i/8*TAU,ix=30+Math.cos(ia)*13,iz=-202+Math.sin(ia)*13;
    var ih=rand(3,6.5);
    icePillars.push({x:ix,y:groundH(ix,iz)+ih/2,z:iz,sx:1,sy:ih/4,sz:1,
      rx:rand(-0.12,0.12),rz:rand(-0.12,0.12),color:0xbfe6fa});
    colliders.push({x:ix,z:iz,r:0.8,h:7});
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
  scene.add(statue);colliders.push({x:0,z:-9,r:1.7,h:4.6});
  window.__statueOrb=orb;
  /* 回復神像標示：名稱牌＋地面回復光圈＋光柱，一看就知道用途 */
  (function(){
    var c=document.createElement("canvas");c.width=512;c.height=128;
    var g=c.getContext("2d");
    g.textAlign="center";
    g.shadowColor="rgba(0,0,0,.85)";g.shadowBlur=8;g.shadowOffsetY=2;
    g.lineWidth=8;g.strokeStyle="rgba(0,0,0,.55)";g.font="900 52px 'PingFang TC','Microsoft JhengHei',sans-serif";
    g.strokeText("🕊️ 風之神像",256,62);g.fillStyle="#ffffff";g.fillText("🕊️ 風之神像",256,62);
    g.font="800 34px 'PingFang TC','Microsoft JhengHei',sans-serif";
    g.lineWidth=6;g.strokeText("靠近回復生命",256,106);g.fillStyle="#fde68a";g.fillText("靠近回復生命",256,106);
    var tex=new THREE.CanvasTexture(c);
    var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
    sp.scale.set(5.6,1.4,1);sp.position.set(0,groundH(0,-9)+5.6,-9);sp.renderOrder=21;
    sp.visible=false;   /* 開場畫面不露場景標籤，開始冒險後才顯示 */
    scene.add(sp);
    var gy=groundH(0,-9);
    var disc=new THREE.Mesh(new THREE.CircleGeometry(5.2,48),softDiscMat(0x2dd4bf,0.20,0));
    disc.rotation.x=-Math.PI/2;disc.position.set(0,gy+0.14,-9);disc.renderOrder=7;
    scene.add(disc);
    var ring=new THREE.Mesh(new THREE.CircleGeometry(5.2,56),softDiscMat(0x5eead4,0.85,1));
    ring.rotation.x=-Math.PI/2;ring.position.set(0,gy+0.16,-9);ring.renderOrder=8;
    scene.add(ring);
    var ring2=new THREE.Mesh(new THREE.CircleGeometry(2.72,48),softDiscMat(0xecfdf5,0.7,1));
    ring2.rotation.x=-Math.PI/2;ring2.position.set(0,gy+0.16,-9);ring2.renderOrder=8;
    scene.add(ring2);
    var pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.7,11,36,1,true),
      softPillarMat(0x99f6e4,0.34));
    pillar.position.set(0,gy+5.5,-9);pillar.renderOrder=9;
    scene.add(pillar);
    var motes=pillarMotes(0x5eead4,1.5,10.5,46);
    motes.position.set(0,gy+0.2,-9);scene.add(motes);
    window.__statueFx={disc:disc,ring:ring,ring2:ring2,pillar:pillar,motes:motes,sign:sp};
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
      colliders.push({x:pt.x+off,z:pt.z,r:0.78,h:5.2});
      if(!gate.userData.crys)gate.userData.crys=[];
      gate.userData.crys.push(cry);
    });
    var beam=box(5.4,0.55,0.9,stone,0,4.85,0);gate.add(beam);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(1.55,0.13,12,40),
      new THREE.MeshStandardMaterial({color:pt.color,emissive:pt.color,emissiveIntensity:1.1,roughness:0.3}));
    ring.position.set(0,2.45,0);gate.add(ring);
    var disc=new THREE.Mesh(new THREE.CircleGeometry(1.5,44),softDiscMat(pt.color,0.42,2));
    disc.position.set(0,2.45,0);disc.renderOrder=8;gate.add(disc);
    var pillar=new THREE.Mesh(new THREE.CylinderGeometry(1.5,2.1,13,36,1,true),
      softPillarMat(pt.color,0.32));
    pillar.position.set(0,6.5,0);pillar.renderOrder=9;gate.add(pillar);
    var motes=pillarMotes(pt.color,1.8,12.5,46);
    motes.position.set(0,0.2,0);gate.add(motes);
    var gring=new THREE.Mesh(new THREE.CircleGeometry(2.85,52),softDiscMat(pt.color,0.8,1));
    gring.rotation.x=-Math.PI/2;gring.position.set(0,0.16,0);gring.renderOrder=8;gate.add(gring);
    scene.add(gate);
    window.__portals.push({zoneId:pt.zoneId,x:pt.x,z:pt.z,gy:gy,color:pt.color,
      ring:ring,disc:disc,pillar:pillar,motes:motes,gring:gring,crys:gate.userData.crys});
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


