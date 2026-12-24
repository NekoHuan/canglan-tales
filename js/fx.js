/* 《蒼嵐物語》js/fx.js — 特效層：柔邊 shader、複合時間軸、粒子/拖尾/法陣/地面殘留/元素附著。
   依賴：core、data(ELEM_FX)、bus。對外：FX API（檔尾）＋ hitFx/castFx/finaleFx/swingFx。
   改特效只改本檔與 config.js CFG.fx；不要在 combat 裡寫特效細節。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 特效 ================= */
var effects=[];
function softTexture(){
  var c=document.createElement("canvas");c.width=c.height=64;
  var g=c.getContext("2d"),gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(0.25,"rgba(255,255,255,.85)");
  gr.addColorStop(0.55,"rgba(255,255,255,.38)");gr.addColorStop(0.82,"rgba(255,255,255,.1)");
  gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gr;g.fillRect(0,0,64,64);
  return new THREE.CanvasTexture(c);
}
var SOFT=softTexture();

/* ===== 柔邊融合層 =====
   消滅硬邊與均勻淡入淡出：所有攻擊特效改用程序化羽化貼圖
   （alpha 在邊緣平滑歸零）、shader 漸層＋噪聲溶散、非線性運動曲線，
   讓特效「長」在場景裡而不是貼上去。貼圖全域共用一份，不重複建立。 */
function fxCanvasTex(size,draw){
  var c=document.createElement("canvas");c.width=c.height=size;
  draw(c.getContext("2d"),size);
  var t=new THREE.CanvasTexture(c);return t;
}
function fxRadialStops(g,x,y,r,stops){
  var gr=g.createRadialGradient(x,y,0,x,y,r);
  stops.forEach(function(s){gr.addColorStop(s[0],"rgba(255,255,255,"+s[1]+")");});
  g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
}
var FX_TEX={
  /* 柔光點：多段衰減，邊緣完全歸零 */
  glow:fxCanvasTex(128,function(g,S){
    fxRadialStops(g,S/2,S/2,S/2,[[0,1],[0.22,0.82],[0.48,0.36],[0.78,0.09],[1,0]]);
  }),
  /* 拉長光痕：水平橢圓衰減，兩端尖細羽化 */
  streak:fxCanvasTex(128,function(g,S){
    g.save();g.translate(S/2,S/2);g.scale(1,0.22);
    fxRadialStops(g,0,0,S/2,[[0,1],[0.3,0.7],[0.65,0.25],[1,0]]);
    g.restore();
  }),
  /* 星芒：柔光點＋十字光束（漸層筆觸，端點羽化） */
  star:fxCanvasTex(128,function(g,S){
    fxRadialStops(g,S/2,S/2,S*0.3,[[0,1],[0.5,0.4],[1,0]]);
    [[1,0],[0,1]].forEach(function(d){
      var gr=g.createLinearGradient(S/2-d[0]*S/2,S/2-d[1]*S/2,S/2+d[0]*S/2,S/2+d[1]*S/2);
      gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(0.5,"rgba(255,255,255,.95)");
      gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;
      if(d[0])g.fillRect(0,S/2-2.2,S,4.4);else g.fillRect(S/2-2.2,0,4.4,S);
    });
  }),
  /* 煙霧團：多個偏移柔團疊出不規則邊緣 */
  smoke:fxCanvasTex(128,function(g,S){
    [[0.5,0.52,0.42,0.55],[0.36,0.42,0.3,0.4],[0.64,0.4,0.32,0.42],
     [0.42,0.64,0.3,0.38],[0.62,0.62,0.28,0.36]].forEach(function(b){
      fxRadialStops(g,b[0]*S,b[1]*S,b[2]*S,[[0,b[3]],[0.6,b[3]*0.45],[1,0]]);
    });
  }),
  /* 葉片：尖橢圓＋中脈，邊緣羽化 */
  leaf:fxCanvasTex(128,function(g,S){
    g.save();g.translate(S/2,S/2);g.rotate(-0.6);
    var gr=g.createRadialGradient(0,0,2,0,0,S*0.48);
    gr.addColorStop(0,"rgba(255,255,255,.95)");gr.addColorStop(0.7,"rgba(255,255,255,.55)");
    gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;
    g.beginPath();g.moveTo(0,-S*0.48);
    g.quadraticCurveTo(S*0.3,-S*0.05,0,S*0.48);
    g.quadraticCurveTo(-S*0.3,-S*0.05,0,-S*0.48);g.fill();
    g.restore();
  }),
  /* 冰晶：菱形刻面＋柔光暈 */
  crystal:fxCanvasTex(128,function(g,S){
    fxRadialStops(g,S/2,S/2,S*0.46,[[0,0.35],[0.6,0.14],[1,0]]);
    var gr=g.createLinearGradient(0,0,0,S);
    gr.addColorStop(0,"rgba(255,255,255,.95)");gr.addColorStop(0.55,"rgba(255,255,255,.6)");
    gr.addColorStop(1,"rgba(255,255,255,.15)");g.fillStyle=gr;
    g.beginPath();g.moveTo(S/2,S*0.04);g.lineTo(S*0.72,S*0.42);g.lineTo(S/2,S*0.96);
    g.lineTo(S*0.28,S*0.42);g.closePath();g.fill();
  }),
  /* 水滴：圓潤高光水珠，邊緣羽化 */
  drop:fxCanvasTex(128,function(g,S){
    fxRadialStops(g,S/2,S*0.56,S*0.4,[[0,0.9],[0.55,0.45],[0.85,0.12],[1,0]]);
    fxRadialStops(g,S*0.4,S*0.42,S*0.14,[[0,0.95],[1,0]]);
  }),
  /* 柱體漸層：上下左右四邊羽化（火柱／火牆／龍捲核心用） */
  column:fxCanvasTex(128,function(g,S){
    var img=g.createImageData(S,S);
    for(var y=0;y<S;y++)for(var x=0;x<S;x++){
      var fx=Math.sin(x/S*Math.PI),fy=Math.sin(y/S*Math.PI);
      var a=Math.pow(fx,1.4)*Math.pow(fy,0.8);
      var i=(y*S+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=255;
      img.data[i+3]=Math.round(255*a);
    }
    g.putImageData(img,0,0);
  }),
  /* 噪聲：溶散侵蝕用（平滑斑塊，非白噪聲） */
  noise:fxCanvasTex(128,function(g,S){
    g.fillStyle="#808080";g.fillRect(0,0,S,S);
    for(var i=0;i<260;i++){
      var x=Math.random()*S,y=Math.random()*S,r=4+Math.random()*20;
      var v=Math.random()<0.5?255:0;
      var gr=g.createRadialGradient(x,y,0,x,y,r);
      gr.addColorStop(0,"rgba("+v+","+v+","+v+",.16)");
      gr.addColorStop(1,"rgba("+v+","+v+","+v+",0)");
      g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);
    }
  })
};
FX_TEX.noise.wrapS=FX_TEX.noise.wrapT=THREE.RepeatWrapping;
var FX_TEX_LIST=Object.keys(FX_TEX).map(function(k){return FX_TEX[k];});
/* 運動曲線：爆發初速快、末段緩收，取代線性淡入淡出 */
function fxEaseOutCubic(f){return 1-Math.pow(1-f,3);}
function fxEaseOutQuart(f){return 1-Math.pow(1-f,4);}
function fxEaseOutBack(f){var c=1.70158;f-=1;return 1+(c+1)*f*f*f+c*f*f;}
function fxSmooth(a,b,x){var t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);}
/* 生命包絡：快速浮現（smoothstep）→ 緩慢溶散，兩端斜率皆趨近 0，無硬切 */
function fxEnvelope(f,inF,outStart){
  return fxSmooth(0,inF==null?0.14:inF,f)*(1-fxSmooth(outStart==null?0.55:outStart,1,f));
}
/* 出生 overshoot 長大、死亡縮小：scale 曲線 */
function fxScaleCurve(f){
  var born=fxEaseOutBack(Math.min(1,f*3.2));
  var die=1-0.55*fxSmooth(0.62,1,f);
  return Math.max(0.001,born*die);
}
/* 顏色生命漸變：白熱核心 → 元素色 → 深色餘燼 */
var _fxColTmp=new THREE.Color();
function fxColorRamp(mat,colHot,colMain,f){
  if(f<0.3)mat.color.copy(colHot).lerp(colMain,fxSmooth(0,0.3,f));
  else mat.color.copy(colMain).multiplyScalar(1-0.45*fxSmooth(0.55,1,f));
}

/* ===== 地面硬切修復：worldY 羽化 + 高度圖貼合 =====
   特效幾何與起伏地形相交處，depth test 會切出一條硬線。
   解法：(1) 立體特效 fragment 依世界 y 在地面附近 alpha 羽化溶掉；
   (2) 貼地平面特效（環/法陣/焦痕）vertex 依高度圖貼合地形起伏，
   不再被斜坡穿出。depthTest 維持 true、depthWrite=false 不變。 */
var FX_HEIGHT_TEX=null;
function fxHeightTex(){
  if(FX_HEIGHT_TEX)return FX_HEIGHT_TEX;
  var N=256,data=new Uint16Array(N*N);
  for(var j=0;j<N;j++)for(var i=0;i<N;i++){
    var x=(i/(N-1)-0.5)*680,z=(j/(N-1)-0.5)*680;
    data[j*N+i]=THREE.DataUtils.toHalfFloat(groundH(x,z));
  }
  FX_HEIGHT_TEX=new THREE.DataTexture(data,N,N,THREE.RedFormat,THREE.HalfFloatType);
  FX_HEIGHT_TEX.minFilter=FX_HEIGHT_TEX.magFilter=THREE.LinearFilter;
  FX_HEIGHT_TEX.needsUpdate=true;
  return FX_HEIGHT_TEX;
}
fxHeightTex();   /* 載入時預建，避免首次命中才建圖卡頓 */
/* GLSL：貼合地形 + worldY varying（供 fragment 羽化） */
var FX_CONFORM_VERT=
  "uniform sampler2D uHeight;uniform float uConform;uniform float uLift;"+
  "varying float vWorldY;"+
  "vec4 fxWorldPos(vec3 p){vec4 wp=modelMatrix*vec4(p,1.0);"+
  " if(uConform>0.5){float h=texture2D(uHeight,wp.xz/680.0+0.5).r;"+
  "  wp.y=h+uLift;}"+
  " vWorldY=wp.y;return wp;}";
var FX_GROUND_FADE_FRAG=
  "uniform float uGroundY;varying float vWorldY;"+
  "float fxGroundFade(){return smoothstep(uGroundY-0.15,uGroundY+0.55,vWorldY);}";
/* 給 MeshBasic/Line/Standard 等內建材質注入 worldY 地面羽化 */
function fxGroundFadeMat(mat,gy){
  if(!mat)return mat;
  if(mat.userData.uFxGY){mat.userData.uFxGY.value=gy;return mat;}
  var uni={value:gy==null?0:gy};
  mat.userData.uFxGY=uni;
  var prevCompile=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(sh){
    if(prevCompile)prevCompile(sh);   /* 串接既有注入（如 fresnel 亮邊），不互相覆蓋 */
    sh.uniforms.uFxGY=uni;
    sh.vertexShader="varying float vFxWY;\n"+sh.vertexShader.replace(
      "#include <project_vertex>",
      "#include <project_vertex>\n vFxWY=(modelMatrix*vec4(transformed,1.0)).y;");
    sh.fragmentShader="uniform float uFxGY;varying float vFxWY;\n"+sh.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n diffuseColor.a*=smoothstep(uFxGY-0.15,uFxGY+0.55,vFxWY);");
  };
  mat.customProgramCacheKey=function(){
    return "fxGroundFade+"+(prevKey?prevKey.call(mat):"");};
  mat.needsUpdate=true;
  return mat;
}
function fxSetGroundY(mat,gy){if(mat&&mat.userData.uFxGY)mat.userData.uFxGY.value=gy;}
/* JS 版地面衰減（Sprite/Points 無法改 fragment 時用） */
function fxGroundAlphaJS(y,gy,rad){
  var t=(y-gy)/Math.max(0.2,(rad||0.4)+0.35);
  t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);
}
function fxEaseInOut(f){return f<0.5?2*f*f:1-Math.pow(-2*f+2,2)/2;}

/* 特效回收：以前特效只從場景移除、不釋放 GPU 資源，戰鬥越久越卡；
   現在粒子走物件池重用，其餘特效結束時確實 dispose。 */
function disposeObj(o){
  if(!o)return;
  o.traverse(function(n){
    if(n.geometry&&!n.userData.sharedGeo)n.geometry.dispose();
    if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(function(m){
      if(m.map&&m.map!==SOFT&&FX_TEX_LIST.indexOf(m.map)<0)m.map.dispose();
      m.dispose();
    });
  });
}
/* ===== 大招／終結構裝回收 =====
   鳳凰、冰晶、巨泡、隕石、結界、聖環等構裝一律經 fadeConstruct
   淡出後移除＋dispose；同時登記看門狗到期時間，就算演出被打斷
   （大招打斷終結段、死亡、重置、連放下一發）沒走到正常回收，
   到期也會被 updateEffects 掃掉，絕不留在地上。 */
var constructWatch=[];
function registerConstruct(obj,ttl){
  if(!obj)return;
  obj.userData.constructExpire=(typeof G!=="undefined"?G.time:0)+Math.max(0.3,ttl||3);
  if(constructWatch.indexOf(obj)<0)constructWatch.push(obj);
}
function fadeConstruct(obj,life){
  if(!obj)return;
  var wi=constructWatch.indexOf(obj);
  if(wi>=0)constructWatch.splice(wi,1);
  if(obj.userData.fading)return;
  obj.userData.fading=true;
  if(obj.parent!==scene){disposeObj(obj);return;}
  var mats=[];
  obj.traverse(function(n){
    if(n.material)(Array.isArray(n.material)?n.material:[n.material]).forEach(function(m){
      if(mats.indexOf(m)<0){m.transparent=true;mats.push(m);}
    });
  });
  effects.push({obj:obj,t:0,life:life||0.38,kind:"fadeObj",
    mats:mats.map(function(m){return {m:m,o:m.opacity==null?1:m.opacity};}),
    baseScale:obj.scale.x});
}
function sweepConstructs(){
  var now=typeof G!=="undefined"?G.time:0;
  for(var i=constructWatch.length-1;i>=0;i--){
    var o=constructWatch[i];
    if(o.parent!==scene||o.userData.fading){constructWatch.splice(i,1);continue;}
    if(now>=(o.userData.constructExpire||0))fadeConstruct(o,0.45);
  }
}
var BURST_MAX=128,burstPool=[];
function burst(pos,color,count,speed,life,size,up,grav,additive){
  count=Math.max(1,Math.min(BURST_MAX,count|0));
  var pts=burstPool.pop();
  if(!pts){
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.BufferAttribute(new Float32Array(BURST_MAX*3),3));
    pts=new THREE.Points(geo,new THREE.PointsMaterial({map:SOFT,transparent:true,depthWrite:false}));
    pts.frustumCulled=false;
    pts.userData.vel=[];
    for(var k=0;k<BURST_MAX;k++)pts.userData.vel.push(new THREE.Vector3());
  }
  var p=pts.geometry.attributes.position,vel=pts.userData.vel;
  for(var i=0;i<count;i++){
    p.setXYZ(i,pos.x,pos.y,pos.z);
    var a=rand(0,TAU),sp=rand(0.25,1.4)*speed;   /* 速度差異 ±40%+ */
    vel[i].set(Math.cos(a)*sp,rand(0.15,1.4)*(up||3),Math.sin(a)*sp);
  }
  if(!pts.userData.phase){pts.userData.phase=[];
    for(var pk=0;pk<BURST_MAX;pk++)pts.userData.phase.push(rand(0,TAU));}
  pts.geometry.setDrawRange(0,count);
  p.needsUpdate=true;
  pts.material.color.setHex(color);
  pts.material.size=size||0.32;
  pts.material.opacity=0.95;
  pts.material.blending=additive?THREE.AdditiveBlending:THREE.NormalBlending;
  pts.renderOrder=15;
  scene.add(pts);
  var stagger=rand(0,0.05);
  effects.push({obj:pts,vel:vel,count:count,t:-stagger,life:(life||0.6)+stagger,
    kind:"points",grav:grav==null?7:grav,baseSize:(size||0.32)*rand(0.75,1.3)});
  return pts;
}
/* 火焰粒子：向上竄升、加色混合 */
function fireBurst(pos,count,speed,life,size,up){
  burst(pos,0xff7b1c,Math.ceil(count*0.55),speed,life,size,up,-3.2,true);
  burst(pos,0xffd166,Math.ceil(count*0.45),speed*0.7,life*0.8,size*0.75,up*1.15,-4,true);
}
/* 風粒子：青白雙色、加色混合 */
function windBurst(pos,count,speed,life,size,up){
  burst(pos,0x2dd4bf,Math.ceil(count*0.55),speed,life,size,up,-2.4,true);
  burst(pos,0xecfdf5,Math.ceil(count*0.45),speed*0.75,life*0.85,size*0.7,up*1.1,-3,true);
}
/* 屬性粒子：依武器屬性切換顏色與上升感 */
function elemBurst(pos,elem,count,speed,life,size,up){
  if(elem==="fire")fireBurst(pos,count,speed,life,size,up);
  else if(elem==="wind")windBurst(pos,count,speed,life,size,up);
  else if(elem==="fusion"){fireBurst(pos,Math.ceil(count/2),speed,life,size,up);windBurst(pos,Math.ceil(count/2),speed,life,size,up);}
  else if(elem==="ice"){
    burst(pos,0x7dd3fc,Math.ceil(count*0.6),speed,life,size,up,-1.5,true);
    burst(pos,0xf0f9ff,Math.ceil(count*0.4),speed*0.7,life*0.85,size*0.8,up*0.8,-2.5,true);
  }else if(elem==="thunder"){
    burst(pos,0xfacc15,Math.ceil(count*0.6),speed*1.15,life*0.7,size,up,2,true);
    burst(pos,0xa78bfa,Math.ceil(count*0.4),speed*0.8,life*0.8,size*0.85,up*0.9,1,true);
  }else if(elem==="light"){
    burst(pos,0xfde68a,Math.ceil(count*0.6),speed,life,size,up,-2.8,true);
    burst(pos,0xfffbeb,Math.ceil(count*0.4),speed*0.65,life*0.9,size*0.8,up*1.15,-3.4,true);
  }else if(elem==="water"){
    burst(pos,0x3b82f6,Math.ceil(count*0.6),speed,life,size,up,-3.6,true);
    burst(pos,0xbfdbfe,Math.ceil(count*0.4),speed*0.65,life*0.9,size*0.85,up*1.2,-4.2,true);
  }else if(elem==="grass"){
    burst(pos,0x22c55e,Math.ceil(count*0.6),speed,life,size,up,-1.2,true);
    burst(pos,0xbbf7d0,Math.ceil(count*0.4),speed*0.7,life*0.9,size*0.8,up*0.9,-2,true);
  }else if(elem==="rock"){
    burst(pos,0xb45309,Math.ceil(count*0.55),speed,life,size,up,6,false);
    burst(pos,0xd6c7a8,Math.ceil(count*0.45),speed*0.7,life*0.85,size*0.9,up*0.8,5,false);
  }else burst(pos,0xffffff,count,speed,life,size,up);
}
/* 連鎖閃電：鋸齒折線，短暫閃現 */
function lightningFx(from,to,color){
  var pts=[],seg=7;
  for(var i=0;i<=seg;i++){
    var f=i/seg;
    var px=lerp(from.x,to.x,f),py=lerp(from.y,to.y,f),pz=lerp(from.z,to.z,f);
    if(i>0&&i<seg){px+=rand(-0.32,0.32);py+=rand(-0.22,0.22);pz+=rand(-0.32,0.32);}
    pts.push(new THREE.Vector3(px,py,pz));
  }
  var geo=new THREE.BufferGeometry().setFromPoints(pts);
  var line=new THREE.Line(geo,new THREE.LineBasicMaterial({
    color:color||0xfde047,transparent:true,opacity:0.95,depthWrite:false,
    blending:THREE.AdditiveBlending}));
  fxGroundFadeMat(line.material,groundH(to.x,to.z));
  line.renderOrder=16;scene.add(line);
  var line2=new THREE.Line(geo,new THREE.LineBasicMaterial({
    color:0xffffff,transparent:true,opacity:0.7,depthWrite:false,
    blending:THREE.AdditiveBlending}));
  fxGroundFadeMat(line2.material,groundH(to.x,to.z));
  line2.scale.setScalar(1.001);line2.renderOrder=16;scene.add(line2);
  effects.push({obj:line,t:0,life:0.2,kind:"bolt"});
  effects.push({obj:line2,t:0,life:0.2,kind:"bolt"});
  elemBurst(to,"thunder",10,2,0.35,0.34,2.2);
}
/* 風刃：月牙形劍氣，朝前方飛旋（顏色隨武器屬性） */
function windBlade(x,y,z,angle,speed,scale,color,elem){
  if(!windBladeGeo)windBladeGeo=fxArcGeometry(0.55,1.5,-1.5,1.5);
  var mat=fxArcMaterial(true);
  mat.uniforms.uColor.value.setHex(color||0x5eead4);
  mat.uniforms.uOpacity.value=0.95;
  mat.uniforms.uGroundY.value=groundH(x,z);
  var m=new THREE.Mesh(windBladeGeo,mat);
  m.position.set(x,y,z);
  m.rotation.y=-angle+Math.PI/2;
  m.scale.set(scale,scale*1.25,scale);
  m.renderOrder=15;m.frustumCulled=false;
  scene.add(m);
  effects.push({obj:m,t:0,life:0.62,kind:"windblade",elem:elem||"wind",mat:mat,
    vel:new THREE.Vector3(Math.sin(angle)*speed,0.6,Math.cos(angle)*speed),spin:rand(10,15)});
}
var windBladeGeo=null;
/* 上升擴散的風環 */
function windRing(pos,maxR,life,rise,color){
  var m=fxRingMesh();
  m.material.uniforms.uColor.value.setHex(color||0x99f6e4);
  m.material.uniforms.uOpacity.value=0.9;
  m.material.uniforms.uConform.value=0;
  m.material.uniforms.uGroundY.value=groundH(pos.x,pos.z);
  m.rotation.x=-Math.PI/2;
  m.position.copy(pos);
  m.scale.setScalar(maxR||2);
  scene.add(m);
  effects.push({obj:m,t:0,life:life||0.7,kind:"windring",maxR:maxR,rise:rise||2.6,mat:m.material});
}
/* ===== 元素地面爆發（取代舊 elemPillar 通用錐頂柱）=====
   舊版所有元素共用「圓柱＋錐形尖頂」從地面刺出，僵硬又重複。
   現在依元素分派專屬形態，只有岩/冰保留地面刺出（且改不規則晶簇）：
   風=水平旋風刃環＋羽狀風痕、火=地面火浪波紋＋軟粒子火舌柱、
   雷=天空落雷＋地面電紋、水=噴泉軟粒子＋漣漪環、
   草=藤蔓螺旋竄出纏繞、光=天降羽化光束＋星芒、
   炎嵐=火風雙螺旋氣流、岩=不規則岩刺簇、冰=不規則冰晶簇。
   簽名不變，combat/enemy-ai/main 全部呼叫點不需改。 */
var PILLAR_COLORS={
  fire:[0xff6a00,0xffd166,0xff8c1a],wind:[0x14b8a6,0x99f6e4,0x2dd4bf],
  ice:[0x38bdf8,0xe0f2fe,0x7dd3fc],thunder:[0xa855f7,0xfde047,0xfacc15],
  light:[0xf59e0b,0xfffbeb,0xfde68a],fusion:[0xff6a00,0x99f6e4,0xff8c1a],
  water:[0x2563eb,0xbfdbfe,0x3b82f6],grass:[0x16a34a,0xbbf7d0,0x22c55e],
  rock:[0x92400e,0xfcd34d,0xb45309]
};
var eruptAlive=0,ERUPT_CAP=36;
/* erupt 通用更新（updateEffects kind:"erupt"）：
   每個 part 有自己的 delay/生長曲線——overshoot 衝過頭後微沉降，
   結尾依 mode 下沉碎裂（solid）或上升溶散（soft），不整根縮回。
   parts: [{obj,delay,baseY,sx,sy,sz,op,spin,sway,sink,mat}] */
function eruptPush(g,parts,life,mode){
  scene.add(g);eruptAlive++;
  effects.push({obj:g,t:0,life:life||0.9,kind:"erupt",parts:parts,mode:mode,
    phase:rand(0,TAU)});
}
function updateErupt(e,dt,f){
  var env=fxEnvelope(f,0.08,0.6);
  for(var i=0;i<e.parts.length;i++){
    var p=e.parts[i];
    var lf=clamp((f-p.delay)/Math.max(0.05,1-p.delay),0,1);
    /* 生長：快速衝出 overshoot → 彈簧沉降回 1 */
    var grow=fxEaseOutBack(clamp(lf/0.22,0,1));
    var settle=1+Math.sin(clamp(lf/0.22,0,1)*Math.PI*2.2)*0.06*(1-lf);
    var end=fxSmooth(0.66,1,lf);
    var sy=Math.max(0.001,grow*settle*(e.mode==="solid"?1:1-0.35*end));
    p.obj.scale.set(Math.max(0.001,p.sx*(0.4+0.6*grow)*(1+0.18*end)),
      Math.max(0.001,p.sy*sy),
      Math.max(0.001,p.sz*(0.4+0.6*grow)*(1+0.18*end)));
    /* 結尾：solid 碎裂下沉＋微傾倒；soft 上升溶散 */
    p.obj.position.y=p.baseY+(e.mode==="solid"?-p.sink*end*end:p.sink*0.5*end)
      +Math.sin(e.t*3.1+e.phase+i*1.7)*0.05*(p.sway||0);
    if(p.tiltX!=null)p.obj.rotation.x=p.tiltX+end*(p.fallX||0)
      +Math.sin(e.t*2.3+e.phase+i)*0.03*(p.sway||0);
    if(p.tiltZ!=null)p.obj.rotation.z=p.tiltZ+end*(p.fallZ||0)
      +Math.cos(e.t*2.7+e.phase+i*1.3)*0.03*(p.sway||0);
    if(p.spin)p.obj.rotation.y+=p.spin*dt*(1-lf*0.5);
    if(p.mat)p.mat.opacity=p.op*env*(1-0.55*end);
    if(p.shader)p.shader.uniforms.uTime.value=e.t;
    if(p.shader)p.shader.uniforms.uOpacity.value=p.op*env;
  }
}
/* 軟粒子柱（火舌/噴泉/氣流）：堆疊羽化 sprite，搖曳上升，無實體錐 */
function softColumnParts(g,x,gy,z,height,radius,cols,tex,n,op){
  var parts=[];
  n=Math.max(3,Math.round(n*fxDensityScale()));
  for(var i=0;i<n;i++){
    var fr=i/(n-1);
    var mat=new THREE.SpriteMaterial({map:tex,color:cols[i%cols.length],
      transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,
      rotation:rand(0,TAU)});
    var sp=new THREE.Sprite(mat);
    var w=radius*2*(1.15-fr*0.55)*rand(0.8,1.25);
    sp.position.set(rand(-0.3,0.3)*radius,height*(0.12+fr*0.82),rand(-0.3,0.3)*radius);
    sp.renderOrder=15;g.add(sp);
    parts.push({obj:sp,mat:mat,delay:fr*0.16,baseY:sp.position.y,
      sx:w,sy:w*rand(1.15,1.6),sz:1,op:op*(1-fr*0.35),sway:1,
      sink:height*0.35,spin:rand(-1.2,1.2)});
  }
  return parts;
}
/* 不規則晶簇幾何快取：錐體頂點噪聲位移＋非對稱彎折，消滅完美對稱錐。
   單位高度 1、底面在 y=0，之後以 scale 拉伸；8 種變體共用不重建。 */
var shardClusterGeos=null;
function clusterGeo(idx){
  if(!shardClusterGeos){
    shardClusterGeos=[];
    for(var v=0;v<8;v++){
      var geo=new THREE.ConeGeometry(0.42,1,5+(v%3),3);
      geo.translate(0,0.5,0);
      var posA=geo.attributes.position;
      var bendX=rand(-0.16,0.16),bendZ=rand(-0.16,0.16);
      for(var i=0;i<posA.count;i++){
        var y=posA.getY(i);
        if(y>0.02&&y<0.98){
          posA.setX(i,posA.getX(i)*rand(0.72,1.3)+bendX*y*y);
          posA.setZ(i,posA.getZ(i)*rand(0.72,1.3)+bendZ*y*y);
          posA.setY(i,y+rand(-0.05,0.05));
        }else if(y>=0.98){posA.setX(i,posA.getX(i)+bendX);posA.setZ(i,posA.getZ(i)+bendZ);}
      }
      geo=geo.toNonIndexed();geo.computeVertexNormals(); /* 切面法線＝刻面感 */
      shardClusterGeos.push(geo);
    }
  }
  return shardClusterGeos[idx%shardClusterGeos.length];
}
/* fresnel 亮邊：邊緣泛元素光，晶簇不再是死板實體 */
function rimMat(base,rimColor,rimStrength){
  var uni={value:new THREE.Color(rimColor)},str={value:rimStrength};
  base.onBeforeCompile=function(sh){
    sh.uniforms.uRimColor=uni;sh.uniforms.uRimStrength=str;
    sh.fragmentShader=("uniform vec3 uRimColor;uniform float uRimStrength;\n"
      +sh.fragmentShader).replace("#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\n"+
      "float fxFres=pow(1.0-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.6);\n"+
      "totalEmissiveRadiance+=uRimColor*fxFres*uRimStrength;");
  };
  base.customProgramCacheKey=function(){return "fxRim";};
  return base;
}
/* 岩刺簇／冰晶簇：大小錯落成簇、非對稱傾斜、錯峰刺出、碎裂下沉 */
function crystalClusterFx(x,z,height,radius,life,elem){
  var gy=groundH(x,z),g=new THREE.Group(),parts=[];
  var ice=elem==="ice";
  var n=Math.max(4,Math.round((ice?7:6)*fxDensityScale()));
  for(var i=0;i<n;i++){
    var main=i===0;
    var a=rand(0,TAU),rr=main?0:radius*rand(0.45,1.05);
    var h=height*(main?rand(0.92,1.12):rand(0.32,0.72));
    var w=radius*(main?rand(0.85,1.1):rand(0.4,0.7));
    var mat=rimMat(new THREE.MeshStandardMaterial({
      color:ice?(i%2?0x9fdcff:0x6fc7f5):(i%2?0x8a7a68:0x6f5f4e),
      roughness:ice?0.25:0.95,metalness:0,
      emissive:ice?0x1d6fb8:0xb45309,emissiveIntensity:ice?0.55:0.3,
      transparent:true,opacity:0.98}),
      ice?0xbfeaff:0xffb020,ice?0.9:0.55);
    fxGroundFadeMat(mat,gy);
    var m=new THREE.Mesh(clusterGeo(i+((Math.random()*8)|0)),mat);
    m.userData.sharedGeo=true;
    m.position.set(Math.cos(a)*rr,-0.12,Math.sin(a)*rr);
    var tilt=main?rand(0.04,0.14):rand(0.18,0.48);
    m.rotation.set(-Math.sin(a)*tilt,rand(0,TAU),Math.cos(a)*tilt);
    m.renderOrder=14;g.add(m);
    parts.push({obj:m,mat:mat,delay:main?0:rand(0.04,0.2),baseY:-0.12,
      sx:w,sy:h,sz:w*rand(0.75,1.15),op:0.98,sink:h*0.55,
      tiltX:m.rotation.x,tiltZ:m.rotation.z,
      fallX:rand(-0.35,0.35),fallZ:rand(-0.35,0.35)});
  }
  /* 基座碎石/冰屑堆 */
  var baseMat=rimMat(new THREE.MeshStandardMaterial({
    color:ice?0x7cc9ef:0x5d4f40,roughness:1,
    emissive:ice?0x155e8a:0x7c3a08,emissiveIntensity:0.35,
    transparent:true,opacity:0.98}),ice?0x9fdcff:0xd97706,0.4);
  fxGroundFadeMat(baseMat,gy);
  var base=new THREE.Mesh(new THREE.DodecahedronGeometry(radius*0.95,0),baseMat);
  base.position.y=0.05;base.scale.y=0.4;base.rotation.y=rand(0,TAU);
  base.renderOrder=14;g.add(base);
  parts.push({obj:base,mat:baseMat,delay:0,baseY:0.05,
    sx:1,sy:0.4,sz:1,op:0.98,sink:radius*0.5,
    tiltX:0,tiltZ:0,fallX:0.2,fallZ:-0.15});
  g.position.set(x,gy,z);
  eruptPush(g,parts,life,"solid");
  /* 出現：地面裂紋 decal＋碎石/冰屑飛濺（錯峰，不齊發） */
  groundDecalFx(x,z,elem,radius*2.1);
  if(ice)groundSig("ice",x,z,radius*2.2,Math.min(1.3,life+0.3));
  else groundSig("rock",x,z,radius*2.2,Math.min(1.3,life+0.3));
  spawnShards(new THREE.Vector3(x,gy+0.4,z),elem,fxCount(12),3.2,0.7,0.95,4.6,"radial");
  burst(new THREE.Vector3(x,gy+0.35,z),ice?0xd8f4ff:0xd6c7a8,
    fxCount(14),2.6,0.75,0.4,4.6,ice?3:6,false);
}
/* 藤蔓螺旋竄出：曲線管狀螺旋生長＋葉片，不再是綠色錐體 */
var vineGeoCache={};
function vineClusterFx(x,z,height,life){
  var gy=groundH(x,z),g=new THREE.Group(),parts=[];
  var n=Math.max(2,Math.round(3*fxDensityScale()));
  for(var i=0;i<n;i++){
    var key=Math.round(height*2)+"|"+i;
    var geo=vineGeoCache[key];
    if(!geo){
      var pts=[],ph=i/n*TAU;
      for(var k=0;k<=26;k++){
        var fr=k/26,a=ph+fr*TAU*1.6;
        var rr=0.55*(1-fr*0.55)+0.12*Math.sin(fr*9+ph);
        pts.push(new THREE.Vector3(Math.cos(a)*rr,fr*height,Math.sin(a)*rr));
      }
      geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,0.13,6);
      vineGeoCache[key]=geo;
    }
    var mat=rimMat(new THREE.MeshStandardMaterial({
      color:i%2?0x22c55e:0x15803d,roughness:0.65,
      emissive:0x14532d,emissiveIntensity:0.55,transparent:true,opacity:0.97}),
      0x86efac,0.5);
    fxGroundFadeMat(mat,gy);
    var m=new THREE.Mesh(geo,mat);
    m.userData.sharedGeo=true;m.renderOrder=14;g.add(m);
    parts.push({obj:m,mat:mat,delay:i*0.07,baseY:0,sx:1,sy:1,sz:1,op:0.97,
      sink:height*0.3,sway:1,tiltX:0,tiltZ:0,
      fallX:rand(-0.3,0.3),fallZ:rand(-0.3,0.3)});
  }
  /* 葉片 sprite 沿藤蔓綻放 */
  for(var li=0;li<fxCount(7);li++){
    var lfr=rand(0.25,1),la=rand(0,TAU);
    var lmat=new THREE.SpriteMaterial({map:FX_TEX.leaf,
      color:li%2?0x86efac:0xbbf7d0,transparent:true,opacity:0,
      depthWrite:false,rotation:rand(0,TAU)});
    var leaf=new THREE.Sprite(lmat);
    leaf.position.set(Math.cos(la)*0.75,lfr*height,Math.sin(la)*0.75);
    leaf.renderOrder=15;g.add(leaf);
    var ls=rand(0.55,0.95);
    parts.push({obj:leaf,mat:lmat,delay:0.1+lfr*0.18,baseY:leaf.position.y,
      sx:ls,sy:ls,sz:1,op:0.95,sway:1,sink:height*0.2,spin:rand(-1,1)});
  }
  g.position.set(x,gy,z);
  eruptPush(g,parts,life,"solid");
  groundSig("grass",x,z,Math.max(1.8,height*0.42),Math.min(1.3,life+0.3));
  spawnShards(new THREE.Vector3(x,gy+0.6,z),"grass",fxCount(10),2.4,0.85,0.9,4,"spiral");
}
/* 天降光束：羽化柱面 shader（邊緣 fresnel 式漸隱＋能量下流），非實體錐 */
function lightBeamFx(x,z,height,radius,life){
  var gy=groundH(x,z),g=new THREE.Group(),parts=[];
  function beamMat(color,op){
    var mat=new THREE.ShaderMaterial({
      uniforms:{uColor:{value:new THREE.Color(color)},uOpacity:{value:0},
        uTime:{value:0},uGroundY:{value:gy},uNoise:{value:FX_TEX.noise}},
      vertexShader:"varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying float vWY;"+
        "void main(){vUv=uv;vec4 wp=modelMatrix*vec4(position,1.0);vWY=wp.y;"+
        "vN=normalize(mat3(modelMatrix)*normal);"+
        "vV=normalize(cameraPosition-wp.xyz);"+
        "gl_Position=projectionMatrix*viewMatrix*wp;}",
      fragmentShader:"uniform vec3 uColor;uniform float uOpacity;uniform float uTime;"+
        "uniform float uGroundY;uniform sampler2D uNoise;"+
        "varying vec2 vUv;varying vec3 vN;varying vec3 vV;varying float vWY;"+
        "void main(){"+
        " float fres=pow(abs(dot(normalize(vN),normalize(vV))),1.6);"+
        " float vert=smoothstep(0.0,0.22,vUv.y)*(1.0-smoothstep(0.72,1.0,vUv.y)*0.85);"+
        " float flow=0.72+0.5*texture2D(uNoise,vec2(vUv.x*3.0,vUv.y*1.6+uTime*0.55)).r;"+
        " float gf=smoothstep(uGroundY-0.15,uGroundY+0.55,vWY);"+
        " vec3 col=mix(uColor,vec3(1.0),fres*0.55);"+
        " gl_FragColor=vec4(col,fres*vert*flow*uOpacity*gf);}",
      transparent:true,depthWrite:false,side:THREE.DoubleSide,
      blending:THREE.AdditiveBlending});
    return mat;
  }
  [[radius*0.95,0xf59e0b,0.5],[radius*0.5,0xfff3c4,0.85]].forEach(function(cfg,i){
    var mat=beamMat(cfg[1],cfg[2]);
    /* 上窄下寬：光自天而降在地面擴散，不是地面刺出的尖錐 */
    var m=new THREE.Mesh(new THREE.CylinderGeometry(cfg[0]*0.55,cfg[0],height,20,1,true),mat);
    m.position.y=height/2;m.renderOrder=14;g.add(m);
    parts.push({obj:m,shader:mat,delay:i*0.05,baseY:height/2,
      sx:1,sy:1,sz:1,op:cfg[2],sink:0,spin:i?0.7:-0.45});
  });
  g.position.set(x,gy,z);
  eruptPush(g,parts,life,"soft");
  haloFx(x,gy+0.25,z,0,0xfde68a,radius*2.6,life*0.9,true);
  spawnShards(new THREE.Vector3(x,gy+height*0.45,z),"light",fxCount(12),1.6,0.9,1,2.6,"rain");
  featherFx(x,gy+height*0.55,z,fxCount(3),radius);
}
function elemPillar(x,z,height,radius,life,elem){
  elem=elem||"fire";life=life||0.9;
  if(eruptAlive>=ERUPT_CAP||effects.length>CFG.fx.effectCap){
    elemBurst(new THREE.Vector3(x,groundH(x,z)+0.6,z),elem,10,radius*1.4,0.7,0.4,5);
    return;
  }
  var gy=groundH(x,z),cols=PILLAR_COLORS[elem]||PILLAR_COLORS.fire;
  var base=new THREE.Vector3(x,gy,z);
  if(elem==="rock"||elem==="ice"){crystalClusterFx(x,z,height,radius,life,elem);return;}
  if(elem==="grass"){vineClusterFx(x,z,height,life);return;}
  if(elem==="light"){lightBeamFx(x,z,height,radius,life);return;}
  if(elem==="wind"){
    /* 水平旋風刃環掃過地面＋羽狀風痕，不刺出 */
    for(var wi=0;wi<3;wi++)
      windRing(new THREE.Vector3(x,gy+0.35+wi*height*0.22,z),
        radius*(1.5+wi*0.55),life*(0.8+wi*0.15),height*0.55,cols[wi%2?1:2]);
    for(var si=0;si<fxCount(6);si++){
      var sa=si/6*TAU+rand(-0.3,0.3);
      streakFx(x+Math.cos(sa)*radius*0.4,gy+rand(0.4,height*0.6),z+Math.sin(sa)*radius*0.4,
        sa+Math.PI/2,cols[1],rand(11,16),rand(2,3.2),life*0.7,rand(-0.25,0.25));
    }
    spawnShards(new THREE.Vector3(x,gy+0.8,z),"wind",fxCount(12),3,0.8,0.9,3.4,"spiral");
    shockRingFx(x,z,cols[2],radius*2.6,0.55);
    return;
  }
  if(elem==="thunder"){
    /* 天空落雷電弧＋地面電紋擴散，不刺出 */
    var top=new THREE.Vector3(x+rand(-0.8,0.8),gy+height+3.5,z+rand(-0.8,0.8));
    lightningFx(top,new THREE.Vector3(x,gy+0.3,z),0xfde047);
    fxAfter(0.07,function(){
      lightningFx(new THREE.Vector3(x+rand(-1.6,1.6),gy+height+2.6,z+rand(-1.6,1.6)),
        new THREE.Vector3(x+rand(-0.7,0.7),gy+0.3,z+rand(-0.7,0.7)),0xa78bfa);});
    groundSig("thunder",x,z,radius*2.4,Math.min(1.2,life+0.25));
    shockRingFx(x,z,0xfacc15,radius*2.8,0.5);
    flashFx(new THREE.Vector3(x,gy+1,z),0xfde047,radius*1.5,0.3);
    pulseLight(new THREE.Vector3(x,gy+1.2,z),0xa855f7,2,0.35);
    return;
  }
  if(elem==="fusion"||elem==="dual"){
    /* 火風雙螺旋氣流柱：透明扭曲雙螺旋＋軟粒子，不用實體錐 */
    helixFx(x,gy+0.15,z,"fusion",radius*1.15,height,life,2.6);
    var fg=new THREE.Group();
    var fparts=softColumnParts(fg,x,gy,z,height*0.85,radius*0.8,
      [0xff8c1a,0x99f6e4,0xffd166],FX_TEX.smoke,6,0.4);
    fg.position.copy(base);eruptPush(fg,fparts,life,"soft");
    windRing(new THREE.Vector3(x,gy+0.4,z),radius*1.9,life,2.2,0x99f6e4);
    spawnShards(new THREE.Vector3(x,gy+0.8,z),"fusion",fxCount(14),3,0.85,0.95,4.2,"spiral");
    return;
  }
  /* fire / water：地面波紋擴散＋軟粒子柱（火舌／噴泉），無實體錐 */
  var g=new THREE.Group();
  var parts=softColumnParts(g,x,gy,z,height,radius,
    elem==="fire"?[0xff6a00,0xffd166,0xff8c1a]:[0x2563eb,0xbfdbfe,0x60a5fa],
    elem==="fire"?FX_TEX.smoke:FX_TEX.drop,7,elem==="fire"?0.55:0.6);
  g.position.copy(base);eruptPush(g,parts,life,"soft");
  shockRingFx(x,z,cols[0],radius*3,0.6);
  fxAfter(0.09,function(){shockRingFx(x,z,cols[1],radius*2.1,0.55,gy+0.3);});
  if(elem==="fire"){
    groundDecalFx(x,z,"fire",radius*2);          /* 焦痕殘留 */
    spawnShards(new THREE.Vector3(x,gy+0.5,z),"fire",fxCount(14),2.2,0.95,0.95,5.4,"radial");
  }else{
    spawnShards(new THREE.Vector3(x,gy+height*0.5,z),"water",fxCount(16),2.6,0.9,0.95,3.2,"rain");
    fxAfter(0.14,function(){shockRingFx(x,z,0x93c5fd,radius*3.6,0.7,gy+0.18);});
  }
  elemBurst(new THREE.Vector3(x,gy+0.5,z),elem,fxCount(14),radius*1.6,0.8,0.42,5.5);
}
function flamePillar(x,z,height,radius,life){elemPillar(x,z,height,radius,life,"fire");}
/* 衝刺殘影（物件池重用）
   ⚠️ 卡頓元兇：主角 group 內含一盞 rimLight 方向光，舊版每次生成殘影就把整隻主角
   clone 一份，等於場景多一盞方向光；燈光數量一變，THREE 就得重編譯全部材質的
   shader。疾風斬繞圈期間每秒生成約 22 個殘影、加上衝刺殘影，等於每秒重編譯數十次，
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
   武器揮擊與構裝（鳳凰等）共用；池化、shader 羽化邊。 */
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
/* 龍捲幾何快取：疾風斬每次施放都重建 10 個 torus／cylinder 並上傳 GPU，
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
/* ===== 武器招牌形狀特效庫 =====
   每把武器有自己一眼可辨的幾何語言，不只是換顏色：
   風=水平風痕＋螺旋、火=垂直火浪＋熔岩裂紋、冰=雪花結晶＋冰面擴散、
   雷=鋸齒電弧＋電網、光=同心聖環＋羽毛、炎嵐雙生=火與風交纏的雙螺旋。 */
function sigLineMat(opacity){
  return new THREE.LineBasicMaterial({vertexColors:true,transparent:true,
    opacity:opacity==null?0.95:opacity,depthWrite:false,blending:THREE.AdditiveBlending});
}
/* 地面招牌圖案：裂紋／螺旋／雪花／電網／聖環／雙螺旋，擴散＋旋轉＋淡出 */
function groundSig(elem,x,z,radius,life){
  var pos=[],col=[];
  var C={fire:[new THREE.Color(0xff5a00),new THREE.Color(0xffd166)],
    wind:[new THREE.Color(0x14b8a6),new THREE.Color(0x99f6e4)],
    ice:[new THREE.Color(0x38bdf8),new THREE.Color(0xe0f2fe)],
    thunder:[new THREE.Color(0xfacc15),new THREE.Color(0xa855f7)],
    light:[new THREE.Color(0xf59e0b),new THREE.Color(0xfffbeb)],
    fusion:[new THREE.Color(0xff7b1c),new THREE.Color(0x2dd4bf)],
    water:[new THREE.Color(0x2563eb),new THREE.Color(0x93c5fd)],
    grass:[new THREE.Color(0x16a34a),new THREE.Color(0x86efac)],
    rock:[new THREE.Color(0xb45309),new THREE.Color(0xfcd34d)],
    dual:[new THREE.Color(0xff7b1c),new THREE.Color(0x2dd4bf)]}[elem]||
    [new THREE.Color(0xffffff),new THREE.Color(0xffffff)];
  function seg(x1,z1,x2,z2,ci){
    pos.push(x1,0,z1,x2,0,z2);
    col.push(C[ci].r,C[ci].g,C[ci].b,C[ci].r,C[ci].g,C[ci].b);
  }
  function poly(pts,ci,close){
    for(var i=0;i<pts.length-1;i++)seg(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],ci);
    if(close&&pts.length>2)seg(pts[pts.length-1][0],pts[pts.length-1][1],pts[0][0],pts[0][1],ci);
  }
  function circle(r,ci,n,jag){
    var pts=[];
    for(var i=0;i<(n||40);i++){
      var a=i/(n||40)*TAU,rr=r*(jag?rand(1-jag,1+jag):1);
      pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);
    }
    poly(pts,ci,true);
  }
  function circleAt(cx,cz,r,ci){
    var pts=[];
    for(var i2=0;i2<16;i2++){var a2=i2/16*TAU;pts.push([cx+Math.cos(a2)*r,cz+Math.sin(a2)*r]);}
    poly(pts,ci,true);
  }
  var i,a,r;
  if(elem==="fire"){
    /* 熔岩裂紋：鋸齒放射裂縫＋碎裂內環 */
    for(i=0;i<10;i++){
      a=i/10*TAU+rand(-0.2,0.2);
      var pts=[[0,0]],rr2=0;
      for(var k=0;k<4;k++){
        rr2+=radius*rand(0.18,0.3);
        var aa=a+rand(-0.22,0.22);
        pts.push([Math.cos(aa)*rr2,Math.sin(aa)*rr2]);
        if(k===1){ /* 分叉小裂縫 */
          var ba=aa+rand(0.5,0.9)*(Math.random()<0.5?-1:1);
          seg(Math.cos(aa)*rr2,Math.sin(aa)*rr2,
              Math.cos(ba)*(rr2+radius*0.22),Math.sin(ba)*(rr2+radius*0.22),1);
        }
      }
      poly(pts,i%2?0:1);
    }
    circle(radius*0.42,1,22,0.16);circle(radius*0.78,0,26,0.12);
  }else if(elem==="wind"){
    /* 雙臂螺旋風紋 */
    for(var arm=0;arm<2;arm++){
      var sp=[];
      for(i=0;i<=42;i++){
        var f=i/42;a=arm*Math.PI+f*TAU*1.7;r=radius*(0.08+0.92*f);
        sp.push([Math.cos(a)*r,Math.sin(a)*r]);
      }
      poly(sp,arm);
    }
    circle(radius*0.3,1,30,0);
  }else if(elem==="ice"){
    /* 六臂雪花結晶＋六邊形冰面 */
    for(i=0;i<6;i++){
      a=i/6*TAU;
      seg(0,0,Math.cos(a)*radius,Math.sin(a)*radius,1);
      [0.42,0.68].forEach(function(fr){
        var bx=Math.cos(a)*radius*fr,bz=Math.sin(a)*radius*fr,bl=radius*0.26*(1-fr*0.5);
        seg(bx,bz,bx+Math.cos(a+0.75)*bl,bz+Math.sin(a+0.75)*bl,0);
        seg(bx,bz,bx+Math.cos(a-0.75)*bl,bz+Math.sin(a-0.75)*bl,0);
      });
    }
    var hex=[];
    for(i=0;i<6;i++){a=i/6*TAU+Math.PI/6;hex.push([Math.cos(a)*radius*0.92,Math.sin(a)*radius*0.92]);}
    poly(hex,0,true);
    circle(radius*0.34,1,6,0);
  }else if(elem==="thunder"){
    /* 電網：鋸齒同心多邊形＋折線輻條 */
    circle(radius*0.36,0,9,0.22);circle(radius*0.66,1,11,0.2);circle(radius*0.97,0,13,0.16);
    for(i=0;i<8;i++){
      a=i/8*TAU;var tp=[[0,0]];
      for(var k2=1;k2<=3;k2++){
        var tr=radius*k2/3,ta=a+rand(-0.3,0.3);
        tp.push([Math.cos(ta)*tr,Math.sin(ta)*tr]);
      }
      poly(tp,i%2?1:0);
    }
  }else if(elem==="light"){
    /* 同心聖環＋放射刻度＋八芒星 */
    circle(radius*0.34,1,40,0);circle(radius*0.62,0,44,0);circle(radius*0.95,1,48,0);
    for(i=0;i<12;i++){
      a=i/12*TAU;
      seg(Math.cos(a)*radius*0.66,Math.sin(a)*radius*0.66,
          Math.cos(a)*radius*0.9,Math.sin(a)*radius*0.9,i%2?0:1);
    }
    var star=[];
    for(i=0;i<8;i++){
      a=i/8*TAU-Math.PI/2;
      star.push([Math.cos(a)*radius*0.58,Math.sin(a)*radius*0.58]);
      a+=TAU/16;
      star.push([Math.cos(a)*radius*0.24,Math.sin(a)*radius*0.24]);
    }
    poly(star,1,true);
  }else if(elem==="water"){
    /* 水波紋：同心波環＋放射水滴刻度 */
    circle(radius*0.3,1,36,0.05);circle(radius*0.55,0,40,0.05);
    circle(radius*0.8,1,44,0.05);circle(radius*0.98,0,48,0.04);
    for(i=0;i<8;i++){
      a=i/8*TAU+0.4;
      seg(Math.cos(a)*radius*0.62,Math.sin(a)*radius*0.62,
          Math.cos(a)*radius*0.92,Math.sin(a)*radius*0.92,i%2?0:1);
      circleAt(Math.cos(a)*radius*0.45,Math.sin(a)*radius*0.45,radius*0.09,i%2?1:0);
    }
  }else if(elem==="grass"){
    /* 藤蔓螺旋＋葉片放射 */
    for(var arm3=0;arm3<3;arm3++){
      var sp3=[];
      for(i=0;i<=40;i++){
        var f3=i/40;a=arm3*TAU/3+f3*TAU*1.35;r=radius*(0.1+0.9*f3);
        sp3.push([Math.cos(a)*r,Math.sin(a)*r]);
      }
      poly(sp3,arm3%2);
    }
    for(i=0;i<8;i++){
      a=i/8*TAU;
      var lx=Math.cos(a)*radius*0.82,lz=Math.sin(a)*radius*0.82;
      seg(lx,lz,lx+Math.cos(a+2.6)*radius*0.3,lz+Math.sin(a+2.6)*radius*0.3,1);
      seg(lx,lz,lx+Math.cos(a-2.6)*radius*0.3,lz+Math.sin(a-2.6)*radius*0.3,1);
    }
    circle(radius*0.26,1,24,0);
  }else if(elem==="rock"){
    /* 崩岩裂紋：粗鋸齒放射＋碎裂多邊形環 */
    for(i=0;i<8;i++){
      a=i/8*TAU+rand(-0.15,0.15);
      var pts3=[[0,0]],rr3=0;
      for(var k3=0;k3<4;k3++){
        rr3+=radius*rand(0.2,0.32);
        var aa3=a+rand(-0.28,0.28);
        pts3.push([Math.cos(aa3)*rr3,Math.sin(aa3)*rr3]);
      }
      poly(pts3,i%2?0:1);
    }
    circle(radius*0.45,0,9,0.2);circle(radius*0.75,1,11,0.18);circle(radius*0.97,0,13,0.15);
  }else{ /* fusion / dual：火與風交纏雙螺旋 */
    for(var arm2=0;arm2<2;arm2++){
      var sp2=[];
      for(i=0;i<=46;i++){
        var f2=i/46;a=arm2*Math.PI+f2*TAU*2;r=radius*(0.06+0.94*f2);
        sp2.push([Math.cos(a)*r,Math.sin(a)*r]);
      }
      poly(sp2,arm2);
    }
    circle(radius*0.22,0,26,0);circle(radius*0.22,1,26,0);
  }
  /* 線條改 ribbon 條帶：橫向羽化＋徑向 alpha 衰減（外圈漸零），
     下墊一層柔光盤面與地面融合，消滅硬線貼地感 */
  var rp=[],rc=[],ruv=[],ra=[],ridx=[],rw=Math.max(0.055,radius*0.032);
  for(var si=0;si<pos.length;si+=6){
    var x1=pos[si],z1=pos[si+2],x2=pos[si+3],z2=pos[si+5];
    var dx=x2-x1,dz=z2-z1,dl=Math.hypot(dx,dz)||1;
    var px=-dz/dl*rw,pz=dx/dl*rw,base=rp.length/3;
    rp.push(x1+px,0,z1+pz, x1-px,0,z1-pz, x2+px,0,z2+pz, x2-px,0,z2-pz);
    for(var vi=0;vi<4;vi++){
      var ci2=si/3+(vi<2?0:1);
      rc.push(col[ci2*3],col[ci2*3+1],col[ci2*3+2]);
      var vx=vi<2?x1:x2,vz=vi<2?z1:z2;
      ra.push(1-0.8*Math.min(1,Math.hypot(vx,vz)/Math.max(0.1,radius)));
    }
    ruv.push(0,0, 0,1, 1,0, 1,1);
    ridx.push(base,base+1,base+2, base+1,base+3,base+2);
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(rp,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(rc,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(ruv,2));
  geo.setAttribute("aAlpha",new THREE.Float32BufferAttribute(ra,1));
  geo.setIndex(ridx);
  var ribbonMat=new THREE.ShaderMaterial({
    uniforms:{uOpacity:{value:0},uTime:{value:0},uHeight:{value:fxHeightTex()},
      uConform:{value:1},uLift:{value:0.17}},
    vertexShader:"attribute float aAlpha;varying vec2 vUv;varying vec3 vCol;varying float vA;"+
      FX_CONFORM_VERT+
      "void main(){vUv=uv;vCol=color;vA=aAlpha;"+
      "gl_Position=projectionMatrix*viewMatrix*fxWorldPos(position);}",
    fragmentShader:"uniform float uOpacity;uniform float uTime;varying vec2 vUv;varying vec3 vCol;varying float vA;"+
      /* 法陣圖案流動：能量沿線條方向流動＋呼吸 */
      "void main(){float side=pow(sin(3.14159*vUv.y),1.4);"+
      "float flow=0.72+0.28*sin(vUv.x*18.0-uTime*10.0+vA*6.0);"+
      "vec3 col=mix(vCol,vec3(1.0),side*0.35)*flow;"+
      "gl_FragColor=vec4(col,side*vA*uOpacity*flow);}",
    vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
  var m=new THREE.Group();
  var ribbons=new THREE.Mesh(geo,ribbonMat);
  ribbons.renderOrder=13;ribbons.frustumCulled=false;m.add(ribbons);
  if(!fxPlaneGeo)fxPlaneGeo=new THREE.PlaneGeometry(2,2,28,28);
  var discMat=fxDiscMaterial();
  discMat.uniforms.uColor.value.copy(C[0]);
  discMat.uniforms.uLift.value=0.13;
  var disc=new THREE.Mesh(fxPlaneGeo,discMat);
  disc.rotation.x=-Math.PI/2;disc.position.y=-0.03;
  disc.scale.setScalar(radius*1.25);disc.renderOrder=12;
  disc.userData.sharedGeo=true;m.add(disc);
  m.position.set(x,groundH(x,z)+0.17,z);
  scene.add(m);
  var rot=elem==="wind"?2.6:(elem==="fusion"||elem==="dual"?2.2:(elem==="water"?1.4:(elem==="grass"?1.1:(elem==="light"?0.7:(elem==="ice"?0.45:0.28)))));
  effects.push({obj:m,t:0,life:life||1.1,kind:"groundsig",rot:rot,
    ribbonMat:ribbonMat,discMat:discMat});
  return m;
}
/* 線條狀地面裂紋（火/岩大招專用，取代圓形法陣）：扇形放射鋸齒裂縫＋分叉，
   ribbon 條帶橫向羽化、貼合地形（FX_CONFORM），擴散生長後溶散。 */
function crackLinesFx(elem,x,z,angle,len,life,spread){
  var C={fire:[new THREE.Color(0xff5a00),new THREE.Color(0xffd166)],
    rock:[new THREE.Color(0xb45309),new THREE.Color(0xfcd34d)],
    ice:[new THREE.Color(0x38bdf8),new THREE.Color(0xe0f2fe)]}[elem]||
    [new THREE.Color(0xffffff),new THREE.Color(0xffffff)];
  var segs=[];
  var n=spread>2?9:7;
  for(var i=0;i<n;i++){
    var a=angle+(n===1?0:(i/(n-1)-0.5)*(spread||1.5))+rand(-0.08,0.08);
    var px=0,pz=0,total=len*rand(0.72,1.05);
    var steps=4;
    for(var k=0;k<steps;k++){
      var d=total/steps*(0.8+0.45*Math.random());
      var aa=a+rand(-0.24,0.24);
      var nx=px+Math.sin(aa)*d,nz=pz+Math.cos(aa)*d;
      segs.push([px,pz,nx,nz,k%2]);
      if(k===1||k===2){ /* 分叉小裂縫 */
        var ba=aa+rand(0.55,1.0)*(Math.random()<0.5?-1:1);
        segs.push([nx,nz,nx+Math.sin(ba)*len*0.2,nz+Math.cos(ba)*len*0.2,1]);
      }
      px=nx;pz=nz;
    }
  }
  var rp=[],rc=[],ruv=[],ra=[],ridx=[],rw=0.09;
  segs.forEach(function(sg){
    var x1=sg[0],z1=sg[1],x2=sg[2],z2=sg[3];
    var dx=x2-x1,dz=z2-z1,dl=Math.hypot(dx,dz)||1;
    var qx=-dz/dl*rw,qz=dx/dl*rw,base=rp.length/3;
    rp.push(x1+qx,0,z1+qz, x1-qx,0,z1-qz, x2+qx,0,z2+qz, x2-qx,0,z2-qz);
    for(var vi=0;vi<4;vi++){
      rc.push(C[sg[4]].r,C[sg[4]].g,C[sg[4]].b);
      var vx=vi<2?x1:x2,vz=vi<2?z1:z2;
      ra.push(1-0.75*Math.min(1,Math.hypot(vx,vz)/Math.max(0.1,len)));
    }
    ruv.push(0,0, 0,1, 1,0, 1,1);
    ridx.push(base,base+1,base+2, base+1,base+3,base+2);
  });
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.Float32BufferAttribute(rp,3));
  geo.setAttribute("color",new THREE.Float32BufferAttribute(rc,3));
  geo.setAttribute("uv",new THREE.Float32BufferAttribute(ruv,2));
  geo.setAttribute("aAlpha",new THREE.Float32BufferAttribute(ra,1));
  geo.setIndex(ridx);
  var mat=new THREE.ShaderMaterial({
    uniforms:{uOpacity:{value:0},uTime:{value:0},uHeight:{value:fxHeightTex()},
      uConform:{value:1},uLift:{value:0.16}},
    vertexShader:"attribute float aAlpha;varying vec2 vUv;varying vec3 vCol;varying float vA;"+
      FX_CONFORM_VERT+
      "void main(){vUv=uv;vCol=color;vA=aAlpha;"+
      "gl_Position=projectionMatrix*viewMatrix*fxWorldPos(position);}",
    fragmentShader:"uniform float uOpacity;uniform float uTime;varying vec2 vUv;varying vec3 vCol;varying float vA;"+
      "void main(){float side=pow(sin(3.14159*vUv.y),1.3);"+
      "float flow=0.75+0.45*sin(vUv.x*14.0-uTime*9.0+vA*8.0);"+
      "vec3 col=mix(vCol,vec3(1.0),side*0.4)*flow;"+
      "gl_FragColor=vec4(col,side*vA*uOpacity*flow);}",
    vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
  var m=new THREE.Mesh(geo,mat);
  m.position.set(x,groundH(x,z)+0.16,z);
  m.renderOrder=13;m.frustumCulled=false;
  scene.add(m);
  effects.push({obj:m,t:0,life:life||1.6,kind:"groundsig",rot:0,
    ribbonMat:mat,discMat:null});
  return m;
}
/* 花苞綻放（草大招專用）：六片花瓣 sprite 由合攏到張開＋花心星芒，
   多點散布構圖，不用中央大物。 */
function bloomFx(x,z,scale,life){
  var gy=groundH(x,z);
  var g=new THREE.Group();
  var petals=[],petalMats=[];
  for(var i=0;i<6;i++){
    var petalMat=new THREE.SpriteMaterial({map:FX_TEX.leaf,
      color:i%2?0xf9a8d4:0xfbcfe8,transparent:true,opacity:0.95,depthWrite:false});
    petalMats.push(petalMat);
    var p=new THREE.Sprite(petalMat);
    p.scale.set(0.55,0.95,1);
    p.userData.a=i/6*TAU;
    g.add(p);petals.push(p);
  }
  var coreMat=new THREE.SpriteMaterial({map:FX_TEX.star,color:0xfde68a,
    transparent:true,opacity:0.95,depthWrite:false,blending:THREE.AdditiveBlending});
  var core=new THREE.Sprite(coreMat);
  core.scale.set(0.7,0.7,1);core.position.y=0.25;
  g.add(core);
  g.position.set(x,gy+0.55,z);
  g.renderOrder=15;
  scene.add(g);
  effects.push({obj:g,t:0,life:life||1.5,kind:"bloom",petals:petals,
    mats:petalMats.concat([coreMat]),baseScale:scale||1,gy:gy});
  return g;
}
/* 螺旋柱：單螺旋（風／光／冰）或火風雙螺旋（雙生），繞身上升 */
var helixGeoCache={};
function helixFx(x,y,z,elem,radius,height,life,turns){
  var cols={fire:[0xff7b1c,0xffd166],wind:[0x2dd4bf,0xecfdf5],ice:[0x7dd3fc,0xf0f9ff],
    thunder:[0xfacc15,0xa855f7],light:[0xfbbf24,0xfffbeb],
    water:[0x3b82f6,0xbfdbfe],grass:[0x22c55e,0xbbf7d0],rock:[0xb45309,0xfcd34d],
    fusion:[0xff7b1c,0x2dd4bf],dual:[0xff7b1c,0x2dd4bf]}[elem]||[0xffffff,0xffffff];
  var dual=(elem==="fusion"||elem==="dual");
  var g=new THREE.Group(),mats=[];
  var strands=dual?2:2;
  for(var s=0;s<strands;s++){
    /* TubeGeometry 建構昂貴且每次施放重建；形狀由參數決定，改快取共用
       （雷屬性帶隨機抖動，不快取）。 */
    var cacheKey=elem==="thunder"?null:
      [radius,height,turns||2.4,dual?1:0,s].join("|");
    var tubeGeo=cacheKey?helixGeoCache[cacheKey]:null;
    if(!tubeGeo){
      var pts=[],N=44;
      for(var i=0;i<=N;i++){
        var f=i/N,a=s*Math.PI+f*(turns||2.4)*TAU;
        var rr=radius*(0.55+0.45*Math.sin(f*Math.PI));
        if(elem==="thunder")rr*=rand(0.82,1.18);
        pts.push(new THREE.Vector3(Math.cos(a)*rr,f*height,Math.sin(a)*rr));
      }
      tubeGeo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),64,dual?0.075:0.06,6);
      if(cacheKey)helixGeoCache[cacheKey]=tubeGeo;
    }
    var mat=new THREE.MeshBasicMaterial({color:cols[s],transparent:true,opacity:0.9,
      depthWrite:false,blending:THREE.AdditiveBlending});
    mats.push(mat);
    var tube=new THREE.Mesh(tubeGeo,mat);
    if(cacheKey)tube.userData.sharedGeo=true;
    tube.renderOrder=15;g.add(tube);
  }
  g.position.set(x,y,z);
  mats.forEach(function(m){fxGroundFadeMat(m,groundH(x,z));});
  scene.add(g);
  effects.push({obj:g,t:0,life:life||0.9,kind:"helix",mats:mats,
    rot:(elem==="wind"||dual)?11:7});
  return g;
}
/* 水平風痕／劍氣條：細長錐體高速橫飛（風的招牌水平線）
   疾風斬繞圈期間每秒生成約 46 條，改物件池＋共用單位錐體幾何（以 scale 拉長），
   不再每條都新建 geometry／material 並在結束時 dispose。 */
var streakPool=[],streakGeo=null;
function streakFx(x,y,z,angle,color,speed,len,life,tilt){
  var entry=streakPool.pop();
  if(!entry){
    if(!streakGeo)streakGeo=new THREE.PlaneGeometry(1,0.34);
    var m=new THREE.Mesh(streakGeo,
      new THREE.MeshBasicMaterial({map:FX_TEX.streak,color:color,transparent:true,opacity:0.92,
        depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
    m.renderOrder=15;
    var holder=new THREE.Group();holder.add(m);
    entry={holder:holder,mesh:m,mat:m.material};
  }
  entry.mat.color.setHex(color);
  entry.mat.opacity=0.92;
  fxGroundFadeMat(entry.mat,groundH(x,z));
  entry.mesh.rotation.set(tilt||0,Math.PI/2,0);
  entry.mesh.scale.set(len||2.6,1.6,1);
  entry.holder.position.set(x,y,z);
  entry.holder.rotation.y=angle;
  scene.add(entry.holder);
  effects.push({obj:entry.holder,t:0,life:life||0.42,kind:"streak",mat:entry.mat,entry:entry,
    vel:new THREE.Vector3(Math.sin(angle)*(speed||17),0,Math.cos(angle)*(speed||17))});
}
/* 聖環：面向前方的光環擴散（光的招牌圓環）；flat=true 時平躺 */
function haloFx(x,y,z,angle,color,radius,life,flat){
  var m=fxRingMesh();
  m.material.uniforms.uColor.value.setHex(color);
  m.material.uniforms.uOpacity.value=0.95;
  m.position.set(x,y,z);
  var hgy=groundH(x,z);
  m.material.uniforms.uConform.value=flat?1:0;
  m.material.uniforms.uLift.value=Math.max(0.1,y-hgy);
  m.material.uniforms.uGroundY.value=flat?-999:hgy;
  if(flat)m.rotation.x=-Math.PI/2;else m.rotation.y=angle;
  m.scale.setScalar(radius||2.6);
  scene.add(m);
  effects.push({obj:m,t:0,life:life||0.65,kind:"halo",maxR:radius||2.6,flat:!!flat,mat:m.material});
}
/* 羽毛：白色金邊羽毛緩緩飄落（光的招牌） */
function featherFx(x,y,z,count,spread){
  for(var i=0;i<count;i++){
    var mat=new THREE.SpriteMaterial({map:FX_TEX.leaf,
      color:i%3?0xfffbeb:0xfde68a,transparent:true,opacity:0.95,
      depthWrite:false,rotation:rand(0,TAU)});
    var m=new THREE.Sprite(mat);
    m.scale.set(0.34,0.62,1);
    m.position.set(x+rand(-spread,spread),y+rand(0,2.2),z+rand(-spread,spread));
    m.renderOrder=15;
    scene.add(m);
    effects.push({obj:m,t:0,life:rand(1.3,2.1),kind:"feather",phase:rand(0,TAU),
      mat:mat,vx:rand(-0.4,0.4),vz:rand(-0.4,0.4)});
  }
}
/* 環繞碎片：冰晶／星輝／雷晶繞身旋轉 */
function shardOrbitFx(x,y,z,elem,radius,count,life){
  var cols={ice:0xa5f3fc,light:0xfde68a,thunder:0xfacc15,wind:0x99f6e4,fire:0xffb020,
    water:0x93c5fd,grass:0x86efac,rock:0xe8b06a};
  var g=new THREE.Group(),mats=[];
  for(var i=0;i<count;i++){
    var a=i/count*TAU;
    var mat=new THREE.SpriteMaterial({map:elem==="ice"?FX_TEX.crystal:FX_TEX.star,
      color:cols[elem]||0xffffff,transparent:true,opacity:0.95,
      depthWrite:false,blending:THREE.AdditiveBlending,rotation:rand(0,TAU)});
    mats.push(mat);
    var m=new THREE.Sprite(mat);
    m.scale.set(0.55,0.72,1);
    m.position.set(Math.cos(a)*radius,Math.sin(a*2)*0.35,Math.sin(a)*radius);
    if(elem==="ice")m.rotation.z=Math.cos(a)*0.7;
    m.renderOrder=15;g.add(m);
  }
  g.position.set(x,y,z);
  scene.add(g);
  effects.push({obj:g,t:0,life:life||0.9,kind:"orbit",mats:mats});
}
/* 巨型雪花結晶：六臂冰晶立體雪花，旋轉擴散（冰的招牌） */
function buildSnowflake(scale,color){
  var g=new THREE.Group();
  var mat=new THREE.MeshBasicMaterial({color:color||0xe0f2fe,transparent:true,opacity:0.95,
    depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(var i=0;i<6;i++){
    var arm=new THREE.Group();
    var main=new THREE.Mesh(new THREE.BoxGeometry(0.13,2.2,0.06),mat);
    main.position.y=1.1;arm.add(main);
    var tip=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.62,5),mat);
    tip.position.y=2.45;arm.add(tip);
    [0.75,1.35].forEach(function(h){
      [-1,1].forEach(function(s){
        var br=new THREE.Mesh(new THREE.BoxGeometry(0.09,0.85-h*0.18,0.05),mat);
        br.position.set(s*0.3,h+0.22,0);br.rotation.z=s*0.8;arm.add(br);
      });
    });
    arm.rotation.z=i/6*TAU;
    g.add(arm);
  }
  var core=new THREE.Mesh(new THREE.OctahedronGeometry(0.42),mat);
  g.add(core);
  g.scale.setScalar(scale||1);
  g.userData.mat=mat;
  return g;
}
function snowflakeFx(x,y,z,face,scale,life){
  var g=buildSnowflake(scale,0xe0f2fe);
  g.position.set(x,y,z);
  g.rotation.y=face||0;
  g.renderOrder=15;
  fxGroundFadeMat(g.userData.mat,groundH(x,z));
  scene.add(g);
  effects.push({obj:g,t:0,life:life||0.95,kind:"snowflake",mat:g.userData.mat,baseScale:scale||1});
}
/* 垂直火浪牆：弧形火牆向前推進（火的招牌垂直面） */
function flameWaveFx(x,z,angle,width,height,life){
  var geo=new THREE.CylinderGeometry(width,width*0.92,height,18,1,true,-0.62,1.24);
  var mat=new THREE.MeshBasicMaterial({map:FX_TEX.column,color:0xff6a00,transparent:true,opacity:0.85,
    side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  var m=new THREE.Mesh(geo,mat);
  var gy=groundH(x,z);
  m.position.set(x,gy+height/2,z);
  m.rotation.y=angle;
  m.renderOrder=14;
  fxGroundFadeMat(mat,gy);
  scene.add(m);
  var mat2=new THREE.MeshBasicMaterial({map:FX_TEX.column,color:0xffd166,transparent:true,opacity:0.7,
    side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  var m2=new THREE.Mesh(new THREE.CylinderGeometry(width*0.8,width*0.74,height*0.72,18,1,true,-0.55,1.1),mat2);
  m2.position.set(x,gy+height*0.36,z);m2.rotation.y=angle;m2.renderOrder=14;
  fxGroundFadeMat(mat2,gy);
  scene.add(m2);
  effects.push({obj:m,t:0,life:life||0.55,kind:"flamewall",mat:mat,baseH:height/2,
    vel:new THREE.Vector3(Math.sin(angle)*7.5,0,Math.cos(angle)*7.5)});
  effects.push({obj:m2,t:0,life:life||0.55,kind:"flamewall",mat:mat2,baseH:height*0.36,
    vel:new THREE.Vector3(Math.sin(angle)*7.5,0,Math.cos(angle)*7.5)});
}
/* 折線電弧（可調抖動與存活）：雷的招牌鋸齒線 */
function zigzagFx(from,to,color,jitter,life){
  var pts=[],seg=8;
  for(var i=0;i<=seg;i++){
    var f=i/seg;
    var px=lerp(from.x,to.x,f),py=lerp(from.y,to.y,f),pz=lerp(from.z,to.z,f);
    if(i>0&&i<seg){var j=jitter||0.4;px+=rand(-j,j);py+=rand(-j*0.6,j*0.6);pz+=rand(-j,j);}
    pts.push(new THREE.Vector3(px,py,pz));
  }
  var geo=new THREE.BufferGeometry().setFromPoints(pts);
  [color||0xfde047,0xffffff].forEach(function(c,idx){
    var line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:c,transparent:true,
      opacity:idx?0.75:0.98,depthWrite:false,blending:THREE.AdditiveBlending}));
    fxGroundFadeMat(line.material,groundH(to.x,to.z));
    line.renderOrder=16;scene.add(line);
    effects.push({obj:line,t:0,life:life||0.26,kind:"bolt"});
  });
}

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
   光=星芒拉長閃爍、炎嵐=火風雙色交替螺旋。
   mode: radial 放射 / inward 向心匯聚 / rain 粒子雨 / spiral 切線旋轉 */
var SHARD_TEX={ember:"glow",drop:"drop",leaf:"leaf",octa:"crystal",star:"star",tetra:"streak"};
function spawnShards(pos,elem,count,speed,life,size,up,mode){
  var cfg=ELEM_FX[elem]||ELEM_FX.light;
  count=fxCount(count);
  var cap=fxDensityScale()<1?80:170;
  if(effects.length>240)return;
  for(var i=0;i<count;i++){
    if(fxShardAlive>=cap)return;
    var dual=(elem==="fusion"||elem==="dual");
    var shape=dual?(i%2?"leaf":"ember"):cfg.shape;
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
      if(dual){vel.x+=-Math.sin(a)*2.2;vel.z+=Math.cos(a)*2.2;} /* 雙螺旋匯聚 */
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
      sway:(elem==="grass"||elem==="wind"||dual)?1:0,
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
    elem==="wind"||elem==="fusion"?"spiral":"radial");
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
function updateEffects(dt){
  fxProcessQueue(dt);            /* 時間軸排程（吃慢動作縮放） */
  fxWindAngle+=dt*0.07;          /* 風向緩慢漂移 */
  updateFxLights(dt);
  sweepConstructs();   /* 構裝看門狗：到期未回收的一律淡出移除 */
  for(var i=effects.length-1;i>=0;i--){
    var e=effects[i];e.t+=dt;
    var f=e.t/e.life;
    if(f>=1){
      scene.remove(e.obj);
      if(e.kind==="points"){if(burstPool.length<72)burstPool.push(e.obj);else disposeObj(e.obj);}
      else if(e.kind==="ghost"){ghostAlive--;if(e.entry&&ghostPool.length<6)ghostPool.push(e.entry);}
      else if(e.kind==="streak"){if(e.entry&&streakPool.length<48)streakPool.push(e.entry);}
      else if(e.kind==="shard"){fxShardAlive--;if(e.entry&&shardPool.length<120)shardPool.push(e.entry);}
      else if(e.kind==="flash"){if(e.entry&&flashPool.length<24)flashPool.push(e.entry);}
      else if(e.kind==="shockring"){if(e.entry&&shockPool.length<24)shockPool.push(e.entry);}
      else if(e.kind==="slash2"){if(e.entry&&slashPool.length<28)slashPool.push(e.entry);}
      else if(e.kind==="ring"){if(e.entry&&ringPool.length<24)ringPool.push(e.entry);}
      else if(e.kind==="trail"){trailAlive--;if(e.entry&&trailPool.length<8)trailPool.push(e.entry);}
      else if(e.kind==="decal"){decalAlive--;if(e.entry&&decalPool.length<24)decalPool.push(e.entry);}
      else if(e.kind==="range"){if(e.entry&&ringPool.length<24)ringPool.push(e.entry);}
      else if(e.kind==="attach"){if(e.entry&&attachPool.length<16)attachPool.push(e.entry);}
      else if(e.kind==="erupt"){eruptAlive=Math.max(0,eruptAlive-1);disposeObj(e.obj);}
      else disposeObj(e.obj);
      effects.splice(i,1);continue;
    }
    if(e.kind==="points"){
      var p=e.obj.geometry.attributes.position;
      var phases=e.obj.userData.phase||[];
      for(var j=0;j<(e.count||e.vel.length);j++){
        var v=e.vel[j];v.y-=(e.grav==null?7:e.grav)*dt;
        v.x*=Math.pow(0.35,dt);v.z*=Math.pow(0.35,dt);
        /* 偽 curl 湍流：軌跡不再直線放射 */
        var ph=phases[j]||0,tt=e.t*6+ph;
        v.x+=Math.sin(tt+p.getY(j)*1.7)*dt*2.6;
        v.z+=Math.cos(tt*0.9+p.getX(j)*0.4)*dt*2.6;
        v.y+=Math.sin(tt*1.3)*dt*1.1;
        fxWindVec(_fxWind);v.x+=_fxWind.x*dt;v.z+=_fxWind.z*dt;
        var nx=p.getX(j)+v.x*dt,ny=p.getY(j)+v.y*dt,nz=p.getZ(j)+v.z*dt;
        var pgy=groundH(nx,nz)+0.07;
        if(ny<pgy){ /* 落地：彈跳＋貼地滑散，不穿地被切 */
          ny=pgy;
          if(v.y<0)v.y=-v.y*0.38;
          v.x*=0.72;v.z*=0.72;
        }
        p.setXYZ(j,nx,ny,nz);
      }
      p.needsUpdate=true;
      e.obj.material.opacity=0.95*fxEnvelope(f,0.08,0.5);
      if(e.baseSize==null)e.baseSize=e.obj.material.size;
      e.obj.material.size=e.baseSize*(0.55+0.75*fxEaseOutCubic(Math.min(1,f*2.4)))
        *(1-0.4*fxSmooth(0.6,1,f));
    }else if(e.kind==="ring"){
      e.entry.mat.uniforms.uTime.value=e.t;
      e.entry.mat.uniforms.uProgress.value=f;
      e.entry.mat.uniforms.uOpacity.value=0.9*fxEnvelope(f,0.06,0.62);
    }else if(e.kind==="slash"){
      e.obj.rotation.z+=e.spin*dt;
      e.obj.material.opacity=0.8*(1-f);
      var sc=(e.baseScale||1)*(1+f*0.45);
      e.obj.scale.set(sc*(e.baseSX||1),sc*(e.baseSY||1),sc);
    }else if(e.kind==="swordrain"){
      e.obj.position.y-=16*dt;
      e.obj.rotation.y+=9*dt;
    }else if(e.kind==="tornado"){
      e.obj.rotation.y+=11*dt;
      var grow=fxEaseOutBack(Math.min(1,f*4))*(1-0.5*fxSmooth(0.72,1,f));
      e.obj.scale.set(Math.max(0.01,grow*(1+0.08*Math.sin(e.t*13))),1,Math.max(0.01,grow*(1-0.08*Math.sin(e.t*13))));
      e.obj.rotation.z=Math.sin(e.t*5.1)*0.05*(1-f);e.obj.rotation.x=Math.cos(e.t*4.3)*0.05*(1-f);
    }else if(e.kind==="erupt"){
      updateErupt(e,dt,f);
    }else if(e.kind==="pillar"){
      /* 快速竄起 → 搖曳 → 收縮消散 */
      var up=fxEaseOutQuart(Math.min(1,f/0.16));
      var down=1-fxSmooth(0.55,1,f);
      var flick=1+Math.sin(e.t*34+e.spin*7)*0.08;
      e.obj.scale.set(flick*(0.55+0.45*up),Math.max(0.01,up*(0.35+0.65*down)),flick*(0.55+0.45*up));
      e.obj.rotation.y+=e.spin*(1-f*0.6)*dt;
      e.obj.rotation.z=Math.sin(e.t*9+e.spin)*0.045;e.obj.rotation.x=Math.cos(e.t*7.4+e.spin)*0.045;
      e.obj.children.forEach(function(c,ci){
        c.material.opacity=(ci===1?0.95:0.75)*fxEnvelope(f,0.1,0.55);});
    }else if(e.kind==="ghost"){
      e.mat.opacity=0.32*fxEnvelope(f,0.05,0.35);
      e.obj.position.y+=dt*0.25;
    }else if(e.kind==="meteor"){
      e.obj.position.addScaledVector(e.vel,dt);
      e.obj.rotation.x+=7*dt;e.obj.rotation.y+=5*dt;
      if(Math.random()<dt*16)
        elemBurst(e.obj.position.clone(),e.elem||"fire",2,0.5,0.42,0.4,0.6);
      if(e.obj.position.y<=groundH(e.obj.position.x,e.obj.position.z)+0.3&&!e.boom){
        e.boom=true;e.t=e.life; /* 下一幀移除 */
        var mp=e.obj.position.clone();mp.y=groundH(mp.x,mp.z)+0.4;
        elemBurst(mp,e.elem||"fire",22,3.4,0.75,0.46,5);
        ringFx(mp,(PILLAR_COLORS[e.elem]||PILLAR_COLORS.fire)[0],2.6,0.5,mp.y-0.15);
        if(Math.random()<0.5)elemPillar(mp.x,mp.z,rand(2.6,4),0.75,0.75,e.elem||"fire");
      }
    }else if(e.kind==="windblade"){
      e.vel.multiplyScalar(Math.pow(0.55,dt));
      e.obj.position.addScaledVector(e.vel,dt);
      e.obj.rotation.z+=e.spin*(1-f*0.55)*dt;
      if(e.mat){e.mat.uniforms.uProgress.value=fxEaseInOut(Math.min(1,f*1.15));
        e.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.08,0.6);
        e.mat.uniforms.uGroundY.value=groundH(e.obj.position.x,e.obj.position.z);}
      if(Math.random()<dt*18)elemBurst(e.obj.position.clone(),e.elem||"wind",2,0.5,0.4,0.34,0.4);
    }else if(e.kind==="windring"){
      e.obj.position.y+=e.rise*(1-f*0.7)*dt;
      e.obj.rotation.z+=6*(1-f*0.6)*dt;
      e.mat.uniforms.uProgress.value=f;
      e.mat.uniforms.uOpacity.value=0.9*fxEnvelope(f,0.08,0.6);
    }else if(e.kind==="scorch"){
      e.obj.material.uniforms.uOpacity.value=
        0.55*fxEnvelope(f,0.1,0.45)*(0.85+Math.sin(e.t*9)*0.15);
      if(Math.random()<dt*14){
        var sa=rand(0,TAU),sr=Math.sqrt(Math.random())*e.maxR;
        elemBurst(new THREE.Vector3(e.obj.position.x+Math.cos(sa)*sr,e.obj.position.y+0.25,e.obj.position.z+Math.sin(sa)*sr),e.elem||"fire",2,0.4,0.9,0.34,2.6);
      }
    }else if(e.kind==="groundsig"){
      var gs=0.2+0.8*fxEaseOutCubic(Math.min(1,f*2.6));
      e.obj.scale.set(gs,1,gs);
      e.obj.rotation.y+=(e.rot||0)*(1-f*0.65)*dt;
      var genv=fxEnvelope(f,0.16,0.52);
      if(e.ribbonMat)e.ribbonMat.uniforms.uTime.value=e.t;
      if(e.discMat)e.discMat.uniforms.uTime.value=e.t;
      if(e.ribbonMat)e.ribbonMat.uniforms.uOpacity.value=
        0.95*genv*(0.9+0.1*Math.sin(e.t*7.1));   /* 呼吸脈動 */
      if(e.discMat)e.discMat.uniforms.uOpacity.value=0.42*genv*(0.88+0.12*Math.sin(e.t*6.3));
    }else if(e.kind==="helix"){
      e.obj.rotation.y+=(e.rot||8)*dt;
      var hy=fxEaseOutQuart(Math.min(1,f/0.25));
      e.obj.scale.set(0.7+0.3*hy,Math.max(0.01,hy),0.7+0.3*hy);
      var ho=0.9*fxEnvelope(f,0.18,0.55);
      e.mats.forEach(function(m){m.opacity=ho;});
    }else if(e.kind==="streak"){
      e.vel.multiplyScalar(Math.pow(0.4,dt));
      /* 湍流微擾：軌跡不再筆直 */
      e.obj.position.x+=Math.sin(e.t*21+e.obj.position.z)*dt*0.7;
      e.obj.position.y+=Math.cos(e.t*17+e.obj.position.x)*dt*0.5;
      e.obj.position.addScaledVector(e.vel,dt);
      fxSetGroundY(e.mat,groundH(e.obj.position.x,e.obj.position.z));
      e.mat.opacity=0.92*fxEnvelope(f,0.06,0.45);
    }else if(e.kind==="halo"){
      if(!e.flat)e.obj.position.y+=dt*0.55*(1-f*0.6);
      e.mat.uniforms.uProgress.value=f;
      e.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.08,0.6)*(0.9+0.1*Math.sin(e.t*11));
    }else if(e.kind==="bloom"){
      var bf=fxEaseOutBack(Math.min(1,f*2.4));
      var open=0.16+0.62*bf;
      e.petals.forEach(function(p){
        p.position.set(Math.cos(p.userData.a)*open,0.1+0.22*bf,Math.sin(p.userData.a)*open);
        p.material.rotation=p.userData.a+ (1-bf)*0.9;
      });
      e.obj.scale.setScalar(Math.max(0.01,e.baseScale*(0.35+0.85*bf)*(1-0.25*fxSmooth(0.7,1,f))));
      e.obj.position.y=e.gy+0.55+Math.sin(e.t*3.2)*0.07;
      e.obj.rotation.y+=dt*0.9;
      var bo=0.95*fxEnvelope(f,0.12,0.6);
      e.mats.forEach(function(m){m.opacity=bo;});
    }else if(e.kind==="feather"){
      e.obj.position.y-=dt*0.85;
      var fgy2=groundH(e.obj.position.x,e.obj.position.z);
      if(e.obj.position.y<fgy2+0.4)e.obj.position.y=fgy2+0.4;
      e.obj.position.x+=Math.sin(e.t*3.1+e.phase)*dt*1.1+e.vx*dt;
      e.obj.position.z+=Math.cos(e.t*2.7+e.phase)*dt*1.1+e.vz*dt;
      if(e.mat)e.mat.rotation+=dt*1.6*(1-f*0.5);
      e.obj.material.opacity=0.95*fxEnvelope(f,0.12,0.65)*
        (0.25+0.75*fxGroundAlphaJS(e.obj.position.y,fgy2,0.4));
    }else if(e.kind==="orbit"){
      e.obj.rotation.y+=dt*7.5;
      e.obj.position.y+=dt*0.35;
      var oo=0.95*fxEnvelope(f,0.15,0.6)*(0.88+0.12*Math.sin(e.t*9));
      e.mats.forEach(function(m){m.opacity=oo;});
      e.obj.children.forEach(function(c){if(c.material)c.material.rotation+=dt*2.4;});
    }else if(e.kind==="snowflake"){
      e.obj.rotation.z+=dt*1.9;
      var ss=e.baseScale*(0.4+0.9*fxEaseOutBack(Math.min(1,f*2.2)))*(1-0.3*fxSmooth(0.65,1,f));
      e.obj.scale.setScalar(Math.max(0.01,ss));
      e.mat.opacity=0.95*fxEnvelope(f,0.14,0.55);
    }else if(e.kind==="flamewall"){
      e.vel.multiplyScalar(Math.pow(0.35,dt));
      e.obj.position.addScaledVector(e.vel,dt);
      /* 火牆推進時貼齊地形高度，底部不被斜坡硬切 */
      var fwgy=groundH(e.obj.position.x,e.obj.position.z);
      fxSetGroundY(e.mat,fwgy);
      e.obj.position.y=lerp(e.obj.position.y,fwgy+(e.baseH||2.3),1-Math.exp(-dt*7));
      e.obj.scale.y=0.7+0.65*fxEaseOutCubic(f);
      e.obj.scale.x=e.obj.scale.z=1+0.25*fxEaseOutCubic(f);
      e.mat.opacity=(e.mat.color.getHex()===0xffd166?0.7:0.85)*fxEnvelope(f,0.12,0.5);
    }else if(e.kind==="bolt"){
      e.obj.material.opacity=0.95*fxEnvelope(f,0.04,0.3)*(0.75+0.25*Math.sin(e.t*90));
    }else if(e.kind==="shard"){
      e.vel.y-=e.grav*dt;
      var drag=Math.pow(0.32,dt);
      e.vel.x*=drag;e.vel.z*=drag;
      /* 偽 curl 湍流（依時間+種子+位置），軌跡有機不僵硬 */
      var ct=e.t*5.2+e.phase;
      e.vel.x+=Math.sin(ct+e.obj.position.y*1.4)*dt*3.0;
      e.vel.z+=Math.cos(ct*0.87+e.obj.position.x*0.35)*dt*3.0;
      e.vel.y+=Math.sin(ct*1.31+e.phase)*dt*1.3;
      fxWindVec(_fxWind);e.vel.addScaledVector(_fxWind,dt*(e.entry.solid?0.25:1));
      /* 局部渦流：繞玩家切線擾動，碎片有被氣流捲動感 */
      if(typeof G!=="undefined"){
        var vdx=e.obj.position.x-G.px,vdz=e.obj.position.z-G.pz;
        var vd=Math.hypot(vdx,vdz);
        if(vd>0.4&&vd<7){e.vel.x+=(-vdz/vd)*dt*1.1;e.vel.z+=(vdx/vd)*dt*1.1;}
      }
      e.obj.position.addScaledVector(e.vel,dt);
      if(e.sway){
        e.obj.position.x+=Math.sin(e.t*7+e.phase)*dt*1.5*(1-f*0.5);
        e.obj.position.z+=Math.cos(e.t*6.2+e.phase)*dt*1.5*(1-f*0.5);
      }
      /* 落地處理：實體碎石彈跳滑散；軟粒子貼地溶散+上推，不被地板硬切 */
      var sgy2=groundH(e.obj.position.x,e.obj.position.z);
      var srad=Math.max(0.12,e.baseSY*fxScaleCurve(Math.max(0,f))*0.5);
      e.groundFade=1;
      if(e.obj.position.y<sgy2+srad){
        if(e.entry.solid){
          e.obj.position.y=sgy2+srad;
          if(e.vel.y<0)e.vel.y=-e.vel.y*0.42;
          e.vel.x*=0.7;e.vel.z*=0.7;
        }else{
          e.obj.position.y=Math.max(e.obj.position.y,sgy2+srad*0.55);
          if(e.vel.y<0)e.vel.y*=0.25;
          e.groundFade=0.2+0.8*fxGroundAlphaJS(e.obj.position.y,sgy2,srad);
        }
      }
      var spinDecay=1-f*0.75;
      if(e.entry.solid){
        e.obj.rotation.x+=e.spinX*spinDecay*dt;
        e.obj.rotation.y+=e.spinY*spinDecay*dt;
      }else e.entry.mat.rotation+=e.spinX*0.45*spinDecay*dt;
      var sCurve=fxScaleCurve(f);
      var spdStretch=1+Math.min(0.55,e.vel.length()*0.045)*(1-f*0.6);
      e.obj.scale.set(e.baseSX*sCurve,e.baseSY*sCurve*spdStretch,(e.baseScale||1)*sCurve*spdStretch);
      if(e.colHot)fxColorRamp(e.entry.mat,e.colHot,e.colMain,f);
      e.entry.mat.opacity=0.95*fxEnvelope(f,0.1,0.52)*(e.groundFade==null?1:e.groundFade);
    }else if(e.kind==="flash"){
      /* scale overshoot 彈性爆發 */
      var fr=e.maxR*(0.2+1.2*fxEaseOutBack(Math.min(1,f*1.7)))*(1-0.25*fxSmooth(0.6,1,f));
      var fStretch=1+0.16*Math.sin(e.t*31);
      e.entry.core.scale.set(Math.max(0.01,fr*fStretch),Math.max(0.01,fr/fStretch),1);
      e.entry.halo.scale.set(Math.max(0.01,fr*2.6/fStretch),Math.max(0.01,fr*2.6*fStretch),1);
      var fenv=fxEnvelope(f,0.05,0.35);
      var fgy=groundH(e.obj.position.x,e.obj.position.z);
      var fgfade=0.25+0.75*fxGroundAlphaJS(e.obj.position.y,fgy,e.maxR*0.7);
      e.entry.coreMat.opacity=0.85*fenv*fgfade;
      e.entry.haloMat.opacity=0.24*fenv*fgfade*(0.88+0.12*Math.sin(e.t*47));
      if(e.entry.colMain)
        e.entry.coreMat.color.copy(e.entry.colMain)
          .lerp(new THREE.Color(0xffffff),0.65*(1-f));
    }else if(e.kind==="shockring"){
      e.entry.mat.uniforms.uTime.value=e.t;
      e.entry.mat.uniforms.uProgress.value=f;
      e.entry.mat.uniforms.uOpacity.value=0.95*fxEnvelope(f,0.05,0.6);
    }else if(e.kind==="slash2"){
      e.obj.rotation.z+=e.spin*Math.pow(1-f,1.6)*dt;
      var sc2=(e.baseScale||1)*(0.82+0.5*fxEaseOutCubic(f));
      /* 沿掃掠方向拉伸、垂直壓縮（形變），軸微傾斜搖擺 */
      var stretch=1+0.22*Math.sin(Math.min(1,f*1.4)*Math.PI);
      e.obj.scale.set(sc2*(e.baseSX||1)*stretch,sc2*(e.baseSY||1)/Math.sqrt(stretch),sc2);
      e.obj.rotation.x=Math.sin(e.t*19)*0.06*(1-f);
      var sweep=fxEaseInOut(Math.min(1,f));   /* 先慢後快再緩 */
      e.entry.outerMat.uniforms.uTime.value=e.t;
      e.entry.innerMat.uniforms.uTime.value=e.t;
      e.entry.outerMat.uniforms.uProgress.value=sweep;
      e.entry.innerMat.uniforms.uProgress.value=Math.min(1,fxEaseInOut(Math.min(1,f*1.12)));
      var senv=fxEnvelope(f,0.05,0.7);
      e.entry.outerMat.uniforms.uOpacity.value=0.75*senv;
      e.entry.innerMat.uniforms.uOpacity.value=0.95*senv;
    }else if(e.kind==="trail"){
      updateTrail(e,dt,f);
    }else if(e.kind==="decal"){
      e.entry.mat.uniforms.uTime.value=e.t;
      /* linger：緩浮現、長時間停留、末段溶散（呼吸微顫） */
      e.entry.mat.uniforms.uOpacity.value=
        0.5*fxEnvelope(f,0.12,0.55)*(0.9+0.1*Math.sin(e.t*5.3));
    }else if(e.kind==="range"){
      e.entry.mat.uniforms.uTime.value=e.t;
      /* 範圍圈：邊界停在半徑附近脈動（progress 停在 0.82 附近呼吸） */
      e.entry.mat.uniforms.uProgress.value=0.82+0.05*Math.sin(e.t*10);
      e.entry.mat.uniforms.uOpacity.value=0.75*fxEnvelope(f,0.1,0.62)
        *(0.82+0.18*Math.sin(e.t*10));
      var rPulse=e.radius*(1+0.02*Math.sin(e.t*10));
      e.obj.scale.set(rPulse,rPulse,1);
    }else if(e.kind==="attach"){
      var en=e.enemy;
      if(!en||en.dead){e.t=e.life;}
      else{
        var aEnv=fxEnvelope(f,0.12,0.5);
        for(var ai=0;ai<3;ai++){
          var sp=e.obj.children[ai];
          var aa=e.phase+e.t*(3.2+ai*0.9)+ai*TAU/3;
          var rr=(en.def.radius||0.6)*(1.15+0.18*Math.sin(e.t*7+ai*2));
          sp.position.set(en.x+Math.cos(aa)*rr,
            en.y+(en.def.barY||1.2)*en.scale*(0.45+0.22*Math.sin(e.t*5+ai*2.1)),
            en.z+Math.sin(aa)*rr);
          var asc=(e.big?1.5:1.05)*(0.8+0.35*Math.sin(e.t*11+ai*2.4));
          sp.scale.set(asc,asc*1.25,1);
          e.entry.mats[ai].opacity=(ai===0?0.34:0.5)*aEnv;
        }
        if(Math.random()<dt*(e.big?10:6))
          spawnShards(new THREE.Vector3(en.x,en.y+0.9*en.scale,en.z),
            e.elem||"light",1,0.7,0.45,0.7,1.6,"radial");
      }
    }else if(e.kind==="fadeObj"){
      /* 構裝淡出：透明度歸零＋微微上升縮小，結束由上方統一移除 dispose */
      var fo=1-fxSmooth(0.05,1,f);
      e.mats.forEach(function(en){en.m.opacity=en.o*fo;});
      e.obj.position.y+=dt*0.9*(1-f*0.6);
      var fs=(e.baseScale||1)*(1-0.22*fxEaseOutCubic(f));
      e.obj.scale.set(fs,fs,fs);
    }
  }
}

/* 傷害數字（HTML 投影） */
var dmgPool=[],dmgFree=[];
function dmgNum(worldPos,text,cls){
  var el=dmgFree.pop();
  if(!el){el=document.createElement("div");$("dmgLayer").appendChild(el);}
  el.className="dmg "+(cls||"");el.textContent=text;el.style.opacity="1";
  dmgPool.push({el:el,pos:worldPos.clone().add(new THREE.Vector3(rand(-0.4,0.4),rand(0,0.4),rand(-0.4,0.4))),t:0});
  if(dmgPool.length>42){var old=dmgPool.shift();old.el.style.opacity="0";dmgFree.push(old.el);}
}
var _v=new THREE.Vector3();
function updateDmg(dt){
  for(var i=dmgPool.length-1;i>=0;i--){
    var d=dmgPool[i];d.t+=dt;d.pos.y+=dt*1.7;
    if(d.t>0.95){d.el.style.opacity="0";dmgFree.push(d.el);dmgPool.splice(i,1);continue}
    _v.copy(d.pos).project(camera);
    if(_v.z>1){d.el.style.opacity="0";continue}
    d.el.style.left=((_v.x*0.5+0.5)*viewW)+"px";
    d.el.style.top=((-_v.y*0.5+0.5)*viewH)+"px";
    d.el.style.opacity=String(1-Math.max(0,d.t-0.55)/0.4);
    var s=d.t<0.14?0.6+d.t/0.14*0.55:1.15-Math.min(0.15,(d.t-0.14)*0.3);
    d.el.style.transform="translate(-50%,-50%) scale("+s+")";
  }
}

/* ===== FX 對外 API（其他系統只經此入口，不摸特效內部池/佇列） ===== */
var FX={
  hit:hitFx,swing:swingFx,cast:castFx,finale:finaleFx,
  gather:chargeGatherFx,decal:groundDecalFx,range:rangeRingFx,
  attach:attachFx,after:fxAfter,update:updateEffects
};
