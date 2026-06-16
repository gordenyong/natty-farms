/* image-comparison-slider
   Vanilla-JS port of the React <ImageComparison/> component (shadcn registry style).
   Zero dependencies — drop-in for static sites.

   Usage:
     <script src="components/ui/image-comparison-slider.js" defer></script>
     <image-comparison
       before-src="before.jpg" after-src="after.jpg"
       before-alt="Before" after-alt="After"
       position="50" handle-label="Drag to compare">
     </image-comparison>

   Theming via CSS custom properties on the element:
     --ic-radius, --ic-shadow, --ic-line, --ic-line-width,
     --ic-handle-bg, --ic-handle-fg, --ic-focus */

(() => {
  "use strict";

  class ImageComparison extends HTMLElement {
    static observedAttributes = ["position", "before-src", "after-src", "before-alt", "after-alt", "handle-label"];

    #pos = 50;
    #els = null;

    connectedCallback() {
      if (this.#els) return;
      const root = this.attachShadow({ mode: "open" });
      root.innerHTML = `
        <style>
          :host {
            display: block;
            position: relative;
            overflow: hidden;
            user-select: none;
            -webkit-user-select: none;
            border-radius: var(--ic-radius, .75rem);
            box-shadow: var(--ic-shadow, 0 25px 50px -12px rgba(0, 0, 0, .25));
            cursor: ew-resize;
            touch-action: pan-y;
          }
          img {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: cover;
            pointer-events: none;
          }
          .after {
            position: absolute;
            inset: 0;
            overflow: hidden;
          }
          .divider {
            position: absolute;
            top: 0;
            bottom: 0;
            width: var(--ic-line-width, 3px);
            transform: translateX(-50%);
            background: var(--ic-line, rgba(255, 255, 255, .8));
            pointer-events: none;
          }
          .handle {
            position: absolute;
            top: 50%;
            transform: translate(-50%, -50%);
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: var(--ic-handle-bg, #fff);
            color: var(--ic-handle-fg, #374151);
            box-shadow: 0 4px 12px rgba(0, 0, 0, .25);
            display: grid;
            place-items: center;
            cursor: ew-resize;
            transition: scale .2s ease, box-shadow .2s ease;
          }
          .handle:focus-visible {
            outline: 3px solid var(--ic-focus, #2563eb);
            outline-offset: 3px;
          }
          :host([data-dragging]) .handle {
            scale: 1.1;
            box-shadow: 0 8px 20px rgba(0, 0, 0, .3);
          }
          @media (prefers-reduced-motion: reduce) {
            .handle { transition: none; }
          }
        </style>
        <img class="before" draggable="false" alt="" />
        <div class="after" part="after"><img draggable="false" alt="" /></div>
        <div class="divider" aria-hidden="true"></div>
        <div class="handle" part="handle" role="slider" tabindex="0"
             aria-valuemin="0" aria-valuemax="100" aria-orientation="horizontal">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
               fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
               stroke-linejoin="round" aria-hidden="true">
            <path d="m9 7-5 5 5 5"/><path d="m15 7 5 5-5 5"/>
          </svg>
        </div>
      `;

      this.#els = {
        before: root.querySelector(".before"),
        afterWrap: root.querySelector(".after"),
        after: root.querySelector(".after img"),
        divider: root.querySelector(".divider"),
        handle: root.querySelector(".handle"),
      };

      this.#syncAttributes();
      this.#bindEvents();
      this.#render();
    }

    attributeChangedCallback() {
      if (this.#els) this.#syncAttributes();
    }

    #syncAttributes() {
      const { before, after, handle } = this.#els;
      before.src = this.getAttribute("before-src") || "";
      before.alt = this.getAttribute("before-alt") || "Before";
      after.src = this.getAttribute("after-src") || "";
      after.alt = this.getAttribute("after-alt") || "After";
      handle.setAttribute("aria-label", this.getAttribute("handle-label") || "Comparison slider");
      const pos = parseFloat(this.getAttribute("position"));
      if (!Number.isNaN(pos)) this.#setPosition(pos);
    }

    #bindEvents() {
      // Pointer events cover mouse, touch, and pen with one code path.
      // Capturing the pointer keeps the drag alive outside the element,
      // which is what the React original's window mouseup listener was for.
      this.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        this.setPointerCapture(e.pointerId);
        this.dataset.dragging = "";
        this.#moveTo(e.clientX);
      });
      this.addEventListener("pointermove", (e) => {
        if ("dragging" in this.dataset) this.#moveTo(e.clientX);
      });
      const end = () => { delete this.dataset.dragging; };
      this.addEventListener("pointerup", end);
      this.addEventListener("pointercancel", end);

      // Keyboard support (ARIA slider pattern) — absent in the React original.
      this.#els.handle.addEventListener("keydown", (e) => {
        const step = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2, PageDown: -10, PageUp: 10 }[e.key];
        if (step !== undefined) {
          this.#setPosition(this.#pos + step);
        } else if (e.key === "Home") {
          this.#setPosition(0);
        } else if (e.key === "End") {
          this.#setPosition(100);
        } else {
          return;
        }
        e.preventDefault();
      });
    }

    #moveTo(clientX) {
      const rect = this.getBoundingClientRect();
      this.#setPosition(((clientX - rect.left) / rect.width) * 100);
    }

    #setPosition(pos) {
      this.#pos = Math.max(0, Math.min(100, pos));
      this.#render();
    }

    #render() {
      const p = this.#pos;
      this.#els.afterWrap.style.clipPath = `inset(0 ${100 - p}% 0 0)`;
      this.#els.divider.style.left = `${p}%`;
      this.#els.handle.style.left = `${p}%`;
      this.#els.handle.setAttribute("aria-valuenow", String(Math.round(p)));
    }

    get position() { return this.#pos; }
    set position(v) { this.#setPosition(Number(v)); }
  }

  if (!customElements.get("image-comparison")) {
    customElements.define("image-comparison", ImageComparison);
  }
})();
