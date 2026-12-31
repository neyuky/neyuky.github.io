(() => {
  const screen = document.querySelector('.screen.skills');
  const find = selector => screen.querySelector(selector);
  const all = selector => [...screen.querySelectorAll(selector)];
  const tabs = all('.skill-tab');
  const panels = all('.skill-panel');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function selectTab(tab, focus = false) {
    if (tab.dataset.tab === 'edit') prepareWave();
    else pauseCut();
    for (const button of tabs) {
      const on = button === tab;
      button.classList.toggle('active', on);
      button.setAttribute('aria-selected', on);
      button.tabIndex = on ? 0 : -1;
    }
    for (const panel of panels) {
      panel.hidden = panel.id !== tab.getAttribute('aria-controls');
      panel.classList.toggle('active', !panel.hidden);
    }
    screen.dataset.skill = tab.dataset.tab;
    if (focus) tab.focus({preventScroll:true});
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      const last = tabs.length - 1;
      const directions = {
        ArrowLeft: index === 0 ? last : index - 1,
        ArrowRight: index === last ? 0 : index + 1,
        Home: 0,
        End: last
      };
      if (!Object.hasOwn(directions, event.key)) return;
      event.preventDefault();
      selectTab(tabs[directions[event.key]], true);
    });
  });

  // The three samples straddle the 60-point boundary in the NeyKey demo.
  // An intentionally strict comparison is available for the reader to test.
  const cases = all('.test-table tbody tr');
  const operator = find('.operator');
  const expected = ['Cân nhắc', 'Đáng làm', 'Đáng làm'];
  function runCases(strict) {
    const rows = cases.map((row, index) => {
      const points = Number(row.dataset.score);
      const good = strict ? points > 60 : points >= 60;
      const actual = good ? 'Đáng làm' : 'Cân nhắc';
      return {row, actual, valid: actual === expected[index]};
    });
    return {rows, passed: rows.filter(result => result.valid).length};
  }
  const below = runCases(true);
  const inclusive = runCases(false);

  function testBoundary(strict) {
    const {rows, passed} = strict ? below : inclusive;
    rows.forEach(({row, actual, valid}) => {
      row.cells[1].textContent = actual;
      row.cells[2].textContent = valid ? 'Đúng' : 'Sai';
      row.classList.toggle('is-fail', !valid);
    });
    operator.setAttribute('aria-pressed', !strict);
    operator.querySelector('span').textContent = strict ? '>' : '>=';
    operator.title = strict ? 'Thêm dấu bằng' : 'Bỏ dấu bằng';
    operator.setAttribute('aria-label', 'Tính cả mốc 60 điểm');
    const correct = passed === cases.length;
    find('.code-demo').classList.toggle('has-error', !correct);
    find('.test-result b').textContent = passed + '/' + cases.length;
    find('.test-result span').textContent = correct
      ? 'Cả ba ca đều khớp. Bấm vào >= để thử bỏ dấu bằng.'
      : 'Dấu > bỏ sót từ khóa đúng 60 điểm. Bấm lần nữa để sửa.';
  }
  operator.addEventListener('click', () => testBoundary(operator.getAttribute('aria-pressed') === 'true'));
  testBoundary(false);

  // Sample handoffs, not records copied from a client's workspace.
  const route = all('[data-brief]');
  const nextButton = find('#brief-next');
  const brief = find('#brief-sheet');
  const fields = ['file','owner','note','first','before','last','after'].map(id => find('#brief-' + id));
  const handoffs = [
    fields.map(el => el.textContent),
    ['xep-loai.js', 'Agent lập trình', 'So sánh trực tiếp với 60. Điều kiện phải tính cả trường hợp vừa đúng ngưỡng.',
      '>', 'Bỏ sót 60', '≥', 'Tính cả 60'],
    ['kiem-thu.md', 'Agent kiểm thử', 'Thử 59,9, 60 và 60,1 với cả hai điều kiện. Chỉ từ khóa đúng 60 điểm đổi nhóm.',
      below.passed + '/' + cases.length, 'Khi dùng >', inclusive.passed + '/' + cases.length, 'Khi dùng ≥'],
    ['duyet.md', 'Neyuky', 'Mình đọc phần code đã sửa, chạy lại ba ca và đối chiếu với nhãn trên giao diện.',
      inclusive.passed + '/' + cases.length, 'Ca đạt', '', '']
  ];
  let step = 0;
  function selectStep(index) {
    step = index;
    route.forEach((node, i) => node.setAttribute('aria-pressed', i === step));
    fields.forEach((el, i) => el.textContent = handoffs[step][i]);
    const next = route[step + 1];
    brief.classList.toggle('is-approved', !next);
    nextButton.querySelector('span').textContent = next ? 'Tiếp theo' : '';
    nextButton.querySelector('b').textContent = next ? next.textContent.trim() : 'Thử nghiệm ở tab Dev';
    if (!reduced.matches) {
      brief.getAnimations().forEach(animation => animation.cancel());
      brief.animate([{transform:'translate(5px, -4px) rotate(1.4deg)'}, {transform:'none'}],
        {duration:220, easing:'ease-out'});
    }
  }
  route.forEach((button, i) => button.addEventListener('click', () => selectStep(i)));
  nextButton.addEventListener('click', () => {
    if (step + 1 < route.length) return selectStep(step + 1);
    testBoundary(false);
    selectTab(find('#skill-dev'), true);
    if (find('.skill-tabs').getBoundingClientRect().top < 0) {
      find('.skill-tabs').scrollIntoView({block:'start',behavior: reduced.matches ? 'instant' : 'smooth'});
    }
  });

  const covers = all('[data-cover]');
  const scale = find('.scale-toggle');
  covers.forEach(button => button.addEventListener('click', () => {
    const name = button.dataset.cover;
    covers.forEach(option => option.setAttribute('aria-pressed', option === button));
    find('.cover use').setAttribute('href', '#cover-' + name);
    find('#shot-cover').setAttribute('href', '#cover-' + name);
    find('#cut-cover-label').textContent = name === 'number' ? 'Bìa A' : 'Bìa B';
    find('#art-note').textContent = name === 'number'
      ? 'Mình chọn A cho video giải thích điểm số. Số 60 vẫn nổi bật khi thu nhỏ.'
      : 'B đưa câu hỏi lên trước. Mình dùng bố cục này khi muốn khơi gợi tranh luận.';
  }));
  scale.addEventListener('click', () => {
    const small = find('.artboard').classList.toggle('is-small');
    scale.setAttribute('aria-pressed', small);
    scale.title = small ? 'Xem thumbnail cỡ lớn' : 'Xem thumbnail ở chiều rộng 160 px';
  });

  // A single six-second cut, including two noise sweeps and paper taps.
  // The waveform is drawn from the same samples we play on explicit opt-in.
  const fps = 30;
  const seek = find('.cut-seek');
  const end = Number(seek.max);
  const play = find('.play-cut');
  const audioButton = find('.sound-toggle');
  const captions = find('.caption-toggle');
  const demo = find('.edit-demo');
  const rate = 22050;
  let frame = 0, animation = null, origin = 0;
  let audioContext, buffer, source, sound = false;

  function soundEffects() {
    const track = new Float32Array(rate * end / fps);
    function noise(at, length, strength, sweep) {
      let low = 0;
      const start = Math.round(at * rate);
      const count = Math.floor(length * rate);
      for (let i = 0; i < count; i++) {
        const t = i / count;
        const envelope = sweep ? Math.sin(t * Math.PI) ** 2 : Math.exp(-8 * t);
        low += (Math.random() * 2 - 1 - low) * (sweep ? 0.06 + 0.26 * t : 0.34);
        track[start + i] += strength * low * envelope;
      }
    }
    noise(0.06, .13, .48, false);
    noise(1.70, .42, .38, true);
    noise(2, .14, .48, false);
    noise(2.35, .26, .56, false);
    noise(2.37, .18, .31, false);
    noise(3.68, .49, .48, true);
    noise(4, .21, .46, false);
    return track;
  }
  let samples;
  function prepareWave() {
    if (samples) return;
    samples = soundEffects();
    const lines = [];
    const chunk = Math.floor(samples.length / 300);
    for (let i = 0; i < 300; i++) {
      let peak = 0;
      for (let s = i * chunk; s < (i + 1) * chunk; s++) peak = Math.max(peak, Math.abs(samples[s]));
      const size = Math.min(12, 1 + Math.round(peak * 36));
      lines.push('M' + (i * 2 + 1) + ' ' + (12 - size) + 'v' + (2 * size));
    }
    find('.cut-wave path').setAttribute('d', lines.join(''));
  }

  let audioRequest = 0;
  function stopSound() {
    audioRequest++;
    if (source) {
      source.stop();
      source.disconnect();
      source = null;
    }
    if (audioContext) audioContext.suspend().catch(() => {});
  }
  async function syncSound() {
    if (!sound || animation === null || frame >= end) return;
    const request = ++audioRequest;
    const message = find('.sound-message');
    message.textContent = '';
    try {
      if (!audioContext) {
        audioContext = new AudioContext();
        buffer = audioContext.createBuffer(1, samples.length, rate);
        buffer.copyToChannel(samples, 0);
      }
      await audioContext.resume();
      if (request !== audioRequest || !sound || animation === null) return;
      source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.start(0, frame / fps);
    } catch {
      if (request !== audioRequest) return;
      setSound(false);
      message.textContent = 'Trình duyệt chưa phát được âm thanh. Bạn vẫn có thể xem và tua hình.';
    }
  }
  function setSound(on) {
    sound = on;
    audioButton.setAttribute('aria-pressed', on);
    audioButton.title = on ? 'Tắt âm thanh chuyển cảnh' : 'Bật âm thanh chuyển cảnh';
    if (on) syncSound();
    else stopSound();
  }
  audioButton.addEventListener('click', () => setSound(!sound));

  const shots = [find('#shot-low'),find('#shot-high'),find('#shot-cover')];
  const subtitles = ['59,9 điểm. Vẫn cần cân nhắc.', 'Đủ 60 điểm. Đáng làm.', ''];
  const subline = find('.subline');
  const clock = find('.cut-time b');
  const lanes = find('.cut-lanes');
  const low = find('#cut-low'), lines = find('#cut-lines');
  const high = find('#cut-high'), stamp = find('#cut-stamp');
  let currentShot = -1;
  const ease = t => 1 - (1 - Math.min(1,Math.max(0,t))) ** 3;
  function drawCut(next) {
    frame = next;
    const shot = Math.min(2, Math.floor(frame / 60));
    if (shot !== currentShot) {
      shots.forEach((node, i) => node.setAttribute('display', i === shot ? 'inline' : 'none'));
      subline.textContent = subtitles[shot];
      currentShot = shot;
    }
    subline.hidden = !subtitles[shot] || demo.classList.contains('no-cc');
    const f = frame - shot * 60;
    if (!reduced.matches) {
      if (shot === 0) {
        const shift = ease((f - 48) / 15);
        low.setAttribute('transform', 'translate(' + (408 - 72 * shift) + ' 216) rotate(-6) scale(' + (.96 + .002 * f) + ')');
        lines.setAttribute('transform', 'translate(' + (f - 30) + ' 0)');
      } else if (shot === 1) {
        const scale = 1.18 - .18 * ease(f / 8);
        high.setAttribute('transform', 'translate(400 225) scale(' + scale + ') translate(-400 -225)');
        stamp.setAttribute('transform', 'translate(0 ' + (250 * (1 - ease((f - 5) / 6))) + ') rotate(-6 402 327)');
      } else {
        const scale = 1.02 - .02 * ease(f / 20);
        shots[2].setAttribute('transform', 'translate(400 225) scale(' + scale + ') translate(-400 -225)');
      }
    }
    clock.textContent = '0:0' + Math.floor(frame / fps);
    seek.value = frame;
    seek.setAttribute('aria-valuetext', (frame / fps).toFixed(2) + ' giây trên 6 giây');
    lanes.style.setProperty('--elapsed', 100 * frame / end + '%');
  }
  function playing(active) {
    const label = active ? 'Tạm dừng' : frame === end ? 'Phát lại đoạn dựng' : 'Phát đoạn dựng';
    play.setAttribute('aria-label', label);
    play.title = label;
    play.querySelector('path').setAttribute('d', active ? 'M5 4h5v16H5zM14 4h5v16h-5z' : 'M6 3L21 12 6 21Z');
  }
  function pauseCut() {
    if (animation === null) return;
    cancelAnimationFrame(animation);
    animation = null;
    stopSound();
    playing(false);
  }
  function tick(now) {
    const next = Math.min(end, Math.max(0, Math.floor((now - origin) * fps / 1000)));
    if (next !== frame) drawCut(next);
    if (next === end) return pauseCut();
    animation = requestAnimationFrame(tick);
  }
  play.addEventListener('click', () => {
    if (animation !== null) return pauseCut();
    if (frame === end) drawCut(0);
    origin = performance.now() - frame * 1000 / fps;
    animation = requestAnimationFrame(tick);
    playing(true);
    syncSound();
  });
  captions.addEventListener('click', () => {
    const off = demo.classList.toggle('no-cc');
    captions.setAttribute('aria-pressed', !off);
    drawCut(frame);
  });
  seek.addEventListener('input', () => {
    pauseCut();
    drawCut(seek.valueAsNumber);
    playing(false);
  });
  reduced.addEventListener('change', () => {
    pauseCut();
    high.removeAttribute('transform');
    shots[2].removeAttribute('transform');
    lines.removeAttribute('transform');
    low.setAttribute('transform', 'translate(408 216) rotate(-6)');
    stamp.setAttribute('transform', 'rotate(-6 402 327)');
    drawCut(frame);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseCut(); });
  window.addEventListener('pagehide', pauseCut);
  // Reduced motion skips the transition classes on body. Watch the screen itself too.
  const exitObserver = new MutationObserver(() => {
    if (!screen.classList.contains('active') || document.body.classList.contains('scene-transitioning')) pauseCut();
  });
  for (const target of [screen, document.body]) {
    exitObserver.observe(target, {attributes:true, attributeFilter:['class']});
  }
  drawCut(0);
})();
