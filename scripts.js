let currentIndex = 0;
let visualIndex = 0;
let films = [];
let infoTimeout = null;
let transitionTimeout = null;
let isTransitioning = false;
let infoVersion = 0;
let touchStartX = 0;
let touchStartY = 0;

const carousel = document.querySelector(".carrousel");
const track = document.querySelector(".carousel-track");
const letterboxdLink = document.getElementById("film-letterboxd-link");
const youtubeLink = document.getElementById("film-youtube-link");
const cloneCount = 3;
const TRANSITION_FALLBACK = 800;

if (carousel) {
  carousel.addEventListener(
    "touchstart",
    (event) => {
      touchStartX = event.changedTouches[0].screenX;
      touchStartY = event.changedTouches[0].screenY;
    },
    { passive: true },
  );

  carousel.addEventListener(
    "touchend",
    (event) => {
      const touchEndX = event.changedTouches[0].screenX;
      const touchEndY = event.changedTouches[0].screenY;

      const diffX = touchStartX - touchEndX;
      const diffY = touchStartY - touchEndY;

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

    if (!response.ok) {
      throw new Error(`http ${response.status}`);
    }
    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("prob json");
    }
    films = data.filter(
      (film) => film && typeof film === "object" && film.titre,
    );
    if (!films.length) {
      throw new Error("pas films");
    }
    generateCarousel();
    updateCarousel(false);
  } catch (error) {
    console.error(error);
    if (track) {
      track.innerHTML = "";
    }
  }
}

function generateCarousel() {
  if (!track || !films.length) return;

  track.innerHTML = "";

  const actualCloneCount = Math.min(cloneCount, films.length);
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
    track.appendChild(item);
  });

  currentIndex = 0;
  visualIndex = actualCloneCount;
}

function getCloneCount() {
  return Math.min(cloneCount, films.length);
}

function getRealIndex() {
  const count = films.length;
  const clones = getCloneCount();
  if (!count) return 0;

  return (((visualIndex - clones) % count) + count) % count;
}

function updateCarousel(animate = true) {
  if (!track) return;

  const items = track.querySelectorAll(".carousel-item");
  if (!items.length || visualIndex < 0 || visualIndex >= items.length) {
    return;
  }

  items.forEach((item, index) => {
    item.classList.toggle("active", index === visualIndex);
  });
  const currentItem = items[visualIndex];

  if (!currentItem) return;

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
  if (!films.length) return;

  const film = films[currentIndex];

  if (!film) return;

  const info = document.querySelector(".film-info");
  const ratingElement = document.getElementById("film-rating");
  const quoteElement = document.getElementById("film-quote");
  const letterboxdLink = document.getElementById("film-letterboxd-link");
  const youtubeLink = document.getElementById("film-youtube-link");

  if (!info || !ratingElement) return;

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

  info.classList.add("fade");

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
      const url = film["youtube-link"];

      if (url && (url.startsWith("https://youtu.be/") || url.startsWith("https://www.youtube.com/") || url.startsWith("https://youtube.com/"))) {
        youtubeLink.href = url;
        youtubeLink.style.display = "inline-flex";
        youtubeLink.target = "_blank";
      } else {
        youtubeLink.href = "#";
        youtubeLink.style.display = "none";
      }
    }

    info.classList.remove("fade");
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
  }, TRANSITION_FALLBACK);
}

function finishTransition() {
  if (!isTransitioning || !track) return;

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

window.addEventListener("resize", () => {
  updateCarousel(false);
});
loadFilms();
