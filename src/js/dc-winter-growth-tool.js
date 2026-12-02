(function () {
  'use strict';

  function buildCleanShareUrl(rawUrl, extraParams) {
    var base = String(rawUrl || (window.location.origin + window.location.pathname));
    var u = new URL(base);
    ['internal_check', 'owner_device', 'internal_test', 'smoke_test', 'nocache', 'utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) {
      u.searchParams.delete(k);
    });
    if (extraParams && typeof extraParams === 'object') {
      Object.keys(extraParams).forEach(function (k) {
        if (extraParams[k] !== undefined && extraParams[k] !== null && extraParams[k] !== '') {
          u.searchParams.set(k, String(extraParams[k]));
        }
      });
    }
    var vid = '';
    try {
      if (window.DreamCompanyCRM && typeof window.DreamCompanyCRM.getOrCreateVisitorProfile === 'function') {
        vid = window.DreamCompanyCRM.getOrCreateVisitorProfile().visitor_id || '';
      } else {
        vid = localStorage.getItem('dc_visitor_id') || '';
        if (!vid) {
          vid = 'v_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
          localStorage.setItem('dc_visitor_id', vid);
        }
      }
    } catch (_) {}
    var shortRef = String(vid || '').replace(/[^a-zA-Z0-9]/g, '').slice(-8);
    if (shortRef) u.searchParams.set('ref', shortRef);
    return u.toString();
  }
  window.__dcBuildCleanShareUrl = buildCleanShareUrl;

  function triggerOneTouchShare(div, title, text, shareUrl, toastEl, copiedMsg) {
    var cleanUrl = buildCleanShareUrl(shareUrl);
    if (window.DreamCompanyCRM && typeof window.DreamCompanyCRM.trackFunnelEvent === 'function') {
      window.DreamCompanyCRM.trackFunnelEvent(div, 'share_click', { event_meta: 'seasonal_share_card' });
    }
    function showToast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.style.display = 'block';
    }
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: cleanUrl }).then(function () {
        showToast(copiedMsg);
      }).catch(function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cleanUrl).then(function () { showToast(copiedMsg); }).catch(function () { showToast(cleanUrl); });
        } else {
          showToast(cleanUrl);
        }
      });
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cleanUrl).then(function () { showToast(copiedMsg); }).catch(function () { showToast(cleanUrl); });
    } else {
      showToast(cleanUrl);
    }
    return cleanUrl;
  }

  // US CDC 2000 50th percentile height (cm) and approximate SD (cm) for ages 4-16
  var CDC_BOYS = {
    4:[102.3,4.2],5:[109.2,4.6],6:[115.5,4.9],7:[121.9,5.3],8:[128.0,5.7],9:[133.3,6.1],
    10:[138.4,6.4],11:[143.5,6.9],12:[149.1,7.5],13:[156.2,8.1],14:[163.8,8.3],15:[170.1,7.8],16:[173.4,7.4]
  };
  var CDC_GIRLS = {
    4:[100.8,4.2],5:[107.9,4.6],6:[115.1,5.0],7:[121.7,5.4],8:[127.8,5.8],9:[133.3,6.2],
    10:[138.4,6.7],11:[144.0,7.1],12:[149.8,7.0],13:[156.7,6.7],14:[160.4,6.4],15:[161.8,6.3],16:[162.5,6.2]
  };

  function normCdf(z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? (1 - p) : p;
  }

  var syncing = false;
  function syncFromCm() {
    if (syncing) return;
    syncing = true;
    var cm = parseFloat(document.getElementById('kfgCm').value) || 0;
    var totalIn = cm / 2.54;
    var ft = Math.floor(totalIn / 12);
    var inch = Math.round((totalIn - ft * 12) * 10) / 10;
    if (inch >= 12) { ft += 1; inch = 0; }
    document.getElementById('kfgFt').value = ft;
    document.getElementById('kfgIn').value = inch;
    syncing = false;
    calc();
  }

  function syncFromImperial() {
    if (syncing) return;
    syncing = true;
    var ft = parseFloat(document.getElementById('kfgFt').value) || 0;
    var inch = parseFloat(document.getElementById('kfgIn').value) || 0;
    var cm = Math.round(((ft * 12 + inch) * 2.54) * 10) / 10;
    document.getElementById('kfgCm').value = cm;
    syncing = false;
    calc();
  }

  function calc() {
    var sex = document.getElementById('kfgSex').value;
    var age = Math.max(4, Math.min(16, parseInt(document.getElementById('kfgAge').value, 10) || 9));
    var cm = Math.max(80, Math.min(205, parseFloat(document.getElementById('kfgCm').value) || 133.3));
    var ref = (sex === 'F' ? CDC_GIRLS : CDC_BOYS)[age] || [133.3, 6.1];
    var z = (cm - ref[0]) / ref[1];
    var pct = Math.max(1, Math.min(99, Math.round(normCdf(z) * 100)));

    var bed = parseInt(document.getElementById('kfgBedtime').value, 10) || 21;
    var screen = document.getElementById('kfgScreenOff').checked;
    var jump = document.getElementById('kfgJump').checked;
    var protein = document.getElementById('kfgProtein').checked;

    var score = 40;
    if (bed <= 21) score += 30;
    else if (bed === 22) score += 16;
    else score += 5;
    if (screen) score += 10;
    if (jump) score += 10;
    if (protein) score += 10;

    var ft = Math.floor((cm / 2.54) / 12);
    var inch = ((cm / 2.54) - ft * 12).toFixed(1);
    document.getElementById('kfgOutHeight').textContent = ft + "' " + inch + '" (' + cm.toFixed(1) + ' cm)';
    document.getElementById('kfgOutPct').textContent = pct + 'th percentile';
    document.getElementById('kfgOutMedian').textContent = ref[0].toFixed(1) + ' cm (US CDC P50)';
    document.getElementById('kfgOutScore').textContent = score + ' / 100';
    document.getElementById('kfgOutTip').textContent = score >= 85
      ? 'Strong winter break rhythm: protect the before-9:30 PM slow-wave sleep window.'
      : (bed >= 22 ? 'Priority focus: shift winter break bedtime 30 minutes earlier and dim screens 60 minutes before lights out.'
                   : 'Solid bedtime base: add 15 minutes of daytime outdoor light & protein at dinner.');
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('kfgCm').addEventListener('input', syncFromCm);
    document.getElementById('kfgFt').addEventListener('input', syncFromImperial);
    document.getElementById('kfgIn').addEventListener('input', syncFromImperial);
    ['kfgSex', 'kfgAge', 'kfgBedtime', 'kfgScreenOff', 'kfgJump', 'kfgProtein'].forEach(function (id) {
      document.getElementById(id).addEventListener('change', calc);
    });
    var btn = document.getElementById('btnKfgSeasonalShare');
    if (btn) {
      btn.addEventListener('click', function () {
        var pctTxt = (document.getElementById('kfgOutPct') || {}).textContent || '';
        triggerOneTouchShare(
          'KFG',
          "Winter Break Height & Bedtime Check | KISFIT",
          "Just checked our child's winter height and bedtime routine (" + pctTxt + ") — simple ft/in to cm check if you want to look too.",
          'https://kisfitglobal.com/tools/winter-growth-check',
          document.getElementById('kfgSeasonalShareToast'),
          'Link copied. Ready to paste into a text.'
        );
      });
    }
    syncFromCm();
  });
})();
