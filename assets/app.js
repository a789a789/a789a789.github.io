/* ==========================================================================
   app.js — 作品集主程式（Win8 / WP8 開始畫面）
   --------------------------------------------------------------------------
   模組分工（皆以 defer 依序載入，見 index.html）：
     assets/works.js   作品磚：GitHub API 即時讀取 + 靜態 fallback
     assets/media.js   媒體磚：WebAudio 合成音樂與 Media Session
     assets/app.js     本檔：路由、鎖定畫面、Charms、搜尋、動畫、個人化
     assets/win8-ui.js Windows8_UIKIT 引擎（圖示、Toast 等）
   載入順序刻意與原內嵌版相同：app 先於 win8-ui 執行，Win8UI 以
   存在檢查守門（hydrateIcons／pushToast 包裝函式），圖示由 win8-ui
   在 DOMContentLoaded 統一補齊。
   版型切換只看寬高比 3/5（isPhone），不用 pixel 寬度判斷。
   ========================================================================== */
(function () {
  'use strict';

  const APPS = ['about','projects','experience','certs','services','faq','contact','media','allapps'];
  const APP_META = {
    about:{name:'關於我', icon:'user', color:'w8-blue', desc:'專長與技能'},
    projects:{name:'作品展示', icon:'box', color:'w8-purple', desc:'全部作品'},
    experience:{name:'經歷與學歷', icon:'doc', color:'w8-blue', desc:'Garmin 測試實習等'},
    certs:{name:'證照與進修', icon:'shield', color:'w8-green', desc:'證照與 2027 目標'},
    services:{name:'接案服務', icon:'store', color:'w8-orange', desc:'服務與起價'},
    faq:{name:'常見問題', icon:'chat', color:'w8-purple', desc:'專長、證照、接案'},
    contact:{name:'聯絡我', icon:'mail', color:'w8-magenta', desc:'GitHub 與接案平台'},
    media:{name:'媒體控制', icon:'music', color:'w8-red', desc:'播放即時合成音樂'}
  };
  const COLORS = ['w8-blue','w8-purple','w8-teal','w8-magenta','w8-green','w8-orange','w8-red','w8-lime'];
  const COLOR_HEX = {'w8-blue':'#2d89ef','w8-purple':'#7e3878','w8-teal':'#00aba9','w8-magenta':'#ff0097','w8-green':'#00a300','w8-orange':'#da532c','w8-red':'#b91d47','w8-lime':'#99b433'};

  /* Win8 / WP8 版型切換只看寬高比 3/5，不用 pixel 寬度判斷 */
  const phoneQuery = window.matchMedia('(max-aspect-ratio: 3/5)');
  function isPhone(){ return phoneQuery.matches; }

  /* 共用小工具 */
  function escapeHtml(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function hydrateIcons(root){ if(window.Win8UI) Win8UI.hydrateIcons(root); }
  function pushToast(title, msg, cls){ if(window.Win8UI) Win8UI.pushToast(title, msg, cls); }

  /* 進場動畫狀態（先宣告，讓鎖定畫面提前解鎖時 startEntrance 可安全呼叫） */
  let entranceDone = false;

  document.getElementById('year').textContent = new Date().getFullYear();

  /* ==========================================================================
     時鐘與鎖定畫面
     ========================================================================== */
  const WEEK = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
  function pad2(n){ return String(n).padStart(2,'0'); }
  function tickClock(){
    let d = new Date();
    let t = pad2(d.getHours())+':'+pad2(d.getMinutes());
    let date = (d.getMonth()+1)+' 月 '+d.getDate()+' 日 · '+WEEK[d.getDay()];
    const lt = document.getElementById('lockTime'); if(lt) lt.textContent = t;
    const ld = document.getElementById('lockDate'); if(ld) ld.textContent = d.getFullYear()+' 年 '+date;
    const ct = document.getElementById('clockTime'); if(ct) ct.textContent = t;
    const cd = document.getElementById('clockDate'); if(cd) cd.textContent = d.getFullYear()+' 年 '+date;
    const wt = document.getElementById('wpTime'); if(wt) wt.textContent = t;
    const clockTileEl = document.getElementById('clockTile'); if(clockTileEl) clockTileEl.textContent = t;
    const clockTileDateEl = document.getElementById('clockTileDate'); if(clockTileDateEl) clockTileDateEl.textContent = date;
  }
  tickClock(); setInterval(tickClock, 20000);

  /* 鎖定畫面 */
  const lock = document.getElementById('lockScreen');
  let unlocked = false;
  try{ unlocked = sessionStorage.getItem('w8-unlocked') === '1'; }catch(e){}
  function unlock(instant){
    if(!lock || lock.classList.contains('gone')) return;
    lock.classList.add('gone');
    document.getElementById('startScreen').classList.add('entered');
    try{ sessionStorage.setItem('w8-unlocked','1'); }catch(e){}
    setTimeout(function(){ lock.style.display = 'none'; }, instant ? 0 : 600);
    let notifyOn = true; try{ notifyOn = localStorage.getItem('w8-notify') !== 'off'; }catch(e){}
    if(!instant && notifyOn) setTimeout(function(){ pushToast('歡迎來到張廷愷作品集', '點磁貼開啟應用程式，右下角 Charms 可搜尋與設定。', 'w8-blue'); }, 500);
    startEntrance();
  }
  lock.addEventListener('click', function(){ unlock(false); });
  lock.addEventListener('pointerdown', function(){ unlock(false); });
  window.addEventListener('keydown', function(){ unlock(false); });
  window.addEventListener('wheel', function(){ unlock(false); }, {passive:true});
  window.addEventListener('touchstart', function(){ unlock(false); }, {passive:true});
  if(unlocked || location.hash) unlock(true);

  /* ==========================================================================
     應用程式路由與磁貼啟動
     Win8：點磚 3D 翻轉，名稱與說明顯示在翻轉的磚內，放大至全螢幕後開啟
     WP8：不翻轉，按壓回饋後直接開啟（見 launchWithSplash）
     ========================================================================== */
  function closeApps(){
    document.querySelectorAll('.app-panel.open').forEach(function(p){ p.classList.remove('open'); });
  }
  let lastTile = null;
  function openPanel(id){
    closeApps();
    const p = document.getElementById(id);
    if(p){
      p.classList.add('open'); p.scrollTop = 0; animatePanel(p);
      if(lastTile && p.id === lastTile.panelId && !isPhone()){
        /* 磚面延續：翻轉展開的磚面淡出，App 內容在磚內顯現 */
        const veil = document.createElement('div');
        veil.className = 'tile-veil';
        veil.style.background = lastTile.bg;
        veil.innerHTML = '<i data-ico="'+lastTile.icon+'"></i><b>'+lastTile.name+'</b>'+(lastTile.desc?'<small>'+lastTile.desc+'</small>':'');
        document.body.appendChild(veil);
        hydrateIcons(veil);
        if(veil.animate){
          let vf = veil.animate([{opacity:1},{opacity:0}], {duration:340, delay:150, fill:'forwards'});
          vf.onfinish = function(){ veil.remove(); };
        } else veil.remove();
      }
    }
  }
  function closeToStart(){
    let p = document.querySelector('.app-panel.open');
    if(!p || isPhone() || !lastTile || p.id !== lastTile.panelId){ closeApps(); lastTile = null; return; }
    /* 返回：App 畫面收回成磚，翻回正面落回開始畫面 */
    let lt = lastTile; lastTile = null;
    const wrap = document.createElement('div');
    wrap.className = 'flip-launch';
    wrap.style.left = '0px'; wrap.style.top = '0px';
    wrap.style.width = window.innerWidth+'px'; wrap.style.height = window.innerHeight+'px';
    wrap.innerHTML = '<div class="fl-card" style="transform:rotateY(180deg)">'
      + '<div class="fl-face fl-front" style="background:'+lt.bg+'"><i data-ico="'+lt.icon+'"></i><span>'+lt.name+'</span></div>'
      + '<div class="fl-face fl-back" style="background:'+lt.bg+'"><i data-ico="'+lt.icon+'"></i><b>'+lt.name+'</b>'+(lt.desc?'<small>'+lt.desc+'</small>':'')+'</div>'
      + '</div>';
    document.body.appendChild(wrap);
    hydrateIcons(wrap);
    p.classList.remove('open');
    if(!wrap.animate){ wrap.remove(); return; }
    wrap.animate([
      {left:'0px', top:'0px', width:window.innerWidth+'px', height:window.innerHeight+'px'},
      {left:lt.rect.left+'px', top:lt.rect.top+'px', width:lt.rect.width+'px', height:lt.rect.height+'px'}
    ], {duration:440, easing:'cubic-bezier(.2,.8,.25,1)', fill:'forwards'});
    let cardAnim = wrap.querySelector('.fl-card').animate([
      {transform:'rotateY(180deg)'}, {transform:'rotateY(0deg)'}
    ], {duration:440, easing:'cubic-bezier(.2,.8,.25,1)', fill:'forwards'});
    cardAnim.onfinish = function(){ wrap.remove(); };
  }
  function animatePanel(p){
    let items = p.querySelectorAll('.work-card,.svc-card,.cert-card,.w8-list li,.panel,.contact-panel,.app-list button,.detail-hero,.detail-body');
    items.forEach(function(el, i){
      el.classList.remove('stagger-in');
      el.style.animationDelay = (i*75)+'ms';
      void el.offsetWidth;
      el.classList.add('stagger-in');
    });
    if(p.id === 'app-about'){
      p.querySelectorAll('.w8-stack-bar i').forEach(function(bar){
        if(!bar.dataset.w) bar.dataset.w = bar.style.width;
        bar.style.width = '0%';
        setTimeout(function(){ bar.style.width = bar.dataset.w; }, 120);
      });
    }
  }
  function route(){
    let h = location.hash.replace('#','');
    if(!h){ closeToStart(); return; }
    if(h.indexOf('work-') === 0){ works.open(h.slice(5)); return; }
    if(APPS.indexOf(h) >= 0){ openPanel('app-'+h); return; }
    closeApps();
  }
  window.addEventListener('hashchange', route);
  document.querySelectorAll('[data-back]').forEach(function(b){
    b.addEventListener('click', function(){ location.hash = ''; });
  });
  document.querySelectorAll('[data-back-work]').forEach(function(b){
    b.addEventListener('click', function(){ location.hash = 'projects'; });
  });
  function launchWithSplash(tile, done){
    if(!tile){ done(); return; }
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){ done(); return; }
    if(isPhone()){
      /* Windows Phone 8：點擊磁貼不翻轉，按壓回饋後直接開啟 */
      tile.classList.add('tile-press');
      setTimeout(function(){ tile.classList.remove('tile-press'); done(); }, 130);
      return;
    }
    flipLaunch(tile, done);
  }
  function flipLaunch(tile, done){
    /* Windows 8：磁貼翻面並放大至全螢幕，App 名稱與說明顯示在翻轉的磚內 */
    let r = tile.getBoundingClientRect();
    let meta = APP_META[tile.dataset.app] || {};
    let nameEl = tile.querySelector('.tile-name');
    let name = meta.name || (nameEl ? nameEl.textContent : '');
    let desc = meta.desc || tile.dataset.desc || '';
    let icoEl = tile.querySelector('[data-ico]');
    let iconName = meta.icon || (icoEl ? icoEl.dataset.ico : 'win');
    let bg = getComputedStyle(tile).backgroundColor;
    lastTile = tile.dataset.app ? {rect:r, bg:bg, name:name, desc:desc, icon:iconName, panelId:'app-'+tile.dataset.app}
      : (tile.dataset.work ? {rect:r, bg:bg, name:name, desc:desc, icon:iconName, panelId:'app-work'} : null);
    const wrap = document.createElement('div');
    wrap.className = 'flip-launch';
    wrap.style.left = r.left+'px'; wrap.style.top = r.top+'px';
    wrap.style.width = r.width+'px'; wrap.style.height = r.height+'px';
    wrap.innerHTML = '<div class="fl-card">'
      + '<div class="fl-face fl-front" style="background:'+bg+'"><i data-ico="'+iconName+'"></i><span>'+name+'</span></div>'
      + '<div class="fl-face fl-back" style="background:'+bg+'"><i data-ico="'+iconName+'"></i><b>'+name+'</b>'+(desc?'<small>'+desc+'</small>':'')+'</div>'
      + '</div>';
    document.body.appendChild(wrap);
    hydrateIcons(wrap);
    if(!wrap.animate){ wrap.remove(); done(); return; }
    wrap.animate([
      {left:r.left+'px', top:r.top+'px', width:r.width+'px', height:r.height+'px'},
      {left:'0px', top:'0px', width:window.innerWidth+'px', height:window.innerHeight+'px'}
    ], {duration:640, easing:'cubic-bezier(.2,.8,.25,1)', fill:'forwards'});
    wrap.querySelector('.fl-card').animate([
      {transform:'rotateY(0deg)'}, {transform:'rotateY(180deg)'}
    ], {duration:640, easing:'cubic-bezier(.2,.8,.25,1)', fill:'forwards'});
    setTimeout(function(){
      done();
      let fade = wrap.animate([{opacity:1},{opacity:0}], {duration:180, fill:'forwards'});
      fade.onfinish = function(){ wrap.remove(); };
    }, 660);
  }
  document.querySelectorAll('[data-app]').forEach(function(tile){
    tile.addEventListener('click', function(e){
      e.preventDefault();
      let app = tile.dataset.app;
      launchWithSplash(tile, function(){ location.hash = app; });
    });
  });
  document.querySelectorAll('#startScreen a.w8-tile[target="_blank"], #startScreen a.w8-tile[href="trains/"]').forEach(function(tile){
    tile.addEventListener('click', function(e){
      e.preventDefault();
      let href = tile.getAttribute('href');
      let blank = tile.target === '_blank';
      launchWithSplash(tile, function(){
        if(blank) window.open(href, '_blank', 'noopener'); else location.href = href;
      });
    });
  });
  document.getElementById('splashClose').addEventListener('click', function(){ if(window.Win8UI) Win8UI.closeSplash(); });
  document.getElementById('allAppsBtn').addEventListener('click', function(){ location.hash = 'allapps'; });

  /* ==========================================================================
     Hub 捲動：滾輪橫移 + 拖曳
     ========================================================================== */
  const hub = document.getElementById('hub');
  hub.addEventListener('wheel', function(e){
    if(e.ctrlKey) return;
    if(Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    let g = e.target.closest ? e.target.closest('.hub-group') : null;
    if(g && g.scrollHeight > g.clientHeight + 1){
      let canDown = e.deltaY > 0 && g.scrollTop + g.clientHeight < g.scrollHeight - 1;
      let canUp = e.deltaY < 0 && g.scrollTop > 0;
      if(canDown || canUp) return;
    }
    hub.scrollLeft += e.deltaY; e.preventDefault();
  }, {passive:false});
  let hubDrag = null, hubDragged = false;
  hub.addEventListener('pointerdown', function(e){ hubDrag = {x:e.clientX, sl:hub.scrollLeft}; hubDragged = false; });
  hub.addEventListener('pointermove', function(e){
    if(!hubDrag) return;
    let dx = e.clientX - hubDrag.x;
    if(Math.abs(dx) > 6){ hubDragged = true; hub.scrollLeft = hubDrag.sl - dx; }
  });
  window.addEventListener('pointerup', function(){ hubDrag = null; });
  hub.addEventListener('dragstart', function(e){ e.preventDefault(); });
  hub.addEventListener('click', function(e){ if(hubDragged){ e.preventDefault(); e.stopPropagation(); hubDragged = false; } }, true);

  /* ==========================================================================
     Charms 與側邊面板（搜尋／設定）
     ========================================================================== */
  const charms = document.getElementById('charms');
  const searchPanel = document.getElementById('searchPanel');
  const settingsPanel = document.getElementById('settingsPanel');
  function setCharms(open){ charms.classList.toggle('open', open); }
  function closeSides(){ searchPanel.classList.remove('open'); settingsPanel.classList.remove('open'); let si=document.getElementById('searchInput'); if(si && document.activeElement===si) si.blur(); }
  document.getElementById('charmsBtn').addEventListener('click', function(){ setCharms(!charms.classList.contains('open')); });
  document.getElementById('personalizeBtn').addEventListener('click', function(){ closeSides(); settingsPanel.classList.add('open'); });
  charms.querySelectorAll('[data-charm]').forEach(function(b){
    b.addEventListener('click', function(){
      let k = b.dataset.charm;
      setCharms(false);
      if(k === 'search'){ closeSides(); searchPanel.classList.add('open'); setTimeout(function(){ document.getElementById('searchInput').focus(); }, 320); renderSearch(''); }
      else if(k === 'settings'){ closeSides(); settingsPanel.classList.add('open'); }
      else if(k === 'start'){ closeSides(); location.hash = ''; }
      else if(k === 'share'){
        let data = {title:'張廷愷｜測試／IT × AI 作品集', text:'懂測試現場，用 AI 與自動化做測試。', url:'https://a789a789.github.io/'};
        if(navigator.share){ navigator.share(data).catch(function(){}); }
        else if(navigator.clipboard){ navigator.clipboard.writeText(data.url).then(function(){ pushToast('分享', '作品集連結已複製。', 'w8-teal'); }); }
      }
    });
  });
  document.addEventListener('click', function(e){
    if(charms.classList.contains('open') && !charms.contains(e.target) && !document.getElementById('charmsBtn').contains(e.target)) setCharms(false);
    [searchPanel, settingsPanel].forEach(function(p){
      if(p.classList.contains('open') && !p.contains(e.target) && !charms.contains(e.target) && !document.getElementById('startAppbar').contains(e.target)) p.classList.remove('open');
    });
  });
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape') return;
    if(searchPanel.classList.contains('open') || settingsPanel.classList.contains('open')) closeSides();
    else if(charms.classList.contains('open')) setCharms(false);
    else if(location.hash) location.hash = '';
  });

  /* ==========================================================================
     個人化：主題、主題色、開始畫面背景
     ========================================================================== */
  function setTheme(mode){
    if(window.Win8UI) Win8UI.setTheme(mode); else document.documentElement.dataset.theme = mode;
    try{ localStorage.setItem('w8-theme', mode); }catch(e){}
  }
  function toggleTheme(){
    let next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    pushToast('主題已切換', next === 'dark' ? '深色模式' : '淺色模式', 'w8-blue');
  }
  document.getElementById('themeBtn').addEventListener('click', toggleTheme);
  document.getElementById('themeDarkBtn').addEventListener('click', function(){ setTheme('dark'); });
  document.getElementById('themeLightBtn').addEventListener('click', function(){ setTheme('light'); });
  const accentColors = [['#2d89ef','藍'],['#00a300','綠'],['#da532c','橘'],['#b91d47','紅'],['#7e3878','紫'],['#00aba9','青'],['#ff0097','洋紅'],['#99b433','萊姆']];
  const accentRow = document.getElementById('accentRow');
  accentColors.forEach(function(a){
    const b = document.createElement('button');
    b.className = 'accent-dot'; b.style.background = a[0]; b.title = '主題色：'+a[1]; b.setAttribute('aria-label','主題色 '+a[1]);
    b.addEventListener('click', function(){
      if(window.Win8UI) Win8UI.setAccent(a[0]);
      try{ localStorage.setItem('w8-accent', a[0]); }catch(e){}
      pushToast('主題色', '已切換為'+a[1]+'色', 'w8-teal');
    });
    accentRow.appendChild(b);
  });
  const startBackgrounds = [['#14365e','深藍'],['#3b1d5e','深紫'],['#0f4c4c','深青'],['#5e1430','深紅'],['#14532d','深綠'],['#141414','黑']];
  const bgRow = document.getElementById('bgRow');
  startBackgrounds.forEach(function(a){
    const b = document.createElement('button');
    b.className = 'bg-dot'; b.style.background = a[0]; b.title = '開始畫面背景：'+a[1]; b.setAttribute('aria-label','開始畫面背景 '+a[1]);
    b.addEventListener('click', function(){
      document.documentElement.style.setProperty('--start-bg', a[0]);
      try{ localStorage.setItem('w8-startbg', a[0]); }catch(e){}
      pushToast('開始畫面背景', '已切換為'+a[1], 'w8-blue');
    });
    bgRow.appendChild(b);
  });

  /* ==========================================================================
     FAQ Pivot
     ========================================================================== */
  const faqRadios = document.querySelectorAll('#faqPivot input[name="faq"]');
  const faqPanels = document.querySelectorAll('#faqPivot .w8-pivot-panel');
  faqRadios.forEach(function(r, i){
    r.addEventListener('change', function(){
      faqPanels.forEach(function(p, j){ p.classList.toggle('on', i === j); });
    });
  });

  /* ==========================================================================
     搜尋與所有應用程式（索引含作品模組的即時清單）
     ========================================================================== */
  function searchIndex(){
    let idx = APPS.filter(function(a){ return a !== 'allapps'; }).map(function(a){
      return {type:'app', key:a, name:APP_META[a].name, desc:APP_META[a].desc, icon:APP_META[a].icon, color:APP_META[a].color};
    });
    works.list.forEach(function(w){
      idx.push({type:'work', key:w.slug, name:w.meta.title||'未命名作品', desc:(w.meta.tags||'作品'), icon:w.icon, color:w.color});
    });
    idx.push({type:'settings', key:'settings', name:'設定', desc:'主題、主題色、開始畫面背景、通知', icon:'settings', color:'blue'});
    idx.push({type:'settings', key:'settings', name:'個人化', desc:'主題色與開始畫面背景', icon:'sun', color:'purple'});
    idx.push({type:'settings', key:'settings', name:'通知', desc:'歡迎通知開關', icon:'bell', color:'teal'});
    return idx;
  }
  let searchScope = 'all';
  function goSearchItem(type, key){
    if(type === 'settings'){ location.hash = ''; settingsPanel.classList.add('open'); return; }
    location.hash = type === 'work' ? 'work-'+key : key;
  }
  function renderSearch(q){
    q = (q||'').trim().toLowerCase();
    let list = searchIndex().filter(function(it){
      if(searchScope !== 'all' && it.type !== searchScope) return false;
      return !q || (it.name+' '+it.desc).toLowerCase().indexOf(q) >= 0;
    });
    const box = document.getElementById('searchResults');
    box.innerHTML = list.length ? list.map(function(it){
      return '<button data-sr-type="'+it.type+'" data-sr-key="'+escapeHtml(it.key)+'"><i data-ico="'+it.icon+'" style="background:'+COLOR_HEX[it.color]+'"></i><span>'+escapeHtml(it.name)+'<small>'+escapeHtml(it.desc)+'</small></span></button>';
    }).join('') : '<p style="opacity:.8">找不到符合的項目。</p>';
    hydrateIcons(box);
    box.querySelectorAll('[data-sr-type]').forEach(function(b){
      b.addEventListener('click', function(){
        closeSides();
        goSearchItem(b.dataset.srType, b.dataset.srKey);
      });
    });
  }
  document.getElementById('searchInput').addEventListener('input', function(e){ renderSearch(e.target.value); });
  document.querySelectorAll('.scope-row button').forEach(function(b){
    b.addEventListener('click', function(){
      searchScope = b.dataset.scope;
      document.querySelectorAll('.scope-row button').forEach(function(x){ x.classList.toggle('on', x === b); });
      renderSearch(document.getElementById('searchInput').value);
    });
  });
  function renderAllApps(){
    const box = document.getElementById('allAppsList');
    let items = searchIndex().filter(function(it){ return it.type !== 'settings' || it.name === '設定'; });
    items.sort(function(a, b){ return a.name.localeCompare(b.name, 'zh-Hant'); });
    let groups = [], seen = {};
    items.forEach(function(it){
      let L = it.name.charAt(0).toUpperCase();
      if(!seen[L]){ seen[L] = []; groups.push(L); }
      seen[L].push(it);
    });
    box.innerHTML = groups.map(function(L){
      return '<button class="letter-head" data-letter="'+escapeHtml(L)+'"><b>'+escapeHtml(L)+'</b><span>'+escapeHtml(L)+'</span></button>'
        + seen[L].map(function(it){
          return '<button data-sr-type="'+it.type+'" data-sr-key="'+escapeHtml(it.key)+'"><i data-ico="'+it.icon+'" style="background:'+COLOR_HEX[it.color]+'"></i><span>'+escapeHtml(it.name)+'<small>'+escapeHtml(it.desc)+'</small></span></button>';
        }).join('');
    }).join('');
    const lg = document.getElementById('letterGrid');
    lg.innerHTML = groups.map(function(L){ return '<button data-jump="'+escapeHtml(L)+'">'+escapeHtml(L)+'</button>'; }).join('');
    hydrateIcons(box);
    box.querySelectorAll('[data-sr-type]').forEach(function(b){
      b.addEventListener('click', function(){ goSearchItem(b.dataset.srType, b.dataset.srKey); });
    });
    box.querySelectorAll('.letter-head').forEach(function(h){
      h.addEventListener('click', function(){ lg.classList.toggle('open'); });
    });
    lg.querySelectorAll('[data-jump]').forEach(function(b){
      b.addEventListener('click', function(){
        lg.classList.remove('open');
        let t = box.querySelector('.letter-head[data-letter="'+b.dataset.jump+'"]');
        if(t) t.scrollIntoView({behavior:'smooth', block:'start'});
      });
    });
  }


  /* ==========================================================================
     作品模組接線（assets/works.js）
     先以空清單渲染「所有應用程式」，再載入作品（快取命中時同步渲染），
     與原內嵌版順序相同；openPanel／route 以轉呼叫注入，後段包裝生效。
     ========================================================================== */
  const works = window.PortfolioWorks.create({
    escapeHtml: escapeHtml,
    pad2: pad2,
    colors: COLORS,
    colorHex: COLOR_HEX,
    launchWithSplash: launchWithSplash,
    openPanel: function(id){ openPanel(id); },
    closeApps: closeApps,
    renderAllApps: renderAllApps,
    route: function(){ route(); },
    hydrateIcons: hydrateIcons,
    applyTilePrefs: function(){ if(window.applyTilePrefs) window.applyTilePrefs(); }
  });
  renderAllApps();
  works.load();
  /* ==========================================================================
     動畫系統（進場級聯、數字計數、視差、漣漪等）
     ========================================================================== */
  entranceDone = false; /* 保留原行為：初始化到此重置，提前解鎖後重新鎖定仍會播進場 */
  function cascadeTiles(scope){
    scope.querySelectorAll('.w8-tile:not(.tile-anim)').forEach(function(el, i){
      el.classList.remove('pre-anim');
      let wave = Math.min(((el.offsetLeft/64)+(el.offsetTop/64))*70, 950);
      el.style.animationDelay = wave+'ms';
      el.classList.add('tile-anim');
      el.addEventListener('animationend', function(){ el.classList.remove('tile-anim'); el.style.animationDelay = ''; }, {once:true});
    });
  }
  function countUp(el){
    let target = parseInt(el.dataset.count, 10);
    if(isNaN(target)) return;
    let suffix = el.dataset.suffix || '';
    let start = null, dur = 950;
    function step(ts){
      if(!start) start = ts;
      let p = Math.min((ts-start)/dur, 1);
      let eased = 1-Math.pow(1-p, 3);
      el.textContent = Math.round(target*eased)+suffix;
      if(p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function startEntrance(){
    if(entranceDone) return;
    entranceDone = true;
    document.querySelectorAll('#startScreen .w8-tile').forEach(function(el){ el.classList.add('pre-anim'); });
    requestAnimationFrame(function(){
      cascadeTiles(document.querySelector('.hub-group'));
      document.querySelectorAll('[data-count]').forEach(countUp);
    });
    setTimeout(function(){
      document.querySelectorAll('.hub-group').forEach(cascadeTiles);
    }, 1600);
  }
  /* 群組捲入時磁貼依序飛入 */
  const groupIO = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(e.isIntersecting){ cascadeTiles(e.target); groupIO.unobserve(e.target); }
    });
  },{root: hub, threshold:.25});
  document.querySelectorAll('.hub-group').forEach(function(g){ groupIO.observe(g); });
  /* Hub 捲動進度條 */
  const hubProgress = document.createElement('div');
  hubProgress.id = 'hubProgress';
  hubProgress.innerHTML = '<i></i>';
  document.getElementById('startScreen').insertBefore(hubProgress, document.getElementById('startAppbar'));
  hub.addEventListener('scroll', function(){
    let max = hub.scrollWidth - hub.clientWidth;
    let pct = max > 0 ? (hub.scrollLeft/max)*100 : 100;
    hubProgress.querySelector('i').style.width = pct+'%';
  }, {passive:true});
  /* 滑鼠視差：開始畫面與鎖定畫面 */
  const startScreen = document.getElementById('startScreen');
  startScreen.addEventListener('mousemove', function(e){
    let x = (e.clientX/window.innerWidth - .5), y = (e.clientY/window.innerHeight - .5);
    hub.style.transform = 'translate('+(x*-8)+'px,'+(y*-5)+'px)';
  });
  if(lock){
    lock.addEventListener('mousemove', function(e){
      let x = (e.clientX/window.innerWidth - .5), y = (e.clientY/window.innerHeight - .5);
      lock.style.setProperty('--px', (x*36)+'px');
      lock.style.setProperty('--py', (y*24)+'px');
    });
  }
  /* AppBar 按鈕彈跳 */
  document.querySelectorAll('#startAppbar button').forEach(function(b){
    b.addEventListener('click', function(){
      b.classList.remove('bounce'); void b.offsetWidth; b.classList.add('bounce');
    });
  });
  /* 時鐘磁貼每分鐘脈衝 */
  let lastMinute = -1;
  setInterval(function(){
    let m = new Date().getMinutes();
    if(m !== lastMinute){
      lastMinute = m;
      const clockTileEl = document.getElementById('clockTile');
      if(clockTileEl){ clockTileEl.classList.remove('tick'); void clockTileEl.offsetWidth; clockTileEl.classList.add('tick'); }
    }
  }, 5000);
  /* 搜尋結果逐項飛入 */
  let renderSearchBase = renderSearch;
  renderSearch = function(q){
    renderSearchBase(q);
    document.querySelectorAll('#searchResults button').forEach(function(b, i){ b.style.animationDelay = (i*45)+'ms'; });
  };
  /* 漂浮方塊背景（開始畫面與鎖定畫面） */
  function createFloatLayer(host, count){
    if(!host) return;
    const layer = document.createElement('div');
    layer.className = 'float-layer';
    for(let i=0;i<count;i++){
      const s = document.createElement('span');
      let size = 8+Math.random()*36;
      s.style.width = size+'px'; s.style.height = size+'px';
      s.style.left = (Math.random()*100)+'%';
      s.style.opacity = (.08+Math.random()*.2).toFixed(2);
      s.style.animationDuration = (9+Math.random()*13)+'s';
      s.style.animationDelay = (-Math.random()*16)+'s';
      layer.appendChild(s);
    }
    host.insertBefore(layer, host.firstChild);
  }
  createFloatLayer(document.getElementById('startScreen'), 18);
  createFloatLayer(lock, 10);
  /* 磁貼點擊漣漪 */
  document.addEventListener('pointerdown', function(e){
    let tile = e.target.closest ? e.target.closest('.w8-tile') : null;
    if(!tile) return;
    let r = tile.getBoundingClientRect();
    const rip = document.createElement('span');
    rip.className = 'ripple';
    let d = Math.max(r.width, r.height);
    rip.style.width = d+'px'; rip.style.height = d+'px';
    rip.style.left = (e.clientX-r.left-d/2)+'px';
    rip.style.top = (e.clientY-r.top-d/2)+'px';
    tile.appendChild(rip);
    setTimeout(function(){ rip.remove(); }, 600);
  });
  /* Hub 群組視差 */
  hub.addEventListener('scroll', function(){
    document.querySelectorAll('.hub-group').forEach(function(g, i){
      g.style.transform = 'translateX('+(hub.scrollLeft*0.012*i)+'px)';
    });
  }, {passive:true});
  /* 時鐘磚秒數進度條 */
  (function(){
    const clockTileEl = document.getElementById('clockTile');
    if(!clockTileEl) return;
    const bar = document.createElement('div');
    bar.className = 'sec-bar';
    bar.innerHTML = '<i></i>';
    clockTileEl.parentNode.appendChild(bar);
    let fill = bar.querySelector('i');
    setInterval(function(){
      let d = new Date();
      fill.style.width = (((d.getSeconds()*1000+d.getMilliseconds())/60000)*100)+'%';
    }, 200);
  })();
  /* 數字數完彈跳 */
  let countUpBase = countUp;
  countUp = function(el){
    countUpBase(el);
    setTimeout(function(){ el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }, 980);
  };
  /* ==========================================================================
     Windows Phone Pivot（手機版群組分頁）
     ========================================================================== */
  const wpPivot = document.getElementById('wpPivot');
  const hubGroups = Array.prototype.slice.call(document.querySelectorAll('.hub-group'));
  const pivotButtons = [];
  hubGroups.forEach(function(g, i){
    let label = g.querySelector('h2') ? g.querySelector('h2').textContent : '第 '+(i+1)+' 頁';
    const b = document.createElement('button');
    b.textContent = label;
    if(i === 0) b.classList.add('on');
    b.addEventListener('click', function(){
      hub.scrollTo({left: g.offsetLeft, behavior:'smooth'});
    });
    wpPivot.appendChild(b);
    pivotButtons.push(b);
  });
  hub.addEventListener('scroll', function(){
    if(!phoneQuery.matches) return;
    let idx = Math.round(hub.scrollLeft/window.innerWidth);
    pivotButtons.forEach(function(b, i){
      let on = i === idx;
      if(on && !b.classList.contains('on')){
        b.classList.add('on');
        b.scrollIntoView({behavior:'smooth', inline:'center', block:'nearest'});
      } else if(!on) b.classList.remove('on');
    });
  }, {passive:true});
  document.querySelectorAll('.side-close').forEach(function(b){
    b.addEventListener('click', function(){ closeSides(); });
  });
  document.getElementById('searchBtn').addEventListener('click', function(){
    closeSides();
    searchPanel.classList.add('open');
    setTimeout(function(){ document.getElementById('searchInput').focus(); }, 320);
    renderSearch('');
  });

  /* ==========================================================================
     忠實還原：Win8 / WP8 行為
     磁貼個人化、通知開關、應用程式列、使用者選單、直接打字搜尋、
     語意縮放、最近使用切換器、Snap 檢視與 WP8 手勢
     ========================================================================== */
  /* 磁貼個人化（大小／即時磚／釘選） */
  document.querySelectorAll('.hub-group').forEach(function(g, gi){
    g.querySelectorAll('.w8-tile').forEach(function(t, ti){ if(!t.dataset.tid) t.dataset.tid = 'g'+gi+'t'+ti; });
  });
  function readTilePrefs(){
    try{ return JSON.parse(localStorage.getItem('w8-tiles') || '{}'); }catch(e){ return {}; }
  }
  function saveTilePref(tid, patch){
    let p = readTilePrefs(); p[tid] = Object.assign({}, p[tid], patch);
    try{ localStorage.setItem('w8-tiles', JSON.stringify(p)); }catch(e){}
  }
  const SIZE_CLASSES = ['w8-sm','w8-md','w8-wide','w8-lg'];
  window.applyTilePrefs = function(){
    let p = readTilePrefs();
    document.querySelectorAll('[data-tid]').forEach(function(t){
      let pref = p[t.dataset.tid]; if(!pref) return;
      if(pref.size){ SIZE_CLASSES.forEach(function(c){ t.classList.remove(c); }); t.classList.add(pref.size); }
      if(pref.pinned === false) t.style.display = 'none';
      if(pref.live === false) t.classList.remove('w8-live');
    });
  };
  document.querySelectorAll('#startScreen .w8-tile.w8-live').forEach(function(t){ t.dataset.liveable = '1'; });
  applyTilePrefs();
  let selectedTile = null;
  const tileCommandBar = document.getElementById('tileCmdBar');
  function selectTile(t){
    deselectTile();
    selectedTile = t;
    t.classList.add('tile-selected');
    document.getElementById('cmdLive').style.display = t.dataset.liveable ? '' : 'none';
    document.getElementById('cmdLive').lastChild.textContent = t.classList.contains('w8-live') ? '關閉即時磚' : '開啟即時磚';
    tileCommandBar.classList.add('open');
    document.getElementById('startAppbar').style.visibility = 'hidden';
  }
  function deselectTile(){
    if(selectedTile){ selectedTile.classList.remove('tile-selected'); if(selectedTile.blur) selectedTile.blur(); }
    selectedTile = null;
    tileCommandBar.classList.remove('open');
    document.getElementById('startAppbar').style.visibility = '';
  }
  document.getElementById('startScreen').addEventListener('contextmenu', function(e){
    let t = e.target.closest ? e.target.closest('.w8-tile') : null;
    e.preventDefault();
    if(t) selectTile(t);
    else if(!isPhone()) document.getElementById('startAppbar').classList.toggle('show');
  });
  let longPressTimer = null, longPressStart = null, suppressClick = false;
  document.getElementById('startScreen').addEventListener('pointerdown', function(e){
    let t = e.target.closest ? e.target.closest('.w8-tile') : null;
    if(!t) return;
    longPressStart = {x:e.clientX, y:e.clientY};
    longPressTimer = setTimeout(function(){ suppressClick = true; selectTile(t); setTimeout(function(){ suppressClick = false; }, 600); }, 550);
  });
  document.getElementById('startScreen').addEventListener('pointermove', function(e){
    if(longPressTimer && longPressStart && Math.hypot(e.clientX-longPressStart.x, e.clientY-longPressStart.y) > 10){ clearTimeout(longPressTimer); longPressTimer = null; }
  });
  ['pointerup','pointercancel'].forEach(function(ev){
    document.getElementById('startScreen').addEventListener(ev, function(){ if(longPressTimer){ clearTimeout(longPressTimer); longPressTimer = null; } });
  });
  document.getElementById('startScreen').addEventListener('click', function(e){
    if(suppressClick){ e.preventDefault(); e.stopPropagation(); suppressClick = false; }
  }, true);
  document.getElementById('startScreen').addEventListener('click', function(e){
    if(selectedTile && !(e.target.closest && e.target.closest('.w8-tile'))) deselectTile();
  }, true);
  document.getElementById('cmdResize').addEventListener('click', function(){
    if(!selectedTile) return;
    let cycle = isPhone() ? ['w8-sm','w8-md','w8-wide'] : SIZE_CLASSES;
    let cur = cycle.filter(function(c){ return selectedTile.classList.contains(c); })[0] || 'w8-md';
    let next = cycle[(cycle.indexOf(cur)+1) % cycle.length];
    SIZE_CLASSES.forEach(function(c){ selectedTile.classList.remove(c); });
    selectedTile.classList.add(next);
    saveTilePref(selectedTile.dataset.tid, {size: next});
  });
  document.getElementById('cmdLive').addEventListener('click', function(){
    if(!selectedTile) return;
    let on = selectedTile.classList.toggle('w8-live');
    saveTilePref(selectedTile.dataset.tid, {live: on});
    this.lastChild.textContent = on ? '關閉即時磚' : '開啟即時磚';
  });
  document.getElementById('cmdUnpin').addEventListener('click', function(){
    if(!selectedTile) return;
    saveTilePref(selectedTile.dataset.tid, {pinned: false});
    selectedTile.style.display = 'none';
    pushToast('已取消釘選', '可在「設定 → 重設開始畫面」還原。', 'w8-orange');
    deselectTile();
  });
  document.getElementById('cmdDone').addEventListener('click', deselectTile);
  function resetTilePrefs(){
    try{ localStorage.removeItem('w8-tiles'); }catch(e){}
    location.reload();
  }
  document.getElementById('resetTilesBtn').addEventListener('click', resetTilePrefs);
  /* 通知開關 */
  const notifyButton = document.getElementById('notifyBtn');
  function syncNotifyButton(){
    let on = true; try{ on = localStorage.getItem('w8-notify') !== 'off'; }catch(e){}
    notifyButton.textContent = '歡迎通知：' + (on ? '開' : '關');
  }
  notifyButton.addEventListener('click', function(){
    let on = true; try{ on = localStorage.getItem('w8-notify') !== 'off'; }catch(e){}
    try{ localStorage.setItem('w8-notify', on ? 'off' : 'on'); }catch(e){}
    syncNotifyButton();
  });
  syncNotifyButton();
  /* 應用程式列（桌機：右鍵／下緣滑出） */
  const startAppbar = document.getElementById('startAppbar');
  if(!isPhone()){
    startAppbar.classList.add('show');
    setTimeout(function(){ startAppbar.classList.remove('show'); }, 4500);
  }
  document.addEventListener('mousemove', function(e){
    if(isPhone()) return;
    if(e.clientY > window.innerHeight - 5) startAppbar.classList.add('show');
    if(e.clientX > window.innerWidth - 4 && (e.clientY < 90 || e.clientY > window.innerHeight - 90)) setCharms(true);
    if(e.clientX < 5 && recentApps.length && !appSwitcher.classList.contains('show')) showSwitcher();
  });
  /* 使用者選單 */
  const userMenu = document.getElementById('userMenu');
  document.getElementById('userTile').addEventListener('click', function(e){
    e.stopPropagation();
    userMenu.classList.toggle('open');
  });
  document.addEventListener('click', function(e){
    if(userMenu.classList.contains('open') && !userMenu.contains(e.target)) userMenu.classList.remove('open');
  });
  userMenu.querySelectorAll('[data-um]').forEach(function(b){
    b.addEventListener('click', function(){
      userMenu.classList.remove('open');
      let k = b.dataset.um;
      if(k === 'about') location.hash = 'about';
      else if(k === 'personalize'){ closeSides(); settingsPanel.classList.add('open'); }
      else if(k === 'lock'){
        location.hash = '';
        try{ sessionStorage.removeItem('w8-unlocked'); }catch(e){}
        lock.style.display = '';
        void lock.offsetWidth;
        lock.classList.remove('gone');
      }
    });
  });
  /* 直接打字搜尋 */
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape'){ deselectTile(); userMenu.classList.remove('open'); document.getElementById('zoomView').classList.remove('open'); }
    if(e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
    if(!/[a-zA-Z0-9\u4e00-\u9fff]/.test(e.key)) return;
    let tag = (e.target && e.target.tagName) || '';
    if(tag === 'INPUT' || tag === 'TEXTAREA') return;
    if(document.querySelector('.app-panel.open')) return;
    if(searchPanel.classList.contains('open')) return;
    closeSides();
    searchPanel.classList.add('open');
    const inp = document.getElementById('searchInput');
    inp.value = e.key;
    renderSearch(e.key);
    setTimeout(function(){ inp.focus(); inp.setSelectionRange(1,1); }, 320);
  });
  /* 語意縮放 */
  const zoomView = document.getElementById('zoomView');
  const GROUP_COLORS = ['#2d89ef','#7e3878','#00aba9','#00a300','#da532c','#b91d47','#ff0097','#99b433'];
  function openZoom(){
    const grid = document.getElementById('zoomGrid');
    grid.innerHTML = hubGroups.map(function(g, i){
      let name = g.querySelector('h2') ? g.querySelector('h2').textContent : '群組 '+(i+1);
      let n = g.querySelectorAll('.w8-tile').length;
      return '<button data-zoom="'+i+'" style="background:'+GROUP_COLORS[i % GROUP_COLORS.length]+'"><span>'+escapeHtml(name)+'</span><small>'+n+' 個磁貼</small></button>';
    }).join('');
    grid.querySelectorAll('[data-zoom]').forEach(function(b){
      b.addEventListener('click', function(){
        zoomView.classList.remove('open');
        let g = hubGroups[+b.dataset.zoom];
        hub.scrollTo({left: g.offsetLeft, behavior:'smooth'});
      });
    });
    zoomView.classList.add('open');
  }
  document.getElementById('zoomBtn').addEventListener('click', openZoom);
  zoomView.addEventListener('click', function(e){ if(e.target === zoomView) zoomView.classList.remove('open'); });
  let zoomWheelAt = 0;
  hub.addEventListener('wheel', function(e){
    if(e.ctrlKey){
      e.preventDefault();
      let now = Date.now();
      if(now - zoomWheelAt < 450) return;
      zoomWheelAt = now;
      zoomView.classList.contains('open') ? zoomView.classList.remove('open') : openZoom();
    }
  }, {passive:false});
  /* 最近使用的應用程式（左緣切換器） */
  let recentApps = [];
  const appSwitcher = document.getElementById('appSwitcher');
  let openPanelBase = openPanel;
  openPanel = function(id){
    deselectTile();
    appSwitcher.classList.remove('show');
    openPanelBase(id);
    let key = id.replace('app-','');
    let meta = APP_META[key];
    if(meta){
      recentApps = recentApps.filter(function(r){ return r.key !== key; });
      recentApps.unshift({key:key, name:meta.name, icon:meta.icon, color:meta.color});
      recentApps = recentApps.slice(0,5);
    }
  };
  function showSwitcher(){
    appSwitcher.innerHTML = recentApps.map(function(r){
      return '<button data-sw="'+escapeHtml(r.key)+'" style="background:'+COLOR_HEX[r.color]+'"><i data-ico="'+r.icon+'"></i><span>'+escapeHtml(r.name)+'</span></button>';
    }).join('');
    hydrateIcons(appSwitcher);
    appSwitcher.querySelectorAll('[data-sw]').forEach(function(b){
      b.addEventListener('click', function(){ appSwitcher.classList.remove('show'); location.hash = b.dataset.sw; });
    });
    appSwitcher.classList.add('show');
    clearTimeout(appSwitcher._t);
    appSwitcher._t = setTimeout(function(){ appSwitcher.classList.remove('show'); }, 2600);
  }
  appSwitcher.addEventListener('mouseenter', function(){ clearTimeout(appSwitcher._t); });
  appSwitcher.addEventListener('mouseleave', function(){ appSwitcher.classList.remove('show'); });
  document.addEventListener('click', function(e){
    if(appSwitcher.classList.contains('show') && !appSwitcher.contains(e.target)) appSwitcher.classList.remove('show');
  });
  /* Snap 檢視 */
  document.querySelectorAll('.app-panel .app-head').forEach(function(h){
    const b = document.createElement('button');
    b.className = 'app-back app-snap';
    b.setAttribute('aria-label','Snap 檢視');
    b.innerHTML = '<i data-ico="expand"></i>';
    b.addEventListener('click', function(){
      let p = h.closest('.app-panel');
      p.classList.toggle('snapped');
    });
    h.appendChild(b);
  });
  hydrateIcons(document.body);
  /* Windows Phone 行為 */
  document.getElementById('wpArrow').addEventListener('click', function(){ location.hash = 'allapps'; });
  let touchStartX = null, touchStartY = null;
  hub.addEventListener('touchstart', function(e){ touchStartX = e.touches[0].clientX; touchStartY = e.touches[0].clientY; }, {passive:true});
  hub.addEventListener('touchend', function(e){
    if(touchStartX === null || !isPhone()) return;
    let dx = e.changedTouches[0].clientX - touchStartX;
    let dy = e.changedTouches[0].clientY - touchStartY;
    let idx = Math.round(hub.scrollLeft/window.innerWidth);
    if(dx < -70 && Math.abs(dy) < 60 && idx >= hubGroups.length - 1) location.hash = 'allapps';
    touchStartX = null;
  }, {passive:true});
  document.getElementById('app-allapps').addEventListener('touchstart', function(e){ touchStartX = e.touches[0].clientX; }, {passive:true});
  document.getElementById('app-allapps').addEventListener('touchend', function(e){
    if(touchStartX === null || !isPhone()) return;
    if(e.changedTouches[0].clientX - touchStartX > 80) location.hash = '';
    touchStartX = null;
  }, {passive:true});
  const wpStatusBar = document.getElementById('wpStatusBar');
  wpStatusBar.addEventListener('click', function(){
    wpStatusBar.classList.add('show-icons');
    setTimeout(function(){ wpStatusBar.classList.remove('show-icons'); }, 4000);
  });
  const wpMenu = document.getElementById('wpMenu');
  document.getElementById('moreBtn').addEventListener('click', function(e){
    e.stopPropagation();
    wpMenu.classList.toggle('open');
  });
  document.addEventListener('click', function(e){
    if(wpMenu.classList.contains('open') && !wpMenu.contains(e.target)) wpMenu.classList.remove('open');
  });
  wpMenu.querySelectorAll('[data-wm]').forEach(function(b){
    b.addEventListener('click', function(){
      wpMenu.classList.remove('open');
      let k = b.dataset.wm;
      if(k === 'zoom') openZoom();
      else if(k === 'reset') resetTilePrefs();
      else if(k === 'about'){ closeSides(); settingsPanel.classList.add('open'); }
      else if(k === 'share'){
        let data = {title:'張廷愷｜測試／IT × AI 作品集', text:'懂測試現場，用 AI 與自動化做測試。', url:'https://a789a789.github.io/'};
        if(navigator.share){ navigator.share(data).catch(function(){}); }
        else if(navigator.clipboard){ navigator.clipboard.writeText(data.url).then(function(){ pushToast('分享', '作品集連結已複製。', 'w8-teal'); }); }
      }
    });
  });


  /* ==========================================================================
     初始化收尾：媒體磚（assets/media.js）後依目前 hash 路由
     ========================================================================== */
  window.PortfolioMedia.init();
  route();
})();
