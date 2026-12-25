/* 《蒼嵐物語》js/world/village.js — 風鈴村/NPC（由 js/world.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 風鈴村城鎮＋動物 NPC =================
   神像東南方的城鎮：南城門雙塔拱門＋城牆段落、南北主街道石板路、
   中央廣場噴泉、街道兩排連棟商店房屋、鐵匠鋪/雜貨店建築、風車塔、
   路燈花圃攤位、旗幟炊煙；五位動物村民分布街道廣場，靠近按 F／點提示對話。
   建築全部碰撞、街道淨空可走；安全區半徑涵蓋全城（CFG.world.villageR）。
   共用幾何/材質（decor 快取）、全城只用一盞暖光，不爆燈光數量。 */
var VILLAGE={x:26,z:20};
var villageFlags=[],villageSmoke=[],villageGlows=[],npcs=[],npcNear=null,npcDialogNpc=null;
function nameplateSprite(name,title){
  var c=document.createElement("canvas");c.width=384;c.height=128;
  var g=c.getContext("2d");
  g.textAlign="center";
  g.shadowColor="rgba(0,0,0,.85)";g.shadowBlur=7;g.shadowOffsetY=2;
  g.lineWidth=7;g.strokeStyle="rgba(0,0,0,.55)";
  g.font="900 42px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.strokeText(name,192,70);
  g.fillStyle="#ffffff";g.fillText(name,192,70);
  g.font="800 27px 'PingFang TC','Microsoft JhengHei',sans-serif";
  g.lineWidth=5;g.strokeText(title,192,98);
  g.fillStyle="#fde68a";g.fillText(title,192,98);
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
  var wallCols=[0xf7ead2,0xf3e2c2,0xeef0e2,0xf9e8dd,0xe8eef7,0xf7ead2,0xf3e8f0,0xfdf3d8];
  var roofCols=[0xb5502e,0x2e7d7b,0x8a4a6e,0xc46a2e,0x4a6b9e,0xa83e2e,0x5b7d3a,0x7a4a8e];
  /* 主街道（x=26）兩排連棟＋北排＋外圍：門面朝街道，街道淨寬約 11 */
  var houses=[
    {x:17.5,z:36,ry:Math.PI/2,s:1.0},{x:17.5,z:27,ry:Math.PI/2,s:1.08,shop:"grocery"},
    {x:17.5,z:11,ry:Math.PI/2,s:0.98},{x:17.5,z:2,ry:Math.PI/2,s:1.05},
    {x:34.5,z:36,ry:-Math.PI/2,s:1.05},{x:34.5,z:27,ry:-Math.PI/2,s:1.1,shop:"forge"},
    {x:34.5,z:11,ry:-Math.PI/2,s:1.0},{x:34.5,z:2,ry:-Math.PI/2,s:0.95},
    {x:20,z:-4.5,ry:0,s:1.02},{x:32,z:-4.5,ry:0,s:1.08},
    {x:10.5,z:32,ry:1.05,s:0.94},{x:41.5,z:32,ry:-1.05,s:0.98},
    {x:10.5,z:15,ry:1.35,s:1.0},{x:41.5,z:15,ry:-1.35,s:1.04}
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
    colliders.push({x:h.x,z:h.z,r:2.85*h.s,h:6.2*h.s});
  }
  houses.forEach(house);
  /* 鐵匠鋪/雜貨店建築：招牌＋遮篷＋門前物件，對應阿焰 NPC 與鍛造/商店功能 */
  function shopSign(text,x,y,z,ry,bg){
    var c=document.createElement("canvas");c.width=256;c.height=80;
    var g=c.getContext("2d");
    g.fillStyle=bg;g.fillRect(0,0,256,80);
    g.strokeStyle="#f6c453";g.lineWidth=5;g.strokeRect(5,5,246,70);
    g.fillStyle="#fff7e0";g.font="900 42px 'PingFang TC','Microsoft JhengHei',sans-serif";
    g.textAlign="center";g.fillText(text,128,55);
    var m=new THREE.Mesh(new THREE.PlaneGeometry(2.5,0.78),
      new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(c)}));
    m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);
  }
  (function shops(){
    /* 雜貨店（西排 z=27，門面朝東） */
    var gy=groundH(17.5,27);
    shopSign("雜貨店",20.15,gy+3.35,27,Math.PI/2,"#0d6e63");
    var awn=box(0.12,1.9,3.4,0x2e7d7b,20.35,gy+2.75,27);awn.rotation.z=0.5;scene.add(awn);
    scene.add(cyl(0.42,0.48,0.85,0x9a6b3f,20.6,groundH(20.6,24.6)+0.43,24.6,11));
    scene.add(box(0.8,0.8,0.8,0xb08a56,20.6,groundH(20.6,29.4)+0.4,29.4));
    colliders.push({x:20.6,z:24.6,r:0.55,h:1.0});
    colliders.push({x:20.6,z:29.4,r:0.6,h:1.0});
    /* 鐵匠鋪（東排 z=27，門面朝西） */
    var fy=groundH(34.5,27);
    shopSign("鐵匠鋪",31.85,fy+3.4,27,-Math.PI/2,"#7a3b1e");
    var awn2=box(0.12,1.9,3.4,0xa83e2e,31.65,fy+2.8,27);awn2.rotation.z=-0.5;scene.add(awn2);
    scene.add(box(0.95,0.32,0.45,0x4a4a55,31.3,groundH(31.3,25.2)+0.72,25.2)); /* 鐵砧 */
    scene.add(cyl(0.34,0.42,0.6,0x6b4a2e,31.3,groundH(31.3,25.2)+0.3,25.2,9));
    scene.add(cyl(0.42,0.48,0.85,0x5d6a72,31.4,groundH(31.4,28.8)+0.43,28.8,11)); /* 淬火桶 */
    colliders.push({x:31.3,z:25.2,r:0.62,h:1.1});
    colliders.push({x:31.4,z:28.8,r:0.55,h:1.0});
  })();
  /* 中央廣場噴泉 */
  (function fountain(){
    var g=new THREE.Group();
    g.position.set(VILLAGE.x,groundH(VILLAGE.x,VILLAGE.z),VILLAGE.z);
    g.add(cyl(2.25,2.45,0.72,0xb8b0a0,0,0.36,0,20));
    g.add(cyl(2.0,2.0,0.16,0xcfc6b2,0,0.76,0,20));
    var water=new THREE.Mesh(new THREE.CircleGeometry(1.95,24),
      new THREE.MeshPhongMaterial({color:0x2ea8d8,shininess:200,specular:0xffffff,
        transparent:true,opacity:0.92}));
    water.rotation.x=-Math.PI/2;water.position.y=0.82;g.add(water);
    g.add(cyl(0.3,0.48,1.7,0xa8a29a,0,1.55,0,12));
    g.add(cyl(0.95,0.55,0.34,0xb8b0a0,0,2.42,0,16));
    var jetMat=new THREE.MeshBasicMaterial({color:0x9fdcff,transparent:true,opacity:0.55,
      depthWrite:false});
    var jet=new THREE.Mesh(new THREE.ConeGeometry(0.55,1.5,12,1,true),jetMat);
    jet.position.y=3.25;g.add(jet);
    var jet2=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.16,1.1,8),jetMat);
    jet2.position.y=3.0;g.add(jet2);
    for(var ji=0;ji<6;ji++){
      var ja=ji/6*TAU;
      var arc=new THREE.Mesh(new THREE.ConeGeometry(0.16,1.7,7,1,true),jetMat);
      arc.position.set(Math.cos(ja)*0.95,2.15,Math.sin(ja)*0.95);
      arc.rotation.z=Math.cos(ja)*0.85;arc.rotation.x=-Math.sin(ja)*0.85;
      g.add(arc);
    }
    window.__fountainJet=jet;
    var gl=glowSprite(0x9fdcff,3.2,0.4);gl.position.set(0,2.6,0);g.add(gl);
    villageGlows.push({sp:gl,base:0.4,phase:0.6});
    scene.add(g);
    colliders.push({x:VILLAGE.x,z:VILLAGE.z,r:2.5,h:3.4});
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
    colliders.push({x:x,z:z,r:1.72,h:3.0});
  }
  stall(20,24.5,0.85,"#d94f3d","#fff3e0");
  stall(32,15.5,-2.2,"#2e7d7b","#fff3e0");
  stall(21,33.5,1.35,"#c46a2e","#fff3e0");
  stall(31,6.5,-1.8,"#8a4a6e","#fff3e0");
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
    colliders.push({x:x,z:z,r:0.34,h:4.1});
  }
  lampPost(21.5,38.5);lampPost(30.5,38.5);lampPost(21.5,29.5);lampPost(30.5,20.5);
  lampPost(21.5,20.5);lampPost(30.5,9.5);lampPost(21.5,9.5);lampPost(30.5,0.5);
  lampPost(21.5,0.5);lampPost(14,20);lampPost(38,20);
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
    colliders.push({x:x,z:z,r:0.32,h:5.8});
  }
  flagPole(20,20,0x2dd4bf);
  flagPole(32,20,0xf59e0b);
  (function bunting(){
    var cols=[0xff7eb6,0xffd34d,0x2dd4bf,0xc4b5fd,0xff9f6e];
    var a=new THREE.Vector3(20,groundH(20,20)+5.5,20);
    var b=new THREE.Vector3(32,groundH(32,20)+5.5,20);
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
      for(var ci=0;ci<=n;ci++){var ct=ci/n;
        colliders.push({x:lerp(x1,x2,ct),z:lerp(z1,z2,ct),r:0.34,h:1.05});}
      var mx=(x1+x2)/2,mz=(z1+z2)/2;
      [0.62,0.32].forEach(function(hy){
        rails.push({x:mx,y:groundH(mx,mz)+hy,z:mz,
          ry:Math.atan2(x2-x1,z2-z1),sx:1,sy:1,sz:len,color:0xb08a56});
      });
    }
    fenceRun(12.8,23,12.8,34);fenceRun(39.2,23,39.2,34);
    fenceRun(12.8,-1,12.8,8);fenceRun(39.2,-1,39.2,8);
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
    var hay=cyl(0.85,0.95,1.15,0xe3c878,38.5,groundH(38.5,38)+0.58,38,12);
    scene.add(hay);colliders.push({x:38.5,z:38,r:1.05,h:1.5});
    var sign=new THREE.Group();
    sign.position.set(21.6,groundH(21.6,49),49);sign.rotation.y=0.35;
    sign.add(cyl(0.09,0.11,2.5,0x6b4a2e,0,1.25,0,8));
    sign.add(box(1.7,0.42,0.1,0xa87c50,0.55,2.15,0));
    sign.add(box(1.45,0.42,0.1,0x96703f,-0.45,1.62,0));
    scene.add(sign);colliders.push({x:21.6,z:49,r:0.34,h:2.8});
  })();
  /* ===== 主街道石板路（南北主街＋東西橫街，貼地形分段） ===== */
  (function stoneStreets(){
    var slabs=[];
    for(var z=42.5;z>=-2.5;z-=2.25)slabs.push({x:26,z:z,sx:8.8,sz:2.35});
    for(var x=11.5;x<=40.5;x+=2.25){
      if(Math.abs(x-26)<5.2)continue;      /* 中央廣場已有石板圓盤 */
      slabs.push({x:x,z:20,sx:2.35,sz:8.8});
    }
    var dummy=new THREE.Object3D(),tmpC=new THREE.Color();
    var im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.16,1),lam(0xffffff),slabs.length);
    slabs.forEach(function(sl,i){
      dummy.position.set(sl.x,groundH(sl.x,sl.z)+0.1,sl.z);
      dummy.rotation.set(0,0,0);dummy.scale.set(sl.sx,1,sl.sz);
      dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
      im.setColorAt(i,tmpC.setHex(i%2?0xbfb49c:0xcdc2a8));
    });
    if(im.instanceColor)im.instanceColor.needsUpdate=true;
    im.receiveShadow=true;scene.add(im);
  })();
  /* ===== 南城門：雙塔＋拱門＋旗幟＋城牆段落 ===== */
  (function cityGate(){
    var stone=0xd8d2c2,stoneD=0xb8b0a0,timber=0x6b4a2e;
    [20,32].forEach(function(tx,ti){
      var gy=groundH(tx,44),g=new THREE.Group();
      g.position.set(tx,gy,44);
      g.add(cyl(2.0,2.35,8.6,stone,0,4.3,0,14));
      g.add(cyl(2.35,2.35,0.55,stoneD,0,8.75,0,14));
      var roof=new THREE.Mesh(new THREE.ConeGeometry(2.9,2.6,10),
        new THREE.MeshLambertMaterial({color:ti?0x2e7d7b:0xb5502e,flatShading:true}));
      roof.position.y=10.3;roof.castShadow=true;g.add(roof);
      g.add(box(0.85,1.5,0.16,0xffd98a,0,5.6,2.02));       /* 塔窗暖光 */
      g.add(box(0.85,1.1,0.16,0xffd98a,0,2.9,2.18));
      var flag=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.05,6,1),
        new THREE.MeshLambertMaterial({color:ti?0xf59e0b:0x2dd4bf,side:THREE.DoubleSide}));
      flag.position.set(1.0,11.15,0);flag.castShadow=true;g.add(flag);
      villageFlags.push({mesh:flag,phase:tx,base:flag.geometry.attributes.position.array.slice()});
      g.add(cyl(0.06,0.08,2.2,timber,0,11.2,0,7));
      var gl=glowSprite(0xffc46b,3.4,0.55);gl.position.set(0,5.6,2.4);g.add(gl);
      villageGlows.push({sp:gl,base:0.55,phase:tx*0.4});
      scene.add(g);
      colliders.push({x:tx,z:44,r:2.45,h:11});
    });
    /* 拱門橫樑＋拱圈（門洞淨寬約 7.6、淨高約 6.4，可走可騎） */
    var gyC=groundH(26,44);
    var beam=box(13.6,1.15,2.6,stone,26,gyC+7.35,44);scene.add(beam);
    var beam2=box(12.2,0.6,2.9,stoneD,26,gyC+8.15,44);scene.add(beam2);
    var arch=new THREE.Mesh(new THREE.TorusGeometry(4.35,0.42,9,24,Math.PI),lam(stoneD));
    arch.position.set(26,gyC+3.1,45.15);arch.castShadow=true;scene.add(arch);
    var arch2=arch.clone();arch2.position.z=42.85;scene.add(arch2);
    shopSign("風鈴村",26,gyC+7.35,45.38,0,"#5d3d24");
    /* 城牆段落：南牆自雙塔向東西延伸＋兩側短牆，全部碰撞 */
    function wallRun(x1,z1,x2,z2){
      var len=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.round(len/2.4));
      var ry=Math.atan2(x2-x1,z2-z1);
      for(var i=0;i<n;i++){
        var t=(i+0.5)/n,x=lerp(x1,x2,t),z=lerp(z1,z2,t),gy=groundH(x,z);
        var seg=box(1.15,3.7,len/n+0.06,stone,x,gy+1.85,z);seg.rotation.y=ry;scene.add(seg);
        var cap=box(1.45,0.42,len/n+0.1,stoneD,x,gy+3.9,z);cap.rotation.y=ry;scene.add(cap);
        var mer=box(0.55,0.65,0.55,stone,x,gy+4.4,z);mer.rotation.y=ry;scene.add(mer);
        colliders.push({x:x,z:z,r:1.05,h:4.6});
      }
    }
    wallRun(17.8,44,5,44);wallRun(34.2,44,47,44);
    wallRun(5,44,5,35);wallRun(47,44,47,35);
  })();
  /* ===== 風車塔（西北，葉片轉動） ===== */
  (function windmill(){
    var x=10,z=-3,gy=groundH(x,z),g=new THREE.Group();
    g.position.set(x,gy,z);g.rotation.y=0.65;
    g.add(cyl(1.55,2.25,9.5,0xf3e2c2,0,4.75,0,14));
    g.add(cyl(1.8,1.8,0.5,0x9a938a,0,0.25,0,14));
    var roof=new THREE.Mesh(new THREE.ConeGeometry(2.35,2.5,10),
      new THREE.MeshLambertMaterial({color:0x8a4a6e,flatShading:true}));
    roof.position.y=10.7;roof.castShadow=true;g.add(roof);
    g.add(box(1.0,1.9,0.16,0x5d3d24,0,1.35,2.02));
    g.add(box(0.8,1.0,0.16,0xffd98a,0,6.4,1.78));
    var blades=new THREE.Group();blades.position.set(0,8.6,1.95);
    for(var bi=0;bi<4;bi++){
      var holder=new THREE.Group();holder.rotation.z=bi*Math.PI/2+0.4;
      var blade=box(0.95,3.6,0.09,0xfff6e0,0.42,2.15,0);
      holder.add(blade);
      holder.add(box(0.14,4.1,0.14,0x6b4a2e,0,2.0,0.06));
      blades.add(holder);
    }
    blades.add(sph(0.34,0x6b4a2e,0,0,0.12));
    g.add(blades);
    window.__windmillBlades=blades;
    scene.add(g);
    colliders.push({x:x,z:z,r:2.35,h:12});
  })();
  /* ===== 街道花圃 ===== */
  (function flowerBeds(){
    var cols=[0xff7eb6,0xffd34d,0xff9f6e,0xc4b5fd,0xffffff];
    [[21.2,33.5],[30.8,33.5],[21.2,15.5],[30.8,15.5],[21.2,5.5],[30.8,5.5]].forEach(function(bp,bi){
      var gy=groundH(bp[0],bp[1]);
      scene.add(box(1.5,0.5,2.6,0x7a5230,bp[0],gy+0.25,bp[1]));
      scene.add(box(1.3,0.22,2.4,0x3f9e4d,bp[0],gy+0.58,bp[1]));
      for(var fi=0;fi<6;fi++)
        scene.add(sph(0.17,cols[(bi+fi)%cols.length],
          bp[0]+((fi%2)?0.34:-0.34),gy+0.82,bp[1]-1.0+fi*0.4));
      colliders.push({x:bp[0],z:bp[1],r:0.95,h:0.9});
    });
  })();
  /* 城鎮暖光（全城一盞） */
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
   home:{x:21,z:11},lines:["剛出爐的胡蘿蔔麵包最香了！冒險前先吃飽，體力才夠衝刺喔。",
   "聽說霜雪高原的雪兔跳得比我還高，真想去看看。"]},
  {name:"阿焰",title:"雜貨商",species:"fox",fur:0xe86a2a,outfit:0x0d9488,shoe:0x5d3d24,
   home:{x:21.5,z:27},lines:["藥水、材料都備齊了嗎？雜貨商店和鐵匠鋪隨時歡迎你。",
   "熔火火山的熔晶最值錢，但巨龍可不好惹，量力而為啊。"]},
  {name:"竹翁",title:"村長",species:"panda",fur:0xf8fafc,outfit:0x166534,shoe:0x2b2b33,
   home:{x:26,z:15.8},lines:["歡迎來到風鈴村。風之神像就在村外西北方，累了就去祈禱回復。",
   "累了就回村裡休息吧。"]},
  {name:"星野",title:"學者",species:"owl",fur:0x7c5cbf,outfit:0x4c1d95,shoe:0x2e1065,
   home:{x:31,z:11},lines:["挑對屬性武器，打起來輕鬆很多。",
   "古代遺跡的石像魔像守著祭壇，牠的絕招都有紅色預警，記得閃開。"]},
  {name:"鈴音",title:"巡邏員",species:"deer",fur:0xb7793f,outfit:0x92400e,shoe:0x451a03,
   home:{x:23.5,z:41},lines:["我負責巡邏神像到村莊這條路。",
   "精英怪頭上有皇冠，準備好再挑戰。"]}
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
  if(typeof clearAllInput==="function")clearAllInput();
  npcDialogNpc=npc;
  $("npcDialogName").innerHTML=npc.def.name+"<small>"+npc.def.title+"</small>";
  $("npcDialogText").textContent=npc.def.lines[npc.lineIdx%npc.def.lines.length];
  npc.lineIdx++;
  if(typeof boardEvent==="function")boardEvent("npcTalk",{npc:npc.def.name});
  if(typeof renderNpcOptions==="function")renderNpcOptions(npc);
  $("npcDialog").classList.add("show");
  document.body.classList.add("npc-talk"); /* 收起 HUD 血條/藥水/技能鈕，不擋對話選項 */
  var pr=$("npcPrompt");if(pr)pr.classList.remove("show"); /* 對話開啟世界暫停，提示先收起 */
  if(typeof SFX!=="undefined")SFX.pickup();
}
function closeNpcDialog(){
  var wasOpen=!!npcDialogNpc;
  npcDialogNpc=null;
  var d=$("npcDialog");if(d)d.classList.remove("show");
  document.body.classList.remove("npc-talk");
  if(wasOpen&&typeof resumeGameInput==="function")resumeGameInput();
}
function updateVillage(dt){
  var t=(typeof G!=="undefined"&&G)?G.time:0;
  if(window.__windmillBlades)window.__windmillBlades.rotation.z+=dt*0.75;
  if(window.__fountainJet){
    var fs=1+Math.sin(t*5.2)*0.08;
    window.__fountainJet.scale.set(fs,1+Math.sin(t*6.1)*0.12,fs);
  }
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
          npc.tx=clamp(npc.def.home.x+Math.cos(a)*d,9,43);
          npc.tz=clamp(npc.def.home.z+Math.sin(a)*d,-2,42);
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
