// Roll Call console crawler. Copyright (c) 2026 Marcelo Paiva. SPDX-License-Identifier: MIT
(async () => {
  const MAX = 50;
  const AXE = 'https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js';
  const TAGS = ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
  // Signals for cognitive accessibility (W3C COGA, Making Content Usable). Hints for a human review, not pass or fail.
  const COGA = (doc = document, win = window) => {
    const seen = (e) => e.getClientRects().length > 0 && win.getComputedStyle(e).visibility !== 'hidden';
    const text = ((doc.querySelector('main') || doc.body).innerText || '').slice(0, 60000);
    const sentences = text.split(/[.!?]+\s+|\n+/).map((s) => s.trim().split(/\s+/).filter(Boolean).length).filter((n) => n >= 4);
    const fields = [...doc.querySelectorAll('input, select, textarea')].filter((f) => !/^(hidden|submit|button|checkbox|radio|file|range|color|image|reset)$/.test(f.type) && seen(f));
    const personal = fields.filter((f) => /name|mail|phone|tel|address|street|city|zip|postal|country|login|pass|card|birth/i.test([f.name, f.id, f.type, f.getAttribute('aria-label'), f.placeholder].join(' ')));
    const labels = [...doc.querySelectorAll('a[href], button')].filter(seen).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().toLowerCase());
    return {
      words: text.split(/\s+/).filter(Boolean).length,
      sentences: sentences.length,
      avgSentence: sentences.length ? Math.round((sentences.reduce((a, b) => a + b, 0) / sentences.length) * 10) / 10 : 0,
      longSentences: sentences.filter((n) => n > 25).length,
      headings: doc.querySelectorAll('h1, h2, h3, h4, h5, h6, [role=heading]').length,
      search: !!doc.querySelector('input[type=search], [role=search], [role=searchbox], input[name=q], input[name*=search i]'),
      help: labels.some((t) => /\b(help|support|contact|faq|feedback|ajuda|ayuda|aide|hilfe|contato|contacto|kontakt|suporte|soporte)\b/.test(t)),
      fields: fields.length,
      personalNoAutocomplete: personal.filter((f) => !f.getAttribute('autocomplete') || f.getAttribute('autocomplete') === 'off').length,
      placeholderOnly: fields.filter((f) => f.placeholder && !(f.labels && f.labels.length) && !f.getAttribute('aria-label') && !f.getAttribute('aria-labelledby') && !f.title).length,
      autoplay: doc.querySelectorAll('video[autoplay], audio[autoplay], marquee, blink').length,
      endlessMotion: doc.getAnimations ? doc.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.getComputedTiming().iterations === Infinity).length : 0,
      captcha: !!doc.querySelector('iframe[src*=recaptcha], iframe[src*=hcaptcha], iframe[src*=turnstile], .g-recaptcha, .h-captcha, [data-sitekey]'),
      timedRefresh: !!doc.querySelector('meta[http-equiv=refresh i]'),
    };
  };
  const queue = [location.origin + location.pathname], seen = new Set(queue), pages = [];
  const frame = Object.assign(document.createElement('iframe'), { style: 'position:fixed;left:-9999px;width:1280px;height:900px' });
  document.body.append(frame);
  const load = (url) => new Promise((ok) => { frame.onload = ok; frame.src = url; setTimeout(ok, 20000); });
  while (queue.length && pages.length < MAX) {
    const url = queue.shift();
    try {
      await load(url);
      await new Promise((r) => setTimeout(r, 1500));
      const w = frame.contentWindow, d = frame.contentDocument;
      if (!w.axe) await new Promise((ok, fail) => { const s = d.createElement('script'); s.src = AXE; s.onload = ok; s.onerror = fail; d.head.append(s); });
      const r = await w.axe.run(d, { runOnly: { type: 'tag', values: TAGS } });
      let coga = null; try { coga = COGA(d, w); } catch (e) {}
      pages.push({ url, title: d.title, incomplete: r.incomplete.length, engine: r.testEngine.version, coga,
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl, tags: v.tags, count: v.nodes.length,
          nodes: v.nodes.slice(0, 25).map((n) => ({ target: n.target, html: n.html.slice(0, 400), failureSummary: n.failureSummary })) })) });
      for (const a of d.querySelectorAll('a[href]')) {
        const u = new URL(a.href); u.hash = '';
        if (u.origin === location.origin && !seen.has(u.href) && !/\.(pdf|jpe?g|png|gif|svg|zip|xml|docx?)$/i.test(u.pathname)) { seen.add(u.href); queue.push(u.href); }
      }
      console.log(pages.length + '/' + MAX, url);
    } catch (e) { console.warn('skip', url, e.message); }
  }
  frame.remove();
  copy(JSON.stringify({ start: location.origin, scannedAt: new Date().toISOString(), pages }));
  console.log('Copied results for ' + pages.length + ' pages. Paste them into step 2.');
})();