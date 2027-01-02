(() => {
  const root = document.querySelector('.screen.projects');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const all = selector => [...root.querySelectorAll(selector)];
  const tabs = all('.work-tabs button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = element => !motion.matches && root.classList.contains('active') &&
    !document.hidden && !element.closest('[hidden]') && typeof element.animate === 'function';

  function enter(node) {
    if (motion.matches || typeof node.animate !== 'function') return;
    node.animate([{transform:'translateY(5px)', opacity:.7}, {transform:'none', opacity:1}],
      {duration:155, easing:'ease-out'});
  }

  function selectCraft(craft) {
    if (craft !== 'design') closeBook();
    if (craft !== 'edit') {
      stopCut();
      player.pause();
    }
    else if (!current) selectFilm('yuky');
    root.dataset.craft = craft;
    tabs.forEach(button => {
      const active = button.dataset.craft === craft;
      button.setAttribute('aria-selected', active);
      button.tabIndex = active ? 0 : -1;
      const panel = find('#' + button.getAttribute('aria-controls'));
      panel.hidden = !active;
      if (active) enter(panel);
    });
  }
  function arrowKeys(buttons, vertical = false, onMove) {
    buttons.forEach((button, index) => button.addEventListener('keydown', e => {
      const next = vertical ? 'ArrowDown' : 'ArrowRight';
      const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
      if (![next,prev,'Home','End'].includes(e.key)) return;
      e.preventDefault();
      const last = buttons.length - 1;
      const at = e.key === 'Home' ? 0 : e.key === 'End' ? last :
        (index + (e.key === prev ? last : 1)) % buttons.length;
      buttons[at].focus({preventScroll:true});
      if (onMove) onMove(at,e.key === next ? 1 : e.key === prev ? -1 : at-index);
      else buttons[at].click();
    }));
  }
  function mark(buttons, selected) {
    buttons.forEach(button => button.setAttribute('aria-pressed', button === selected));
  }
  tabs.forEach(tab => tab.addEventListener('click', () => selectCraft(tab.dataset.craft)));
  arrowKeys(tabs);

  const shelf = find('.rack-shelf');
  const products = all('.rack-shelf [data-product]');
  const volumes = all('.rack-shelf .volume');
  const folio = find('.folio-position');
  const twoDigits = number => String(number).padStart(2,'0');
  let book = 0, drag = null, suppressClick = false;
  products.forEach((button, i) => button.addEventListener('click', () => {
    book = i;
    mark(products, button);
    const active = button.getAttribute('aria-controls');
    all('.work-product').forEach(card => card.hidden = card.id !== active);
    volumes.forEach((volume, index) => volume.querySelector('.key-art').inert = index !== i);
    folio.textContent = twoDigits(i + 1) + ' / ' + twoDigits(products.length);
    enter(find('#' + active));
  }));
  arrowKeys(products);

  // Keep taps, horizontal drags and native vertical scrolling distinct.
  shelf.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, width:shelf.clientWidth};
  });
  shelf.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!event.buttons) { endDrag(event); return }
    const dx = event.clientX - drag.x;
    if (!suppressClick) {
      if (Math.abs(dx) < 7) return;
      if (Math.abs(dx) < Math.abs(event.clientY - drag.y)) { drag = null; return }
      suppressClick = true;
      shelf.setPointerCapture(event.pointerId);
      shelf.classList.add('dragging');
    }
    const next = book + (dx < 0 ? 1 : -1);
    const ratio = volumes[next] ? Math.min(1, Math.abs(dx) / (drag.width * .42)) : 0;
    drag.target = ratio >= .25 ? next : book;
    if (motion.matches) return;
    volumes.forEach((volume,i) => {
      volume.style.flexGrow = i === book ? 1 - ratio : i === next ? ratio : 0;
      products[i].classList.toggle('unfold', i === next && ratio > 0);
    });
  });
  function endDrag(event) {
    // A touch's initial target also loses capture when the shelf takes over.
    if (event.type === 'lostpointercapture' && event.target !== shelf) return;
    if (!drag || drag.id !== event.pointerId) return;
    const {target} = drag;
    drag = null;
    if (!suppressClick) return;
    shelf.classList.remove('dragging');
    volumes.forEach((volume, i) => {
      volume.style.removeProperty('flex-grow');
      products[i].classList.remove('unfold');
    });
    if (event.type === 'pointerup' && target !== undefined && target !== book) products[target].click();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) shelf.addEventListener(type, endDrag);
  shelf.addEventListener('click', event => {
    if (suppressClick && event.detail) { event.preventDefault(); event.stopImmediatePropagation() }
  }, true);

  const studies = all('.study-picks button');
  const details = find('.art-product');
  const bookView = find('.sketchbook');
  const turnPage = find('.turn-sheet');
  const inks = find('.ink-strip');
  const inkCode = find('.ink-code');
  const inkHint = inkCode.textContent;
  // Colors from the source logo, the two app themes and the yuky site.
  const palettes = {
    mark: ['#AC74FF','#7652FF','#319CFF','#FFFFFF'],
    screen: ['#E0E5EF','#CBD3E0','#543AB5','#0C0E18'],
    night: ['#0C0E18','#161928','#6945E6','#E0E5EF'],
    desk: ['#2F4A3C','#A9853A','#C9BB9F','#F6F1E7']
  };
  let inkTimer;
  function printSwatches(id) {
    if (inks.dataset.palette === id) return;
    clearTimeout(inkTimer);
    inkTimer = null;
    inkCode.textContent = inkHint;
    inks.dataset.palette = id;
    inks.replaceChildren(...palettes[id].map(code => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.style.setProperty('--sample',code);
      swatch.title = 'Chép ' + code;
      swatch.setAttribute('aria-label',swatch.title);
      const preview = () => { if (!inkTimer) inkCode.textContent = code };
      const reset = () => { if (!inkTimer) inkCode.textContent = inkHint };
      swatch.addEventListener('mouseenter',preview);
      swatch.addEventListener('focus',preview);
      swatch.addEventListener('mouseleave',reset);
      swatch.addEventListener('blur',reset);
      swatch.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(code);
          if (!swatch.isConnected) return;
          inkCode.textContent = 'Đã chép ' + code;
          clearTimeout(inkTimer);
          inkTimer = setTimeout(() => {
            inkTimer = null;
            const active = inks.querySelector(':hover,:focus-visible');
            inkCode.textContent = active?.style.getPropertyValue('--sample') || inkHint;
          },1550);
        } catch {
          if (!swatch.isConnected) return;
          inkCode.textContent = code;
          const range = document.createRange();
          range.selectNodeContents(inkCode);
          const selection = getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
        }
      });
      return swatch;
    }));
  }
  const sheets = studies.map(button => find('#' + button.getAttribute('aria-controls')));
  const curl = find('.paper-curl');
  const turnDuration = 480;
  let currentStudy = 0, pageTurn, sheetGesture, tappedControl;

  function closeBook() {
    sheetGesture = tappedControl = null;
    finishPageTurn();
  }

  function finishPageTurn() {
    if (!pageTurn) return;
    for (const animation of pageTurn) animation.cancel();
    pageTurn = null;
    curl.hidden = true;
    for (const [index,sheet] of sheets.entries()) {
      sheet.hidden = index !== currentStudy;
      sheet.inert = false;
      sheet.classList.remove('lifted');
    }
  }

  function turnPaper(from, to, forward) {
    // Going back lays the destination sheet down over the current one.
    const leaf = forward ? from : to;
    for (const index of [from,to]) {
      sheets[index].hidden = false;
      sheets[index].inert = index !== currentStudy;
    }
    sheets[leaf].classList.add('lifted');
    curl.dataset.paper = studies[leaf].dataset.study;
    curl.hidden = false;
    const aspect = curl.offsetWidth / curl.offsetHeight;
    // Endpoints of the fold as fractions of the top and bottom paper edges.
    const stops = [[1.28,1],[1.08,.80],[.86,.61],[.61,.42],[.37,.24],[.16,.09],[0,0]];
    const opts = {duration:turnDuration, direction:forward ? 'normal' : 'reverse',
      easing:'cubic-bezier(.4,.06,.46,1)', fill:'both'};
    const face = [], edge = [], back = [];
    for (const [top,bottom] of stops) {
      const angle = Math.atan((bottom-top)*aspect);
      face.push({clipPath:`polygon(0 0,${100*top}% 0,${100*bottom}% 100%,0 100%)`});
      edge.push({transform:`translateX(${100*top}%) skewX(${angle}rad)`,opacity:Math.min(1,top*6)});
      const left = Math.max(73,100*top), right = Math.max(65,100*bottom);
      back.push({clipPath:`polygon(${left}% 0,100% 0,100% 100%,${right}% 94%)`});
    }
    pageTurn = [
      sheets[leaf].animate(face,opts),
      curl.querySelector('.crease').animate(edge,opts),
      curl.querySelector('.paper-back').animate(back,opts)
    ];
    pageTurn[0].onfinish = event => {
      if (event.target === pageTurn?.[0]) finishPageTurn();
    };
  }

  function selectStudy(i, direction = i - currentStudy, resume = false) {
    const previous = currentStudy;
    if (!resume) finishPageTurn();
    currentStudy = i;
    const active = studies[i], key = active.dataset.study;
    mark(studies, active);
    if (!resume) sheets.forEach((panel,index) => panel.hidden = index !== i);
    all('[data-description]').forEach(copy => copy.hidden = copy.dataset.description !== key);
    const isDesk = key === 'desk';
    details.href = isDesk ? './projects/yuky/index.html' : './projects/neykey/index.html';
    details.firstChild.textContent = isDesk ? 'Mở yuky ' : 'Mở NeyKey ';
    bookView.dataset.page = key;
    const nextName = ['Logo','App','Web'][(i + 1) % studies.length];
    turnPage.title = 'Lật sang trang ' + nextName;
    turnPage.setAttribute('aria-label',turnPage.title);
    printSwatches(key === 'screen' && find('.art-mode').getAttribute('aria-pressed') === 'true' ? 'night' : key);
    if (resume) {
      sheets[i].inert = false;
      sheets[previous].inert = true;
      pageTurn.forEach(animation => animation.play());
    } else if (i !== previous && canAnimate(bookView)) turnPaper(previous, i, direction > 0);
  }
  const adjacent = delta => (currentStudy + delta + studies.length) % studies.length;
  function stepSheet(index, delta, resume = false) {
    selectStudy(index, delta, resume);
    syncAddress();
  }
  arrowKeys(studies,false,stepSheet);
  function usePageControl(button) {
    if (button === turnPage) return stepSheet(adjacent(1),1);
    const i = studies.indexOf(button);
    if (i >= 0 && i !== currentStudy) stepSheet(i,i - currentStudy);
  }
  bookView.addEventListener('click', event => {
    const button = event.target.closest('[data-study],.turn-sheet');
    if (!button || (event.detail && button === tappedControl)) return;
    usePageControl(button);
  });

  // The paper and its index turn pages. The artwork retains its own drag tools.
  bookView.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    sheetGesture = tappedControl = null;
    if (event.target.closest('input,.compare-art,.mark-rig,.study-controls,.devices button')) return;
    sheetGesture = {id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  bookView.addEventListener('pointermove', event => {
    const drag = sheetGesture;
    if (event.pointerId !== drag?.id) return;
    if (!event.buttons) return endSheetGesture(event);
    const dx = event.clientX - drag.x;
    if (!drag.delta) {
      if (Math.abs(event.clientY - drag.y) > 13) { sheetGesture = null; return }
      if (Math.abs(dx) < 9) return;
      bookView.setPointerCapture(event.pointerId);
      finishPageTurn();
      drag.delta = dx < 0 ? 1 : -1;
      drag.width = bookView.clientWidth;
      if (canAnimate(bookView)) {
        turnPaper(currentStudy, adjacent(drag.delta), drag.delta > 0);
        pageTurn.forEach(animation => animation.pause());
      }
    }
    // Use the same fold geometry for taps and direct manipulation.
    const fraction = Math.max(0, Math.min(.99, -dx * drag.delta / (drag.width * .83)));
    pageTurn?.forEach(animation => animation.currentTime = fraction * turnDuration);
  });
  function endSheetGesture(event) {
    // Touch transfers capture from the original target to the book when dragging.
    if (event.type === 'lostpointercapture' && event.target !== bookView) return;
    const drag = sheetGesture;
    if (event.pointerId !== drag?.id) return;
    sheetGesture = null;
    if (!drag.delta) {
      // Chrome can swallow the click immediately after a fast horizontal drag.
      // Handle a stationary touch here once, leaving keyboard and mouse clicks native.
      if (event.type === 'pointerup' && event.pointerType === 'touch' &&
          Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 9) {
        tappedControl = event.target.closest('[data-study],.turn-sheet');
        if (tappedControl) usePageControl(tappedControl);
      }
      return;
    }
    if (event.type === 'pointerup' && (drag.x-event.clientX)*drag.delta > 32) {
      stepSheet(adjacent(drag.delta),drag.delta,!!pageTurn);
    } else if (pageTurn?.[0].currentTime > 0) {
      pageTurn?.forEach(animation => animation.reverse());
    } else finishPageTurn();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    bookView.addEventListener(type, endSheetGesture);
  }
  selectStudy(0);

  // Two native ranges keep the design studies usable by touch and keyboard.
  const split = find('#logo-split');
  const rig = find('.mark-rig');
  function setLayers(value) {
    split.value = value;
    rig.style.setProperty('--split',split.valueAsNumber / 100);
    split.style.setProperty('--amount',split.value + '%');
    split.setAttribute('aria-valuetext', split.value === '0' ? 'Đã ghép' : 'Tách ' + split.value + '%');
  }
  setLayers(0);
  split.addEventListener('input', () => setLayers(split.value));
  split.addEventListener('change',syncAddress);
  let layerDrag;
  rig.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    layerDrag = {id:event.pointerId, x:event.clientX, start:split.valueAsNumber, width:rig.clientWidth};
    rig.setPointerCapture(event.pointerId);
  });
  rig.addEventListener('pointermove', event => {
    if (layerDrag?.id !== event.pointerId) return;
    const offset = event.clientX - layerDrag.x;
    if (Math.abs(offset) > 5) layerDrag.moved = true;
    if (layerDrag.moved) setLayers(layerDrag.start + offset / layerDrag.width * 240);
  });
  rig.addEventListener('pointerup', event => {
    if (layerDrag?.id !== event.pointerId) return;
    if (!layerDrag.moved) setLayers(layerDrag.start >= 50 ? 0 : 100);
    layerDrag = null;
    syncAddress();
  });
  rig.addEventListener('lostpointercapture', event => {
    if (event.target !== rig) return;
    if (layerDrag) setLayers(layerDrag.start);
    layerDrag = null;
  });

  const wipe = find('#app-wipe');
  const mode = find('.art-mode');
  const redesign = find('.redesign');
  const newPhoto = find('.compare-links [data-zoom]');
  const devices = find('.devices');
  const initialWipe = wipe.defaultValue;
  function revealDesign(value) {
    wipe.value = value;
    wipe.parentElement.style.setProperty('--reveal', wipe.value + '%');
    wipe.setAttribute('aria-valuetext', wipe.value + '% bản mới, ' + (100 - wipe.valueAsNumber) + '% bản nháp');
  }
  function switchMode(dark) {
    mode.setAttribute('aria-pressed',dark);
    printSwatches(dark ? 'night' : 'screen');
    mode.querySelector('span').textContent = dark ? 'Nền sáng' : 'Nền tối';
    newPhoto.dataset.zoom = 'assets/works/discover-' + (dark ? 'night' : 'light') + '.png';
    newPhoto.dataset.caption = 'Bản mới với kính lúp trên nền ' + (dark ? 'tối' : 'sáng');
    redesign.src = newPhoto.dataset.zoom;
    redesign.alt = newPhoto.dataset.caption;
  }
  revealDesign(initialWipe);
  wipe.addEventListener('input', () => revealDesign(wipe.value));
  wipe.addEventListener('change',syncAddress);
  mode.addEventListener('click', () => {
    switchMode(mode.getAttribute('aria-pressed') !== 'true');
    if (wipe.valueAsNumber < 30) revealDesign(initialWipe);
  });
  devices.addEventListener('click', event => {
    const image = event.target.closest('[data-art]');
    if (image) devices.dataset.front = image.dataset.art;
  });

  // The main menu also owns Escape. A dialog consumes its own Escape first.
  const viewer = find('.work-viewer');
  function showNotes(dialog) {
    player.pause();
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  for (const modal of all('dialog')) {
    modal.querySelector('.work-close').addEventListener('click', () => modal.close());
    modal.addEventListener('keydown', e => {
      if (e.key === 'Escape') e.stopPropagation();
    });
    modal.addEventListener('click', e => {
      if (e.target !== modal) return;
      const r = modal.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close();
    });
  }
  const frame = find('.photo-window');
  const photo = frame.querySelector('img');
  const scales = all('.photo-tools button');
  let pan = null;

  function zoomPhoto(scale, center) {
    // Keep the selected detail in view, even if the dialog itself changes height.
    const before = photo.getBoundingClientRect();
    const area = frame.getBoundingClientRect();
    const x = center?.clientX ?? area.left + frame.clientWidth / 2;
    const y = center?.clientY ?? area.top + frame.clientHeight / 2;
    const u = before.width ? (x - before.left) / before.width : .5;
    const v = before.height ? (y - before.top) / before.height : .5;
    mark(scales,scales[scale]);
    frame.classList.toggle('magnified',scale > 0);
    photo.style.width = scale ? photo.naturalWidth * scale + 'px' : '';
    frame.scrollLeft = photo.width * u - frame.clientWidth / 2;
    frame.scrollTop = photo.height * v - frame.clientHeight / 2;
  }
  for (const button of scales) {
    button.addEventListener('click', () => zoomPhoto(Number(button.dataset.scale)));
  }
  arrowKeys(scales);
  photo.addEventListener('click', event => {
    if (photo.naturalWidth && !frame.classList.contains('magnified')) {
      zoomPhoto(photo.width < photo.naturalWidth ? 1 : 2, event);
    }
  });
  // Touch and trackpads use normal scrolling. Add grab-to-pan for a mouse.
  frame.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== photo ||
        !frame.classList.contains('magnified')) return;
    frame.setPointerCapture(event.pointerId);
    pan = {x:event.clientX + frame.scrollLeft, y:event.clientY + frame.scrollTop};
  });
  frame.addEventListener('pointermove', event => {
    if (!pan || !frame.hasPointerCapture(event.pointerId)) return;
    frame.scrollLeft = pan.x - event.clientX;
    frame.scrollTop = pan.y - event.clientY;
  });
  frame.addEventListener('lostpointercapture', () => pan = null);
  function updatePhotoSize() {
    viewer.toggleAttribute('data-vertical', photo.naturalHeight > photo.naturalWidth);
    scales.forEach(button => button.disabled = !photo.naturalWidth);
  }
  photo.addEventListener('load', updatePhotoSize);

  const modes = find('.preview-modes');
  const [trailerButton, imageButton] = modes.querySelectorAll('button');
  const trailer = find('#game-trailer');
  const trailerError = find('.trailer-error');
  const photoTools = find('.photo-tools');

  function showPreview(showTrailer) {
    trailer.hidden = !showTrailer;
    frame.hidden = photoTools.hidden = showTrailer;
    trailerError.hidden = true;
    if (modes.hidden) return;
    mark([trailerButton, imageButton], showTrailer ? trailerButton : imageButton);
    if (!showTrailer) {
      trailer.pause();
      return;
    }
    trailer.play().catch(error => {
      if (error.name === 'NotAllowedError' || error.name === 'AbortError') return;
      if (viewer.open && !trailer.hidden) trailerError.hidden = false;
    });
  }
  trailerButton.addEventListener('click', () => showPreview(true));
  imageButton.addEventListener('click', () => showPreview(false));
  arrowKeys([trailerButton, imageButton]);
  trailer.addEventListener('error', () => {
    if (viewer.open && !trailer.hidden && trailer.error) trailerError.hidden = false;
  });
  viewer.addEventListener('close', () => {
    if (viewer.open || !trailer.hasAttribute('src')) return;
    trailer.pause();
    trailer.removeAttribute('src');
    trailer.load();
  });
  all('[data-zoom]').forEach(button => button.addEventListener('click', () => {
    zoomPhoto(0);
    photo.src = button.dataset.zoom;
    photo.alt = button.dataset.caption || button.querySelector('img[alt]:not([alt=""])').alt;
    updatePhotoSize();
    find('#work-zoom-title').textContent = photo.alt;
    find('.photo-original').href = photo.src;
    modes.hidden = !button.dataset.trailer;
    if (!modes.hidden) {
      trailer.poster = 'assets/works/dahanh-poster.webp';
      trailer.src = button.dataset.trailer;
      trailerError.querySelector('a').href = trailer.src;
      photo.alt = 'Trận đánh theo lượt trong Dạ Hành';
    }
    showPreview(!modes.hidden);
    showNotes(viewer);
  }));
  find('[data-proof]').addEventListener('click', () => showNotes(find('#work-proof')));
  find('[data-show-copy]').addEventListener('click', () => showNotes(find('#work-words')));

  const films = {
    short: {
      title:'yuky · Bản cắt', file:'yuky-24', duration:24, label:'yuky v1.0.0 · Không âm thanh',
      cues:[
        [0,'Logo','Giữ phần mở đầu vừa đủ để đọc tên.'],
        [2.8,'App','Cho thấy bot chạy ngay trên điện thoại.'],
        [8,'Chat','Để câu trả lời của yuky tự giới thiệu tính cách.'],
        [15,'Ảnh','Giữ thêm nhịp để đọc cả meme lẫn lời bình.'],
        [21.2,'Kết','Dành 2,8 giây cuối cho câu chốt của quản gia.']
      ]
    },
    original: {
      title:'yuky · Bản gốc',file:'yuky-83',duration:83.1,label:'yuky v1.0.0 · Không âm thanh',
      cues:[
        [0,'Mở','Logo và giới thiệu ứng dụng trên điện thoại.'],
        [16.2,'Chat','Hai ví dụ đầu được giữ lại trong bản cắt.'],
        [29.1,'Lệnh','Thử tin nhắn thoại, liên kết và tra cứu.'],
        [49.1,'Tiện ích','Nhắc việc, lịch sử và hướng dẫn trong app.'],
        [69.6,'Kết','Hai giao diện sáng tối và câu chốt.']
      ]
    },
    neykey: {
      title:'NeyKey · Reel',file:'neykey-24',duration:24,label:'NeyKey · Có âm thanh',
      cues:[
        [0,'Mở','Câu hỏi mở đầu và hình kính lúp của app.'],
        [3.4,'Gõ chữ','Gõ chủ đề theo nhịp bàn phím.'],
        [7.6,'So sánh','Ba từ khóa mẫu, chọn hướng có 78 điểm.'],
        [11.9,'Điểm','Bốn tiếng chạm ứng với bốn thành phần.'],
        [16.8,'Chọn','Đưa chủ đề đã chọn lên timeline.'],
        [21.3,'Logo','Khóa hình ở chữ N khi âm cuối vừa dứt.']
      ]
    }
  };
  const bench = find('.edit-stage');
  const player = find('#project-film');
  const start = find('.start-film');
  const cuts = find('.cuts');
  const strip = find('.film-strip');
  const scrub = find('#work-scrub');
  const soundCue = find('.sound-cue');
  const waveform = soundCue.querySelector('input');
  const playheads = [scrub,waveform];
  let scrubbing = false, resumeAfterScrub = false;
  const note = find('.cut-notes');
  const failure = find('.media-error');
  const filmButtons = all('.film-picks button');
  const slate = find('.edit-bench');
  const stick = find('.clap-stick');
  const gate = find('.film-gate');
  const cutSurface = all('.work-monitor,.work-track,.edit-intro');
  const versions = all('.cut-choice button');
  // A shared scale makes the two cuts comparable down to the last scene.
  versions.forEach(button => {
    const film = films[button.dataset.cut];
    const timeline = button.querySelector('.edit-length');
    timeline.style.setProperty('--runtime', 100 * film.duration / films.original.duration + '%');
    for (const [i, [start]] of film.cues.entries()) {
      const bar = document.createElement('i');
      const end = film.cues[i+1]?.[0] ?? film.duration;
      bar.style.flexGrow = String(end - start);
      timeline.append(bar);
    }
  });
  const clock = find('#work-clock');
  let current, activeCue = -1, pendingSeek = null, selectedCut = 'short';
  const expand = find('.expand-film');
  const timeText = sec => Math.floor(sec/60) + ':' + String(Math.floor(sec%60)).padStart(2,'0');

  function cueTime(sec) {
    const fraction = Math.round((sec - Math.floor(sec)) * 100);
    return timeText(sec) + (fraction ? ',' + String(fraction).padStart(2,'0').replace(/0$/,'') : '');
  }

  function track(time) {
    if (!current) return;
    clock.textContent = timeText(time).padStart(5,'0');
    const position = Math.min(100,time/current.duration*100) + '%';
    strip.style.setProperty('--position',position);
    if (!soundCue.hidden) soundCue.style.setProperty('--position',position);
    const spoken = cueTime(Math.round(time*10)/10) + ' / ' + timeText(current.duration);
    for (const slider of playheads) {
      if (slider === waveform && soundCue.hidden) continue;
      if (slider !== scrubbing) slider.value = time;
      slider.setAttribute('aria-valuetext', spoken);
    }
    let i = 0;
    while (i+1 < current.cues.length && current.cues[i+1][0] <= time + .001) i++;
    if (activeCue === i) return;
    activeCue = i;
    [...cuts.children].forEach((button, index) => button.setAttribute('aria-current',index === i));
    const [sec,,description] = current.cues[i];
    note.querySelector('b').textContent = cueTime(sec);
    note.querySelector('span').textContent = description;
  }
  function revealVideo() {
    // Keep even metadata off the network until playback, a cue or full screen.
    if (!player.hasAttribute('src')) player.src = failure.href;
    player.controls = true;
    start.hidden = true;
  }
  // Keep the most recent request if decoding is slower than the user's hand.
  function flushSeek() {
    if (pendingSeek === null || player.readyState < 1 || player.seeking) return;
    player.currentTime = pendingSeek;
    pendingSeek = null;
  }
  function seek(sec) {
    revealVideo();
    track(sec);
    const loading = pendingSeek !== null;
    pendingSeek = sec;
    if (player.readyState >= 1) flushSeek();
    else if (!loading) {
      player.preload = 'auto';
      player.load();
    }
  }
  function playFilm() {
    player.play().catch(error => {if (error.name !== 'AbortError') failure.hidden = false});
  }
  for (const slider of playheads) {
    slider.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary) return;
      scrubbing = slider;
      resumeAfterScrub = !player.paused;
      if (resumeAfterScrub) player.pause();
    });
    slider.addEventListener('input', () => seek(slider.valueAsNumber));
  }
  function finishScrub() {
    if (!scrubbing) return;
    scrubbing = false;
    if (resumeAfterScrub && !bench.hidden && root.classList.contains('active') && !document.hidden) playFilm();
    resumeAfterScrub = false;
  }
  window.addEventListener('pointerup',finishScrub,true);
  window.addEventListener('pointercancel',finishScrub,true);
  window.addEventListener('blur',finishScrub);

  // Closing the clapper is the edit point. The two projects share one real player.
  let cut;
  function stopCut() {
    if (!cut) return;
    cut.forEach(animation => animation.cancel());
    cut = null;
    gate.hidden = true;
    bench.removeAttribute('data-cutting');
    cutSurface.forEach(node => node.inert = false);
  }

  function cutTo(id) {
    if (bench.dataset.cutting === id) return;
    stopCut();
    if (id === bench.dataset.reel) return;
    if (!canAnimate(slate)) return selectFilm(id);
    scrubbing = resumeAfterScrub = false;
    player.pause();
    // Warm only the incoming stills. The MP4 still waits for Play or a seek.
    const film = films[id === 'neykey' ? id : selectedCut];
    for (const file of [id + '-title',film.file + '-strip']) {
      const still = new Image();
      still.src = 'assets/works/' + file + '.webp';
    }
    const before = slate.getBoundingClientRect();
    const space = before.top - find('.work-head').getBoundingClientRect().bottom;
    const lift = Math.max(0, Math.min(7, Math.atan((space - 3) / before.width) * 180 / Math.PI));
    const blades = [...gate.children];
    const slide = i => 'translateY(' + (i ? 117 : -117) + '%) skewY(-2.25deg)';
    const shut = 'translateY(0%) skewY(-2.25deg)';
    const impact = 170;
    bench.dataset.cutting = id;
    cutSurface.forEach(node => node.inert = true);
    gate.hidden = false;
    const close = stick.animate([
      {transform:getComputedStyle(stick).transform, easing:'ease-out'},
      {transform:'rotate(-' + lift + 'deg)',offset:.44,easing:'cubic-bezier(.6,0,.94,.4)'},
      {transform:'rotate(0deg)'}
    ],{duration:impact,fill:'both'});
    cut = [close,...blades.map((blade,i) => blade.animate([
      {transform:slide(i)},{transform:shut}
    ],{duration:90,delay:impact-90,easing:'ease-in',fill:'both'}))];
    close.onfinish = () => {
      if (cut?.[0] !== close) return;
      selectFilm(id);
      syncAddress();
      cutSurface.forEach(node => node.inert = false);
      const after = slate.getBoundingClientRect();
      const dx = before.left-after.left, dy = before.top-after.top;
      const fit = `translate(${dx}px,${dy}px) scale(${before.width/after.width},${before.height/after.height})`;
      const settle = {duration:210,easing:'cubic-bezier(.18,.75,.24,1)'};
      cut.push(slate.animate([{transform:fit},{transform:'none'}],settle));
      blades.forEach((blade,i) => cut.push(blade.animate([
        {transform:shut},{transform:slide(i)}
      ],{duration:185,easing:'cubic-bezier(.44,0,.2,1)',fill:'both'})));
      cut.push(find('.edit-intro').animate([
        {transform:`translateX(${id === 'neykey' ? 12 : -12}px)`},{transform:'none'}
      ],settle));
      const release = stick.animate([
        {transform:'rotate(0deg)'},{transform:'rotate(-2.25deg)'}
      ],{duration:205,delay:45,fill:'both',easing:'cubic-bezier(.2,.85,.34,1)'});
      cut.push(release);
      release.onfinish = () => {
        if (cut?.includes(release)) stopCut();
      };
    };
  }

  function selectFilm(id) {
    const isKey = id === 'neykey';
    const film = films[isKey ? id : selectedCut];
    if (film === current) return;
    player.pause();
    scrubbing = resumeAfterScrub = false;
    activeCue = -1;
    pendingSeek = null;
    current = film;
    bench.dataset.reel = id;
    stick.title = 'Chuyển cảnh sang ' + (isKey ? 'yuky' : 'NeyKey');
    stick.setAttribute('aria-label',stick.title);
    mark(filmButtons,filmButtons.find(b => b.dataset.reel === id));
    mark(versions,versions.find(b => b.dataset.cut === selectedCut));
    all('.film-text').forEach(block => block.hidden = block.dataset.film !== id);
    find('.cut-choice').hidden = isKey;
    soundCue.hidden = !isKey;
    bench.removeAttribute('data-started');
    find('.script-note').hidden = !isKey;
    find('#work-format').textContent = film.label;
    find('#work-length').textContent = timeText(film.duration);
    player.controls = false;
    player.preload = 'none';
    player.setAttribute('aria-label',film.title);
    player.poster = 'assets/works/' + id + '-title.webp';
    if (player.hasAttribute('src')) {
      player.removeAttribute('src');
      player.load();
    }
    failure.href = 'assets/works/' + film.file + '.mp4';
    strip.querySelector('img').src = 'assets/works/' + film.file + '-strip.webp';
    scrub.max = film.duration;
    scrub.setAttribute('aria-label','Kéo để tua ' + film.title);
    scrub.setAttribute('aria-orientation',isKey ? 'vertical' : 'horizontal');
    failure.hidden = true;
    start.hidden = false;
    start.setAttribute('aria-label','Phát ' + film.title);
    start.querySelector('.play-badge span').textContent = isKey ? 'Phát' : selectedCut === 'short' ? 'Phát bản cắt' : 'Phát bản gốc';
    const scenes = film.cues.map(([sec,name,desc], i) => {
      const jump = document.createElement('button');
      jump.type = 'button';
      const label = document.createElement('strong');
      label.textContent = name;
      jump.append(label);
      if (isKey) {
        const detail = document.createElement('span');
        detail.textContent = desc;
        jump.append(detail);
      }
      jump.title = cueTime(sec) + ' · ' + desc;
      jump.setAttribute('aria-label','Tua đến ' + cueTime(sec) + ' · ' + name);
      const end = film.cues[i+1]?.[0] ?? film.duration;
      jump.style.setProperty('--duration', end - sec);
      // The first paused chapter starts just past the opening fade.
      jump.addEventListener('click', () => seek(!sec && player.paused ? .8 : sec));
      return jump;
    });
    arrowKeys(scenes, isKey);
    cuts.replaceChildren(...scenes);
    track(0);
  }
  if (document.fullscreenEnabled || player.webkitEnterFullscreen) {
    expand.hidden = false;
    expand.addEventListener('click', async () => {
      revealVideo();
      try {
        if (document.fullscreenEnabled) await player.requestFullscreen();
        else player.webkitEnterFullscreen();
      } catch {
        // Some mobile browsers require loaded media for native full screen.
        failure.hidden = false;
      }
    });
  }
  player.addEventListener('loadedmetadata',flushSeek);
  player.addEventListener('seeked',flushSeek);
  player.addEventListener('timeupdate', () => {
    if (pendingSeek === null && !scrubbing) track(player.currentTime);
  });
  player.addEventListener('play', () => {
    if (player.paused) return;
    stopCut();
    revealVideo();
    bench.setAttribute('data-started','');
  });
  player.addEventListener('ended', () => bench.removeAttribute('data-started'));
  player.addEventListener('error',()=>{failure.hidden = false; start.hidden = true});
  start.addEventListener('click', () => {
    revealVideo();
    playFilm();
  });
  filmButtons.forEach(button => button.addEventListener('click', () => cutTo(button.dataset.reel)));
  stick.addEventListener('click', () => {
    const id = bench.dataset.cutting || bench.dataset.reel;
    filmButtons[id === 'neykey' ? 0 : 1].click();
  });
  versions.forEach(button => button.addEventListener('click', () => {
    stopCut();
    if (button.dataset.cut === selectedCut) return;
    selectedCut = button.dataset.cut;
    selectFilm('yuky');
    if (canAnimate(strip)) strip.animate([
      {transform:'scaleY(.24)'},{transform:'scaleY(1)'}
    ],{duration:155,easing:'ease-out'});
  }));
  arrowKeys(filmButtons);
  arrowKeys(versions);
  find('[data-film-jump]').addEventListener('click', () => {
    selectedCut = 'short';
    selectFilm('yuky');
    selectCraft('edit');
    find('#work-edit').focus({preventScroll:true});
    if (root.getBoundingClientRect().top < 0) window.scrollTo({top:0,behavior:'instant'});
  });
  function onLeave() {
    if (!root.classList.contains('active') || document.body.classList.contains('scene-transitioning')) {
      closeBook();
      stopCut();
      player.pause();
      root.querySelector('dialog[open]')?.close();
    }
  }
  const observer = new MutationObserver(changes => {
    onLeave();
    if (changes.some(change => change.target === root)) syncAddress();
  });
  for (const el of [root,document.body]) observer.observe(el,{attributes:true,attributeFilter:['class']});
  function settleMotion() {
    const target = bench.dataset.cutting;
    closeBook();
    stopCut();
    if (target && target !== bench.dataset.reel) {
      selectFilm(target);
      syncAddress();
    }
  }
  function pauseMedia() {
    settleMotion();
    player.pause();
    trailer.pause();
  }
  window.addEventListener('pagehide', pauseMedia);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseMedia();
  });
  motion.addEventListener('change',settleMotion);
  // The site owns the screen hash. Leave it intact and use query parameters
  // for the selected work, including the version shown in a comparison.
  const share = find('.share-project');
  const status = find('.share-result');
  const local = location.protocol === 'file:' || ['localhost','127.0.0.1'].includes(location.hostname);
  let statusTimer;

  function selectedWork() {
    const work = root.dataset.craft;
    const params = new URLSearchParams({work});
    const put = (key, value, first) => { if (value && value !== first) params.set(key, value) };
    if (work === 'dev') {
      put('item',find('.app-rack [aria-pressed=true]').dataset.product,'neykey');
    } else if (work === 'design') {
      put('item',['logo','app','web'][currentStudy],'logo');
      if (currentStudy === 0) {
        if (split.value === '100') params.set('view','split');
        else put('reveal',split.value,'0');
      } else if (currentStudy === 1) {
        if (wipe.value === '0') params.set('view','wave');
        else {
          if (mode.getAttribute('aria-pressed') === 'true') params.set('view','discover-night');
          put('reveal',wipe.value,initialWipe);
        }
      } else put('view',devices.dataset.front,'desk-web');
    } else {
      put('item',bench.dataset.reel,'yuky');
      if (bench.dataset.reel === 'yuky') put('view',selectedCut,'short');
    }
    return params;
  }

  function syncAddress() {
    const active = root.classList.contains('active');
    const url = new URL(location.href);
    if (!active && !url.searchParams.has('work')) return;
    for (const key of ['work','item','view','reveal']) url.searchParams.delete(key);
    if (active) {
      selectedWork().forEach((value,key) => url.searchParams.set(key,value));
      url.hash = 'projects';
      const name = find('.work-tabs [aria-selected=true]').textContent.trim();
      share.title = 'Sao chép liên kết ' + name + (local ? ' trên máy này' : '');
      share.setAttribute('aria-label',share.title);
    }
    if (url.href !== location.href) {
      status.textContent = '';
      history.replaceState(history.state,'',url);
    }
  }

  function restoreWork(params) {
    const kind = params.get('work');
    const item = params.get('item');
    const view = params.get('view');
    if (kind === 'design') {
      selectStudy(item === 'app' ? 1 : item === 'web' ? 2 : 0);
      const part = params.get('reveal');
      const at = /^(?:100|[0-9]{1,2})$/.test(part) ? part : null;
      if (currentStudy === 0) setLayers(view === 'split' ? 100 : at ?? 0);
      else if (currentStudy === 1) {
        switchMode(view === 'discover-night');
        revealDesign(view === 'wave' ? 0 : at ?? initialWipe);
      } else devices.dataset.front = view === 'desk-phone' ? 'desk-phone' : 'desk-web';
    } else if (kind === 'edit') {
      selectedCut = view === 'original' && item !== 'neykey' ? 'original' : 'short';
      selectFilm(item === 'neykey' ? 'neykey' : 'yuky');
    } else {
      (products.find(b => b.dataset.product === item) || products[0]).click();
    }
    selectCraft(kind === 'design' || kind === 'edit' ? kind : 'dev');
  }

  // The main menu is a later deferred script. Restore before it activates the screen.
  if (location.hash === '#projects') restoreWork(new URLSearchParams(location.search));
  root.addEventListener('click', event => {
    if (event.target.closest('.work-tabs,.app-rack,.study-controls,.devices,.film-picks,.cut-choice,[data-film-jump]')) syncAddress();
  });
  for (const link of document.querySelectorAll('[data-open-work]')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      restoreWork(new URL(link.href).searchParams);
      document.querySelector('.nav-item[data-go=projects]').click();
    });
  }

  share.addEventListener('click', async () => {
    const url = new URL(location.href);
    url.search = selectedWork().toString();
    clearTimeout(statusTimer);
    try {
      await navigator.clipboard.writeText(url.href);
      status.textContent = local ? 'Đã chép link trên máy này' : 'Đã chép liên kết';
    } catch {
      status.textContent = 'Chọn và sao chép đường dẫn trên thanh địa chỉ';
    }
    statusTimer = setTimeout(() => status.textContent = '', 2800);
  });
})();
