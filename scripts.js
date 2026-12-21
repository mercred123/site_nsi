let currentIndex = 0; // film actuel dans l'array (liste)
let visualIndex = 0; // film actuel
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
  //recup films.json
  const response = await fetch("films.json");
  films = await response.json(); //pas instant donc await

  timesomme();
  totalMovie();
  generateCarousel();
  updateCarousel(false);
}

function getCloneCount() {
  //nombre de clone pour évité de demander plus de clones que tu ya de film
  return Math.min(MAX_CLONES, films.length); //plus petite valeur entre MAX_CLONES et films.length
}

function getRealIndex() {
  //ajout de clone donc index reel = visualIndex - clones
  const clones = getCloneCount();

  return (visualIndex - clones + films.length) % films.length; //modulo pour garder dans l'array
}

function generateCarousel() {
  track.innerHTML = "";

  const clones = getCloneCount();

  const extendedFilms = [
    ...films.slice(-clones), //recup juste une partie de la list + clones pour carousel infini
    ...films, // ... pour reprendre une partie d array
    ...films.slice(0, clones),
  ];

  extendedFilms.forEach((film, index) => {
    //boucle tableau
    const item = document.createElement("div");
    item.className = "carousel-item";

    if (index < clones || index >= clones + films.length) {
      //vérif si clone
      item.classList.add("clone");
      item.setAttribute("aria-hidden", "true");
    }

    const img = document.createElement("img");

    img.src = `Images/${film.titre}/${film.poster}`;
    img.alt = film.titre;
    img.loading = index === clones ? "eager" : "lazy"; //charge quand nécessaire

    img.addEventListener("click", () => {
      if (!item.classList.contains("active") || isTransitioning) return;

      openPoster(img.src, img.alt);
    });

    item.appendChild(img);
    track.appendChild(item);
  });

  currentIndex = 0;
  visualIndex = clones; //premier clone donc commence index 3
}

function updateCarousel(animate = false) {
  const items = [...track.children];
  const currentItem = items[visualIndex];

  items.forEach((item, index) => {
    //boucle si affiché = active
    item.classList.toggle("active", index === visualIndex);
  });

  track.style.transition = animate ? "" : "none";

  const offset = //place mid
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
  //check si clone et si oui remplace par vrai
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
    //couleur fond selon film
    "--film-color",
    film["main-color"] || "#132819",
  );

  const rating = parseFloat(
    String(film.note ?? "") // recup, check si vide ou pas, stringify, enleve espace, puis nombre decimal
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

  ratingElement.classList.remove(...ratingClasses); //retire ce qu'il y avait avant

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

  infoTimeout = setTimeout(() => {
    //wait pour éviter conflits
    document.getElementById("film-title").textContent = film.titre || "";
    document.getElementById("film-year").textContent = film.annee || "";
    document.getElementById("film-genre").textContent = film.genre || "";

    document.getElementById("film-director").textContent =
      `Director(s) : ${film.realisateur || "Inconnu"}`;

    document.getElementById("film-description").textContent =
      film.description || "";

    quoteElement.textContent = film.quote?.trim() || "";

    const letterboxdUrl = film["letterboxd-link"];
    const hasLetterboxd = letterboxdUrl?.startsWith("https://letterboxd.com/"); //check link

    letterboxdLink.href = hasLetterboxd ? letterboxdUrl : "#"; //si link pas bon pas de link
    letterboxdLink.style.display = hasLetterboxd ? "inline-flex" : "none";

    const youtubeUrl = film["youtube-link"];

    const hasYoutube =
      youtubeUrl?.startsWith("https://youtu.be/") ||
      youtubeUrl?.startsWith("https://www.youtube.com/") ||
      youtubeUrl?.startsWith("https://youtube.com/");

    youtubeLink.href = hasYoutube ? youtubeUrl : "#";
    youtubeLink.style.display = hasYoutube ? "inline-flex" : "none";
    youtubeLink.target = "_blank";
  }, 200);
}

carousel.addEventListener(
  //touch mobile
  "touchstart",
  (event) => {
    touchX = event.changedTouches[0].screenX;
    touchY = event.changedTouches[0].screenY;
  },
  { passive: true },
);

carousel.addEventListener(
  //difference entre start et quand lache
  "touchend",
  (event) => {
    const diffX = touchX - event.changedTouches[0].screenX;
    const diffY = touchY - event.changedTouches[0].screenY;

    if (Math.abs(diffX) < 50 || Math.abs(diffX) < Math.abs(diffY)) {
      //petit mouv ou vertical pas pris en compte
      return;
    }

    moveCarousel(diffX > 0 ? 1 : -1); //si différence positive = swipe
  },
  { passive: true }, //= ne va pas bloquer le scroll (browser)
);

function toggleInfo() {
  //toggle menu info
  const menu = document.getElementById("info-overlay");
  const button = document.getElementById("info-button");

  menu.classList.toggle("open");

  button.setAttribute("aria-expanded", menu.classList.contains("open"));
}

function timesomme() {
  //temps film
  let totalMinutes = 0;

  films.forEach((film) => {
    const time = film.time || "";

    const hours = parseInt(time.match(/(\d+)\s*h/i)?.[1] || 0); //parse bien
    const minutes = parseInt(time.match(/(\d+)\s*min/i)?.[1] || 0);

    totalMinutes += hours * 60 + minutes;
  });

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  document.getElementById("total-movie-time").textContent =
    `${hours} h ${minutes} min`;
}

function totalMovie() {
  //nombre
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
  //quand transition fini check si clone et replace par vrai
  if (event.target === track && event.propertyName === "transform") {
    finishTransition();
  }
});

document.getElementById("poster-overlay").addEventListener("click", (event) => {
  //close poster si click autre part
  if (event.target.id === "poster-overlay") {
    closePoster();
  }
});

document.addEventListener("keydown", (event) => {
  // close poster
  if (event.key === "Escape") {
    closePoster();
    document.getElementById("film-panel-overlay").classList.remove("open");
    document.body.style.overflow = "";
  }
});

window.addEventListener("resize", () => {
  //recentre si resize par le browser
  updateCarousel(false);
});

loadFilms();
