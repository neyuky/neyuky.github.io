(() => {
  const about = document.querySelector('.about');
  const tabs = [...about.querySelectorAll('[role="tab"]')];

  const play = about.querySelector('.type-play');
  const signature = about.querySelector('.signature-play');
  const stage = about.querySelector('#signature-stage');
  const seek = about.querySelector('.type-seek');
  const clock = about.querySelector('.type-clock b');
  const wheel = [...about.querySelector('.type-wheel').children];
  const selection = about.querySelector('.type-selection');
  const typedName = about.querySelector('.typed-name');
  const caret = about.querySelector('.code-caret');
  const fps = 30;
  const lastFrame = Number(seek.max);
  let frame = 0;
  let animation = null;

  // Project the wordmark around a horizontal drum, culling the back faces.
  function roll(phase) {
    wheel.forEach((row, i) => {
      const angle = 2 * Math.PI * (i / wheel.length - phase * 0.5);
      const depth = Math.cos(angle);
      row.style.display = depth > 0.01 ? '' : 'none';
      if (depth <= 0.01) return;
      const width = 0.66 + 0.4 * depth;
      const y = Math.sin(angle) * 173;
      row.setAttribute('transform', 'translate(0 '+y+') scale('+width+' '+(depth * 0.79)+')');
      const intensity = Math.max(0, (depth - 0.925) / 0.075);
      row.setAttribute('fill', 'rgba(249,248,255,'+intensity+')');
      row.setAttribute('stroke', depth > 0.94 ? '#fff' : y < 0 ? '#9f87ff' : '#42d5ff');
    });
  }

  function resizeType(phase) {
    const drag = (1 - Math.cos(phase * Math.PI * 2)) / 2;
    const size = 0.94 - 0.21 * drag;
    const tilt = -7 + 13 * drag;
    selection.setAttribute('transform', 'translate(360 218) rotate(' + tilt + ') scale(' + size + ')');
  }

  function typeScene(phase) {
    // Keep the full name on both ends of the timeline and allow arbitrary seeking.
    const count = Math.min(6, Math.max(0, Math.round(Math.abs(phase - 0.4) * 18)));
    if (typedName.textContent.length !== count) typedName.textContent = 'NEYUKY'.slice(0, count);
    caret.setAttribute('opacity', phase > 0.78 && phase < 0.91 ? '0' : '1');
  }

  const studies = {dev:roll, design:resizeType, edit:typeScene};
  function draw(next) {
    frame = next;
    const phase = frame / lastFrame;
    studies[about.dataset.role](phase);
    seek.value = frame;
    seek.style.setProperty('--progress', (phase * 100) + '%');
    seek.setAttribute('aria-valuetext', (frame / fps).toFixed(2) + ' giây trên 4 giây');
    clock.textContent = '0:0' + Math.floor(frame / fps);
  }

  function setPlaying(active) {
    signature.setAttribute('aria-label', active ? 'Tạm dừng chữ ký 4 giây' : 'Phát chữ ký 4 giây');
    signature.querySelector('path').setAttribute('d', active ? 'M3 2h4v12H3ZM9 2h4v12H9Z' : 'M4 2L14 8L4 14Z');
    const label = active ? 'Tạm dừng' : 'Phát chuyển động chữ';
    play.title = label;
    play.setAttribute('aria-label', label);
    play.querySelector('path').setAttribute('d', active ? 'M5 4h5v16H5ZM14 4h5v16h-5Z' : 'M6 3L21 12L6 21Z');
  }
  function pause() {
    if (animation === null) return;
    cancelAnimationFrame(animation);
    animation = null;
    setPlaying(false);
  }

  function togglePlayback() {
    if (animation !== null) return pause();
    if (frame === lastFrame) draw(0);
    const start = performance.now() - frame * 1000 / fps;
    function tick(now) {
      const next = Math.min(lastFrame, Math.max(0, Math.floor((now - start) * fps / 1000)));
      if (next !== frame) draw(next);
      if (next === lastFrame) return pause();
      animation = requestAnimationFrame(tick);
    }
    setPlaying(true);
    animation = requestAnimationFrame(tick);
  }
  play.addEventListener('click', togglePlayback);
  signature.addEventListener('click', () => {
    if (animation === null && stage.getBoundingClientRect().bottom > window.innerHeight) {
      stage.scrollIntoView({block:'center',behavior:'instant'});
    }
    togglePlayback();
  });
  seek.addEventListener('pointerdown', pause);
  seek.addEventListener('input', () => {
    pause();
    draw(seek.valueAsNumber);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new MutationObserver(() => {
    if (!about.classList.contains('active')) pause();
  }).observe(about, {attributes:true,attributeFilter:['class']});
  draw(0);

  function selectRole(index) {
    about.dataset.role = tabs[index].id.slice('role-'.length);
    pause();
    draw(0);
    tabs.forEach((tab, j) => {
      const active = j === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectRole(index));
    tab.addEventListener('keydown', event => {
      const next = {ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:tabs.length - 1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const pos = (next + tabs.length) % tabs.length;
      selectRole(pos);
      tabs[pos].focus();
    });
  });

  const channels = [...document.querySelectorAll('.channel')];
  const pass = document.querySelector('#contact-pass');
  const passArea = pass.closest('.pass-area');
  const passIcon = pass.querySelector('.pass-ticket use');
  const qr = pass.querySelector('#address-qr');
  const copy = pass.querySelector('.copy-link');
  const manual = pass.querySelector('.manual-copy');
  const label = copy.querySelector('span');
  let selected = channels[0];
  let resetLabel;
  const isMail = channel => channel.dataset.channel === 'gmail';
  const labelFor = channel => isMail(channel) ? 'Chép địa chỉ email' : 'Chép link ' + channel.querySelector('strong').textContent;

  channels.forEach((channel, i) => {
    const button = channel.querySelector('button');
    button.addEventListener('click', () => {
      selected = channel;
      passArea.dataset.network = channel.dataset.channel;
      passIcon.setAttribute('href', '#network-' + channel.dataset.channel);
      clearTimeout(resetLabel);
      manual.hidden = true;
      const name = channel.querySelector('strong').textContent;
      qr.src = 'assets/qr-' + channel.dataset.channel + '.svg';
      qr.alt = 'Mã QR ' + name + ' của Neyuky';
      pass.querySelector('#pass-name').textContent = name;
      pass.querySelector('#pass-handle').textContent = channel.querySelector('small').textContent;
      pass.querySelector('#pass-no').textContent = String(i + 1).padStart(2, '0');
      label.textContent = labelFor(channel);
      channels.forEach(item => {
        item.toggleAttribute('data-selected', item === channel);
        item.querySelector('button').setAttribute('aria-pressed', String(item === channel));
      });
      if (matchMedia('(max-width: 760px)').matches) {
        pass.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
      }
    });
  });
  copy.addEventListener('click', async () => {
    const channel = selected;
    const value = isMail(channel) ? channel.querySelector('small').textContent : channel.querySelector('a').href;
    clearTimeout(resetLabel);
    try {
      await navigator.clipboard.writeText(value);
      if (channel !== selected) return;
      label.textContent = isMail(channel) ? 'Đã chép địa chỉ email' : 'Đã chép liên kết';
      resetLabel = setTimeout(() => { label.textContent = labelFor(selected); }, 1800);
    } catch {
      if (channel !== selected) return;
      manual.hidden = false;
      manual.value = value;
      manual.focus();
      manual.select();
      label.textContent = 'Sao chép địa chỉ bên dưới';
    }
  });
})();
