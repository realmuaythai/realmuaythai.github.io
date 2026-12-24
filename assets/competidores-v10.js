const realFighters = [
  {
    "name": "Kristoffer",
    "fights": 14,
    "belts": 3,
    "quote": "14 batalhas. 3 cinturões. Uma história que continua sendo escrita.",
    "description": "Kristoffer representa a Real Muay Thai com 14 lutas registradas em sua trajetória. Com 3 cinturões conquistados, seu nome faz parte das conquistas da equipe.",
    "image": "/assets/competidores/01.webp"
  },
  {
    "name": "Samuel",
    "fights": 19,
    "belts": 2,
    "quote": "A experiência entra no ringue. A próxima conquista começa no treino.",
    "description": "Samuel representa a Real Muay Thai com 19 lutas registradas em sua trajetória. Com 2 cinturões conquistados, seu nome faz parte das conquistas da equipe.",
    "image": "/assets/competidores/02.webp"
  },
  {
    "name": "TH",
    "fights": 14,
    "belts": null,
    "quote": "Cada round deixa uma lição. Cada treino abre um caminho.",
    "description": "TH representa a Real Muay Thai com 14 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/03.webp"
  },
  {
    "name": "Izabela",
    "fights": 6,
    "belts": 1,
    "quote": "O começo de uma história também merece fazer barulho.",
    "description": "Izabela representa a Real Muay Thai com 6 lutas registradas em sua trajetória. Com 1 cinturão conquistado, seu nome faz parte das conquistas da equipe.",
    "image": "/assets/competidores/isabela-foto-v8.png"
  },
  {
    "name": "Wendel",
    "fights": 6,
    "belts": null,
    "quote": "O próximo desafio começa antes do primeiro gongo.",
    "description": "Wendel representa a Real Muay Thai com 6 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/05.webp"
  },
  {
    "name": "João Filho",
    "fights": 8,
    "belts": 1,
    "quote": "Um cinturão na trajetória. Novos capítulos pela frente.",
    "description": "João Filho representa a Real Muay Thai com 8 lutas registradas em sua trajetória. Com 1 cinturão conquistado, seu nome faz parte das conquistas da equipe.",
    "image": "/assets/competidores/06.webp"
  },
  {
    "name": "Joshua",
    "fights": 2,
    "belts": null,
    "quote": "Toda grande trajetória começa com o primeiro passo no ringue.",
    "description": "Joshua representa a Real Muay Thai com 2 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/07.webp"
  },
  {
    "name": "Antonio",
    "fights": 1,
    "belts": null,
    "quote": "A primeira luta é só o início da história.",
    "description": "Antonio representa a Real Muay Thai com 1 luta registrada em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/antonio-foto-v4.jpg"
  },
  {
    "name": "Iago",
    "fights": 10,
    "belts": null,
    "quote": "Dez lutas na caminhada. O horizonte continua aberto.",
    "description": "Iago representa a Real Muay Thai com 10 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/09.webp"
  },
  {
    "name": "Narão",
    "fights": 2,
    "belts": null,
    "quote": "O ringue é o começo. A evolução é o caminho.",
    "description": "Narão representa a Real Muay Thai com 2 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/10.webp"
  },
  {
    "name": "Thiago",
    "fights": 2,
    "belts": null,
    "quote": "Cada novo round é uma oportunidade de escrever mais.",
    "description": "Thiago representa a Real Muay Thai com 2 lutas registradas em sua trajetória. Uma história que faz parte da nossa equipe, um encontro de cada vez.",
    "image": "/assets/competidores/11.webp"
  }
];

(() => {
  const section = document.querySelector('#competidores');
  if (!section) return;
  const buttons = [...section.querySelectorAll('[data-fighter]')];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = section.querySelector('.fighter-motion-toggle');
  // --- Elephant training mini-game: 8-frame sprite (guard + 7 strikes, bag and label drawn in each frame). ---
  const arena = section.querySelector('.fighter-arena');
  const trainingButton = section.querySelector('.fighter-training-button');
  const game = (() => {
    const sprite = arena.querySelector('.training-sprite');
    const STRIKES = 7, HOLD = 460, IDLE_EVERY = 2600, IDLE_HOLD = 220;
    let next = 0, running = false, holdTimer, idleTimer;
    function show(frame, hit) {
      sprite.style.backgroundPositionX = (frame / STRIKES * 100) + '%';
      sprite.classList.remove('is-hit');
      if (hit && running) { void sprite.offsetWidth; sprite.classList.add('is-hit'); }
    }
    function idle() {
      clearTimeout(idleTimer);
      if (!running) return;
      // Left alone, the elephant keeps working the bag with a light jab.
      idleTimer = setTimeout(() => {
        show(1, false);
        holdTimer = setTimeout(() => { holdTimer = 0; show(0, false); idle(); }, IDLE_HOLD);
      }, IDLE_EVERY);
    }
    function rest() {
      clearTimeout(holdTimer); clearTimeout(idleTimer); holdTimer = 0;
      show(0, false);
    }
    function setRunning(on) {
      if (on === running) return;
      running = on;
      // Pausing drops back to the guard; resuming must not cancel a strike already on screen.
      if (on) { if (!holdTimer) idle(); } else rest();
    }
    function strike() {
      // Rapid clicks replace the current strike instead of queueing.
      clearTimeout(holdTimer); clearTimeout(idleTimer);
      next = next % STRIKES + 1;
      show(next, true);
      holdTimer = setTimeout(() => { holdTimer = 0; show(0, false); idle(); }, HOLD);
    }
    return { setRunning, strike, rest };
  })();
  trainingButton.addEventListener('click', game.strike);
  let paused = motion.matches;
  let visible = false;
  function updateMotion() {
    section.classList.toggle('motion-paused', paused || !visible || document.hidden);
    game.setRunning(!(paused || !visible || document.hidden));
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Ativar animações' : 'Pausar animações';
  }
  document.addEventListener('visibilitychange', updateMotion);
  toggle.addEventListener('click', () => { paused = !paused; updateMotion(); });
  motion.addEventListener('change', () => { paused = motion.matches; updateMotion(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting; updateMotion();
    }, { threshold: 0 }).observe(section);
  } else { visible = true; }
  updateMotion();
  const slideIn = (el, from) => {
    if (paused || motion.matches) return;
    el.getAnimations().forEach(animation => animation.cancel());
    el.animate([{ opacity: .35, transform: from }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  };
  let current = 0;
  function select(index, animate = true) {
    current = index;
    const f = realFighters[index];
    const set = (id, value) => { section.querySelector('#' + id).textContent = value; };
    const img = section.querySelector('#fighter-photo');
    img.src = f.image; img.alt = f.name;
    // Blurred copy of the photo fills the empty space around it.
    img.parentElement.style.setProperty('--fighter-photo', `url('${f.image.replace('.webp', '-mini.webp')}')`);
    set('fighter-name', f.name);
    set('fighter-fights', f.fights);
    set('fighter-fights-label', f.fights === 1 ? 'LUTA' : 'LUTAS');
    section.querySelector('#fighter-belts-stat').hidden = f.belts === null;
    set('fighter-belts', f.belts ?? '');
    set('fighter-belts-label', f.belts === 1 ? 'CINTURÃO' : 'CINTURÕES');
    set('fighter-description', f.description);
    set('fighter-quote', f.quote);
    set('fighter-index', String(index + 1).padStart(2, '0') + ' / ' + buttons.length);
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    if (animate) [img, section.querySelector('.fighter-info')].forEach(el => slideIn(el, 'translateY(8px)'));
  }
  // --- P1 x P2: the roster fills the active corner, then moves on to the other one. ---
  const versus = (() => {
    const stage = section.querySelector('.versus-stage');
    const sides = [...stage.querySelectorAll('.versus-side')];
    const prompt = section.querySelector('.versus-prompt');
    const modes = [...section.querySelectorAll('.fighter-mode')];
    const picks = [null, null];
    let active = 1, on = false;
    // The select screen borrows the title, roster and mode buttons; the anchor marks where they go back.
    const center = stage.querySelector('.versus-center');
    const title = section.querySelector('.arcade-title');
    const roster = section.querySelector('.fighter-roster');
    const modeBar = section.querySelector('.fighter-modes');
    const anchor = document.createComment('roster');
    title.before(anchor);
    const record = f => [[f.fights, 'luta', 'lutas'], [f.belts, 'cinturão', 'cinturões']]
      .filter(([value]) => value !== null).map(([value, one, many]) => [value, value === 1 ? one : many]);
    function render() {
      sides.forEach((side, slot) => {
        const f = realFighters[picks[slot]];
        const img = side.querySelector('img');
        side.classList.toggle('is-empty', !f);
        side.classList.toggle('is-active', slot === active);
        side.setAttribute('aria-pressed', String(slot === active));
        const stats = f ? record(f) : [];
        side.setAttribute('aria-label', f ? `P${slot + 1}: ${f.name}, ${stats.map(stat => stat.join(' ')).join(', ')}. Trocar`
          : `P${slot + 1}: escolher competidor`);
        side.querySelector('.versus-name').textContent = f ? f.name : `Escolha o P${slot + 1}`;
        side.querySelector('.versus-record').replaceChildren(...stats.map(([value, label]) => {
          const item = document.createElement('span'), number = document.createElement('b');
          number.textContent = value; item.append(number, ' ' + label.toUpperCase());
          return item;
        }));
        const bust = side.querySelector('.versus-bust');
        bust.hidden = img.hidden = !f;
        if (f) {
          img.src = f.image;
          // Same arcade sprite crop used by the roster button, just bigger.
          const avatar = buttons[picks[slot]].querySelector('.arcade-avatar').style;
          bust.style.backgroundSize = avatar.backgroundSize;
          bust.style.backgroundPosition = avatar.backgroundPosition;
        }
      });
      buttons.forEach((button, index) => {
        const slot = picks.indexOf(index);
        button.setAttribute('aria-pressed', String(slot >= 0));
        if (slot >= 0) button.dataset.player = `P${slot + 1}`; else delete button.dataset.player;
      });
      const names = picks.map(pick => realFighters[pick]?.name);
      prompt.textContent = picks.includes(null) ? `Escolha o P${active + 1}`
        : `${names[0]} x ${names[1]} · troque o P${active + 1}`;
    }
    function pick(index) {
      const slot = active, other = 1 - slot;
      if (picks[other] === index) {
        // Same athlete on both corners makes no sense: swap them, or wait for another pick.
        if (picks[slot] === null) return;
        picks.reverse();
      } else picks[slot] = index;
      active = other;
      render();
      slideIn(sides[slot].querySelector('.versus-card'), `translateX(${slot ? 60 : -60}px)`);
      slideIn(sides[slot].querySelector('.versus-bust'), `translateX(${slot ? 40 : -40}%) scale(1.1)`);
    }
    function setMode(versusOn) {
      if (versusOn === on) return;
      on = versusOn;
      section.querySelector('.fighter-stage').hidden = on;
      section.querySelector('.fighter-roster-heading').hidden = on;
      stage.hidden = prompt.hidden = !on;
      if (on) center.append(title, center.firstElementChild, roster, prompt, modeBar);
      else anchor.after(title, modeBar, prompt, roster);
      modes.forEach(mode => mode.setAttribute('aria-pressed', String((mode.dataset.mode === 'versus') === on)));
      if (on) {
        picks[0] = current; picks[1] = null; active = 1;
        render();
      } else {
        buttons.forEach(button => delete button.dataset.player);
        select(picks[0] ?? current, false);
      }
      modes[on ? 1 : 0].focus({ preventScroll: true });
      (on ? stage : section.querySelector('.fighter-stage')).scrollIntoView({ behavior: 'instant', block: 'start' });
    }
    modes.forEach(mode => mode.addEventListener('click', () => setMode(mode.dataset.mode === 'versus')));
    sides.forEach((side, slot) => side.addEventListener('click', () => { active = slot; render(); }));
    return { pick, isOn: () => on };
  })();
  function scrollToStage(stage) {
    if (matchMedia('(max-width:600px)').matches) stage.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (versus.isOn()) { versus.pick(index); return; }
      select(index);
      scrollToStage(section.querySelector('.fighter-stage'));
    });
    button.addEventListener('keydown', event => {
      let target = index;
      if (event.key === 'ArrowRight') target = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft') target = (index + buttons.length - 1) % buttons.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = buttons.length - 1;
      else return;
      event.preventDefault(); if (!versus.isOn()) select(target); buttons[target].focus();
    });
  });
  select(0, false);
})();
