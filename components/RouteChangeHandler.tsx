'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

export default function RouteChangeHandler() {
  const pathname = usePathname();
  const isFirstLoad = useRef(true);

  useEffect(() => {
    // Skip first load — $(document).ready() handles that
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }

    // Re-initialize jQuery plugins after client-side navigation
    const timer = setTimeout(() => {
      const $ = (window as any).jQuery;
      const INSPIRO = (window as any).INSPIRO;
      if (!$ || !INSPIRO) return;

      try {
        // Destroy existing Owl Carousel instances to prevent duplicates
        $('.owl-carousel, .carousel.owl-loaded').each(function (this: HTMLElement) {
          const $el = $(this);
          if ($el.data('owl.carousel')) {
            $el.trigger('destroy.owl.carousel');
            $el.removeClass('owl-loaded owl-hidden owl-carousel carousel-loaded');
            $el.find('.owl-stage-outer').children().unwrap();
            $el.find('.owl-nav, .owl-dots').remove();
          }
        });

        // Re-query and initialize carousels directly (bypasses stale cached selectors)
        const $carouselIcons = ['<i class="fa fa-angle-left"></i>', '<i class="fa fa-angle-right"></i>'];

        $('.carousel').each(function (this: HTMLElement) {
          const elem = $(this);
          // Skip if already initialized
          if (elem.data('owl.carousel')) return;

          const carouselNav = elem.attr('data-arrows') !== 'false';
          const carouselDots = elem.attr('data-dots') !== 'false';
          const carouselAutoPlay = elem.attr('data-autoplay') === 'true';
          const carouselAutoplayTimeout = Number(elem.attr('data-autoplay-timeout')) || 5000;
          const carouselLoop = elem.attr('data-loop') === 'true';
          const carouselMargin = Number(elem.attr('data-margin')) || 0;
          const carouselItems = Number(elem.attr('data-items')) || 4;
          const carouselItemsLg = Number(elem.attr('data-items-lg')) || carouselItems;
          const carouselItemsMd = Number(elem.attr('data-items-md')) || carouselItemsLg;
          let carouselItemsSm = Number(elem.attr('data-items-sm')) || (carouselItemsMd >= 3 ? 2 : carouselItemsMd);
          let carouselItemsXs = Number(elem.attr('data-items-xs')) || (carouselItemsSm >= 2 ? 2 : carouselItemsSm);
          const carouselItemsXxs = Number(elem.attr('data-items-xxs')) || (carouselItemsXs >= 1 ? 1 : carouselItemsXs);

          elem.owlCarousel({
            nav: carouselNav,
            dots: carouselDots,
            navText: $carouselIcons,
            autoplay: carouselAutoPlay,
            autoplayTimeout: carouselAutoplayTimeout,
            autoplayHoverPause: true,
            loop: carouselLoop,
            margin: carouselMargin,
            smartSpeed: 1300,
            rtl: INSPIRO.core.rtlStatus(),
            onInitialize: function () {
              elem.addClass('carousel-loaded owl-carousel');
            },
            responsive: {
              0: { items: carouselItemsXxs },
              480: { items: carouselItemsXs },
              768: { items: carouselItemsSm },
              992: { items: carouselItemsMd },
              1200: { items: carouselItemsLg },
            },
          });
        });

        // Re-init other elements
        INSPIRO.elements.functions();
        INSPIRO.widgets.functions();
        if (INSPIRO.lightBoxInspiro) {
          INSPIRO.lightBoxInspiro();
        }
      } catch (e) {
        // Silently handle if plugins aren't loaded yet
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
