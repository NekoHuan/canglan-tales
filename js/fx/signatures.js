/* 《蒼嵐物語》js/fx/signatures.js — 武器招牌形狀特效庫（由 js/fx.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ===== 武器招牌形狀特效庫 =====
   每把武器有自己一眼可辨的幾何語言，不只是換顏色：
   風=水平風痕＋螺旋、火=垂直火浪＋熔岩裂紋、冰=雪花結晶＋冰面擴散、
   雷=鋸齒電弧＋電網、光=同心聖環＋羽毛、水=漣漪、草=藤蔓螺旋、岩=裂紋。 */
/* 地面招牌圖案：裂紋／螺旋／雪花／電網／聖環／漣漪，擴散＋旋轉＋淡出 */
function groundSig(elem,x,z,radius,life){
  var pos=[],col=[];
  var C={fire:[new THREE.Color(0xff5a00),new THREE.Color(0xffd166)],
    wind:[new THREE.Color(0x14b8a6),new THREE.Color(0x99f6e4)],
    ice:[new THREE.Color(0x38bdf8),new THREE.Color(0xe0f2fe)],
    thunder:[new THREE.Color(0xfacc15),new THREE.Color(0xa855f7)],
    light:[new THREE.Color(0xf59e0b),new THREE.Color(0xfffbeb)],
    water:[new THREE.Color(0x2563eb),new THREE.Color(0x93c5fd)],
    grass:[new THREE.Color(0x16a34a),new THREE.Color(0x86efac)],
    rock:[new THREE.Color(0xb45309),new THREE.Color(0xfcd34d)]}[elem]||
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
  }else{
    circle(radius*0.97,0,40,0);circle(radius*0.6,1,32,0);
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
  var rot=elem==="wind"?2.6:(elem==="water"?1.4:(elem==="grass"?1.1:(elem==="light"?0.7:(elem==="ice"?0.45:0.28))));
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
/* 螺旋柱：雙股同色螺旋（風／水等），繞身上升 */
var helixGeoCache={};
function helixFx(x,y,z,elem,radius,height,life,turns){
  var cols={fire:[0xff7b1c,0xffd166],wind:[0x2dd4bf,0xecfdf5],ice:[0x7dd3fc,0xf0f9ff],
    thunder:[0xfacc15,0xa855f7],light:[0xfbbf24,0xfffbeb],
    water:[0x3b82f6,0xbfdbfe],grass:[0x22c55e,0xbbf7d0],rock:[0xb45309,0xfcd34d],
    }[elem]||[0xffffff,0xffffff];
  var g=new THREE.Group(),mats=[];
  var strands=2;
  for(var s=0;s<strands;s++){
    /* TubeGeometry 建構昂貴且每次施放重建；形狀由參數決定，改快取共用
       （雷屬性帶隨機抖動，不快取）。 */
    var cacheKey=elem==="thunder"?null:
      [radius,height,turns||2.4,s].join("|");
    var tubeGeo=cacheKey?helixGeoCache[cacheKey]:null;
    if(!tubeGeo){
      var pts=[],N=44;
      for(var i=0;i<=N;i++){
        var f=i/N,a=s*Math.PI+f*(turns||2.4)*TAU;
        var rr=radius*(0.55+0.45*Math.sin(f*Math.PI));
        if(elem==="thunder")rr*=rand(0.82,1.18);
        pts.push(new THREE.Vector3(Math.cos(a)*rr,f*height,Math.sin(a)*rr));
      }
      tubeGeo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),64,0.06,6);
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
    rot:elem==="wind"?11:7});
  return g;
}
/* 水平風痕／劍氣條：細長錐體高速橫飛（風的招牌水平線）
   旋風斬繞圈期間每秒生成約 46 條，改物件池＋共用單位錐體幾何（以 scale 拉長），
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

