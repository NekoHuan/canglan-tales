/* 《蒼嵐物語》js/bus.js — 事件匯流排（設定層之後、core 之前）
   職責：跨系統通知的唯一通道，減少系統間直接摸全域變數。
   依賴：無。對外：Bus.on/off/emit。
   事件清單（新增事件請登記於此）：
     "enemy:hit"    {enemy,elem,big,crit}   敵人受擊（enemies 發出，fx 訂閱附著特效）
     "combat:cast"  {elem,big}              戰技/大招起手
     "combat:finale"{elem,big}              大招/滿蓄收尾
     "player:hurt"  {dmg}                   玩家受擊
   全域狀態 G 所有權：state.js 建立、main.js 存讀；其他系統只讀寫欄位，
   不可整包替換 G。系統對外 API 見各檔尾端 FX / COMBAT / UI_API。 */
var Bus=(function(){
  var map={};
  return {
    on:function(ev,fn){(map[ev]=map[ev]||[]).push(fn);return fn;},
    off:function(ev,fn){var a=map[ev];if(a){var i=a.indexOf(fn);if(i>=0)a.splice(i,1);}},
    emit:function(ev,data){
      var a=map[ev];if(!a)return;
      for(var i=0;i<a.length;i++){try{a[i](data);}catch(err){if(window.console)console.warn("Bus",ev,err);}}
    }
  };
})();
