(function () {
  'use strict';

  var MAX_PRICE_ROWS = 400;
  var MAX_CAP_COLS = 40;

  var els = {
    profit: document.getElementById('profit'),
    tax: document.getElementById('tax'),
    priceMin: document.getElementById('priceMin'),
    priceMax: document.getElementById('priceMax'),
    priceStep: document.getElementById('priceStep'),
    capStart: document.getElementById('capStart'),
    capEnd: document.getElementById('capEnd'),
    capStep: document.getElementById('capStep'),
    calcPrice: document.getElementById('calcPrice'),
    calcCap: document.getElementById('calcCap'),
    calcProfit: document.getElementById('calcProfit'),
    calcTax: document.getElementById('calcTax'),
    mode: document.getElementById('mode'),
    grid: document.getElementById('grid'),
    empty: document.getElementById('empty'),
    status: document.getElementById('status'),
    summary: document.getElementById('summary'),
    calcResult: document.getElementById('calcResult'),
    calcTaxDiff: document.getElementById('calcTaxDiff'),
    calcTarget: document.getElementById('calcTarget'),
    calcRawDiff: document.getElementById('calcRawDiff'),
    calcTaxRate: document.getElementById('calcTaxRate'),
    calcNetRate: document.getElementById('calcNetRate'),
    calcShares: document.getElementById('calcShares'),
    calcPerShare: document.getElementById('calcPerShare'),
    calcStatus: document.getElementById('calcStatus'),
    cacheHint: document.getElementById('cacheHint'),
    btnReset: document.getElementById('btnReset'),
    btnGenRange: document.getElementById('btnGenRange'),
    btnCalc: document.getElementById('btnCalc'),
    blockRange: document.getElementById('blockRange'),
    blockCalc: document.getElementById('blockCalc'),
    bodyRange: document.getElementById('bodyRange'),
    bodyCalc: document.getElementById('bodyCalc'),
    btnToggleRange: document.getElementById('btnToggleRange'),
    btnToggleCalc: document.getElementById('btnToggleCalc')
  };

  var DEFAULTS = {
    profit: '500',
    tax: '0.3',
    priceMin: '10',
    priceMax: '500',
    priceStep: '10',
    capStart: '10',
    capEnd: '80',
    capStep: '10',
    calcPrice: '100',
    calcCap: '50',
    calcProfit: '500',
    calcTax: '0.3',
    mode: 'both'
  };

  var STORAGE_KEY = 'pricecalc.state.v1';
  var FIELD_KEYS = [
    'profit', 'tax', 'priceMin', 'priceMax', 'priceStep',
    'capStart', 'capEnd', 'capStep',
    'calcPrice', 'calcCap', 'calcProfit', 'calcTax', 'mode'
  ];

  function readStore() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      return data && typeof data === 'object' ? data : null;
    } catch (e) {
      return null;
    }
  }

  function writeStore(data) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      return;
    }
  }

  function snapshotFields() {
    var fields = {};
    FIELD_KEYS.forEach(function (k) {
      if (els[k]) fields[k] = els[k].value;
    });
    return fields;
  }

  function snapshotCalc() {
    if (els.calcResult.hidden) return null;
    return {
      taxDiff: els.calcTaxDiff.textContent,
      target: els.calcTarget.textContent,
      rawDiff: els.calcRawDiff.textContent,
      taxRate: els.calcTaxRate.textContent,
      netRate: els.calcNetRate.textContent,
      shares: els.calcShares.textContent,
      perShare: els.calcPerShare.textContent,
      status: els.calcStatus.textContent,
      statusShown: els.calcStatus.classList.contains('show')
    };
  }

  var saveTimer = null;

  function saveStore(opts) {
    var immediate = opts && opts.immediate;
    var silent = opts && opts.silent;
    clearTimeout(saveTimer);
    if (immediate) {
      commitStore(silent);
      return;
    }
    saveTimer = setTimeout(function () {
      commitStore(silent);
    }, 260);
  }

  function commitStore(silent) {
    writeStore({
      fields: snapshotFields(),
      calc: snapshotCalc(),
      ui: snapshotUi(),
      savedAt: Date.now()
    });
    if (!silent) flashCacheHint();
  }

  var hintTimer = null;
  function flashCacheHint() {
    if (!els.cacheHint) return;
    els.cacheHint.textContent = '已缓存到本浏览器';
    els.cacheHint.classList.add('flash');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(function () {
      els.cacheHint.textContent = '参数已自动缓存在本浏览器';
      els.cacheHint.classList.remove('flash');
    }, 900);
  }

  function setCollapsed(block, body, btn, collapsed, animate) {
    block.classList.toggle('collapsed', collapsed);
    btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    var label = btn.querySelector('.toggle-text');
    if (label) label.textContent = collapsed ? '展开' : '收起';

    if (!animate) {
      body.style.height = collapsed ? '0px' : 'auto';
      return;
    }

    var from = body.offsetHeight;
    body.style.height = from + 'px';
    requestAnimationFrame(function () {
      body.style.height = collapsed ? '0px' : body.scrollHeight + 'px';
    });
  }

  function snapshotUi() {
    return {
      range: els.blockRange.classList.contains('collapsed'),
      calc: els.blockCalc.classList.contains('collapsed')
    };
  }

  function restoreUi(ui) {
    var state = ui && typeof ui === 'object' ? ui : {};
    setCollapsed(els.blockRange, els.bodyRange, els.btnToggleRange, state.range !== false, false);
    setCollapsed(els.blockCalc, els.bodyCalc, els.btnToggleCalc, state.calc !== false, false);
  }

  function bindToggle(block, body, btn) {
    body.addEventListener('transitionend', function (e) {
      if (e.propertyName !== 'height') return;
      if (!block.classList.contains('collapsed')) body.style.height = 'auto';
    });
    btn.addEventListener('click', function () {
      var collapsed = !block.classList.contains('collapsed');
      setCollapsed(block, body, btn, collapsed, true);
      saveStore({ immediate: true, silent: true });
    });
  }

  function restoreCalc(calc) {
    if (!calc) {
      els.calcResult.hidden = true;
      els.calcStatus.textContent = '';
      els.calcStatus.classList.remove('show');
      return;
    }
    els.calcTaxDiff.textContent = calc.taxDiff;
    els.calcTarget.textContent = calc.target;
    els.calcRawDiff.textContent = calc.rawDiff;
    els.calcTaxRate.textContent = calc.taxRate;
    els.calcNetRate.textContent = calc.netRate;
    els.calcShares.textContent = calc.shares;
    els.calcPerShare.textContent = calc.perShare;
    els.calcStatus.textContent = calc.status || '';
    els.calcStatus.classList.toggle('show', !!calc.statusShown);
    els.calcResult.hidden = false;
  }

  function restoreStore() {
    var data = readStore();
    if (!data) return false;
    var fields = data.fields || {};
    FIELD_KEYS.forEach(function (k) {
      if (!els[k]) return;
      var v = fields[k];
      if (typeof v === 'string') els[k].value = v;
      else if (typeof v === 'number') els[k].value = String(v);
    });
    restoreCalc(data.calc);
    restoreUi(data.ui);
    return true;
  }

  function parseAmount(raw) {
    if (raw === null || raw === undefined) return NaN;
    var s = String(raw).trim().toLowerCase()
      .replace(/,/g, '')
      .replace(/元/g, '')
      .replace(/\s/g, '');
    if (!s) return NaN;
    var mult = 1;
    if (s.indexOf('亿') >= 0) {
      mult = 1e8;
      s = s.replace(/亿/g, '');
    } else if (/万|w/.test(s)) {
      mult = 1e4;
      s = s.replace(/万|w/g, '');
    } else if (/千|k/.test(s)) {
      mult = 1e3;
      s = s.replace(/千|k/g, '');
    }
    var n = Number(s);
    return Number.isFinite(n) ? n * mult : NaN;
  }

  function parseRate(raw) {
    var s = String(raw == null ? '' : raw).trim().replace(/[%％]/g, '');
    if (!s) return NaN;
    var n = Number(s);
    return Number.isFinite(n) ? n / 100 : NaN;
  }

  function hasUnit(raw) {
    return /亿|万|千|元|w|k/i.test(String(raw == null ? '' : raw));
  }

  function parseCapital(raw) {
    var v = parseAmount(raw);
    if (!Number.isFinite(v)) return NaN;
    if (hasUnit(raw)) return v;
    return v >= 1e4 ? v : v * 1e4;
  }

  function roundTo(v, digits) {
    var p = Math.pow(10, digits);
    return Math.round(v * p) / p;
  }

  function series(start, end, step, limit) {
    var out = [];
    if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step)) return out;
    if (step <= 0 || end < start) return out;
    var count = Math.floor((end - start) / step + 1e-9) + 1;
    if (count > limit) count = limit;
    for (var i = 0; i < count; i++) {
      out.push(roundTo(start + i * step, 6));
    }
    return out;
  }

  function fmtPrice(v) {
    if (!Number.isFinite(v)) return '—';
    var abs = Math.abs(v);
    var digits = abs >= 100 ? 0 : (abs >= 1 ? 2 : 4);
    var s = roundHalfUp(v, digits).toFixed(digits);
    return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  }

  function fmtCap(v) {
    var abs = Math.abs(v);
    if (abs >= 1e8) return trimZero((v / 1e8).toFixed(2)) + '亿';
    if (abs >= 1e4) return trimZero((v / 1e4).toFixed(2)) + '万';
    if (abs >= 1e3) return trimZero((v / 1e3).toFixed(2)) + '千';
    return fmtPrice(v);
  }

  function trimZero(s) {
    return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
  }

  function roundHalfUp(v, digits) {
    var p = Math.pow(10, digits);
    return Math.round(v * p + (v >= 0 ? 1e-9 : -1e-9)) / p;
  }

  function fmtDiff(v) {
    if (!Number.isFinite(v)) return '—';
    var r = roundHalfUp(v, 2);
    if (r === 0 && v !== 0) return roundHalfUp(v, 4).toFixed(4);
    return r.toFixed(2);
  }

  function fmtRate(rate) {
    if (!Number.isFinite(rate)) return '—';
    var pct = rate * 100;
    var digits = pct >= 10 ? 1 : (pct >= 1 ? 2 : 3);
    var v = roundHalfUp(pct, digits);
    var s = v.toFixed(digits);
    if (digits > 2) {
      s = s.replace(/0+$/, '');
      var dot = s.indexOf('.');
      if (dot < 0) s += '.00';
      else if (s.length - dot - 1 < 2) s += '0'.repeat(2 - (s.length - dot - 1));
    }
    return s + '%';
  }

  function readConfig() {
    var warnings = [];
    var profit = parseAmount(els.profit.value);
    var tax = parseRate(els.tax.value);

    if (!Number.isFinite(profit) || profit <= 0) {
      warnings.push('预期净赚需为大于 0 的数字');
      profit = 500;
    }
    if (!Number.isFinite(tax) || tax < 0) {
      warnings.push('税率需为大于等于 0 的数字');
      tax = 0.003;
    }

    var pMin = parseAmount(els.priceMin.value);
    var pMax = parseAmount(els.priceMax.value);
    var pStep = parseAmount(els.priceStep.value);
    if (!Number.isFinite(pMin) || pMin <= 0) {
      warnings.push('最低价需为大于 0 的数字');
      pMin = 10;
    }
    if (!Number.isFinite(pMax) || pMax < pMin) {
      warnings.push('最高价需大于等于最低价');
      pMax = Math.max(pMin, 500);
    }
    if (!Number.isFinite(pStep) || pStep <= 0) {
      warnings.push('价格步长需为大于 0 的数字');
      pStep = 10;
    }
    var prices = series(pMin, pMax, pStep, MAX_PRICE_ROWS);
    if (prices.length >= MAX_PRICE_ROWS) {
      warnings.push('价格行数已达上限 ' + MAX_PRICE_ROWS + '，仅展示前面部分');
    }

    var cMin = parseCapital(els.capStart.value);
    var cMax = parseCapital(els.capEnd.value);
    var cStep = parseCapital(els.capStep.value);
    if (!Number.isFinite(cMin) || cMin <= 0) {
      warnings.push('起始本金需为大于 0 的数字');
      cMin = 1e5;
    }
    if (!Number.isFinite(cMax) || cMax < cMin) {
      warnings.push('结束本金需大于等于起始本金');
      cMax = Math.max(cMin, 8e5);
    }
    if (!Number.isFinite(cStep) || cStep <= 0) {
      warnings.push('本金步长需为大于 0 的数字');
      cStep = 1e5;
    }
    var caps = series(cMin, cMax, cStep, MAX_CAP_COLS);
    if (caps.length >= MAX_CAP_COLS) {
      warnings.push('本金列数已达上限 ' + MAX_CAP_COLS + '，仅展示前面部分');
    }

    prices.sort(function (a, b) { return b - a; });
    caps.sort(function (a, b) { return a - b; });

    return {
      profit: profit,
      tax: tax,
      prices: prices,
      caps: caps,
      mode: els.mode.value,
      warnings: warnings
    };
  }

  function compute(cfg) {
    var netRate = cfg.profit / cfg.cap;
    var taxRate = netRate + cfg.tax;
    return {
      netRate: netRate,
      taxRate: taxRate,
      rawDiff: cfg.price * netRate,
      taxDiff: cfg.price * taxRate,
      shares: cfg.cap / cfg.price,
      perShare: cfg.profit * cfg.price / cfg.cap
    };
  }

  function buildHeader(cfg) {
    var thead = document.createElement('thead');
    var tr = document.createElement('tr');

    var corner = document.createElement('th');
    corner.textContent = '价格＼本金';
    tr.appendChild(corner);

    cfg.caps.forEach(function (cap) {
      var th = document.createElement('th');
      var netRate = cfg.profit / cap;
      var taxRate = netRate + cfg.tax;
      var label = document.createElement('span');
      label.className = 'th-cap';
      label.textContent = fmtCap(cap);
      var rate = document.createElement('span');
      rate.className = 'rate';
      rate.textContent = '毛涨 ' + fmtRate(taxRate);
      label.appendChild(rate);
      th.appendChild(label);
      th.title = '本金 ' + fmtCap(cap) + ' 元\n不含税涨幅 ' + fmtRate(netRate) +
        '\n含税涨幅 ' + fmtRate(taxRate);
      tr.appendChild(th);
    });

    thead.appendChild(tr);
    return thead;
  }

  function buildBody(cfg) {
    var tbody = document.createElement('tbody');
    var frag = document.createDocumentFragment();

    cfg.prices.forEach(function (price) {
      var tr = document.createElement('tr');

      var th = document.createElement('td');
      th.textContent = fmtPrice(price) + '元';
      tr.appendChild(th);

      cfg.caps.forEach(function (cap) {
        var r = compute({ price: price, cap: cap, profit: cfg.profit, tax: cfg.tax });
        var td = document.createElement('td');
        td.className = 'num';

        var taxSpan = document.createElement('span');
        taxSpan.className = 'cell-tax';
        taxSpan.textContent = fmtDiff(r.taxDiff);
        var unit = document.createElement('span');
        unit.className = 'unit';
        unit.textContent = '元';
        taxSpan.appendChild(unit);
        td.appendChild(taxSpan);

        if (cfg.mode === 'both') {
          var rawSpan = document.createElement('span');
          rawSpan.className = 'cell-raw';
          rawSpan.textContent = '不含税 ' + fmtDiff(r.rawDiff) + '元';
          td.appendChild(rawSpan);
        }

        td.title = fmtPrice(price) + '元 × ' + fmtCap(cap) + '本金\n' +
          '可买 ' + trimZero(r.shares.toFixed(2)) + ' 份，每份需赚 ' + trimZero(r.perShare.toFixed(4)) + ' 元\n' +
          '不含税涨幅 ' + fmtRate(r.netRate) + ' → 差价 ' + fmtDiff(r.rawDiff) + ' 元\n' +
          '含税涨幅 ' + fmtRate(r.taxRate) + ' → 差价 ' + fmtDiff(r.taxDiff) + ' 元';
        tr.appendChild(td);
      });

      frag.appendChild(tr);
    });

    tbody.appendChild(frag);
    return tbody;
  }

  function render() {
    var cfg = readConfig();

    if (cfg.warnings.length) {
      els.status.textContent = cfg.warnings.join('；');
      els.status.classList.add('show');
    } else {
      els.status.textContent = '';
      els.status.classList.remove('show');
    }

    els.grid.innerHTML = '';

    if (!cfg.prices.length || !cfg.caps.length) {
      els.empty.hidden = false;
      els.empty.textContent = '暂无可展示数据，请检查价格与本金区间';
      els.summary.textContent = '';
      saveStore({ silent: true });
      return;
    }

    els.empty.hidden = true;
    els.grid.appendChild(buildHeader(cfg));
    els.grid.appendChild(buildBody(cfg));

    els.summary.textContent = '区间生成 · ' +
      cfg.prices.length + ' 个价格 × ' + cfg.caps.length + ' 个本金 · 预期净赚 ' +
      fmtPrice(cfg.profit) + ' 元 · 税率 ' + fmtRate(cfg.tax);

    saveStore({ silent: true });
  }

  function calculate() {
    var price = parseAmount(els.calcPrice.value);
    var cap = parseCapital(els.calcCap.value);
    var profit = parseAmount(els.calcProfit.value);
    var tax = parseRate(els.calcTax.value);

    var bad = [];
    if (!Number.isFinite(price) || price <= 0) bad.push('当前价格需为大于 0 的数字');
    if (!Number.isFinite(cap) || cap <= 0) bad.push('本金需为大于 0 的数字');
    if (!Number.isFinite(profit) || profit <= 0) bad.push('预期盈利需为大于 0 的数字');
    if (!Number.isFinite(tax) || tax < 0) bad.push('税率需为大于等于 0 的数字');

    if (bad.length) {
      els.calcResult.hidden = false;
      els.calcTaxDiff.textContent = '—';
      els.calcTarget.textContent = '—';
      els.calcRawDiff.textContent = '—';
      els.calcTaxRate.textContent = '—';
      els.calcNetRate.textContent = '—';
      els.calcShares.textContent = '—';
      els.calcPerShare.textContent = '—';
      els.calcStatus.textContent = bad.join('；');
      els.calcStatus.classList.add('show');
      saveStore();
      return;
    }

    var r = compute({ price: price, cap: cap, profit: profit, tax: tax });

    els.calcResult.hidden = false;
    els.calcTaxDiff.textContent = fmtDiff(r.taxDiff);
    els.calcTarget.textContent = fmtPrice(price + r.taxDiff);
    els.calcRawDiff.textContent = fmtDiff(r.rawDiff);
    els.calcTaxRate.textContent = fmtRate(r.taxRate);
    els.calcNetRate.textContent = fmtRate(r.netRate);
    els.calcShares.textContent = trimZero(r.shares.toFixed(2)) + ' 份';
    els.calcPerShare.textContent = trimZero(r.perShare.toFixed(4)) + ' 元';
    els.calcStatus.textContent = '';
    els.calcStatus.classList.remove('show');
    saveStore();
  }

  function flash(btn) {
    if (!btn) return;
    btn.classList.add('done');
    setTimeout(function () {
      btn.classList.remove('done');
    }, 600);
  }

  function bind() {
    var tableFields = [
      els.profit, els.tax, els.priceMin, els.priceMax, els.priceStep,
      els.capStart, els.capEnd, els.capStep
    ];

    tableFields.forEach(function (el) {
      el.addEventListener('input', function () { saveStore({ silent: true }); });
      el.addEventListener('change', function () { saveStore({ immediate: true }); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          render();
          flash(els.btnGenRange);
        }
      });
    });

    els.mode.addEventListener('change', function () {
      saveStore({ immediate: true });
      render();
    });

    els.btnGenRange.addEventListener('click', function () {
      render();
      flash(els.btnGenRange);
    });

    var calcFields = [els.calcPrice, els.calcCap, els.calcProfit, els.calcTax];
    calcFields.forEach(function (el) {
      el.addEventListener('input', function () { saveStore({ silent: true }); });
      el.addEventListener('change', function () { saveStore({ immediate: true }); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          calculate();
          flash(els.btnCalc);
        }
      });
    });

    els.btnCalc.addEventListener('click', function () {
      calculate();
      flash(els.btnCalc);
    });

    els.btnReset.addEventListener('click', function () {
      Object.keys(DEFAULTS).forEach(function (k) {
        if (els[k]) els[k].value = DEFAULTS[k];
      });
      els.calcResult.hidden = true;
      els.calcStatus.textContent = '';
      els.calcStatus.classList.remove('show');
      render();
      saveStore({ immediate: true });
    });

    bindToggle(els.blockRange, els.bodyRange, els.btnToggleRange);
    bindToggle(els.blockCalc, els.bodyCalc, els.btnToggleCalc);

    window.addEventListener('beforeunload', function () { saveStore({ immediate: true, silent: true }); });
  }

  restoreStore();
  bind();
  render();
  saveStore({ immediate: true, silent: true });
})();