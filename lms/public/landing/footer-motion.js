/* Optional playful reactions, limited to the existing footer illustrations. */
(() => {
 function mountFooterMotion(root=document){
  const footer = root.querySelector('.home-footer');
  if (!footer || !Element.prototype.animate) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mascot = footer.querySelector('.footer-mascots');
  const images = [...footer.querySelectorAll('.footer-mascots,.footer-decoration,.footer-books,.footer-cap')];
  const playing = new Map();
  const cooldown = new WeakMap();
  const between = (min, max) => min + Math.random() * (max - min);

  function react(image, smallReaction = false) {
    if (reducedMotion.matches || playing.has(image) || performance.now() < (cooldown.get(image) || 0)) return;
    const isMascot = image === mascot;
    const direction = Math.random() < .5 ? -1 : 1;
    const distance = smallReaction ? 12 : isMascot ? between(35, 65) : between(45, 95);
    const lift = smallReaction ? 18 : isMascot ? between(55, 90) : between(90, 150);
    const spin = smallReaction ? direction * 3 : direction * (isMascot ? between(6, 12) : between(120, 260));
    const rect = image.getBoundingClientRect();
    const bounds = footer.getBoundingClientRect();
    const layout = footer.querySelector('.footer-reference-layout');
    const scale = layout.getBoundingClientRect().width / layout.offsetWidth;
    const clampX = (x) => Math.max((bounds.left + 8 - rect.left) / scale, Math.min(x, (bounds.right - 8 - rect.right) / scale));
    const clampY = (y) => Math.max((bounds.top + 8 - rect.top) / scale, Math.min(y, (bounds.bottom - 8 - rect.bottom) / scale));
    const animation = image.animate([
      { translate: '0px 0px', rotate: '0deg', offset: 0 },
      { translate: `${clampX(direction * distance)}px ${clampY(-lift)}px`, rotate: `${spin}deg`, offset: .32, easing: 'ease-in-out' },
      { translate: `${clampX(-direction * distance * .45)}px ${clampY(-lift * .4)}px`, rotate: `${isMascot ? -spin * .35 : direction * 300}deg`, offset: .66, easing: 'cubic-bezier(.18,.75,.25,1)' },
      { translate: '0px 0px', rotate: `${isMascot ? 0 : direction * 360}deg`, offset: 1 },
    ], { duration: smallReaction ? 650 : isMascot ? 1300 : 1850, easing: 'ease-out' });
    playing.set(image, animation);
    cooldown.set(image, Infinity);
    const settle = () => {
      playing.delete(image);
      cooldown.set(image, performance.now() + 750);
    };
    animation.onfinish = settle;
    animation.oncancel = settle;
    if (!isMascot && mascot) react(mascot, true);
  }

  for (const image of images) {
    image.classList.add('footer-motion');
    image.draggable = false;
    image.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') react(image);
    });
    image.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'mouse') react(image);
    });
  }
  const onMotionChange = () => {
    if (reducedMotion.matches) for (const animation of playing.values()) animation.cancel();
  };
  reducedMotion.addEventListener('change',onMotionChange);
  return ()=>{reducedMotion.removeEventListener('change',onMotionChange);for(const animation of playing.values())animation.cancel()};
 }
 window.tramaverseMountFooterMotion=mountFooterMotion;
 mountFooterMotion();
})();
