const switcher = document.getElementById('langSwitch');
let language = 'ko';
function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.querySelectorAll('[data-ko][data-en]').forEach(el => {
    el.innerHTML = el.dataset[next];
  });
  switcher.textContent = next === 'ko' ? 'EN' : 'KO';
  switcher.setAttribute('aria-label', next === 'ko' ? 'Switch to English' : '한국어로 전환');
}
switcher.addEventListener('click', () => setLanguage(language === 'ko' ? 'en' : 'ko'));
document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('mainNav').classList.toggle('open');
});
document.querySelectorAll('.main-nav a').forEach(a => a.addEventListener('click', () => {
  document.getElementById('mainNav').classList.remove('open');
}));
document.getElementById('year').textContent = new Date().getFullYear();
