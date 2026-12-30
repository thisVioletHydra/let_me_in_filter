import type { ObjectDirective } from 'vue';

// Keep the preload distance stable even when the browser expands its lazy-load window on reload.
const nearby = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting === false)
      continue;

    const image = entry.target;
    if (image instanceof HTMLImageElement && image.dataset.src) {
      image.src = image.dataset.src;
      nearby.unobserve(image);
    }
  }
}, { scrollMargin: '320px 0px' });

export const vCatalogIcon: ObjectDirective<HTMLImageElement, string | undefined> = {
  mounted: (image) => {
    nearby.observe(image);
  },
  updated: (image, binding) => {
    if (binding.value !== binding.oldValue) {
      image.removeAttribute('src');
      nearby.observe(image);
    }
  },
  unmounted: (image) => {
    nearby.unobserve(image);
  },
};
