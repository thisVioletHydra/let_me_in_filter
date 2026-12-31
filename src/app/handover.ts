// The screen across a change of the running build: a still copy of the old one covers the new
// one until it is ready, then scroll, search fields and opened blocks are put back.

type Place = { path: number[], top: number, left: number };

const root = () => document.getElementById('app')!;

function pathTo(element: Element, top: Element): number[] {
  const path: number[] = [];

  for (let node = element; node !== top && node.parentElement; node = node.parentElement)
    path.unshift([...node.parentElement.children].indexOf(node));

  return path;
}

const follow = (top: Element, path: number[]) => path.reduce<Element | undefined>((node, index) => node?.children[index], top);

function scrolled(top: Element): Place[] {
  return [top, ...top.querySelectorAll('*')]
    .filter(element => element.scrollTop > 0 || element.scrollLeft > 0)
    .map(element => ({ path: pathTo(element, top), top: element.scrollTop, left: element.scrollLeft }));
}

function scroll(top: Element, places: Place[]): void {
  for (const place of places) {
    const element = follow(top, place.path);
    if (element) {
      element.scrollTop = place.top;
      element.scrollLeft = place.left;
    }
  }
}

const searches = () => [...root().querySelectorAll<HTMLInputElement>('input[type="search"]:not([data-update-kept])')];
const blocks = () => [...root().querySelectorAll('details')];
const title = (block: HTMLDetailsElement) => block.querySelector('summary')?.textContent?.trim() ?? '';

// Call while the old app is still on the screen.
export function capture() {
  const old = root();
  const places = scrolled(old);
  const page = { x: window.scrollX, y: window.scrollY };
  const fields = searches().filter(field => field.value).map(field => ({ label: field.ariaLabel, value: field.value }));
  const opened = blocks().map(block => ({ title: title(block), open: block.open }));
  const still = old.cloneNode(true) as HTMLElement;
  still.setAttribute('inert', '');
  still.dataset.still = '';

  return {
    cover: (): void => {
      old.after(still);
      scroll(still, places);
    },
    reveal: (): void => {
      // Typing again is how a new app learns the query.
      for (const { label, value } of fields) {
        const field = searches().find(entry => entry.ariaLabel === label);
        if (field) {
          field.value = value;
          field.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }

      for (const [index, block] of blocks().entries()) {
        if (opened[index]?.title === title(block))
          block.open = opened[index].open;
      }

      // The list is laid out again after the fields, so the places are set in the next task.
      window.setTimeout(() => {
        scroll(root(), places);
        window.scrollTo(page.x, page.y);
        still.remove();
      }, 60);
    },
  };
}
