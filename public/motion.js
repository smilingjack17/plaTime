(() => {
  const welcome = document.querySelector('#welcome');
  const dashboard = document.querySelector('#dashboard');
  const pictureSource = document.querySelector('#dashboard-keepsake');

  // Delay the dashboard GIF until it can be seen. Its own URL starts the shine from the first frame.
  const showDashboardKeepsake = () => {
    if (dashboard.hidden) return;
    pictureSource.srcset = pictureSource.dataset.animatedSrc;
    dashboardObserver.disconnect();
  };
  const dashboardObserver = new MutationObserver(showDashboardKeepsake);
  dashboardObserver.observe(dashboard, { attributes: true, attributeFilter: ['hidden'] });
  showDashboardKeepsake();

  const { gsap } = window;
  if (!gsap) return;

  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    const artwork = welcome.querySelector('.welcome-art');
    const halo = welcome.querySelector('.welcome-visual-halo');
    const entrance = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
    entrance
      .fromTo(halo, { scale: .72, opacity: .42 }, { scale: 1, opacity: 1, duration: 1.36, immediateRender: false }, 0)
      .fromTo(artwork, { x: 25, y: 17, rotation: -4, opacity: .52 }, {
        x: 0, y: 0, rotation: 0, opacity: 1, duration: 1.08, immediateRender: false,
      }, .06);

    const showArtwork = () => {
      if (!welcome.hidden && artwork.naturalWidth) entrance.restart();
    };
    const welcomeObserver = new MutationObserver(showArtwork);
    welcomeObserver.observe(welcome, { attributes: true, attributeFilter: ['hidden'] });
    artwork.addEventListener('load', showArtwork);
    showArtwork();

    let coverTween;
    window.plaTimeMotion = {
      slideCover(cover, direction) {
        coverTween?.kill();
        cover.dataset.sliding = '';
        coverTween = gsap.fromTo(cover, {
          x: direction === 'next' ? 22 : -22, scale: 1.04, opacity: .48,
        }, {
          x: 0, scale: 1, opacity: 1, duration: .46, ease: 'power3.out', clearProps: 'transform,opacity',
        });
      },
    };

    return () => {
      welcomeObserver.disconnect();
      artwork.removeEventListener('load', showArtwork);
      coverTween?.revert();
      delete window.plaTimeMotion;
    };
  });
})();
