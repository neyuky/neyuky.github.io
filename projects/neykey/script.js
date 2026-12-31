const menu = document.querySelector('#menu');
const toggle = document.querySelector('#toggle');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('open', open);
}

toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});

// These are teaching examples. Content gap is a label on the examples,
// independent of the app's weighted score.
const samples = [
  { name: 'cách dựng video ngắn', values: [85, 80, 70, 60], gap: true },
  { name: 'phụ đề tự động', values: [80, 74, 42, 64], gap: false },
  { name: 'thu âm bằng điện thoại', values: [74, 52, 72, 48], gap: true },
  { name: 'cắt video trên máy tính', values: [68, 50, 30, 32], gap: false },
  { name: 'ghép ảnh thành video', values: [41, 28, 35, 20], gap: false }
];

const sliders = [...document.querySelectorAll('.metric input')];
const score = document.querySelector('#score');
const verdict = document.querySelector('#verdict');
const list = document.querySelector('#keywords');
const filters = document.querySelectorAll('[data-filter]');
const format = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
let selected = samples[0];

// Keep the public demo's sample filters separate from the missing-data example.
// The partial sample only reproduces the arithmetic (47.4 / 0.6), not a user's data.
const lab = document.querySelector('.lab');
const sources = [...document.querySelectorAll('[data-source]')];
const partialExample = [0, 100, 66, 42];
const limitTest = document.querySelector('#test-limit');
const weightLeft = (100 - Number(sliders[0].dataset.weight)) / 100;
const momentumNote = document.querySelector('#momentum-note');
const fullRanges = sliders.map(slider => slider.closest('.metric').querySelector('small').textContent);
const roundOne = value => Math.round(value * 10) / 10;
let fullValues = samples[0].values;
let partialValues = partialExample;
const readValues = () => sliders.map(slider => Number(slider.value));

function calculate(values, mode = 'full') {
  const parts = values.map((value, i) => {
    if (mode === 'none' || (mode === 'partial' && i === 0)) return null;
    return value * Number(sliders[i].dataset.weight) / 100;
  });
  const subtotal = roundOne(parts.reduce((sum, v) => sum + (v ?? 0), 0));
  if (mode === 'none') return {parts, total:null, band:'unavailable'};
  const total = mode === 'partial' ? Math.min(59.9, subtotal) : subtotal;
  const band = total >= 60 ? 'good' : total >= 40 ? 'medium' : 'low';
  return { total, parts, band, subtotal };
}

function compareScore(subtotal, total) {
  const old = roundOne(subtotal / weightLeft);
  for (const [key, value] of [['prior',old],['fixed',total]]) {
    document.querySelector('#' + key + '-score').textContent = format.format(value);
    document.querySelector('#' + key + '-bar').style.width = value + '%';
  }
  const capped = subtotal > total;
  document.querySelector('#comparison-note').textContent = capped
    ? 'Ba phần còn lại đều đạt tối đa. Mức trần 59,9 giữ từ khóa dưới ngưỡng 60 khi thiếu dữ liệu.'
    : 'Cách cũ chia lại trọng số, từ ' + format.format(subtotal) + ' ÷ 0,6 thành ' + format.format(old) +
      ' điểm. NeyKey giờ giữ ' + format.format(total) + ' điểm.';
  limitTest.firstChild.textContent = capped ? 'Trở về ví dụ 79 điểm ' : 'Thử mức trần 59,9 ';
}

function updateScore() {
  const mode = lab.dataset.mode;
  const values = readValues();
  const { parts, total, band, subtotal } = calculate(values, mode);
  sliders.forEach((slider, index) => {
    const absent = parts[index] === null;
    slider.disabled = absent;
    slider.previousElementSibling.value = absent ? '—' : slider.value;
    slider.setAttribute('aria-valuetext', absent ? 'Không có dữ liệu' : values[index] + ' trên 100');
    const caption = slider.closest('.metric').querySelector('small');
    caption.textContent = absent ? 'Thiếu dữ liệu' : fullRanges[index];
  });
  if (mode === 'partial') {
    compareScore(subtotal, total);
    momentumNote.textContent = 'Ước tính từ YouTube · ' + values[1] / 20 + ' kênh có video vượt mức thường thấy';
  }
  score.value = total === null ? '—' : format.format(total) + (mode === 'partial' ? '*' : '') + ' / 100';
  score.className = verdict.className = band;
  verdict.textContent = {good:'Đáng làm', medium:'Cân nhắc', low:'Yếu', unavailable:'Không đủ dữ liệu'}[band];
  if (mode === 'partial') verdict.textContent += ' · Tin cậy thấp';
  document.querySelector('.axis div').style.width = (total ?? 0) + '%';
  const terms = parts.filter(value => value !== null).map(value => format.format(value)).join(' + ');
  document.querySelector('#formula').textContent = total === null ? 'Không tính điểm' :
    terms + ' = ' + format.format(subtotal) + (subtotal > total ? ' → 59,9*' : '');
}

function changeSource(mode, reset = false) {
  const previous = lab.dataset.mode;
  if (previous === 'full') fullValues = readValues();
  if (previous === 'partial') partialValues = readValues();
  if (reset && mode === 'partial') partialValues = partialExample;
  if (reset && mode === 'full') fullValues = selected.values;
  lab.dataset.mode = mode;
  sources.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.source === mode)));
  document.querySelector('#sample-list').hidden = mode !== 'full';
  document.querySelector('#missing-trends').hidden = mode !== 'partial';
  document.querySelector('#missing-both').hidden = mode !== 'none';
  document.querySelector('#reset').hidden = mode === 'none';
  document.querySelector('#keyword').textContent = {full:selected.name,partial:'Chỉ có YouTube',none:'Không có nguồn'}[mode];
  sliders[1].step = mode === 'partial' ? '20' : '1';
  const values = mode === 'full' ? fullValues : mode === 'partial' ? partialValues : [0,0,0,0];
  sliders.forEach((slider,i) => slider.value = values[i]);
  updateScore();
}
sources.forEach(button => button.addEventListener('click', () => changeSource(button.dataset.source)));
limitTest.addEventListener('click', () => {
  const capped = readValues().slice(1).every(value => value === 100);
  const values = capped ? partialExample : [0, 100, 100, 100];
  sliders.forEach((slider,i) => slider.value = values[i]);
  updateScore();
});
document.querySelector('#restore-sources').addEventListener('click', () => {
  changeSource('full');
  sources[0].focus();
});

function selectSample(sample) {
  selected = sample;
  document.querySelector('#keyword').textContent = sample.name;
  for (const button of list.children) {
    button.setAttribute('aria-pressed', String(button.dataset.name === sample.name));
  }
  sliders.forEach((slider, index) => { slider.value = sample.values[index]; });
  updateScore();
}

function filterSamples(filter) {
  const filtered = samples.filter(sample => {
    if (filter === 'gap') return sample.gap;
    if (filter === 'score') return calculate(sample.values).total >= 60;
    return true;
  });
  filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
  list.replaceChildren();
  for (const sample of filtered) {
    const { total, band } = calculate(sample.values);
    const button = document.createElement('button');
    button.dataset.name = sample.name;
    button.textContent = sample.name;
    const value = document.createElement('b');
    value.className = band;
    value.textContent = format.format(total);
    button.append(value);
    button.addEventListener('click', () => selectSample(sample));
    list.append(button);
  }
  document.querySelector('#filter-note').textContent = filter === 'gap'
    ? 'Hai ví dụ có nhu cầu cao và ít cạnh tranh được gắn nhãn content gap riêng cho bảng này.'
    : 'Bộ lọc dùng điểm mẫu ban đầu. Bấm “Đặt lại” để khôi phục các giá trị của từ khóa đang chọn.';
  selectSample(filtered.includes(selected) ? selected : filtered[0]);
}

filters.forEach(button => button.addEventListener('click', () => filterSamples(button.dataset.filter)));
sliders.forEach(slider => slider.addEventListener('input', updateScore));
document.querySelector('#reset').addEventListener('click', () => changeSource(lab.dataset.mode, true));
filterSamples('all');
if (new URLSearchParams(location.search).get('case') === 'trends') changeSource('partial');

const dialog = document.querySelector('dialog');
const shots = [...document.querySelectorAll('.shot')];
const viewer = dialog.querySelector('.viewer');
const photo = viewer.querySelector('img');
let current = 0;

function showPhoto(index) {
  current = (index + shots.length) % shots.length;
  const shot = shots[current];
  photo.src = shot.href;
  photo.alt = shot.querySelector('img').alt;
  photo.classList.remove('zoom');
  viewer.scrollTo(0, 0);
  dialog.querySelector('.controls span').textContent = photo.alt;
}

shots.forEach((shot, index) => shot.addEventListener('click', event => {
  if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  showPhoto(index);
  dialog.showModal();
}));

photo.addEventListener('click', event => {
  const x = event.offsetX / photo.width;
  const y = event.offsetY / photo.height;
  if (photo.classList.toggle('zoom')) {
    viewer.scrollTo(photo.width * x - viewer.clientWidth / 2, photo.height * y - viewer.clientHeight / 2);
  }
});
dialog.querySelector('#previous').addEventListener('click', () => showPhoto(current - 1));
dialog.querySelector('#next').addEventListener('click', () => showPhoto(current + 1));
dialog.querySelector('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(current - 1);
  if (event.key === 'ArrowRight') showPhoto(current + 1);
});
