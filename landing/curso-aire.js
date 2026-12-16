(() => {
  const course = document.querySelector(".aire-course");
  if (!course) return;
  const group = course.querySelector(".ac-choices");
  const choices = Array.from(group.querySelectorAll("button[aria-controls]"));
  const answers = choices.map(button => document.getElementById(button.getAttribute("aria-controls")));
  function show(index) {
    answers.forEach((answer, i) => {
      answer.hidden = i !== index;
      choices[i].setAttribute("aria-pressed", String(i === index));
    });
  }
  if (answers.length && answers.every(Boolean)) {
    choices.forEach((button, i) => button.addEventListener("click", () => show(i)));
    show(0);
    group.hidden = false;
  }

  // Give the footer, form links and keyboard focus priority over the mobile action.
  const sticky = course.querySelector(".ac-sticky");
  if (!sticky || !("IntersectionObserver" in window)) return;
  const heroButton = course.querySelector(".ac-intro .ac-cta");
  const bottom = course.querySelector(".ac-final");
  const visible = new Map();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      visible.set(entry.target, entry.target === heroButton
        ? entry.boundingClientRect.bottom <= 0
        : entry.boundingClientRect.top >= entry.rootBounds?.bottom);
    }
    const hide = !(visible.get(heroButton) && visible.get(bottom));
    if (!sticky.contains(document.activeElement)) sticky.hidden = hide;
  });
  observer.observe(heroButton);
  observer.observe(bottom);
})();
