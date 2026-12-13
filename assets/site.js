(function () {
  // 1. Light/Dark theme persistence and toggle
  var root = document.documentElement;
  var storageKey = 'vaultmail-theme';
  var saved = null;
  try { saved = localStorage.getItem(storageKey); } catch (e) {}
  if (saved === 'light' || saved === 'dark') {
    root.setAttribute('data-theme', saved);
  }

  function currentTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncThemeButtons() {
    var dark = currentTheme() === 'dark';
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.textContent = dark ? 'Light' : 'Dark';
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    });
  }

  document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(storageKey, next); } catch (e) {}
      syncThemeButtons();
    });
  });
  syncThemeButtons();
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', syncThemeButtons);
  }

  // 2. WAI-ARIA APG Tablist helper (Arrow / Home / End + roving tabindex)
  function wireTablist(listSelector, onActivate, vertical) {
    var list = document.querySelector(listSelector);
    if (!list) return;
    var tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    function selectTab(idx, focusTab) {
      tabs.forEach(function (t, i) {
        var active = i === idx;
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.setAttribute('tabindex', active ? '0' : '-1');
      });
      if (focusTab) tabs[idx].focus();
      onActivate(tabs[idx], idx);
    }
    tabs.forEach(function (tab, idx) {
      tab.addEventListener('click', function () { selectTab(idx, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight' || (vertical && e.key === 'ArrowDown')) next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || (vertical && e.key === 'ArrowUp')) next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          selectTab(next, true);
        }
      });
    });
  }

  var shotImg = document.getElementById('shotImg');
  var shotCap = document.getElementById('shotCaption');
  var shotPanel = document.getElementById('shot-panel');
  wireTablist('.stage-tabs', function (tab) {
    if (!shotImg) return;
    shotImg.src = tab.dataset.src;
    shotImg.alt = tab.dataset.alt;
    if (shotCap) shotCap.textContent = tab.dataset.cap;
    if (shotPanel) shotPanel.setAttribute('aria-labelledby', tab.id);
  }, false);

  var fmtPanels = Array.from(document.querySelectorAll('.format-detail[role="tabpanel"]'));
  wireTablist('.format-list', function (tab) {
    var targetId = tab.getAttribute('aria-controls');
    fmtPanels.forEach(function (p) {
      p.hidden = p.id !== targetId;
    });
  }, true);

  // 3. Manual ToC scroll-spy (handles bottom-of-page final section + aria-current="location")
  var tocLinks = Array.from(document.querySelectorAll('.toc-list a'));
  if (tocLinks.length) {
    var sections = tocLinks
      .map(function (a) { return document.querySelector(a.getAttribute('href')); })
      .filter(Boolean);

    function setActive(id) {
      tocLinks.forEach(function (a) {
        var match = a.getAttribute('href') === '#' + id;
        a.classList.toggle('active', match);
        if (match) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    function updateFromScroll() {
      var nearBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
      if (nearBottom && sections.length) {
        setActive(sections[sections.length - 1].id);
        return;
      }
      var current = sections[0];
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= 110) {
          current = sections[i];
        }
      }
      if (current) setActive(current.id);
    }

    window.addEventListener('scroll', updateFromScroll, { passive: true });
    updateFromScroll();

    // Collapse ToC disclosure automatically on narrow screens so mobile opens cleanly below H1
    var tocDetails = document.querySelector('.toc-details');
    if (tocDetails && window.matchMedia && window.matchMedia('(max-width: 960px)').matches) {
      tocDetails.removeAttribute('open');
    }
  }
})();
