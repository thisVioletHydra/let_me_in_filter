import { defineAsyncComponent } from 'vue';

import UniquesError from '#features/uniques/UniquesError.vue';
import UniquesLoading from '#features/uniques/UniquesLoading.vue';

// After a deploy, an open tab can request a chunk name that no longer exists.
// Reload once per session to pick up the new build; a second failure shows a message instead.
const reloadKey = 'loot.chunk-reload';
export const UniqueCatalog = defineAsyncComponent({
  loader: () => import('#features/uniques/UniqueCatalog.vue'),
  loadingComponent: UniquesLoading,
  errorComponent: UniquesError,
  delay: 0,
  onError: (_error, retry, fail, attempts) => {
    if (attempts <= 1) {
      retry();

      return;
    }

    if (sessionStorage.getItem(reloadKey) === null) {
      sessionStorage.setItem(reloadKey, '1');
      window.location.reload();

      return;
    }

    fail();
  },
});
