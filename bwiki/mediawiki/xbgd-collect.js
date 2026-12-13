/*
 * 星布谷地 WIKI · 勾勾册（收集记录）
 * 配合 [[模板:勾勾册]] 使用，由模板里的 {{ResourceLoader|MediaWiki:XbgdCollect.js}} 按需加载。
 *
 * 页面约定：
 * - 统计面板：<div class="xbgd-collect" data-collectlist="列表名">（模板:勾勾册 输出）
 * - 表格行：<tr class="xbgd-collect-row" data-collectlist="列表名" data-collect="页面名">，
 *   勾选框插入该行的 td.xbgd-collect-cell（没有时插入第一格）
 *
 * 与 [[MediaWiki:XbgdFilter.js]] 同页时，统计、批量勾选与视图切换都按筛选结果（含所有分页）计算；
 * 没有筛选脚本时退回按页面上可见的行计算。
 *
 * 存储：
 * - 已登录：写入账号的用户选项 userjs-xbgd-collect-列表名（Wiki 数据，换设备登录也在）
 * - 未登录：只写入当前浏览器 localStorage（xbgd-collect-列表名）
 * - 未登录时的记录在登录后第一次打开页面会并入账号
 */
(function () {
  'use strict';

  /* 同一页面多次加载时只初始化一次；后插入的内容由 wikipage.content 钩子处理 */
  if (window.XbgdCollect) return;

  var OPTION_PREFIX = 'userjs-xbgd-collect-';
  var LOCAL_PREFIX = 'xbgd-collect-';
  var lists = {};
  var engine = null; /* MediaWiki:XbgdFilter.js 的接口，经 mw.hook('xbgd.filter.update') 取得 */

  function userName() {
    return mw.config.get('wgUserName') || '';
  }

  function parseKeys(raw) {
    if (!raw) return null;
    try {
      var v = JSON.parse(raw);
      if (Array.isArray(v)) return v.filter(function (x) { return typeof x === 'string'; });
      if (v && Array.isArray(v.k)) return v.k.filter(function (x) { return typeof x === 'string'; });
    } catch (e) {}
    return null;
  }

  function readLocal(name) {
    var raw = null;
    try { raw = window.localStorage.getItem(LOCAL_PREFIX + name); } catch (e) {}
    if (!raw) return null;
    try {
      var v = JSON.parse(raw);
      if (v && Array.isArray(v.k)) return { u: typeof v.u === 'string' ? v.u : '', k: parseKeys(raw) || [] };
    } catch (e) {}
    return null;
  }

  function writeLocal(list) {
    try {
      window.localStorage.setItem(LOCAL_PREFIX + list.name, JSON.stringify({ u: userName(), k: keysOf(list) }));
    } catch (e) {}
  }

  function keysOf(list) {
    return Object.keys(list.set).sort();
  }

  function getList(name) {
    if (lists[name]) return lists[name];
    var user = userName();
    var local = readLocal(name);
    var keys = [];
    var migrate = false;
    if (user) {
      var remote = parseKeys(mw.user.options.get(OPTION_PREFIX + name));
      keys = remote || (local && local.u === user ? local.k : []);
      /* 未登录时勾过的记录：并入账号一次 */
      if (local && local.u === '' && local.k.length) {
        keys = keys.concat(local.k);
        migrate = true;
      }
    } else if (local && local.u === '') {
      keys = local.k;
    }
    var set = {};
    keys.forEach(function (k) { set[k] = true; });
    var list = { name: name, set: set, rows: [], byKey: {}, panels: [], timer: null, state: '', view: 'all' };
    lists[name] = list;
    if (migrate) {
      writeLocal(list);
      scheduleSave(list);
    }
    return list;
  }

  /* ---------- 保存 ---------- */
  function setState(list, state) {
    list.state = state;
    list.panels.forEach(function (p) { paintStore(list, p); });
  }

  function scheduleSave(list) {
    writeLocal(list);
    if (!userName()) {
      setState(list, 'local');
      return;
    }
    setState(list, 'saving');
    clearTimeout(list.timer);
    list.timer = setTimeout(function () { saveRemote(list); }, 800);
  }

  function saveRemote(list) {
    list.timer = null;
    var raw = JSON.stringify(keysOf(list));
    mw.user.options.set(OPTION_PREFIX + list.name, raw);
    new mw.Api().saveOption(OPTION_PREFIX + list.name, raw).then(function () {
      if (!list.timer) setState(list, 'saved');
    }, function () {
      setState(list, 'error');
    });
  }

  function flushAll() {
    Object.keys(lists).forEach(function (name) {
      var list = lists[name];
      if (list.timer) {
        clearTimeout(list.timer);
        saveRemote(list);
      }
    });
  }

  /* ---------- 行 ---------- */
  function bindRow(row) {
    if (row.getAttribute('data-collect-bound') === '1') return;
    var name = row.getAttribute('data-collectlist');
    var key = row.getAttribute('data-collect');
    if (!name || !key) return;
    var cell = row.querySelector('td.xbgd-collect-cell') || row.querySelector('td');
    if (!cell) return;
    row.setAttribute('data-collect-bound', '1');
    var list = getList(name);
    var box = document.createElement('span');
    box.className = 'xbgd-collect-box';
    box.setAttribute('role', 'checkbox');
    box.setAttribute('tabindex', '0');
    box.setAttribute('data-collect', key);
    box.setAttribute('data-collectlist', name);
    cell.insertBefore(box, cell.firstChild);
    var item = { row: row, key: key, box: box };
    list.rows.push(item);
    (list.byKey[key] = list.byKey[key] || []).push(item);
    paintItem(list, item);
  }

  function paintItem(list, item) {
    var on = !!list.set[item.key];
    item.row.classList.toggle('is-collected', on);
    item.box.setAttribute('aria-checked', on ? 'true' : 'false');
    item.box.title = on ? '已收集，点击取消' : '未收集，点击标记为已收集';
  }

  function setKey(list, key, on) {
    if (on) list.set[key] = true;
    else delete list.set[key];
    (list.byKey[key] || []).forEach(function (item) { paintItem(list, item); });
  }

  function toggle(box) {
    var list = lists[box.getAttribute('data-collectlist')];
    if (!list) return;
    var key = box.getAttribute('data-collect');
    setKey(list, key, !list.set[key]);
    scheduleSave(list);
    afterChange(list);
  }

  /* 勾选变化后：视图不是「全部」时重新筛选（行会移出当前视图），否则只刷新统计 */
  function afterChange(list) {
    if (engine && list.view !== 'all') engine.refresh();
    else refreshPanels(list);
  }

  /* 本列表的行中，满足筛选条件的（rows 为表格行元素）；没有筛选脚本时取页面上可见的行 */
  function itemsOf(list, trs) {
    if (!trs) return list.rows.filter(function (item) { return item.row.offsetParent !== null; });
    var out = [];
    trs.forEach(function (tr) {
      if (tr.getAttribute('data-collectlist') !== list.name) return;
      (list.byKey[tr.getAttribute('data-collect')] || []).forEach(function (item) {
        if (item.row === tr) out.push(item);
      });
    });
    return out;
  }

  /* ---------- 面板 ---------- */
  function bindPanel(panel) {
    if (panel.getAttribute('data-collect-bound') === '1') return;
    var name = panel.getAttribute('data-collectlist');
    if (!name) return;
    panel.setAttribute('data-collect-bound', '1');
    var list = getList(name);
    list.panels.push(panel);
    Array.prototype.forEach.call(panel.querySelectorAll('.xbgd-collect-btn'), function (b) {
      b.setAttribute('role', 'button');
      b.setAttribute('tabindex', '0');
    });
    panel.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.xbgd-collect-btn') : null;
      if (b) onPanelButton(list, panel, b);
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var b = e.target.closest ? e.target.closest('.xbgd-collect-btn') : null;
      if (!b) return;
      e.preventDefault();
      onPanelButton(list, panel, b);
    });
    if (!list.state) list.state = userName() ? 'account' : 'local';
    paintStore(list, panel);
  }

  function setView(list, panel, view) {
    list.view = view;
    if (engine) {
      engine.setPredicate('collect-' + list.name, view === 'all' ? null : function (tr) {
        if (tr.getAttribute('data-collectlist') !== list.name) return true;
        var on = !!list.set[tr.getAttribute('data-collect')];
        return view === 'done' ? on : !on;
      });
    } else {
      var tables = [];
      list.rows.forEach(function (item) {
        var t = item.row.closest('table');
        if (t && tables.indexOf(t) < 0) tables.push(t);
      });
      tables.forEach(function (t) {
        t.classList.remove('xbgd-collect-view-todo', 'xbgd-collect-view-done');
        if (view !== 'all') t.classList.add('xbgd-collect-view-' + view);
      });
    }
    list.panels.forEach(function (p) {
      Array.prototype.forEach.call(p.querySelectorAll('.xbgd-collect-btn[data-view]'), function (b) {
        b.classList.toggle('is-on', b.getAttribute('data-view') === view);
      });
    });
  }

  function onPanelButton(list, panel, b) {
    var view = b.getAttribute('data-view');
    if (view) {
      setView(list, panel, view);
      refreshPanels(list);
      return;
    }
    var act = b.getAttribute('data-act');
    if (act === 'check' || act === 'uncheck') {
      var on = act === 'check';
      var shown = itemsOf(list, engine ? engine.matched() : null);
      var todo = shown.filter(function (item) { return !!list.set[item.key] !== on; });
      if (!todo.length) return;
      var msg = on ? '将筛选结果中的 ' + todo.length + ' 项标记为已收集？' : '将筛选结果中的 ' + todo.length + ' 项改为未收集？';
      if (todo.length > 1 && !window.confirm(msg)) return;
      todo.forEach(function (item) { setKey(list, item.key, on); });
      scheduleSave(list);
      afterChange(list);
    } else if (act === 'clear') {
      var n = keysOf(list).length;
      if (!n || !window.confirm('清空本勾勾册的全部 ' + n + ' 条收集记录？清空后无法恢复。')) return;
      keysOf(list).forEach(function (k) { setKey(list, k, false); });
      scheduleSave(list);
      afterChange(list);
    }
  }

  function text(panel, cls, value) {
    Array.prototype.forEach.call(panel.querySelectorAll('.' + cls), function (n) {
      n.textContent = value;
    });
  }

  function refreshPanels(list) {
    var seen = {};
    var total = 0;
    var done = 0;
    var shownTotal = 0;
    var shownDone = 0;
    list.rows.forEach(function (item) {
      if (seen[item.key]) return;
      seen[item.key] = true;
      total++;
      if (list.set[item.key]) done++;
    });
    /* 「筛选结果」不受「未收集 / 已收集」视图影响 */
    itemsOf(list, engine ? engine.base() : null).forEach(function (item) {
      shownTotal++;
      if (list.set[item.key]) shownDone++;
    });
    var pct = total ? Math.floor(done * 1000 / total) / 10 : 0;
    list.panels.forEach(function (p) {
      text(p, 'xbgd-collect-done', done);
      text(p, 'xbgd-collect-total', total);
      text(p, 'xbgd-collect-rest', total - done);
      text(p, 'xbgd-collect-pct', pct);
      text(p, 'xbgd-collect-shown', shownTotal);
      text(p, 'xbgd-collect-shown-done', shownDone);
      var fill = p.querySelector('.xbgd-collect-fill');
      if (fill) fill.style.width = pct + '%';
    });
  }

  var STORE_TEXT = {
    account: '已登录：记录保存在你的 Wiki 账号中，换设备登录也能看到。',
    local: '未登录：记录只保存在当前浏览器；登录后打开本页会自动并入账号。',
    saving: '正在保存…',
    saved: '已保存到账号。',
    error: '保存到账号失败，记录暂存在当前浏览器，请稍后再勾选一次重试。'
  };

  function paintStore(list, panel) {
    text(panel, 'xbgd-collect-store', STORE_TEXT[list.state] || '');
    panel.classList.toggle('is-error', list.state === 'error');
  }

  /* ---------- 启动 ---------- */
  function scan(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll('.xbgd-collect[data-collectlist]'), bindPanel);
    Array.prototype.forEach.call(root.querySelectorAll('tr.xbgd-collect-row[data-collectlist]'), bindRow);
    Object.keys(lists).forEach(function (name) { refreshPanels(lists[name]); });
  }

  function refreshAll() {
    Object.keys(lists).forEach(function (name) { refreshPanels(lists[name]); });
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t.closest) return;
    var box = t.closest('.xbgd-collect-box');
    if (box) {
      e.preventDefault();
      toggle(box);
      return;
    }
    /* CardSelect 筛选、排序后重新统计当前显示 */
    if (t.closest('.cardSelectOption') || t.closest('#CardSelectTr th')) setTimeout(refreshAll, 0);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var box = e.target.closest ? e.target.closest('.xbgd-collect-box') : null;
    if (!box) return;
    e.preventDefault();
    toggle(box);
  });

  window.addEventListener('pagehide', flushAll);

  window.XbgdCollect = { scan: scan, lists: lists };

  /* 筛选脚本每次更新结果后重新统计（mw.hook 会把最近一次结果补发给后注册的回调） */
  mw.hook('xbgd.filter.update').add(function (api) {
    engine = api;
    refreshAll();
  });

  mw.loader.using(['mediawiki.api', 'user.options']).then(function () {
    $(function () { scan(document); });
    mw.hook('wikipage.content').add(function ($c) { scan($c && $c[0] ? $c[0] : document); });
  });
})();