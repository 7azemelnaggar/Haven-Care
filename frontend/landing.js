// Testimonial slider: arrows / dots show two reviews at a time.
(() => {
  const section = document.querySelector(".ps-testi");
  if (!section) return;
  let reviews = [];
  try { reviews = JSON.parse(section.dataset.reviews); } catch { return; }
  const holder = document.querySelector("#psReviews");
  const dots = [...document.querySelectorAll("#psDots button")];
  const GOOGLE = holder.querySelector(".ps-g").innerHTML;
  let page = 2;

  const card = (r, index) => {
    const [name, role, count, ago, text, style, avatar] = r;
    const face = avatar ? `<img class="ps-av" src="${avatar}" alt="${name}" width="75" height="75">` : `<span class="ps-av ps-av-ph" aria-hidden="true">${name[0]}</span>`;
    const star = holder.querySelector(".ps-stars svg").outerHTML;
    return `<article class="ps-review${style === 2 ? " ps-review-b" : ""}" style="left:${index ? 658 : 80}px">${face}<div class="ps-g">${GOOGLE}</div><h3>${name}</h3><p class="ps-meta">${role} <b>${count}</b></p><div class="ps-stars">${star.repeat(5)}<span>${ago}</span></div><p class="ps-rtext">${text}</p></article>`;
  };
  const show = (p) => {
    page = (p + dots.length) % dots.length;
    holder.innerHTML = card(reviews[page], 0) + card(reviews[page + 1], 1);
    dots.forEach((d, i) => d.classList.toggle("on", i === page));
  };
  dots.forEach((d, i) => d.addEventListener("click", () => show(i)));
  document.querySelector("#psPrev").addEventListener("click", () => show(page - 1));
  document.querySelector("#psNext").addEventListener("click", () => show(page + 1));
})();
