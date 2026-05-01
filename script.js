const cursorMap = {
  default: "1.Normal.png",
  move: "2.Move.png",
  wait: "3.Wait.png",
  help: "4.Help_Select.png",
  click: "5.Click.png",
};

const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const cursor = document.querySelector(".cursor");
const cursorImage = cursor?.querySelector("img");
const trailDots = [];

let cursorX = -120;
let cursorY = -120;
let renderedX = cursorX;
let renderedY = cursorY;
let cursorFrame = 0;

function setCursor(state = "default") {
  if (!cursorImage) return;

  const nextImage = cursorMap[state] ?? cursorMap.default;
  if (!cursorImage.src.endsWith(nextImage)) {
    cursorImage.src = nextImage;
  }
}

function renderCursor() {
  renderedX += (cursorX - renderedX) * 0.32;
  renderedY += (cursorY - renderedY) * 0.32;
  cursor.style.transform = `translate3d(${cursorX - 5}px, ${cursorY - 5}px, 0)`;

  trailDots.forEach((dot, index) => {
    const delay = (index + 1) * 0.06;
    const x = renderedX + (cursorX - renderedX) * delay;
    const y = renderedY + (cursorY - renderedY) * delay;
    const scale = 1 - index * 0.11;

    dot.style.opacity = `${0.34 - index * 0.045}`;
    dot.style.transform = `translate3d(${x - 8}px, ${y - 8}px, 0) scale(${scale})`;
  });

  cursorFrame = requestAnimationFrame(renderCursor);
}

function enableCustomCursor() {
  if (!cursor || !cursorImage || !pointerQuery.matches) return;

  document.body.classList.add("is-pointer");
  setCursor("default");

  if (!reducedMotionQuery.matches) {
    for (let index = 0; index < 6; index += 1) {
      const dot = document.createElement("span");
      dot.className = "cursor-trail";
      document.body.append(dot);
      trailDots.push(dot);
    }
  }

  window.addEventListener("pointermove", (event) => {
    cursorX = event.clientX;
    cursorY = event.clientY;
  });

  window.addEventListener("pointerleave", () => {
    cursor.style.opacity = "0";
    trailDots.forEach((dot) => {
      dot.style.opacity = "0";
    });
  });

  window.addEventListener("pointerenter", () => {
    cursor.style.opacity = "1";
  });

  document.querySelectorAll("[data-cursor]").forEach((element) => {
    element.addEventListener("pointerenter", () => setCursor(element.dataset.cursor));
    element.addEventListener("pointerleave", () => setCursor("default"));
  });

  cursorFrame = requestAnimationFrame(renderCursor);
}

function revealOnScroll() {
  const revealItems = document.querySelectorAll(".reveal");

  if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 },
  );

  revealItems.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index * 35, 260)}ms`;
    observer.observe(item);
  });
}

function enableCardTilt() {
  if (!pointerQuery.matches || reducedMotionQuery.matches) return;

  document.querySelectorAll(".work-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const rotateY = ((x / rect.width) - 0.5) * 8;
      const rotateX = ((y / rect.height) - 0.5) * -8;

      card.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${x}px`);
      card.style.setProperty("--my", `${y}px`);
    });

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--mx", "50%");
      card.style.setProperty("--my", "50%");
    });
  });
}

function enableStepCarousels() {
  document.querySelectorAll("[data-step-carousel]").forEach((carousel) => {
    const track = carousel.querySelector(".step-track");
    const slides = Array.from(carousel.querySelectorAll(".step-slide"));
    const previous = carousel.querySelector("[data-step-prev]");
    const next = carousel.querySelector("[data-step-next]");
    const count = carousel.querySelector("[data-step-count]");
    let activeIndex = 0;

    if (!track || slides.length < 2 || !previous || !next || !count) return;

    function updateCarousel() {
      track.style.setProperty("--step-index", activeIndex);
      count.textContent = `${activeIndex + 1} / ${slides.length}`;
    }

    previous.addEventListener("click", () => {
      activeIndex = activeIndex === 0 ? slides.length - 1 : activeIndex - 1;
      updateCarousel();
    });

    next.addEventListener("click", () => {
      activeIndex = activeIndex === slides.length - 1 ? 0 : activeIndex + 1;
      updateCarousel();
    });

    updateCarousel();
  });
}

function enableLightbox() {
  const dialog = document.querySelector(".lightbox");
  if (!dialog || typeof dialog.showModal !== "function") return;

  const image = dialog.querySelector("[data-lightbox-image]");
  const title = dialog.querySelector("[data-lightbox-title]");
  const description = dialog.querySelector("[data-lightbox-description]");
  const step = dialog.querySelector("[data-lightbox-step]");
  const tags = dialog.querySelector("[data-lightbox-tags]");
  const count = dialog.querySelector("[data-lightbox-count]");
  const close = dialog.querySelector("[data-lightbox-close]");
  const previous = dialog.querySelector("[data-lightbox-prev]");
  const next = dialog.querySelector("[data-lightbox-next]");
  const galleryImages = Array.from(document.querySelectorAll(".gallery-grid .real-media img"));
  let activeIndex = 0;
  let lastFocused = null;
  let cursorHost = null;

  if (!image || !title || !description || !step || !tags || !count || galleryImages.length === 0) return;

  const items = galleryImages.map((galleryImage) => {
    const card = galleryImage.closest(".work-card");
    const meta = card?.querySelector(".work-meta");
    const tagItems = Array.from(meta?.querySelectorAll(".tag-list li") ?? []).map((item) => item.textContent.trim());

    galleryImage.dataset.cursor = "click";
    galleryImage.tabIndex = 0;
    galleryImage.setAttribute("role", "button");
    galleryImage.setAttribute("aria-label", `Open ${galleryImage.alt || "portfolio image"} fullscreen`);

    return {
      element: galleryImage,
      title: meta?.querySelector("h3")?.textContent.trim() || galleryImage.alt || "Portfolio piece",
      description: meta?.querySelector("p:not(.work-number)")?.textContent.trim() || "",
      step: galleryImage.closest(".step-slide")?.querySelector("figcaption")?.textContent.trim() || "",
      tags: tagItems,
    };
  });

  function renderLightbox(index) {
    const item = items[index];
    const source = item.element.currentSrc || item.element.src;

    activeIndex = index;
    image.src = source;
    image.alt = item.element.alt;
    title.textContent = item.title;
    description.textContent = item.description;
    step.textContent = item.step;
    step.hidden = item.step.length === 0;
    count.textContent = `${index + 1} / ${items.length}`;
    tags.replaceChildren(...item.tags.map((tag) => {
      const tagElement = document.createElement("li");
      tagElement.textContent = tag;
      return tagElement;
    }));
  }

  function openLightbox(index) {
    lastFocused = document.activeElement;
    cursorHost = cursor?.parentElement ?? null;
    if (cursor) {
      trailDots.forEach((dot) => dialog.append(dot));
      dialog.append(cursor);
    }
    renderLightbox(index);
    dialog.showModal();
    next?.focus();
  }

  function closeLightbox() {
    dialog.close();
    if (cursorHost && cursor) {
      trailDots.forEach((dot) => cursorHost.append(dot));
      cursorHost.append(cursor);
    }
    lastFocused?.focus?.();
  }

  function showNext() {
    renderLightbox((activeIndex + 1) % items.length);
  }

  function showPrevious() {
    renderLightbox(activeIndex === 0 ? items.length - 1 : activeIndex - 1);
  }

  items.forEach((item, index) => {
    item.element.addEventListener("click", () => openLightbox(index));
    item.element.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openLightbox(index);
      }
    });
  });

  close?.addEventListener("click", closeLightbox);
  next?.addEventListener("click", showNext);
  previous?.addEventListener("click", showPrevious);

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeLightbox();
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeLightbox();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (!dialog.open) return;

    if (event.key === "Escape") {
      closeLightbox();
    }

    if (event.key === "ArrowRight") {
      showNext();
    }

    if (event.key === "ArrowLeft") {
      showPrevious();
    }
  });
}

function addPressedCursorState() {
  if (!pointerQuery.matches) return;

  window.addEventListener("pointerdown", () => setCursor("click"));
  window.addEventListener("pointerup", (event) => {
    const hovered = document.elementFromPoint(event.clientX, event.clientY);
    const cursorElement = hovered?.closest?.("[data-cursor]");
    setCursor(cursorElement?.dataset.cursor ?? "default");
  });
}

enableCustomCursor();
revealOnScroll();
enableCardTilt();
enableStepCarousels();
enableLightbox();
addPressedCursorState();

window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(cursorFrame);
});
