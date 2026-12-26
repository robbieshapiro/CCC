// A short buzz in the hand. Android phones vibrate. iPhones have no vibration for web pages, but flipping a switch taps:
// that works up to iOS 26.4 (Apple closed it in 26.5), so newer iPhones feel nothing and nothing breaks.
let flip: HTMLLabelElement | null = null;
const tap = () => {
  if (!flip) {
    flip = document.createElement('label');
    flip.setAttribute('aria-hidden', 'true');
    flip.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.tabIndex = -1;
    box.setAttribute('switch', '');
    flip.appendChild(box);
    document.body.appendChild(flip);
  }
  flip.click();
};
// on, off, on, in milliseconds
export function buzz(pattern: number[]) {
  try {
    if ('vibrate' in navigator) return void navigator.vibrate(pattern);
    let at = 0;
    pattern.forEach((ms, i) => {
      if (i % 2 === 0) window.setTimeout(tap, at);
      at += ms;
    });
  } catch {
    /* fine */
  }
}
