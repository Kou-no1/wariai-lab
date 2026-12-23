export function plain(el: Element) {
  const node = el.cloneNode(true) as Element;
  node.querySelectorAll("rt").forEach((rt) => rt.remove());
  return node.textContent;
}
