/* 《蒼嵐物語》js/audio.js — 音效層：WebAudio 合成。依賴：無。對外：SFX、audio()。
   classic script，依 index.html 載入順序共享全域；勿改順序。 */
/* ================= 音效（合成） ================= */
var AC=null;
function audio(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}
  if(AC&&AC.state==="suspended")AC.resume();
  return AC;
}
function tone(f0,f1,dur,type,vol,delay){
  var ac=audio();if(!ac)return;
  var t=ac.currentTime+(delay||0);
  var o=ac.createOscillator(),g=ac.createGain();
  o.type=type||"sine";
  o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);
  g.gain.setValueAtTime(vol||0.12,t);
  g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+dur+0.02);
}
function noiseBurst(dur,vol,freq){
  var ac=audio();if(!ac)return;
  var n=Math.floor(ac.sampleRate*dur),buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0);
  for(var i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
  var src=ac.createBufferSource();src.buffer=buf;
  var f=ac.createBiquadFilter();f.type="bandpass";f.frequency.value=freq||900;f.Q.value=0.7;
  var g=ac.createGain();g.gain.value=vol||0.15;
  src.connect(f);f.connect(g);g.connect(ac.destination);src.start();
}
var SFX={
  swing:function(n){noiseBurst(0.14,0.10,1400+n*500)},
  fireSwing:function(n){noiseBurst(0.2,0.13,650+n*250);noiseBurst(0.16,0.08,2100);tone(196+n*98,98,0.18,"sawtooth",0.045)},
  windSwing:function(n){noiseBurst(0.22,0.13,1900+n*350);tone(1318+n*220,659,0.2,"sine",0.05)},
  fusionBoom:function(){tone(110,30,0.8,"sine",0.32);noiseBurst(0.8,0.22,300);noiseBurst(0.55,0.16,2000);tone(1568,2349,0.4,"sine",0.07,0.04);tone(784,392,0.5,"triangle",0.1,0.02)},
  hit:function(){tone(220,70,0.12,"square",0.10);noiseBurst(0.08,0.08,700)},
  crit:function(){tone(880,1320,0.16,"triangle",0.14);tone(1760,1760,0.1,"sine",0.07,0.03)},
  hurt:function(){tone(320,140,0.18,"sawtooth",0.10)},
  skill:function(){noiseBurst(0.4,0.16,600);tone(500,1500,0.35,"sine",0.08)},
  windCharge:function(){noiseBurst(0.5,0.13,500);tone(660,1320,0.42,"sine",0.07);tone(990,1980,0.38,"triangle",0.05,0.08)},
  windSlash:function(){noiseBurst(0.3,0.2,1900);noiseBurst(0.45,0.13,750);tone(1568,784,0.3,"sine",0.06)},
  windBoom:function(){tone(160,42,0.7,"sine",0.3);noiseBurst(0.75,0.22,380);noiseBurst(0.4,0.14,2200);tone(2093,2637,0.35,"sine",0.07,0.05)},
  ult:function(){tone(392,392,0.5,"triangle",0.13);tone(587,587,0.5,"triangle",0.12,0.1);tone(784,1175,0.65,"triangle",0.13,0.2);noiseBurst(0.8,0.12,500)},
  fireCharge:function(){noiseBurst(0.65,0.14,420);tone(196,392,0.6,"sawtooth",0.05);tone(587,880,0.5,"triangle",0.09,0.18)},
  phoenix:function(){tone(1568,2093,0.34,"sine",0.11);tone(2093,1568,0.4,"sine",0.09,0.3);noiseBurst(0.7,0.13,900)},
  fireBoom:function(){tone(120,32,0.85,"sine",0.34);tone(65,28,1.0,"triangle",0.3,0.04);noiseBurst(0.9,0.24,260);noiseBurst(0.5,0.16,1400)},
  crackle:function(){noiseBurst(0.16,0.07,2400);noiseBurst(0.12,0.05,3100)},
  jump:function(){tone(420,760,0.16,"sine",0.06)},
  pickup:function(){tone(990,990,0.09,"sine",0.09);tone(1480,1480,0.14,"sine",0.09,0.07)},
  chest:function(){[523,659,784,1047].forEach(function(f,i){tone(f,f,0.22,"triangle",0.11,i*0.09)})},
  levelup:function(){[440,554,659,880].forEach(function(f,i){tone(f,f,0.3,"triangle",0.12,i*0.11)})},
  die:function(){tone(300,50,0.4,"square",0.09)},
  shoot:function(){tone(1200,300,0.22,"sawtooth",0.05)},
  slam:function(){tone(90,35,0.45,"sine",0.28);noiseBurst(0.35,0.2,180)},
  iceSwing:function(n){noiseBurst(0.18,0.09,3200+n*400);tone(1568+n*220,2093,0.16,"sine",0.05);tone(2637,3136,0.12,"sine",0.035,0.03)},
  thunderSwing:function(n){noiseBurst(0.12,0.13,2600);tone(220+n*110,55,0.16,"sawtooth",0.06);tone(1760,880,0.1,"square",0.035)},
  lightSwing:function(n){tone(1047+n*180,1568,0.22,"sine",0.06);tone(1568+n*180,2093,0.2,"triangle",0.045,0.04)},
  iceBoom:function(){tone(2093,1047,0.5,"sine",0.1);noiseBurst(0.5,0.16,3400);tone(3136,4186,0.3,"sine",0.05,0.05);tone(180,60,0.6,"sine",0.22)},
  thunderBoom:function(){tone(90,32,0.8,"sine",0.34);noiseBurst(0.35,0.24,2800);noiseBurst(0.7,0.2,320);tone(2349,1175,0.25,"square",0.05)},
  zap:function(){noiseBurst(0.1,0.11,3600);tone(2093,1047,0.1,"square",0.04)},
  lightBoom:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,f,0.55,"triangle",0.1,i*0.07)});noiseBurst(0.6,0.08,2400)},
  freeze:function(){tone(2637,2093,0.28,"sine",0.07);noiseBurst(0.22,0.07,3800)},
  buy:function(){tone(1047,1047,0.1,"triangle",0.11);tone(1568,1568,0.16,"triangle",0.11,0.08);tone(2093,2093,0.2,"sine",0.07,0.16)},
  equip:function(){noiseBurst(0.14,0.08,1800);tone(784,1175,0.16,"triangle",0.09,0.03)},
  potion:function(){tone(587,880,0.18,"sine",0.09);tone(880,1175,0.22,"sine",0.08,0.1);noiseBurst(0.2,0.05,1200)},
  deny:function(){tone(220,165,0.18,"square",0.07)},
  waterSwing:function(n){tone(880+n*220,1320+n*220,0.16,"sine",0.07);noiseBurst(0.14,0.05,900)},
  grassSwing:function(n){noiseBurst(0.1,0.09,2400);tone(392+n*98,784,0.14,"triangle",0.07)},
  rockSwing:function(n){noiseBurst(0.24,0.14,420+n*120);tone(130+n*40,55,0.22,"sawtooth",0.05)},
  waterBoom:function(){tone(660,220,0.6,"sine",0.16);noiseBurst(0.6,0.16,700);tone(1320,1760,0.35,"sine",0.06,0.05)},
  grassBoom:function(){noiseBurst(0.5,0.15,1600);tone(523,784,0.4,"triangle",0.1);tone(784,1047,0.4,"triangle",0.08,0.08)},
  rockBoom:function(){tone(75,28,0.9,"sine",0.36);noiseBurst(0.7,0.24,200);noiseBurst(0.4,0.14,900)}
};
