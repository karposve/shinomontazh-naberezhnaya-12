/* запись: услуга, день, время -> текст -> копируется и открывается Telegram; мобильная панель связи */
(function () {
  var form = document.querySelector('[data-booking]');
  if (form) {
    var daysBox = form.querySelector('[data-days]'), timesBox = form.querySelector('[data-times]'), bubble = form.querySelector('[data-bubble]');
    var wd = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], mon = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    var slots = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
    var today = new Date(), i, d, label;
    for (i = 0; i < 7; i++) {
      d = new Date(today); d.setDate(today.getDate() + i);
      label = i === 0 ? 'Сегодня' : i === 1 ? 'Завтра' : wd[d.getDay()] + ', ' + d.getDate();
      daysBox.insertAdjacentHTML('beforeend', '<label class="chip"><input type="radio" name="day" value="' + i + '" data-full="' + (i < 2 ? label.toLowerCase() + ', ' : '') + d.getDate() + ' ' + mon[d.getMonth()] + '"' + (i === 0 ? ' checked' : '') + '><span>' + label + '</span></label>');
    }
    var drawTimes = function () {
      var first = daysBox.querySelector('input:checked').value === '0', nowH = today.getHours() + today.getMinutes() / 60, free = true;
      timesBox.innerHTML = '';
      slots.forEach(function (t) {
        var past = first && parseInt(t, 10) <= nowH + 1;
        timesBox.insertAdjacentHTML('beforeend', '<label class="chip"' + (past ? ' aria-disabled="true"' : '') + '><input type="radio" name="time" value="' + t + '"' + (past ? ' disabled' : free ? ' checked' : '') + '><span>' + t + '</span></label>');
        if (!past) free = false;
      });
      if (!timesBox.querySelector('input:checked')) timesBox.insertAdjacentHTML('beforeend', '<p class="none">На сегодня время вышло – выберите другой день.</p>');
    };
    var text = '';
    var build = function () {
      var s = form.querySelector('[name=service]:checked'), day = form.querySelector('[name=day]:checked'), t = form.querySelector('[name=time]:checked'), car = form.querySelector('[name=car]').value.trim();
      text = 'Здравствуйте! Хочу записаться: ' + (s ? s.value : 'услуга') + ', ' + (day ? day.dataset.full : '') + (t ? ' в ' + t.value : '') + '.' + (car ? ' Машина: ' + car + '.' : '') + ' Пишу с сайта.';
      bubble.textContent = text;
    };
    drawTimes(); build();
    form.addEventListener('change', function (e) { if (e.target.name === 'day') drawTimes(); build(); });
    form.addEventListener('input', build);
    form.querySelector('[data-send]').addEventListener('click', function () {
      build();
      var note = form.querySelector('[data-copied]');
      var done = function () { note.hidden = false; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else done();
      window.open(document.body.dataset.tg, '_blank', 'noopener');
    });
  }

  var dock = document.querySelector('.dock'), hero = document.querySelector('.hero .actions'), end = document.querySelector('#zapis');
  if (!dock || !hero || !('IntersectionObserver' in window)) { if (dock) dock.classList.add('on'); return; }
  var heroOut = false, endIn = false;
  function set() { dock.classList.toggle('on', heroOut && !endIn); }
  new IntersectionObserver(function (e) { heroOut = !e[0].isIntersecting && e[0].boundingClientRect.top < 0; set(); }).observe(hero);
  new IntersectionObserver(function (e) { endIn = e[0].isIntersecting; set(); }, { threshold: 0.15 }).observe(end);
})();

/* карусель фото: стрелки, счётчик, полоса, перетаскивание мышью, клавиши ←/→, тихая автопрокрутка до первого касания */
(function () {
  document.querySelectorAll('[data-carousel]').forEach(function (box) {
    var sec = box.closest('section') || document, track = box.querySelector('[data-track]'), slides = [].slice.call(track.children);
    var prev = sec.querySelector('[data-prev]'), next = sec.querySelector('[data-next]'), count = sec.querySelector('[data-count]'), bar = sec.querySelector('[data-bar]'), dots = sec.querySelector('[data-dots]');
    var pos = 0, st, n = slides.length, user = false, hover = false, seen = false;
    var x0 = function () { return slides[0].offsetLeft; };
    var max = function () { return track.scrollWidth - track.clientWidth; };
    var cur = function () {
      if (track.scrollLeft >= max() - 4) return n - 1;
      var sl = track.scrollLeft, best = 0;
      slides.forEach(function (s, i) { if (s.offsetLeft - x0() <= sl + 8) best = i; });
      return best;
    };
    var go = function (i) {
      i = Math.max(0, Math.min(n - 1, i)); pos = i; clearTimeout(st); st = setTimeout(function () { pos = cur(); }, 700);
      track.scrollTo({ left: slides[i].offsetLeft - x0(), behavior: 'smooth' });
    };
    if (dots) slides.forEach(function (s, i) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Фото ' + (i + 1));
      b.addEventListener('click', function () { user = true; go(i); }); dots.appendChild(b);
    });
    var paint = function () {
      var i = cur(), m = max();
      if (count) count.textContent = (i + 1) + ' / ' + n;
      if (bar) bar.style.width = (m > 0 ? Math.max(100 / n, track.scrollLeft / m * 100) : 100) + '%';
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= m - 4;
      if (dots) [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); });
    };
    var t, se; track.addEventListener('scroll', function () { cancelAnimationFrame(t); t = requestAnimationFrame(paint); clearTimeout(se); se = setTimeout(function () { pos = cur(); }, 160); }, { passive: true });
    window.addEventListener('resize', paint);
    if (prev) prev.addEventListener('click', function () { user = true; go(pos - 1); });
    if (next) next.addEventListener('click', function () { user = true; go(pos + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); user = true; go(cur() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); user = true; go(cur() - 1); }
    });
    ['touchstart', 'wheel'].forEach(function (ev) { track.addEventListener(ev, function () { user = true; }, { passive: true }); });
    // перетаскивание мышью
    var down = false, sx = 0, ss = 0, moved = false;
    track.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; down = true; moved = false; sx = e.clientX; ss = track.scrollLeft; user = true; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return; var dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 4) { moved = true; track.classList.add('drag'); }
      if (moved) track.scrollLeft = ss - dx;
    });
    window.addEventListener('pointerup', function () {
      if (!down) return; down = false;
      if (moved) {
        var l = track.scrollLeft, best = 0, d = Infinity;
        slides.forEach(function (s, i) { var k = Math.abs(s.offsetLeft - x0() - l); if (k < d) { d = k; best = i; } });
        track.classList.remove('drag'); track.scrollLeft = l; go(best);
      }
    });
    track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    box.addEventListener('mouseenter', function () { hover = true; });
    box.addEventListener('mouseleave', function () { hover = false; });
    // автопрокрутка: только пока карусель на экране, без наведения и до первого касания; отключена при «меньше движения»
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }, { threshold: 0.5 }).observe(box);
    if (!calm) setInterval(function () {
      if (user || hover || !seen || document.hidden) return;
      if (track.scrollLeft >= max() - 4) track.scrollTo({ left: 0, behavior: 'smooth' }); else go(cur() + 1);
    }, 4000);
    paint();
  });
})();
