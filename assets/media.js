/* ==========================================================================
   media.js — 媒體磚模組（WebAudio 即時合成音樂）
   --------------------------------------------------------------------------
   三首即時合成曲目（和弦墊音／雨聲／8-bit），無外部音檔。
   播放位置以 offset（秒）+ AudioContext.currentTime 推算：
     - 暫停：把當前位置存回 offset，停掉所有節點；續播從 offset 重啟合成器
     - seek（面板進度條拖曳或 Media Session seekto／快退快進）：
       改 offset 後若播放中立即以新位置重播，控制的都是「當前播放進度」
     - Media Session：metadata、playbackState、play／pause／上下首／
       seekto／seekbackward／seekforward 與 setPositionState 全部同步
   上次曲目與音量存 localStorage（w8-media）。
   app.js 在原內嵌版的相同位置呼叫 PortfolioMedia.init()。
   ========================================================================== */
(function () {
  'use strict';

  window.PortfolioMedia = {
    init: function () {
    /* ----- 曲目與播放狀態（還原上次曲目與音量） ----- */
    const TRACKS = [
      {name:'深夜電台', desc:'緩慢的和弦墊音，適合夜班與專注', color:'#b91d47', kind:'pad', dur:16},
      {name:'雨天窗邊', desc:'雨聲白噪音，幫助入睡與放鬆', color:'#2d89ef', kind:'rain', dur:30},
      {name:'像素漫步', desc:'8-bit 旋律循環，輕快的像素節奏', color:'#99b433', kind:'chip', dur:13.696}
    ];
    let mediaState = {ctx:null, master:null, playing:false, track:0, vol:0.7, nodes:[], timers:[], offset:0, startedAt:0, scrubbing:false};
    try{ let savedMedia = JSON.parse(localStorage.getItem('w8-media') || '{}'); if(savedMedia.track >= 0 && savedMedia.track < TRACKS.length) mediaState.track = savedMedia.track; if(savedMedia.vol >= 0 && savedMedia.vol <= 1) mediaState.vol = savedMedia.vol; }catch(e){}
    /* ----- 音訊引擎：AudioContext 與節點管理 ----- */
    function saveMediaState(){ try{ localStorage.setItem('w8-media', JSON.stringify({track:mediaState.track, vol:mediaState.vol})); }catch(e){} }
    function ensureAudioContext(){
      if(!mediaState.ctx){
        let AC = window.AudioContext || window.webkitAudioContext;
        if(!AC) return null;
        mediaState.ctx = new AC();
        mediaState.master = mediaState.ctx.createGain();
        mediaState.master.gain.value = mediaState.vol;
        mediaState.master.connect(mediaState.ctx.destination);
      }
      if(mediaState.ctx.state === 'suspended') mediaState.ctx.resume();
      return mediaState.ctx;
    }
    function stopMediaNodes(){
      mediaState.timers.forEach(function(t){ clearInterval(t); }); mediaState.timers = [];
      mediaState.nodes.forEach(function(n){ try{ n.stop(); }catch(e){} try{ n.disconnect(); }catch(e){} });
      mediaState.nodes = [];
    }
    /* ----- 三種合成器：和弦墊音／雨聲白噪音／8-bit 旋律 ----- */
    function padChord(ctx, freqs, t, dur){
      freqs.forEach(function(f){
        let o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
        let g = ctx.createGain();
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.05, t + 1.4);
        g.gain.setValueAtTime(0.05, t + dur - 1.4);
        g.gain.linearRampToValueAtTime(0, t + dur);
        let flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 900;
        o.connect(flt); flt.connect(g); g.connect(mediaState.master);
        o.start(t); o.stop(t + dur + 0.1);
        mediaState.nodes.push(o);
      });
      let b = ctx.createOscillator(); b.type = 'sine'; b.frequency.value = freqs[0] / 2;
      let bg = ctx.createGain();
      bg.gain.setValueAtTime(0, t);
      bg.gain.linearRampToValueAtTime(0.06, t + 1.2);
      bg.gain.linearRampToValueAtTime(0, t + dur);
      b.connect(bg); bg.connect(mediaState.master); b.start(t); b.stop(t + dur + 0.1);
      mediaState.nodes.push(b);
    }
    function startPad(ctx, offset){
      let chords = [[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392],[164.81,246.94,293.66,369.99]];
      let i = Math.floor((offset || 0) / 4) % chords.length;
      function next(){ padChord(ctx, chords[i % chords.length], ctx.currentTime + 0.05, 4.4); i++; }
      next();
      mediaState.timers.push(setInterval(next, 4000));
    }
    function startRain(ctx, offset){
      let len = ctx.sampleRate * 2;
      let buf = ctx.createBuffer(1, len, ctx.sampleRate);
      let d = buf.getChannelData(0);
      for(let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      let src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      let flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1100;
      let g = ctx.createGain(); g.gain.value = 0.16;
      let lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      let lg = ctx.createGain(); lg.gain.value = 0.05;
      lfo.connect(lg); lg.connect(g.gain);
      src.connect(flt); flt.connect(g); g.connect(mediaState.master);
      src.start(0, (offset || 0) % 2); lfo.start();
      mediaState.nodes.push(src); mediaState.nodes.push(lfo);
    }
    function startChip(ctx, offset){
      let scale = [523.25,587.33,659.25,783.99,880,783.99,659.25,587.33,523.25,659.25,783.99,1046.5,880,783.99,659.25,587.33];
      let bass = [130.81,196,220,196];
      let step = Math.floor((offset || 0) / 0.214);
      function tick(){
        let t = ctx.currentTime + 0.03;
        let o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = scale[step % scale.length];
        let g = ctx.createGain();
        g.gain.setValueAtTime(0.045, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        o.connect(g); g.connect(mediaState.master); o.start(t); o.stop(t + 0.2);
        if(step % 4 === 0){
          let b = ctx.createOscillator(); b.type = 'triangle'; b.frequency.value = bass[(step / 4) % bass.length];
          let bg = ctx.createGain();
          bg.gain.setValueAtTime(0.07, t);
          bg.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
          b.connect(bg); bg.connect(mediaState.master); b.start(t); b.stop(t + 0.42);
        }
        step++;
      }
      tick();
      mediaState.timers.push(setInterval(tick, 214));
    }
    /* ----- 播放控制：位置以 offset + AudioContext 時鐘推算，seek 即改 offset 重播 ----- */
    function mediaDuration(){ return TRACKS[mediaState.track].dur; }
    function mediaPosition(){
      let d = mediaDuration();
      if(!mediaState.playing || !mediaState.ctx) return mediaState.offset % d;
      return (mediaState.offset + mediaState.ctx.currentTime - mediaState.startedAt) % d;
    }
    function formatTime(s){
      s = Math.max(0, Math.floor(s));
      return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    }
    function playMedia(){
      let ctx = ensureAudioContext(); if(!ctx) return;
      stopMediaNodes();
      let kind = TRACKS[mediaState.track].kind;
      if(kind === 'pad') startPad(ctx, mediaState.offset); else if(kind === 'rain') startRain(ctx, mediaState.offset); else startChip(ctx, mediaState.offset);
      mediaState.startedAt = ctx.currentTime;
      mediaState.playing = true;
      updateMediaUI(); updateMediaSession(); updateMediaProgress();
    }
    function pauseMedia(){
      mediaState.offset = mediaPosition();
      stopMediaNodes();
      mediaState.playing = false;
      updateMediaUI(); updateMediaSession(); updateMediaProgress();
    }
    function toggleMedia(){ if(mediaState.playing) pauseMedia(); else playMedia(); }
    function stepMedia(dir){
      mediaState.track = (mediaState.track + dir + TRACKS.length) % TRACKS.length;
      mediaState.offset = 0;
      saveMediaState();
      if(mediaState.playing) playMedia(); else { updateMediaUI(); updateMediaSession(); updateMediaProgress(); }
    }
    function seekMedia(pos){
      let d = mediaDuration();
      mediaState.offset = ((pos % d) + d) % d;
      if(mediaState.playing) playMedia(); else updateMediaProgress();
    }
    /* ----- 進度同步：媒體磚進度條、面板 seek 條、Media Session 位置 ----- */
    function updateMediaProgress(){
      let d = mediaDuration(), pos = mediaPosition(), ratio = d ? pos / d : 0;
      const bar = document.getElementById('mediaTileProg'); if(bar) bar.style.width = (ratio * 100).toFixed(1) + '%';
      const seek = document.getElementById('mediaSeek');
      if(seek && !mediaState.scrubbing) seek.value = Math.round(ratio * 1000);
      const cur = document.getElementById('mediaCur'); if(cur) cur.textContent = formatTime(pos);
      const du = document.getElementById('mediaDur'); if(du) du.textContent = formatTime(d);
      const cap = document.getElementById('mediaTileTrack');
      if(cap) cap.textContent = TRACKS[mediaState.track].name + ' · ' + (mediaState.playing ? '播放中' : '已暫停') + ' ' + formatTime(pos) + '/' + formatTime(d);
      if('mediaSession' in navigator && navigator.mediaSession.setPositionState){
        try{ navigator.mediaSession.setPositionState({duration:d, playbackRate:1, position:Math.min(pos, d)}); }catch(e){}
      }
    }
    setInterval(updateMediaProgress, 250);
    function updateMediaSession(){
      if(!('mediaSession' in navigator)) return;
      try{
        navigator.mediaSession.metadata = new MediaMetadata({title:TRACKS[mediaState.track].name, artist:'張廷愷作品集 · 即時合成音樂', album:'媒體控制'});
        navigator.mediaSession.playbackState = mediaState.playing ? 'playing' : 'paused';
        navigator.mediaSession.setActionHandler('play', playMedia);
        navigator.mediaSession.setActionHandler('pause', pauseMedia);
        navigator.mediaSession.setActionHandler('previoustrack', function(){ stepMedia(-1); });
        navigator.mediaSession.setActionHandler('nexttrack', function(){ stepMedia(1); });
        navigator.mediaSession.setActionHandler('seekto', function(e){ if(e.seekTime != null) seekMedia(e.seekTime); });
        navigator.mediaSession.setActionHandler('seekbackward', function(e){ seekMedia(mediaPosition() - (e.seekOffset || 10)); });
        navigator.mediaSession.setActionHandler('seekforward', function(e){ seekMedia(mediaPosition() + (e.seekOffset || 10)); });
      }catch(e){}
    }
    /* ----- UI 同步與事件綁定（磚上按鈕、曲目清單、seek／音量） ----- */
    function updateMediaUI(){
      let t = TRACKS[mediaState.track];
      let state = mediaState.playing ? '播放中' : '已暫停';
      const cap = document.getElementById('mediaTileTrack'); if(cap) cap.textContent = t.name + ' · ' + state;
      ['tilePlayIco','panelPlayIco'].forEach(function(id){ const el = document.getElementById(id); if(el) el.style.display = mediaState.playing ? 'none' : ''; });
      ['tilePauseIco','panelPauseIco'].forEach(function(id){ const el = document.getElementById(id); if(el) el.style.display = mediaState.playing ? '' : 'none'; });
      const nm = document.getElementById('mediaTrackName'); if(nm) nm.textContent = t.name;
      const ds = document.getElementById('mediaTrackDesc'); if(ds) ds.textContent = t.desc;
      const st = document.getElementById('mediaState'); if(st) st.textContent = state;
      const art = document.getElementById('mediaArt'); if(art) art.style.background = t.color;
      document.querySelectorAll('.media-track').forEach(function(b, i){ b.classList.toggle('on', i === mediaState.track); });
      const vol = document.getElementById('mediaVol'); if(vol) vol.value = Math.round(mediaState.vol * 100);
    }
    document.querySelectorAll('[data-mc]').forEach(function(b){
      b.addEventListener('click', function(e){
        e.preventDefault(); e.stopPropagation();
        let k = b.dataset.mc;
        if(k === 'toggle') toggleMedia();
        else if(k === 'next') stepMedia(1);
        else if(k === 'prev') stepMedia(-1);
      });
    });
    document.querySelectorAll('.media-track').forEach(function(b, i){
      b.addEventListener('click', function(){ mediaState.track = i; mediaState.offset = 0; saveMediaState(); playMedia(); });
    });
    const seekInput = document.getElementById('mediaSeek');
    if(seekInput){
      seekInput.addEventListener('pointerdown', function(){ mediaState.scrubbing = true; });
      seekInput.addEventListener('input', function(){
        let pos = seekInput.value / 1000 * mediaDuration();
        const cur = document.getElementById('mediaCur'); if(cur) cur.textContent = formatTime(pos);
        const bar = document.getElementById('mediaTileProg'); if(bar) bar.style.width = (seekInput.value / 10) + '%';
      });
      seekInput.addEventListener('change', function(){
        mediaState.scrubbing = false;
        seekMedia(seekInput.value / 1000 * mediaDuration());
      });
    }
    const volumeInput = document.getElementById('mediaVol');
    if(volumeInput) volumeInput.addEventListener('input', function(){
      mediaState.vol = volumeInput.value / 100;
      if(mediaState.master) mediaState.master.gain.value = mediaState.vol;
      saveMediaState();
    });
    updateMediaUI(); updateMediaProgress();
    }
  };
})();
