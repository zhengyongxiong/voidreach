/* VoidReach 官网 · 中英切换
   静态文字：带 data-i 的元素，英文在 window.LM_EN.s[key]（innerHTML）与 LM_EN.s[key + '@属性名']（属性）。
   动态文字：各组件调用 LMI.T(中文, 英文)，并用 LMI.on(fn) 在切换后重绘。
   语言选择顺序：URL ?lang= → 本地记忆 → 浏览器语言（非中文时用英文）。 */
(() => {
  const EN = (window.LM_EN && window.LM_EN.s) || {};
  const zh = new Map();               // 元素 → { html, attrs } 原始中文
  const subs = [];
  const pick = () => {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'zh') return q;
    try { const m = localStorage.getItem('lm-lang'); if (m === 'en' || m === 'zh') return m; } catch (e) {}
    return /^zh/i.test(navigator.language || 'zh') ? 'zh' : 'en';
  };
  let lang = pick();                  // 组件初始化时就按目标语言渲染
  const ATTRS = ['aria-label', 'title', 'alt', 'placeholder', 'content'];

  function snapshot(el) {
    if (zh.has(el)) return zh.get(el);
    const a = {}; for (const n of ATTRS) if (el.hasAttribute(n)) a[n] = el.getAttribute(n);
    const v = { html: el.innerHTML, attrs: a }; zh.set(el, v); return v;
  }
  function apply(l) {
    lang = l;
    const root = document.documentElement;
    root.lang = l === 'en' ? 'en' : 'zh-CN';
    root.classList.toggle('en', l === 'en');
    for (const el of document.querySelectorAll('[data-i]')) {
      const k = el.dataset.i, o = snapshot(el);
      if (k in EN) el.innerHTML = l === 'en' ? EN[k] : o.html;
      for (const n in o.attrs) { const ek = k + '@' + n; if (ek in EN) el.setAttribute(n, l === 'en' ? EN[ek] : o.attrs[n]); }
    }
    if (!zh.has(document)) zh.set(document, { title: document.title, desc: (document.querySelector('meta[name=description]') || {}).content });
    const d0 = zh.get(document), md = document.querySelector('meta[name=description]');
    document.title = l === 'en' && EN._title ? EN._title : d0.title;
    if (md) md.content = l === 'en' && EN._desc ? EN._desc : d0.desc;
    const b = document.getElementById('lgBtn');
    if (b) { b.textContent = l === 'en' ? '中文' : 'EN'; b.setAttribute('aria-label', l === 'en' ? '切换到中文' : 'Switch to English'); b.lang = l === 'en' ? 'zh-CN' : 'en'; }
    for (const f of subs) { try { f(l); } catch (e) { console.error(e); } }
  }
  window.LMI = {
    lang: () => lang,
    T: (z, e) => (lang === 'en' && e != null ? e : z),
    on: f => subs.push(f),
    /* 某个 data-i 元素在当前语言下应有的 innerHTML（组件重置文字时用） */
    html: el => { const o = snapshot(el); return lang === 'en' && el.dataset.i in EN ? EN[el.dataset.i] : o.html; },
    set: l => { if (l === lang) return; try { localStorage.setItem('lm-lang', l); } catch (e) {} apply(l); const u = new URL(location.href); u.searchParams.set('lang', l); history.replaceState(null, '', u); },
    init: () => apply(lang)
  };
  document.addEventListener('click', e => { const b = e.target.closest('#lgBtn'); if (b) LMI.set(lang === 'en' ? 'zh' : 'en'); });
})();
