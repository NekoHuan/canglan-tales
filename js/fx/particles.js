/* 《蒼嵐物語》js/fx/particles.js — 粒子/閃電/元素地面爆發（由 js/fx.js 純切分，載入順序見 index.html；classic script 共享全域） */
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
   岩=不規則岩刺簇、冰=不規則冰晶簇。
   簽名不變，combat/enemy-ai/main 全部呼叫點不需改。 */
var PILLAR_COLORS={
  fire:[0xff6a00,0xffd166,0xff8c1a],wind:[0x14b8a6,0x99f6e4,0x2dd4bf],
  ice:[0x38bdf8,0xe0f2fe,0x7dd3fc],thunder:[0xa855f7,0xfde047,0xfacc15],
  light:[0xf59e0b,0xfffbeb,0xfde68a],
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
