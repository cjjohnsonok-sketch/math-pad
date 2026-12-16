(function (global) {
  'use strict';

  const MathPad = (global.MathPad = global.MathPad || {});

  const CELEBRATION_ITEMS = [
    { src: 'assets/celebrations/monkey-thumbs-up.jpg', caption: 'Nailed It! 👍', alt: 'Monkey giving a thumbs up' },
    { src: 'assets/celebrations/hamster-thumbs-up.webp', caption: 'Awesome Work! 🎉', alt: 'Hamster giving a thumbs up' },
    { src: 'assets/celebrations/hamster-cheer.jpg', caption: 'Way to Go! 🌟', alt: 'Cheerful hamster' },
    { src: 'assets/celebrations/hamster-double-thumbs.jpg', caption: 'Double Thumbs Up! 👍👍', alt: 'Happy hamster giving two thumbs up' },
    { src: 'assets/celebrations/gerbil-thumbs-up.jpg', caption: 'Snack-Worthy Math! 🌻', alt: 'Gerbil giving a thumbs up' },
    { src: 'assets/celebrations/orangutan-thumbs-up.jpg', caption: 'Math Champion! 🍌👍', alt: 'Orangutan giving a thumbs up' },
    { src: 'assets/celebrations/raccoon-thumbs-up.jpg', caption: 'Trash-Panda Approved! 🦝👍', alt: 'Raccoon giving a thumbs up' },
    { src: 'assets/celebrations/opossum-thumbs-up.jpg', caption: 'Whole Crew Approves! 🙌', alt: 'Baby opossum giving a thumbs up' }
  ];

  const CONFETTI_COLORS = [
    '#10B981', '#34D399', '#2563EB', '#38BDF8',
    '#F59E0B', '#FACC15', '#EC4899', '#8B5CF6', '#EF4444'
  ];

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = copy[i];
      copy[i] = copy[j];
      copy[j] = t;
    }
    return copy;
  }

  class CelebrationFX {
    constructor(options) {
      this.edgeEl = options.edgeEl;
      this.canvas = options.canvas;
      this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
      this.popupEl = options.popupEl;
      this.imgEl = options.imgEl;
      this.captionEl = options.captionEl;

      this.deck = shuffle(CELEBRATION_ITEMS);
      this.lastSrc = null;
      this.particles = [];
      this.rafId = null;
      this.hideTimer = null;
      this.edgeTimer = null;

      if (this.edgeEl) {
        this.edgeEl.addEventListener('animationend', () => {
          this.edgeEl.classList.remove('is-flashing');
        });
      }

      if (this.popupEl) {
        this.popupEl.addEventListener('click', () => this.dismissPopup());
      }

      // Gently preload images so first celebration pops up instantaneously
      this._preloadImages();
    }

    _preloadImages() {
      setTimeout(() => {
        CELEBRATION_ITEMS.forEach((item) => {
          const img = new Image();
          img.src = item.src;
        });
      }, 600);
    }

    _nextItem() {
      if (!this.deck.length) {
        this.deck = shuffle(CELEBRATION_ITEMS);
        // Avoid immediate back-to-back repeat across reshuffle
        if (this.deck.length > 1 && this.deck[this.deck.length - 1].src === this.lastSrc) {
          const last = this.deck.pop();
          this.deck.unshift(last);
        }
      }
      const next = this.deck.pop();
      this.lastSrc = next.src;
      return next;
    }

    triggerCorrect() {
      this._triggerGreenEdge();
      this._showNextImage();
      this._launchConfetti();
    }

    dismissPopup() {
      if (this.hideTimer) {
        clearTimeout(this.hideTimer);
        this.hideTimer = null;
      }
      if (this.popupEl) {
        this.popupEl.classList.remove('is-visible', 'is-exiting');
        this.popupEl.hidden = true;
      }
    }

    _triggerGreenEdge() {
      if (!this.edgeEl) return;
      if (this.edgeTimer) clearTimeout(this.edgeTimer);
      this.edgeEl.classList.remove('is-flashing');
      void this.edgeEl.offsetWidth;
      this.edgeEl.classList.add('is-flashing');
      this.edgeTimer = setTimeout(() => {
        this.edgeEl.classList.remove('is-flashing');
        this.edgeTimer = null;
      }, 1950);
    }

    clearEdge() {
      if (this.edgeTimer) {
        clearTimeout(this.edgeTimer);
        this.edgeTimer = null;
      }
      if (this.edgeEl) {
        this.edgeEl.classList.remove('is-flashing');
      }
    }

    _showNextImage() {
      if (!this.popupEl || !this.imgEl) return;
      if (this.hideTimer) {
        clearTimeout(this.hideTimer);
        this.hideTimer = null;
      }

      const item = this._nextItem();
      this.imgEl.src = item.src;
      this.imgEl.alt = item.alt || 'Celebration!';
      if (this.captionEl) {
        this.captionEl.textContent = item.caption || 'Great Job!';
      }

      this.popupEl.hidden = false;
      this.popupEl.classList.remove('is-visible', 'is-exiting');
      void this.popupEl.offsetWidth;
      this.popupEl.classList.add('is-visible');

      this.hideTimer = setTimeout(() => {
        this.popupEl.classList.add('is-exiting');
        this.hideTimer = setTimeout(() => {
          this.dismissPopup();
        }, 320);
      }, 2100);
    }

    _launchConfetti() {
      if (!this.canvas || !this.ctx) return;

      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      const w = global.innerWidth;
      const h = global.innerHeight;
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.canvas.style.width = `${w}px`;
      this.canvas.style.height = `${h}px`;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Burst confetti from left side, right side, and top center
      const total = 115;
      for (let i = 0; i < total; i++) {
        const originType = i % 3;
        let x;
        let y;
        let vx;
        let vy;

        if (originType === 0) {
          // Left cannon
          x = -10;
          y = h * (0.25 + Math.random() * 0.45);
          vx = 6 + Math.random() * 11;
          vy = -7 - Math.random() * 9;
        } else if (originType === 1) {
          // Right cannon
          x = w + 10;
          y = h * (0.25 + Math.random() * 0.45);
          vx = -(6 + Math.random() * 11);
          vy = -7 - Math.random() * 9;
        } else {
          // Top shower
          x = w * (0.1 + Math.random() * 0.8);
          y = -15 - Math.random() * 40;
          vx = (Math.random() - 0.5) * 6;
          vy = 2 + Math.random() * 6;
        }

        this.particles.push({
          x,
          y,
          vx,
          vy,
          w: 7 + Math.random() * 7,
          h: 4 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.28,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          shape: Math.random() < 0.22 ? 'circle' : 'rect',
          life: 1,
          decay: 0.0055 + Math.random() * 0.005
        });
      }

      if (!this.rafId) {
        this._tickConfetti();
      }
    }

    _tickConfetti() {
      const ctx = this.ctx;
      const w = global.innerWidth;
      const h = global.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const alive = [];
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.vy += 0.24; // gravity
        p.vx *= 0.985; // air resistance
        p.vy *= 0.99;
        p.x += p.vx + Math.sin(p.tilt) * 0.9;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;
        p.life -= p.decay;

        if (p.life > 0 && p.y < h + 40) {
          alive.push(p);
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.shape === 'circle') {
            ctx.beginPath();
            ctx.arc(0, 0, p.h * 0.65, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const scaleY = Math.cos(p.tilt);
            ctx.scale(1, Math.max(0.25, Math.abs(scaleY)));
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      this.particles = alive;
      if (this.particles.length > 0) {
        this.rafId = global.requestAnimationFrame(() => this._tickConfetti());
      } else {
        ctx.clearRect(0, 0, w, h);
        this.rafId = null;
      }
    }
  }

  MathPad.CelebrationFX = CelebrationFX;
})(window);
