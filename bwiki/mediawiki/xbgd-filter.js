/*
 * 星布谷地 WIKI · 图鉴筛选（xx筛选 页）
 * 配合 [[模板:筛选器]]、[[模板:筛选按钮]] 使用，由 模板:筛选器 里的
 * {{ResourceLoader|MediaWiki:XbgdFilter.js}} 按需加载。
 *
 * 页面约定：
 * - 按钮：<span class="xbgd-fbtn" data-group="组号" data-value="值" [data-scope="组:值;组:值"] [data-and="1"]>
 *   · 组号 0 为「查看全部」
 *   · 值以 ~ 开头时按通配符匹配：~*关键词* 包含、~关键词* 开头、~*关键词 结尾（同原神动态查询）
 *   · data-scope：按钮只对同时满足这些「组:值」的行生效（如 类别 下的 类型），即与逻辑
 *   · data-and="1"：同组多选时要求同时满足（默认任一满足）
 * - 工具栏：<div class="xbgd-fbar" data-search="占位文字">（模板:筛选器 输出），脚本在其中放入
 *   名称搜索框、结果数、每页条数与分页
 * - 表格：<table class="xbgd-ftable">，数据行带 data-param组号（多个值用英文逗号分隔）与 data-name
 *
 * 同组多选为「或」，不同组之间为「且」；搜索框按名称模糊匹配，空格分隔的多个关键词需同时包含。
 * 每个按钮后显示计数：在搜索词、勾勾册视图与其他组条件下，选中它能筛出的条目数；
 * 计数为 0 且未选中的按钮变淡。
 * 其他脚本可通过 mw.hook('xbgd.filter.update') 取得筛选结果（勾勾册用它统计与切换视图）。
 */
(function () {
  'use strict';

  if (window.XbgdFilter) return;

  var SIZES = [10, 20, 30, 50, 100, 200, 500, 0];
  var SIZE_KEY = 'xbgd-filter-size';
  var DEFAULT_SIZE = 100;

  var state = null;

  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /* 按钮值 → 匹配函数 */
  function matcher(value) {
    if (value.charAt(0) === '~') {
      var re = new RegExp('^' + value.slice(1).split('*').map(escapeRe).join('[\\s\\S]*') + '$', 'i');
      return function (v) { return re.test(v); };
    }
    return function (v) { return v === value; };
  }

  function parseScope(raw) {
    var out = [];
    (raw || '').split(';').forEach(function (part) {
      var i = part.indexOf(':');
      if (i < 1) return;
      var g = part.slice(0, i).trim();
      var v = part.slice(i + 1).trim();
      if (g && v) out.push({ group: g, value: v });
    });
    return out;
  }

  /* 每页条数：0 表示全部，或 1～1000 的整数（支持自定义条数） */
  function normalizeSize(n) {
    n = +n;
    if (n === 0) return 0;
    return (n >= 1 && n <= 1000 && Math.floor(n) === n) ? n : null;
  }

  function readSize() {
    var n = DEFAULT_SIZE;
    try {
      var raw = window.localStorage.getItem(SIZE_KEY);
      if (raw !== null && normalizeSize(+raw) !== null) n = +raw;
    } catch (e) {}
    return n;
  }

  function writeSize(n) {
    try { window.localStorage.setItem(SIZE_KEY, String(n)); } catch (e) {}
  }

  /* 自定义条数不在预置档位里时，向下拉框动态补一个选项以正确显示 */
  function ensureSizeOption(select, n) {
    if (n > 0 && SIZES.indexOf(n) < 0 && !select.querySelector('option[value="' + n + '"]')) {
      var o = el('option', '', String(n));
      o.value = String(n);
      select.appendChild(o);
    }
  }

  /* ---------- 初始化 ---------- */
  function init(root) {
    var table = root.querySelector('table.xbgd-ftable');
    if (!table || table.getAttribute('data-ffilter-bound') === '1') return;
    table.setAttribute('data-ffilter-bound', '1');

    var buttons = [];
    var groups = {};
    each(root.querySelectorAll('.xbgd-fbtn[data-group]'), function (el) {
      var g = (el.getAttribute('data-group') || '').trim();
      var v = (el.getAttribute('data-value') || '').trim();
      if (!g) return;
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-pressed', 'false');
      var btn = { el: el, group: g, value: v, on: false, idx: buttons.length };
      if (g !== '0') {
        if (!v) return;
        btn.test = matcher(v);
        btn.scope = parseScope(el.getAttribute('data-scope'));
        groups[g] = groups[g] || { and: false };
        if (el.getAttribute('data-and') === '1') groups[g].and = true;
      }
      btn.num = document.createElement('span');
      btn.num.className = 'xbgd-fnum';
      el.appendChild(btn.num);
      buttons.push(btn);
    });

    var headRow = null;
    var rows = [];
    each(table.rows, function (tr) {
      if (tr.querySelector('th')) {
        if (!headRow) headRow = tr;
        return;
      }
      if (!tr.querySelector('td')) return;
      var data = {};
      Object.keys(groups).forEach(function (g) {
        var raw = tr.getAttribute('data-param' + g);
        if (!raw) return;
        data[g] = raw.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      });
      var name = tr.getAttribute('data-name');
      if (!name) {
        var a = tr.querySelector('a[title]');
        name = a ? a.getAttribute('title') : tr.textContent;
      }
      rows.push({ tr: tr, data: data, name: name.toLowerCase(), index: rows.length });
    });

    /* 按钮命中的行只算一次，供每次渲染统计计数 */
    rows.forEach(function (row) {
      row.hits = [];
      buttons.forEach(function (b) {
        if (b.group !== '0' && hits(row, b)) row.hits.push(b.idx);
      });
    });

    var tbody = rows.length ? rows[0].tr.parentNode : (table.tBodies[0] || table);
    var cols = headRow ? headRow.cells.length : 1;
    var empty = document.createElement('tr');
    empty.className = 'xbgd-fempty';
    empty.style.display = 'none';
    var emptyCell = document.createElement('td');
    emptyCell.colSpan = cols;
    emptyCell.textContent = '没有符合条件的条目，可以减少筛选条件或换个关键词。';
    empty.appendChild(emptyCell);
    tbody.appendChild(empty);

    state = {
      root: root,
      table: table,
      headRow: headRow,
      tbody: tbody,
      empty: empty,
      buttons: buttons,
      groups: groups,
      rows: rows,
      words: [],
      size: readSize(),
      page: 1,
      sortCol: -1,
      sortDir: 0,
      predicates: {},
      counts: [],
      base: rows.slice(),
      matched: rows.slice(),
      bars: [],
      pagers: []
    };

    bindButtons();
    bindHeader(headRow);
    buildBars();
    render();
  }

  /* ---------- 按钮 ---------- */
  function bindButtons() {
    state.buttons.forEach(function (btn) {
      btn.el.addEventListener('click', function (e) {
        e.preventDefault();
        press(btn);
      });
      btn.el.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        press(btn);
      });
    });
  }

  function setOn(btn, on) {
    btn.on = on;
    btn.el.classList.toggle('is-on', on);
    btn.el.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function press(btn) {
    if (btn.group === '0') {
      reset(false);
      return;
    }
    setOn(btn, !btn.on);
    state.page = 1;
    render();
  }

  function reset(clearSearch) {
    state.buttons.forEach(function (b) { setOn(b, false); });
    if (clearSearch) {
      state.words = [];
      state.bars.forEach(function (bar) { bar.input.value = ''; });
    }
    state.page = 1;
    render();
  }

  /* ---------- 匹配 ---------- */
  function hits(row, btn) {
    for (var i = 0; i < btn.scope.length; i++) {
      var s = btn.scope[i];
      var have = row.data[s.group];
      if (!have || have.indexOf(s.value) < 0) return false;
    }
    var vals = row.data[btn.group];
    if (!vals) return false;
    for (var j = 0; j < vals.length; j++) {
      if (btn.test(vals[j])) return true;
    }
    return false;
  }

  /* 按钮计数与结果列表都受勾勾册视图约束，base 保留视图切换前的进度统计范围：
     「或」组按钮 = 通过搜索与其他组条件、且命中该按钮的行数（不看本组已选）；
     「且」组按钮 = 通过全部条件、且命中该按钮的行数（即在本组已选基础上再加它）；
     「查看全部」= 当前视图中通过搜索的行数 */
  function computeMatches() {
    var active = {};
    state.buttons.forEach(function (b) {
      if (b.on && b.group !== '0') (active[b.group] = active[b.group] || []).push(b);
    });
    var keys = Object.keys(active);
    var words = state.words;
    var buttons = state.buttons;
    var counts = buttons.map(function () { return 0; });
    var searched = 0;
    var predicates = Object.keys(state.predicates);
    var base = [];
    var matched = state.rows.filter(function (row) {
      for (var w = 0; w < words.length; w++) {
        if (row.name.indexOf(words[w]) < 0) return false;
      }
      var visible = predicates.every(function (name) {
        return state.predicates[name](row.tr);
      });
      if (visible) searched++;
      var failed = null;
      for (var k = 0; k < keys.length; k++) {
        var list = active[keys[k]];
        var ok;
        if (state.groups[keys[k]].and) {
          ok = list.every(function (b) { return hits(row, b); });
        } else {
          ok = list.some(function (b) { return hits(row, b); });
        }
        if (!ok) {
          if (failed !== null) return false;
          failed = keys[k];
        }
      }
      if (failed === null) base.push(row);
      if (!visible) return false;
      for (var h = 0; h < row.hits.length; h++) {
        var btn = buttons[row.hits[h]];
        if (failed === null || (failed === btn.group && !state.groups[btn.group].and)) counts[btn.idx]++;
      }
      return failed === null;
    });
    buttons.forEach(function (b) {
      if (b.group === '0') counts[b.idx] = searched;
    });
    state.counts = counts;
    state.base = base;
    return matched;
  }

  function paintCounts() {
    state.buttons.forEach(function (b) {
      var n = state.counts[b.idx] || 0;
      if (b.num.textContent !== String(n)) b.num.textContent = String(n);
      b.el.classList.toggle('is-zero', !n && !b.on);
    });
  }

  /* ---------- 排序 ---------- */
  function cellText(row, col) {
    var cell = row.tr.cells[col];
    return cell ? cell.textContent.trim() : '';
  }

  /* 数值列（编号、售价、体长、等级等）按数值排，其余按文字排 */
  function sortKey(text) {
    var m = text.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
    var rest = text.replace(/[\d\s.,\-\u2013~+%]/g, '').replace(/^(cm|kg|g|天|茬|级|个|秒|分钟)$/i, '');
    return { n: m && !rest ? parseFloat(m[0]) : null, s: text };
  }

  function sortRows(list) {
    if (state.sortCol < 0 || !state.sortDir) {
      return list.slice().sort(function (a, b) { return a.index - b.index; });
    }
    var col = state.sortCol;
    var dir = state.sortDir;
    var keyed = list.map(function (row) {
      if (!row.sortKeys) row.sortKeys = {};
      if (!(col in row.sortKeys)) row.sortKeys[col] = sortKey(cellText(row, col));
      return { row: row, k: row.sortKeys[col] };
    });
    keyed.sort(function (x, y) {
      var a = x.k;
      var b = y.k;
      var r;
      if (!a.s && b.s) return 1;
      if (a.s && !b.s) return -1;
      if (a.n !== null && b.n !== null) r = a.n - b.n;
      else if (a.n !== null) r = -1;
      else if (b.n !== null) r = 1;
      else r = a.s.localeCompare(b.s, 'zh');
      return r * dir || x.row.index - y.row.index;
    });
    return keyed.map(function (x) { return x.row; });
  }

  /* 同步表头排序箭头（供表头点击与工具栏排序下拉框共用） */
  function paintSortHeader() {
    if (!state || !state.headRow) return;
    each(state.headRow.cells, function (c, col) {
      c.classList.remove('headerSortDown', 'headerSortUp');
      if (col === state.sortCol && state.sortDir) {
        c.classList.add(state.sortDir === 1 ? 'headerSortDown' : 'headerSortUp');
        c.setAttribute('aria-sort', state.sortDir === 1 ? 'ascending' : 'descending');
      } else if (c.classList.contains('xbgd-fsort')) {
        c.setAttribute('aria-sort', 'none');
      }
    });
  }

  function bindHeader(headRow) {
    if (!headRow) return;
    each(headRow.cells, function (th, col) {
      if (th.classList.contains('unsortable')) return;
      /* 沿用主题的 headerSort 表头样式（木牌色箭头）：升序 headerSortDown、降序 headerSortUp */
      th.classList.add('headerSort', 'xbgd-fsort');
      th.setAttribute('tabindex', '0');
      th.title = '点击排序';
      function go(e) {
        e.preventDefault();
        if (state.sortCol !== col) {
          state.sortCol = col;
          state.sortDir = 1;
        } else {
          state.sortDir = state.sortDir === 1 ? -1 : 0;
        }
        paintSortHeader();
        state.page = 1;
        render();
      }
      th.addEventListener('click', go);
      th.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') go(e);
      });
    });
  }

  /* ---------- 工具栏与分页 ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function buildBars() {
    each(state.root.querySelectorAll('.xbgd-fbar'), function (bar) {
      if (bar.getAttribute('data-ffilter-bound') === '1') return;
      bar.setAttribute('data-ffilter-bound', '1');
      bar.textContent = '';
      var search = el('div', 'xbgd-fsearch');
      var field = el('label', 'xbgd-fsearch-field');
      field.appendChild(el('span', 'xbgd-i xbgd-i-search'));
      var input = el('input');
      input.type = 'search';
      input.placeholder = bar.getAttribute('data-search') || '搜索名称';
      input.setAttribute('aria-label', input.placeholder);
      var timer = null;
      input.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          state.words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
          state.bars.forEach(function (b) { if (b.input !== input) b.input.value = input.value; });
          state.page = 1;
          render();
        }, 150);
      });
      field.appendChild(input);
      search.appendChild(field);
      var clear = el('span', 'xbgd-fbtn xbgd-fclear', '清空条件');
      clear.setAttribute('role', 'button');
      clear.setAttribute('tabindex', '0');
      clear.addEventListener('click', function () { reset(true); });
      clear.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reset(true); }
      });
      search.appendChild(clear);
      bar.appendChild(search);
      var pager = buildPager();
      bar.appendChild(pager.node);
      state.bars.push({ node: bar, input: input });
      state.pagers.push(pager);
    });
    /* 表格下方再放一份分页 */
    var wrap = state.table.closest('.xbgd-filter-list') || state.table;
    var bottom = buildPager();
    bottom.node.classList.add('xbgd-fpager--bottom');
    wrap.parentNode.insertBefore(bottom.node, wrap.nextSibling);
    state.pagers.push(bottom);
  }

  function applySize(n) {
    n = normalizeSize(n);
    if (n === null) return false;
    state.size = n;
    writeSize(n);
    state.page = 1;
    render();
    return true;
  }

  function buildPager() {
    var node = el('div', 'xbgd-fpager');
    var count = el('span', 'xbgd-fcount');
    var pages = el('span', 'xbgd-fpages');
    var sizeWrap = el('label', 'xbgd-fsize', '每页 ');
    var select = el('select');
    SIZES.forEach(function (n) {
      var o = el('option', '', n ? String(n) : '全部');
      o.value = String(n);
      if (n === state.size) o.selected = true;
      select.appendChild(o);
    });
    ensureSizeOption(select, state.size);
    select.addEventListener('change', function () {
      applySize(select.value);
    });
    sizeWrap.appendChild(select);
    var custom = el('input', 'xbgd-fcustom');
    custom.type = 'number';
    custom.min = '1';
    custom.max = '1000';
    custom.placeholder = '自定义';
    custom.title = '输入 1～1000 的整数，回车或移开后生效';
    custom.value = (state.size > 0 && SIZES.indexOf(state.size) < 0) ? String(state.size) : '';
    custom.addEventListener('change', function () {
      if (custom.value.trim() === '') return;
      if (!applySize(custom.value)) custom.value = '';
    });
    sizeWrap.appendChild(custom);
    node.appendChild(count);
    node.appendChild(pages);
    node.appendChild(sizeWrap);
    pages.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-page]') : null;
      if (!b || b.classList.contains('is-disabled') || b.classList.contains('is-on')) return;
      state.page = +b.getAttribute('data-page');
      render();
      var top = state.table.getBoundingClientRect().top;
      if (top < 0) state.table.scrollIntoView({ block: 'start' });
    });
    pages.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute('data-page')) {
        e.preventDefault();
        e.target.click();
      }
    });
    return { node: node, count: count, pages: pages, select: select };
  }

  function pageButton(label, page, cls, title) {
    var b = el('span', 'xbgd-fpage' + (cls ? ' ' + cls : ''), label);
    b.setAttribute('data-page', String(page));
    b.setAttribute('role', 'button');
    if (cls.indexOf('is-disabled') < 0 && cls.indexOf('is-on') < 0) b.setAttribute('tabindex', '0');
    if (title) b.title = title;
    return b;
  }

  function pageList(cur, last) {
    var out = [];
    var from = Math.max(1, cur - 2);
    var to = Math.min(last, cur + 2);
    if (from > 1) out.push(1);
    if (from > 2) out.push(0);
    for (var i = from; i <= to; i++) out.push(i);
    if (to < last - 1) out.push(0);
    if (to < last) out.push(last);
    return out;
  }

  function paintPagers(total, last) {
    state.pagers.forEach(function (p) {
      var cur = state.page;
      if (total === state.rows.length) p.count.textContent = '共 ' + total + ' 项';
      else p.count.textContent = '筛选出 ' + total + ' / ' + state.rows.length + ' 项';
      ensureSizeOption(p.select, state.size);
      p.select.value = String(state.size);
      p.custom.value = (state.size > 0 && SIZES.indexOf(state.size) < 0) ? String(state.size) : '';
      p.pages.textContent = '';
      if (last <= 1) return;
      p.pages.appendChild(pageButton('‹', cur - 1, cur <= 1 ? 'is-disabled' : '', '上一页'));
      pageList(cur, last).forEach(function (n) {
        if (!n) p.pages.appendChild(el('span', 'xbgd-fgap', '…'));
        else p.pages.appendChild(pageButton(String(n), n, n === cur ? 'is-on' : '', '第 ' + n + ' 页'));
      });
      p.pages.appendChild(pageButton('›', cur + 1, cur >= last ? 'is-disabled' : '', '下一页'));
    });
  }

  /* ---------- 渲染 ---------- */
  function render() {
    if (!state) return;
    var list = sortRows(computeMatches());
    state.matched = list;
    var size = state.size || list.length || 1;
    var last = Math.max(1, Math.ceil(list.length / size));
    if (state.page > last) state.page = last;
    if (state.page < 1) state.page = 1;
    var start = (state.page - 1) * size;
    var inList = {};
    var show = {};
    list.forEach(function (row, i) {
      inList[row.index] = true;
      if (i >= start && i < start + size) show[row.index] = true;
    });

    /* 筛选结果按排序在前，其余行按原顺序隐藏在后 */
    var frag = document.createDocumentFragment();
    list.forEach(function (row) { frag.appendChild(row.tr); });
    state.rows.forEach(function (row) {
      if (!inList[row.index]) frag.appendChild(row.tr);
      row.tr.style.display = show[row.index] ? '' : 'none';
    });
    frag.appendChild(state.empty);
    state.tbody.appendChild(frag);
    state.empty.style.display = list.length ? 'none' : '';

    paintPagers(list.length, last);
    paintCounts();
    mw.hook('xbgd.filter.update').fire(api);
  }

  var api = {
    /* 满足按钮与搜索条件的行（不含 setPredicate 加的条件） */
    base: function () { return state ? state.base.map(function (r) { return r.tr; }) : []; },
    /* 当前筛选结果（全部页） */
    matched: function () { return state ? state.matched.map(function (r) { return r.tr; }) : []; },
    /* 额外条件，如勾勾册的「未收集 / 已收集」视图；fn 为 null 时移除 */
    setPredicate: function (name, fn) {
      if (!state) return;
      if (fn) state.predicates[name] = fn;
      else delete state.predicates[name];
      state.page = 1;
      render();
    },
    /* 工具栏排序下拉框：setSort(列下标, 1|-1|0)，0 或负数列表示恢复原顺序；与表头箭头双向同步 */
    setSort: function (col, dir) {
      if (!state) return;
      col = +col;
      dir = +dir;
      if (!(col >= 0) || dir !== 1 && dir !== -1) { col = -1; dir = 0; }
      state.sortCol = col;
      state.sortDir = dir;
      paintSortHeader();
      state.page = 1;
      render();
    },
    getSort: function () { return { col: state ? state.sortCol : -1, dir: state ? state.sortDir : 0 }; },
    refresh: function () { render(); },
    ready: function () { return !!state; }
  };

  window.XbgdFilter = api;

  $(function () {
    var root = document.querySelector('.mw-parser-output') || document.body;
    init(root);
  });
})();