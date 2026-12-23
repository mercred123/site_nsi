let currentIndex = 0; // film actuel dans l'array (liste)
let visualIndex = 0; // film actuel visuellement
let films = [];

let infoTimeout;
let transitionTimeout;
let isTransitioning = false;

let touchX = 0;
let touchY = 0;

const carousel = document.querySelector(".carrousel");
const track = document.querySelector(".carousel-track");

const letterboxdLink = document.getElementById("film-letterboxd-link");
const youtubeLink = document.getElementById("film-youtube-link");

const MAX_CLONES = 3;
const TRANSITION_DURATION = 400;

async function loadFilms() {
  const response = await fetch("films.json");
  films = await response.json();

  timesomme();
  totalMovie();
  generateCarousel();
  updateCarousel(false);
}

function getCloneCount() {
  return Math.min(MAX_CLONES, films.length);
}

function getRealIndex() {
  const clones = getCloneCount();

  return (visualIndex - clones + films.length) % films.length;
}

function generateCarousel() {
  track.innerHTML = "";

  const clones = getCloneCount();

  const extendedFilms = [
    ...films.slice(-clones),
    ...films,
    ...films.slice(0, clones),
  ];

  extendedFilms.forEach((film, index) => {
    const item = document.createElement("div");
    item.className = "carousel-item";

    if (index < clones || index >= clones + films.length) {
      item.classList.add("clone");
      item.setAttribute("aria-hidden", "true");
    }

    const date = document.createElement("span");
    date.className = "carousel-date";
    date.textContent = film["seen"] || "";

    const img = document.createElement("img");

    img.src = `Images/${film.titre}/${film.poster}`;
    img.alt = film.titre;
    img.loading = index === clones ? "eager" : "lazy";

    img.addEventListener("click", () => {
      if (!item.classList.contains("active") || isTransitioning) return;

      openPoster(img.src, img.alt);
    });

    item.appendChild(date);
    item.appendChild(img);

    track.appendChild(item);
  });

  currentIndex = 0;
  visualIndex = clones;
}

function updateCarousel(animate = false) {
  const items = [...track.children];
  const currentItem = items[visualIndex];

  items.forEach((item, index) => {
    item.classList.toggle("active", index === visualIndex);
  });

  track.style.transition = animate ? "" : "none";

  const offset =
    window.innerWidth / 2 -
    currentItem.offsetLeft -
    currentItem.offsetWidth / 2;

  track.style.transform = `translateX(${offset}px) translateY(-50%)`;

  currentIndex = getRealIndex();

  updateFilmInfo();

  if (!animate) {
    track.offsetHeight;
    track.style.transition = "";
  }
}

function moveCarousel(direction) {
  if (isTransitioning) return;

  isTransitioning = true;
  visualIndex += direction;

  updateCarousel();

  clearTimeout(transitionTimeout);

  transitionTimeout = setTimeout(finishTransition, TRANSITION_DURATION);
}

function finishTransition() {
  if (!isTransitioning) return;

  clearTimeout(transitionTimeout);

  const clones = getCloneCount();

  if (visualIndex >= clones + films.length) {
    visualIndex -= films.length;
    updateCarousel(false);
  } else if (visualIndex < clones) {
    visualIndex += films.length;
    updateCarousel(false);
  }

  currentIndex = getRealIndex();
  isTransitioning = false;
}

function renderReviewRating(elementId, value) {
  const element = document.getElementById(elementId);

  const rating = parseFloat(String(value ?? "").trim());

  const ratingClasses = [
    "excellent",
    "good",
    "average",
    "bad",
    "terrible",
    "unrated",
  ];

  element.classList.remove(...ratingClasses);

  if (
    value === null ||
    value === undefined ||
    String(value).trim() === "" ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > 5
  ) {
    element.classList.add("unrated");
    element.innerHTML = "N/A";
    return;
  }

  if (rating >= 4.5) {
    element.classList.add("excellent");
  } else if (rating >= 4) {
    element.classList.add("good");
  } else if (rating >= 3) {
    element.classList.add("average");
  } else if (rating >= 2) {
    element.classList.add("bad");
  } else {
    element.classList.add("terrible");
  }

  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  let stars = "";

  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars += '<i class="fa-solid fa-star"></i>';
    } else if (i === fullStars && hasHalfStar) {
      stars += '<i class="fa-solid fa-star-half-stroke"></i>';
    } else {
      stars += '<i class="fa-solid fa-star empty"></i>';
    }
  }

  element.innerHTML = `
    ${stars}
    <span class="rating-number">${rating}/5</span>
  `;
}

function updateFilmInfo() {
  const film = films[currentIndex];

  const ratingElement = document.getElementById("film-rating");
  const quoteElement = document.getElementById("film-quote");
  const panelPoster = document.getElementById("film-panel-poster");

  clearTimeout(infoTimeout);

  document.documentElement.style.setProperty(
    "--film-color",
    film["main-color"] || "#132819",
  );

  const rating = parseFloat(String(film.note ?? "").trim());

  ratingElement.innerHTML = Number.isFinite(rating)
    ? `<i class="fa-solid fa-star"></i> ${rating}/5`
    : `<i class="fa-regular fa-star"></i> N/A`;

  const ratingClasses = [
    "excellent",
    "good",
    "average",
    "bad",
    "terrible",
    "unrated",
  ];

  ratingElement.classList.remove(...ratingClasses);

  if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
    ratingElement.classList.add("unrated");
  } else if (rating >= 4.5) {
    ratingElement.classList.add("excellent");
  } else if (rating >= 4) {
    ratingElement.classList.add("good");
  } else if (rating >= 3) {
    ratingElement.classList.add("average");
  } else if (rating >= 2) {
    ratingElement.classList.add("bad");
  } else {
    ratingElement.classList.add("terrible");
  }

  infoTimeout = setTimeout(() => {
    document.getElementById("film-title").textContent = film.titre || "";

    document.getElementById("film-panel-title").textContent = film.titre || "";

    if (film.poster) {
      panelPoster.src = `Images/${film.titre}/${film.poster}`;
      panelPoster.alt = `Poster de ${film.titre}`;
      panelPoster.style.display = "block";
    } else {
      panelPoster.removeAttribute("src");
      panelPoster.style.display = "none";
    }

    document.getElementById("film-year").textContent = film.annee || "";

    document.getElementById("film-genre").textContent = film.genre || "";

    document.getElementById("film-director").textContent =
      `Director(s) : ${film.realisateur || "Inconnu"}`;

    document.getElementById("film-description").textContent =
      film.description || "";

    quoteElement.textContent = film.quote?.trim() || "";

    document.getElementById("film-personal-review").textContent =
      film["personal-review"] || "";

    document.getElementById("film-friend-review").textContent =
      film["friend-review"] || "";

    renderReviewRating("personal-rating", film["personal-rating"]);

    renderReviewRating("friend-rating", film["friend-rating"]);

    const letterboxdUrl = film["letterboxd-link"];

    const hasLetterboxd =
      typeof letterboxdUrl === "string" &&
      /^https:\/\/letterboxd\.com\//i.test(letterboxdUrl);

    letterboxdLink.href = hasLetterboxd ? letterboxdUrl : "#";
    letterboxdLink.style.display = hasLetterboxd ? "inline-flex" : "none";

    const youtubeUrl = film["youtube-link"];

    const hasYoutube =
      (typeof youtubeUrl === "string" &&
        /^https:\/\/(www\.)?youtube\.com\//i.test(youtubeUrl)) ||
      (typeof youtubeUrl === "string" &&
        /^https:\/\/youtu\.be\//i.test(youtubeUrl));

    youtubeLink.href = hasYoutube ? youtubeUrl : "#";
    youtubeLink.style.display = hasYoutube ? "inline-flex" : "none";

    youtubeLink.target = "_blank";
    youtubeLink.rel = "noopener noreferrer";
  }, 200);
}

carousel.addEventListener(
  "touchstart",
  (event) => {
    touchX = event.changedTouches[0].screenX;
    touchY = event.changedTouches[0].screenY;
  },
  { passive: true },
);

carousel.addEventListener(
  "touchend",
  (event) => {
    const diffX = touchX - event.changedTouches[0].screenX;
    const diffY = touchY - event.changedTouches[0].screenY;

    if (Math.abs(diffX) < 50 || Math.abs(diffX) < Math.abs(diffY)) {
      return;
    }

    moveCarousel(diffX > 0 ? 1 : -1);
  },
  { passive: true },
);

function toggleInfo() {
  const menu = document.getElementById("info-overlay");
  const button = document.getElementById("info-button");

  menu.classList.toggle("open");

  button.setAttribute("aria-expanded", menu.classList.contains("open"));
}

function timesomme() {
  let totalMinutes = 0;

  films.forEach((film) => {
    const time = film.time || "";

    const hours = parseInt(time.match(/(\d+)\s*h/i)?.[1] || 0);
    const minutes = parseInt(time.match(/(\d+)\s*min/i)?.[1] || 0);

    totalMinutes += hours * 60 + minutes;
  });

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  document.getElementById("total-movie-time").textContent =
    `${hours} h ${minutes} min`;
}

function totalMovie() {
  document.getElementById("total-movie").textContent = films.length;
}

function openPoster(imageSrc, imageAlt) {
  const overlay = document.getElementById("poster-overlay");
  const poster = document.getElementById("poster");

  poster.src = imageSrc;
  poster.alt = imageAlt;

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closePoster() {
  document.getElementById("poster-overlay").classList.remove("open");
  document.body.style.overflow = "";
}

function toggleFilmPanel() {
  const panel = document.getElementById("film-panel-overlay");

  panel.classList.toggle("open");

  document.body.style.overflow = panel.classList.contains("open")
    ? "hidden"
    : "";
}

function closeFilmPanel(event) {
  if (event.target.id === "film-panel-overlay") {
    toggleFilmPanel();
  }
}

track.addEventListener("transitionend", (event) => {
  if (event.target === track && event.propertyName === "transform") {
    finishTransition();
  }
});

document.getElementById("poster-overlay").addEventListener("click", (event) => {
  if (event.target.id === "poster-overlay") {
    closePoster();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePoster();

    document.getElementById("film-panel-overlay").classList.remove("open");

    document.body.style.overflow = "";
  }
});

window.addEventListener("resize", () => {
  updateCarousel(false);
});

loadFilms();
