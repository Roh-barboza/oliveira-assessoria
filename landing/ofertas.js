// Keep the mobile action out of the way while either in-page action is visible.
const bar = document.querySelector(".pc-bar");
if (bar && "IntersectionObserver" in window) {
  const lead = document.querySelector(".pc-actions");
  const end = document.querySelector(".service-contact");
  let past = false, closing = false;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === lead) past = entry.boundingClientRect.bottom <= 0;
      if (entry.target === end) closing = entry.isIntersecting;
    }
    bar.classList.toggle("is-on", past && !closing);
  });
  observer.observe(lead);
  if (end) observer.observe(end);
}
