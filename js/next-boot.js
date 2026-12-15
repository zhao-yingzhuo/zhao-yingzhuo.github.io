/* global NexT, CONFIG, Velocity */

NexT.boot = {};

NexT.boot.registerThemeReveal = function() {
  const button = document.querySelector('button.darkmode-toggle');
  if (!button || !document.startViewTransition) return;

  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let forwardingClick = false;

  button.addEventListener('click', event => {
    if (forwardingClick || reducedMotion.matches) return;
    event.stopImmediatePropagation();
    if (root.classList.contains('theme-reveal')) return;

    const { left, top, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    root.style.setProperty('--theme-origin', `${x}px ${y}px`);
    root.style.setProperty('--theme-radius', `${radius}px`);
    root.classList.add('theme-reveal');
    const transition = document.startViewTransition(() => {
      // Let Darkmode.js update its button, theme and saved preference after the old snapshot.
      forwardingClick = true;
      button.click();
      forwardingClick = false;
    });
    transition.finished.finally(() => {
      root.classList.remove('theme-reveal');
      root.style.removeProperty('--theme-origin');
      root.style.removeProperty('--theme-radius');
    });
  }, true);
};

NexT.boot.registerImageViewer = function() {
  const viewer = document.querySelector('.image-viewer');
  if (!viewer || !viewer.showModal) return;

  const content = viewer.querySelector('.image-viewer-content');
  const image = content.querySelector('img');
  const zoom = viewer.querySelector('.image-viewer-zoom');
  const close = viewer.querySelector('.image-viewer-close');

  // Capture before PJAX handles the link, including links in newly loaded posts.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey) return;
    const link = event.target.closest('.post-body a[href]');
    if (!link || link.hasAttribute('download')) return;
    const matchesImage = img => img.src === link.href || img.dataset.original === link.getAttribute('href');
    const thumbnail = link.querySelector('img');
    if (link.textContent.trim() !== '放大看图' && !(thumbnail && matchesImage(thumbnail))) return;

    event.preventDefault();
    const original = thumbnail || [...link.closest('.post-body').querySelectorAll('img')].find(matchesImage);
    image.alt = (original && original.alt) || '文章插图';
    image.src = link.href;
    document.documentElement.classList.add('image-viewer-open');
    viewer.showModal();
    content.scrollTo(0, 0);
  }, true);

  zoom.addEventListener('click', () => {
    const center = (content.scrollTop + content.clientHeight / 2) / content.scrollHeight;
    const enlarged = image.classList.toggle('enlarged');
    zoom.textContent = enlarged ? '适应宽度' : '放大';
    content.scrollTop = center * content.scrollHeight - content.clientHeight / 2;
    content.scrollLeft = (content.scrollWidth - content.clientWidth) / 2;
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (!event.target.closest('button, img')) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    document.documentElement.classList.remove('image-viewer-open');
    image.removeAttribute('src');
    image.classList.remove('enlarged');
    zoom.textContent = '放大';
  });
  window.addEventListener('pjax:send', () => viewer.close());
};

NexT.boot.registerEvents = function() {

  NexT.boot.registerThemeReveal();
  NexT.boot.registerImageViewer();
  NexT.utils.registerScrollPercent();
  NexT.utils.registerCanIUseTag();

  // Mobile top menu bar.
  document.querySelector('.site-nav-toggle .toggle').addEventListener('click', () => {
    event.currentTarget.classList.toggle('toggle-close');
    var siteNav = document.querySelector('.site-nav');
    var animateAction = siteNav.classList.contains('site-nav-on') ? 'slideUp' : 'slideDown';

    if (typeof Velocity === 'function') {
      Velocity(siteNav, animateAction, {
        duration: 200,
        complete: function() {
          siteNav.classList.toggle('site-nav-on');
        }
      });
    } else {
      siteNav.classList.toggle('site-nav-on');
    }
  });

  var TAB_ANIMATE_DURATION = 200;
  document.querySelectorAll('.sidebar-nav li').forEach((element, index) => {
    element.addEventListener('click', event => {
      var item = event.currentTarget;
      var activeTabClassName = 'sidebar-nav-active';
      var activePanelClassName = 'sidebar-panel-active';
      if (item.classList.contains(activeTabClassName)) return;

      var targets = document.querySelectorAll('.sidebar-panel');
      var target = targets[index];
      var currentTarget = targets[1 - index];
      window.anime({
        targets : currentTarget,
        duration: TAB_ANIMATE_DURATION,
        easing  : 'linear',
        opacity : 0,
        complete: () => {
          // Prevent adding TOC to Overview if Overview was selected when close & open sidebar.
          currentTarget.classList.remove(activePanelClassName);
          target.style.opacity = 0;
          target.classList.add(activePanelClassName);
          window.anime({
            targets : target,
            duration: TAB_ANIMATE_DURATION,
            easing  : 'linear',
            opacity : 1
          });
        }
      });

      [...item.parentNode.children].forEach(element => {
        element.classList.remove(activeTabClassName);
      });
      item.classList.add(activeTabClassName);
    });
  });

  window.addEventListener('resize', NexT.utils.initSidebarDimension);

  window.addEventListener('hashchange', () => {
    var tHash = location.hash;
    if (tHash !== '' && !tHash.match(/%\S{2}/)) {
      var target = document.querySelector(`.tabs ul.nav-tabs li a[href="${tHash}"]`);
      target && target.click();
    }
  });
};

NexT.boot.refresh = function() {

  /**
   * Register JS handlers by condition option.
   * Need to add config option in Front-End at 'layout/_partials/head.swig' file.
   */
  CONFIG.fancybox && NexT.utils.wrapImageWithFancyBox();
  CONFIG.mediumzoom && window.mediumZoom('.post-body :not(a) > img, .post-body > img');
  CONFIG.lazyload && window.lozad('.post-body img').observe();
  CONFIG.pangu && window.pangu.spacingPage();

  CONFIG.exturl && NexT.utils.registerExtURL();
  CONFIG.copycode.enable && NexT.utils.registerCopyCode();
  NexT.utils.registerTabsTag();
  NexT.utils.registerActiveMenuItem();
  NexT.utils.registerLangSelect();
  NexT.utils.registerSidebarTOC();
  NexT.utils.wrapTableWithBox();
  NexT.utils.registerVideoIframe();
};

NexT.boot.motion = function() {
  // Define Motion Sequence & Bootstrap Motion.
  if (CONFIG.motion.enable) {
    NexT.motion.integrator
      .add(NexT.motion.middleWares.logo)
      .add(NexT.motion.middleWares.menu)
      .add(NexT.motion.middleWares.postList)
      .add(NexT.motion.middleWares.sidebar)
      .bootstrap();
  }
  NexT.utils.updateSidebarPosition();
};

document.addEventListener('DOMContentLoaded', () => {
  NexT.boot.registerEvents();
  NexT.boot.refresh();
  NexT.boot.motion();
});
