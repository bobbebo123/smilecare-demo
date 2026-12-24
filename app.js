/* سمايل كير — تفاعل الصفحة */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- هيدر ثابت ---------- */
  var head = $('.head');
  var onScroll = function () {
    if (!head) return;
    head.classList.toggle('is-stuck', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- قائمة الموبايل ---------- */
  var burger = $('.head__burger');
  var mnav = $('#mnav');
  if (burger && mnav) {
    var setMenu = function (open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      mnav.hidden = !open;
    };
    burger.addEventListener('click', function () {
      setMenu(burger.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', mnav).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* ---------- ظهور تدريجي ---------- */
  var revealables = $$('.card, .doc, .rev, .split__media, .split__body, .quick__in, .mapcard');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealables.forEach(function (el, i) {
      el.classList.add('reveal');
      el.style.transitionDelay = Math.min(i % 4, 3) * 60 + 'ms';
      io.observe(el);
    });
  }

  /* زر واتساب العائم: يظهر بعد ما تعدّي الهيرو، ويختفي جوّه قسم الحجز */
  var fab = $('.fab');
  var book = $('#booking');
  var heroEl = $('#hero');
  var updateFab = function () {
    if (!fab) return;
    var past = window.scrollY > (heroEl ? heroEl.offsetHeight * 0.7 : 320);
    var inBook = false;
    if (book) {
      var r = book.getBoundingClientRect();
      inBook = r.top < window.innerHeight * 0.65 && r.bottom > window.innerHeight * 0.2;
    }
    fab.classList.toggle('is-hidden', !past || inBook);
  };
  window.addEventListener('scroll', updateFab, { passive: true });
  window.addEventListener('resize', updateFab);
  updateFab();

  /* ---------- الفورم ---------- */
  var form = $('#bookForm');
  var NOTIFY_URL = 'https://ntfy.sh/smilecare-clinic-7h3k9q2m';
  var statusEl = $('#formStatus');
  var doneEl = $('#done');
  var doneText = $('#doneText');
  var doneWa = $('#doneWa');

  if (!form) return;

  /* أقل تاريخ = النهارده (بتوقيت القاهرة) */
  var dateInput = $('#f-date');
  if (dateInput) {
    var now = new Date();
    var iso = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    dateInput.min = iso;
  }

  var setErr = function (name, msg) {
    var field = form.querySelector('[name="' + name + '"]');
    if (!field) return;
    var box = field.closest('.field');
    var label = box && box.querySelector('[data-err="' + name + '"]');
    if (msg) {
      box.classList.add('is-bad');
      if (label) label.textContent = msg;
    } else {
      box.classList.remove('is-bad');
      if (label) label.textContent = '';
    }
  };

  var validate = function (data) {
    var ok = true;
    if (!data.name || data.name.trim().length < 3) { setErr('name', 'اكتب الاسم بالكامل'); ok = false; } else setErr('name');
    if (!/^01[0125][0-9]{8}$/.test((data.phone || '').replace(/\s|-/g, ''))) { setErr('phone', 'رقم موبايل مصري صحيح (١١ رقم)'); ok = false; } else setErr('phone');
    if (!data.date) { setErr('date', 'اختار اليوم'); ok = false; } else setErr('date');
    if (!data.slot) { setErr('slot', 'اختار الوقت'); ok = false; } else setErr('slot');
    if (!data.service) { setErr('service', 'اختار الخدمة'); ok = false; } else setErr('service');
    return ok;
  };

  var pretty = function (d) {
    var s = (d.service || '').trim();
    return s;
  };

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (statusEl) { statusEl.textContent = ''; statusEl.className = 'form__status'; }

    var fd = new FormData(form);
    var data = {
      name: (fd.get('name') || '').toString().trim(),
      phone: (fd.get('phone') || '').toString().replace(/\s|-/g, ''),
      date: (fd.get('date') || '').toString(),
      slot: (fd.get('slot') || '').toString(),
      service: (fd.get('service') || '').toString(),
      notes: (fd.get('notes') || '').toString().trim()
    };

    if (!validate(data)) {
      var firstBad = form.querySelector('.field.is-bad input, .field.is-bad select');
      if (firstBad) firstBad.focus();
      return;
    }

    var emailEndpoint = (form.getAttribute('data-endpoint') || '').trim();
    var hasEmail = !!emailEndpoint && emailEndpoint.indexOf('REPLACE_EMAIL') === -1;
    var btn = $('#f-submit');
    if (btn) { btn.disabled = true; btn.textContent = 'بيتم الإرسال…'; }
    form.classList.add('is-sending');

    var showDone = function () {
      form.hidden = true;
      if (doneEl) {
        doneEl.hidden = false;
        if (doneText) {
          doneText.textContent = 'شكرًا ' + data.name.split(' ')[0] + '، طلبك وصلنا: ' + data.service +
            ' يوم ' + data.date + ' (' + data.slot + '). هنكلمك على ' + data.phone + ' نأكد الميعاد.';
        }
        if (doneWa) {
          var msg = 'السلام عليكم، أنا ' + data.name + '، حجزت موعد ' + data.service + ' يوم ' + data.date + ' الساعة ' + data.slot;
          doneWa.href = 'https://wa.me/201000000000?text=' + encodeURIComponent(msg);
        }
        doneEl.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
      try {
        var saved = JSON.parse(localStorage.getItem('sc_bookings') || '[]');
        saved.push(data);
        localStorage.setItem('sc_bookings', JSON.stringify(saved.slice(-20)));
      } catch (err) { /* المتصفح ممكن يمنع التخزين */ }
    };

    var fail = function (why) {
      if (btn) { btn.disabled = false; btn.textContent = 'تأكيد الحجز'; }
      form.classList.remove('is-sending');
      if (statusEl) {
        statusEl.className = 'form__status is-err';
        statusEl.innerHTML = 'معلش، ماقدرناش نبعت الطلب (' + why + '). ' +
          '<a href="https://wa.me/201000000000?text=' + encodeURIComponent('السلام عليكم، عايز أحجز: ' + data.name + ' - ' + data.phone + ' - ' + data.service + ' - ' + data.date + ' - ' + data.slot) + '" target="_blank" rel="noopener" style="text-decoration:underline">ابعت الحجز على واتساب بدل كده</a>.';
      }
    };

    var lines = [
      'حجز جديد — عيادة سمايل كير',
      'الاسم: ' + data.name,
      'الموبايل: ' + data.phone,
      'التاريخ: ' + data.date,
      'الوقت: ' + data.slot,
      'الخدمة: ' + data.service,
      'ملاحظات: ' + (data.notes || '—')
    ].join('\n');

    /* ١) إشعار فوري لتطبيق العيادة + تأكيد إنه وصل فعلاً */
    var confirmDelivered = function (attempt) {
      return fetch(NOTIFY_URL + '/json?poll=1&since=all', { cache: 'no-store' })
        .then(function (r) { return r.text(); })
        .then(function (txt) {
          var last = txt.trim().split('\n').filter(Boolean).pop();
          var m = null;
          try { m = last ? JSON.parse(last) : null; } catch (e) { m = null; }
          if (m && m.message === lines) return true;
          if (attempt < 2) {
            return new Promise(function (res) { setTimeout(res, 700); }).then(function () { return confirmDelivered(attempt + 1); });
          }
          return false;
        })
        .catch(function () { return false; });
    };

    var deliver = function () {
      return fetch(NOTIFY_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: lines
      })
        .then(function () { return new Promise(function (res) { setTimeout(res, 900); }); })
        .then(function () { return confirmDelivered(0); })
        .catch(function () { return false; });
    };

    var jobs = [deliver()];

    /* ٢) لو الإيميل متظبط للعيادة، نبعته كمان */
    if (hasEmail) {
      jobs.push(fetch(emailEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: 'حجز جديد — عيادة سمايل كير',
          'الاسم': data.name,
          'الموبايل': data.phone,
          'التاريخ': data.date,
          'الوقت': data.slot,
          'الخدمة': data.service,
          'ملاحظات': data.notes || '—',
          _template: 'table',
          _captcha: 'false'
        })
      }).then(function (r) { return r.ok; }).catch(function () { return false; }));
    }

    Promise.all(jobs)
      .then(function (res) {
        if (res[0]) showDone();
        else fail('مشكلة في الاتصال');
      })
      .catch(function () { fail('مشكلة في الاتصال'); });
  });

  /* إعادة الفورم */
  var again = $('#doneAgain');
  if (again) {
    again.addEventListener('click', function () {
      if (doneEl) doneEl.hidden = true;
      form.hidden = false;
      form.reset();
      var btn = $('#f-submit');
      if (btn) { btn.disabled = false; btn.textContent = 'تأكيد الحجز'; }
      $$('.field', form).forEach(function (f) { f.classList.remove('is-bad'); });
      form.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    });
  }
})();

/* ---------- الهيرو 3D (تحميل مؤجل) ---------- */
(function () {
  var canvas = document.getElementById('heroCanvas');
  if (!canvas) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  if (reduce || conn.saveData) return;
  var mem = navigator.deviceMemory;
  if (typeof mem === 'number' && mem > 0 && mem < 2) return;

  var start = function () {
    import('./hero3d.js').then(function (mod) {
      try {
        var stop = mod.mount(canvas);
        canvas.classList.add('is-on');
        window.addEventListener('pagehide', stop, { once: true });
      } catch (e) { /* نسيب البوستر */ }
    }).catch(function () { /* نسيب البوستر */ });
  };

  if ('requestIdleCallback' in window) {
    requestIdleCallback(function () { setTimeout(start, 400); }, { timeout: 2500 });
  } else {
    window.addEventListener('load', function () { setTimeout(start, 600); });
  }
})();
