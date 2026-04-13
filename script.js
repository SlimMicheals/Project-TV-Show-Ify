const rootElem = document.getElementById("root");
const showSelector = document.getElementById("show-selector");
const episodeSelector = document.getElementById("episode-selector");
const searchInput = document.getElementById("search-input");
const resultsCount = document.getElementById("results-count");

let allShows = [];
let allEpisodes = [];
const episodeCache = {};

async function setup() {
  await loadShows();

  showSelector.addEventListener("change", handleShowChange);
  episodeSelector.addEventListener("change", applyFilters);
  searchInput.addEventListener("input", applyFilters);
}

async function loadShows() {
  try {
    const response = await fetch("https://api.tvmaze.com/shows");
    const shows = await response.json();

    allShows = shows.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
    );

    populateShowSelector(allShows);

    if (allShows.length > 0) {
      showSelector.value = String(allShows[0].id);
      await loadEpisodesByShowId(allShows[0].id);
    }
  } catch (error) {
    rootElem.innerHTML = "<p>Failed to load shows.</p>";
    console.error(error);
  }
}

function populateShowSelector(shows) {
  showSelector.innerHTML = "";

  shows.forEach((show) => {
    const option = document.createElement("option");
    option.value = String(show.id);
    option.textContent = show.name;
    showSelector.appendChild(option);
  });
}

async function handleShowChange() {
  const showId = showSelector.value;
  await loadEpisodesByShowId(showId);
}

async function loadEpisodesByShowId(showId) {
  try {
    if (episodeCache[showId]) {
      allEpisodes = episodeCache[showId];
    } else {
      const response = await fetch(`https://api.tvmaze.com/shows/${showId}/episodes`);
      const episodes = await response.json();
      episodeCache[showId] = episodes;
      allEpisodes = episodes;
    }

    searchInput.value = "";
    populateEpisodeSelector(allEpisodes);
    episodeSelector.value = "all";
    displayEpisodes(allEpisodes);
  } catch (error) {
    rootElem.innerHTML = "<p>Failed to load episodes.</p>";
    console.error(error);
  }
}

function populateEpisodeSelector(episodes) {
  episodeSelector.innerHTML = `<option value="all">All episodes</option>`;

  episodes.forEach((episode) => {
    const option = document.createElement("option");
    option.value = String(episode.id);
    option.textContent = `${formatEpisodeCode(episode)} - ${episode.name}`;
    episodeSelector.appendChild(option);
  });
}

function applyFilters() {
  const selectedEpisode = episodeSelector.value;
  const searchTerm = searchInput.value.toLowerCase();

  let filteredEpisodes = [...allEpisodes];

  if (selectedEpisode !== "all") {
    filteredEpisodes = filteredEpisodes.filter(
      (episode) => String(episode.id) === selectedEpisode
    );
  }

  if (searchTerm) {
    filteredEpisodes = filteredEpisodes.filter((episode) => {
      const nameMatch = episode.name.toLowerCase().includes(searchTerm);
      const summaryMatch = stripHtmlTags(episode.summary || "")
        .toLowerCase()
        .includes(searchTerm);

      return nameMatch || summaryMatch;
    });
  }

  displayEpisodes(filteredEpisodes);
}

function displayEpisodes(episodes) {
  rootElem.innerHTML = "";
  resultsCount.textContent = `Displaying ${episodes.length}/${allEpisodes.length} episodes`;

  episodes.forEach((episode) => {
    const card = document.createElement("div");
    card.className = "episode-card";

    const title = document.createElement("h2");
    title.className = "episode-title";
    title.textContent = `${formatEpisodeCode(episode)} - ${episode.name}`;

    card.appendChild(title);

    if (episode.image && episode.image.medium) {
      const image = document.createElement("img");
      image.className = "episode-img";
      image.src = episode.image.medium;
      image.alt = episode.name;
      card.appendChild(image);
    }

    const summary = document.createElement("p");
    summary.className = "episode-summary";
    summary.textContent = stripHtmlTags(episode.summary || "No summary available.");
    card.appendChild(summary);

    rootElem.appendChild(card);
  });
}

function formatEpisodeCode(episode) {
  const season = String(episode.season).padStart(2, "0");
  const number = String(episode.number).padStart(2, "0");
  return `S${season}E${number}`;
}

function stripHtmlTags(htmlText) {
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = htmlText;
  return tempDiv.textContent || tempDiv.innerText || "";
}

setup();