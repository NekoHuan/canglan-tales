/* 《蒼嵐物語》js/fx/core.js — 特效層：柔邊 shader、複合時間軸、粒子/拖尾/法陣/地面殘留/元素附著。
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
/* 貼地形材質注入（預警圈/精英環等 MeshBasic 平面用）：
   vertex 依高度圖把世界 y 貼到地形+lift，坡地不再被地形切掉/穿出；
   幾何需有足夠分段（極座標格/分段平面）頂點才跟得上起伏。 */
function fxConformMat(mat,lift){
  if(!mat)return mat;
  mat.polygonOffset=true;mat.polygonOffsetFactor=-4;mat.polygonOffsetUnits=-4;
  if(mat.userData.uFxLift){mat.userData.uFxLift.value=lift;return mat;}
  var uni={value:lift==null?0.16:lift};
  mat.userData.uFxLift=uni;
  var prevCompile=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(sh){
    if(prevCompile)prevCompile(sh);
    sh.uniforms.uFxHeight={value:fxHeightTex()};
    sh.uniforms.uFxLift=uni;
    sh.vertexShader="uniform sampler2D uFxHeight;uniform float uFxLift;\n"+
      sh.vertexShader.replace("#include <project_vertex>",
      "vec4 fxWp=modelMatrix*vec4(transformed,1.0);"+
      "fxWp.y=texture2D(uFxHeight,fxWp.xz/680.0+0.5).r+uFxLift;"+
      "vec4 mvPosition=viewMatrix*fxWp;gl_Position=projectionMatrix*mvPosition;");
  };
  mat.customProgramCacheKey=function(){
    return "fxConform+"+(prevKey?prevKey.call(mat):"");};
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
   冰晶、巨泡、隕石、結界、聖環等構裝一律經 fadeConstruct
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
