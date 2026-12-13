/* ==========================================================================
   theme-init.js — 主題還原（同步載入，勿加 defer）
   --------------------------------------------------------------------------
   必須在 style.css 套用前同步執行，還原使用者儲存的主題、主題色與
   開始畫面背景，避免先閃一下預設配色（FOUC）。因此本檔以一般
   <script src> 放在 <head> 內、兩張樣式表之間，不使用 defer。
   ========================================================================== */
(function () {
  'use strict';
  // 還原主題、主題色與開始畫面背景
  try{
    const savedTheme = localStorage.getItem('w8-theme'); if(savedTheme) document.documentElement.dataset.theme = savedTheme;
    const savedAccent = localStorage.getItem('w8-accent'); if(savedAccent) document.documentElement.style.setProperty('--w8-accent', savedAccent);
    const savedStartBackground = localStorage.getItem('w8-startbg'); if(savedStartBackground) document.documentElement.style.setProperty('--start-bg', savedStartBackground);
  }catch(e){}
})();
