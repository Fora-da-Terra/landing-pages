'use strict';

(() => {
  if (location.origin !== 'https://pages.foradaterra.com.br') return;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-K9HB77M5';
  document.head.append(tag);

  window.trackPlannerEvent = eventName => {
    window.dataLayer.push({ event: eventName });
  };
})();
