/* ================================================================
   3D 展示台（全新架構）
   - 腳本位於 body 末端，DOM 已就緒：載入當下即建立場景並同步繪出首幀，
     不依賴捲動或 IntersectionObserver 觸發初始化。
   - renderer 保留繪圖緩衝（preserveDrawingBuffer），離開視口時只暫停
     動畫迴圈，首幀永遠留在畫布上，全頁截圖／分享預覽不會空白。
   - 時間差以 performance.now() 計算，不使用已棄用的時鐘物件。
   ================================================================ */
(function initStage(){
  "use strict";
  var view = document.getElementById("stageView");
  if(!view) return;
  function showFallback(msg){
    var d = document.createElement("div");
    d.className = "stage-fallback"; d.textContent = msg;
    view.appendChild(d);
  }
  if(typeof THREE === "undefined"){ showFallback("3D 展示台載入失敗（Three.js 未就緒），圖鑑、集章與路線圖不受影響。"); return; }

  /* ---------- 車型視覺參數 ---------- */
  var LOOK = {
    puyuma:    { body:0xF2EFE9, stripe:0xC8102E, nose:"tilt",   label:"TEMU2000", doors:2, windows:6 },
    taroko:    { body:0xF4F4F1, stripe:0xE8720C, nose:"tilt",   label:"TEMU1000", doors:2, windows:6 },
    emu3000:   { body:0xE9EAEC, stripe:0x2A2E33, nose:"tilt",   noseColor:0x191D22, label:"EMU3000", doors:2, windows:6 },
    emu900:    { body:0xC7CBD1, stripe:0x79B34A, nose:"flat",   label:"EMU900", doors:3, windows:5 },
    thsr:      { body:0xF2F2EF, stripe:0xE85D04, nose:"bullet", label:"700T", doors:2, windows:7 },
    alishan:   { body:0xB23A30, stripe:0xE8DCC3, nose:"narrow", label:"阿里山林鐵", labelColor:"#F8F3E4", widthScale:0.78, gauge:0.30, coachBody:0xE7DCC4, coachStripe:0xB23A30, doors:1, windows:5 },
    pp:        { body:0xD9D9D9, stripe:0xE8720C, nose:"power",  label:"E1000", doors:2, windows:6 },
    juguang:   { body:0xE8762C, stripe:0xF3E3C2, nose:"loco",   electric:true, label:"莒光號", doors:2, windows:6, coachBody:0xE8762C, coachStripe:0xF3E3C2 },
    emu700:    { body:0xC7CBD1, stripe:0x2B59A2, nose:"flat",   gangway:true, label:"EMU700", doors:3, windows:5 },
    emu800:    { body:0xD3D6D9, stripe:0x2B59A2, nose:"flat",   front:0xF2C41C, label:"EMU800", doors:3, windows:5 },
    emu500:    { body:0xC9CCD2, stripe:0x2B59A2, nose:"flat",   front:0x2B59A2, gangway:true, hazard:true, stainless:true, label:"EMU500", doors:3, windows:5 },
    breezyblue:{ body:0x20456E, stripe:0xEDEEF0, nose:"loco",   label:"R123", labelColor:"#F5F1E4", doors:2, windows:6, coachBody:0x20456E, coachStripe:0xEDEEF0 },
    narito:    { body:0x26262B, stripe:0xE85D04, nose:"loco",   electric:true, label:"E417", labelColor:"#F5F1E4", doors:2, windows:5, coachBody:0x26262B, coachStripe:0xE85D04 }
  };

  var darkMode = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  var reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var SKY = darkMode ? 0x141F38 : 0xCFE0EE;

  /* ---------- renderer / scene / camera（立即建立） ---------- */
  var renderer;
  try{
    renderer = new THREE.WebGLRenderer({ antialias:true, preserveDrawingBuffer:true, powerPreference:"high-performance" });
  }catch(e){ showFallback("這個裝置無法啟用 WebGL，3D 展示台暫時無法顯示。"); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if(THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  view.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 38, 105);

  var camera = new THREE.PerspectiveCamera(42, 1, 0.1, 300);
  camera.position.set(11.5, 5.6, 12.5);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 1.4, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.2;
  controls.maxDistance = 30;
  controls.maxPolarAngle = 1.52;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 1.1;

  /* ---------- 燈光 ---------- */
  scene.add(new THREE.HemisphereLight(0xEAF2FF, 0x5A6B4A, 0.95));
  var keyLight = new THREE.DirectionalLight(0xFFF2DC, 1.8);
  keyLight.position.set(14, 20, 9);
  keyLight.castShadow = true;
  var shadowRes = (Math.min(window.innerWidth || 999, view.clientWidth || 999) < 760) ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowRes, shadowRes);
  keyLight.shadow.camera.left = -18; keyLight.shadow.camera.right = 18;
  keyLight.shadow.camera.top = 18; keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.camera.far = 60;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);
  var fillLight = new THREE.DirectionalLight(0xBFD4FF, 0.45);
  fillLight.position.set(-12, 8, -10); scene.add(fillLight);
  var rimLight = new THREE.DirectionalLight(0xFFD9B0, 0.5);
  rimLight.position.set(-16, 6, -14); scene.add(rimLight);

  /* ---------- 材質與幾何小工具 ---------- */
  function stdMat(color, rough, metal){
    return new THREE.MeshStandardMaterial({ color:color, roughness:(rough == null ? 0.8 : rough), metalness:(metal || 0) });
  }
  var M = {
    glass:  stdMat(0x10161F, 0.08, 0.85),
    dark:   stdMat(0x22262B, 0.85, 0.25),
    under:  stdMat(0x2E3238, 0.90, 0.20),
    steel:  stdMat(0x777D85, 0.35, 0.85),
    wheel:  stdMat(0x3A3E44, 0.45, 0.80),
    rubber: stdMat(0x17191C, 0.95, 0.00),
    ceramic:stdMat(0xE6DFCE, 0.40, 0.05),
    chrome: stdMat(0xC9CDD2, 0.22, 0.90),
    roof:   stdMat(0xCFCFD2, 0.65, 0.15),
    lampOn: new THREE.MeshStandardMaterial({ color:0xFFF3C4, emissive:0xFFCE6B, emissiveIntensity:1.5, roughness:0.3 }),
    lampTail:new THREE.MeshStandardMaterial({ color:0x7A1408, emissive:0xD42A12, emissiveIntensity:1.2, roughness:0.3 })
  };
  var geoCache = {};
  function boxGeo(w, h, d){
    var k = "b|" + w.toFixed(3) + "|" + h.toFixed(3) + "|" + d.toFixed(3);
    if(!geoCache[k]) geoCache[k] = new THREE.BoxGeometry(w, h, d);
    return geoCache[k];
  }
  function cylGeo(rt, rb, h, seg){
    var k = "c|" + rt + "|" + rb + "|" + h + "|" + seg;
    if(!geoCache[k]) geoCache[k] = new THREE.CylinderGeometry(rt, rb, h, seg);
    return geoCache[k];
  }
  function box(parent, w, h, d, material, x, y, z, shadow){
    var m = new THREE.Mesh(boxGeo(w, h, d), material);
    m.position.set(x || 0, y || 0, z || 0);
    if(shadow){ m.castShadow = true; m.receiveShadow = true; }
    parent.add(m);
    return m;
  }
  function cyl(parent, rt, rb, h, material, x, y, z, seg){
    var m = new THREE.Mesh(cylGeo(rt, rb, h, seg || 12), material);
    m.position.set(x || 0, y || 0, z || 0);
    parent.add(m);
    return m;
  }

  /* 每列車專屬資源（切換時釋放） */
  var disposables = [];
  function track(x){ disposables.push(x); return x; }
  function disposeTrain(){
    disposables.forEach(function(x){ if(x && x.dispose) x.dispose(); });
    disposables = [];
  }
  function trainMat(color, rough, metal){ return track(stdMat(color, rough, metal)); }
  function canvasTexture(w, h, draw){
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d"), w, h);
    var tex = new THREE.CanvasTexture(cv);
    if(THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return track(tex);
  }
  function textPlate(text, width, color){
    var tex = canvasTexture(512, 96, function(c){
      c.clearRect(0, 0, 512, 96);
      c.font = "700 54px 'Noto Sans TC','Noto Sans JP',sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = color;
      c.fillText(text, 256, 52);
    });
    var m = track(new THREE.MeshStandardMaterial({ map:tex, transparent:true, roughness:0.5, metalness:0.05 }));
    var g = track(new THREE.PlaneGeometry(width, width * 0.1875));
    return new THREE.Mesh(g, m);
  }
  function destSign(text, width){
    var tex = canvasTexture(256, 64, function(c){
      c.fillStyle = "#0D1117"; c.fillRect(0, 0, 256, 64);
      c.font = "700 32px 'Noto Sans TC','Noto Sans JP',sans-serif";
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#FFB43A";
      c.fillText(text, 128, 34);
    });
    var m = track(new THREE.MeshBasicMaterial({ map:tex }));
    var g = track(new THREE.PlaneGeometry(width, width * 0.25));
    return new THREE.Mesh(g, m);
  }
  function hazardMat(){
    var tex = canvasTexture(128, 128, function(c){
      c.fillStyle = "#E8C33A"; c.fillRect(0, 0, 128, 128);
      c.fillStyle = "#17181A";
      for(var i = -2; i < 6; i++){
        c.beginPath();
        c.moveTo(i * 42, 128); c.lineTo(i * 42 + 64, 0); c.lineTo(i * 42 + 85, 0); c.lineTo(i * 42 + 21, 128);
        c.closePath(); c.fill();
      }
    });
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = 3;
    return track(new THREE.MeshStandardMaterial({ map:tex, roughness:0.7, metalness:0.05 }));
  }

  /* ---------- 場景：地面、軌道、月台、站牌、山丘、樹 ---------- */
  (function buildWorld(){
    var ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), stdMat(darkMode ? 0x1C2A1E : 0x9DB08A, 1, 0));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    var ballast = box(scene, 110, 0.22, 3.6, stdMat(0x8B8B90, 1, 0), 0, 0.11, 0);
    ballast.receiveShadow = true;
    var sleeperGeo = new THREE.BoxGeometry(0.3, 0.09, 2.7);
    var sleepers = new THREE.InstancedMesh(sleeperGeo, stdMat(0x5C4A38, 1, 0), 120);
    var dummy = new THREE.Object3D();
    for(var i = 0; i < 120; i++){
      dummy.position.set(-52 + i * 0.88, 0.26, 0);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.receiveShadow = true;
    scene.add(sleepers);
    var railMat = stdMat(0xB9BEC6, 0.32, 0.45);
    box(scene, 110, 0.14, 0.1, railMat, 0, 0.37, -0.75);
    box(scene, 110, 0.14, 0.1, railMat, 0, 0.37,  0.75);

    var platMat = stdMat(darkMode ? 0x2A3852 : 0xCFC8B4, 0.9, 0);
    box(scene, 34, 0.95, 3.4, platMat, 0, 0.475, 3.55, true);
    box(scene, 34, 0.04, 0.28, stdMat(0xF5F1E4, 0.8, 0), 0, 0.97, 2.02);
    box(scene, 34, 0.04, 0.50, stdMat(0xE8C33A, 0.8, 0), 0, 0.97, 2.50);
    var postMat = stdMat(0x22355E, 0.6, 0.3);
    [-13, -4.5, 4.5, 13].forEach(function(x){
      var p = cyl(scene, 0.09, 0.09, 3.6, postMat, x, 2.75, 4.6, 10);
      p.castShadow = true;
    });
    box(scene, 30, 0.16, 3.4, stdMat(0x22355E, 0.6, 0.2), 0, 4.6, 3.9, true);
    box(scene, 30, 0.30, 0.10, stdMat(0xBC3F27, 0.6, 0.1), 0, 4.42, 2.25);
    box(scene, 2.4, 0.10, 0.55, stdMat(0x7A5C3E, 0.9, 0), -6, 1.35, 4.3);
    box(scene, 2.4, 0.50, 0.09, stdMat(0x7A5C3E, 0.9, 0), -6, 1.70, 4.55);
    [-10, 10].forEach(function(x){
      cyl(scene, 0.06, 0.06, 3.4, postMat, x, 2.6, 4.7, 8);
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10),
        new THREE.MeshStandardMaterial({ color:0xFFF3C4, emissive:0xFFD98A, emissiveIntensity: darkMode ? 1.6 : 0.5 }));
      lamp.position.set(x, 4.35, 4.7);
      scene.add(lamp);
    });
    /* 站名牌 */
    var signTex = canvasTexture(1024, 256, function(c){
      c.fillStyle = "#22355E"; c.fillRect(0, 0, 1024, 256);
      c.strokeStyle = "#F5F1E4"; c.lineWidth = 10; c.strokeRect(14, 14, 996, 228);
      c.fillStyle = "#FFFFFF"; c.textAlign = "center";
      c.font = "700 104px 'Noto Sans TC', sans-serif";
      c.fillText("展 示 台", 512, 128);
      c.font = "500 52px 'Noto Sans JP', sans-serif"; c.fillStyle = "#FFB59F";
      c.fillText("てんじだい ・ 3D展示駅", 512, 208);
    });
    /* 站牌貼圖屬於常駐場景，不列入每列車釋放清單 */
    disposables.pop();
    var signFace = new THREE.MeshStandardMaterial({ map:signTex, roughness:0.6 });
    var signFrame = stdMat(0x22355E, 0.6, 0.1);
    var sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.15, 0.12),
      [signFrame, signFrame, signFrame, signFrame, signFace, signFace]);
    sign.position.set(9.5, 3.1, 4.85);
    sign.castShadow = true;
    scene.add(sign);
    [7.6, 11.4].forEach(function(x){ cyl(scene, 0.06, 0.06, 2.2, postMat, x, 1.9, 4.85, 8); });

    var hillMat = stdMat(darkMode ? 0x24382A : 0x7A9A6E, 1, 0);
    [[-34, -30, 16], [8, -42, 22], [38, -26, 13], [-8, -52, 26]].forEach(function(h){
      var hill = new THREE.Mesh(new THREE.SphereGeometry(h[2], 20, 14), hillMat);
      hill.scale.y = 0.32;
      hill.position.set(h[0], 0, h[1]);
      scene.add(hill);
    });
    var trunkMat = stdMat(0x6B4E33, 1, 0), leafMat = stdMat(darkMode ? 0x2E4A2C : 0x4E7A3E, 1, 0);
    [[-16, -7], [18, -9], [-24, 6], [26, 8], [-13, 10], [15, 12]].forEach(function(p){
      var t = new THREE.Group();
      var trunk = new THREE.Mesh(cylGeo(0.14, 0.2, 1.4, 8), trunkMat);
      trunk.position.y = 0.7; trunk.castShadow = true; t.add(trunk);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3.2, 10), leafMat);
      cone.position.y = 3; cone.castShadow = true; t.add(cone);
      t.position.set(p[0], 0, p[1]);
      scene.add(t);
    });
  })();

  /* ---------- 列車建模 ---------- */
  var CAR_L = 3.4, CAR_H = 1.9, CAR_D = 1.9, FLOOR = 0.62;
  var doorPanels = [], doorTarget = 0, doorAmount = 0;
  var metrics = { headFront: 8, midCx: 0 };

  function bodyMat(cfg, coach){
    if(coach && cfg.coachBody) return trainMat(cfg.coachBody, 0.36, 0.32);
    if(cfg.stainless && !coach) return trainMat(0xC9CCD2, 0.28, 0.78);
    return trainMat(cfg.body, 0.36, 0.32);
  }
  function stripeMat(cfg, coach){
    return trainMat((coach && cfg.coachStripe) ? cfg.coachStripe : cfg.stripe, 0.42, 0.3);
  }

  /* 轉向架：構架、側梁、軸箱、彈簧、空氣彈簧、輪對、煞車碟 */
  function makeBogie(parent, cx, gaugeHalf){
    var g = new THREE.Group();
    g.position.x = cx;
    parent.add(g);
    box(g, 1.5, 0.18, gaugeHalf * 2 + 0.2, M.dark, 0, 0.44, 0, true);
    [-gaugeHalf, gaugeHalf].forEach(function(z){ box(g, 1.55, 0.26, 0.1, M.dark, 0, 0.3, z); });
    cyl(g, 0.36, 0.36, 0.13, M.rubber, 0, 0.56, 0, 16).rotation.x = 0; /* 空氣彈簧（橫置圓盤近似） */
    [-0.5, 0.5].forEach(function(dx){
      var axle = cyl(g, 0.055, 0.055, gaugeHalf * 2 + 0.08, M.steel, dx, 0.21, 0, 10);
      axle.rotation.x = Math.PI / 2;
      var disc = cyl(g, 0.15, 0.15, 0.04, M.steel, dx, 0.21, 0, 16);
      disc.rotation.x = Math.PI / 2;
      [-gaugeHalf, gaugeHalf].forEach(function(z){
        var w = cyl(g, 0.21, 0.21, 0.09, M.wheel, dx, 0.21, z, 20);
        w.rotation.x = Math.PI / 2;
        var hub = cyl(g, 0.08, 0.08, 0.115, M.steel, dx, 0.21, z, 12);
        hub.rotation.x = Math.PI / 2;
        box(g, 0.2, 0.16, 0.14, M.dark, dx, 0.3, z * 1.12);           /* 軸箱 */
        cyl(g, 0.07, 0.07, 0.16, M.rubber, dx * 1.1, 0.52, z, 8);     /* 軸彈簧 */
      });
    });
    return g;
  }

  /* 集電弓：基座、絕緣子、菱形臂、集電舟與碳滑板 */
  function makePantograph(parent, cx, baseY){
    var g = new THREE.Group();
    g.position.set(cx, baseY, 0);
    parent.add(g);
    var armMat = stdMat(0x2C3138, 0.4, 0.7);
    box(g, 0.55, 0.05, 0.95, M.dark, 0, 0.03, 0);
    [[-0.2, -0.35], [0.2, -0.35], [-0.2, 0.35], [0.2, 0.35]].forEach(function(p){
      cyl(g, 0.04, 0.05, 0.13, M.ceramic, p[0], 0.11, p[1], 8);
    });
    [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]].forEach(function(cfg2){
      var a = box(g, 0.05, 0.85, 0.05, armMat, cfg2[0] > 0 ? 0.19 : -0.19, 0.52, cfg2[0]);
      a.rotation.z = cfg2[1];
    });
    box(g, 0.05, 0.05, 0.66, armMat, -0.4, 0.88, 0);
    box(g, 0.05, 0.05, 0.66, armMat,  0.4, 0.88, 0);
    box(g, 0.5, 0.04, 0.06, armMat, 0, 0.94, -0.28);
    box(g, 0.5, 0.04, 0.06, armMat, 0, 0.94,  0.28);
    box(g, 0.07, 0.05, 1.3, M.dark, 0, 1.02, 0);       /* 集電舟 */
    box(g, 0.09, 0.025, 1.36, M.rubber, 0, 1.06, 0);   /* 碳滑板 */
    return g;
  }

  /* 車頂冷氣機組 */
  function makeAC(parent, cx, roofY, w){
    box(parent, 1.15, 0.17, w, M.roof, cx, roofY + 0.085, 0, true);
    for(var i = 0; i < 3; i++) box(parent, 0.95, 0.03, 0.12, M.dark, cx, roofY + 0.185, -0.32 + i * 0.32);
    cyl(parent, 0.14, 0.14, 0.04, M.dark, cx + 0.3, roofY + 0.19, 0.25, 14);
  }

  /* 客室車門（雙扇滑門，animated 時把門片登記給開門動畫） */
  function makeDoor(parent, cx, dx, side, D, mat, animated){
    var g = new THREE.Group();
    g.position.set(cx + dx, 0, side * (D / 2));
    parent.add(g);
    box(g, 0.88, 1.44, 0.03, M.dark, 0, FLOOR + 0.79, side * 0.004);
    [-0.215, 0.215].forEach(function(px){
      var panel = box(g, 0.41, 1.4, 0.045, mat, px, FLOOR + 0.79, side * 0.022);
      var win = box(panel, 0.3, 0.52, 0.02, M.glass, 0, 0.36, side * 0.028);
      win.castShadow = false;
      box(panel, 0.05, 0.3, 0.02, M.dark, px > 0 ? -0.16 : 0.16, -0.1, side * 0.028);
      if(animated) doorPanels.push({ mesh: panel, base: px, dir: px < 0 ? -1 : 1 });
    });
  }

  /* 單節客車廂 */
  function makeCar(parent, cx, cfg, opts){
    var bm = bodyMat(cfg, opts.coach);
    var sm = stripeMat(cfg, opts.coach);
    var D = CAR_D * (cfg.widthScale || 1);
    var gaugeHalf = cfg.gauge || 0.55;
    /* 車下：底架、設備箱、風缸 */
    box(parent, CAR_L * 0.96, 0.26, D * 0.84, M.under, cx, FLOOR - 0.15, 0, true);
    box(parent, 0.9, 0.3, D * 0.58, M.dark, cx - 0.7, FLOOR - 0.33, 0);
    box(parent, 0.7, 0.26, D * 0.52, M.dark, cx + 0.55, FLOOR - 0.31, 0);
    var tank = cyl(parent, 0.16, 0.16, 0.8, M.steel, cx + 1.18, FLOOR - 0.3, 0, 12);
    tank.rotation.z = Math.PI / 2;
    /* 車體與車頂 */
    box(parent, CAR_L, CAR_H, D, bm, cx, FLOOR + CAR_H / 2, 0, true);
    box(parent, CAR_L * 0.97, 0.15, D * 0.8, M.roof, cx, FLOOR + CAR_H + 0.06, 0, true);
    makeAC(parent, cx - 0.85, FLOOR + CAR_H + 0.13, D * 0.55);
    makeAC(parent, cx + 0.85, FLOOR + CAR_H + 0.13, D * 0.55);
    /* 兩側：色帶、裙線、側窗、車門、車側標誌 */
    var doorFr = cfg.doors === 3 ? [-0.335, 0, 0.335] : cfg.doors === 1 ? [0.35] : [-0.35, 0.35];
    [-1, 1].forEach(function(s){
      var zOut = s * (D / 2 + 0.012);
      box(parent, CAR_L * 0.99, 0.17, 0.03, sm, cx, FLOOR + CAR_H * 0.34, zOut);
      box(parent, CAR_L * 0.99, 0.05, 0.02, M.dark, cx, FLOOR + 0.06, zOut);
      var placed = 0, guard = 0;
      while(placed < cfg.windows && guard < 40){
        guard++;
        var f = -0.44 + (0.88 * (guard - 0.5)) / (cfg.windows + 2);
        var nearDoor = false;
        doorFr.forEach(function(df){ if(Math.abs(f - df) < 0.1) nearDoor = true; });
        if(nearDoor) continue;
        placed++;
        box(parent, 0.56, 0.6, 0.03, M.dark, cx + f * CAR_L, FLOOR + CAR_H * 0.68, zOut);
        box(parent, 0.5, 0.54, 0.035, M.glass, cx + f * CAR_L, FLOOR + CAR_H * 0.68, zOut + s * 0.004);
      }
      doorFr.forEach(function(df){
        makeDoor(parent, cx, df * CAR_L, s, D, bm, opts.animateDoors && s === 1);
      });
      if(opts.label){
        var plate = textPlate(cfg.label, 1.3, cfg.labelColor || "#22355E");
        plate.position.set(cx - 0.55, FLOOR + CAR_H * 0.86, s * (D / 2 + 0.02));
        if(s < 0) plate.rotation.y = Math.PI;
        parent.add(plate);
      }
    });
    makeBogie(parent, cx - 1.05, gaugeHalf);
    makeBogie(parent, cx + 1.05, gaugeHalf);
  }

  /* 連結風擋 + 連結器 + 空氣軟管 */
  function makeGangway(parent, gx, cfg){
    var D = CAR_D * (cfg.widthScale || 1);
    box(parent, 0.09, CAR_H * 0.84, D * 0.78, M.rubber, gx - 0.055, FLOOR + CAR_H / 2, 0);
    box(parent, 0.09, CAR_H * 0.84, D * 0.78, M.rubber, gx + 0.055, FLOOR + CAR_H / 2, 0);
    box(parent, 0.2, 0.16, 0.3, M.dark, gx, 0.48, 0);
    var hose = cyl(parent, 0.03, 0.03, 0.4, M.rubber, gx, 0.42, 0.32, 8);
    hose.rotation.z = 0.5;
  }

  function makeHeadlights(parent, fx, y, zList, mat){
    zList.forEach(function(z){
      var ring = cyl(parent, 0.12, 0.12, 0.03, M.chrome, fx, y, z, 16);
      ring.rotation.z = Math.PI / 2;
      var hl = cyl(parent, 0.095, 0.095, 0.05, mat || M.lampOn, fx + 0.012, y, z, 16);
      hl.rotation.z = Math.PI / 2;
    });
  }

  /* 平面車頭（區間車）：擋風玻璃、雨刷、行先顯示、貫通門（EMU500/700）、警戒裙 */
  function makeFlatFront(parent, cx, cfg){
    var fm = trainMat(cfg.front || cfg.body, 0.36, 0.32);
    var fx = cx + CAR_L / 2;
    box(parent, 0.07, CAR_H, CAR_D, fm, fx + 0.02, FLOOR + CAR_H / 2, 0, true);
    box(parent, 0.06, 0.3, CAR_D * 0.9, fm, fx + 0.03, FLOOR - 0.05, 0);
    if(cfg.gangway){
      box(parent, 0.05, 1.52, 0.64, M.dark, fx + 0.055, FLOOR + 0.94, 0);
      box(parent, 0.04, 1.46, 0.55, fm, fx + 0.07, FLOOR + 0.94, 0);
      box(parent, 0.03, 0.5, 0.34, M.glass, fx + 0.085, FLOOR + 1.26, 0);
      [-0.63, 0.63].forEach(function(z){ box(parent, 0.04, 0.66, 0.48, M.glass, fx + 0.06, FLOOR + 1.3, z); });
      if(cfg.hazard){
        var plate = textPlate("DAEWOO", 0.52, "#F5F1E4");
        plate.rotation.y = Math.PI / 2;
        plate.position.set(fx + 0.095, FLOOR + 0.72, 0);
        parent.add(plate);
      }
    } else {
      [-0.47, 0.47].forEach(function(z){
        box(parent, 0.04, 0.68, 0.82, M.glass, fx + 0.06, FLOOR + 1.3, z);
        var wp = box(parent, 0.02, 0.42, 0.03, M.dark, fx + 0.085, FLOOR + 1.22, z + 0.18);
        wp.rotation.x = 0.45;
      });
      box(parent, 0.05, 0.72, 0.1, fm, fx + 0.055, FLOOR + 1.3, 0);
    }
    var sign = destSign(cfg.gangway ? "區間車" : cfg.label, cfg.gangway ? 0.46 : 0.62);
    sign.rotation.y = Math.PI / 2;
    sign.position.set(fx + 0.065, FLOOR + CAR_H - 0.17, cfg.gangway ? 0.6 : 0);
    parent.add(sign);
    if(cfg.hazard){
      makeHeadlights(parent, fx + 0.06, FLOOR + CAR_H - 0.13, [-0.17, 0.17]);
      box(parent, 0.05, 0.34, CAR_D * 0.95, hazardMat(), fx + 0.05, 0.28, 0);
    }
    makeHeadlights(parent, fx + 0.06, FLOOR + 0.6, [-0.62, 0.62]);
    box(parent, 0.3, 0.22, 0.4, M.dark, fx + 0.12, 0.42, 0);
  }

  /* 斜面鼻錐（傾斜式／PP 流線機車頭） */
  function noseMesh(cfg, len, tipScale, color){
    var H = CAR_H, D = CAR_D;
    var rB = (H / 2) * Math.SQRT2, rT = rB * tipScale;
    var geo = track(new THREE.CylinderGeometry(rT, rB, len, 4, 1));
    geo.rotateY(Math.PI / 4);
    geo.rotateZ(-Math.PI / 2);
    var m = new THREE.Mesh(geo, trainMat(color || cfg.body, 0.34, 0.32));
    m.scale.set(1, 1, D / H);
    m.castShadow = true;
    return m;
  }
  function makeTiltNose(parent, cx, cfg, power){
    var len = power ? 0.95 : 1.2;
    var nose = noseMesh(cfg, len, 0.55, cfg.noseColor || cfg.body);
    nose.position.set(cx + CAR_L / 2 + len / 2 - 0.02, FLOOR + CAR_H / 2, 0);
    parent.add(nose);
    var band = box(parent, len * 0.82, 0.15, CAR_D * 0.7, stripeMat(cfg, false), cx + CAR_L / 2 + len * 0.45, FLOOR + CAR_H * 0.36, 0);
    band.rotation.z = -0.1;
    var wsGeo = track(new THREE.PlaneGeometry(CAR_D * 0.6, CAR_H * 0.32));
    var ws = new THREE.Mesh(wsGeo, M.glass);
    ws.rotation.y = Math.PI / 2;
    ws.position.set(cx + CAR_L / 2 + len * 0.8, FLOOR + CAR_H * 0.72, 0);
    parent.add(ws);
    makeHeadlights(parent, cx + CAR_L / 2 + len * 0.88, FLOOR + 0.42, [-0.5, 0.5]);
    return len;
  }
  /* 高鐵長鼻 */
  function makeBulletNose(parent, cx, cfg){
    var len = 2.1;
    var nose = noseMesh(cfg, len, 0.34, cfg.body);
    nose.position.set(cx + CAR_L / 2 + len / 2 - 0.02, FLOOR + CAR_H / 2, 0);
    parent.add(nose);
    var tipGeo = track(new THREE.SphereGeometry(CAR_H / 2, 18, 12));
    var tip = new THREE.Mesh(tipGeo, trainMat(cfg.body, 0.34, 0.32));
    tip.scale.set(1.5, 1, CAR_D / CAR_H);
    tip.position.set(cx + CAR_L / 2 + len - 0.05, FLOOR + CAR_H / 2, 0);
    tip.castShadow = true;
    parent.add(tip);
    var band = box(parent, len * 0.85, 0.14, CAR_D * 0.66, stripeMat(cfg, false), cx + CAR_L / 2 + len * 0.42, FLOOR + CAR_H * 0.38, 0);
    band.rotation.z = -0.06;
    [-0.32, 0.32].forEach(function(z){
      var g2 = track(new THREE.PlaneGeometry(0.62, CAR_H * 0.26));
      var ws = new THREE.Mesh(g2, M.glass);
      ws.rotation.y = Math.PI / 2 + (z > 0 ? -0.5 : 0.5);
      ws.position.set(cx + CAR_L / 2 + len * 0.55, FLOOR + CAR_H * 0.7, z);
      parent.add(ws);
    });
    makeHeadlights(parent, cx + CAR_L / 2 + len * 0.8, FLOOR + 0.4, [-0.42, 0.42]);
    return len + 0.6;
  }
  /* 車尾：尾門玻璃、尾燈、連結器 */
  function makeTail(parent, cx, cfg, coach){
    var col = cfg.noseColor || (coach && cfg.coachBody ? cfg.coachBody : cfg.body);
    var fm = trainMat(col, 0.36, 0.32);
    var D = CAR_D * (cfg.widthScale || 1);
    var fx = cx - CAR_L / 2;
    box(parent, 0.07, CAR_H, D, fm, fx - 0.02, FLOOR + CAR_H / 2, 0, true);
    box(parent, 0.04, 0.6, D * 0.62, M.glass, fx - 0.06, FLOOR + 1.3, 0);
    makeHeadlights(parent, fx - 0.06, FLOOR + 0.55, [-0.6, 0.6], M.lampTail);
    box(parent, 0.28, 0.2, 0.36, M.dark, fx - 0.12, 0.42, 0);
  }

  /* 機關車：長引擎罩、格柵、排氣管、散熱扇、駕駛室、踏板、油箱 */
  function makeLoco(parent, cx, cfg){
    var bm = bodyMat(cfg, false);
    var sm = stripeMat(cfg, false);
    var D = CAR_D * (cfg.widthScale || 1);
    var gaugeHalf = cfg.gauge || 0.55;
    box(parent, CAR_L, 0.3, D * 0.92, M.dark, cx, 0.5, 0, true);
    box(parent, 1.1, 0.34, D * 0.55, M.dark, cx - 0.2, 0.27, 0);
    [-1, 1].forEach(function(s){
      box(parent, 0.5, 0.08, 0.3, M.dark, cx - CAR_L * 0.31, 0.62, s * (D / 2 + 0.08));
      box(parent, 0.5, 0.08, 0.3, M.dark, cx - CAR_L * 0.31, 0.34, s * (D / 2 + 0.05));
    });
    var hx = cx + CAR_L * 0.17, hoodY = 0.68 + CAR_H * 0.29;
    box(parent, CAR_L * 0.58, CAR_H * 0.58, D * 0.8, bm, hx, hoodY, 0, true);
    [-1, 1].forEach(function(s){
      var gz = s * (D * 0.4 + 0.015);
      box(parent, CAR_L * 0.38, 0.52, 0.03, M.dark, hx - 0.08, hoodY + 0.08, gz);
      for(var i = 0; i < 4; i++) box(parent, CAR_L * 0.36, 0.045, 0.012, M.steel, hx - 0.08, hoodY - 0.1 + i * 0.13, gz + s * 0.012);
      box(parent, CAR_L * 0.5, 0.035, 0.035, M.chrome, hx, hoodY + 0.42, s * (D * 0.42));
    });
    [-0.28, 0.24].forEach(function(dx){ cyl(parent, 0.07, 0.09, 0.2, M.dark, hx + dx, hoodY + CAR_H * 0.29 + 0.1, 0, 10); });
    cyl(parent, 0.3, 0.3, 0.05, M.dark, hx - CAR_L * 0.18, hoodY + CAR_H * 0.29 + 0.03, 0, 20);
    var cbx = cx - CAR_L * 0.31;
    box(parent, CAR_L * 0.34, CAR_H * 0.98, D * 0.94, bm, cbx, FLOOR + CAR_H * 0.49, 0, true);
    box(parent, 0.04, 0.56, D * 0.68, M.glass, cbx + CAR_L * 0.17 + 0.01, FLOOR + CAR_H * 0.72, 0);
    [-1, 1].forEach(function(s){ box(parent, CAR_L * 0.2, 0.5, 0.03, M.glass, cbx, FLOOR + CAR_H * 0.72, s * (D * 0.47 + 0.008)); });
    box(parent, CAR_L * 0.38, 0.08, D, M.roof, cbx, FLOOR + CAR_H + 0.03, 0, true);
    [-0.12, 0.12].forEach(function(z){
      var hornM = cyl(parent, 0.035, 0.05, 0.3, M.chrome, cbx + 0.1, FLOOR + CAR_H + 0.14, z, 8);
      hornM.rotation.z = Math.PI / 2 - 0.25;
    });
    [-1, 1].forEach(function(s){
      box(parent, CAR_L * 0.97, 0.2, 0.03, sm, cx, FLOOR + 0.32, s * (D * 0.47 + 0.012));
      var plate = textPlate(cfg.label, 1.0, cfg.labelColor || "#22355E");
      plate.position.set(cbx, FLOOR + 0.6, s * (D * 0.47 + 0.02));
      if(s < 0) plate.rotation.y = Math.PI;
      parent.add(plate);
    });
    makeHeadlights(parent, cx + CAR_L / 2 + 0.02, FLOOR + CAR_H * 0.32, [-0.45, 0.45]);
    makeHeadlights(parent, cbx + CAR_L * 0.17 + 0.03, FLOOR + CAR_H - 0.12, [0]);
    if(cfg.electric) makePantograph(parent, cbx, FLOOR + CAR_H + 0.07);
    box(parent, 0.25, 0.3, 0.5, M.dark, cx + CAR_L / 2 + 0.08, 0.42, 0);
    makeBogie(parent, cx - 1.05, gaugeHalf);
    makeBogie(parent, cx + 1.05, gaugeHalf);
  }

  /* 組裝一列車（3 節）並回傳標註錨點 */
  function buildTrain(id){
    var cfg = LOOK[id] || LOOK.puyuma;
    var g = new THREE.Group();
    doorPanels = []; doorTarget = 0; doorAmount = 0;
    var isLoco = (cfg.nose === "loco" || cfg.nose === "narrow");
    var nCars = 3, stepLen = CAR_L + 0.18;
    var totalLen = nCars * CAR_L + (nCars - 1) * 0.18;
    var headX = totalLen / 2 - CAR_L / 2;
    var midCx = headX - stepLen;
    var tailCx = headX - 2 * stepLen;
    var D = CAR_D * (cfg.widthScale || 1);
    var noseLen = 0;
    var anchors = [];
    function anchor(text, x, y, z){
      var o = new THREE.Object3D();
      o.position.set(x, y, z);
      g.add(o);
      anchors.push({ text: text, obj: o });
    }
    if(isLoco){
      makeLoco(g, headX, cfg);
      for(var i = 1; i < nCars; i++){
        makeCar(g, headX - i * stepLen, cfg, { coach: true, label: i === 1, labelColor: cfg.labelColor });
      }
      makeTail(g, tailCx, cfg, true);
      anchor("駕駛室", headX - CAR_L * 0.31, FLOOR + CAR_H * 0.75, D * 0.5);
      anchor("引擎室格柵", headX + CAR_L * 0.1, FLOOR + CAR_H * 0.35, D * 0.45);
      if(cfg.electric) anchor("集電弓", headX - CAR_L * 0.31, FLOOR + CAR_H + 1.05, 0);
      else anchor("排氣管", headX + CAR_L * 0.17, FLOOR + CAR_H * 0.75, 0);
      anchor("車頂冷氣", midCx - 0.85, FLOOR + CAR_H + 0.35, 0.2);
      anchor("轉向架", midCx + 1.05, 0.32, 0.55);
      anchor("連結器", headX - CAR_L / 2 - 0.09, 0.5, 0.25);
    } else {
      for(var j = 0; j < nCars; j++){
        makeCar(g, headX - j * stepLen, cfg, { animateDoors: j === 1, label: j < 2, labelColor: cfg.labelColor });
      }
      if(cfg.nose === "tilt" || cfg.nose === "power") noseLen = makeTiltNose(g, headX, cfg, cfg.nose === "power");
      else if(cfg.nose === "bullet") noseLen = makeBulletNose(g, headX, cfg);
      else makeFlatFront(g, headX, cfg);
      makeTail(g, tailCx, cfg, false);
      makePantograph(g, midCx, FLOOR + CAR_H + 0.14);
      if(id !== "thsr") makePantograph(g, tailCx, FLOOR + CAR_H + 0.14);
      [-0.28, 0.28].forEach(function(dz){ cyl(g, 0.045, 0.055, 0.16, M.ceramic, midCx + 0.9, FLOOR + CAR_H + 0.2, dz, 8); });
      anchor("擋風玻璃", headX + CAR_L / 2 + noseLen * 0.55, FLOOR + CAR_H * 0.78, 0.3);
      anchor("頭燈", headX + CAR_L / 2 + noseLen * 0.8, FLOOR + 0.55, 0.55);
      anchor("客室車門", midCx + 0.3, FLOOR + 0.95, D / 2 + 0.05);
      anchor("集電弓", midCx, FLOOR + CAR_H + 1.15, 0);
      anchor("車頂冷氣", headX - 0.85, FLOOR + CAR_H + 0.35, 0.2);
      anchor("轉向架", midCx + 1.05, 0.32, 0.55);
      anchor("連結器", headX - CAR_L / 2 - 0.09, 0.5, 0.25);
    }
    for(var k = 0; k < nCars - 1; k++){
      makeGangway(g, headX - CAR_L / 2 - 0.09 - k * stepLen, cfg);
    }
    metrics = { headFront: headX + CAR_L / 2 + noseLen, midCx: midCx };
    return { group: g, anchors: anchors };
  }

  /* ---------- 零件標註 ---------- */
  var annoLayer = document.getElementById("annoLayer");
  var annoOn = false, annoPairs = [];
  function buildAnnotations(anchors){
    annoPairs = [];
    if(!annoLayer) return;
    annoLayer.textContent = "";
    anchors.forEach(function(a){
      var dot = document.createElement("span"); dot.className = "anno-dot";
      var lab = document.createElement("span"); lab.className = "anno-label"; lab.textContent = a.text;
      annoLayer.appendChild(dot); annoLayer.appendChild(lab);
      annoPairs.push({ obj: a.obj, dot: dot, lab: lab });
    });
  }
  var projV = new THREE.Vector3();
  function updateAnnotations(){
    if(!annoOn) return;
    var w = view.clientWidth, h = view.clientHeight;
    if(!w || !h) return;
    annoPairs.forEach(function(p){
      p.obj.getWorldPosition(projV);
      projV.project(camera);
      if(projV.z > 1 || projV.z < -1){ p.dot.style.display = "none"; p.lab.style.display = "none"; return; }
      var x = (projV.x * 0.5 + 0.5) * w;
      var y = (-projV.y * 0.5 + 0.5) * h;
      p.dot.style.display = ""; p.lab.style.display = "";
      p.dot.style.left = x + "px"; p.dot.style.top = y + "px";
      p.lab.style.left = x + "px"; p.lab.style.top = y + "px";
    });
  }

  /* ---------- 尺寸與首幀 ---------- */
  function resize(){
    var w = view.clientWidth, h = view.clientHeight;
    if(!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  if(window.ResizeObserver) new ResizeObserver(resize).observe(view);
  window.addEventListener("resize", resize);
  resize();

  /* ---------- 列車切換與面板 ---------- */
  var currentId = "puyuma";
  var trainGroup = null;
  var doorOpen = false;
  var depart = { phase: "idle", v: 0 };

  function setTrain(id){
    var t = (typeof trainById === "function") ? trainById(id) : null;
    if(!t) return;
    currentId = id;
    if(trainGroup){
      scene.remove(trainGroup);
      disposeTrain();
    }
    doorOpen = false;
    var doorBtn = document.getElementById("stageDoor");
    doorBtn.setAttribute("aria-pressed", "false");
    doorBtn.textContent = "開門";
    var built = buildTrain(id);
    trainGroup = built.group;
    trainGroup.position.set(0, 0.44, 0);
    scene.add(trainGroup);
    buildAnnotations(built.anchors);
    depart.phase = "idle"; depart.v = 0;
    document.getElementById("stageName").textContent = t.name;
    document.getElementById("stageJp").textContent = t.jp;
    document.getElementById("stageModel").textContent = t.model;
    document.getElementById("stageSpecs").innerHTML =
      '<span class="spec">最高速度 <b></b></span><span class="spec"><b></b></span><span class="spec">路線 <b></b></span><span class="spec">製造 <b></b></span>';
    var bs = document.getElementById("stageSpecs").querySelectorAll("b");
    bs[0].textContent = t.speed; bs[1].textContent = t.cars; bs[2].textContent = t.route; bs[3].textContent = t.maker;
    var sel = document.getElementById("stageSelect");
    if(sel.value !== id) sel.value = id;
    /* 同步補畫一幀：即使迴圈正因離開視口而暫停，畫布也立即呈現新列車 */
    try{ renderer.render(scene, camera); }catch(e){}
  }
  window.showTrain3D = function(id){ setTrain(id); };

  var selEl = document.getElementById("stageSelect");
  TRAINS.forEach(function(t){
    var o = document.createElement("option");
    o.value = t.id; o.textContent = t.name;
    selEl.appendChild(o);
  });
  selEl.addEventListener("change", function(){ setTrain(selEl.value); });
  function stepTrain(dir){
    var idx = 0;
    TRAINS.forEach(function(t, i){ if(t.id === currentId) idx = i; });
    setTrain(TRAINS[(idx + dir + TRAINS.length) % TRAINS.length].id);
  }
  document.getElementById("stagePrev").addEventListener("click", function(){ stepTrain(-1); });
  document.getElementById("stageNext").addEventListener("click", function(){ stepTrain(1); });

  document.getElementById("stageDoor").addEventListener("click", function(){
    doorOpen = !doorOpen;
    this.setAttribute("aria-pressed", doorOpen ? "true" : "false");
    this.textContent = doorOpen ? "關門" : "開門";
    doorTarget = doorOpen ? 1 : 0;
  });

  var spinBtn = document.getElementById("stageSpin");
  spinBtn.setAttribute("aria-pressed", controls.autoRotate ? "true" : "false");
  spinBtn.addEventListener("click", function(){
    controls.autoRotate = !controls.autoRotate;
    this.setAttribute("aria-pressed", controls.autoRotate ? "true" : "false");
  });

  /* 特寫鏡頭：平滑飛移 */
  var camTween = null;
  function flyTo(px, py, pz, tx, ty, tz){
    camTween = {
      s: 0,
      p0: camera.position.clone(), t0: controls.target.clone(),
      p1: new THREE.Vector3(px, py, pz), t1: new THREE.Vector3(tx, ty, tz)
    };
    if(controls.autoRotate){
      controls.autoRotate = false;
      spinBtn.setAttribute("aria-pressed", "false");
    }
  }
  controls.addEventListener("start", function(){ camTween = null; });
  document.querySelectorAll(".view-btn").forEach(function(btn){
    btn.addEventListener("click", function(){
      document.querySelectorAll(".view-btn").forEach(function(b){ b.setAttribute("aria-pressed", "false"); });
      btn.setAttribute("aria-pressed", "true");
      var v = btn.dataset.view;
      if(v === "front") flyTo(metrics.headFront + 5.4, 2.1, 5.4, metrics.headFront - 0.8, 1.5, 0);
      else if(v === "side") flyTo(0.5, 1.7, 10.5, 0, 1.35, 0);
      else if(v === "roof") flyTo(1.5, 10.8, 3.8, -0.5, 2.3, 0);
      else if(v === "bogie") flyTo(metrics.midCx + 3.4, 0.85, 4.1, metrics.midCx + 0.6, 0.35, 0);
      else flyTo(11.5, 5.6, 12.5, 0, 1.4, 0);
    });
  });

  var annoBtn = document.getElementById("stageAnno");
  if(annoBtn && annoLayer){
    annoBtn.addEventListener("click", function(){
      annoOn = !annoOn;
      this.setAttribute("aria-pressed", annoOn ? "true" : "false");
      annoLayer.classList.toggle("on", annoOn);
      if(annoOn){ try{ renderer.render(scene, camera); }catch(e){} updateAnnotations(); }
    });
  }

  /* 鳴笛（WebAudio，使用者手勢時建立） */
  var audioCtx = null;
  function horn(){
    try{
      if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if(audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      [311.1, 370.0, 466.2].forEach(function(f){
        var osc = audioCtx.createOscillator(), gn = audioCtx.createGain();
        osc.type = "triangle"; osc.frequency.value = f;
        gn.gain.setValueAtTime(0.0001, now);
        gn.gain.exponentialRampToValueAtTime(0.12, now + 0.06);
        gn.gain.setValueAtTime(0.12, now + 0.55);
        gn.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
        osc.connect(gn); gn.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.9);
      });
    }catch(e){ /* 音訊不可用時靜默 */ }
  }
  document.getElementById("stageHorn").addEventListener("click", horn);

  document.getElementById("stageGo").addEventListener("click", function(){
    if(depart.phase !== "idle") return;
    if(doorOpen) document.getElementById("stageDoor").click();
    horn();
    depart.phase = "out"; depart.v = 0;
    if(typeof showToast === "function") showToast("出發進行！列車即將離開展示台");
  });

  /* ---------- 初始化：建立首列車並同步繪出首幀 ---------- */
  setTrain("puyuma");
  try{ renderer.render(scene, camera); }catch(e){}

  /* ---------- 動畫迴圈（離開視口暫停繪製，首幀已保留在緩衝中） ---------- */
  var stageVisible = true;
  if(window.IntersectionObserver){
    new IntersectionObserver(function(es){ stageVisible = es[0].isIntersecting; }, { rootMargin: "240px" }).observe(view);
  }
  var lastT = performance.now();
  function animate(now){
    requestAnimationFrame(animate);
    var dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    if(!stageVisible || document.hidden) return;
    try{
      if(doorPanels.length){
        doorAmount += (doorTarget - doorAmount) * Math.min(1, dt * 7);
        if(Math.abs(doorTarget - doorAmount) < 0.002) doorAmount = doorTarget;
        var off = doorAmount * 0.34;
        for(var i = 0; i < doorPanels.length; i++){
          var p = doorPanels[i];
          p.mesh.position.x = p.base + p.dir * off;
        }
      }
      if(camTween){
        camTween.s = Math.min(1, camTween.s + dt / 0.85);
        var e = 1 - Math.pow(1 - camTween.s, 3);
        camera.position.lerpVectors(camTween.p0, camTween.p1, e);
        controls.target.lerpVectors(camTween.t0, camTween.t1, e);
        if(camTween.s >= 1) camTween = null;
      }
      if(trainGroup && depart.phase !== "idle"){
        if(depart.phase === "out"){
          depart.v = Math.min(17, depart.v + 11 * dt);
          trainGroup.position.x += depart.v * dt;
          if(trainGroup.position.x > 60){ trainGroup.position.x = -60; depart.phase = "in"; }
        } else {
          var dist = -trainGroup.position.x;
          depart.v = Math.max(2.4, Math.min(17, dist * 0.5));
          trainGroup.position.x += depart.v * dt;
          if(trainGroup.position.x >= 0){
            trainGroup.position.x = 0; depart.phase = "idle"; depart.v = 0;
            if(typeof showToast === "function") showToast("列車已回到展示台");
          }
        }
      }
      controls.update();
      renderer.render(scene, camera);
      updateAnnotations();
    }catch(err){ /* 單幀錯誤不中斷迴圈 */ }
  }
  requestAnimationFrame(animate);
})();
