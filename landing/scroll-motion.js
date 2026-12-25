(() => {
  const rome = document.querySelector(".pincio-rome-scene");
  const passport = document.querySelector(".passport-scene");
  const intro = document.querySelector(".intro-band");
  if (!rome || !passport || !intro) return;
  const sectionHeadings = Array.from(document.querySelectorAll(
    ".section-heading, .brazil-heading, .process-copy, .value-panel, .contact-copy",
  ));
  const processSteps = Array.from(document.querySelectorAll(".process-steps li"));
  const cards = Array.from(document.querySelectorAll(".brazil-card"));
  const clamp = (value) => Math.min(1, Math.max(0, value));
  let frame;

  function applyStyle(element, property, value) {
    if (element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function update() {
    frame = undefined;
    if (reduced.matches || document.hidden || document.documentElement.hasAttribute("data-motion-paused")) return;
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
    applyStyle(rome, "--rome-x", `${travel * romeBounds.width}px`);
    applyStyle(rome, "--rome-y", `${-travel * romeBounds.height * 0.78}px`);
    applyStyle(rome, "--rome-scale", String(scale));
    applyStyle(rome, "--rome-shade", String(0.76 - camera * 0.5));

    const reveal = (top) => clamp((height * 0.96 - top) / (height * 0.35));
    const introProgress = reveal(introTop);
    applyStyle(intro, "--intro-progress", String(introProgress));
    sectionHeadings.forEach((heading, index) => {
      const amount = reveal(headingPositions[index]);
      applyStyle(heading, "--heading-y", `${(1 - amount) * 16}px`);
      applyStyle(heading, "--heading-line", String(0.45 + amount * 0.55));
    });
    processSteps.forEach((step, index) => {
      const emphasis = clamp(1 - Math.abs(stepCenters[index] - height * 0.52) / (height * 0.34));
      applyStyle(step, "--step-emphasis", emphasis.toFixed(3));
    });

    applyStyle(passport, "--passport-x", `${-9 + passportProgress * 18}%`);
    applyStyle(passport, "--passport-y", `${(0.09 - passportProgress * 0.18) * passportBounds.height}px`);
    applyStyle(passport, "--passport-angle", `${-13 + passportProgress * 25}deg`);
    applyStyle(passport, "--passport-depth", `${-36 + passportProgress * 24}deg`);

    cards.forEach((card, index) => {
      const top = cardPositions[index];
      const entry = clamp((height * 0.99 - top) / (height * 0.37));
      const highlight = clamp(1 - Math.abs(top - height * 0.49) / (height * 0.38));
      applyStyle(card, "--service-offset", `${(1 - entry) * 10}px`);
      applyStyle(card, "--service-line", highlight.toFixed(3));
    });
  }

  function schedule() {
    if (document.documentElement.hasAttribute("data-motion-paused")) return;
    if (frame === undefined) frame = requestAnimationFrame(update);
  }

  document.addEventListener("visibilitychange", schedule);
  reduced.addEventListener?.("change", schedule);
  new MutationObserver(schedule).observe(document.documentElement, {attributes:true,attributeFilter:["data-motion-paused"]});
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  schedule();
})();
