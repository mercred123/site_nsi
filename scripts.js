let currentIndex = 0;

const track = document.querySelector(".carousel-track");
const items = document.querySelectorAll(".carousel-item");

let films = [];

async function loadFilms() {
  try {
    const response = await fetch("films.json");
    if (!response.ok) {
      throw new Error("marche ap");
    }

    films = await response.json();

    updateCarousel();
  } catch (error) {
    console.error("err", error);
  }
}

function updateCarousel() {
  items.forEach((item, index) => {
    item.classList.toggle("active", index === currentIndex);
  });

  const currentItem = items[currentIndex];

  const offset =
    window.innerWidth / 2 -
    currentItem.offsetLeft -
    currentItem.offsetWidth / 2;

  track.style.transform = `translateX(${offset}px) translateY(-50%)`;

  updateFilmInfo();
}

function updateFilmInfo() {
  if (!films.length) return;

  const film = films[currentIndex];

  document.documentElement.style.setProperty(
    "--film-color",
    film["main-color"],
  );

  const info = document.querySelector(".film-info");
  const ratingElement = document.getElementById("film-rating");

  ratingElement.innerHTML =
    '<i class="fa-solid fa-ranking-star"></i> ' + film.note;

  ratingElement.classList.remove(
    "excellent",
    "good",
    "average",
    "bad",
    "terrible",
    "unrated",
  );

  const rating = parseFloat(film.note);

  if (isNaN(rating)) {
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

  setTimeout(() => {
    document.getElementById("film-title").textContent = film.titre;
    document.getElementById("film-year").textContent = film.annee;
    document.getElementById("film-genre").textContent = film.genre;
    document.getElementById("film-director").textContent =
      "Réalisateur : " + film.realisateur;
    document.getElementById("film-description").textContent = film.description;

    info.classList.remove("fade");
  }, 200);
}

function moveCarousel(direction) {
  currentIndex += direction;

  if (currentIndex < 0) {
    currentIndex = items.length - 1;
  }

  if (currentIndex >= items.length) {
    currentIndex = 0;
  }

  updateCarousel();
}

window.addEventListener("resize", updateCarousel);

loadFilms();
