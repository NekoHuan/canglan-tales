/* 《蒼嵐物語》js/characters/humanoid.js — 人類角色共用層
   職責：角色 registry、共用人體骨架/臉部/髮型與服裝零件庫。
   每位角色在 js/characters/<id>.js 以 registerCharacter({...}) 註冊：
   資料（屬性/定位/故事/被動/配色/體型）＋ build(H,rig) 專屬造型。
   骨架樞紐與舊版相同（hips/torso/head/arm/fore/leg/shin），
   待機/跑/衝刺/跳/滑翔/游泳/普攻/蓄力/大招/收招動畫直接共用。
   2026-12-24 依八人合照精修：零件庫新增透紗/流蘇/腿環/綁帶/光環/
   寶石垂飾/燈籠褲等，幾何與材質快取，頭身比向修長靠攏（樞紐不動）。
   classic script：data.js 之後、各角色檔之前載入；載入期不碰 THREE/DOM
   （registry 純資料，node 冒煙測試可載入驗證八角色完整性）。 */

/* ===== Registry ===== */
var CHAR_ORDER=["lanyin","feiying","xueling","leiyin",
                "chaoge","senluo","yanshou","xingyao"];
function registerCharacter(def){
  if(!def||!def.id)return def;
  for(var i=0;i<CHARACTERS.length;i++)
    if(CHARACTERS[i].id===def.id){CHARACTERS[i]=def;return def;}
  CHARACTERS.push(def);
  CHARACTERS.sort(function(a,b){
    return CHAR_ORDER.indexOf(a.id)-CHAR_ORDER.indexOf(b.id);});
  return def;
}
/* 舊七位動物角色 → 同元素新人類角色（存檔遷移，進度不丟） */
var LEGACY_CHAR_MAP={cat:"lanyin",fox:"feiying",rabbit:"xueling",
                     panda:"senluo",owl:"xingyao",deer:"yanshou",
                     penguin:"chaoge"};
function migrateCharId(id){
  if(LEGACY_CHAR_MAP[id])return LEGACY_CHAR_MAP[id];
  for(var i=0;i<CHARACTERS.length;i++)
    if(CHARACTERS[i].id===id)return id;
  return CHARACTERS.length?CHARACTERS[0].id:"lanyin";
}
function charById(id){
  var mid=migrateCharId(id);
  for(var i=0;i<CHARACTERS.length;i++)
    if(CHARACTERS[i].id===mid)return CHARACTERS[i];
  return CHARACTERS[0];
}
/* 角色親和：裝備同屬性武器傷害 +8%（招式仍由武器決定） */
var CHAR_AFFINITY_MUL=1.08;
function charAffinityMul(){
  if(typeof G==="undefined"||typeof weaponElem!=="function")return 1;
  var def=charById(G.charId);
  return def&&def.elem===weaponElem()?CHAR_AFFINITY_MUL:1;
}
var CHAR_PASSIVE_STATS={
  lanyin:{speed:0.04},feiying:{crit:0.04},xueling:{energy:0.10},
  leiyin:{crit:0.03,speed:0.02},chaoge:{heal:0.10},senluo:{xp:0.05},
  yanshou:{hp:0.06},xingyao:{energy:0.08,heal:0.05}};
function charPassive(id){ /* 目前角色小被動數值（無則 0） */
  if(typeof G==="undefined")return 0;
  var def=charById(G.charId);
  var stats=def&&(def.passive&&def.passive.stats||CHAR_PASSIVE_STATS[def.id]);
  return stats&&stats[id]?stats[id]:0;
}
function charElemName(def){
  return (typeof ELEM!=="undefined"&&ELEM[def.elem])?ELEM[def.elem].name:def.elem;
}
function charTitle(def){return charElemName(def)+"屬性・"+def.role;}

/* ===== 零件庫 H（build 時才用 THREE） ===== */
var _humGradTex=null;
function humGradTex(){
  if(_humGradTex)return _humGradTex;
  _humGradTex=new THREE.DataTexture(
    new Uint8Array([96,128,158,184,206,226,242,255]),8,1,THREE.RedFormat);
  _humGradTex.minFilter=THREE.NearestFilter;
  _humGradTex.magFilter=THREE.NearestFilter;
  _humGradTex.needsUpdate=true;
  return _humGradTex;
}
var _humMatCache={},_humGeoCache={};
function humToon(color,side){
  var key=color+"|"+(side||0);
  if(!_humMatCache[key])
    _humMatCache[key]=new THREE.MeshToonMaterial(
      {color:color,gradientMap:humGradTex(),side:side||THREE.FrontSide,
       emissive:new THREE.Color(color).multiplyScalar(0.14)});
  return _humMatCache[key];
}
/* 透紗材質快取：transparent+depthWrite:false 避免排序閃爍，
   mesh 端再設 renderOrder=2（臉部貼圖為 3，永遠在透紗之上） */
function humSheer(color,opacity,vertexColors){
  var key="sheer|"+(vertexColors?"v":color)+"|"+opacity;
  if(!_humMatCache[key])
    _humMatCache[key]=new THREE.MeshToonMaterial(
      {color:vertexColors?0xffffff:color,vertexColors:!!vertexColors,
       gradientMap:humGradTex(),side:THREE.DoubleSide,
       transparent:true,opacity:opacity,depthWrite:false});
  return _humMatCache[key];
}
function humGemMat(color,intensity){
  var key="gem|"+color+"|"+intensity;
  if(!_humMatCache[key])
    _humMatCache[key]=new THREE.MeshStandardMaterial({color:color,
      emissive:color,emissiveIntensity:intensity,roughness:0.25,metalness:0.35});
  return _humMatCache[key];
}
/* 基礎幾何快取（同尺寸零件共用一份 BufferGeometry；
   userData.humShared 讓 dispose 跳過，避免拆一位角色弄壞其他位） */
function humGeo(key,make){
  if(!_humGeoCache[key]){_humGeoCache[key]=make();
    _humGeoCache[key].userData.humShared=true;}
  return _humGeoCache[key];
}
function humMesh(geo,material,x,y,z){
  var m=new THREE.Mesh(geo,material);
  m.position.set(x||0,y||0,z||0);m.castShadow=true;return m;
}
function humVgrad(geo,cTop,cBot,yTop,yBot){
  var pos=geo.attributes.position,cols=[];
  var a=new THREE.Color(cTop),b=new THREE.Color(cBot),tmp=new THREE.Color();
  for(var i=0;i<pos.count;i++){
    var f=clamp((yTop-pos.getY(i))/Math.max(0.001,(yTop-yBot)),0,1);
    tmp.copy(a).lerp(b,f*f*(3-2*f));
    cols.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(cols,3));
  return geo;
}
var H={
  toon:humToon,mesh:humMesh,vgrad:humVgrad,
  sph:function(r,color,x,y,z,sx,sy,sz){
    var m=humMesh(humGeo("s"+r,function(){
      return new THREE.SphereGeometry(r,22,16);}),humToon(color),x,y,z);
    m.scale.set(sx||1,sy||1,sz||1);return m;},
  cyl:function(rt,rb,h,color,x,y,z,seg){
    seg=seg||14;
    return humMesh(humGeo("c"+rt+","+rb+","+h+","+seg,function(){
      return new THREE.CylinderGeometry(rt,rb,h,seg);}),
      humToon(color),x,y,z);},
  cone:function(r,h,color,x,y,z,seg){
    seg=seg||12;
    return humMesh(humGeo("k"+r+","+h+","+seg,function(){
      return new THREE.ConeGeometry(r,h,seg);}),humToon(color),x,y,z);},
  torus:function(r,tube,color,x,y,z){
    var m=humMesh(humGeo("t"+r+","+tube,function(){
      return new THREE.TorusGeometry(r,tube,9,26);}),humToon(color),x,y,z);
    m.rotation.x=Math.PI/2;return m;},
  box:function(w,h,d,color,x,y,z){
    return humMesh(humGeo("b"+w+","+h+","+d,function(){
      return new THREE.BoxGeometry(w,h,d);}),humToon(color),x,y,z);},
  arc:function(r,tube,color,arcLen,x,y,z){
    return humMesh(humGeo("a"+r+","+tube+","+arcLen,function(){
      return new THREE.TorusGeometry(r,tube,8,24,arcLen);}),
      humToon(color),x,y,z);},
  /* 布片：裙片/飄帶/斗篷/髮片，樞紐在上緣向下垂 */
  panel:function(len,w,cTop,cBot,curve){
    /* 分束錐形片：上寬、2/3 處收窄、髮梢/布角尖收，中脊隆起，
       不再是整塊葉形；髮束與布片共用 */
    var rows=10,cols=6,positions=[],colors=[],indices=[];
    var cA=new THREE.Color(cTop),cB=new THREE.Color(cBot),tmp=new THREE.Color();
    for(var ri=0;ri<=rows;ri++){
      var t=ri/rows;
      var half=w/2*(1-0.25*t)*(t<0.72?1:Math.max(0.02,1-(t-0.72)/0.28));
      var y=-len*t,bend=Math.pow(t,2)*0.05;
      for(var ci=0;ci<=cols;ci++){
        var u=ci/cols*2-1,px=u*half;
        positions.push(px,y,-px*px*(curve==null?1.4:curve)
          +(1-Math.abs(u))*0.012-bend);
        tmp.copy(cA).lerp(cB,t*t*(3-2*t));
        var edge=1-Math.abs(u)*0.22;
        colors.push(tmp.r*edge,tmp.g*edge,tmp.b*edge);
      }
    }
    for(var r2=0;r2<rows;r2++)for(var c2=0;c2<cols;c2++){
      var p0=r2*(cols+1)+c2,p1=p0+1,p2=p0+cols+1,p3=p2+1;
      indices.push(p0,p2,p1,p1,p2,p3);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    return humMesh(geo,new THREE.MeshToonMaterial({vertexColors:true,
      gradientMap:humGradTex(),side:THREE.DoubleSide,
      emissive:new THREE.Color(cTop).multiplyScalar(0.10)}));
  },
  piping:function(points,r,color){
    var curve=new THREE.CatmullRomCurve3(points.map(function(p){
      return new THREE.Vector3(p[0],p[1],p[2]);}));
    return humMesh(new THREE.TubeGeometry(curve,20,r,7),humToon(color));
  },
  gem:function(color,size){
    return humMesh(humGeo("g"+size,function(){
      return new THREE.OctahedronGeometry(size);}),humGemMat(color,0.8));
  },
  star:function(size,color){
    var s=new THREE.Shape();
    for(var i=0;i<10;i++){
      var r=i%2?size*0.45:size,a=i/10*TAU+Math.PI/2;
      var px=Math.cos(a)*r,py=Math.sin(a)*r;
      if(i===0)s.moveTo(px,py);else s.lineTo(px,py);
    }
    s.closePath();
    var geo=humGeo("star"+size,function(){
      return new THREE.ExtrudeGeometry(s,{depth:size*0.3,bevelEnabled:true,
        bevelThickness:size*0.08,bevelSize:size*0.08,bevelSegments:1});});
    return humMesh(geo,humGemMat(color,0.35));
  },
  bow:function(c1,c2,scale,gemColor){
    var b=new THREE.Group();
    [-1,1].forEach(function(sd){
      var wing=H.panel(0.15,0.105,c1,c2,2.2);
      wing.position.set(0.015*sd,0.02,0);
      wing.rotation.z=sd*1.95;wing.rotation.y=sd*0.25;b.add(wing);
      var tail=H.panel(0.16,0.052,c2,c1,1.6);
      tail.position.set(0.035*sd,-0.01,-0.012);
      tail.rotation.z=sd*0.28;b.add(tail);
    });
    b.add(H.sph(0.030,0xc9d4ea,0,0,0.018));
    var bg=H.gem(gemColor||0x2f7bff,0.024);bg.position.z=0.035;b.add(bg);
    b.scale.setScalar(scale||1);
    return b;
  },
  /* ===== 合照精修新增零件（透紗/流蘇/垂飾/招牌飾品） ===== */
  sheerPanel:function(len,w,cTop,cBot,opacity,curve){
    var m=H.panel(len,w,cTop,cBot,curve);
    m.material=humSheer(0,opacity==null?0.45:opacity,true);
    m.renderOrder=2;m.castShadow=false;m.userData.noShadow=true;
    return m;},
  /* 透紗裙層：開口錐筒，樞紐在腰部向下垂（雪鈴/潮歌/星曜長裙外層） */
  sheerSkirt:function(len,rTop,rBot,color,opacity){
    var geo=humGeo("ss"+len+","+rTop+","+rBot,function(){
      var g2=new THREE.CylinderGeometry(rTop,rBot,len,40,3,true);
      g2.translate(0,-len/2,0);return g2;});
    var m=humMesh(geo,humSheer(color,opacity==null?0.4:opacity,false));
    m.scale.z=0.92;m.renderOrder=2;m.castShadow=false;
    m.userData.noShadow=true;return m;},
  /* 流蘇：金帽＋垂穗（緋櫻腰間/雪鈴鈴鐺下） */
  tassel:function(color,capColor,len){
    len=len||0.16;var g=new THREE.Group();
    g.add(H.cyl(0.008,0.008,0.05,capColor,0,-0.025,0,6));
    g.add(H.sph(0.024,capColor,0,-0.055,0,1,0.8,1));
    var fringe=H.cone(0.032,len,color,0,-0.07-len/2,0,12);
    fringe.rotation.x=Math.PI;g.add(fringe);
    g.add(H.torus(0.026,0.006,capColor,0,-0.085,0));
    return g;},
  /* 寶石垂飾：細鍊＋水滴寶石（耳墜/胸飾/髮飾垂珠） */
  gemDrop:function(color,size,chainColor,len){
    size=size||0.03;len=len||0.09;var g=new THREE.Group();
    g.add(H.cyl(0.004,0.004,len,chainColor||0xc9d4ea,0,-len/2,0,5));
    g.add(H.sph(size*0.45,chainColor||0xc9d4ea,0,-len,0));
    var d=H.gem(color,size);d.position.y=-len-size*1.1;d.scale.y=1.45;
    g.add(d);return g;},
  /* 珍珠垂串：由上而下漸大（潮歌腰間/髮飾） */
  pearlString:function(n,size,color){
    n=n||6;size=size||0.018;var g=new THREE.Group();
    for(var i=0;i<n;i++)
      g.add(H.sph(size*(0.75+i*0.09),color||0xfff6ea,0,-i*size*1.9,0));
    return g;},
  /* 腿環：環＋星星/寶石吊墜，掛 leg pivot（嵐音招牌） */
  thighRing:function(color,pendantColor,useStar){
    var g=new THREE.Group();
    g.add(H.torus(0.068,0.011,color,0,0,0));
    var p=useStar?H.star(0.034,pendantColor):H.gem(pendantColor,0.026);
    p.position.set(0,-0.055,0.062);g.add(p);
    g.add(H.cyl(0.004,0.004,0.04,color,0,-0.02,0.062,5));
    return g;},
  /* 綁帶：斜繞數圈（雷音褲腳/小腿紫綁帶） */
  bindings:function(color,r,n){
    r=r||0.058;n=n||3;var g=new THREE.Group();
    for(var i=0;i<n;i++){
      var t=H.torus(r,0.009,color,0,-i*0.045,0);
      t.rotation.x=Math.PI/2+(i%2?0.22:-0.22);g.add(t);}
    var knot=H.box(0.03,0.05,0.014,color,r*0.9,-0.05,0.02);
    knot.rotation.z=0.5;g.add(knot);return g;},
  /* 星星光環：金環＋環上小星＋頂端大星（星曜招牌） */
  halo:function(color,r){
    r=r||0.21;var g=new THREE.Group();
    var ring=H.torus(r,0.011,color,0,0,0);ring.rotation.x=Math.PI/2-0.22;
    g.add(ring);
    for(var i=0;i<5;i++){
      var a=i/5*TAU+0.5;
      var st=H.star(i===2?0.05:0.032,color);
      st.position.set(Math.cos(a)*r,Math.sin(a)*r*0.22+0.01,Math.sin(a)*r*0.97);
      g.add(st);}
    var top=H.star(0.062,color);top.position.set(0,0.075,-r*0.55);g.add(top);
    g.add(H.cyl(0.005,0.005,0.07,color,0,0.03,-r*0.55,5));
    return g;},
  /* 閃電徽（雷音外套/耳機，取代星星） */
  bolt:function(size,color){
    var s=new THREE.Shape();
    var pts=[[0.18,1],[-0.42,0.08],[-0.02,0.08],[-0.20,-1],[0.44,-0.12],[0.02,-0.12]];
    pts.forEach(function(pt,i){
      if(i===0)s.moveTo(pt[0]*size,pt[1]*size);
      else s.lineTo(pt[0]*size,pt[1]*size);});
    s.closePath();
    var geo=humGeo("bolt"+size,function(){
      return new THREE.ExtrudeGeometry(s,{depth:size*0.28,
        bevelEnabled:false});});
    return humMesh(geo,humGemMat(color,0.45));},
  /* 五瓣花（緋櫻櫻花/森蘿花冠） */
  flower:function(petal,center,size){
    size=size||0.035;var g=new THREE.Group();
    for(var i=0;i<5;i++){
      var a=i/5*TAU;
      g.add(H.sph(size,petal,Math.cos(a)*size*1.12,Math.sin(a)*size*1.12,0,
        1,1,0.38));}
    g.add(H.sph(size*0.55,center,0,0,size*0.35));return g;},
  /* 雪花（雪鈴髮飾/裙紋）：六臂＋分叉 */
  snowflake:function(color,size){
    size=size||0.05;var g=new THREE.Group();
    for(var i=0;i<6;i++){
      var a=i/6*TAU,arm=new THREE.Group();arm.rotation.z=a;
      arm.add(H.cyl(0.007,0.007,size*1.7,color,0,size*0.72,0,5));
      [-1,1].forEach(function(sd){
        var br=H.cyl(0.005,0.005,size*0.62,color,
          sd*size*0.20,size*1.05,0,5);
        br.rotation.z=sd*0.8;arm.add(br);});
      g.add(arm);}
    g.add(H.gem(color,size*0.42));return g;},
  /* 葉片（森蘿花冠/領口） */
  leaf:function(color,size){
    size=size||0.06;var g=new THREE.Group();
    var lf=H.cone(size*0.55,size*1.9,color,0,size*0.8,0,8);
    lf.scale.z=0.35;g.add(lf);
    g.add(H.cyl(0.005,0.005,size*1.5,color,0,size*0.7,size*0.1,5));
    return g;},
  /* 捲髮束：螺旋小球串（潮歌/星曜長捲髮、森蘿短捲） */
  curl:function(color,dark,len,side){
    len=len||0.5;side=side||1;var g=new THREE.Group();
    var n=Math.max(4,Math.round(len/0.09));
    for(var i=0;i<n;i++){
      var f=i/(n-1),a=f*5.2*side;
      g.add(H.sph(0.055-0.018*f,i%2?dark:color,
        Math.cos(a)*0.035,-f*len,Math.sin(a)*0.035,0.9,1.15,0.9));}
    return g;},
  /* 燈籠褲腿：蓬鬆褲管＋收口（掛 leg pivot 隨腿擺動，森蘿） */
  lanternLeg:function(color,trim){
    var g=new THREE.Group();
    g.add(H.sph(0.105,color,0,-0.16,0,1,1.25,0.95));
    g.add(H.cyl(0.085,0.062,0.16,color,0,-0.30,0,14));
    g.add(H.torus(0.064,0.016,trim,0,-0.385,0));
    for(var i=0;i<5;i++){
      var a=(i/4-0.5)*2.0;
      g.add(H.sph(0.028,trim,Math.sin(a)*0.062,-0.40,Math.cos(a)*0.058,
        1,0.7,1));}
    return g;},
  /* ===== 髮型零件（座標以 head group 為原點，頭中心 y≈0.20 r≈0.21） ===== */
  hairCap:function(color,dark){
    var g=new THREE.Group();
    var cap=H.sph(0.218,color,0,0.275,-0.045,0.94,0.98,0.96);g.add(cap);
    var back=H.sph(0.208,dark,0,0.20,-0.085,0.92,1.02,0.88);g.add(back);
    var shine=H.sph(0.15,color,0,0.365,0.03,1.0,0.5,0.85);g.add(shine);
    return g;
  },
  bangs:function(color,dark,style){
    var g=new THREE.Group();
    var n=style==="messy"?9:8;
    for(var i=0;i<n;i++){
      var f=n===1?0:(i/(n-1))*2-1;
      var len=style==="hime"?0.17:(style==="side"?0.115+Math.max(0,f)*0.06
        :0.125+((i%2)?0.03:0));
      if(style==="messy")len=0.10+((i*37)%5)*0.016;
      var p=H.panel(len,0.062,i%2?color:dark,color,2.6);
      p.position.set(f*0.14,0.425-Math.abs(f)*0.04,0.165-Math.abs(f)*0.05);
      p.rotation.z=f*0.28;p.rotation.x=-0.14;
      g.add(p);
    }
    var top=H.sph(0.19,color,0,0.385,0.04,0.98,0.58,0.88);g.add(top);
    if(style==="messy"){ /* 呆毛 */
      var ah=H.piping([[0,0.46,0.02],[0.02,0.58,0.0],[0.09,0.62,-0.03]],
        0.012,color);
      g.add(ah);
    }
    return g;
  },
  sideLocks:function(color,len){
    var g=new THREE.Group();
    [-1,1].forEach(function(sd){
      var p=H.panel(len||0.34,0.062,color,color,2.2);
      p.position.set(0.185*sd,0.34,0.085);
      p.rotation.z=sd*0.10;p.rotation.y=sd*0.35;g.add(p);
      var p2=H.panel((len||0.34)*0.72,0.045,color,color,2.4);
      p2.position.set(0.20*sd,0.32,0.02);
      p2.rotation.z=sd*0.16;p2.rotation.y=sd*0.7;g.add(p2);
    });
    return g;
  },
  longBack:function(color,dark,len){
    var pivot=new THREE.Group();pivot.position.set(0,0.42,-0.10);
    var main=H.panel(len||0.85,0.30,dark,color,0.9);
    main.rotation.x=0.06;pivot.add(main);
    [-2,-1,0,1,2].forEach(function(k){
      var strand=H.panel((len||0.85)*(0.90+Math.abs(k)*0.04),0.075,
        k===0?color:dark,color,1.6);
      strand.position.set(k*0.065,0.01,-0.025-Math.abs(k)*0.008);
      strand.rotation.z=k*0.055;pivot.add(strand);
    });
    return pivot;
  },
  twinTail:function(color,dark,side,len){
    var pivot=new THREE.Group();
    pivot.position.set(0.20*side,0.40,-0.02);
    pivot.add(H.sph(0.075,color,0,0,0));
    var main=H.panel(len||0.62,0.135,color,dark,1.1);
    main.position.set(0.03*side,-0.02,-0.02);
    main.rotation.z=side*0.18;pivot.add(main);
    var sub=H.panel((len||0.62)*0.8,0.08,dark,color,1.5);
    sub.position.set(0.07*side,-0.03,0.03);
    sub.rotation.z=side*0.30;pivot.add(sub);
    return pivot;
  },
  ponytail:function(color,dark,len){
    var pivot=new THREE.Group();pivot.position.set(0,0.47,-0.10);
    pivot.add(H.sph(0.08,color,0,0,0));
    var main=H.panel(len||0.7,0.15,color,dark,1.0);
    main.position.z=-0.03;main.rotation.x=0.16;pivot.add(main);
    var sub=H.panel((len||0.7)*0.82,0.085,dark,color,1.4);
    sub.position.set(0.05,-0.02,0.01);sub.rotation.z=0.12;pivot.add(sub);
    return pivot;
  },
  bun:function(color,dark,side){
    var g=new THREE.Group();
    g.position.set(0.16*side,0.46,-0.01);
    g.add(H.sph(0.095,color,0,0,0,1,0.92,1));
    g.add(H.torus(0.07,0.02,dark,0,-0.05,0));
    return g;
  },
  shortBack:function(color,dark){
    var g=new THREE.Group();
    var back=H.sph(0.22,dark,0,0.22,-0.07,0.96,1.02,0.92);g.add(back);
    for(var i=0;i<7;i++){
      var a=(i/6-0.5)*2.2;
      var spike=H.cone(0.05,0.17,i%2?color:dark,
        Math.sin(a)*0.185,0.10,-Math.cos(a)*0.10-0.06,8);
      spike.scale.z=0.55;spike.rotation.x=2.75;spike.rotation.z=-a*0.5;
      g.add(spike);
    }
    return g;
  }
};

/* ===== 臉部精繪（1024px Canvas，開眼/眨眼兩張，tick 切換） =====
   眼睛有神關鍵：大虹膜漸層＋深色外圈＋放射紋＋上瞼陰影＋
   雙高光＋星芒＋粗上眼線飛揚眼尾＋下睫毛＋眉毛＋腮紅。 */
function humFaceTexture(def,blink){
  var eye=def.eye||{dark:"#06145c",mid:"#1557e8",light:"#4fc4ff"};
  function cssCol(v){return typeof v==="number"
    ?"#"+("000000"+v.toString(16)).slice(-6):v;}
  eye={dark:cssCol(eye.dark),mid:cssCol(eye.mid),light:cssCol(eye.light)};
  var c=document.createElement("canvas");c.width=1024;c.height=1024;
  var x=c.getContext("2d");
  x.clearRect(0,0,1024,1024);
  function drawEye(cx,cy,dir){
    x.save();x.translate(cx,cy);x.scale(dir*1.18,1.22);
    if(blink){
      x.beginPath();
      x.moveTo(-112,30);
      x.quadraticCurveTo(-28,-84,62,-62);
      x.quadraticCurveTo(106,-48,124,4);
      x.strokeStyle="#241a2e";x.lineWidth=26;x.lineCap="round";x.stroke();
      x.lineWidth=10;
      [[92,-36,122,-62],[50,-58,66,-90]].forEach(function(l){
        x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();
      });
      x.restore();return;
    }
    /* 眼影 */
    var shadow=x.createRadialGradient(0,-100,10,0,-100,175);
    shadow.addColorStop(0,"rgba(255,170,195,.20)");
    shadow.addColorStop(1,"rgba(255,170,195,0)");
    x.fillStyle=shadow;
    x.beginPath();x.ellipse(0,-84,160,112,0,0,TAU);x.fill();
    function almond(){
      x.beginPath();
      x.moveTo(-122,28);
      x.quadraticCurveTo(-92,-108,14,-126);
      x.quadraticCurveTo(100,-118,127,-22);
      x.quadraticCurveTo(92,88,-8,100);
      x.quadraticCurveTo(-94,94,-122,28);
      x.closePath();
    }
    almond();
    var sclera=x.createLinearGradient(0,-126,0,104);
    sclera.addColorStop(0,"#eef2ff");sclera.addColorStop(0.45,"#ffffff");
    sclera.addColorStop(1,"#ffe9ec");
    x.fillStyle=sclera;x.fill();
    x.save();almond();x.clip();
    var iris=x.createLinearGradient(0,-136,0,126);
    iris.addColorStop(0,eye.dark);iris.addColorStop(0.38,eye.mid);
    iris.addColorStop(0.78,eye.light);iris.addColorStop(1,"#dff6ff");
    x.beginPath();x.ellipse(4,-6,92,124,0,0,TAU);
    x.fillStyle=iris;x.fill();
    x.beginPath();x.ellipse(4,-6,86,120,0,0,TAU);
    x.lineWidth=11;x.strokeStyle=eye.dark;x.stroke();
    x.beginPath();x.ellipse(4,8,58,88,0,0,TAU);
    x.lineWidth=7;x.strokeStyle="rgba(255,255,255,.5)";x.stroke();
    x.strokeStyle="rgba(255,255,255,.35)";x.lineWidth=3.5;
    for(var ri=0;ri<16;ri++){
      var ra=ri/16*TAU;
      x.beginPath();
      x.moveTo(4+Math.cos(ra)*38,-6+Math.sin(ra)*60);
      x.lineTo(4+Math.cos(ra)*78,-6+Math.sin(ra)*110);
      x.stroke();
    }
    var pupil=x.createRadialGradient(4,-10,4,4,-6,76);
    pupil.addColorStop(0,"#1c1440");pupil.addColorStop(1,"#05030f");
    x.beginPath();x.ellipse(4,-6,34,72,0,0,TAU);
    x.fillStyle=pupil;x.fill();
    var lid=x.createLinearGradient(0,-136,0,-24);
    lid.addColorStop(0,"rgba(10,8,40,.68)");
    lid.addColorStop(1,"rgba(10,8,40,0)");
    x.fillStyle=lid;
    x.beginPath();x.ellipse(4,-70,90,74,0,0,TAU);x.fill();
    var glow=x.createRadialGradient(4,100,4,4,100,70);
    glow.addColorStop(0,"rgba(255,255,255,.5)");
    glow.addColorStop(1,"rgba(255,255,255,0)");
    x.fillStyle=glow;
    x.beginPath();x.ellipse(4,98,64,34,0,0,TAU);x.fill();
    x.fillStyle="rgba(255,255,255,.98)";
    x.beginPath();x.ellipse(-30,-54,20,26,-0.35,0,TAU);x.fill();
    x.beginPath();x.ellipse(36,48,13,16,0.3,0,TAU);x.fill();
    x.beginPath();x.arc(-50,20,9.5,0,TAU);x.fill();
    x.beginPath();x.arc(50,-76,7,0,TAU);x.fill();
    x.save();x.translate(44,-42);x.rotate(0.4);
    x.beginPath();
    x.moveTo(0,-23);x.quadraticCurveTo(3.5,-3.5,23,0);
    x.quadraticCurveTo(3.5,3.5,0,23);x.quadraticCurveTo(-3.5,3.5,-23,0);
    x.quadraticCurveTo(-3.5,-3.5,0,-23);
    x.closePath();x.fillStyle="rgba(255,255,255,.92)";x.fill();
    x.restore();x.restore();
    /* 下眼線＋下睫毛 */
    x.beginPath();
    x.moveTo(-106,50);
    x.quadraticCurveTo(-32,110,60,96);
    x.quadraticCurveTo(98,82,120,30);
    x.quadraticCurveTo(94,100,42,114);
    x.quadraticCurveTo(-48,118,-106,64);
    x.closePath();
    x.fillStyle="rgba(150,80,90,.55)";x.fill();
    x.strokeStyle="rgba(36,26,46,.85)";x.lineWidth=6;x.lineCap="round";
    [[74,94,92,116],[40,106,50,128],[2,110,4,132]].forEach(function(l){
      x.beginPath();x.moveTo(l[0],l[1]);x.lineTo(l[2],l[3]);x.stroke();
    });
    /* 上眼線＋飛揚眼尾睫毛 */
    x.beginPath();
    x.moveTo(-128,38);
    x.quadraticCurveTo(-92,-122,14,-142);
    x.quadraticCurveTo(92,-136,132,-40);
    x.quadraticCurveTo(156,-64,174,-100);
    x.quadraticCurveTo(144,-26,120,-8);
    x.quadraticCurveTo(70,-96,-2,-102);
    x.quadraticCurveTo(-84,-90,-112,48);
    x.closePath();
    x.fillStyle="#1d1428";x.fill();
    [[[122,-60],[178,-108],[132,-30]],
     [[106,-88],[152,-144],[116,-60]],
     [[84,-110],[110,-166],[92,-88]]].forEach(function(sp){
      x.beginPath();
      x.moveTo(sp[0][0],sp[0][1]);x.lineTo(sp[1][0],sp[1][1]);
      x.lineTo(sp[2][0],sp[2][1]);x.closePath();x.fill();
    });
    /* 雙眼皮褶線 */
    x.beginPath();
    x.moveTo(-98,-98);
    x.quadraticCurveTo(-20,-170,76,-146);
    x.quadraticCurveTo(110,-132,130,-102);
    x.strokeStyle="rgba(170,110,110,.5)";x.lineWidth=7;x.lineCap="round";
    x.stroke();
    x.restore();
  }
  function brow(cx,dir,color){
    x.save();x.translate(cx,296);x.scale(dir,1);
    x.beginPath();
    x.moveTo(-104,16);
    x.quadraticCurveTo(-30,-26,72,-14);
    x.quadraticCurveTo(104,-8,122,8);
    x.strokeStyle=color;x.lineWidth=15;x.lineCap="round";x.stroke();
    x.restore();
  }
  function blush(cx,cy){
    var b=x.createRadialGradient(cx,cy,6,cx,cy,100);
    b.addColorStop(0,"rgba(255,110,145,.46)");
    b.addColorStop(0.65,"rgba(255,160,175,.15)");
    b.addColorStop(1,"rgba(255,160,175,0)");
    x.fillStyle=b;
    x.beginPath();x.ellipse(cx,cy,102,56,-0.12,0,TAU);x.fill();
    x.strokeStyle="rgba(255,120,150,.4)";x.lineWidth=6;x.lineCap="round";
    for(var hi=0;hi<3;hi++){
      x.beginPath();
      x.moveTo(cx-44+hi*36,cy+16);x.lineTo(cx-22+hi*36,cy-15);x.stroke();
    }
  }
  var browColor=def.browColor||"rgba(70,45,40,.85)";
  brow(352,-1,browColor);brow(672,1,browColor);
  drawEye(352,472,-1);drawEye(672,472,1);
  blush(238,648);blush(786,648);
  /* 小鼻子（柔和陰影＋高光點） */
  x.strokeStyle="rgba(190,120,105,.75)";x.lineWidth=7;x.lineCap="round";
  x.beginPath();x.moveTo(516,612);
  x.quadraticCurveTo(507,642,513,656);x.stroke();
  x.fillStyle="rgba(255,255,255,.7)";
  x.beginPath();x.ellipse(501,632,6,10,-0.3,0,TAU);x.fill();
  /* 嘴：小巧微笑唇 */
  var lip=def.lipColor||"#d94f6a";
  x.beginPath();
  x.moveTo(476,716);
  x.quadraticCurveTo(496,704,512,714);
  x.quadraticCurveTo(528,704,548,716);
  x.quadraticCurveTo(534,744,512,746);
  x.quadraticCurveTo(490,744,476,716);
  x.closePath();
  var lipGrad=x.createLinearGradient(0,702,0,746);
  lipGrad.addColorStop(0,lip);lipGrad.addColorStop(1,"#ff9eb5");
  x.fillStyle=lipGrad;x.fill();
  x.fillStyle="rgba(255,255,255,.75)";
  x.beginPath();x.ellipse(502,732,13,5,-0.2,0,TAU);x.fill();
  x.strokeStyle="rgba(150,50,70,.8)";x.lineWidth=5;x.lineCap="round";
  x.beginPath();x.moveTo(476,716);
  x.quadraticCurveTo(512,752,562,738);x.stroke();
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
  return tex;
}

/* ===== 共用人體骨架 =====
   def.outfit 決定服裝大類，def.build(H,rig) 加髮型/髮飾/專屬件。
   回傳 rig（含 animate 需要的全部樞紐與 flow/tails/skirt/cape/gem）。 */
function buildHumanoid(def){
  var o=def.outfit||{};
  var skin=def.skin||0xffe3d0,skinShade=def.skinShade||0xf5c9ae;
  var bld=def.bodyBuild||def.build||{};
  var shoulderW=bld.shoulder||1,hipW=bld.hip||1;
  var g=new THREE.Group();
  var flow=[];
  function addFlow(obj,phase,k){
    flow.push({obj:obj,phase:phase,k:k==null?1:k,
      baseX:obj.rotation.x,baseZ:obj.rotation.z});
  }
  var hips=new THREE.Group();hips.position.y=0.98;g.add(hips);

  /* 腿：依服裝分褲裝/襪/裸腿＋鞋 */
  function leg(side){
    var pivot=new THREE.Group();pivot.position.set(0.10*hipW*side,0,0);
    var pants=o.skirtType==="pants";
    var sockStyle=o.sockStyle||"thigh"; /* thigh過膝/knee及膝/ankle短襪 */
    pivot.add(H.sph(0.078,pants?o.skirt:skin,0,-0.04,0,1,0.95,0.92));
    pivot.add(H.cyl(0.064,0.050,0.42,pants?o.skirt:(o.thigh||skin),
      0,-0.25,0,14));
    if(!pants&&o.sock&&sockStyle==="thigh"){
      pivot.add(H.cyl(0.056,0.052,0.30,o.sock,0,-0.34,0,14));
      pivot.add(H.cyl(0.060,0.058,0.035,o.sock,0,-0.20,0,14));
      pivot.add(H.torus(0.056,0.009,o.sockTrim||o.trim||0xe6b355,0,-0.225,0));
    }
    var shin=new THREE.Group();shin.position.set(0,-0.46,0);pivot.add(shin);
    shin.add(H.sph(0.048,pants?o.skirt:skin,0,0,0));
    var shinCol=pants?o.skirtDark:((o.sock&&sockStyle!=="ankle")?o.sock:skin);
    shin.add(H.cyl(0.048,0.037,0.38,shinCol,0,-0.19,0,14));
    if(!pants&&o.sock&&sockStyle==="knee"){
      shin.add(H.cyl(0.054,0.052,0.04,o.sock,0,-0.03,0,14));
      shin.add(H.torus(0.053,0.008,o.sockTrim||o.trim||0xe6b355,0,-0.055,0));
    }
    if(!pants&&o.sock&&sockStyle==="ankle"){
      shin.add(H.cyl(0.044,0.040,0.15,o.sock,0,-0.335,0,14));
      shin.add(H.torus(0.045,0.007,o.sockTrim||o.trim||0xe6b355,0,-0.27,0));
    }
    if(pants||o.boot)
      shin.add(H.cyl(0.054,0.048,o.bootLen||0.16,o.boot||o.shoe,
        0,-0.46+(o.bootLen||0.16)/2+0.04,0,14));
    var foot=H.sph(0.075,o.shoe||0x23242e,0,-0.445,0.045,0.74,0.46,1.4);
    shin.add(foot);
    shin.add(H.box(0.095,0.022,0.24,0x14151c,0,-0.488,0.04));
    var buckle=H.gem(o.trim||0xe6b355,0.017);
    buckle.position.set(0,-0.41,0.085);buckle.scale.set(1.25,0.8,0.6);
    shin.add(buckle);
    hips.add(pivot);return {pivot:pivot,shin:shin};
  }
  var legLObj=leg(-1),legRObj=leg(1);

  /* 下身：百褶裙/短裙/長裙/法袍/褲裝腰飾（skirt 群組供動畫張開） */
  var skirt=new THREE.Group();hips.add(skirt);
  (function lowerGarment(){
    var type=o.skirtType||"pleated";
    if(type==="shorts"){ /* 燈籠短褲腰頭（褲腿在角色 build 掛 leg） */
      skirt.add(H.cyl(0.175*hipW,0.195*hipW,0.22,o.skirt,0,0.05,0,18));
      var sHem=H.torus(0.19*hipW,0.014,o.trim||0xe6b355,0,-0.055,0);
      sHem.scale.set(1,0.9,1);skirt.add(sHem);
      return;
    }
    if(type==="pants"){
      skirt.add(H.cyl(0.175*hipW,0.19*hipW,0.20,o.skirt,0,0.06,0,18));
      if(o.pantsSash===false)return;
      [-1,1].forEach(function(sd){
        var sash=H.panel(0.42,0.10,o.accent,o.skirtDark,1.2);
        sash.position.set(0.13*sd,0.10,-0.15);
        sash.rotation.z=sd*0.16;skirt.add(sash);addFlow(sash,sd*1.7,0.7);
      });
      return;
    }
    var len=type==="long"||type==="robe"?0.78:(type==="short"?0.28:0.38);
    var rings=6,segs=72,positions=[],colors=[],indices=[];
    var cA=new THREE.Color(o.skirt),cB=new THREE.Color(o.skirtDark),
        cC=new THREE.Color(o.trim||o.skirt),tmp=new THREE.Color();
    var pleats=type==="pleated"?14:7;
    for(var ri=0;ri<=rings;ri++){
      var t=ri/rings,y=0.15-t*len;
      var baseR=(0.185+t*t*(type==="long"||type==="robe"?0.17:0.19))*hipW;
      for(var si=0;si<=segs;si++){
        var a=si/segs*TAU,pleat=Math.cos(a*pleats);
        var r=baseR+pleat*0.016*t;
        positions.push(Math.sin(a)*r,y+Math.abs(pleat)*0.007*t,
          Math.cos(a)*r*0.92);
        tmp.copy(cB).lerp(cA,0.5+0.5*pleat);
        if(t>0.86)tmp.lerp(cC,(t-0.86)*2.4);
        colors.push(tmp.r,tmp.g,tmp.b);
      }
    }
    for(var r2=0;r2<rings;r2++)for(var s2=0;s2<segs;s2++){
      var p0=r2*(segs+1)+s2,p1=p0+1,p2=p0+segs+1,p3=p2+1;
      indices.push(p0,p2,p1,p1,p2,p3);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    skirt.add(humMesh(geo,new THREE.MeshToonMaterial({vertexColors:true,
      gradientMap:humGradTex(),side:THREE.DoubleSide})));
    var hemY=0.15-len+0.02,hemR=(0.185+(type==="long"||type==="robe"?0.17:0.19))*hipW;
    var hem=H.torus(hemR,0.009,o.trim||0xe6b355,0,hemY,0);
    hem.scale.set(1,0.92,1);skirt.add(hem);
    if(o.sheerSkirt){ /* 長裙透紗外層（比內裙略長，腿部若隱若現） */
      var sheer=H.sheerSkirt(len+0.07,0.20*hipW,0.42*hipW,
        o.sheerSkirt,o.sheerOpacity==null?0.38:o.sheerOpacity);
      sheer.position.y=0.16;skirt.add(sheer);
    }
    if(type==="pleated"||type==="short")
      for(var li=0;li<18;li++){
        var la=li/18*TAU;
        skirt.add(H.sph(0.026,0xffffff,Math.sin(la)*hemR,hemY-0.015,
          Math.cos(la)*hemR*0.92,1,0.7,1));
      }
  })();
  var skirtTrim=H.torus(0.185*hipW,0.018,o.topDark||o.skirtDark,0,0.165,0);
  hips.add(skirtTrim);
  /* 腰帶＋腰飾寶石 */
  hips.add(H.cyl(0.178*hipW,0.188*hipW,0.07,o.topDark||o.skirtDark,0,0.17,0,18));
  if(o.beltGem!==false){
    var beltGem=H.gem(o.accent||0x2f7bff,0.032);
    beltGem.position.set(0,0.17,0.175);hips.add(beltGem);
  }

  /* 軀幹：修身 lathe＋前襟/領口/腰線裝飾 */
  var torso=new THREE.Group();torso.position.y=0.14;hips.add(torso);
  var profile=[[0.160,-0.04],[0.168,0.04],[0.134,0.18],[0.132,0.30],
               [0.158,0.42],[0.146,0.52],[0.102,0.59],[0.056,0.63]]
    .map(function(p){return new THREE.Vector2(p[0]*shoulderW,p[1]);});
  var bodiceGeo=new THREE.LatheGeometry(profile,26);
  humVgrad(bodiceGeo,o.top,o.topDark,0.63,-0.04);
  var bodice=humMesh(bodiceGeo,new THREE.MeshToonMaterial(
    {vertexColors:true,gradientMap:humGradTex()}));
  bodice.scale.z=0.78;torso.add(bodice);
  if(o.chest!==false){ /* 前襟淺色片 */
    var s=new THREE.Shape();
    s.moveTo(-0.070,0);s.lineTo(0.070,0);
    s.quadraticCurveTo(0.056,-0.20,0.012,-0.36);
    s.lineTo(-0.012,-0.36);
    s.quadraticCurveTo(-0.056,-0.20,-0.086,0);
    var cg=new THREE.ShapeGeometry(s,8),cp=cg.attributes.position;
    for(var ci=0;ci<cp.count;ci++)cp.setZ(ci,-cp.getX(ci)*cp.getX(ci)*2.4);
    cg.computeVertexNormals();
    humVgrad(cg,o.chestColor||0xf7f8ff,o.chestShade||0xdfe6f5,0,-0.36);
    var chest=humMesh(cg,new THREE.MeshToonMaterial({vertexColors:true,
      gradientMap:humGradTex(),side:THREE.DoubleSide}),0,0.585,0.128);
    chest.rotation.x=-0.05;torso.add(chest);
    torso.add(H.piping([[-0.092,0.575,0.112],[-0.047,0.41,0.134],
      [-0.008,0.26,0.124]],0.008,o.trim||0xe6b355));
    torso.add(H.piping([[0.092,0.575,0.112],[0.047,0.41,0.134],
      [0.008,0.26,0.124]],0.008,o.trim||0xe6b355));
  }
  [-1,1].forEach(function(sd){ /* 領片 */
    var col=H.panel(0.11,0.085,o.chestColor||0xf7f8ff,
      o.chestShade||0xdfe6f5,2.6);
    col.position.set(0.054*sd,0.625,0.082);
    col.rotation.z=sd*0.55;col.rotation.y=sd*0.35;col.rotation.x=-0.25;
    torso.add(col);
  });
  torso.add(H.cyl(0.048,0.056,0.15,skin,0,0.63,0,12)); /* 脖子 */
  var gem=H.gem(o.gem||o.accent||0xe0344a,o.gemSize||0.04);
  gem.position.set(0,0.525,0.148);gem.scale.y=1.3;torso.add(gem);
  var gemRing=H.torus(0.046,0.008,o.trim||0xe6b355,0,0.525,0.148);
  gemRing.rotation.x=0;torso.add(gemRing);

  /* 斗篷/披風（cape 樞紐隨速度飄；防具斗篷可換色） */
  var cape=new THREE.Group();cape.position.set(0,0.54,-0.11);torso.add(cape);
  var capeLen=o.capeLen==null?0.62:o.capeLen;
  var capeW=o.capeW||0.50;
  var capePanelLen=Math.max(capeLen,0.01); /* capeLen:0 時避免零長 panel 產生 NaN 幾何 */
  var cloak=o.capeSheer?H.sheerPanel(capePanelLen,capeW,
      o.cape||o.top,o.capeDark||o.topDark,o.capeSheer,0.85)
    :H.panel(capePanelLen,capeW,o.cape||o.top,o.capeDark||o.topDark,0.85);
  if(capeLen<=0)cape.visible=false; /* capeLen:0 = 不要斗篷（緋櫻/雷音） */
  cloak.position.z=-0.04;cloak.rotation.x=0.10;cape.add(cloak);
  var cloakTrim=o.capeSheer?H.sheerPanel(capePanelLen+0.03,capeW+0.03,
      0xffffff,0xdfe8fb,Math.min(0.6,o.capeSheer+0.12),0.85)
    :H.panel(capePanelLen+0.03,capeW+0.03,0xffffff,0xdfe8fb,0.85);
  cloakTrim.position.set(0,-0.008,-0.055);cloakTrim.rotation.x=0.10;
  cape.add(cloakTrim);
  var cloakIn=o.capeSheer?H.sheerPanel(capePanelLen*0.86,capeW-0.08,
      o.capeDark||o.topDark,o.accent||o.top,o.capeSheer,0.9)
    :H.panel(capePanelLen*0.86,capeW-0.08,o.capeDark||o.topDark,
    o.accent||o.top,0.9);
  cloakIn.position.set(0,-0.02,-0.058);cloakIn.rotation.x=0.13;
  cape.add(cloakIn);
  var cloakGems=[];
  [-1,1].forEach(function(sd){
    cape.add(H.sph(0.026,o.trim||0xe6b355,0.16*sd,0.02,0.03,1,1,0.6));
    var cg2=H.gem(o.accent||0x2f7bff,0.018);
    cg2.position.set(0.16*sd,0.02,0.05);cape.add(cg2);cloakGems.push(cg2);
  });
  if(o.furCollar){
    var fur=H.torus(0.148,0.05,0xffffff,0,0.55,-0.01);
    fur.scale.set(1,0.88,1);fur.rotation.x=Math.PI/2-0.28;torso.add(fur);
    for(var fi=0;fi<14;fi++){
      var fa=fi/14*TAU;
      torso.add(H.sph(0.037,0xffffff,Math.sin(fa)*0.155,
        0.55+Math.cos(fa)*0.026,Math.cos(fa)*0.13-0.01,1,0.85,1));
    }
  }
  /* 腰後蝴蝶結＋雙飄帶（tails 樞紐：動畫彈簧擺動） */
  if(o.backBow!==false){
    var backBow=H.bow(o.top,o.accent||o.top,0.95,o.gem||o.accent);
    backBow.position.set(0,0.20,-0.185);backBow.rotation.y=Math.PI;
    hips.add(backBow);
  }
  var tails=[];
  [-1,1].forEach(function(sd,i){
    var rib=new THREE.Group();rib.position.set(0.07*sd,0.18,-0.19);
    if(o.backBow!==false){
      var rp=H.panel(0.46,0.085,sd<0?o.top:(o.accent||o.top),
        sd<0?(o.accent||o.top):o.top,1.1);
      rp.rotation.x=0.10;rib.add(rp);
    }
    rib.rotation.z=sd*0.14;
    hips.add(rib);tails.push(rib);
  });

  /* 手臂：袖型依服裝，前臂肌膚＋手掌 */
  function arm(side){
    var pivot=new THREE.Group();
    pivot.position.set(0.20*shoulderW*side,0.47,0);
    pivot.add(H.sph(0.060,o.bareShoulder?skin:o.top,0,0.01,0,1,0.95,0.95));
    var sleeve=o.sleeve||"puff";
    if(sleeve==="puff"){
      pivot.add(H.sph(0.082,o.top,0.012*side,-0.055,0,1,1.12,1));
      pivot.add(H.cyl(0.062,0.057,0.09,o.chestColor||0xf7f8ff,
        0.008*side,-0.145,0,14));
      pivot.add(H.torus(0.059,0.012,o.trim||0xe6b355,0.008*side,-0.185,0));
      pivot.add(H.cyl(0.046,0.042,0.16,skin,0,-0.21,0,12));
    }else if(sleeve==="armor"){
      pivot.add(H.sph(0.095,o.topDark,0.02*side,-0.02,0,1.05,0.9,1.05));
      pivot.add(H.sph(0.07,o.trim||0xe6b355,0.03*side,0.045,0,1,0.55,1));
      pivot.add(H.cyl(0.058,0.05,0.24,o.top,0,-0.17,0,14));
      pivot.add(H.torus(0.055,0.011,o.trim||0xe6b355,0,-0.28,0));
    }else if(sleeve==="wide"){ /* 和風寬袖（緋櫻紅黑） */
      var ws=H.panel(0.40,0.24,o.top,o.sleeveDark||o.accent||o.topDark,1.0);
      ws.position.set(0.04*side,-0.02,-0.01);
      ws.rotation.z=side*0.22;pivot.add(ws);addFlow(ws,side*2.1,0.55);
      var wsTrim=H.panel(0.42,0.25,o.trim||0xe6b355,o.trim||0xe6b355,1.0);
      wsTrim.position.set(0.04*side,-0.035,-0.022);
      wsTrim.rotation.z=side*0.22;pivot.add(wsTrim);
      pivot.add(H.cyl(0.044,0.040,0.22,skin,0,-0.17,0,12));
    }else if(sleeve==="sheer"){ /* 透紗喇叭袖（雪鈴/潮歌/星曜） */
      pivot.add(H.cyl(0.044,0.040,0.24,skin,0,-0.15,0,12));
      var sh=H.sheerPanel(0.42,0.20,o.sleeveColor||o.top,
        o.sleeveDark||o.topDark,0.42,1.1);
      sh.position.set(0.03*side,-0.03,-0.015);
      sh.rotation.z=side*0.16;pivot.add(sh);addFlow(sh,side*2.3,0.5);
      pivot.add(H.torus(0.048,0.010,o.trim||0xe6b355,0,-0.06,0));
    }else if(sleeve==="jacket"){ /* 短外套袖（雷音紫黑） */
      pivot.add(H.cyl(0.062,0.054,0.20,o.top,0,-0.11,0,14));
      pivot.add(H.torus(0.056,0.012,o.trim||0x9b5cff,0,-0.20,0));
      pivot.add(H.cyl(0.042,0.039,0.12,skin,0,-0.23,0,12));
    }else if(sleeve==="coat"){ /* 長外套袖（岩守棕金） */
      pivot.add(H.cyl(0.060,0.050,0.26,o.top,0,-0.14,0,14));
      pivot.add(H.torus(0.052,0.011,o.trim||0xe6b355,0,-0.25,0));
      pivot.add(H.cyl(0.052,0.048,0.07,o.topDark,0,-0.245,0,14));
    }else{ /* long */
      pivot.add(H.cyl(0.056,0.048,0.27,o.top,0,-0.14,0,14));
      pivot.add(H.torus(0.05,0.011,o.trim||0xe6b355,0,-0.26,0));
    }
    var fore=new THREE.Group();fore.position.set(0,-0.28,0);pivot.add(fore);
    fore.add(H.sph(0.042,sleeve==="armor"?o.top:skin,0,0,0));
    fore.add(H.cyl(0.039,0.035,0.18,sleeve==="armor"?o.topDark:skin,
      0,-0.09,0,12));
    if(sleeve!=="armor")
      fore.add(H.torus(0.04,0.006,o.trim||0xe6b355,0,-0.16,0));
    var hand=H.sph(0.052,skin,0,-0.225,0.006,0.9,1.05,0.95);fore.add(hand);
    [-0.02,0,0.02].forEach(function(tx){
      fore.add(H.sph(0.011,skinShade,tx,-0.265,0.028,1,1.3,0.7));
    });
    pivot.rotation.z=0.13*side;
    torso.add(pivot);return {pivot:pivot,fore:fore};
  }
  var armLObj=arm(-1),armRObj=arm(1);

  /* 頭部：人類臉型（圓潤下巴）＋耳朵＋臉部精繪貼圖 */
  var headG=new THREE.Group();headG.position.y=0.68;torso.add(headG);
  headG.scale.setScalar(def.headScale||0.93); /* 頭身比向合照修長少女/少年 */
  var headR=0.21,headSX=0.92,headSY=1.06,headSZ=0.94,headCY=0.20;
  /* 自訂頭型：球體逐頂點變形——下半臉收窄成下巴、臉頰保留弧度、
     正面略平讓臉貼圖貼合；不再用球頭＋下巴球雙球疊加 */
  function jawFactor(ny){ /* ny=-1..1，越往下巴越窄 */
    var t=clamp((-ny-0.05)/0.95,0,1);
    return 1-0.42*t*t*(3-2*t);
  }
  var headGeo=humGeo("humHead",function(){
    var geo=new THREE.SphereGeometry(headR,40,30);
    var pos=geo.attributes.position;
    for(var i=0;i<pos.count;i++){
      var px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);
      var ny=py/headR,jf=jawFactor(ny);
      px*=headSX*jf;
      pz*=headSZ*(0.82+0.18*jf);
      if(pz>0)pz*=0.94; /* 臉面略平 */
      py*=headSY*(ny<0?1.10:0.98); /* 下巴拉長一點、頭頂收 */
      pos.setXYZ(i,px,py,pz);
    }
    geo.computeVertexNormals();
    return geo;
  });
  var head=humMesh(headGeo,humToon(skin),0,headCY,0);
  head.material=humToon(skin).clone();
  head.material.emissive=new THREE.Color(skinShade);
  head.material.emissiveIntensity=0.16;
  headG.add(head);
  [-1,1].forEach(function(sd){
    headG.add(H.sph(0.040,skin,0.182*sd,0.20,0,0.42,0.78,0.62)); /* 耳朵 */
    headG.add(H.sph(0.020,0xffb3c6,0.192*sd,0.20,0.012,0.32,0.58,0.48));
  });
  var faceMat=new THREE.MeshBasicMaterial({map:humFaceTexture(def,false),
    transparent:true,depthWrite:false,side:THREE.DoubleSide});
  var faceBlinkTex=humFaceTexture(def,true),faceOpenTex=faceMat.map;
  (function facePatch(){
    var thetaMax=0.74,yTop=0.165,yBot=-0.20,segU=44,segV=30;
    var positions=[],uvs=[],indices=[];
    for(var vi=0;vi<=segV;vi++){
      var fv=vi/segV,y=yTop+(yBot-yTop)*fv;
      var yn=clamp(y/(headR*headSY*1.04),-1,1);
      var ring=Math.sqrt(Math.max(0.02,1-yn*yn));
      var jf=jawFactor(yn);
      for(var ui=0;ui<=segU;ui++){
        var fu=ui/segU,th=(fu*2-1)*thetaMax;
        positions.push((headR*headSX*jf+0.004)*ring*Math.sin(th),headCY+y,
          (headR*headSZ*(0.82+0.18*jf)*0.94+0.004)*ring*Math.cos(th));
        uvs.push(fu,1-fv);
      }
    }
    for(var v2=0;v2<segV;v2++)for(var u2=0;u2<segU;u2++){
      var p0=v2*(segU+1)+u2,p1=p0+1,p2=p0+segU+1,p3=p2+1;
      indices.push(p0,p1,p2,p1,p3,p2);
    }
    var geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);geo.computeVertexNormals();
    var face=new THREE.Mesh(geo,faceMat);
    face.renderOrder=3;face.userData.noShadow=true;
    headG.add(face);
  })();

  var rig={group:g,hips:hips,torso:torso,head:headG,
    armL:armLObj.pivot,armR:armRObj.pivot,
    foreL:armLObj.fore,foreR:armRObj.fore,
    legL:legLObj.pivot,legR:legRObj.pivot,
    shinL:legLObj.shin,shinR:legRObj.shin,
    skirt:skirt,skirtTrim:skirtTrim,cape:cape,gem:gem,tails:tails,
    cloak:cloak,cloakIn:cloakIn,cloakGems:cloakGems,
    flow:flow,addFlow:addFlow,def:def};
  /* 角色專屬造型（髮型/髮飾/專屬件） */
  if(typeof def.build==="function")def.build(H,rig);
  g.traverse(function(ob){
    if(ob.isMesh&&!ob.userData.noShadow)ob.castShadow=true;});
  var blinkState=false;
  rig.tick=function(t,dt,run,runAmp,dashing){
    var cyc=t%3.6;
    var closed=cyc<0.13||(cyc>0.24&&cyc<0.34&&Math.floor(t/3.6)%3===2);
    if(closed!==blinkState){
      blinkState=closed;
      faceMat.map=closed?faceBlinkTex:faceOpenTex;
      faceMat.needsUpdate=true;
    }
  };
  rig.dispose=function(){
    g.traverse(function(ob){
      if(ob.geometry&&!ob.geometry.userData.humShared)ob.geometry.dispose();
      if(ob.material&&ob.material.map&&ob.material!==faceMat)
        ob.material.map.dispose();
    });
    faceOpenTex.dispose();faceBlinkTex.dispose();faceMat.dispose();
  };
  return rig;
}
