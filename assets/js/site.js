// The movement on this site. Nothing here is needed to read it, and nothing is stored or sent.
// The hens move like in the app: the same layers, the same poses and springs.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));
const between = (low, high) => low + Math.random() * (high - low);

// ---- Springs, as a CSS time and curve ----

const hasLinear = CSS.supports('transition-timing-function', 'linear(0, 1)');
const springs = new Map();

function spring(duration, bounce = 0) {
  const key = `${duration}/${bounce}`;
  if (!springs.has(key)) springs.set(key, makeSpring(duration, bounce));
  return springs.get(key);
}

function makeSpring(duration, bounce) {
  const damping = Math.min(1 - bounce, 0.999);
  const time = duration / damping;
  if (!hasLinear) return { time: time * 1000, curve: 'cubic-bezier(.23, 1, .32, 1)' };
  const speed = (2 * Math.PI) / duration;
  const swing = speed * Math.sqrt(1 - damping ** 2);
  const steps = 24;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    if (i === 0 || i === steps) return i / steps;
    const t = (i / steps) * time;
    const value = 1 - Math.exp(-damping * speed * t) * (Math.cos(swing * t) + ((damping * speed) / swing) * Math.sin(swing * t));
    return Number(value.toFixed(3));
  });
  return { time: time * 1000, curve: `linear(${points.join(', ')})` };
}

// ---- The hens ----

// Page of the layers, width she stands on, and the points she turns around. In drawing units, from the app.
const HENS = {
  chiken: { page: [-90, -100, 800, 950], frame: [-10, -14, 650, 850], neck: [384, 300], shoulder: [292, 440], front: ['head', 'wing'], back: ['wingback', 'headback'] },
  nugget: { page: [-130, -150, 820, 1025], frame: [-10, -90, 550, 935], neck: [280, 312], shoulder: [200, 440], front: ['head', 'wing'], back: ['wingback', 'headback'] },
  cashew: { page: [-150, -110, 1090, 800], frame: [-92, -20, 960, 690], neck: [414, 230], shoulder: [190, 330], front: ['wing', 'face'], back: ['wingback'] },
};
const TURNS_WITH = { head: 'neck', headback: 'neck', face: 'neck', gaze: 'neck', wing: 'shoulder', wingback: 'shoulder' };

const beat = (seconds, bounce, hold, pose) => ({ seconds, bounce, hold, pose });
const HOME = beat(0.5, 0.35, 0, {});
const curious = [beat(0.32, 0.3, 0.55, { lean: 1.2, head: 9 }), beat(0.3, 0.25, 0.3, { lean: -0.8, head: -5, wing: 4 })];
const hop = [beat(0.13, 0, 0, { squash: 0.08, head: 3 }), beat(0.2, 0, 0, { lift: 62, squash: -0.05, head: -3, wing: 24 }), beat(0.15, 0, 0, { squash: 0.09, head: 2, wing: -4 })];
const flutter = [
  beat(0.08, 0, 0, { squash: 0.07 }), beat(0.12, 0, 0, { lift: 52, squash: -0.05, lean: -2, head: -4, wing: 34 }), beat(0.1, 0, 0, { squash: 0.07, wing: -4 }),
  beat(0.13, 0, 0, { lift: 74, squash: -0.06, lean: 2, head: 4, wing: 40 }), beat(0.11, 0, 0, { squash: 0.09, wing: -5 }),
];
const shrug = [beat(0.34, 0, 0.24, { squash: 0.035, shut: true }), beat(0.5, 0.2, 0.1, { squash: -0.03, wing: 9 })];
const settle = [beat(0.42, 0, 0, { squash: 0.05, lean: -0.8 }), beat(0.5, 0.3, 0, { squash: -0.015, lean: 0.8 })];
const peck = [
  beat(0.22, 0, 0.05, { lean: 5, head: 9, squash: 0.02 }), beat(0.14, 0, 0, { lean: 3, head: 1 }),
  beat(0.13, 0, 0.04, { lean: 6, head: 9, squash: 0.03 }), beat(0.14, 0, 0, { lean: 3, head: 1 }),
  beat(0.13, 0, 0.08, { lean: 6, head: 9, squash: 0.03 }),
];
const jolt = [beat(0.12, 0, 0, { lift: 26, squash: -0.03, wing: 14 }), beat(0.12, 0, 0, { squash: 0.06 })];
const landed = [beat(0.09, 0, 0, { squash: 0.07 })];

/** Chiken is curious, Nugget is quick, Cashew takes her time. */
const CHARACTER = {
  chiken: { touched: (n) => (n % 2 ? hop : curious), idle: curious, noticed: { lean: 1, head: 7 }, blink: 0.11 },
  nugget: { touched: () => flutter, idle: peck, noticed: { lean: -1, head: -4, wing: 12 }, blink: 0.11 },
  cashew: { touched: (n) => (n % 3 ? settle : shrug), idle: settle, noticed: { squash: 0.03, shut: true }, blink: 0.33 },
};

class Hen {
  #parts = new Map();
  #run = 0;
  #taps = 0;
  #blinkTimer = 0;
  isVisible = false;
  isBusy = false;

  constructor(element) {
    this.element = element;
    this.kind = Object.keys(HENS).find((name) => element.classList.contains(name));
    this.shape = HENS[this.kind];
    this.character = CHARACTER[this.kind];
    this.sleeps = element.classList.contains('asleep');
  }

  get moves() { return this.isVisible && !calm.matches && !document.hidden && this.#parts.size > 0; }

  /** Builds the layers on top of the flat picture, and only shows them when all of them are there. */
  async wake() {
    const name = this.sleeps ? 'cashew-slaapt' : this.kind;
    const folder = new URL('lagen/', this.element.querySelector('img').src);
    const make = (tag, className) => Object.assign(document.createElement(tag), { className });
    const layer = (part) => Object.assign(make('img', part), { src: new URL(`${name}-${part}.svg`, folder).href, alt: '', draggable: false });
    const page = make('span', 'hen-page');
    const [breath, body, gaze] = [make('span', 'breath'), make('span', 'pose'), make('span', 'gaze')];
    page.ariaHidden = 'true';
    gaze.append(...(this.sleeps ? [] : [layer('eyes')]), layer('lids'));
    body.append(...[...this.shape.back, 'body', ...this.shape.front].map(layer), gaze);
    breath.append(body);
    page.append(breath);

    const [x, y, width, height] = this.shape.page;
    const origin = ([px, py]) => `${((px - x) / width) * 100}% ${((py - y) / height) * 100}%`;
    const [fx, fy, fw, fh] = this.shape.frame;
    const ground = origin([fx + fw / 2, fy + fh - 20]);
    breath.style.transformOrigin = ground;
    body.style.transformOrigin = ground;
    for (const part of [...body.children]) {
      const point = this.shape[TURNS_WITH[part.className]];
      if (point) part.style.transformOrigin = origin(point);
    }
    try {
      await Promise.all([...page.querySelectorAll('img')].map((image) => image.decode()));
    } catch {
      return; // The flat picture simply stays.
    }
    this.element.append(page);
    this.#parts = new Map([['body', body], ...[...body.children].filter((part) => TURNS_WITH[part.className]).map((part) => [part.className, part])]);
    this.element.classList.add('alive', 'can-tap');
    this.element.addEventListener('click', () => this.play(this.sleeps ? settle : this.character.touched(this.#taps++)));
    this.element.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && this.notice());
    this.element.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && !this.isBusy && this.#take(HOME));
    this.#planBlink();
  }

  /** Beats one after another. A new reaction takes over from wherever she is now. */
  async play(beats) {
    if (!this.moves) return;
    const run = ++this.#run;
    this.isBusy = true;
    for (const next of beats) {
      this.#take(next);
      await wait(next.seconds * 0.82 + next.hold);
      if (run !== this.#run) return;
    }
    this.#take(HOME);
    this.isBusy = false;
  }

  /** She looks up as long as the mouse is on her. */
  notice() {
    if (this.moves && !this.isBusy && !this.sleeps) this.#take(beat(0.32, 0.3, 0, this.character.noticed));
  }

  #take({ seconds, bounce, pose }) {
    const { lift = 0, squash = 0, lean = 0, head = 0, wing = 0, shut = false } = pose;
    const { time, curve } = spring(seconds, bounce);
    const scale = this.element.offsetWidth / this.shape.frame[2];
    for (const [name, part] of this.#parts) {
      part.style.transition = `transform ${time}ms ${curve}`;
      if (name === 'body') part.style.transform = `translateY(${-lift * scale}px) rotate(${lean}deg) scale(${1 + squash * 0.6}, ${1 - squash})`;
      else part.style.transform = `rotate(${TURNS_WITH[name] === 'neck' ? head : wing}deg)`;
    }
    this.#parts.get('body').classList.toggle('shut', shut);
  }

  #planBlink() {
    if (this.sleeps) return;
    clearTimeout(this.#blinkTimer);
    this.#blinkTimer = setTimeout(async () => {
      const body = this.#parts.get('body');
      for (let times = Math.random() < 0.22 ? 2 : 1; times > 0 && this.moves && !this.isBusy; times -= 1) {
        body.classList.add('shut');
        await wait(this.character.blink);
        if (!this.isBusy) body.classList.remove('shut');
        await wait(0.11);
      }
      this.#planBlink();
    }, between(2.4, 6.2) * 1000);
  }
}

const hens = [...document.querySelectorAll('.hen')].map((element) => new Hen(element));

const henWatcher = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const hen = hens.find(({ element }) => element === target);
    hen.isVisible = isIntersecting;
    target.classList.toggle('on-screen', isIntersecting);
  }
}, { threshold: 0.2 });

/** Now and then one hen does something of her own. Never two at once. */
async function idle() {
  for (;;) {
    await wait(between(6, 11));
    const ready = hens.filter((hen) => hen.moves && !hen.isBusy && !hen.element.matches(':hover'));
    const hen = ready[Math.floor(Math.random() * ready.length)];
    if (hen) await hen.play(hen.character.idle);
  }
}

/** Cashew lands, and the other two feel it. */
async function greet() {
  const flock = hens.filter(({ element }) => element.closest('.flock'));
  const cashew = flock.find(({ kind }) => kind === 'cashew');
  if (!cashew || calm.matches) return;
  const fall = cashew.element.getAnimations().find(({ animationName }) => animationName === 'drop-in');
  if (!fall || fall.playState === 'finished') return;
  await fall.finished.catch(() => {});
  cashew.play(landed);
  for (const hen of flock.filter((other) => other !== cashew).reverse()) {
    hen.play(jolt);
    await wait(0.05);
  }
}

// ---- Coming in while you scroll ----

function arrive() {
  if (calm.matches || !('IntersectionObserver' in window)) return;
  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('wait');
      watcher.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const element of document.querySelectorAll('main .phone-in, main .demo, .stage .hen, .own .hen')) {
    // What is already on the screen stays as it is, so nothing disappears and comes back.
    if (element.getBoundingClientRect().top < innerHeight) continue;
    element.classList.add('wait');
    watcher.observe(element);
  }
  calm.addEventListener('change', () => document.querySelectorAll('.wait').forEach((element) => element.classList.remove('wait')));
}

// ---- Phones: lean to the mouse, and open large ----

const MOST_LEAN = 5;

function lean(phone) {
  phone.addEventListener('pointermove', ({ clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse' || !mouse.matches || calm.matches) return;
    const box = phone.parentElement.getBoundingClientRect();
    const [x, y] = [(clientX - box.left) / box.width - 0.5, (clientY - box.top) / box.height - 0.5];
    phone.style.transform = `rotateX(${(-y * MOST_LEAN).toFixed(2)}deg) rotateY(${(x * 2 * MOST_LEAN).toFixed(2)}deg)`;
  });
  phone.addEventListener('pointerleave', () => { phone.style.transform = ''; });
}

function makeZoom() {
  const dialog = Object.assign(document.createElement('dialog'), { className: 'zoom', ariaLabel: 'Schermfoto, groot' });
  const frame = Object.assign(document.createElement('span'), { className: 'frame' });
  const image = Object.assign(document.createElement('img'), { width: 780, height: 1696 });
  const button = Object.assign(document.createElement('button'), { className: 'button', type: 'button', textContent: 'Sluit' });
  frame.append(image);
  dialog.append(frame, button);
  document.body.append(dialog);
  let from = null;
  let isClosing = false;

  /** Grows out of the phone you tapped, and goes back to it. */
  const move = (seconds, direction) => {
    const [small, large] = [from.getBoundingClientRect(), frame.getBoundingClientRect()];
    const start = `translate(${small.left + small.width / 2 - large.left - large.width / 2}px, ${small.top - large.top}px) scale(${small.width / large.width})`;
    const { time, curve } = spring(seconds, direction === 'normal' ? 0.14 : 0);
    const steps = calm.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: start }, { transform: 'none' }];
    const timing = { duration: calm.matches ? 200 : time, direction, fill: 'both' };
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, direction, fill: 'both', pseudoElement: '::backdrop' });
    button.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, direction, fill: 'both' });
    frame.style.transformOrigin = '50% 0';
    return frame.animate(steps, { ...timing, easing: calm.matches ? 'ease' : curve });
  };
  const stop = () => dialog.getAnimations({ subtree: true }).forEach((animation) => animation.cancel());

  const close = async () => {
    if (isClosing || !dialog.open) return;
    isClosing = true;
    stop();
    await move(0.26, 'reverse').finished.catch(() => {});
    dialog.close();
  };
  dialog.addEventListener('click', close);
  dialog.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  dialog.addEventListener('close', () => {
    stop();
    isClosing = false;
    from.style.visibility = '';
    document.documentElement.classList.remove('locked');
    document.body.style.paddingRight = '';
  });

  return (phone) => {
    if (dialog.open) return;
    const picture = phone.querySelector('img');
    from = phone.querySelector('.frame');
    phone.style.transform = '';
    Object.assign(image, { src: picture.currentSrc || picture.src, alt: picture.alt });
    document.body.style.paddingRight = `${innerWidth - document.documentElement.clientWidth}px`;
    document.documentElement.classList.add('locked');
    dialog.showModal();
    move(0.42, 'normal');
    from.style.visibility = 'hidden';
  };
}

function phones() {
  const all = document.querySelectorAll('a.phone');
  if (!all.length || !window.HTMLDialogElement) return;
  const open = makeZoom();
  for (const phone of all) {
    lean(phone);
    phone.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
      event.preventDefault();
      open(phone);
    });
  }
}

// ---- Questions: what stands below slides away and shows the answer ----

function questions() {
  const all = [...document.querySelectorAll('.q')];
  const below = (item) => [...all.slice(all.indexOf(item) + 1), document.querySelector('.end')];
  const running = new Map();

  const slide = (item, height, isOpening) => {
    const { time, curve } = spring(isOpening ? 0.42 : 0.3, isOpening ? 0.1 : 0);
    return below(item).map((element) => element.animate(
      isOpening ? [{ transform: `translateY(${-height}px)` }, { transform: 'none' }] : [{ transform: 'none' }, { transform: `translateY(${-height}px)` }],
      { duration: time, easing: curve, composite: 'add', fill: isOpening ? 'none' : 'forwards' },
    ));
  };
  const finish = async (item, moves) => {
    running.set(item, moves);
    try { await Promise.all(moves.map((move) => move.finished)); } catch { return false; }
    return running.get(item) === moves;
  };

  for (const item of all) {
    item.querySelector('summary').addEventListener('click', async (event) => {
      if (calm.matches) return;
      event.preventDefault();
      // A second tap halfway turns the same movement around.
      if (running.has(item)) {
        item.classList.toggle('closing');
        running.get(item).forEach((move) => move.reverse());
        return;
      }
      const isOpening = !item.open;
      item.open = true;
      item.classList.toggle('closing', !isOpening);
      const moves = slide(item, item.querySelector('.answer').offsetHeight, isOpening);
      if (!(await finish(item, moves))) return;
      if (item.classList.contains('closing')) item.open = false;
      item.classList.remove('closing');
      moves.forEach((move) => move.cancel());
      running.delete(item);
    });
  }
}

// ---- Privacy page: which part you are reading ----

const READING_LINE = 140;

function contents() {
  const links = [...document.querySelectorAll('.toc a')];
  if (!links.length) return;
  const parts = links.map((link) => document.querySelector(link.hash));
  let chosen = -1; // The part you clicked counts until you scroll by yourself, also when it can't reach the top.
  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const passed = atEnd ? parts.length - 1 : parts.findLastIndex((part) => part.getBoundingClientRect().top < READING_LINE);
    const reading = chosen >= 0 ? chosen : passed;
    links.forEach((link, i) => (i === reading ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current')));
  };
  links.forEach((link, i) => link.addEventListener('click', () => { chosen = i; mark(); }));
  for (const own of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(own, () => { chosen = -1; }, { passive: true });
  let isPlanned = false;
  addEventListener('scroll', () => {
    if (isPlanned) return;
    isPlanned = true;
    requestAnimationFrame(() => { isPlanned = false; mark(); });
  }, { passive: true });
  mark();
}

arrive();
phones();
questions();
contents();
if (hens.length && !calm.matches) {
  hens.forEach((hen) => henWatcher.observe(hen.element));
  Promise.all(hens.map((hen) => hen.wake())).then(idle);
  greet();
}
