const filterButtons = document.querySelectorAll(".filter-button");
const serviceCards = document.querySelectorAll(".service-card");
const serviceSearch = document.querySelector("#service-search");
const emptyState = document.querySelector("#empty-state");
const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const currentYear = document.querySelector("#current-year");

let activeFilter = "all";

function updateServices() {
  const query = serviceSearch.value.trim().toLocaleLowerCase();
  let visibleCount = 0;

  serviceCards.forEach((card) => {
    const matchesCategory = activeFilter === "all" || card.dataset.category === activeFilter;
    const matchesSearch = card.dataset.search.toLocaleLowerCase().includes(query)
      || card.querySelector("h3").textContent.toLocaleLowerCase().includes(query);
    const isVisible = matchesCategory && matchesSearch;

    card.hidden = !isVisible;
    visibleCount += Number(isVisible);
  });

  emptyState.hidden = visibleCount > 0;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;

    filterButtons.forEach((filterButton) => {
      const isSelected = filterButton === button;
      filterButton.classList.toggle("selected", isSelected);
      filterButton.setAttribute("aria-pressed", String(isSelected));
    });

    updateServices();
  });
});

serviceSearch.addEventListener("input", updateServices);

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && document.activeElement !== serviceSearch) {
    event.preventDefault();
    serviceSearch.focus();
  }

  if (event.key === "Escape") {
    serviceSearch.blur();
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  }
});

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  primaryNav.classList.toggle("is-open", !isExpanded);
});

primaryNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  });
});

if (currentYear) currentYear.textContent = new Date().getFullYear();
