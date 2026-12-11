/* ==========================================================================
   Windows 8 & 8.1 Modern UI Kit — 獨立互動引擎與向量圖示 SDK (win8-ui.js)
   ========================================================================== */
const SVG_ICONS = {
  win: '<svg class="w8-svg fill" viewBox="0 0 24 24"><path d="M3 5.5L10.5 4.4V11.5H3V5.5ZM11.6 4.2L21 2.8V11.5H11.6V4.2ZM3 12.5H10.5V19.6L3 18.5V12.5ZM11.6 12.5H21V21.2L11.6 19.8V12.5Z"/></svg>',
  more: '<svg class="w8-svg fill" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  menu: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  search: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>',
  close: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>',
  back: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  next: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  home: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M6 10v10h12V10"/></svg>',
  user: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
  mail: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>',
  music: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  sun: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
  star: '<svg class="w8-svg fill" viewBox="0 0 24 24"><path d="M12 2l2.9 6.3L22 9.2l-5 4.8 1.2 7L12 17.7 5.8 21l1.2-7-5-4.8 7.1-.9z"/></svg>',
  settings: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>',
  plus: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></svg>',
  check: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 12l5 5 11-11"/></svg>',
  box: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16"/></svg>',
  pin: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6zM12 15v6"/></svg>',
  cloud: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M6.5 19h11a4.5 4.5 0 0 0 .5-9A6 6 0 0 0 6.2 8.5 4.5 4.5 0 0 0 6.5 19z"/></svg>',
  lock: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  play: '<svg class="w8-svg fill" viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>',
  pause: '<svg class="w8-svg fill" viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>',
  prev: '<svg class="w8-svg fill" viewBox="0 0 24 24"><rect x="5" y="5" width="2.5" height="14"/><path d="M19 5L9 12l10 7z"/></svg>',
  nextTrack: '<svg class="w8-svg fill" viewBox="0 0 24 24"><rect x="16.5" y="5" width="2.5" height="14"/><path d="M5 5l10 7-10 7z"/></svg>',
  refresh: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M20 11A8 8 0 1 0 18 17M20 4v7h-7"/></svg>',
  shuffle: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  vol: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8M19.5 5.5a8.5 8.5 0 0 1 0 13"/></svg>',
  mute: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4zM16 9l5 6M21 9l-5 6"/></svg>',
  phone: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
  chat: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4V5z"/></svg>',
  map: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2"/></svg>',
  camera: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  globe: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  doc: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5"/></svg>',
  folder: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v11H3z"/></svg>',
  store: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M5 8h14l1 13H4L5 8zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  desktop: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12"/><path d="M8 20h8M12 16v4"/></svg>',
  cal: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  game: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="10" rx="3"/><path d="M8 10v4M6 12h4"/><circle cx="15.5" cy="11" r="1" fill="currentColor"/><circle cx="17.5" cy="13" r="1" fill="currentColor"/></svg>',
  share: '<svg class="w8-svg" viewBox="0 0 24 24"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 10.8l7.4-4.6M8.3 13.2l7.4 4.6"/></svg>',
  device: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="2" y="5" width="14" height="10"/><rect x="14" y="9" width="8" height="11" fill="var(--w8-bg,#111)"/></svg>',
  wifi: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/></svg>',
  battery: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="2" y="7" width="17" height="10"/><rect x="4" y="9" width="11" height="6" fill="currentColor" stroke="none"/><path d="M21 10v4"/></svg>',
  bell: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4l2-2zM10 20h4"/></svg>',
  shield: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/></svg>',
  download: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>',
  cc: '<svg class="w8-svg" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14"/><path d="M10 10a2 2 0 1 0 0 4M16 10a2 2 0 1 0 0 4"/></svg>',
  expand: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  chart: '<svg class="w8-svg" viewBox="0 0 24 24"><path d="M4 20h16M6 16v-5M11 16V7M16 16v-8M20 16V4"/></svg>'
};
function ico(name){return SVG_ICONS[name]||SVG_ICONS.win}
function hydrateIcons(root=document){
  root.querySelectorAll('[data-ico]').forEach(el=>{
    el.innerHTML=ico(el.dataset.ico);
  });
}

/* 獨立 SDK 雙檔打包下載（win8-ui.css + win8-ui.js） */
function downloadTextFile(filename, content){
  const blob = new Blob([content], {type:'text/plain;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}
function exportSdkFiles(){
  const cssCode = document.getElementById('w8css').textContent.trim();
  const runtimeHelpers = `
/* 自動初始化（供外部網頁引入 win8-ui.js 後自動運作） */
window.Win8UI = {
  ico, hydrateIcons, pushToast, launchTile, closeSplash,
  biUpdate, biHighlight, biColHighlight, renderCal, calNav, calAdd,
  setAccent(hex){ document.documentElement.style.setProperty('--w8-accent', hex); },
  setTheme(mode){ document.documentElement.dataset.theme = mode; }
};
document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons(document);
  document.querySelectorAll('.w8-cal').forEach(renderCal);
  if (!document.getElementById('toastStack')) {
    const s = document.createElement('div');
    s.id = 'toastStack'; s.className = 'w8-toast-stack';
    document.body.append(s);
  }
});
`;
  const jsCode = [
    document.getElementById('w8sdk').textContent.trim(),
    document.getElementById('w8runtime').textContent.trim(),
    runtimeHelpers.trim()
  ].join('\n\n');
  downloadTextFile('win8-ui.css', cssCode);
  setTimeout(()=>downloadTextFile('win8-ui.js', jsCode), 250);
  pushToast('SDK 套件已匯出', '已下載 win8-ui.css 與 win8-ui.js，其他網頁引入即可直接使用！', 'w8-green');
}

/* FreeCodePen / CodePen 三分頁程式碼分割匯出 */
function openFreeCodePenModal(){
  const styles = [...document.querySelectorAll('style')].map(s=>s.textContent.trim()).join('\n\n');
  const clone = document.body.cloneNode(true);
  clone.querySelectorAll('script').forEach(s=>s.remove());
  const fcpModal = clone.querySelector('#fcpDialog');
  if(fcpModal) fcpModal.remove();
  const htmlCode = clone.innerHTML.trim();
  const jsCode = [...document.querySelectorAll('script')].map(s=>s.textContent.trim()).join('\n\n');

  document.getElementById('fcpHtml').value = htmlCode;
  document.getElementById('fcpCss').value = styles;
  document.getElementById('fcpJs').value = jsCode;
  document.getElementById('fcpDialog').showModal();
}

/* 右上角系統 Toast 通知佇列推送 */
function pushToast(title,msg,cls=''){
 const stack=document.getElementById('toastStack');if(!stack)return;
 const el=document.createElement('div');
 el.className='w8-toast'+(cls?' '+cls:'');
 el.innerHTML=`<b>${title}</b><small>${msg}</small><button class="w8-toast-x" aria-label="關閉">${ico('close')}</button>`;
 const kill=()=>{el.style.opacity='0';el.style.transform='translateX(110%)';setTimeout(()=>el.remove(),220)};
 el.querySelector('.w8-toast-x').onclick=kill;
 stack.append(el);
 setTimeout(kill,3400);
}

/* Power View BI 商業智慧分析圖表互動邏輯 */
const BI_DATA = {
  all:     { rev:'$14.8M', revD:'▲ +18.4% YoY', gm:'42.6%', gmD:'▲ +3.1% 優於基準', cv:'28.4%', cvD:'▲ +4.2% 本季新高', st:'84,210', stD:'▲ +9,420 新增', segs:[45,30,25], cols:[68,82,76,96] },
  north:   { rev:'$6.9M',  revD:'▲ +22.1% YoY', gm:'44.8%', gmD:'▲ +4.0% 優於基準', cv:'31.2%', cvD:'▲ +5.1% 北區領先', st:'39,400', stD:'▲ +4,810 新增', segs:[52,28,20], cols:[74,88,80,98] },
  central: { rev:'$4.5M',  revD:'▲ +15.2% YoY', gm:'41.0%', gmD:'▲ +1.8% 優於基準', cv:'26.5%', cvD:'▲ +2.9% 穩定成長', st:'25,180', stD:'▲ +2,640 新增', segs:[40,35,25], cols:[62,75,70,89] },
  south:   { rev:'$3.4M',  revD:'▲ +14.8% YoY', gm:'39.5%', gmD:'▼ -0.4% 略低基準', cv:'25.1%', cvD:'▲ +3.4% 加速追趕', st:'19,630', stD:'▲ +1,970 新增', segs:[36,28,36], cols:[58,70,74,86] }
};
function biUpdate(dash, region){
  const d = BI_DATA[region] || BI_DATA.all;
  dash.dataset.region = region;
  dash.querySelector('[data-kpi-rev]').textContent = d.rev;
  dash.querySelector('[data-kpi-rev-d]').textContent = d.revD;
  dash.querySelector('[data-kpi-gm]').textContent = d.gm;
  dash.querySelector('[data-kpi-gm-d]').textContent = d.gmD;
  dash.querySelector('[data-kpi-cv]').textContent = d.cv;
  dash.querySelector('[data-kpi-cv-d]').textContent = d.cvD;
  dash.querySelector('[data-kpi-st]').textContent = d.st;
  dash.querySelector('[data-kpi-st-d]').textContent = d.stD;
  const gmEl = dash.querySelector('[data-kpi-gm-d]');
  gmEl.classList.toggle('down', d.gmD.startsWith('▼'));

  const C_CIRC = 226.2;
  let offset = 0;
  const labels = ['雲端平台','企業授權','裝置硬體'];
  d.segs.forEach((pct, idx) => {
    const len = +(pct / 100 * C_CIRC).toFixed(1);
    const seg = dash.querySelector(`.w8-donut-seg[data-seg="${idx}"]`);
    if (seg) {
      seg.setAttribute('stroke-dasharray', `${len} ${C_CIRC}`);
      seg.setAttribute('stroke-dashoffset', `${-offset}`);
    }
    const leg = dash.querySelector(`.w8-bi-leg-item[data-seg="${idx}"] b`);
    if (leg) leg.textContent = pct + '%';
    offset += len;
  });
  const donutWrap = dash.querySelector('.w8-donut-wrap');
  donutWrap.classList.remove('dim');
  donutWrap.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
  dash.querySelector('[data-donut-val]').textContent = d.segs[0] + '%';
  dash.querySelector('[data-donut-lbl]').textContent = labels[0];

  d.cols.forEach((h, q) => {
    const bar = dash.querySelector(`.w8-col-bar[data-q="${q}"]`);
    if (bar) bar.style.height = h + '%';
  });
  const colChart = dash.querySelector('.w8-col-chart');
  colChart.classList.remove('dim');
  colChart.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
}
function biHighlight(wrap, segIdx){
  const targetSeg = wrap.querySelector(`.w8-donut-seg[data-seg="${segIdx}"]`);
  const alreadyOn = wrap.classList.contains('dim') && targetSeg.classList.contains('on');
  wrap.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
  if (alreadyOn) {
    wrap.classList.remove('dim');
    return;
  }
  wrap.classList.add('dim');
  wrap.querySelectorAll(`[data-seg="${segIdx}"]`).forEach(x => x.classList.add('on'));
  const leg = wrap.querySelector(`.w8-bi-leg-item[data-seg="${segIdx}"]`);
  if (leg) {
    wrap.querySelector('[data-donut-lbl]').textContent = leg.querySelector('span').textContent;
    wrap.querySelector('[data-donut-val]').textContent = leg.querySelector('b').textContent;
  }
}
function biColHighlight(grp){
  const chart = grp.parentElement;
  const alreadyOn = chart.classList.contains('dim') && grp.classList.contains('on');
  chart.querySelectorAll('.on').forEach(x => x.classList.remove('on'));
  if (alreadyOn) {
    chart.classList.remove('dim');
    return;
  }
  chart.classList.add('dim');
  grp.classList.add('on');
}

/* 三大裝置模擬器互動控制函式 */
function wpOpen(el,title,iconKey){
 const scr=el.closest('.w8-wp-screen'),ov=scr.querySelector('.w8-wp-overlay');
 ov.style.background=el.classList.contains('w8-tile')?getComputedStyle(el).backgroundColor:'var(--w8-accent)';
 ov.querySelector('[data-wp-title]').textContent=title;
 ov.querySelector('[data-wp-icon]').innerHTML=ico(iconKey);
 ov.classList.add('on');
}
function rtOpen(el,title,iconKey){
 const scr=el.closest('.w8-rt-screen'),win=scr.querySelector('.w8-rt-appwin');
 win.querySelector('[data-rt-title]').textContent=title;
 win.querySelector('[data-rt-icon]').innerHTML=ico(iconKey);
 win.querySelector('[data-rt-big]').innerHTML=ico(iconKey);
 win.querySelector('[data-rt-h]').textContent=title;
 win.classList.add('on');
}
function osOpen(os,title,iconKey){
 os.classList.add('desktop');
 const win=os.querySelector('.w8-os-win');
 win.querySelector('[data-os-wtitle]').textContent=title;
 win.querySelector('[data-os-wh]').textContent=title;
 win.querySelector('.w8-titlebar-t i').innerHTML=ico(iconKey);
 win.classList.add('on');
}

/* IE 11 模擬網頁載入進度條動畫 */
function ieLoad(bar){
 const ld=bar&&bar.querySelector('.w8-ie-load');if(!ld)return;
 ld.classList.add('run');ld.style.width='25%';
 setTimeout(()=>ld.style.width='78%',140);
 setTimeout(()=>{ld.style.width='100%';setTimeout(()=>{ld.classList.remove('run');ld.style.width='0'},220)},420);
}

/* Xbox Music 播放器即時時間軸與切歌引擎 */
const XBOX_TRACKS=[
 {t:'Metro Horizon (Win8 Theme)',a:'Xbox Music Studio • 精選專輯',dur:225},
 {t:'Surface Touch Pulse',a:'Modern UI Orchestra • 科技原聲帶',dur:198},
 {t:'SkyDrive Cloud Drift',a:'Ambient Windows • 輕電子精選',dur:254}
];
let xboxTimer=null;
function fmtSec(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function xboxToggle(bar){
 const btn=bar.querySelector('.big'),playing=bar.classList.toggle('playing');
 btn.innerHTML=ico(playing?'pause':'play');
 clearInterval(xboxTimer);
 if(playing){
  xboxTimer=setInterval(()=>{
   const r=bar.querySelector('input[type=range]'),v=+r.value;
   const tr=XBOX_TRACKS[+bar.dataset.track||0];
   const nv=v>=100?0:v+1;
   r.value=nv;r.style.setProperty('--v',nv+'%');
   r.previousElementSibling.textContent=fmtSec(Math.round(nv/100*tr.dur));
  },1000);
 }
}
function xboxStep(bar,dir){
 const idx=((+bar.dataset.track||0)+dir+XBOX_TRACKS.length)%XBOX_TRACKS.length;
 bar.dataset.track=idx;
 const tr=XBOX_TRACKS[idx];
 bar.querySelector('.w8-xbox-meta b').textContent=tr.t;
 bar.querySelector('.w8-xbox-meta small').textContent=tr.a;
 const r=bar.querySelector('input[type=range]');
 r.value=0;r.style.setProperty('--v','0%');
 r.previousElementSibling.textContent='00:00';
 r.nextElementSibling.textContent=fmtSec(tr.dur);
 pushToast('Xbox 音樂',`正在播放：${tr.t}`,'w8-green');
}

/* Xbox Video 播放器即時播放與進度計時 */
let videoTimer=null;
function videoToggle(box){
 const btn=box.querySelector('[data-vplay]'),center=box.querySelector('.w8-video-center span');
 const playing=box.classList.toggle('playing');
 btn.innerHTML=ico(playing?'pause':'play');
 center.innerHTML=playing?'● 正在播放 1080p HD 視訊...':`${ico('play')} 點擊畫面或下方按鈕繼續播放`;
 clearInterval(videoTimer);
 if(playing){
  videoTimer=setInterval(()=>{
   const r=box.querySelector('input[type=range]'),v=+r.value>=100?0:+r.value+1;
   r.value=v;r.style.setProperty('--v',v+'%');
   r.previousElementSibling.textContent=fmtSec(Math.round(v*7.2));
  },1000);
 }
}

/* Modern 行事曆與月曆 UI/UX 互動邏輯 */
const CAL_EVENTS = {
  '2026-11-12': [{t:'09:30 - 10:30', title:'Windows 8.1 UI 設計規範同步'}],
  '2026-11-19': [
    {t:'10:00 - 11:30', title:'專案架構與 Modern 互動檢視（會議室 A）'},
    {t:'14:00 - 15:00', title:'SkyDrive 離線快取測試'}
  ],
  '2026-11-24': [{t:'16:00 - 17:00', title:'月度設計系統回顧'}]
};
function renderCal(cal){
  const y=+cal.dataset.y,m=+cal.dataset.m,sel=cal.dataset.sel,today='2026-11-19';
  const grid=cal.querySelector('.w8-cal-grid'),months=cal.querySelector('.w8-cal-months');
  cal.querySelector('.w8-cal-title').textContent=`${y} 年 ${m+1} 月 ▾`;
  const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),prevDays=new Date(y,m,0).getDate();
  grid.innerHTML='';
  for(let i=0;i<42;i++){
    let cy=y,cm=m,cd=i-first+1,mute=false;
    if(cd<1){cm--;if(cm<0){cm=11;cy--}cd=prevDays+cd;mute=true}
    else if(cd>days){cm++;if(cm>11){cm=0;cy++}cd=cd-days;mute=true}
    const key=`${cy}-${String(cm+1).padStart(2,'0')}-${String(cd).padStart(2,'0')}`;
    const evs=CAL_EVENTS[key]||[];
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='w8-cal-day'+(mute?' mute':'')+(key===today?' today':'')+(key===sel?' sel':'');
    btn.innerHTML=`<span>${cd}</span>`+(evs.length?`<div class="w8-cal-dots">${evs.slice(0,3).map(()=>'<i></i>').join('')}</div>`:'');
    btn.onclick=()=>{cal.dataset.y=cy;cal.dataset.m=cm;cal.dataset.sel=key;renderCal(cal)};
    grid.append(btn);
  }
  months.innerHTML=Array.from({length:12},(_,i)=>`<button type="button" class="${i===m?'on':''}" onclick="const c=this.closest('.w8-cal');c.dataset.m=${i};c.querySelector('.w8-cal-main').classList.remove('zoomed');renderCal(c)">${i+1} 月</button>`).join('');
  const [sy,sm,sd]=sel.split('-').map(Number);
  const wdays=['日','一','二','三','四','五','六'];
  const wd=wdays[new Date(sy,sm-1,sd).getDay()];
  cal.querySelector('.w8-cal-side h3').textContent=`${sm} 月 ${sd} 日（星期${wd}）`;
  const list=CAL_EVENTS[sel]||[];
  cal.querySelector('.w8-cal-agenda').innerHTML=list.length
    ?list.map(e=>`<div class="w8-cal-ev"><small>${e.t}</small><b>${e.title}</b></div>`).join('')
    :'<p class="w8-p" style="font-size:13px">本日尚無排定行程，可在下方快速新增。</p>';
}
function calNav(btn,dir){
  const cal=btn.closest('.w8-cal');
  cal.querySelector('.w8-cal-main').classList.remove('zoomed');
  if(dir===0){cal.dataset.y=2026;cal.dataset.m=10;cal.dataset.sel='2026-11-19';renderCal(cal);return}
  let y=+cal.dataset.y,m=+cal.dataset.m+dir;
  if(m<0){m=11;y--}else if(m>11){m=0;y++}
  cal.dataset.y=y;cal.dataset.m=m;renderCal(cal);
}
function calAdd(form){
  const cal=form.closest('.w8-cal'),inp=form.querySelector('input'),val=inp.value.trim();
  if(!val)return;
  const sel=cal.dataset.sel;
  (CAL_EVENTS[sel]=CAL_EVENTS[sel]||[]).push({t:'全天 / 自訂行程',title:val});
  inp.value='';renderCal(cal);pushToast('行事曆已更新',`${sel}：${val}`);
}

/* Windows 8 / 8.1 磁貼 3D 透視傾斜與全螢幕啟動動畫 */
let lastTile=null;
document.addEventListener('pointermove',e=>{
 const sp=document.getElementById('w8Splash');
 if(sp&&sp.classList.contains('on'))return;
 const tile=e.target.closest('.w8-tile');
 document.querySelectorAll('.w8-tile.tilting').forEach(t=>{if(t!==tile){t.classList.remove('tilting');t.style.transform=''}});
 if(!tile||tile.parentElement.classList.contains('editing'))return;
 const r=tile.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 const scale=e.buttons?0.95:1;
 tile.classList.add('tilting');
 tile.style.transform=`rotateX(${(-dy*14).toFixed(1)}deg) rotateY(${(dx*14).toFixed(1)}deg) scale(${scale})`;
});
document.addEventListener('pointerdown',e=>{
 const sp=document.getElementById('w8Splash');
 if(sp&&sp.classList.contains('on'))return;
 const tile=e.target.closest('.w8-tile');if(!tile||tile.parentElement.classList.contains('editing'))return;
 const r=tile.getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;
 tile.classList.add('tilting');
 tile.style.transform=`rotateX(${(-dy*18).toFixed(1)}deg) rotateY(${(dx*18).toFixed(1)}deg) scale(0.95)`;
});
const resetTiles=()=>document.querySelectorAll('.w8-tile').forEach(t=>{t.classList.remove('tilting');t.style.transform=''});
document.addEventListener('pointerup',resetTiles);
document.addEventListener('pointercancel',resetTiles);

function launchTile(tile){
 const splash=document.getElementById('w8Splash');if(!splash)return;
 resetTiles();
 lastTile=tile;
 const r=tile.getBoundingClientRect();
 const bg=getComputedStyle(tile).backgroundColor;
 const iconEl=tile.querySelector('i');
 const title=tile.querySelector('b')?.textContent||tile.getAttribute('title')||'Windows 應用程式';
 document.getElementById('spIcon').innerHTML=iconEl?iconEl.innerHTML:ico('win');
 document.getElementById('spTitle').textContent=title;
 splash.style.background=bg;
 const s=Math.max(r.width/window.innerWidth,r.height/window.innerHeight);
 const tx=r.left+r.width/2-window.innerWidth/2,ty=r.top+r.height/2-window.innerHeight/2;
 splash.classList.remove('on');
 splash.style.transition='none';
 splash.style.transform=`translate(${tx}px,${ty}px) perspective(1200px) rotateY(-180deg) scale(${s})`;
 splash.style.opacity='0.75';
 void splash.offsetWidth;
 splash.style.transition='';
 splash.classList.add('on');
}
function closeSplash(){
 const splash=document.getElementById('w8Splash');
 if(!splash||!splash.classList.contains('on'))return;
 resetTiles();
 if(lastTile){
  const r=lastTile.getBoundingClientRect();
  const s=Math.max(r.width/window.innerWidth,r.height/window.innerHeight);
  const tx=r.left+r.width/2-window.innerWidth/2,ty=r.top+r.height/2-window.innerHeight/2;
  splash.style.transform=`translate(${tx}px,${ty}px) perspective(1200px) rotateY(180deg) scale(${s})`;
 }
 splash.classList.remove('on');
}

/* 自動初始化（供外部網頁引入 win8-ui.js 後自動運作） */
window.Win8UI = {
  ico, hydrateIcons, pushToast, launchTile, closeSplash,
  biUpdate, biHighlight, biColHighlight, renderCal, calNav, calAdd,
  setAccent(hex){ document.documentElement.style.setProperty('--w8-accent', hex); },
  setTheme(mode){ document.documentElement.dataset.theme = mode; }
};
document.addEventListener('DOMContentLoaded', () => {
  hydrateIcons(document);
  document.querySelectorAll('.w8-cal').forEach(renderCal);
  if (!document.getElementById('toastStack')) {
    const s = document.createElement('div');
    s.id = 'toastStack'; s.className = 'w8-toast-stack';
    document.body.append(s);
  }
});
