// Banner demo: any .ca-browser[data-demo] with a .ca-cbanner, .ca-dim, .is-reject, .ca-demo__mascot and .ca-demo__toast.
// Plays once when it scrolls into view (data-demo="loop": over and over while on screen); [data-demo-replay] buttons replay the nearest (or only) demo.
// With prefers-reduced-motion it shows the end state: banner gone, toast showing.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const crumbs = (host, x, y, n = 12) => {
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span'); c.className = 'ca-crumb';
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
      c.style.scale = .6 + Math.random() * .8;
      host.append(c); setTimeout(() => c.remove(), 800);
    }
  };

  function setup(demo) {
    const page = $('.ca-browser__page', demo), banner = $('.ca-cbanner', demo), dim = $('.ca-dim', demo);
    const mascot = $('.ca-demo__mascot', demo), toast = $('.ca-demo__toast', demo), reject = $('.is-reject', demo);
    let playing = false;
    async function play() {
      if (playing) return; playing = true;
      [banner, dim].forEach(el => el.classList.remove('is-gone')); reject.classList.remove('is-hit');
      mascot.classList.remove('is-in'); toast.classList.remove('is-in');
      if (still) {
        mascot.classList.add('is-in'); reject.classList.add('is-hit');
        banner.classList.add('is-gone'); dim.classList.add('is-gone'); toast.classList.add('is-in');
        playing = false; return;
      }
      await wait(900); mascot.classList.add('is-in');
      await wait(700); reject.classList.add('is-hit');
      await wait(600); if (window.CA && CA.chomp) CA.chomp($('svg', mascot));
      await wait(250);
      const r = reject.getBoundingClientRect(), p = page.getBoundingClientRect();
      banner.classList.add('is-gone'); dim.classList.add('is-gone');
      crumbs(page, r.left - p.left + r.width / 2, r.top - p.top);
      await wait(500); toast.classList.add('is-in');
      await wait(2200); toast.classList.remove('is-in');
      playing = false;
      // data-demo="loop": play again while it's on screen
      if (demo.dataset.demo === 'loop') { await wait(1200); if (visible) play(); }
    }
    let visible = false, started = false;
    new IntersectionObserver(es => es.forEach(e => {
      visible = e.isIntersecting;
      if (visible && (!started || (demo.dataset.demo === 'loop' && !playing))) { started = true; play(); }
    }), { threshold: .6 }).observe(demo);
    return play;
  }

  const demos = [...document.querySelectorAll('[data-demo]')].map(d => ({ el: d, play: setup(d) }));
  document.querySelectorAll('[data-demo-replay]').forEach(btn => btn.addEventListener('click', () => {
    const near = demos.find(d => d.el.parentElement.contains(btn) || d.el.parentElement.parentElement.contains(btn)) || demos[0];
    if (near) near.play();
  }));
})();
