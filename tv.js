(function () {
  var NAME = 'Emmanuel';
  var $ = function (id) { return document.getElementById(id); };
  var load = function (k, d) { try { return JSON.parse(localStorage.getItem('tv.' + k)) || d; } catch (e) { return d; } };
  var save = function (k, v) { localStorage.setItem('tv.' + k, JSON.stringify(v)); };
  var el = function (tag, text) { var n = document.createElement(tag); n.textContent = text; return n; };
  var today = function () { return new Date().toDateString(); };

  // ---- icons ----
  var CLOUD = '<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 11.5 3.3 3.3 0 0 0 7 18z"/>';
  var ICONS = {
    clear: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    night: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    cloud: CLOUD,
    fog: '<path d="M4 9h16M3 13h18M5 17h14"/>',
    rain: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M8 18l-1 3M13 18l-1 3M18 18l-1 3"/>',
    snow: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M8 19h.01M12 21h.01M16 19h.01"/>',
    storm: '<g transform="translate(0 -3)">' + CLOUD + '</g><path d="M13 15l-3 4h4l-3 4"/>'
  };
  function icon(kind) {
    var s = el('span', ''); // fixed markup from ICONS only, never outside data
    s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[kind] + '</svg>';
    return s;
  }

  // ---- clock and word of the day ----
  function tick() {
    var d = new Date();
    $('clock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    $('date').textContent = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    var lagos = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' }).split(/\s/);
    $('lagos-time').textContent = lagos[0];
    $('lagos-time').appendChild(el('small', lagos[1]));
    var there = d.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }), here = d.toLocaleDateString('en-CA');
    $('lagos-day').textContent = there > here ? ' · Tomorrow' : there < here ? ' · Yesterday' : '';
    var h = d.getHours();
    $('greeting').textContent = (h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + ', ' + NAME;
    var day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
    var w = WORDS[day % WORDS.length];
    $('word').textContent = w[0];
    $('meaning').textContent = w[1];
    $('example').textContent = w[2];
  }
  tick();
  setInterval(tick, 1000);

  // ---- weather ----
  // Add ?weather=snow (or rain, storm, fog, cloud, clear) to the address to preview a look.
  var preview = (/[?&]weather=(clear|cloud|fog|rain|snow|storm)\b/.exec(location.search) || [])[1];
  var sky = { kind: preview || 'clear', night: false };
  function kindOf(code) {
    if (code >= 95) return 'storm';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 51) return 'rain';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 2) return 'cloud';
    return 'clear';
  }
  var NAMES = { clear: 'Clear', cloud: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm' };
  function column(title, kind, main, sub) {
    var c = el('div', '');
    c.appendChild(el('div', title));
    c.appendChild(icon(kind));
    c.appendChild(el('b', main));
    c.appendChild(el('div', sub));
    return c;
  }
  function weather() {
    var city = load('city', null);
    if (!city) return;
    $('place').textContent = city.name;
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + city.lat + '&longitude=' + city.lon +
      '&current=temperature_2m,apparent_temperature,weather_code,is_day,wind_speed_10m' +
      '&hourly=temperature_2m,weather_code,precipitation_probability' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=7')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (w) {
        var c = w.current;
        sky.kind = preview || kindOf(c.weather_code);
        sky.night = !c.is_day;
        $('temp').textContent = Math.round(c.temperature_2m) + '°';
        $('cond').textContent = NAMES[kindOf(c.weather_code)];
        $('icon').textContent = '';
        $('icon').appendChild(icon(!c.is_day && kindOf(c.weather_code) === 'clear' ? 'night' : kindOf(c.weather_code)));
        $('detail').textContent = 'Feels like ' + Math.round(c.apparent_temperature) + '° · Wind ' + Math.round(c.wind_speed_10m) + ' km/h';
        var h = w.hourly, start = 0;
        while (start < h.time.length - 1 && h.time[start] < c.time.slice(0, 13)) start++;
        $('hours').textContent = '';
        for (var i = start; i < start + 6 && i < h.time.length; i++) {
          $('hours').appendChild(column(i === start ? 'Now' : h.time[i].slice(11, 16), kindOf(h.weather_code[i]),
            Math.round(h.temperature_2m[i]) + '°', (h.precipitation_probability[i] || 0) + '%'));
        }
        var d = w.daily;
        $('days').textContent = '';
        d.time.forEach(function (t, j) {
          $('days').appendChild(column(j === 0 ? 'Today' : new Date(t + 'T12:00').toLocaleDateString([], { weekday: 'short' }),
            kindOf(d.weather_code[j]), Math.round(d.temperature_2m_max[j]) + '° / ' + Math.round(d.temperature_2m_min[j]) + '°',
            (d.precipitation_probability_max[j] || 0) + '%'));
        });
      })
      .catch(function () { $('detail').textContent = 'Weather unavailable, retrying'; });
  }
  weather();
  setInterval(weather, 10 * 60000);

  // ---- animated background ----
  var cv = $('sky'), g = cv.getContext('2d'), drops = [];
  for (var i = 0; i < 220; i++) drops.push({ x: Math.random(), y: Math.random(), s: .4 + Math.random() });
  var COLORS = { clear: ['#1565c0', '#64b5f6'], cloud: ['#455a64', '#90a4ae'], fog: ['#607d8b', '#b0bec5'],
    rain: ['#1c2b3a', '#4a6274'], snow: ['#37506b', '#9fb6cc'], storm: ['#12121f', '#3b3b55'] };
  function circle(x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // One photo per kind of weather in bg/. The painted gradient stays if it can't load.
  var wanted = '', photo = false;
  function background() {
    var name = sky.night && (sky.kind === 'clear' || sky.kind === 'cloud') ? 'night' : sky.kind;
    if (name === wanted) return;
    wanted = name; photo = false;
    $('photo').style.backgroundImage = '';
    var img = new Image();
    img.onload = function () {
      if (name !== wanted) return;
      photo = true;
      $('photo').style.backgroundImage = 'url(' + img.src + ')';
    };
    img.src = 'bg/' + name + '.jpg';
  }
  function draw(t) {
    background();
    document.body.classList.toggle('photo', photo);
    var W = cv.width = 960, H = cv.height = 540, k = sky.kind;
    var colors = sky.night && (k === 'clear' || k === 'cloud') ? ['#050a1f', '#1d2b55'] : COLORS[k];
    var fill = g.createLinearGradient(0, 0, 0, H);
    fill.addColorStop(0, colors[0]); fill.addColorStop(1, colors[1]);
    if (!photo) { g.fillStyle = fill; g.fillRect(0, 0, W, H); }
    if (k === 'clear' && !photo) {
      if (sky.night) drops.forEach(function (d, i) { circle(d.x * W, d.y * H, d.s, 'rgba(255,255,255,' + (.4 + .4 * Math.sin(t / 700 + i)) + ')'); });
      circle(W * .72, H * .16, 36, sky.night ? '#e8ecf5' : '#ffd54a');
    }
    if (k === 'cloud' || k === 'fog') {
      var fog = k === 'fog';
      drops.slice(0, fog ? 14 : 9).forEach(function (d) {
        var x = ((d.x * W + t * .012 * d.s) % (W + 500)) - 250, y = d.y * H * (fog ? 1 : .35), r = (fog ? 190 : 130) * d.s;
        var puff = g.createRadialGradient(x, y, 0, x, y, r);
        puff.addColorStop(0, 'rgba(235,240,245,' + (fog ? .28 : .2) + ')');
        puff.addColorStop(1, 'rgba(235,240,245,0)');
        g.fillStyle = puff; g.fillRect(x - r, y - r, 2 * r, 2 * r);
      });
    }
    if (k === 'rain' || k === 'storm') {
      g.strokeStyle = 'rgba(210,230,255,.65)'; g.lineWidth = 1.3; g.beginPath();
      drops.forEach(function (d) {
        var x = d.x * (W + 60), y = (d.y * H + t * .7 * d.s) % H;
        g.moveTo(x, y); g.lineTo(x - 5 * d.s, y + 24 * d.s);
      });
      g.stroke();
      if (k === 'storm' && t % 6000 < 90) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, 0, W, H); }
    }
    if (k === 'snow') { // bigger flakes fall faster, which gives some depth
      drops.forEach(function (d, i) {
        circle(d.x * W + 22 * d.s * Math.sin(t / 1100 + i), (d.y * H + t * .05 * d.s) % H, .6 + 2.4 * d.s * d.s, 'rgba(255,255,255,.9)');
      });
    }
  }
  var last = 0;
  (function frame(t) {
    if (t - last > 33) { last = t; draw(t); } // about 30 fps to go easy on the TV
    requestAnimationFrame(frame);
  })(100);

  // ---- tasks, notes and messages from the phone ----
  function code() {
    var c = load('code', null);
    if (!c) {
      var abc = 'abcdefghjkmnpqrstuvwxyz23456789';
      c = Array.from(crypto.getRandomValues(new Uint8Array(12)), function (n) { return abc[n % abc.length]; }).join('');
      save('code', c);
    }
    return c;
  }
  function tasks() {
    var t = load('tasks', null);
    return t && t.day === today() ? t.items : [];
  }
  function show() {
    var list = tasks();
    $('tasks').textContent = '';
    list.forEach(function (x) { $('tasks').appendChild(el('li', x)); });
    $('tasks-card').hidden = !list.length;
    var note = load('note', '').trim();
    $('note').textContent = note;
    $('note-card').hidden = !note;
  }
  var hide;
  function apply(part, m) {
    // Both relays deliver everything, so ignore anything not newer than what we have.
    if (!(m.ts > load('ts.' + part, 0))) return;
    save('ts.' + part, m.ts);
    if (part === 'tasks') save('tasks', { day: String(m.day), items: (m.items || []).map(String) });
    else if (part === 'note') save('note', String(m.v));
    else if (part === 'msg') {
      $('banner').textContent = String(m.v);
      $('banner').hidden = false;
      clearTimeout(hide);
      hide = setTimeout(function () { $('banner').hidden = true; }, 30000);
    }
    show();
  }
  keysFor(code()).then(function (k) {
    BROKERS.forEach(function (url) {
      var c = mqtt.connect(url, { reconnectPeriod: 5000 });
      c.on('connect', function () { c.subscribe(k.topic + '/+', { qos: 1 }); });
      c.on('error', function () {});
      c.on('message', function (topic, bytes) {
        unseal(k.key, bytes).then(function (m) { apply(topic.split('/').pop(), m); }).catch(function () {});
      });
    });
  });
  show();
  setInterval(show, 60000);

  // ---- ambient mode: just the sky and clock; any key or click leaves it ----
  var ambient = function () { return document.body.classList.contains('ambient'); };
  function leave(e) {
    if (!ambient()) return;
    document.body.classList.remove('ambient');
    $('open-ambient').focus();
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  document.addEventListener('keydown', leave, true);
  document.addEventListener('click', leave, true);
  $('open-ambient').onclick = function () { document.body.classList.add('ambient'); this.blur(); };

  // ---- settings ----
  $('code').textContent = code();
  // Under TizenBrew the TV loads this from itself, so the phone needs the public address.
  var repo = /\/module\/gh%2F([^%@\/]+)%2F([^%@\/]+)/i.exec(location.pathname);
  $('send-url').textContent = repo ? 'https://' + repo[1] + '.github.io/' + repo[2] + '/send.html'
    : new URL('send.html', location.href).href;

  // Move between controls with the remote's arrows.
  document.addEventListener('keydown', function (e) {
    var step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    var root = $('settings').open ? $('settings') : document;
    var all = Array.from(root.querySelectorAll('button, input'));
    var at = all.indexOf(document.activeElement);
    all[at < 0 ? 0 : (at + step + all.length) % all.length].focus();
    e.preventDefault();
  });
  $('open-settings').onclick = function () { $('settings').showModal(); };
  $('close-settings').onclick = function () { $('settings').close(); };
  $('city-form').onsubmit = function (e) {
    e.preventDefault();
    $('matches').textContent = 'Searching…';
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&name=' + encodeURIComponent($('city').value.trim()))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        $('matches').textContent = j.results ? '' : 'No match';
        (j.results || []).forEach(function (r) {
          var b = el('button', [r.name, r.admin1, r.country].filter(Boolean).join(', '));
          b.onclick = function () {
            save('city', { name: r.name, lat: r.latitude, lon: r.longitude });
            $('matches').textContent = '';
            $('settings').close();
            weather();
          };
          $('matches').appendChild(b);
        });
      })
      .catch(function () { $('matches').textContent = 'Search failed'; });
  };
  if (!load('city', null)) $('settings').showModal();
  else $('open-settings').focus();
})();
