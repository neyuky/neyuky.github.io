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

function calculate(values) {
  const parts = values.map((value, index) => value * Number(sliders[index].dataset.weight) / 100);
  const total = Math.round(parts.reduce((sum, value) => sum + value, 0) * 10) / 10;
  const band = total >= 60 ? 'good' : total >= 40 ? 'medium' : 'low';
  return { total, parts, band };
}

function updateScore() {
  const values = sliders.map(slider => Number(slider.value));
  const { parts, total, band } = calculate(values);
  sliders.forEach((slider, index) => {
    slider.previousElementSibling.value = slider.value;
    slider.setAttribute('aria-valuetext', values[index] + ' trên 100');
  });
  score.value = format.format(total) + ' / 100';
  score.className = verdict.className = band;
  verdict.textContent = { good: 'Đáng làm', medium: 'Cân nhắc', low: 'Yếu' }[band];
  document.querySelector('.axis div').style.width = total + '%';
  document.querySelector('#formula').textContent = parts.map(value => format.format(value)).join(' + ') + ' = ' + format.format(total);
}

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
document.querySelector('#reset').addEventListener('click', () => selectSample(selected));
filterSamples('all');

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
