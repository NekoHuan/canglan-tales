/* 《蒼嵐物語》js/world/village.js — 風鈴村/NPC（由 js/world.js 純切分，載入順序見 index.html；classic script 共享全域） */
/* ================= 風鈴村＋動物 NPC（線上遊戲的村莊感） =================
   神像東南方的小村莊：房屋、攤位、路燈、旗幟、炊煙；五位動物村民
   頭頂名牌＋任務驚嘆號，會在村裡走動待機，靠近按 F／點提示對話。 */
var VILLAGE={x:26,z:20};
var villageFlags=[],villageSmoke=[],villageGlows=[],npcs=[],npcNear=null,npcDialogNpc=null;
function nameplateSprite(name,title){
  var c=document.createElement("canvas");c.width=384;c.height=128;
  var g=c.getContext("2d");
  g.textAlign="center";
  g.shadowColor="rgba(0,0,0,.85)";g.shadowBlur=7;g.shadowOffsetY=2;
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
    colliders.push({x:h.x,z:h.z,r:2.85*h.s,h:6.2*h.s});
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
    colliders.push({x:VILLAGE.x,z:VILLAGE.z,r:1.55,h:3.6});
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
    colliders.push({x:x,z:z,r:0.34,h:4.1});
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
    colliders.push({x:x,z:z,r:0.32,h:5.8});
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
      for(var ci=0;ci<=n;ci++){var ct=ci/n;
        colliders.push({x:lerp(x1,x2,ct),z:lerp(z1,z2,ct),r:0.34,h:1.05});}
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
    scene.add(hay);colliders.push({x:36.5,z:24,r:1.05,h:1.5});
    var sign=new THREE.Group();
    sign.position.set(10.5,groundH(10.5,-1),-1);sign.rotation.y=0.7;
    sign.add(cyl(0.09,0.11,2.5,0x6b4a2e,0,1.25,0,8));
    sign.add(box(1.7,0.42,0.1,0xa87c50,0.55,2.15,0));
    sign.add(box(1.45,0.42,0.1,0x96703f,-0.45,1.62,0));
    scene.add(sign);colliders.push({x:10.5,z:-1,r:0.34,h:2.8});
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
   home:{x:29.5,z:22.5},lines:["藥水、材料都備齊了嗎？雜貨商店和鐵匠鋪隨時歡迎你。",
   "熔火火山的熔晶最值錢，但巨龍可不好惹，量力而為啊。"]},
  {name:"竹翁",title:"村長",species:"panda",fur:0xf8fafc,outfit:0x166534,shoe:0x2b2b33,
   home:{x:26,z:16.5},lines:["歡迎來到風鈴村。風之神像就在村外西北方，累了就去祈禱回復。",
   "累了就回村裡休息吧。"]},
  {name:"星野",title:"學者",species:"owl",fur:0x7c5cbf,outfit:0x4c1d95,shoe:0x2e1065,
   home:{x:23,z:25},lines:["挑對屬性武器，打起來輕鬆很多。",
   "古代遺跡的石像魔像守著祭壇，牠的絕招都有紅色預警，記得閃開。"]},
  {name:"鈴音",title:"巡邏員",species:"deer",fur:0xb7793f,outfit:0x92400e,shoe:0x451a03,
   home:{x:8,z:3},lines:["我負責巡邏神像到村莊這條路。",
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
