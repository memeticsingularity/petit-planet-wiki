/*
 * 星布谷地 WIKI · 收藏页（菜肴 / 家具 / 生物 / 服饰 / 植物 / 杂物）
 * 由页面里的 {{ResourceLoader|MediaWiki:XbgdCodex.js}} 加载，样式在 [[MediaWiki:XbgdCodex.css]]。
 *
 * 页面约定：<div class="xbgd-cx" data-page="生物">，内含隐藏的 .xbgd-cx-data，
 * 由 #ask 的 template=收藏页/条目 输出每个条目一个 <span>（见 [[模板:收藏页/条目]]）。
 *
 * 勾勾册与 [[MediaWiki:XbgdCollect.js]] 共用存储：
 * - 已登录：账号用户选项 userjs-xbgd-collect-列表名
 * - 未登录：浏览器 localStorage（xbgd-collect-列表名）
 * 只有筛选页带勾勾册的生物 / 植物 / 菜肴启用，列表名与筛选页相同（creature / plant / food）；
 * 家具、服饰、杂物 list 为 null，不显示勾选框与勾勾册。
 *
 * 同步方式与 XbgdCollect.js 相同：每次勾选只记改动，保存前先读取账号里的最新记录再合并，
 * 不会用本页打开时的旧记录覆盖筛选页、其他标签页或其他设备的勾选；
 * 切回标签页、从后退缓存恢复、其他标签页改动时重新读取账号记录。
 */
(function () {
  'use strict';
  if (window.XbgdCodex) return;
  window.XbgdCodex = true;

  var GROUP_ORDER = {"春水鱼游":[-6,94001],"冬鱼潜渊":[-7,94003],"鱼荡四季·特产":[-9,94004],"星屿之澹（禾夏）":[-5,94005],"星屿之沧（禾夏）":[-4,94006],"鱼荡四季":[-10,94007],"海阔任鱼跃":[-8,94009],"星屿之澹（塔法）":[-3,94010],"星屿之沧（塔法）":[-2,94011],"冬涌潮起":[-5,94012],"滩岸铺春":[-4,94013],"潮涌四季·特产":[-6,94014],"星屿之滩（禾夏）":[-3,94015],"潮涌四季":[-7,94016],"星屿之滩（塔法）":[-2,94017],"冬沐虫歌":[-5,94018],"虫鸣春晓":[-4,94019],"四季虫歌·特产":[-6,94020],"虫舞星屿（禾夏）":[-3,94021],"四季虫歌·地面":[-9,94022],"四季虫歌·高空":[-7,94023],"四季虫歌·视平":[-8,94024],"虫舞星屿（塔法）":[-2,94025],"鱼跃河川·沐雪":[-1,94026],"鱼跃海渊·沐雪":[-1,94027],"虫鸣山林·沐雪":[-1,94028],"浪潮涌岸·沐雪":[-1,94029],"炒菜":[0,95200],"炖菜":[0,95201],"烧烤":[0,95202],"汤羹":[0,95203],"甜点":[0,95204],"饮品":[0,95205],"炸物":[0,95206],"主食":[0,95207],"奇迹盛宴":[0,95208],"暖冬沐雪":[0,95209]};
  var CREATURE_TAGS = {"春水鱼游":["春季","全星系","全水域"],"冬鱼潜渊":["冬季","全星系","全水域"],"鱼荡四季·特产":["全年","特殊条件","全水域"],"星屿之澹（禾夏）":["全年","禾夏星屿","淡水区域"],"星屿之沧（禾夏）":["全年","禾夏星屿","海水区域"],"鱼荡四季":["全年","全星系","淡水区域"],"海阔任鱼跃":["全年","全星系","海水区域"],"星屿之澹（塔法）":["全年","塔法星屿","淡水区域"],"星屿之沧（塔法）":["全年","塔法星屿","海水区域"],"冬涌潮起":["冬季","全星系"],"滩岸铺春":["春季","全星系"],"潮涌四季·特产":["全年","特殊条件"],"星屿之滩（禾夏）":["全年","禾夏星屿"],"潮涌四季":["全年","全星系"],"星屿之滩（塔法）":["全年","塔法星屿"],"冬沐虫歌":["冬季","全星系"],"虫鸣春晓":["春季","全星系"],"四季虫歌·特产":["全年","特殊条件"],"虫舞星屿（禾夏）":["全年","禾夏星屿"],"四季虫歌·地面":["全年","全星系","低位置"],"四季虫歌·高空":["全年","全星系","高位置"],"四季虫歌·视平":["全年","全星系","视平位置"],"虫舞星屿（塔法）":["全年","塔法星屿"]};
  var UI_URLS = {"Bg_Quality_Item_White_180px":"0/0e/d6dj6uczx3we9gnqe5j0ny1n76jlntc.png","Bg_Quality_Item_Blue_180px":"8/87/lcc51s2sxouh6wkee7dy5xhblh85yuv.png","Bg_Quality_Item_Purple_180px":"4/4c/jsnn3gha5ws4f118pvcchji7mqhjxiw.png","Bg_Quality_Item_Gold_180px":"d/d7/2ae8wzwbbmkealdr2htaarhqmmo0ohw.png","Bg_Quality_Item_Prismatic_180px":"b/ba/eiosss1830cr4of6mp2b2qh1kpnvc8e.png","Icon_S1":"8/84/kklijirxhf9mo822kl821sy7t2jh2e6.png","Bg_Quality_Cloth_Suit_Prismatic":"8/8e/sh8qivfo01xetrw9wc2r549hy7uo9su.png","Tab_Icon_Dishes_001":"d/d9/ke334n1bb5kjlt1j4k4alao4zw259gz.png","Tab_Icon_Furniture_004_e":"5/50/g1k84l8se9hpfs1mn904o5hhmb478cn.png","Tab_Icon_Furniture_001":"b/ba/rr0kn5g2d8txolrec59yequiswwk67c.png","Tab_Icon_Furniture_008":"c/c6/2toai3ete2xvslvdn5p9r5fde178dlc.png","Tab_Icon_Furniture_002":"a/a4/bwrrpsbihhpeutcltupwqsxwit64ngi.png","Tab_Icon_Furniture_003":"3/32/1sebcyt7p0hsrau89zt9b6hjw6viz0v.png","Tab_Icon_Furniture_004":"3/3f/soawylquyi098uvriol2tqb4r1tqk9y.png","Tab_Icon_Furniture_005":"9/93/5a4y5jn8s65qh2yixzk3srk1euvaihz.png","Tab_Icon_Furniture_006":"b/b1/flygir6oz1wf1kai5z0gqsun9831mzz.png","Tab_Icon_Ugc_003":"0/04/ihgo478d5ijk16hkmpctp487smbp0so.png","Tab_Icon_Creature_001":"3/38/6iulufus939u7xpmsh18fyjuy27ua4x.png","Icon_Common_Tab_Organism":"8/88/4ieuzk979sjrra0czj1a0nw50mrt7rr.png","Tab_Icon_Creature_002":"a/a2/7wyl93fvyiqi37gu1jolvnibslgeias.png","Tab_Icon_Creature_003":"e/e9/gci6rg5fif7kg5ov9z0l4w26i8bhgyy.png","Tab_Icon_Appearance_005":"4/4a/dlpa8fgpjt87ljecbc0ytpzmfuzo7eh.png","Tab_Icon_Appearance_013":"c/c0/7kg4djb8zzgwcp57frgkyhrac8xzbef.png","Tab_Icon_Appearance_dress":"f/fb/bu5cou2po84o9d357mf3w0gxm8y719b.png","Tab_Icon_Appearance_006":"1/19/hjozcu8y4h74trv87ny6f2h1d7on18r.png","Tab_Icon_Appearance_008":"0/0f/8ij8mgsxpqb2hs92w2xjkun9v5d0kgh.png","Tab_Icon_Appearance_007":"a/a1/7ka10v2io2zrrzbkx5jqseuuunny6kh.png","Tab_Icon_Appearance_010":"7/71/68iegvgfggg0tlic4ptd4w2tm56dthh.png","Tab_Icon_Appearance_003":"e/e6/3opwqgtbboqamnxh0inkz38hxncha8i.png","Tab_Icon_Appearance_014":"d/d2/5v23vif89ua5kj1iuu3cywvpwsobrwu.png","Tab_Icon_Appearance_001":"d/d5/er2pbpkky9e1d1b0xvszjuuml0lzzyf.png","Tab_Icon_Appearance_009":"7/7e/oupaf9adhbhmj305v58tvtad3f01zae.png","TabIcon_Plant":"2/2a/hny7g9denm7hcwf8ssi7bnugxlz1ru8.png","Icon_Common_Tab_New_Cereals":"c/c9/6lgu8dja619tlwkq5xlwmy3e4xokbeh.png","Icon_Common_Tab_New_Flower":"2/2e/aqn7f5n4ydh52qfyukloo5u4pq8c6io.png","Tab_Icon_Cooking_Mushroom":"b/b2/7xl4h2o4wwxueciikzbbubneoc4mgd8.png","Tab_Icon_Ugc_003_d":"9/93/dzapandz3tsqb0jgsp79ci6ap6etxt0.png"};
  var CDN = 'https://patchwiki.biligame.com/images/xbgd/';
  var ARTICLE = mw.config.get('wgArticlePath');
  function fileUrl(n) {
    if (UI_URLS[n]) return CDN + UI_URLS[n];
    return ARTICLE.replace('$1', 'Special:FilePath/' + encodeURIComponent(n + '.png'));
  }
  function itemImgUrl(r, fallbackName) {
    if (r.hasI) return r.i ? (/^(https?:)?\/\//.test(r.i) ? r.i : CDN + r.i) : '';
    return fileUrl(fallbackName);
  }
  function pageUrl(p) {
    if (mw.util && mw.util.getUrl) return mw.util.getUrl(p);
    return ARTICLE.replace('$1', encodeURIComponent(String(p).replace(/ /g, '_')).replace(/%2F/gi, '/').replace(/%3A/gi, ':'));
  }
  var RN = { 1: '白色', 3: '蓝色', 4: '紫色', 5: '金色', 6: '奇迹' };
  var QB = { 1: 'White', 3: 'Blue', 4: 'Purple', 5: 'Gold', 6: 'Prismatic' };
  function split(v) { return String(v || '').split(/[,、/]/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function season(r, v) { var s = r['活跃季节'] || ''; return s.indexOf('全年') >= 0 || s.indexOf(v) >= 0; }
  function time(r, v) { var s = r['出没时间'] || ''; return s === '全天' || s.indexOf(v) >= 0; }
  function sub(f) { return function (r, v) { return (r[f] || '').indexOf(v) >= 0; }; }
  var RAR = { k: '稀有度', label: '稀有度', rar: true };
  /* x 为 [[模板:收藏页/条目]] 第 7 个参数起的附加字段，与页面里 #ask 的 printout 顺序一致 */
  var CFG = {
    '菜肴': { band: ['#D9B486', '#E6C69C'], sub: '按分组与难度查看全部菜肴', list: 'food', x: ['难度', '厨具'],
      icon: 'Tab_Icon_Dishes_001', rail: { '菜肴': 'Tab_Icon_Dishes_001', '采集物': 'Tab_Icon_Furniture_004_e' }, group: '分组',
      lab: function (r) { return r['难度'] || ''; },
      filters: [{ k: '难度', label: '难度', vals: ['简单', '招牌', '宴客', '秘制'] }, { k: '厨具', label: '厨具', auto: 1 }, RAR] },
    '家具': { band: ['#E0A07E', '#EAB596'], sub: '套组与单件家具', list: null, x: ['细分', '所属套组'],
      icon: 'Tab_Icon_Furniture_001',
      rail: { '套组': 'Tab_Icon_Furniture_008', '起居': 'Tab_Icon_Furniture_001', '功能家具': 'Tab_Icon_Furniture_002', '硬装': 'Tab_Icon_Furniture_003', '装饰物': 'Tab_Icon_Furniture_004', '绿植': 'Tab_Icon_Furniture_005', '户外布设': 'Tab_Icon_Furniture_006', '其他': 'Tab_Icon_Ugc_003' },
      sets: { sub: '套组', shape: 'land', img: function (r) { return '家具套组-' + r.n; } },
      lab: function (r) { return r['细分'] || ''; },
      filters: [{ k: '细分', label: '细分', auto: 1, select: 1 }, { k: '所属套组', label: '套组', auto: 1, select: 1 }, RAR] },
    '生物': { band: ['#8FD0AA', '#A6DDBC'], sub: '水生、陆生与海岸生物', list: 'creature', x: ['活跃季节', '出没时间', '产地', '活跃天气', '出没地', '体型'],
      icon: 'Tab_Icon_Creature_001', rail: { '水生生物': 'Icon_Common_Tab_Organism', '陆生生物': 'Tab_Icon_Creature_002', '海岸生物': 'Tab_Icon_Creature_003' }, group: '分组',
      stars: function (r) { return { 1: 1, 4: 2, 5: 3 }[r['稀有度']] || 1; },
      tags: CREATURE_TAGS,
      filters: [{ k: '活跃季节', label: '季节', vals: ['春季', '夏季', '秋季', '冬季'], fn: season }, { k: '出没时间', label: '时间', vals: ['白天', '夜晚'], fn: time },
        { k: '产地', label: '地区', vals: ['全地区', '禾夏', '塔法', '星屿特产'], fn: sub('产地') }, { k: '活跃天气', label: '天气', vals: ['雨天', '雪天'], fn: sub('活跃天气') },
        { k: '出没地', label: '出没地', auto: 1, select: 1, multi: 1 }, { k: '体型', label: '尺寸', order: ['小', '中', '大', '巨型'] }] },
    '服饰': { band: ['#EDB25E', '#F2C47E'], sub: '套装与单件服饰', list: null, x: ['风格', '细分', '所属套组'],
      icon: 'Tab_Icon_Appearance_005',
      rail: { '套装': 'Tab_Icon_Appearance_013', '连体装': 'Tab_Icon_Appearance_dress', '上装': 'Tab_Icon_Appearance_005', '下装': 'Tab_Icon_Appearance_006', '袜子': 'Tab_Icon_Appearance_008', '鞋子': 'Tab_Icon_Appearance_007', '饰品': 'Tab_Icon_Appearance_010', '头发': 'Tab_Icon_Appearance_003', '眉毛': 'Tab_Icon_Appearance_014', '眼睛': 'Tab_Icon_Appearance_001', '工具': 'Tab_Icon_Appearance_009' },
      sets: { sub: '套装', shape: 'port', img: function (r) { return '服饰套装-' + r.n; } },
      lab: function (r) { return r['细分'] || ''; },
      filters: [{ k: '风格', label: '风格', auto: 1, multi: 1 }, { k: '细分', label: '细分', auto: 1, select: 1 }, { k: '所属套组', label: '套装', auto: 1, select: 1 }, RAR] },
    '植物': { band: ['#B5CF7E', '#C6DB96'], sub: '作物、花与环境植物', list: 'plant', x: ['产地', '果实类型', '类型'],
      icon: 'TabIcon_Plant', rail: { '作物': 'Icon_Common_Tab_New_Cereals', '花': 'Icon_Common_Tab_New_Flower', '环境植物': 'Tab_Icon_Furniture_004_e', '采摘材料': 'Tab_Icon_Cooking_Mushroom' },
      lab: function (r) { return r['果实类型'] || r['类型'] || ''; },
      filters: [{ k: '产地', label: '产地', vals: ['全地区', '禾夏', '塔法', '星屿特产'], fn: sub('产地') }, { k: '果实类型', label: '果实', auto: 1 }, RAR] },
    '杂物': { band: ['#A7CBE6', '#BBD7EC'], sub: '木材、矿产与其他材料', list: null, x: [], icon: 'Tab_Icon_Ugc_003_d',
      filters: [RAR] }
  };

  /* ---------- 勾勾册存储（与 MediaWiki:XbgdCollect.js 相同的键与格式） ----------
   * localStorage：{ u: 用户名, k: 全部已收集, p: 未保存到账号的改动 { 页面名: true 勾上 / false 取消 } } */
  var OPTION_PREFIX = 'userjs-xbgd-collect-', LOCAL_PREFIX = 'xbgd-collect-', SAVE_DELAY = 800;
  /* 保存失败（如接口偶发 500）后自动重试的等待时间 */
  var RETRY_DELAYS = [2000, 5000, 15000, 30000, 60000];
  var stores = {};
  function userName() { return mw.config.get('wgUserName') || ''; }
  function parseKeys(raw) {
    if (!raw) return null;
    try { var v = JSON.parse(raw);
      if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; });
      if (v && Array.isArray(v.k)) return v.k.filter(function (x) { return typeof x === 'string'; });
    } catch (e) {}
    return null;
  }
  function readLocal(name) {
    var raw = null;
    try { raw = localStorage.getItem(LOCAL_PREFIX + name); } catch (e) {}
    if (!raw) return null;
    try {
      var v = JSON.parse(raw);
      if (v && Array.isArray(v.k)) {
        var p = {};
        if (v.p && typeof v.p === 'object') Object.keys(v.p).forEach(function (k) { p[k] = !!v.p[k]; });
        return { u: typeof v.u === 'string' ? v.u : '', k: parseKeys(raw) || [], p: p };
      }
    } catch (e) {}
    return null;
  }
  function storeLocal(name, data) {
    try {
      var out = { u: data.u, k: data.k };
      if (data.p && Object.keys(data.p).length) out.p = data.p;
      localStorage.setItem(LOCAL_PREFIX + name, JSON.stringify(out));
    } catch (e) {}
  }
  function copyOps(o) { var out = {}; Object.keys(o || {}).forEach(function (k) { out[k] = o[k]; }); return out; }
  function applyOps(set, ops) { Object.keys(ops).forEach(function (k) { if (ops[k]) set.add(k); else set.delete(k); }); return set; }
  function sortedKeys(set) { return Array.from(set).sort(); }
  function hasOps(ops) { return Object.keys(ops).length > 0; }
  var apiReady = null;
  function withApi(fn) {
    if (!apiReady) apiReady = mw.loader.using(['mediawiki.api', 'mediawiki.user', 'user.options']);
    return apiReady.then(fn);
  }
  function fetchRemote(name) {
    return withApi(function () {
      return new mw.Api().get({ action: 'query', meta: 'userinfo', uiprop: 'options', formatversion: 2 }).then(function (d) {
        var opts = (d && d.query && d.query.userinfo && d.query.userinfo.options) || {};
        return new Set(parseKeys(opts[OPTION_PREFIX + name]) || []);
      });
    });
  }

  /* 一个列表一份记录，同页的收藏页实例共用 */
  function Store(name) {
    var user = userName(), local = readLocal(name), remote = new Set(), ops = {};
    this.needsMigrateCheck = false;
    if (user) {
      var optsReady = !!(mw.user && mw.user.options && mw.loader && mw.loader.getState('user.options') === 'ready');
      var keys = optsReady ? parseKeys(mw.user.options.get(OPTION_PREFIX + name)) : null;
      if (keys) {
        remote = new Set(keys);
        if (local && local.u === user) ops = copyOps(local.p);
        else if (local && local.u === '' && local.k.length) local.k.forEach(function (k) { ops[k] = true; });
      } else if (optsReady) {
        if (local && local.u === user) {
          ops = copyOps(local.p);
          local.k.forEach(function (k) { if (!(k in ops)) ops[k] = true; });
        } else if (local && local.u === '' && local.k.length) {
          local.k.forEach(function (k) { ops[k] = true; });
        }
      } else {
        /* user.options 尚未加载：先用 localStorage 显示，等异步 sync 读取账号记录后再决定是否迁移 */
        if (local && local.u === user) {
          remote = new Set(local.k);
          ops = copyOps(local.p);
          this.needsMigrateCheck = !!local.k.length;
        } else if (local && local.u === '' && local.k.length) {
          local.k.forEach(function (k) { ops[k] = true; });
        }
      }
    } else if (local && local.u === '') {
      remote = new Set(local.k);
    }
    this.name = name;
    this.remote = remote; /* 最近一次读到的账号记录（未登录时为 localStorage 记录） */
    this.ops = ops;       /* 尚未保存的改动 */
    this.cs = applyOps(new Set(remote), ops);
    this.views = [];
    this.timer = null; this.busy = false; this.again = false; this.syncing = false;
    this.state = user ? (hasOps(ops) ? 'saving' : 'saved') : 'local';
    if (user) {
      if (hasOps(ops)) this.writeLocal();
      this.sync();
    }
  }
  function getStore(name) { return stores[name] || (stores[name] = new Store(name)); }
  var S = Store.prototype;
  S.recompute = function () { this.cs = applyOps(new Set(this.remote), this.ops); };
  S.notify = function () { this.views.forEach(function (v) { v.onStore(); }); };
  S.setState = function (state) { this.state = state; this.views.forEach(function (v) { v.paintStore(); }); };
  /* 记下改动（不立即保存） */
  S.set = function (k, on) {
    if (this.cs.has(k) === on) return;
    this.ops[k] = on;
    if (on) this.cs.add(k); else this.cs.delete(k);
  };
  /* 已登录：把本页未保存的改动并入 localStorage 里已有的（其他标签页的改动保留，本页的优先） */
  S.writeLocal = function () {
    var user = userName(), local = readLocal(this.name), ops = this.ops;
    var p = local && local.u === user ? local.p : {};
    Object.keys(ops).forEach(function (k) { p[k] = ops[k]; });
    storeLocal(this.name, { u: user, k: sortedKeys(this.cs), p: p });
  };
  /* 已登录：账号已保存 sent 中的改动后，从 localStorage 移除仍与之相同的那些 */
  S.ackLocal = function (sent) {
    var user = userName(), local = readLocal(this.name), ops = this.ops;
    var p = local && local.u === user ? local.p : {};
    Object.keys(sent).forEach(function (k) { if (p[k] === sent[k]) delete p[k]; });
    Object.keys(ops).forEach(function (k) { p[k] = ops[k]; });
    storeLocal(this.name, { u: user, k: sortedKeys(this.cs), p: p });
  };
  S.commit = function () {
    var self = this;
    if (!userName()) {
      /* 未登录：以 localStorage 里的最新记录为底（其他标签页可能改过），并入本页改动 */
      var local = readLocal(this.name);
      this.remote = applyOps(local && local.u === '' ? new Set(local.k) : new Set(), this.ops);
      this.ops = {};
      storeLocal(this.name, { u: '', k: sortedKeys(this.remote) });
      this.recompute();
      this.setState('local');
      this.notify();
      return;
    }
    this.writeLocal();
    this.fails = 0;
    this.setState('saving');
    clearTimeout(this.timer);
    this.timer = setTimeout(function () { self.save(); }, SAVE_DELAY);
  };
  /* 读取账号最新记录 → 并入改动 → 保存；同一列表同时只有一个保存请求 */
  S.save = function () {
    var self = this, name = this.name;
    clearTimeout(this.timer);
    this.timer = null;
    if (this.busy) { this.again = true; return; }
    var sent = copyOps(this.ops);
    if (!hasOps(sent)) { this.setState('saved'); return; }
    this.busy = true;
    this.again = false;
    var merged = null;
    fetchRemote(name).then(function (remote) {
      merged = applyOps(remote, sent);
      return new mw.Api().saveOption(OPTION_PREFIX + name, JSON.stringify(sortedKeys(merged)));
    }).then(function () {
      self.busy = false;
      self.fails = 0;
      self.remote = merged;
      mw.user.options.set(OPTION_PREFIX + name, JSON.stringify(sortedKeys(merged)));
      Object.keys(sent).forEach(function (k) { if (self.ops[k] === sent[k]) delete self.ops[k]; });
      self.recompute();
      self.ackLocal(sent);
      self.notify();
      if (self.again || hasOps(self.ops)) {
        if (!self.timer) self.save();
      } else {
        self.setState('saved');
      }
    }, function () {
      self.busy = false;
      /* 改动仍保留在 ops 与 localStorage：按 RETRY_DELAYS 自动重试；用完后等再勾选、切回页面或下次打开页面时重试 */
      var wait = self.again ? SAVE_DELAY : RETRY_DELAYS[self.fails || 0];
      if (!self.again) self.fails = (self.fails || 0) + 1;
      self.again = false;
      self.setState(wait ? 'retry' : 'error');
      if (wait) self.timer = setTimeout(function () { self.save(); }, wait);
    });
  };
  /* 重新读取账号记录（不保存）；有未保存改动时直接保存，保存本身会读取最新记录 */
  S.sync = function () {
    var self = this;
    if (!userName() || this.busy || this.syncing) return;
    if (hasOps(this.ops)) { if (!this.timer) { this.fails = 0; this.save(); } return; }
    this.syncing = true;
    fetchRemote(this.name).then(function (remote) {
      self.syncing = false;
      var migrate = self.needsMigrateCheck;
      self.needsMigrateCheck = false;
      if (migrate && !remote.size) {
        var loc = readLocal(self.name);
        if (loc && loc.u === userName() && loc.k.length) {
          loc.k.forEach(function (k) { if (!(k in self.ops)) self.ops[k] = true; });
          self.remote = remote;
          self.recompute();
          self.writeLocal();
          self.notify();
          if (!self.busy && !self.timer) self.save();
          return;
        }
      }
      if (self.busy || hasOps(self.ops)) return;
      self.remote = remote;
      mw.user.options.set(OPTION_PREFIX + self.name, JSON.stringify(sortedKeys(remote)));
      self.recompute();
      storeLocal(self.name, { u: userName(), k: sortedKeys(self.cs), p: (readLocal(self.name) || {}).p || {} });
      self.notify();
    }, function () { self.syncing = false; });
  };
  /* 未登录：其他标签页改了 localStorage */
  S.reloadLocal = function () {
    var local = readLocal(this.name);
    this.remote = local && local.u === '' ? new Set(local.k) : new Set();
    this.ops = {};
    this.recompute();
    this.notify();
  };
  /* 离开页面：还有改动没保存时，用 sendBeacon 按最近读到的账号记录发出一次保存。
     改动已暂存在 localStorage，即使这次没送达，下次打开页面也会先读取最新记录再补存 */
  S.flush = function (token, url) {
    if (!hasOps(this.ops)) return;
    clearTimeout(this.timer);
    this.timer = null;
    var body = new URLSearchParams();
    body.append('action', 'options');
    body.append('format', 'json');
    body.append('optionname', OPTION_PREFIX + this.name);
    body.append('optionvalue', JSON.stringify(sortedKeys(applyOps(new Set(this.remote), this.ops))));
    body.append('token', token);
    try { navigator.sendBeacon(url, body); } catch (e) {}
  };
  function syncAll() { Object.keys(stores).forEach(function (n) { stores[n].sync(); }); }
  window.addEventListener('pagehide', function () {
    if (!userName()) return;
    var token = mw.user.tokens && mw.user.tokens.get('csrfToken');
    if (!token || token === '+\\' || !navigator.sendBeacon || !window.URLSearchParams) return;
    var url = mw.config.get('wgScriptPath') + '/api.php';
    Object.keys(stores).forEach(function (n) { stores[n].flush(token, url); });
  });
  /* 从后退缓存恢复、切回标签页时重新读取账号记录 */
  window.addEventListener('pageshow', function (e) { if (e.persisted) syncAll(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncAll(); });
  /* 其他标签页（含筛选页）改动了同一列表 */
  var storageTimer = null;
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key.indexOf(LOCAL_PREFIX) !== 0) return;
    var s = stores[e.key.slice(LOCAL_PREFIX.length)];
    if (!s) return;
    if (!userName()) { s.reloadLocal(); return; }
    clearTimeout(storageTimer);
    storageTimer = setTimeout(syncAll, 1500);
  });

  var EMPTY = new Set();
  function Codex(root) {
    var page = root.getAttribute('data-page'), c = CFG[page];
    this.root = root; this.page = page; this.c = c;
    this.st = { sub: null, q: '', f: {}, sort: '编号', fold: {}, view: 'all' };
    this.all = parseRows(root, c);
    if (c.sets) {
      var cnt = {};
      this.all.forEach(function (r) { if (r.s !== c.sets.sub && r['所属套组']) split(r['所属套组']).forEach(function (s) { cnt[s] = (cnt[s] || 0) + 1; }); });
      this.all.forEach(function (r) { if (r.s === c.sets.sub) r.cnt = cnt[r.n] || 0; });
    }
    this.sto = c.list ? getStore(c.list) : null;
    if (this.sto) this.sto.views.push(this);
    this.app = document.createElement('div');
    this.app.className = 'xbgd-cx-app';
    this.app.style.setProperty('--band', c.band[0]);
    this.app.style.setProperty('--band2', c.band[1]);
    root.appendChild(this.app);
    var loading = root.querySelector('.xbgd-cx-loading');
    if (loading) loading.remove();
    this.bind();
    this.render();
  }

  function parseRows(root, c) {
    var out = [];
    Array.prototype.forEach.call(root.querySelectorAll('.xbgd-cx-data [data-p]'), function (el) {
      var r = { p: el.getAttribute('data-p') };
      r.n = el.getAttribute('data-n') || r.p;
      r['稀有度'] = el.getAttribute('data-r') || '';
      r.s = el.getAttribute('data-s') || '';
      var no = parseInt(el.getAttribute('data-no'), 10);
      r['编号'] = isNaN(no) || no >= 999 ? null : no;
      r['分组'] = el.getAttribute('data-g') || '';
      r.hasI = el.hasAttribute('data-i');
      r.i = el.getAttribute('data-i') || '';
      c.x.forEach(function (k, i) { r[k] = el.getAttribute('data-x' + (i + 1)) || ''; });
      out.push(r);
    });
    return out;
  }

  var P = Codex.prototype;

  /* 当前已收集的条目（来自共用的列表记录） */
  Object.defineProperty(P, 'cs', { get: function () { return this.sto ? this.sto.cs : EMPTY; } });
  P.storeText = function () {
    var s = this.sto ? this.sto.state : '';
    return { local: '未登录：记录只保存在当前浏览器，登录后打开页面会并入账号', saving: '保存中…', saved: '记录已保存到账号',
      retry: '保存失败，稍后自动重试…', error: '保存失败，改动已暂存在当前浏览器，再勾选一次、切回本页或下次打开页面时会自动重试' }[s] || '';
  };
  P.paintStore = function () { var el = this.app.querySelector('.cx-store'); if (el) el.textContent = this.storeText(); };
  /* 记录变化（保存完成、重新读取、其他标签页改动）后刷新勾选状态 */
  P.onStore = function () {
    if (this.st.view !== 'all') { this.render(true); return; }
    var cs = this.cs;
    Array.prototype.forEach.call(this.app.querySelectorAll('.ck[data-ck]'), function (el) {
      var on = cs.has(el.getAttribute('data-ck'));
      el.setAttribute('aria-checked', on);
      var a = el.closest('a');
      if (a) a.classList.toggle('is-collected', on);
    });
    this.paintCollect();
  };

  /* ---------- 数据 ---------- */
  P.rowsOf = function () { var s = this.st.sub; return this.c.rail ? this.all.filter(function (r) { return r.s === s; }) : this.all; };
  P.vals = function (f, rows) {
    if (f.vals) return f.vals;
    /* order：按固定顺序只列出当前分页出现的值（陆生生物没有体型，不显示） */
    if (f.order) return f.order.filter(function (v) { return rows.some(function (r) { return r[f.k] === v; }); });
    if (f.rar) return [1, 3, 4, 5, 6].filter(function (v) { return rows.some(function (r) { return +r['稀有度'] === v; }); }).map(String);
    var c = {};
    rows.forEach(function (r) { (f.multi ? split(r[f.k]) : [r[f.k]]).forEach(function (v) { if (v) c[v] = (c[v] || 0) + 1; }); });
    return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; });
  };
  function match(r, f, v) {
    if (f.fn) return f.fn(r, v);
    if (f.rar) return String(r['稀有度']) === v;
    if (f.multi) return split(r[f.k]).indexOf(v) >= 0;
    return (r[f.k] || '') === v;
  }
  P.applied = function (rows, noView) {
    var c = this.c, fs = this.st.f, v = this.st.view, cs = this.cs;
    /* 空格分隔的关键词需同时命中；纯数字（可带 # 或前导 0）也精确匹配编号 */
    var words = this.st.q.toLowerCase().split(/\s+/).filter(Boolean).map(function (w) {
      var m = /^#?(\d+)$/.exec(w);
      return { t: w, no: m ? parseInt(m[1], 10) : -1 };
    });
    return rows.filter(function (r) {
      var n = r.n.toLowerCase();
      if (!words.every(function (w) { return n.indexOf(w.t) >= 0 || r['编号'] === w.no; })) return false;
      if (!noView && v !== 'all' && cs.has(r.p) !== (v === 'done')) return false;
      return c.filters.every(function (f) { var sel = fs[f.label]; return !sel || !sel.length || sel.some(function (x) { return match(r, f, x); }); });
    });
  };
  function rarD(a, b) { return (+b['稀有度'] || 0) - (+a['稀有度'] || 0); }
  function noOr(r) { return r['编号'] === null ? 1e9 : r['编号']; }
  P.sorted = function (rows) {
    if (this.st.sort === '稀有度') return rows.slice().sort(function (a, b) { return rarD(a, b) || noOr(a) - noOr(b); });
    /* 有游戏编号的按编号；没有编号的排在后面，按稀有度从高到低 */
    return rows.slice().sort(function (a, b) {
      var x = a['编号'], y = b['编号'];
      if (x !== null && y !== null) return x - y;
      if (x !== null) return -1;
      if (y !== null) return 1;
      return rarD(a, b);
    });
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); };

  /* ---------- 渲染 ---------- */
  P.ck = function (r) {
    if (!this.c.list) return '';
    return '<span class="ck" data-ck="' + esc(r.p) + '" role="checkbox" tabindex="0" aria-checked="' + this.cs.has(r.p) + '" title="勾选为已收集"></span>';
  };
  P.imgTag = function (r, fallbackName, idx) {
    var src = itemImgUrl(r, fallbackName);
    if (!src) return '<span class="img missing"></span>';
    if (r.hasI) {
      var extra = idx < 12 ? (idx < 4 ? ' fetchpriority="high"' : '') : ' loading="lazy"';
      return '<img class="img" src="' + esc(src) + '"' + extra + ' decoding="async" alt="">';
    }
    return '<img class="img" data-src="' + esc(src) + '" alt="">';
  };
  P.tile = function (r, idx) {
    var c = this.c;
    var lab = c.stars ? '<span class="stars">' + new Array(c.stars(r) + 1).join('✦') + '</span>' : (c.lab ? esc(c.lab(r)) : '');
    return '<a class="tile r' + (r['稀有度'] || 1) + (this.cs.has(r.p) ? ' is-collected' : '') + '" href="' + esc(pageUrl(r.p)) + '" title="' + esc(r.n) + '">' + this.ck(r) +
      '<span class="plate">' + this.imgTag(r, r.p, idx) + '</span><span class="lab">' + lab + '</span><span class="nm">' + esc(r.n) + '</span></a>';
  };
  P.setCard = function (r, idx) {
    var c = this.c, cnt = '<span class="cnt">' + r.cnt + ' 件</span>';
    return '<a class="set r' + (r['稀有度'] || 3) + (this.cs.has(r.p) ? ' is-collected' : '') + '" href="' + esc(pageUrl(r.p)) + '">' + this.ck(r) +
      '<span class="pic">' + this.imgTag(r, c.sets.img(r), idx) + (c.sets.shape === 'land' ? cnt : '') + '</span>' +
      (c.sets.shape === 'port' ? cnt : '') + '<span class="nm">' + esc(r.n) + (c.sets.shape === 'land' ? '<small>' + (RN[r['稀有度']] || '') + '</small>' : '') + '</span></a>';
  };
  P.railText = function (k) { var cs = this.cs, rs = this.all.filter(function (r) { return r.s === k; }); if (!this.c.list) return String(rs.length); return rs.filter(function (r) { return cs.has(r.p); }).length + '/' + rs.length; };
  P.railDone = function (k) { var cs = this.cs, rs = this.all.filter(function (r) { return r.s === k; }); return this.c.list && rs.length && rs.every(function (r) { return cs.has(r.p); }); };
  P.collectHTML = function () {
    var base = this.rowsOf(), cs = this.cs, done = base.filter(function (r) { return cs.has(r.p); }).length, n = base.length, pct = n ? Math.floor(done * 100 / n) : 0;
    var shown = this.applied(base, true), sd = shown.filter(function (r) { return cs.has(r.p); }).length, filtered = shown.length !== n, v = this.st.view;
    return '<span class="t">勾勾册</span><span class="num">已收集 <b>' + done + '</b> / ' + n + '（' + pct + '%），还差 ' + (n - done) + ' 个' +
      (filtered ? '；筛选结果 ' + shown.length + ' 个，已收集 ' + sd + ' 个' : '') + '</span><span class="bar"><i style="width:' + pct + '%"></i></span>' +
      '<span class="btns">' + [['all', '全部'], ['todo', '未收集'], ['done', '已收集']].map(function (a) { return '<button type="button" class="chip' + (v === a[0] ? ' on' : '') + '" data-view="' + a[0] + '">' + a[1] + '</button>'; }).join('') +
      '<span class="sep"></span><button type="button" class="chip" data-act="check">勾选' + (filtered ? '筛选结果' : '本页全部') + '</button><button type="button" class="chip" data-act="uncheck">取消' + (filtered ? '筛选结果' : '本页全部') + '</button>' +
      '<button type="button" class="chip danger" data-act="clear">清空' + this.page + '记录</button></span><span class="cx-store">' + esc(this.storeText()) + '</span>';
  };
  P.paintCollect = function () {
    var self = this, el = this.app.querySelector('.cx-collect');
    if (el) el.innerHTML = this.collectHTML();
    Array.prototype.forEach.call(this.app.querySelectorAll('.cx-rail em[data-rail]'), function (e) {
      var k = e.getAttribute('data-rail'); e.textContent = self.railText(k); e.classList.toggle('done', !!self.railDone(k));
    });
  };

  P.render = function (searchOnly) {
    var self = this, c = this.c, st = this.st;
    if (c.rail && !st.sub) st.sub = Object.keys(c.rail)[0];
    var sub = st.sub, base = this.rowsOf(), rows = this.sorted(this.applied(base));
    var hasNo = base.some(function (r) { return r['编号'] !== null; });
    var isSet = c.sets && sub === c.sets.sub, fs = st.f;
    // 头部与页签栏只建一次，切换分类/筛选时仅更新计数、高亮与 .cx-body。
    if (!this.app.querySelector('.cx-head')) {
      this.app.innerHTML = '<div class="cx-head"><div class="cx-logo"><img src="' + esc(fileUrl(c.icon)) + '" alt=""></div><div><div class="cx-title">' + this.page +
        '<small></small></div><div class="cx-sub">' + c.sub + '</div></div>' +
        '<label class="cx-search"><input class="cx-q" placeholder="' + (hasNo ? '搜索名称或编号' : '搜索名称') + '" value="' + esc(st.q) + '"><span>⌕</span></label></div>' +
        '<div class="cx-body">' + (c.rail ? '<div class="cx-rail" role="tablist">' + Object.keys(c.rail).map(function (k) {
          return '<button type="button" role="tab" data-sub="' + k + '"><i><img src="' + esc(fileUrl(c.rail[k])) + '" alt=""></i>' + k +
            '<em data-rail="' + k + '"></em></button>';
        }).join('') + '</div>' : '') + '<div class="cx-inner"></div></div>';
      this.bodyEl = this.app.querySelector('.cx-inner');
      this.countEl = this.app.querySelector('.cx-title small');
      this.qEl = this.app.querySelector('.cx-q');
    }
    this.countEl.textContent = (c.rail ? sub + ' · ' : '') + base.length;
    if (!searchOnly && this.qEl) {
      var ph = hasNo ? '搜索名称或编号' : '搜索名称';
      if (this.qEl.placeholder !== ph) this.qEl.placeholder = ph;
      if (this.qEl.value !== st.q) this.qEl.value = st.q;
    }
    if (c.rail) {
      Array.prototype.forEach.call(this.app.querySelectorAll('.cx-rail button[data-sub]'), function (b) {
        var k = b.getAttribute('data-sub');
        b.classList.toggle('on', k === sub);
        var em = b.querySelector('em[data-rail]');
        if (em) {
          em.textContent = self.railText(k);
          em.classList.toggle('done', !!self.railDone(k));
        }
      });
    }
    var h = '';
    var flist = isSet ? c.filters.filter(function (f) { return f.rar; }) : c.filters;
    h += '<div class="cx-filters">' + flist.map(function (f) {
      var vs = self.vals(f, base);
      if (!vs.length || (vs.length < 2 && !f.vals && !f.rar)) return '';
      var sel = fs[f.label] || [];
      if (f.select) return '<div class="cx-fg"><b>' + f.label + '</b><select class="chip' + (sel.length ? ' on' : '') + '" data-sel="' + f.label + '"><option value="">全部</option>' +
        vs.map(function (v) { return '<option' + (sel[0] === v ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></div>';
      return '<div class="cx-fg"><b>' + f.label + '</b>' + vs.slice(0, 10).map(function (v) {
        return '<button type="button" class="chip' + (f.rar ? ' r' + v : '') + (sel.indexOf(v) >= 0 ? ' on' : '') + '" data-f="' + f.label + '" data-v="' + esc(v) + '">' + (f.rar ? RN[v] : esc(v)) + '</button>';
      }).join('') + '</div>';
    }).join('') + (hasNo ? '<span class="cx-sortsw">' + ['编号', '稀有度'].map(function (k) { return '<button type="button" class="' + (st.sort === k ? 'on' : '') + '" data-sort="' + k + '">' + k + '</button>'; }).join('') + '</span>' : '') +
      '<span class="cx-count"' + (hasNo ? '' : ' style="margin-left:auto"') + '>显示 ' + rows.length + ' / ' + base.length +
      (Object.keys(fs).some(function (k) { return fs[k].length; }) || st.q ? ' · <button type="button" class="cx-reset">清除筛选</button>' : '') + '</span></div>';
    if (c.list) h += '<div class="cx-collect">' + this.collectHTML() + '</div>';
    var imgIdx = 0;
    if (!rows.length) h += '<div class="cx-empty">没有符合条件的条目</div>';
    else if (isSet) h += '<div class="cx-sets ' + c.sets.shape + '">' + rows.map(function (r) { return self.setCard(r, imgIdx++); }).join('') + '</div>';
    else if (c.group) {
      var g = {}, order = [];
      rows.forEach(function (r) { var k = r[c.group] || '其他'; if (!g[k]) { g[k] = []; order.push(k); } g[k].push(r); });
      if (st.sort === '编号') {
        var gk = function (k) { return GROUP_ORDER[k] || [1, 9e9]; };
        order.sort(function (x, y) { return gk(x)[0] - gk(y)[0] || gk(x)[1] - gk(y)[1]; });
      }
      order.forEach(function (k) {
        var rs = g[k], tot = base.filter(function (r) { return (r[c.group] || '其他') === k; }).length, key = sub + '/' + k;
        h += '<section class="cx-sec' + (st.fold[key] ? ' fold' : '') + '" data-key="' + esc(key) + '"><div class="cx-sec-h" role="button" tabindex="0"><span class="dot"></span><b class="cx-h3' +
          (k.indexOf('沐雪') >= 0 ? ' snow' : '') + '">' + esc(k) + '<small>' + rs.length + (rs.length !== tot ? ' / ' + tot : '') + '</small></b><span class="rule"></span>' +
          (c.tags && c.tags[k] ? '<span class="tags">' + c.tags[k].map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span>' : '') +
          '</div><div class="cx-grid">' + rs.map(function (r) { return self.tile(r, imgIdx++); }).join('') + '</div></section>';
      });
    } else h += '<div class="cx-grid">' + rows.map(function (r) { return self.tile(r, imgIdx++); }).join('') + '</div>';
    this.bodyEl.innerHTML = h;
    if (this.bodyEl.querySelector('img[data-src]')) queueImgs(this.bodyEl);
  };

  P.bind = function () {
    var self = this, app = this.app, st = this.st;
    app.addEventListener('error', function (e) {
      if (e.target && e.target.tagName === 'IMG') e.target.classList.add('missing');
    }, true);
    function toggleCk(ckb) {
      var k = ckb.getAttribute('data-ck'), on = !self.cs.has(k);
      self.sto.set(k, on);
      self.sto.commit();
      if (st.view !== 'all') { self.render(); return; }
      ckb.closest('a').classList.toggle('is-collected', on);
      ckb.setAttribute('aria-checked', on);
      self.paintCollect();
    }
    app.addEventListener('click', function (e) {
      var ckb = e.target.closest('.ck');
      if (ckb) { e.preventDefault(); e.stopPropagation(); toggleCk(ckb); return; }
      var t = e.target.closest('button,.cx-sec-h');
      if (!t) return;
      var d = t.dataset;
      if (d.view) { st.view = d.view; self.render(); }
      else if (d.sort) { st.sort = d.sort; self.render(); }
      else if (d.act) {
        var shown = self.applied(self.rowsOf(), true);
        if (d.act === 'clear') {
          if (!window.confirm('确定清空' + self.page + '的勾勾册记录？同名勾勾册（含筛选页）的记录也会一起清空。')) return;
          sortedKeys(self.cs).forEach(function (k) { self.sto.set(k, false); });
        } else shown.forEach(function (r) { self.sto.set(r.p, d.act === 'check'); });
        self.sto.commit(); self.render();
      }
      else if (d.sub) { st.sub = d.sub; st.f = {}; self.render(); }
      else if (d.f) { var a = st.f[d.f] = st.f[d.f] || [], i = a.indexOf(d.v); if (i < 0) a.push(d.v); else a.splice(i, 1); self.render(); }
      else if (t.classList.contains('cx-reset')) { st.f = {}; st.q = ''; self.render(); }
      else if (t.classList.contains('cx-sec-h')) { var s = t.parentElement; s.classList.toggle('fold'); st.fold[s.getAttribute('data-key')] = s.classList.contains('fold'); }
    });
    app.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var ckb = e.target.closest('.ck');
      if (ckb) { e.preventDefault(); toggleCk(ckb); return; }
      var hd = e.target.closest('.cx-sec-h');
      if (hd) { e.preventDefault(); hd.click(); }
    });
    app.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-sel');
      if (k) { st.f[k] = e.target.value ? [e.target.value] : []; self.render(); }
    });
    function search(e) {
      if (!e.target.classList.contains('cx-q') || e.isComposing) return;
      var value = e.target.value.trim();
      if (value === st.q) return;
      st.q = value;
      self.render(true);
    }
    app.addEventListener('compositionend', search);
    app.addEventListener('input', search);
  };

  /* 图片按可见顺序限速加载 */
  var Q = [], busy = 0, io = null;
  function pump() {
    while (busy < 6 && Q.length) {
      var i = Q.shift();
      if (!i.isConnected || !i.getAttribute('data-src')) continue;
      busy++;
      (function (img) {
        var done = function () { busy--; setTimeout(pump, 60); };
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', function () { done(); img.classList.add('missing'); }, { once: true });
        img.src = img.getAttribute('data-src');
        img.removeAttribute('data-src');
      })(i);
    }
  }
  function queueImgs(root) {
    if (!io) io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); Q.push(e.target); pump(); } }); }, { rootMargin: '300px' });
    Array.prototype.forEach.call(root.querySelectorAll('img[data-src]'), function (i) { io.observe(i); });
  }

  /* ---------- 菜品详情页打勾（REQ-004）：作为轻量视图挂到同一个 Store 上 ----------
   * 与收藏页、筛选页共用 food 记录与合并保存 / 重试 / 跨标签页同步逻辑。 */
  function DetailCollect(root) {
    var name = root.getAttribute('data-collect-list'), key = root.getAttribute('data-collect-key');
    if (!name || !key) return;
    this.root = root; this.key = key;
    this.sto = getStore(name);
    this.btn = document.createElement('button');
    this.btn.type = 'button';
    this.btn.className = 'xbgd-it-collect';
    this.btn.setAttribute('role', 'checkbox');
    root.appendChild(this.btn);
    this.sto.views.push(this);
    var self = this;
    this.btn.addEventListener('click', function () {
      var on = !self.sto.cs.has(self.key);
      self.sto.set(self.key, on);
      self.sto.commit();
      self.paint();
    });
    this.paint();
  }
  DetailCollect.prototype.paint = function () {
    var on = this.sto.cs.has(this.key);
    this.btn.setAttribute('aria-checked', on ? 'true' : 'false');
    this.btn.title = on ? '已收集，点击取消（与菜肴图鉴、食物筛选联动）' : '标记为已收集（与菜肴图鉴、食物筛选联动）';
    this.btn.innerHTML = '<span class="xbgd-it-collect-ck" aria-hidden="true">' + (on ? '✓' : '') + '</span>勾勾册<span class="xbgd-it-collect-state">' + (on ? '已收集' : '未收集') + '</span>';
  };
  DetailCollect.prototype.onStore = function () { this.paint(); };
  DetailCollect.prototype.paintStore = function () {};

  function init($content) {
    var scope = ($content && $content[0] ? $content[0] : document);
    var roots = scope.querySelectorAll('.xbgd-cx[data-page]');
    Array.prototype.forEach.call(roots, function (root) {
      if (root.getAttribute('data-cx-bound') === '1' || !CFG[root.getAttribute('data-page')]) return;
      root.setAttribute('data-cx-bound', '1');
      new Codex(root);
    });
    Array.prototype.forEach.call(scope.querySelectorAll('.xbgd-dish-collect[data-collect-list]'), function (root) {
      if (root.getAttribute('data-collect-bound') === '1') return;
      root.setAttribute('data-collect-bound', '1');
      new DetailCollect(root);
    });
  }
  function start() {
    mw.hook('wikipage.content').add(init);
    init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
