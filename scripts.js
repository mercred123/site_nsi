let currentIndex = 0;
let visualIndex = 0;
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
const TRANSITION_DURATION = 800;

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

    const img = document.createElement("img");

    img.src = `Images/${film.titre}/${film.poster}`;
    img.alt = film.titre;
    img.loading = index === clones ? "eager" : "lazy";

    img.addEventListener("click", () => {
      openPoster(img.src, img.alt);
    });

    item.appendChild(img);
    track.appendChild(item);
  });

  currentIndex = 0;
  visualIndex = clones;
}

function updateCarousel(animate = true) {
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

function updateFilmInfo() {
  const film = films[currentIndex];

  const info = document.querySelector(".film-info");
  const ratingElement = document.getElementById("film-rating");
  const quoteElement = document.getElementById("film-quote");

  clearTimeout(infoTimeout);

  document.documentElement.style.setProperty(
    "--film-color",
    film["main-color"] || "#132819",
  );

  const rating = parseFloat(
    String(film.note ?? "")
      .replace(",", ".")
      .trim(),
  );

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

  if (!Number.isFinite(rating)) {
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

  info.classList.add("fade");

  infoTimeout = setTimeout(() => {
    document.getElementById("film-title").textContent = film.titre || "";
    document.getElementById("film-year").textContent = film.annee || "";
    document.getElementById("film-genre").textContent = film.genre || "";

    document.getElementById("film-director").textContent =
      `Director(s) : ${film.realisateur || "Inconnu"}`;

    document.getElementById("film-description").textContent =
      film.description || "";

    quoteElement.textContent = film.quote?.trim() || "";

    const letterboxdUrl = film["letterboxd-link"];
    const hasLetterboxd = letterboxdUrl?.startsWith("https://letterboxd.com/");

    letterboxdLink.href = hasLetterboxd ? letterboxdUrl : "#";
    letterboxdLink.style.display = hasLetterboxd ? "inline-flex" : "none";

    const youtubeUrl = film["youtube-link"];

    const hasYoutube =
      youtubeUrl?.startsWith("https://youtu.be/") ||
      youtubeUrl?.startsWith("https://www.youtube.com/") ||
      youtubeUrl?.startsWith("https://youtube.com/");

    youtubeLink.href = hasYoutube ? youtubeUrl : "#";
    youtubeLink.style.display = hasYoutube ? "inline-flex" : "none";
    youtubeLink.target = "_blank";

    info.classList.remove("fade");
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
  }
});

window.addEventListener("resize", () => {
  updateCarousel(false);
});

loadFilms();
