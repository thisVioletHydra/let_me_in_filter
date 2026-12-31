// A light notice in the corner while a new version replaces the running one. It is plain DOM
// outside #app, so it stays through the change; it never takes a press or moves the page.
let toast: HTMLElement | undefined;

export function showUpdateToast(): void {
  if (toast)
    return;

  toast = document.createElement('p');
  toast.className = 'update-toast';
  toast.setAttribute('role', 'status');
  toast.append(document.createElement('i'), 'Идёт обновление');
  document.body.append(toast);
}

export function hideUpdateToast(): void {
  toast?.remove();
  toast = undefined;
}
