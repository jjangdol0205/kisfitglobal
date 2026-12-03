/* KISFIT Studio — Strict-CSP Q&A Newsletter, Share & Analytics Runtime (v20261203dr) */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  function isOwnerExcluded() {
    try {
      var sp = new URLSearchParams(window.location.search || '');
      var ic = sp.get('internal_check');
      var od = sp.get('owner_device');
      var hs = window.location.protocol === 'https:' ? '; Secure' : '';
      if (ic === '0' || od === '0') {
        try { localStorage.removeItem('dc_internal_exclude'); } catch (_) {}
        document.cookie = 'dc_internal_exclude=; Max-Age=0; Path=/; SameSite=Lax' + hs;
        return false;
      }
      if (ic === '1' || od === '1' || sp.get('internal_test') === '1') {
        try { localStorage.setItem('dc_internal_exclude', '1'); } catch (_) {}
        document.cookie = 'dc_internal_exclude=1; Max-Age=31536000; Path=/; SameSite=Lax' + hs;
        return true;
      }
      if (localStorage.getItem('dc_internal_exclude') === '1') return true;
      if (/(?:^|;\s*)dc_internal_exclude=1(?:;|$)/.test(document.cookie || '')) return true;
    } catch (_) {}
    return false;
  }

  function bindAll() {
    document.querySelectorAll('form.nl-form').forEach(function (form) {
      if (form.getAttribute('data-kfg-bound') === '1') return;
      form.setAttribute('data-kfg-bound', '1');
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var input = form.querySelector('input[type="email"]');
        var btn = form.querySelector('button[type="submit"]');
        var em = input ? String(input.value || '').trim() : '';
        if (!em || em.indexOf('@') === -1) return;
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Saving...';
        }
        var slug = form.getAttribute('data-source') || window.location.pathname.split('/').pop() || 'kfg_qna';
        fetch('https://api.truthofmarket.com/api/crm/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ div_code: 'KFG', email: em, interest: 'weekly_parent_note', source: slug })
        }).then(function () {
          if (btn) btn.textContent = 'Subscribed!';
          if (input) input.value = '';
        }).catch(function () {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Subscribe Free';
          }
        });
      });
    });

    document.querySelectorAll('[data-kfg-share]').forEach(function (btn) {
      if (btn.getAttribute('data-kfg-bound') === '1') return;
      btn.setAttribute('data-kfg-bound', '1');
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-kfg-share');
        var url = window.location.href;
        if (mode === 'native' && navigator.share) {
          navigator.share({ title: document.title, url: url }).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            var orig = btn.getAttribute('data-orig') || btn.textContent;
            btn.setAttribute('data-orig', orig);
            btn.textContent = 'Link Copied!';
            setTimeout(function () { btn.textContent = orig; }, 1800);
          }).catch(function () {});
        }
      });
    });

    var metaEl = document.querySelector('meta[name="dc-utm-content"]');
    if (!isOwnerExcluded() && !navigator.webdriver && metaEl) {
      try {
        var sp = new URLSearchParams(window.location.search || '');
        fetch('https://api.truthofmarket.com/api/analytics/event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            div_code: 'KFG',
            event_name: 'landing_view',
            utm_source: sp.get('utm_source') || 'seo',
            utm_medium: sp.get('utm_medium') || 'seo_article',
            utm_campaign: window.location.pathname.split('/').pop() || 'kfg_qna',
            utm_content: sp.get('utm_content') || metaEl.getAttribute('content') || ''
          })
        }).catch(function () {});
      } catch (_) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindAll);
  } else {
    bindAll();
  }
})();
