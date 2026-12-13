/* ==========================================================================
   works.js — 作品磚模組（GitHub API 即時讀取 + 靜態 fallback）
   --------------------------------------------------------------------------
   資料來源順序（行為與原內嵌版完全相同）：
     1. localStorage 快取未過期（1 小時）→ 直接渲染快取的 repos
     2. GitHub API 即時讀取公開 repos（排除本站 repo），成功後寫入快取
     3. API 失敗／離線 → 先用過期快取，再 fallback 到 works/index.json
        靜態清單（逐一讀取 works/*.md 解析 front-matter）
     4. 全部失敗 → 顯示載入失敗訊息與 GitHub 連結

   本模組不直接碰 app.js 的內部狀態：所有相依（跳脫、補零、配色、
   磚翻轉啟動、路由、搜尋索引重繪等）都由 app.js 以 deps 注入。
   deps.openPanel / deps.route 以轉呼叫方式注入，因此 app.js 後段
   包裝 openPanel（最近使用切換器）後，這裡也會用到包裝版；
   快取命中時的同步渲染則發生在包裝前，與原內嵌版時序一致。
   ========================================================================== */
(function () {
  'use strict';

  window.PortfolioWorks = {
    create: function (deps) {
      let workList = [];

    /* 作品：讀取 works/ 的 .md 檔 */
    function inlineMarkdown(s){
      s = deps.escapeHtml(s);
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function(m,t,u){
        if(/^(https?:|mailto:|#|\/|\.\/|trains\/|works\/)/.test(u) || /^[\w\-\.]+\//.test(u)){
          let ext = /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '';
          return '<a href="'+u.replace(/"/g,'&quot;')+'"'+ext+'>'+t+'</a>';
        }
        return t;
      });
      return s;
    }
    function markdownToHtml(md){
      return md.trim().split(/\n\s*\n/).map(function(b){
        let lines = b.split('\n').map(function(l){ return l.trim(); }).filter(Boolean);
        if(lines.length && lines.every(function(l){ return l.indexOf('- ')===0; })){
          return '<ul>'+lines.map(function(l){ return '<li>'+inlineMarkdown(l.slice(2))+'</li>'; }).join('')+'</ul>';
        }
        return '<p>'+lines.map(inlineMarkdown).join(' ')+'</p>';
      }).join('');
    }
    function parseWork(text, file){
      let meta = {}, body = text;
      let m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
      if(m){
        m[1].split('\n').forEach(function(line){
          let i = line.indexOf(':');
          if(i>0) meta[line.slice(0,i).trim()] = line.slice(i+1).trim();
        });
        body = m[2];
      }
      return {meta: meta, body: body, slug: file.replace(/\.md$/,'')};
    }
    function workLinkHtml(w, cls){
      let label = w.meta.link_label || '查看作品';
      if(w.meta.link){
        let ext = /^https?:/.test(w.meta.link) ? ' target="_blank" rel="noopener"' : '';
        return '<a class="'+cls+'" href="'+deps.escapeHtml(w.meta.link)+'"'+ext+'>'+deps.escapeHtml(label)+' <i data-ico="next"></i></a>';
      }
      return '<span class="'+cls+' static">'+deps.escapeHtml(label)+'</span>';
    }
    function openWork(slug){
      let w = null;
      workList.forEach(function(x){ if(x.slug === slug) w = x; });
      if(!w){ if(workList.length) { deps.closeApps(); } return; }
      document.getElementById('workDetailTitle').textContent = w.meta.title || '作品';
      const hero = document.getElementById('workDetailHero');
      hero.style.background = deps.colorHex[w.color];
      let tags = (w.meta.tags||'').split(',').map(function(t){ return t.trim(); }).filter(Boolean);
      hero.innerHTML = '<i data-ico="'+w.icon+'"></i><h3>'+deps.escapeHtml(w.meta.title||'未命名作品')+'</h3>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap">'+tags.map(function(t){ return '<span class="w8-tag" style="background:rgba(255,255,255,.22)">'+deps.escapeHtml(t)+'</span>'; }).join('')+'</div>';
      document.getElementById('workDetailBody').innerHTML = markdownToHtml(w.body);
      const act = document.getElementById('workDetailActions');
      act.innerHTML = workLinkHtml(w, 'w8-btn w8-primary') + '<button class="w8-btn" id="workBackBtn"><i data-ico="back"></i>回作品展示</button>';
      document.getElementById('workBackBtn').addEventListener('click', function(){ location.hash = 'projects'; });
      deps.hydrateIcons(document.getElementById('app-work'));
      deps.openPanel('app-work');
    }
    function renderWorks(){
      const startBox = document.getElementById('startWorks');
      startBox.innerHTML = workList.map(function(w, i){
        let size = i === 0 ? 'w8-wide' : 'w8-md';
        if(w.gh){
          let g = w.gh;
          let metaLine = [g.language || '—', '★ ' + g.stars, g.updatedLabel].join(' · ');
          let descHtml = (i === 0 && g.description) ? '<div class="repo-desc">'+deps.escapeHtml(g.description)+'</div>' : '';
          let badge = g.stars > 0 ? '<span class="w8-tile-badge">★ '+g.stars+'</span>' : '';
          return '<a class="w8-tile repo-tile '+size+' '+w.color+'" href="#work-'+deps.escapeHtml(w.slug)+'" data-work="'+deps.escapeHtml(w.slug)+'" data-tid="work-'+deps.escapeHtml(w.slug)+'" data-desc="'+deps.escapeHtml(metaLine)+'"><i data-ico="'+w.icon+'"></i>'+badge+'<div class="repo-meta">'+deps.escapeHtml(metaLine)+'</div>'+descHtml+'<div class="tile-name">'+deps.escapeHtml(g.name)+'</div></a>';
        }
        return '<a class="w8-tile '+size+' '+w.color+'" href="#work-'+deps.escapeHtml(w.slug)+'" data-work="'+deps.escapeHtml(w.slug)+'" data-tid="work-'+deps.escapeHtml(w.slug)+'"><i data-ico="'+w.icon+'"></i><div class="tile-name">'+deps.escapeHtml(w.meta.title||'未命名作品')+'</div></a>';
      }).join('');
      const grid = document.getElementById('works-grid');
      grid.innerHTML = workList.map(function(w){
        let tags = (w.meta.tags||'').split(',').map(function(t){ return t.trim(); }).filter(Boolean);
        let tagsHtml = tags.map(function(t){ return '<span class="w8-tag">'+deps.escapeHtml(t)+'</span>'; }).join('');
        return '<article class="work-card '+w.color+'">'
          + '<div class="wh"><i data-ico="'+w.icon+'"></i><h3>'+deps.escapeHtml(w.meta.title||'未命名作品')+'</h3><div class="wt">'+tagsHtml+'</div></div>'
          + '<div class="wb">'+markdownToHtml(w.body)+'</div>'
          + '<div class="wf"><button class="work-go" data-work="'+deps.escapeHtml(w.slug)+'">詳細介紹 <i data-ico="next"></i></button>'+workLinkHtml(w, 'work-go')+'</div></article>';
      }).join('');
      document.querySelectorAll('[data-work]').forEach(function(el){
        el.addEventListener('click', function(e){
          e.preventDefault();
          let slug = el.dataset.work;
          let tile = el.classList.contains('w8-tile') ? el : null;
          deps.launchWithSplash(tile, function(){ location.hash = 'work-'+slug; });
        });
      });
      deps.hydrateIcons(startBox); deps.hydrateIcons(grid);
      const wb = document.getElementById('worksBadge'); if(wb) wb.textContent = workList.length;
      const wc = document.getElementById('worksCount'); if(wc){ wc.dataset.count = workList.length; wc.textContent = workList.length + '+'; }
      deps.applyTilePrefs();
      deps.renderAllApps();
      deps.route();
    }
    /* 作品載入骨架動畫 */
    function showWorksSkeleton(){
      let sizes = ['w8-wide','w8-md','w8-md','w8-md','w8-md','w8-md'];
      document.getElementById('startWorks').innerHTML = sizes.map(function(s){ return '<div class="w8-tile '+s+' skel"></div>'; }).join('');
      document.getElementById('works-grid').innerHTML = '<div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div><div class="skel-card"></div>';
    }

    /* 作品來源：GitHub API 即時讀取公開 repos（排除本站），快取 1 小時避開未授權限流 60 次/小時；
       API 失敗/離線時先用過期快取，再 fallback 到 works/index.json 靜態清單 */
    const GITHUB_USER = 'a789a789';
    const CACHE_KEY = 'gh-repos-' + GITHUB_USER + '-v1';
    const CACHE_TTL_MS = 60 * 60 * 1000;
    function githubUpdatedLabel(iso){
      let d = new Date(iso);
      if(isNaN(d)) return '';
      let days = Math.floor((Date.now() - d.getTime()) / 86400000);
      let rel = days <= 0 ? '今天更新' : days === 1 ? '昨天更新' : days < 30 ? days + ' 天前更新'
        : days < 365 ? Math.floor(days / 30) + ' 個月前更新' : Math.floor(days / 365) + ' 年前更新';
      return rel;
    }
    function repoToWork(r, i){
      let tags = [];
      if(r.language) tags.push(r.language);
      if(r.fork) tags.push('Fork');
      (r.topics || []).slice(0, 3).forEach(function(t){ tags.push(t); });
      let d = new Date(r.updated_at);
      let dateLabel = isNaN(d) ? '' : d.getFullYear() + '/' + deps.pad2(d.getMonth() + 1) + '/' + deps.pad2(d.getDate());
      let lines = [
        '- 語言：' + (r.language || '未標示'),
        '- 星數：★ ' + (r.stargazers_count || 0) + ' · Fork：' + (r.forks_count || 0),
        '- 最近更新：' + dateLabel + '（' + githubUpdatedLabel(r.updated_at) + '）'
      ];
      if(r.homepage) lines.push('- 展示連結：[開啟展示](' + r.homepage + ')');
      let body = (r.description ? r.description + '\n\n' : '') + lines.join('\n');
      return {
        slug: 'gh-' + r.name,
        meta: {title: r.name, tags: tags.join(', '), link: r.html_url, link_label: '開啟 GitHub 專案', icon: 'globe'},
        body: body,
        color: deps.colors[i % deps.colors.length],
        icon: 'globe',
        gh: {name: r.name, description: r.description || '', language: r.language || '',
             stars: r.stargazers_count || 0, updatedLabel: githubUpdatedLabel(r.updated_at)}
      };
    }
    function renderRepos(repos){
      let list = repos.filter(function(r){ return r && r.name && r.name !== GITHUB_USER + '.github.io'; });
      if(!list.length) throw new Error('no-repos');
      workList = list.map(repoToWork);
      renderWorks();
    }
    function loadStaticWorks(){
      return fetch('works/index.json').then(function(r){
        if(!r.ok) throw new Error('index');
        return r.json();
      }).then(function(idx){
        return Promise.all(idx.files.map(function(f){
          return fetch('works/' + encodeURIComponent(f)).then(function(r){
            if(!r.ok) throw new Error(f);
            return r.text();
          }).then(function(t){ return parseWork(t, f); });
        }));
      }).then(function(works){
        works.sort(function(a, b){ return (parseInt(a.meta.order) || 99) - (parseInt(b.meta.order) || 99); });
        works.forEach(function(w, i){
          w.color = deps.colors[i % deps.colors.length];
          w.icon = /^[a-zA-Z]+$/.test(w.meta.icon || '') ? w.meta.icon : 'box';
        });
        workList = works;
        renderWorks();
      });
    }
    function showWorksLoadFailed(){
      document.getElementById('works-grid').innerHTML = '<p class="works-loading">作品清單載入失敗，請到 <a href="https://github.com/' + GITHUB_USER + '" target="_blank" rel="noopener">GitHub</a> 查看專案。</p>';
      document.getElementById('startWorks').innerHTML = '<p class="works-loading" style="grid-column:1/-1;color:#fff">作品載入失敗</p>';
    }
    function loadWorks(){
      showWorksSkeleton();
      let cached = null;
      try{ cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); }catch(e){}
      if(cached && cached.repos && (Date.now() - cached.ts) < CACHE_TTL_MS){
        try{ renderRepos(cached.repos); return; }catch(e){ /* 快取異常，繼續走 API */ }
      }
      fetch('https://api.github.com/users/' + GITHUB_USER + '/repos?per_page=100&sort=updated',
            {headers: {'Accept': 'application/vnd.github+json'}})
      .then(function(r){
        if(!r.ok) throw new Error('github-' + r.status);
        return r.json();
      }).then(function(repos){
        if(!Array.isArray(repos)) throw new Error('github-shape');
        try{ localStorage.setItem(CACHE_KEY, JSON.stringify({ts: Date.now(), repos: repos})); }catch(e){}
        renderRepos(repos);
      }).catch(function(){
        if(cached && cached.repos){
          try{ renderRepos(cached.repos); return; }catch(e){}
        }
        loadStaticWorks().catch(showWorksLoadFailed);
      });
    }

      return {
        get list() { return workList; },
        open: openWork,
        load: loadWorks
      };
    }
  };
})();
