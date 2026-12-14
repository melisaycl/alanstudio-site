// ALAN · küçük etkileşimler
(() => {
  // Görseller: yüklenince yumuşakça belirsin; dosya yoksa zarif boş çerçeve kalsın
  const mark = img => {
    const show = () => img.classList.add('ok');
    const fail = () => {
      img.classList.remove('ok');
      const views = img.closest('.frame')?.querySelector('.views');
      if (views && !views.dataset.loaded) views.classList.add('hidden');
    };
    if (img.complete && img.naturalWidth) { show(); const v = img.closest('.frame')?.querySelector('.views'); if (v) v.dataset.loaded = '1'; }
    img.addEventListener('load', () => {
      show();
      const views = img.closest('.frame')?.querySelector('.views');
      if (views) { views.dataset.loaded = '1'; views.classList.remove('hidden'); }
    });
    img.addEventListener('error', fail);
    if (img.complete && !img.naturalWidth) fail();
  };
  document.querySelectorAll('.stage img').forEach(mark);

  // Ön, yan, çapraz görünüş değiştirme
  document.querySelectorAll('.views').forEach(views => {
    const img = views.closest('.frame').querySelector('.stage img');
    views.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      views.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      img.classList.remove('ok');
      setTimeout(() => { img.src = b.dataset.src; img.alt = b.dataset.alt; }, 250);
    });
  });

  // Bölümler kaydırınca belirsin
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Menüde bulunulan bölüm, başlık çubuğu ve güneşin yolu
  const bar = document.querySelector('.bar');
  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(a => document.querySelector(a.getAttribute('href')));
  const onScroll = () => {
    const y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    document.documentElement.style.setProperty('--p', h > 0 ? Math.min(1, y / h) : 0);
    bar.classList.toggle('scrolled', y > 40);
    let cur = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('on', i === cur));
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
