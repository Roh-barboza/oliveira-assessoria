(() => {
  const rome = document.querySelector(".pincio-rome-scene");
  const passport = document.querySelector(".passport-scene");
  const intro = document.querySelector(".intro-band");
  if (!rome || !passport || !intro) return;
  const sectionHeadings = Array.from(document.querySelectorAll(
    ".section-heading, .brazil-heading, .process-copy, .value-panel, .contact-copy",
  ));
  const processSteps = Array.from(document.querySelectorAll(".process-steps li"));
  const cards = Array.from(document.querySelectorAll(".service-card, .brazil-card"));
  const illustratedCards = new Set(cards.filter((card) => card.querySelector(".service-art")));
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let frame;

  function update() {
    frame = undefined;
    const height = window.innerHeight;
    const romeBounds = rome.getBoundingClientRect();
    const passportBounds = passport.getBoundingClientRect();
    const introTop = intro.getBoundingClientRect().top;
    const headingPositions = sectionHeadings.map((heading) => heading.getBoundingClientRect().top);
    const stepCenters = processSteps.map((step) => {
      const bounds = step.getBoundingClientRect();
      return bounds.top + bounds.height / 2;
    });
    const cardPositions = cards.map((card) => card.getBoundingClientRect().top);
    const progress = (bounds) => clamp(
      (height * 0.9 - bounds.top) / (height * 0.9 + bounds.height),
    );
    const romeProgress = progress(romeBounds);
    const passportProgress = progress(passportBounds);

    const camera = romeProgress * romeProgress * (3 - 2 * romeProgress);
    const scale = 1.32 - camera * 0.18;
    const travel = (scale - 1) * (0.43 - 0.86 * camera);
    rome.style.setProperty("--rome-x", `${travel * romeBounds.width}px`);
    rome.style.setProperty("--rome-y", `${-travel * romeBounds.height * 0.78}px`);
    rome.style.setProperty("--rome-scale", String(scale));
    rome.style.setProperty("--rome-shade", String(0.76 - camera * 0.5));

    const reveal = (top) => clamp((height * 0.96 - top) / (height * 0.35));
    const introProgress = reveal(introTop);
    intro.style.setProperty("--intro-progress", String(introProgress));
    intro.style.setProperty("--intro-text-y", `${(1 - introProgress) * 8}px`);
    sectionHeadings.forEach((heading, index) => {
      const amount = reveal(headingPositions[index]);
      heading.style.setProperty("--heading-y", `${(1 - amount) * 16}px`);
      heading.style.setProperty("--heading-line", String(0.45 + amount * 0.55));
    });
    processSteps.forEach((step, index) => {
      const emphasis = clamp(1 - Math.abs(stepCenters[index] - height * 0.52) / (height * 0.34));
      step.style.setProperty("--step-emphasis", emphasis.toFixed(3));
    });

    passport.style.setProperty("--passport-x", `${-30 + passportProgress * 68}%`);
    passport.style.setProperty("--passport-y", `${(0.09 - passportProgress * 0.18) * passportBounds.height}px`);
    passport.style.setProperty("--passport-angle", `${-15 + passportProgress * 37}deg`);
    passport.style.setProperty("--passport-depth", `${-15 + passportProgress * 29}deg`);

    cards.forEach((card, index) => {
      const top = cardPositions[index];
      const entry = clamp((height * 0.99 - top) / (height * 0.37));
      const highlight = clamp(1 - Math.abs(top - height * 0.49) / (height * 0.38));
      card.style.setProperty("--service-offset", `${(1 - entry) * 10}px`);
      card.style.setProperty("--service-line", highlight.toFixed(3));
      if (illustratedCards.has(card)) {
        card.style.setProperty("--art-lift", `${-highlight * 9}px`);
        card.style.setProperty("--art-angle", `${highlight * 12}deg`);
        card.style.setProperty("--art-scale", String(1 + highlight * 0.09));
      }
    });
  }

  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(update);
  }

  function syncPreference() {
    if (preference.matches) {
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = undefined;
      removeEventListener("scroll", schedule);
      removeEventListener("resize", schedule);
      return;
    }
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    schedule();
  }

  preference.addEventListener("change", syncPreference);
  syncPreference();
})();
