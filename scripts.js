let currentIndex = 0;
let visualIndex = 0;
let films = [];
let infoTimeout = null;
let transitionTimeout = null;
let isTransitioning = false;
let infoVersion = 0;
let touchX = 0;
let touchY = 0;

const carousel = document.querySelector(".carrousel");
const track = document.querySelector(".carousel-track");
const letterboxdLink = document.getElementById("film-letterboxd-link");
const youtubeLink = document.getElementById("film-youtube-link");
const MAX_CLONES = 3;
const transitionDuration = 800;

if (carousel) {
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
      const touchEndX = event.changedTouches[0].screenX;
      const touchEndY = event.changedTouches[0].screenY;

      const diffX = touchX - touchEndX;
      const diffY = touchY - touchEndY;

      if (Math.abs(diffX) < 50 || Math.abs(diffX) < Math.abs(diffY)) {
        return;
      }

      if (diffX > 0) {
        moveCarousel(1);
      } else {
        moveCarousel(-1);
      }
    },
    { passive: true },
  );
}

async function loadFilms() {
  try {
    const response = await fetch("films.json");
    const data = await response.json();

    films = data.filter(
      (film) => film && typeof film === "object" && film.titre,
    );

    timesomme();
    totalMovie();
    generateCarousel();
    updateCarousel(false);
  } catch (error) {
    console.error(error);
    if (track) {
      track.innerHTML = "";
    }
  }
}

function getCloneCount() {
  return Math.min(MAX_CLONES, films.length);
}

function getRealIndex() {
  const count = films.length;
  const clones = getCloneCount();

  return (((visualIndex - clones) % count) + count) % count;
}

function generateCarousel() {
  track.innerHTML = "";

  const actualCloneCount = getCloneCount();
  const startClones = films.slice(-actualCloneCount);
  const endClones = films.slice(0, actualCloneCount);
  const extendedFilms = [...startClones, ...films, ...endClones];

  extendedFilms.forEach((film, index) => {
    const item = document.createElement("div");
    item.classList.add("carousel-item");
    const isClone =
      index < actualCloneCount || index >= actualCloneCount + films.length;

    if (isClone) {
      item.classList.add("clone");
      item.setAttribute("aria-hidden", "true");
    }
    const img = document.createElement("img");

    img.src = `Images/${film.titre}/${film.poster || ""}`;
    img.alt = film.titre;
    img.loading = index === actualCloneCount ? "eager" : "lazy";
    img.onerror = () => {
      img.classList.add("image-error");
      console.warn(`pas img ${film.titre}`);
    };

    item.appendChild(img);
    img.addEventListener("click", () => {
      openPoster(img.src, img.alt);
    });

    track.appendChild(item);
  });

  currentIndex = 0;
  visualIndex = actualCloneCount;
}

function updateCarousel(animate = true) {
  const items = track.querySelectorAll(".carousel-item");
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

function updateFilmInfo() {
  const film = films[currentIndex];

  const info = document.querySelector(".film-info");
  const ratingElement = document.getElementById("film-rating");
  const quoteElement = document.getElementById("film-quote");

  clearTimeout(infoTimeout);
  const version = ++infoVersion;

  document.documentElement.style.setProperty(
    "--film-color",
    film["main-color"] || "#132819",
  );

  const rawRating = String(film.note ?? "")
    .replace(",", ".")
    .trim();

  const rating = parseFloat(rawRating);

  if (ratingElement) {
    ratingElement.innerHTML = Number.isFinite(rating)
      ? `<i class="fa-solid fa-star"></i> ${rating}/5`
      : `<i class="fa-regular fa-star"></i> N/A`;
    ratingElement.classList.remove(
      "excellent",
      "good",
      "average",
      "bad",
      "terrible",
      "unrated",
    );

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
  }

  if (info) info.classList.add("fade");

  infoTimeout = setTimeout(() => {
    if (version !== infoVersion) return;

    const title = document.getElementById("film-title");
    const year = document.getElementById("film-year");
    const genre = document.getElementById("film-genre");
    const director = document.getElementById("film-director");
    const description = document.getElementById("film-description");

    if (title) title.textContent = film.titre || "";
    if (year) year.textContent = film.annee || "";
    if (genre) genre.textContent = film.genre || "";
    if (director) {
      director.textContent = `Réalisateur : ${film.realisateur || "Inconnu"}`;
    }
    if (description) {
      description.textContent = film.description || "";
    }
    if (quoteElement) {
      quoteElement.textContent = film.quote?.trim() || "";
    }

    if (letterboxdLink) {
      const url = film["letterboxd-link"];
      if (url && url.startsWith("https://letterboxd.com/")) {
        letterboxdLink.href = url;
        letterboxdLink.style.display = "inline-flex";
      } else {
        letterboxdLink.href = "#";
        letterboxdLink.style.display = "none";
      }
    }

    if (youtubeLink) {
      const youtubeUrl = film["youtube-link"];
      if (
        youtubeUrl &&
        (youtubeUrl.startsWith("https://youtu.be/") ||
          youtubeUrl.startsWith("https://www.youtube.com/") ||
          youtubeUrl.startsWith("https://youtube.com/"))
      ) {
        youtubeLink.href = youtubeUrl;
        youtubeLink.style.display = "inline-flex";
        youtubeLink.target = "_blank";
      } else {
        youtubeLink.href = "#";
        youtubeLink.style.display = "none";
      }
    }

    if (info) info.classList.remove("fade");
  }, 200);
}

function moveCarousel(direction) {
  if (!films.length || isTransitioning || !track) return;

  isTransitioning = true;
  visualIndex += direction;
  currentIndex = getRealIndex();
  updateCarousel(true);
  clearTimeout(transitionTimeout);

  transitionTimeout = setTimeout(() => {
    finishTransition();
  }, transitionDuration);
}

function finishTransition() {
  clearTimeout(transitionTimeout);
  const total = films.length;
  const clones = getCloneCount();

  if (visualIndex >= clones + total) {
    visualIndex -= total;
    updateCarousel(false);
  } else if (visualIndex < clones) {
    visualIndex += total;
    updateCarousel(false);
  }

  currentIndex = getRealIndex();
  isTransitioning = false;
}

if (track) {
  track.addEventListener("transitionend", (event) => {
    if (event.target !== track || event.propertyName !== "transform") {
      return;
    }

    finishTransition();
  });
}

function toggleInfo() {
  const menu = document.getElementById("info-overlay");
  const button = document.getElementById("info-button");

  menu.classList.toggle("open");

  const isOpen = menu.classList.contains("open");
  button.setAttribute("aria-expanded", isOpen);
}

function timesomme() {
  let totalMinutes = 0;

  films.forEach((film) => {
    const time = film.time || "";

    const hours = parseInt(time.match(/(\d+)\s*h/i)?.[1] || 0);
    const minutes = parseInt(time.match(/(\d+)\s*min/i)?.[1] || 0);

    totalMinutes += hours * 60 + minutes;
  });

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  const element = document.getElementById("total-movie-time");

  if (element) {
    element.textContent = `${totalHours} h ${remainingMinutes} min`;
  }
}

function totalMovie() {
  let totalMovies = films.length;
  const element = document.getElementById("total-movie");

  if (element) {
    element.textContent = `${totalMovies}`;
  }
}

function openPoster(imageSrc, imageAlt) {
  const overlay = document.getElementById("poster-overlay");
  const largePoster = document.getElementById("poster-large");

  largePoster.src = imageSrc;
  largePoster.alt = imageAlt;

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closePoster() {
  const overlay = document.getElementById("poster-overlay");

  overlay.classList.remove("open");
  document.body.style.overflow = "";
}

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
