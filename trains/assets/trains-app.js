"use strict";
/* ================= 資料 ================= */
var TRAINS = [
  { id:"puyuma", name:"普悠瑪號", jp:"プユマ号", model:"TEMU2000 型 ・ 傾斜式電聯車", cat:"express", origin:"日本製", originClass:"", img:window.TRAIN_IMGS.hero,
    alt:"普悠瑪號 TEMU2000 紅白列車行駛於山巒前的鐵道上",
    desc:"紅白車身、會「過彎傾斜」的東部快車，以卑南族語命名，是台北往返花東最具代表性的列車。",
    route:"台北 ⇄ 花蓮・台東", speed:"140 km/h", cars:"8 輛編成", maker:"日本車輛製造",
    specs:[["製造商","日本車輛製造（Nippon Sharyo）"],["投入營運","2013 年"],["編成","8 輛"],["最高營運速度","140 km/h"],["特色","傾斜式車體，過彎不減速感更平穩"],["主要路線","宜蘭線・北迴線・台東線（台北—花蓮—台東）"]],
    story:"「Puyuma」在卑南族語裡有團結、集合之意。普悠瑪號引進後，台北到台東最快約 3.5 小時，紅白流線車身穿過宜蘭平原與花東縱谷，是許多人心中東部旅行的起點。", stamp:"普" },
  { id:"taroko", name:"太魯閣號", jp:"タロコ号", model:"TEMU1000 型 ・ 傾斜式電聯車", cat:"express", origin:"日本製", originClass:"", img:window.TRAIN_IMGS.temu1000,
    alt:"太魯閣號 TEMU1000 白色車頭停靠在花蓮站月台，車身有橘色線條",
    desc:"台灣第一代傾斜式列車，技術源自 JR 九州 885 系「白鷗號」，為東部幹線開啟高速時代。",
    route:"台北 ⇄ 花蓮", speed:"130 km/h", cars:"8 輛編成", maker:"日立製作所",
    specs:[["製造商","日立製作所（Hitachi）"],["投入營運","2007 年"],["編成","8 輛"],["最高營運速度","130 km/h"],["特色","台灣首款傾斜式列車，源自 JR 九州 885 系"],["主要路線","宜蘭線・北迴線（台北—花蓮）"]],
    story:"太魯閣號以太魯閣族與太魯閣峽谷命名。2007 年上路時，台北到花蓮首度壓進 2 小時上下，白色車身配橘色線條，是北迴線隧道與海岸之間最熟悉的身影。", stamp:"魯" },
  { id:"emu3000", name:"新自強號", jp:"新型特急", model:"EMU3000 型 ・ 城際電聯車", cat:"express", origin:"日本製", originClass:"", img:window.TRAIN_IMGS.emu3000,
    alt:"EMU3000 新自強號黑白車頭列車行駛於鐵道上",
    desc:"黑白極簡的當代旗艦，日立以「靜謐的移動」為概念設計，還有商務車廂騰雲座艙。",
    route:"環島幹線主力", speed:"130 km/h", cars:"12 輛編成", maker:"日立製作所",
    specs:[["製造商","日立製作所 笠戶事業所"],["投入營運","2021 年"],["編成","12 輛"],["最高營運速度","130 km/h"],["特色","黑白極簡設計・設有商務車廂「騰雲座艙」"],["主要路線","西部幹線・東部幹線環島運用"]],
    story:"EMU3000 是台鐵新一代城際主力，車頭以大面積黑色玻璃與純白車身構成，像一列安靜滑過島嶼的影子。第 6 車是商務車廂「騰雲座艙」，附飲品與點心，是長途移動的新選擇。", stamp:"強" },
  { id:"emu900", name:"最美區間車", jp:"区間車", model:"EMU900 型 ・ 通勤電聯車", cat:"local", origin:"韓國製", originClass:"kr", img:window.TRAIN_IMGS.emu900,
    alt:"EMU900 區間車銀灰色車身配綠色線條，行駛於市區鐵道彎道上",
    desc:"銀灰車身點一抹螢光綠，站站停靠日常通勤路，被許多鐵道迷稱為「最美區間車」。",
    route:"西部幹線區間車", speed:"140 km/h（設計）", cars:"10 輛編成", maker:"現代 Rotem",
    specs:[["製造商","現代 Rotem（Hyundai Rotem，韓國）"],["投入營運","2021 年"],["編成","10 輛"],["設計最高速度","140 km/h"],["特色","無障礙車廂・自行車放置區・孕婦優先席設計"],["主要路線","西部幹線區間車為主"]],
    story:"EMU900 是這本圖鑑裡唯一的韓國嘉賓。它的車頭 LED 行先顯示、寬敞的無障礙空間與明亮內裝，重新定義了「區間車」的日常質感——通勤，也可以很好看。", stamp:"間" },
  { id:"thsr", name:"台灣高鐵", jp:"台湾新幹線", model:"700T 型 ・ 高速電聯車", cat:"hsr", origin:"日本製", originClass:"", img:window.TRAIN_IMGS.hsr700t,
    alt:"台灣高鐵 700T 橘白列車夜晚停靠在台中站月台",
    desc:"以新幹線 700 系為基礎的高速列車，時速 300 公里，把台北到高雄壓進一個半小時上下。",
    route:"南港 ⇄ 左營", speed:"300 km/h", cars:"12 輛編成", maker:"川崎重工・日立・日本車輛",
    specs:[["製造商","川崎重工・日立製作所・日本車輛聯盟"],["投入營運","2007 年"],["編成","12 輛"],["最高營運速度","300 km/h"],["特色","以日本新幹線 700 系為基礎開發"],["主要路線","南港—台北—台中—左營等 12 站"]],
    story:"700T 是台灣向日本新幹線技術學習的成果：車頭的長鼻造型為台灣隧道微氣壓波量身調整。台北到左營直達車約 96 分鐘，「一日生活圈」從這列車開始成為日常。", stamp:"高" },
  { id:"alishan", name:"阿里山小火車", jp:"阿里山森林鉄道", model:"阿里山林業鐵路 ・ 窄軌登山鐵道", cat:"forest", origin:"台灣山林", originClass:"tw", img:window.TRAIN_IMGS.alishan,
    alt:"阿里山林業鐵路紅色柴油機關車 DL-43 行駛於高聳檜木林間",
    desc:"紅色小火車穿行檜木林，762mm 窄軌從嘉義平原一路爬上 2,216 公尺的阿里山。",
    route:"嘉義 ⇄ 阿里山", speed:"登山慢行", cars:"柴油機關車牽引", maker:"百年林鐵",
    specs:[["路線","阿里山林業鐵路本線"],["軌距","762 mm 窄軌"],["海拔落差","嘉義 30 m → 阿里山 2,216 m"],["通車年份","1912 年"],["特色","螺旋路線・之字形折返・檜木車廂"],["主要車站","嘉義・奮起湖・神木・阿里山・祝山"]],
    story:"這條鐵路原本為運送檜木而建，如今載的是雲海、日出與神木。紅色機關車在林間慢行，奮起湖便當與老街，是中途最值得停留的一站——慢，本身就是這趟旅行的目的。", stamp:"森" },
  { id:"pp", name:"PP 自強號", jp:"プッシュプル", model:"E1000 型 ・ 推拉式自強號", cat:"express", origin:"南非・韓國", originClass:"kr", img:window.TRAIN_IMGS.e1000,
    alt:"PP 推拉式自強號 E1000 型電力機車銀橘車頭行駛於鐵道上",
    desc:"兩端各一台流線機車、中間夾客車的「推拉式」自強號，三十年來是縱貫線最常見的長途身影。",
    route:"縱貫線等幹線", speed:"130 km/h", cars:"機車 2 + 客車 12", maker:"UCW・現代精工",
    specs:[["製造商","機車：UCW（南非）／客車：現代精工（韓國）"],["投入營運","1996 年"],["編成","兩端 E1000 型機車 + 12 輛客車"],["最高營運速度","130 km/h"],["特色","推拉式設計，終點免調頭換向"],["主要路線","西部幹線為主，環島運用"]],
    story:"PP 是 Push-Pull 的縮寫：一台機車在前拉、一台在後推，到站不用調頭就能反向開走。它是 1990 年代台鐵現代化的主力，銀灰車身配橘紅線條，陪台灣人南北往返近三十年，如今正逐步交棒給 EMU3000。", stamp:"推" },
  { id:"juguang", name:"莒光號", jp:"ジューグァン号", model:"E200／E400 型電力機車 + 客車", cat:"express", origin:"美國製機車", originClass:"", img:window.TRAIN_IMGS.e200,
    alt:"莒光號 E403 電力機車橘色車頭掛著莒光號圓形頭牌，牽引橘色客車過彎",
    desc:"橘色車身、車頭一塊圓形頭牌，1970 年開行的台鐵經典長途列車，名字來自「毋忘在莒」。",
    route:"環島幹線", speed:"110 km/h", cars:"電力機車牽引客車", maker:"GE 通用電氣",
    specs:[["製造商","GE 通用電氣（E200／E400 型電力機車）"],["開行年份","1970 年"],["編成","電力機車 + 莒光號客車"],["最高營運速度","110 km/h"],["特色","橘色塗裝・摺疊門客車曾是正字標記"],["主要路線","環島幹線，現行班次逐漸減少"]],
    story:"莒光號曾是台鐵最高級的對號列車，橘色車身是幾代台灣人的共同記憶。車頭那塊寫著「莒光號」的圓形頭牌，只在特定班次掛上，是鐵道迷爭相拍攝的畫面。隨著新車加入，它的班次正慢慢變少——想搭，要趁早。", stamp:"莒" },
  { id:"emu700", name:"阿福號", jp:"アーフー号", model:"EMU700 型 ・ 通勤電聯車", cat:"local", origin:"台日合作", originClass:"", img:window.TRAIN_IMGS.emu700,
    alt:"EMU700 阿福號銀色車身藍色線條，行駛於西部幹線鐵道上",
    desc:"台灣第一款國產化量產電聯車，圓潤車頭被鐵道迷暱稱「阿福號」，是區間車世代的開端。",
    route:"全台區間車", speed:"110 km/h", cars:"8 輛編成", maker:"日本車輛・台灣車輛",
    specs:[["製造商","日本車輛製造設計・台灣車輛組裝"],["投入營運","2007 年"],["編成","8 輛"],["最高營運速度","110 km/h"],["特色","首款國產化電聯車・車頭設貫通門"],["主要路線","全台各線區間車"]],
    story:"EMU700 是台鐵電聯車國產化的起點：日本車輛的設計、台灣車輛的組裝。它圓潤的車頭與置中的貫通門，讓鐵道迷給了它「阿福號」的暱稱。之後的 EMU800、EMU900，都是踩著它的腳步長大的。", stamp:"福" },
  { id:"emu800", name:"微笑號", jp:"スマイル号", model:"EMU800 型 ・ 通勤電聯車", cat:"local", origin:"台日合作", originClass:"", img:window.TRAIN_IMGS.emu800,
    alt:"EMU800 微笑號黃色車頭配藍色弧線，停靠於軌道上",
    desc:"黃色車頭下緣一道上揚的弧線，像一張笑臉——「微笑號」是北部通勤族最熟悉的早安。",
    route:"區間車・區間快", speed:"130 km/h", cars:"8 輛編成", maker:"日本車輛・台灣車輛",
    specs:[["製造商","日本車輛製造設計・台灣車輛組裝"],["投入營運","2014 年"],["編成","8 輛"],["最高營運速度","130 km/h"],["特色","黃色微笑車頭・加速性能優於前代"],["主要路線","北部與中部區間車、區間快車"]],
    story:"EMU800 車頭的黃色塗裝一路彎到車窗下方，弧線像微微上揚的嘴角，「微笑號」的名字就這樣來的。它跑得比前輩阿福號更快，是基隆到新竹通勤線上最常見的身影。", stamp:"笑" },
  { id:"emu500", name:"EMU500", jp:"EMU500", model:"EMU500 型 ・ 通勤電聯車", cat:"local", origin:"韓國製", originClass:"kr", img:window.TRAIN_IMGS.emu500,
    alt:"EMU500 型 EM578 藍色車頭與不鏽鋼波紋車身，車頭有大宇重工銘牌，行駛於宜蘭線區間車班次",
    desc:"藍色車頭、不鏽鋼波紋車身，1995 年起跑遍全台區間車，是陪台灣人通勤近三十年的老將。",
    route:"全台區間車", speed:"110 km/h", cars:"4 輛編成", maker:"大宇重工",
    specs:[["製造商","大宇重工（Daewoo，韓國）"],["投入營運","1995 年"],["編成","4 輛（EMC-EP-ET-EM）"],["最高營運速度","110 km/h"],["特色","不鏽鋼車體・台鐵首款 GTO-VVVF 電聯車・西門子牽引系統"],["主要路線","全台電化區間的區間車班次"]],
    story:"1995 年，台鐵透過「810 購車計畫」向韓國大宇重工訂購 86 組共 344 輛 EMU500，全面取代西部幹線的無空調普通車——1998 年，普通車正式走入歷史。它是台鐵第一批不鏽鋼電聯車、第一款 GTO-VVVF 變頻控制列車，西門子牽引系統帶來的起步加速，至今仍是台鐵車款中的佼佼者。藍色車頭正中央那塊橢圓形的「DAEWOO」銘牌，是它最容易認出的正字標記。", stamp:"五" },
  { id:"breezyblue", name:"藍皮解憂號", jp:"ブルートレイン", model:"藍皮客車 ・ 南迴觀光列車", cat:"tour", origin:"台灣經典", originClass:"tw", img:window.TRAIN_IMGS.blue,
    alt:"藍皮解憂號 R123 深藍色柴電機車停靠月台，車頭有白色 V 形線條與黃黑警戒紋",
    desc:"深藍車身、能開窗的老客車，沿著南迴線貼著太平洋慢行——全台最有名的「解憂」路線。",
    route:"枋寮 ⇄ 台東", speed:"慢行賞景", cars:"柴電機車 + 藍皮客車", maker:"R100 型柴電機車",
    specs:[["牽引機車","R100 型柴電機車（如 R123）"],["復駛年份","2021 年（原藍皮普快車整修）"],["編成","柴電機車 + 藍皮客車"],["特色","可開窗・電風扇・無冷氣的復古車廂"],["主要路線","南迴線（枋寮—台東）"]],
    story:"它原本是台鐵最普通的藍皮普快車，2020 年底普快走入歷史後，車廂被整修成觀光列車「藍皮解憂號」。沒有冷氣、窗戶能整片推開，海風直接吹進車廂——在南迴線上貼著太平洋慢行，憂愁真的會被吹散一點。", stamp:"藍" },
  { id:"narito", name:"鳴日號", jp:"ミンリー号", model:"E400 型電力機車 + 觀光客車", cat:"tour", origin:"台灣設計", originClass:"tw", img:window.TRAIN_IMGS.e400tour,
    alt:"鳴日號 E417 電力機車黑橘塗裝停靠在台北站月台，發車標顯示往花蓮",
    desc:"黑橘塗裝的高級觀光列車，以台灣的日出為意象設計，還拿下日本 Good Design 獎。",
    route:"環島觀光行程", speed:"110 km/h", cars:"電力機車牽引觀光編成", maker:"台鐵 × 柏成設計",
    specs:[["設計","柏成設計（JC Studio）"],["投入營運","2020 年"],["編成","E400 型電力機車 + 觀光客車"],["最高營運速度","110 km/h"],["特色","黑橘塗裝・觀景客廳車・鳴日廚房餐車"],["主要路線","環島與花東等觀光行程"]],
    story:"鳴日號的名字來自「鳴」放與「日」出：車頭的橘，是太陽升起時的光。它不只是交通工具，車上有客廳車、吧台與後來的「鳴日廚房」餐車，把在地食材端上移動的餐桌——是台灣鐵道旅遊走向精品化的代表作。", stamp:"鳴" }
];

var STATIONS = [
  { name:"台北", jp:"タイペイ", tag:"北部起點", text:"全台最大交通樞紐，台鐵、高鐵、捷運共構。普悠瑪、太魯閣與 EMU3000 往東部的列車多從這裡出發，站內的台鐵便當本舖是旅程的第一站。" },
  { name:"宜蘭", jp:"イーラン", tag:"東部玄關", text:"列車穿過雪山隧道後的第一片平原風景。從這裡開始，海在右邊、山在左邊，普悠瑪與太魯閣沿著海岸一路向南。" },
  { name:"花蓮", jp:"ホワリエン", tag:"峽谷之門", text:"太魯閣號的終點、普悠瑪的中途大站。出站往北是太魯閣峽谷，往南進花東縱谷——台灣最壯麗的一段鐵道從這裡展開。" },
  { name:"台東", jp:"タイトウ", tag:"縱谷盡頭", text:"普悠瑪號的南端終點。池上便當、伯朗大道與太平洋，都在這站之後。南迴線列車從這裡沿著海岸往屏東、高雄而去。" },
  { name:"高雄", jp:"カオシュン", tag:"南國港都", text:"高鐵左營站與台鐵高雄站串起南台灣。環島列車在這裡從東部海岸轉進西部平原，鳳山、屏東的暖風迎面而來。" },
  { name:"台南", jp:"タイナン", tag:"古都慢行", text:"台灣最老的城市，EMU3000 與區間車在此停靠。擔仔麵與老街巷弄，適合下車慢慢走一段，再接下一班車。" },
  { name:"嘉義", jp:"チアイー", tag:"林鐵起點", text:"阿里山小火車從嘉義站出發，海拔 30 公尺的第一哩路。火雞肉飯吃飽了，就上車往 2,216 公尺的山裡去。" },
  { name:"台中", jp:"タイチョン", tag:"中部心臟", text:"高鐵與台鐵在此交會，山線與海線分岔。夜晚的高鐵台中站月台，是拍 700T 最有氣氛的角度之一。" }
];

function trainById(id){ for(var i=0;i<TRAINS.length;i++) if(TRAINS[i].id===id) return TRAINS[i]; return null; }
function el(id){ return document.getElementById(id); }

/* ================= 時鐘 ================= */
function tickClock(){
  var d = new Date();
  function p(n){ return (n<10?"0":"")+n; }
  var c = el("clock");
  if(c) c.textContent = p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());
}
tickClock();
setInterval(tickClock, 1000);

/* ================= 發車標 ================= */
(function buildBoard(){
  var wrap = el("boardRows");
  TRAINS.forEach(function(t, i){
    var b = document.createElement("button");
    b.className = "board-row"; b.type = "button";
    b.innerHTML = '<span class="no">'+(i+1)+'</span><span class="dest"></span><span class="type"></span><span class="status">展示中</span>';
    b.querySelector(".dest").textContent = t.name;
    b.querySelector(".type").textContent = t.route;
    b.addEventListener("click", function(){ openModal(t.id); });
    wrap.appendChild(b);
  });
})();

/* ================= 圖鑑卡片 ================= */
(function buildCards(){
  var grid = el("trainGrid");
  TRAINS.forEach(function(t){
    var card = document.createElement("article");
    card.className = "ticket"; card.dataset.cat = t.cat; card.dataset.id = t.id;
    card.innerHTML =
      '<div class="ticket-photo"><img loading="lazy" /><span class="origin"></span></div>' +
      '<div class="ticket-body">' +
        '<div class="ticket-name"><h3></h3><span class="jpname"></span></div>' +
        '<p class="ticket-model"></p><p class="ticket-desc"></p>' +
        '<div class="specrow">' +
          '<span class="spec">最高速度 <b class="s-speed"></b></span>' +
          '<span class="spec"><b class="s-cars"></b></span>' +
          '<span class="spec">路線 <b class="s-route"></b></span>' +
        '</div>' +
      '</div>' +
      '<div class="perf"></div>' +
      '<div class="ticket-foot">' +
        '<span class="stamp-mini" aria-hidden="true"></span>' +
        '<button class="view3d-btn" type="button">3D展示</button>' +
        '<button class="open-btn" type="button">看車票詳情 →</button>' +
      '</div>';
    var img = card.querySelector("img");
    img.src = t.img; img.alt = t.alt;
    var org = card.querySelector(".origin");
    org.textContent = t.origin + " ・ " + t.maker;
    if(t.originClass) org.classList.add(t.originClass);
    card.querySelector("h3").textContent = t.name;
    card.querySelector(".jpname").textContent = t.jp;
    card.querySelector(".ticket-model").textContent = t.model;
    card.querySelector(".ticket-desc").textContent = t.desc;
    card.querySelector(".s-speed").textContent = t.speed;
    card.querySelector(".s-cars").textContent = t.cars;
    card.querySelector(".s-route").textContent = t.route;
    var mini = card.querySelector(".stamp-mini");
    mini.textContent = t.stamp; mini.dataset.mini = t.id;
    card.querySelector(".open-btn").addEventListener("click", function(){ openModal(t.id); });
    card.style.cursor = "pointer";
    card.addEventListener("click", function(e){ if(!e.target.closest("button")) openModal(t.id); });
    card.querySelector(".view3d-btn").addEventListener("click", function(){
      if(window.showTrain3D) window.showTrain3D(t.id);
      var st = el("stage3d");
      if(st) st.scrollIntoView({ behavior:"smooth", block:"start" });
    });
    grid.appendChild(card);
  });
})();

/* ================= 篩選 ================= */
document.querySelectorAll(".chip").forEach(function(chip){
  chip.addEventListener("click", function(){
    document.querySelectorAll(".chip").forEach(function(c){ c.setAttribute("aria-pressed","false"); });
    chip.setAttribute("aria-pressed","true");
    var f = chip.dataset.filter;
    document.querySelectorAll(".ticket").forEach(function(card){
      card.hidden = !(f === "all" || card.dataset.cat === f);
    });
  });
});

/* ================= 集章 ================= */
var collected = {};
function renderStamps(){
  var g = el("stampGrid");
  g.textContent = "";
  var n = 0;
  TRAINS.forEach(function(t){
    var got = !!collected[t.id]; if(got) n++;
    var cell = document.createElement("div");
    cell.className = "stamp-cell" + (got ? " got" : "");
    cell.innerHTML = '<div class="stamp-big"></div><div class="slabel"></div><div class="sstate"></div>';
    cell.querySelector(".stamp-big").textContent = t.stamp;
    cell.querySelector(".slabel").textContent = t.name;
    cell.querySelector(".sstate").textContent = got ? "已集章" : "尚未集章";
    g.appendChild(cell);
    var mini = document.querySelector('[data-mini="'+t.id+'"]');
    if(mini) mini.classList.toggle("got", got);
  });
  el("stampProgress").innerHTML = (n === TRAINS.length)
    ? "全圖鑑制霸！你集滿了 <b>" + n + " / " + TRAINS.length + "</b> 枚紀念章，台灣鐵道之旅大完成。"
    : "已收集 <b>" + n + " / " + TRAINS.length + "</b> 枚紀念章" + (n === 0 ? "——打開任一列車的車票詳情，蓋下第一枚章吧。" : "，繼續打開其他列車的車票來集章。");
}
renderStamps();

var toastTimer = null;
function showToast(text){
  var t = el("toast");
  t.textContent = text; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 2400);
}

/* ================= 詳情彈窗 ================= */
var modalBack = el("modalBack");
var lastFocus = null;
function openModal(id){
  var t = trainById(id);
  if(!t) return;
  lastFocus = document.activeElement;
  var img = el("modalImg");
  img.src = t.img; img.alt = t.alt;
  el("modalJp").textContent = t.jp + " ・ " + t.model;
  el("modalTitle").textContent = t.name;
  var rows = "";
  t.specs.forEach(function(s){
    var tr = document.createElement("tr");
    var th = document.createElement("th"); th.textContent = s[0];
    var td = document.createElement("td"); td.textContent = s[1];
    tr.appendChild(th); tr.appendChild(td);
    rows += tr.outerHTML;
  });
  el("modalTable").innerHTML = rows;
  el("modalStory").textContent = t.story;
  var isNew = !collected[t.id];
  collected[t.id] = true;
  renderStamps();
  el("stampNote").classList.add("show");
  modalBack.classList.add("open");
  document.body.style.overflow = "hidden";
  el("modalClose").focus();
  if(isNew) showToast("集章成功！「" + t.name + "」紀念章（" + Object.keys(collected).length + " / " + TRAINS.length + "）");
}
function closeModal(){
  modalBack.classList.remove("open");
  document.body.style.overflow = "";
  if(lastFocus && lastFocus.focus) lastFocus.focus();
}
el("modalClose").addEventListener("click", closeModal);
modalBack.addEventListener("click", function(e){ if(e.target === modalBack) closeModal(); });
document.addEventListener("keydown", function(e){ if(e.key === "Escape" && modalBack.classList.contains("open")) closeModal(); });

/* ================= 環島路線 ================= */
(function buildRoute(){
  var line = el("routeLine");
  var info = el("routeInfo");
  function select(idx){
    line.querySelectorAll(".station").forEach(function(b, i){ b.setAttribute("aria-pressed", i === idx ? "true" : "false"); });
    var s = STATIONS[idx];
    info.innerHTML = "";
    var h = document.createElement("h3");
    h.textContent = s.name + "站";
    var tag = document.createElement("span");
    tag.className = "tag"; tag.textContent = s.tag;
    h.appendChild(tag);
    var p = document.createElement("p");
    p.textContent = s.text;
    info.appendChild(h); info.appendChild(p);
  }
  STATIONS.forEach(function(s, i){
    var b = document.createElement("button");
    b.className = "station"; b.type = "button";
    b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
    b.innerHTML = '<span class="dotwrap"><span class="dot"></span></span>' +
      '<span class="rail-cell"><span class="rail"></span></span>' +
      '<span><span class="sname"></span><br /><span class="sjp"></span></span>';
    if(i === STATIONS.length - 1) b.querySelector(".rail").style.opacity = "0";
    b.querySelector(".sname").textContent = s.name;
    b.querySelector(".sjp").textContent = s.jp;
    b.addEventListener("click", function(){ select(i); });
    line.appendChild(b);
  });
  select(0);
})();
