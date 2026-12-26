// Seasonal Christmas decoration: lightweight snow + corner badge.
// Auto-expires after 2026-12-31 23:59:59 Asia/Taipei (2027-01-01T00:00+08:00).
(function () {
  var EXPIRY = Date.parse('2027-01-01T00:00:00+08:00');
  if (Date.now() >= EXPIRY) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var style = document.createElement('style');
  style.textContent =
    '.xmas-snow{position:fixed;inset:0;pointer-events:none;z-index:9998;overflow:hidden}' +
    '.xmas-flake{position:absolute;top:-12px;color:#fff;opacity:.85;animation:xmas-fall linear infinite;text-shadow:0 0 4px rgba(255,255,255,.6)}' +
    '@keyframes xmas-fall{to{transform:translateY(110vh) translateX(24px) rotate(180deg)}}' +
    '.xmas-badge{position:fixed;right:12px;bottom:12px;z-index:9999;pointer-events:none;' +
    'background:rgba(20,83,45,.85);color:#fff;font-size:13px;padding:6px 10px;border-radius:999px;' +
    'border:1px solid rgba(255,255,255,.5);letter-spacing:.5px}';
  document.head.appendChild(style);

  var layer = document.createElement('div');
  layer.className = 'xmas-snow';
  layer.setAttribute('aria-hidden', 'true');
  var count = Math.min(40, Math.max(16, Math.floor(window.innerWidth / 40)));
  for (var i = 0; i < count; i++) {
    var f = document.createElement('span');
    f.className = 'xmas-flake';
    f.textContent = '❄';
    f.style.left = (Math.random() * 100) + '%';
    f.style.fontSize = (8 + Math.random() * 10) + 'px';
    f.style.animationDuration = (7 + Math.random() * 8) + 's';
    f.style.animationDelay = (-Math.random() * 12) + 's';
    layer.appendChild(f);
  }
  var badge = document.createElement('div');
  badge.className = 'xmas-badge';
  badge.textContent = '🎄 Merry Christmas';
  badge.setAttribute('aria-hidden', 'true');

  function mount() { document.body.appendChild(layer); document.body.appendChild(badge); }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  var timer = setInterval(function () {
    if (Date.now() >= EXPIRY) {
      clearInterval(timer);
      layer.remove(); badge.remove(); style.remove();
    }
  }, 60000);
})();
