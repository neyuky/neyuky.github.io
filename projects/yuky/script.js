const themeButton = document.querySelector('#theme');
themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  const root = document.documentElement;
  const dark = root.classList.toggle('dark');
  themeButton.setAttribute('aria-pressed', String(dark));
  themeButton.title = dark ? 'Bật chế độ sáng' : 'Bật chế độ tối';
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).backgroundColor;
  const logo = dark ? 'assets/yuky-toi.webp' : 'assets/yuky.webp';
  document.querySelectorAll('.brand img, .answer img').forEach(image => { image.src = logo; });
  document.querySelector('link[rel="icon"]').href = logo;
});

const replay = document.querySelector('#replay');
const chat = document.querySelector('.dialogue');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function playChat(thread = chat) {
  thread.classList.remove('play');
  if (!motion.matches) {
    // Đọc kích thước một lần để bắt đầu lại hiệu ứng khi bấm Phát lại.
    void thread.offsetWidth;
    thread.classList.add('play');
  }
}

function updateMotion() {
  replay.hidden = motion.matches;
  playChat();
}
replay.addEventListener('click', () => playChat());
motion.addEventListener('change', updateMotion);
updateMotion();

const viewer = document.querySelector('#viewer');
if (typeof viewer.showModal === 'function') {
  const enlarged = viewer.querySelector('img');
  for (const link of document.querySelectorAll('.gallery a')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      enlarged.src = link.href;
      enlarged.alt = link.querySelector('img').alt;
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target !== enlarged) viewer.close();
  });
}

// Mỗi lượt lật mở hai mục liền nhau. Khi không có JS, cả sáu mục vẫn đọc được.
const turns = document.querySelector('.turns');
const entries = [...document.querySelectorAll('.features article')];
const spreads = Math.ceil(entries.length / 2);
let spread = 0;
function openSpread(index) {
  spread = (index + spreads) % spreads;
  entries.forEach((entry, i) => {
    entry.hidden = Math.floor(i / 2) !== spread;
    entry.classList.toggle('flip', !entry.hidden);
    entry.dataset.number = String(i + 1).padStart(2, '0');
  });
  turns.querySelector('output').textContent = `Trang ${spread * 2 + 1}–${Math.min(spread * 2 + 2, entries.length)} / ${entries.length}`;
}
turns.hidden = false;
turns.querySelector('button:first-child').onclick = () => openSpread(spread - 1);
turns.querySelector('button:last-child').onclick = () => openSpread(spread + 1);
function followPageLink() {
  const index = entries.findIndex(entry => entry.id && '#' + entry.id === location.hash);
  if (index < 0) return;
  openSpread(Math.floor(index / 2));
  entries[index].scrollIntoView({block: 'center'});
}
openSpread(0);
followPageLink();
window.addEventListener('hashchange', followPageLink);

// Các ví dụ chạy hoàn toàn trên trang, không kết nối Messenger.
const examples = {
  bell: [
    ['yuky, tôi gõ chuông hai lần thì sao?', 'Thưa ngài, tôi nghe ngay từ lần đầu. Lần thứ hai chắc ngài gọi hàng xóm.'],
    ['/ai sáng mai dậy sớm kiểu gì?', 'Thưa ngài, bước đầu tiên là đặt điện thoại xuống. Vâng, chính chiếc ngài đang cầm.'],
    ['yuky, tôi vào họp trễ 5 phút. Nói gì bây giờ?', '“Xin lỗi mọi người, mình đến muộn.” Thưa ngài, lần này cứ để đường truyền được yên.']
  ],
  photo: [
    ['yuky, trong ảnh có gì?', 'Một chú mèo đeo nơ đỏ đang đọc báo, thưa ngài. Trông có vẻ cậu ấy đã đọc cả phần chữ nhỏ.'],
    ['/ai sao con mèo này nhìn nghiêm thế?', 'Thưa ngài, có lẽ cậu ấy vừa đọc được tin giá cá tăng.']
  ]
};
const sample = document.querySelector('#sample');
const thread = sample.querySelector('.dialogue');
let kind, position;
function showExample() {
  const [ask, answer] = examples[kind][position];
  thread.querySelector('.ask').textContent = ask;
  thread.querySelector('.answer p').textContent = answer;
  playChat(thread);
}
if (typeof sample.showModal === 'function') {
  for (const prop of document.querySelectorAll('[data-sample]')) {
    prop.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      kind = prop.dataset.sample;
      position = 0;
      sample.querySelector('h2').textContent = kind === 'photo' ? 'Nhờ yuky đọc ảnh' : 'Gọi yuky';
      sample.querySelector('.snapshot').hidden = kind !== 'photo';
      sample.showModal();
      showExample();
    });
  }
  sample.querySelector('.another').addEventListener('click', () => {
    position = (position + 1) % examples[kind].length;
    showExample();
  });
  sample.addEventListener('click', event => {
    if (event.target !== sample) return;
    const rect = sample.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) sample.close();
  });
}

if ('IntersectionObserver' in window) {
  const returnLink = document.querySelector('.return');
  const observer = new IntersectionObserver(([entry]) => {
    returnLink.hidden = entry.isIntersecting;
  });
  observer.observe(document.querySelector('.objects'));
}
