/* 《蒼嵐物語》js/minimap.js — 小地圖層：canvas 繪製與區域橫幅。依賴：data(ZONES/PORTALS)、state。對外：drawMinimap。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 小地圖 ================= */
var mm=$("minimap").getContext("2d");
function drawMinimap(){
  var S=208,c=S/2,range=92;
  mm.clearRect(0,0,S,S);
  mm.save();
  mm.beginPath();mm.arc(c,c,c-3,0,TAU);mm.clip();
  var grad=mm.createRadialGradient(c,c,10,c,c,c);
  grad.addColorStop(0,"#8fd35f");grad.addColorStop(1,"#4d9440");
  mm.fillStyle=grad;mm.fillRect(0,0,S,S);
  function plot(x,z){
    return [c+(x-G.px)/range*c,c+(z-G.pz)/range*c];
  }
  /* 六大區域色塊（柔和羽化，不搶眼） */
  ZONES.forEach(function(zn){
    var q=plot(zn.x,zn.z),zr=zn.r/range*c;
    var zg=mm.createRadialGradient(q[0],q[1],zr*0.1,q[0],q[1],zr);
    zg.addColorStop(0,zn.map);zg.addColorStop(1,"rgba(255,255,255,0)");
    mm.fillStyle=zg;
    mm.beginPath();mm.arc(q[0],q[1],zr,0,TAU);mm.fill();
  });
  /* 星湖 */
  var lp=plot(LAKE.x,LAKE.z);
  mm.fillStyle="#3db6e8";mm.beginPath();mm.arc(lp[0],lp[1],LAKE.r/range*c,0,TAU);mm.fill();
  /* 道路網＋風鈴村城鎮（北朝上固定） */
  if(typeof ROAD_LINES!=="undefined"){
    mm.lineCap="round";mm.lineJoin="round";
    ROAD_LINES.forEach(function(line){
      mm.strokeStyle="rgba(232,213,168,.92)";mm.lineWidth=3.4;
      mm.beginPath();
      line.forEach(function(pt,pi){
        var q=plot(pt[0],pt[1]);
        if(pi===0)mm.moveTo(q[0],q[1]);else mm.lineTo(q[0],q[1]);
      });
      mm.stroke();
    });
  }
  /* 風鈴村城鎮：主街/橫街/南城門標示 */
  mm.strokeStyle="rgba(255,246,220,.95)";mm.lineWidth=3;mm.lineCap="round";
  [[26,44,26,-3],[11,20,41,20]].forEach(function(ln){
    var a2=plot(ln[0],ln[1]),b2=plot(ln[2],ln[3]);
    mm.beginPath();mm.moveTo(a2[0],a2[1]);mm.lineTo(b2[0],b2[1]);mm.stroke();
  });
  var gp=plot(26,44);
  mm.fillStyle="#8a5a2e";mm.fillRect(gp[0]-4.5,gp[1]-2.5,9,5);
  mm.strokeStyle="#fff";mm.lineWidth=1.2;mm.strokeRect(gp[0]-4.5,gp[1]-2.5,9,5);
  var vp2=plot(26,20);
  /* 風鈴村城鎮安全區虛線圈（涵蓋全城） */
  mm.strokeStyle="rgba(46,125,107,.9)";mm.lineWidth=1.6;mm.setLineDash([4,3]);
  mm.beginPath();mm.arc(vp2[0],vp2[1],CFG.world.villageR/range*c,0,TAU);mm.stroke();
  mm.setLineDash([]);
  if(vp2[0]>-12&&vp2[0]<S+12&&vp2[1]>-12&&vp2[1]<S+12){
    mm.fillStyle="#b5502e";mm.beginPath();mm.arc(vp2[0],vp2[1],5.5,0,TAU);mm.fill();
    mm.strokeStyle="#fff";mm.lineWidth=1.5;mm.stroke();
    mm.fillStyle="#fff";mm.font="900 7.5px sans-serif";mm.textAlign="center";
    mm.fillText("⌂",vp2[0],vp2[1]+2.6);
  }
  /* 回復神像：青色圓＋白色十字 */
  var sp=plot(0,-9);
  if(sp[0]>-14&&sp[0]<S+14&&sp[1]>-14&&sp[1]<S+14){
    mm.fillStyle="#0d9488";mm.beginPath();mm.arc(sp[0],sp[1],6,0,TAU);mm.fill();
    mm.strokeStyle="#fff";mm.lineWidth=1.6;mm.stroke();
    mm.fillStyle="#fff";
    mm.fillRect(sp[0]-1.3,sp[1]-3.9,2.6,7.8);
    mm.fillRect(sp[0]-3.9,sp[1]-1.3,7.8,2.6);
  }
  /* 傳送門：藍色圓＋白環 */
  PORTALS.forEach(function(pt){
    var q=plot(pt.x,pt.z);
    if(q[0]<-14||q[0]>S+14||q[1]<-14||q[1]>S+14)return;
    mm.fillStyle=pt.css;mm.beginPath();mm.arc(q[0],q[1],5,0,TAU);mm.fill();
    mm.strokeStyle="#fff";mm.lineWidth=1.5;mm.stroke();
    mm.fillStyle="#fff";mm.font="900 6.5px sans-serif";mm.textAlign="center";
    mm.fillText("◆",q[0],q[1]+2.3);
  });
  /* 星輝與寶箱 */
  pickups.forEach(function(p){
    if(p.taken||p.kind!=="star")return;
    var q=plot(p.x,p.z);
    if(q[0]<0||q[0]>S||q[1]<0||q[1]>S)return;
    mm.fillStyle="#67e8f9";
    mm.beginPath();mm.arc(q[0],q[1],4.5,0,TAU);mm.fill();
    mm.strokeStyle="#fff";mm.lineWidth=1.4;mm.stroke();
  });
  chests.forEach(function(ch){
    if(ch.opened)return;
    var q=plot(ch.x,ch.z);
    if(q[0]<0||q[0]>S||q[1]<0||q[1]>S)return;
    mm.fillStyle="#fbbf24";mm.fillRect(q[0]-4,q[1]-4,8,8);
    mm.strokeStyle="#92400e";mm.lineWidth=1.4;mm.strokeRect(q[0]-4,q[1]-4,8,8);
  });
  /* 敵人（Boss 用菱形標記） */
  enemies.forEach(function(e){
    if(e.dead)return;
    var q=plot(e.x,e.z);
    if(q[0]<0||q[0]>S||q[1]<0||q[1]>S)return;
    if(e.boss){
      var bp=11+Math.sin(G.time*5)*2.2;
      mm.fillStyle="#a855f7";
      mm.beginPath();
      mm.moveTo(q[0],q[1]-bp);mm.lineTo(q[0]+bp*0.78,q[1]);mm.lineTo(q[0],q[1]+bp);mm.lineTo(q[0]-bp*0.78,q[1]);
      mm.closePath();mm.fill();
      mm.strokeStyle="#fff";mm.lineWidth=2;mm.stroke();
      mm.fillStyle="#fff";mm.font="900 10px sans-serif";mm.textAlign="center";
      mm.fillText("B",q[0],q[1]+3.5);
    }else if(e.elite){
      mm.fillStyle="#f59e0b";
      mm.beginPath();
      mm.moveTo(q[0],q[1]-8);mm.lineTo(q[0]+6.2,q[1]);mm.lineTo(q[0],q[1]+8);mm.lineTo(q[0]-6.2,q[1]);
      mm.closePath();mm.fill();
      mm.strokeStyle="#fff";mm.lineWidth=1.6;mm.stroke();
    }else{
      mm.fillStyle="#ef4444";
      mm.beginPath();mm.arc(q[0],q[1],4,0,TAU);mm.fill();
      mm.strokeStyle="rgba(255,255,255,.9)";mm.lineWidth=1.2;mm.stroke();
    }
  });
  /* 星輝之花標記（打贏 Boss 待領獎） */
  if(typeof bossArenaState!=="undefined")BOSS_ARENAS.forEach(function(a){
    var st=bossArenaState[a.type];
    if(!st||!st.flower)return;
    var q=plot(a.x,a.z);
    if(q[0]<0||q[0]>S||q[1]<0||q[1]>S)return;
    mm.fillStyle="#fbbf24";mm.beginPath();mm.arc(q[0],q[1],7,0,TAU);mm.fill();
    mm.strokeStyle="#fff";mm.lineWidth=1.8;mm.stroke();
    mm.fillStyle="#7c4a03";mm.font="900 9px sans-serif";mm.textAlign="center";
    mm.fillText("✿",q[0],q[1]+3.2);
  });
  /* Boss 重生倒數標記 */
  respawnQueue.forEach(function(r){
    if(!r.boss)return;
    var q=plot(r.x,r.z);
    if(q[0]<0||q[0]>S||q[1]<0||q[1]>S)return;
    mm.fillStyle="rgba(60,60,60,.75)";
    mm.beginPath();mm.arc(q[0],q[1],10,0,TAU);mm.fill();
    mm.fillStyle="#ffe9a8";mm.font="bold 11px sans-serif";mm.textAlign="center";
    mm.fillText(String(Math.ceil(r.t)),q[0],q[1]+4);
  });
  /* 玩家箭頭（朝向） */
  mm.translate(c,c);
  mm.rotate(Math.atan2(Math.sin(G.face),-Math.cos(G.face)));
  mm.fillStyle="#fff";
  mm.beginPath();mm.moveTo(0,-11);mm.lineTo(7,8);mm.lineTo(0,4);mm.lineTo(-7,8);mm.closePath();mm.fill();
  mm.strokeStyle="#14532d";mm.lineWidth=1.6;mm.stroke();
  mm.restore();
  /* 北方標記＋座標＋金邊 */
  mm.fillStyle="#fff";mm.font="bold 15px sans-serif";mm.textAlign="center";
  mm.shadowColor="rgba(0,40,20,.7)";mm.shadowBlur=4;
  mm.fillText("N",c,20);
  mm.font="700 12.5px sans-serif";mm.fillStyle="#ffe9a8";
  mm.fillText(Math.round(G.px)+" , "+Math.round(-G.pz),c,S-13);
  mm.shadowBlur=0;
  mm.strokeStyle="rgba(217,185,106,.95)";mm.lineWidth=3;
  mm.beginPath();mm.arc(c,c,c-2.5,0,TAU);mm.stroke();
}
/* 進入區域大字橫幅 */
var regionBannerTimer=null;
function showRegionBanner(zn){
  var b=$("regionBanner");if(!b)return;
  $("regionBannerName").textContent=zn.name;
  $("regionBannerSub").textContent=zn.desc;
  b.classList.add("show");
  if(regionBannerTimer)clearTimeout(regionBannerTimer);
  regionBannerTimer=setTimeout(function(){b.classList.remove("show");},2800);
}
