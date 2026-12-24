/* 《蒼嵐物語》js/fx/ribbons.js — 殘影/拖尾/弧光/衝擊環/龍捲（由 js/fx.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* 衝刺殘影（物件池重用）
   ⚠️ 卡頓元兇：主角 group 內含一盞 rimLight 方向光，舊版每次生成殘影就把整隻主角
   clone 一份，等於場景多一盞方向光；燈光數量一變，THREE 就得重編譯全部材質的
   shader。旋風斬繞圈期間每秒生成約 22 個殘影、加上衝刺殘影，等於每秒重編譯數十次，
   手機直接卡死；大招不生成殘影，所以大招不卡。
   現在殘影走池重用、建立時剝除所有燈光、隱藏微小零件減少 draw call，
   並限制同時數量與生成間隔；每次生成只把主角各節點的姿勢複製過去。 */
var ghostPool=[],ghostAlive=0,ghostLastT=-9;
function makeGhostEntry(){
  var ghost=hero.group.clone(true);
  var gm=new THREE.MeshBasicMaterial({color:0x7dd3fc,transparent:true,opacity:0.32,depthWrite:false,blending:THREE.AdditiveBlending});
  var heroNodes=[],ghostNodes=[],strip=[];
  hero.group.traverse(function(o){heroNodes.push(o);});
  ghost.traverse(function(o){
    ghostNodes.push(o);
    if(o.isLight)strip.push(o);
    if(o.isMesh){
      o.material=gm;o.castShadow=false;o.receiveShadow=false;
      /* 微小零件（鬍鬚、星飾等）在加色剪影裡看不見，隱藏省 draw call */
      var geo=o.geometry;
      if(geo&&!geo.boundingSphere)geo.computeBoundingSphere();
      if(geo&&geo.boundingSphere&&geo.boundingSphere.radius<0.055)o.visible=false;
    }
  });
  strip.forEach(function(o){if(o.parent)o.parent.remove(o);});
  return {obj:ghost,mat:gm,heroNodes:heroNodes,ghostNodes:ghostNodes};
}
function dashGhost(color){
  if(ghostAlive>=4)return;
  if(G.time-ghostLastT<0.075)return;
  ghostLastT=G.time;
  var entry=ghostPool.pop()||makeGhostEntry();
  var hn=entry.heroNodes,gn=entry.ghostNodes;
  for(var i=0;i<gn.length;i++){
    var h=hn[i],g=gn[i];
    if(!h)continue;
    g.position.copy(h.position);
    g.quaternion.copy(h.quaternion);
    g.scale.copy(h.scale);
    if(g.isMesh&&g.geometry&&g.geometry.boundingSphere&&g.geometry.boundingSphere.radius<0.055)g.visible=false;
    else g.visible=h.visible;
  }
  entry.mat.color.setHex(color||0x7dd3fc);
  entry.mat.opacity=0.32;
  fxGroundFadeMat(entry.mat,groundH(G.px,G.pz));
  ghostAlive++;
  scene.add(entry.obj);
  effects.push({obj:entry.obj,t:0,life:0.32,kind:"ghost",mat:entry.mat,entry:entry});
}


/* ===== Ribbon 拖尾：歷史位置條帶，尾端寬度/alpha 漸零 =====
   武器揮擊與構裝共用；池化、shader 羽化邊。 */
var trailPool=[],trailAlive=0,TRAIL_N=20;
function fxTrailMaterial(){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0xffffff)},uOpacity:{value:1},
      uGroundY:{value:-999}},
    vertexShader:"varying vec2 vUv;varying float vWorldY;void main(){vUv=uv;"+
      "vec4 wp=modelMatrix*vec4(position,1.0);vWorldY=wp.y;"+
      "gl_Position=projectionMatrix*viewMatrix*wp;}",
    fragmentShader:[
      "uniform vec3 uColor;uniform float uOpacity;varying vec2 vUv;",
      "uniform float uGroundY;varying float vWorldY;",
      "void main(){",
      " float tail=pow(1.0-vUv.x,1.6);",
      " float side=pow(sin(3.14159*vUv.y),1.5);",
      " vec3 col=mix(vec3(1.0),uColor,vUv.x*0.85);",
      " float gf=smoothstep(uGroundY-0.15,uGroundY+0.55,vWorldY);",
      " gl_FragColor=vec4(col,tail*side*uOpacity*0.75*gf);}"].join("\n"),
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending});
}
function startTrail(follow,color,width,life,offY){
  if(!follow||trailAlive>=6||effects.length>240)return null;
  var entry=trailPool.pop();
  if(!entry){
    var pos=new Float32Array(TRAIL_N*2*3),uv=new Float32Array(TRAIL_N*2*2),idx=[];
    for(var i=0;i<TRAIL_N;i++){
      uv.set([i/(TRAIL_N-1),0],i*4);uv.set([i/(TRAIL_N-1),1],i*4+2);
      if(i<TRAIL_N-1){var A=i*2;idx.push(A,A+1,A+2,A+1,A+3,A+2);}
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
    geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    geo.setIndex(idx);
    var mesh=new THREE.Mesh(geo,fxTrailMaterial());
    mesh.frustumCulled=false;mesh.renderOrder=15;
    var hist=[];for(var h=0;h<TRAIL_N;h++)hist.push(new THREE.Vector3());
    entry={mesh:mesh,mat:mesh.material,hist:hist};
  }
  entry.mat.uniforms.uColor.value.setHex(color);
  entry.mat.uniforms.uOpacity.value=0;
  var p0=new THREE.Vector3();follow.getWorldPosition(p0);p0.y+=offY||0;
  entry.hist.forEach(function(v){v.copy(p0);});
  scene.add(entry.mesh);trailAlive++;
  var e={obj:entry.mesh,t:0,life:life||0.5,kind:"trail",entry:entry,
    follow:follow,width:width||0.5,offY:offY||0,sampleT:0};
  effects.push(e);return e;
}
var _trailV1=new THREE.Vector3(),_trailV2=new THREE.Vector3(),_trailV3=new THREE.Vector3();
function updateTrail(e,dt,f){
  var entry=e.entry,hist=entry.hist;
  var attached=e.follow&&e.follow.parent;
  e.sampleT-=dt;
  if(attached&&e.sampleT<=0){
    e.sampleT=0.016;
    for(var i=TRAIL_N-1;i>0;i--)hist[i].copy(hist[i-1]);
    e.follow.getWorldPosition(hist[0]);hist[0].y+=e.offY;
  }
  if(!attached&&e.t<e.life-0.3)e.t=e.life-0.3;   /* 跟隨物消失→進入溶散尾聲 */
  /* 寬度依速度：快時寬、慢時窄（平滑過渡不跳變） */
  var headSpd=hist[0].distanceTo(hist[1])/0.016;
  e.spdW=lerp(e.spdW==null?1:e.spdW,clamp(0.45+headSpd*0.09,0.45,1.7),1-Math.exp(-dt*10));
  var posAttr=entry.mesh.geometry.attributes.position;
  for(var j=0;j<TRAIL_N;j++){
    var cur=hist[j],nxt=hist[Math.min(TRAIL_N-1,j+1)];
    _trailV1.subVectors(cur,nxt);                       /* 運動方向 */
    _trailV2.subVectors(camera.position,cur).normalize();
    _trailV3.crossVectors(_trailV1,_trailV2);
    var len=_trailV3.length();
    if(len<0.0001)_trailV3.set(0,1,0);else _trailV3.divideScalar(len);
    var w=e.width*e.spdW*Math.pow(1-j/(TRAIL_N-1),0.8)*0.5;
    /* 尾端波浪擺動：越靠尾端擺幅越大，消滅剛性條帶感 */
    var wave=Math.sin(j*0.85-e.t*24)*0.09*Math.pow(j/(TRAIL_N-1),1.6);
    posAttr.setXYZ(j*2,cur.x+_trailV3.x*(w+wave),cur.y+_trailV3.y*(w+wave),cur.z+_trailV3.z*(w+wave));
    posAttr.setXYZ(j*2+1,cur.x-_trailV3.x*(w-wave),cur.y-_trailV3.y*(w-wave),cur.z-_trailV3.z*(w-wave));
  }
  posAttr.needsUpdate=true;
  entry.mat.uniforms.uGroundY.value=groundH(hist[0].x,hist[0].z);
  entry.mat.uniforms.uOpacity.value=fxEnvelope(f,0.1,0.6);
}
/* ===== 弧光／衝擊環 shader：漸層羽化＋掃掠顯現＋噪聲溶散 ===== */
function fxArcGeometry(r0,r1,a0,a1){
  var segA=44,segR=6,pos=[],uv=[],idx=[];
  for(var j=0;j<=segR;j++)for(var i=0;i<=segA;i++){
    var u=i/segA,v=j/segR,a=a0+(a1-a0)*u,r=r0+(r1-r0)*v;
    pos.push(Math.cos(a)*r,Math.sin(a)*r,0);uv.push(u,v);
  }
  for(var j2=0;j2<segR;j2++)for(var i2=0;i2<segA;i2++){
    var A=j2*(segA+1)+i2,B=A+1,C=A+segA+1,D=C+1;
    idx.push(A,C,B,B,C,D);
  }
  var g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);return g;
}
function fxArcMaterial(core){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0xffffff)},uOpacity:{value:1},
      uProgress:{value:0},uSeed:{value:Math.random()*10},uCore:{value:core?1:0},
      uNoise:{value:FX_TEX.noise},uGroundY:{value:-999},uTime:{value:0}},
    vertexShader:"uniform float uProgress;uniform float uTime;varying vec2 vUv;varying float vWorldY;"+
      "void main(){vUv=uv;vec3 p=position;"+
      /* 弧面輕微扭曲：依 uv 與進度彎折，不是剛性平面旋轉 */
      "p.z+=sin(uv.x*3.14159)*(uv.y-0.5)*0.55*(0.4+uProgress);"+
      /* 時間噪聲扭曲輪廓：弧面隨時間呼吸形變，非剛性平面 */
      "p.z+=sin(uv.x*12.0-uTime*22.0+uv.y*5.0)*0.09*sin(uv.x*3.14159);"+
      "p.xy*=1.0+0.05*sin(uTime*17.0+uv.x*9.0)*(uv.y-0.5);"+
      "p.xy*=1.0+0.06*sin(uv.x*6.2831+uProgress*4.0);"+
      "vec4 wp=modelMatrix*vec4(p,1.0);vWorldY=wp.y;"+
      "gl_Position=projectionMatrix*viewMatrix*wp;}",
    fragmentShader:[
      "uniform vec3 uColor;uniform float uOpacity,uProgress,uSeed,uCore,uGroundY;",
      "uniform sampler2D uNoise;varying vec2 vUv;varying float vWorldY;",
      "void main(){",
      " float radial=pow(sin(3.14159*vUv.y),1.7);",               /* 徑向羽化 */
      " float head=uProgress*1.5;",
      " float reveal=1.0-smoothstep(head-0.3,head,vUv.x);",        /* 掃掠顯現 */
      " float n=texture2D(uNoise,vUv*vec2(3.0,1.6)+uSeed).r;",
      " float tail=(uProgress-0.32)*1.55;",
      " float keep=smoothstep(tail-0.16-n*0.22,tail+0.08,vUv.x);", /* 尾端噪聲溶散 */
      " float ends=smoothstep(0.0,0.1,vUv.x)*(1.0-smoothstep(0.9,1.0,vUv.x));",
      " float core=pow(sin(3.14159*vUv.y),3.0);",
      " vec3 col=mix(uColor,vec3(1.0),core*(0.3+0.65*uCore));",    /* 白熱核心→元素色 */
      " col*=1.0-0.35*uProgress;",                                  /* 末段轉深 */
      " float gf=smoothstep(uGroundY-0.15,uGroundY+0.55,vWorldY);",
      " float a=radial*reveal*keep*ends*uOpacity*(0.5+0.5*core)*gf;",
      " gl_FragColor=vec4(col,a);}"].join("\n"),
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending});
}
/* 衝擊環 shader：環帶擴散時變薄、徑向羽化、噪聲溶散＋微弱盤面光暈 */
var fxPlaneGeo=null;
function fxRingMaterial(){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0xffffff)},uOpacity:{value:1},
      uProgress:{value:0},uSeed:{value:Math.random()*10},uNoise:{value:FX_TEX.noise},
      uHeight:{value:fxHeightTex()},uConform:{value:0},uLift:{value:0.16},
      uGroundY:{value:-999},uTime:{value:0}},
    vertexShader:"varying vec2 vUv;"+FX_CONFORM_VERT+
      "void main(){vUv=uv;"+
      "gl_Position=projectionMatrix*viewMatrix*fxWorldPos(position);}",
    fragmentShader:[
      "uniform vec3 uColor;uniform float uOpacity,uProgress,uSeed,uTime;",
      "uniform sampler2D uNoise;varying vec2 vUv;",
      "uniform float uGroundY;varying float vWorldY;",
      "void main(){",
      " vec2 c=vUv-0.5;float r=length(c)*2.0;",
      " float e=1.0-pow(1.0-uProgress,3.0);",                      /* easeOutCubic 擴散 */
      " float center=mix(0.12,0.9,e);",
      " float width=mix(0.4,0.08,uProgress);",                      /* 環寬變薄 */
      " float band=exp(-pow((r*wob-center)/width,2.0));",
      " float ang=atan(c.y,c.x);",
      " float n=texture2D(uNoise,vUv*3.0+uSeed+vec2(uTime*0.06,-uTime*0.045)).r;",
      " float wob=1.0+0.07*sin(ang*7.0+uTime*9.0+uSeed);", /* 環邊界波動形變 */
      " float dissolve=smoothstep(0.15,0.75,n+(1.0-uProgress)*0.85);",
      " float disc=pow(max(0.0,1.0-r),2.2)*0.16*(1.0-uProgress);", /* 盤面柔光 */
      " float edge=1.0-smoothstep(0.82,1.0,r);",                   /* 外圈羽化歸零 */
      " vec3 col=mix(uColor,vec3(1.0),band*0.55);",
      " float gf=smoothstep(uGroundY-0.15,uGroundY+0.55,vWorldY);",
      " float a=(band*0.9+disc)*edge*dissolve*uOpacity*gf;",
      " gl_FragColor=vec4(col,a);}"].join("\n"),
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
}
function fxRingMesh(){
  if(!fxPlaneGeo)fxPlaneGeo=new THREE.PlaneGeometry(2,2,28,28);
  var m=new THREE.Mesh(fxPlaneGeo,fxRingMaterial());
  m.renderOrder=14;return m;
}
/* 柔光盤面 shader：徑向羽化＋噪聲溶散＋高度圖貼合（法陣下墊/焦痕共用） */
function fxDiscMaterial(){
  return new THREE.ShaderMaterial({
    uniforms:{uColor:{value:new THREE.Color(0xffffff)},uOpacity:{value:0},
      uSeed:{value:Math.random()*10},uNoise:{value:FX_TEX.noise},
      uHeight:{value:fxHeightTex()},uConform:{value:1},uLift:{value:0.14},
      uGroundY:{value:-999},uTime:{value:0}},
    vertexShader:"varying vec2 vUv;"+FX_CONFORM_VERT+
      "void main(){vUv=uv;"+
      "gl_Position=projectionMatrix*viewMatrix*fxWorldPos(position);}",
    fragmentShader:[
      "uniform vec3 uColor;uniform float uOpacity,uSeed,uTime;",
      "uniform sampler2D uNoise;varying vec2 vUv;",
      "uniform float uGroundY;varying float vWorldY;",
      "void main(){",
      " vec2 c=vUv-0.5;float r=length(c)*2.0;",
      " float disc=pow(max(0.0,1.0-r),1.8);",
      /* 圖案流動：噪聲 uv 隨時間捲動，殘留不靜止 */
      " float n=texture2D(uNoise,vUv*2.6+uSeed+vec2(uTime*0.035,uTime*0.02)).r;",
      " float dissolve=smoothstep(0.05,0.8,n+disc*0.75);",
      " float gf=smoothstep(uGroundY-0.15,uGroundY+0.55,vWorldY);",
      " vec3 col=mix(uColor,vec3(1.0),disc*0.35);",
      " gl_FragColor=vec4(col,disc*dissolve*uOpacity*gf);}"].join("\n"),
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1});
}
var ringPool=[];
function ringFx(pos,color,maxR,life,y){
  var entry=ringPool.pop();
  if(!entry){var m0=fxRingMesh();entry={mesh:m0,mat:m0.material};}
  entry.mat.uniforms.uColor.value.setHex(color);
  entry.mat.uniforms.uProgress.value=0;
  entry.mat.uniforms.uOpacity.value=0.9;
  entry.mat.uniforms.uSeed.value=Math.random()*10;
  entry.mesh.rotation.set(-Math.PI/2,0,rand(0,TAU));
  var rgy=groundH(pos.x,pos.z),ry=(y!=null?y:rgy+0.14);
  entry.mesh.position.set(pos.x,ry,pos.z);
  entry.mat.uniforms.uConform.value=(ry<rgy+0.7)?1:0;
  entry.mat.uniforms.uLift.value=Math.max(0.1,ry-rgy);
  entry.mat.uniforms.uGroundY.value=(ry<rgy+0.7)?-999:rgy;
  entry.mesh.scale.setScalar(maxR||2);
  scene.add(entry.mesh);
  effects.push({obj:entry.mesh,t:0,life:life||0.55,kind:"ring",maxR:maxR,entry:entry});
}
/* 雙層弧光（池化）：shader 漸層弧——徑向/弧向羽化、白熱核心→元素色→透明、
   掃掠顯現＋尾端噪聲溶散，不再是整片均勻淡入淡出的貼圖 */
var slashPool=[],slashOuterGeo=null,slashInnerGeo=null;
function slashArc(pos,angle,color,scale,tilt,dir,life,sy,sx){
  var entry=slashPool.pop();
  if(!entry){
    if(!slashOuterGeo){
      slashOuterGeo=fxArcGeometry(0.8,2.35,-0.78,0.96);
      slashInnerGeo=fxArcGeometry(1.35,2.05,-0.62,0.8);
    }
    var g=new THREE.Group();
    var outer=new THREE.Mesh(slashOuterGeo,fxArcMaterial(false));
    var inner=new THREE.Mesh(slashInnerGeo,fxArcMaterial(true));
    outer.renderOrder=15;inner.renderOrder=16;
    outer.frustumCulled=inner.frustumCulled=false;
    g.add(outer);g.add(inner);
    entry={group:g,outerMat:outer.material,innerMat:inner.material};
  }
  [entry.outerMat,entry.innerMat].forEach(function(m){
    m.uniforms.uColor.value.setHex(color);
    m.uniforms.uProgress.value=0;
    m.uniforms.uSeed.value=Math.random()*10;
    m.uniforms.uGroundY.value=groundH(pos.x,pos.z);
  });
  entry.outerMat.uniforms.uOpacity.value=0.75;
  entry.innerMat.uniforms.uOpacity.value=0.95;
  entry.group.position.copy(pos);entry.group.position.y+=1.15;
  entry.group.rotation.set(0,-angle+Math.PI/2,tilt==null?0.5:tilt);
  entry.group.scale.set((scale||1)*(sx||1),(scale||1)*(sy||1),scale||1);
  scene.add(entry.group);
  effects.push({obj:entry.group,t:0,life:life||0.2,kind:"slash2",entry:entry,
    spin:rand(6,9)*(dir||1),baseScale:scale||1,baseSY:sy||1,baseSX:sx||1});
  /* 武器 ribbon 拖尾：跟隨持劍手，運動殘影連續而非瞬移貼圖 */
  if(typeof hero!=="undefined"&&hero.weaponR)
    startTrail(hero.weaponR,color,0.55,(life||0.2)+0.28,0.4);
}
/* 龍捲幾何快取：旋風斬每次施放都重建 10 個 torus／cylinder 並上傳 GPU，
   連放時造成頓挫；幾何形狀固定，改共用快取（disposeObj 會跳過 sharedGeo）。 */
var tornadoGeoCache={};
function tornadoGeo(key,make){
  if(!tornadoGeoCache[key])tornadoGeoCache[key]=make();
  return tornadoGeoCache[key];
}
function tornadoFx(pos,big,elem,life){
  var cols=PILLAR_COLORS[elem]||PILLAR_COLORS.wind;
  var g=new THREE.Group();
  var layers=big?8:5;
  for(var i=0;i<layers;i++){
    var r=(0.7+i*0.55)*(big?1.45:1);
    var ring=new THREE.Mesh(tornadoGeo((big?"b":"s")+"r"+i,function(){
        return new THREE.TorusGeometry(r,big?0.13:0.07,8,34);}),
      new THREE.MeshBasicMaterial({color:i%2?cols[0]:cols[1],transparent:true,opacity:big?0.62:0.4,depthWrite:false,blending:THREE.AdditiveBlending}));
    ring.userData.sharedGeo=true;
    ring.rotation.x=Math.PI/2;ring.position.y=0.45+i*(big?0.92:0.85);g.add(ring);
  }
  var core=new THREE.Mesh(tornadoGeo(big?"bcore":"score",function(){
      return new THREE.CylinderGeometry(big?4.1:2.6,big?1.1:0.7,big?7.4:4.6,20,1,true);}),
    new THREE.MeshBasicMaterial({map:FX_TEX.column,color:cols[1],transparent:true,opacity:big?0.2:0.14,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  core.userData.sharedGeo=true;
  core.position.y=big?3.7:2.3;g.add(core);
  if(big){
    var core2=new THREE.Mesh(tornadoGeo("bcore2",function(){
        return new THREE.CylinderGeometry(2.2,0.55,7.4,16,1,true);}),
      new THREE.MeshBasicMaterial({map:FX_TEX.column,color:0xffffff,transparent:true,opacity:0.2,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
    core2.userData.sharedGeo=true;
    core2.position.y=3.7;g.add(core2);
  }
  g.position.set(pos.x,groundH(pos.x,pos.z),pos.z);
  g.traverse(function(n){if(n.material)fxGroundFadeMat(n.material,groundH(pos.x,pos.z));});
  scene.add(g);
  effects.push({obj:g,t:0,life:life||(big?1.65:1.5),kind:"tornado"});
  return g;
}
