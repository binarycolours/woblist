
const searchInput = document.getElementById("searchInput");
const resultsContainer = document.getElementById("results");
const resultCount = document.getElementById("resultCount");

// Sorting buttons
const longestFirstButton = document.getElementById("longestFirst");
const shortestFirstButton = document.getElementById("shortestFirst");

// View buttons
const listViewButton = document.getElementById("listView");
const gridViewButton = document.getElementById("gridView");

let words = [];

let currentSort = "longest";
let currentView = "grid";

const maxResultsToShow = 500;


// Load dictionary
async function loadDictionary() {
    try {
        const response = await fetch("wordbomb dictionary.txt");

        if (!response.ok) {
            throw new Error("Could not load the dictionary");
        }

        const dictionaryText = await response.text();

        words = [...new Set(
            dictionaryText
                .split(/\r?\n/)
                .map(word => word.trim().toLowerCase())
                .filter(word => /^[a-z'-]+$/.test(word))
        )];

        renderResults();

    } catch (error) {
        console.error(error);

        resultCount.textContent = "Dictionary unavailable";

        resultsContainer.innerHTML =
            '<p class="message">Could not load wordbomb dictionary.txt. Check that the file is in the Woblist folder.</p>';
    }
}


// Highlight the searched letter sequence
function highlightWord(word, letters) {
    if (!letters) {
        return word;
    }

    const index = word.indexOf(letters);

    if (index === -1) {
        return word;
    }

    const before = word.slice(0, index);
    const matching = word.slice(index, index + letters.length);
    const after = word.slice(index + letters.length);

    return `${before}<span class="highlight">${matching}</span>${after}`;
}


// Display and sort results
function renderResults() {
    const letters = searchInput.value.trim().toLowerCase();

    if (letters.length > 0 && !/^[a-z'-]+$/.test(letters)) {
        resultsContainer.innerHTML =
            '<p class="message">Please enter letters, hyphens or apostrophes only.</p>';

        resultCount.textContent = "0 results";
        return;
    }

    let matches = letters
        ? words.filter(word => word.includes(letters))
        : words.slice();

    if (currentSort === "longest") {
        matches.sort((a, b) =>
            b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
        );
    } else {
        matches.sort((a, b) =>
            a.length - b.length || (a < b ? -1 : a > b ? 1 : 0)
        );
    }

    if (letters) {
        resultCount.textContent =
            `${matches.length.toLocaleString()} matching words`;
    } else {
        resultCount.textContent =
            `${matches.length.toLocaleString()} words in dictionary`;
    }

    if (matches.length === 0) {
        resultsContainer.innerHTML =
            '<p class="message">No matching words found.</p>';
        return;
    }

    const visibleMatches = matches.slice(0, maxResultsToShow);

    resultsContainer.classList.toggle(
        "grid-view",
        currentView === "grid"
    );

    resultsContainer.innerHTML = visibleMatches.map(word => {
        const letterCount = word.replace(/[^a-z]/g, "").length;

        return `
            <div class="result-item">
                <div>
                    <div class="word">${highlightWord(word, letters)}</div>
                    <div class="word-length">${letterCount} letters</div>
                </div>

                <button class="copy-button" data-word="${word}">
                    Copy
                </button>
            </div>
        `;
    }).join("");

    if (matches.length > maxResultsToShow) {
        resultsContainer.innerHTML += `
            <p class="message">
                Showing the first ${maxResultsToShow} of
                ${matches.length.toLocaleString()} matching words.
            </p>
        `;
    }
}


// Change sorting order
function changeSorting(sortOrder) {
    currentSort = sortOrder;

    longestFirstButton.classList.toggle(
        "active",
        sortOrder === "longest"
    );

    shortestFirstButton.classList.toggle(
        "active",
        sortOrder === "shortest"
    );

    renderResults();
}


// Change viewing mode
function changeView(viewMode) {
    currentView = viewMode;

    listViewButton.classList.toggle(
        "active",
        viewMode === "list"
    );

    gridViewButton.classList.toggle(
        "active",
        viewMode === "grid"
    );

    renderResults();
}


// Search as the user types
searchInput.addEventListener("input", renderResults);


// Sorting button events
longestFirstButton.addEventListener("click", () => {
    changeSorting("longest");
});

shortestFirstButton.addEventListener("click", () => {
    changeSorting("shortest");
});


// View button events
listViewButton.addEventListener("click", () => {
    changeView("list");
});

gridViewButton.addEventListener("click", () => {
    changeView("grid");
});


// Copy individual words
resultsContainer.addEventListener("click", async event => {
    const button = event.target.closest(".copy-button");

    if (!button) return;

    try {
        await navigator.clipboard.writeText(button.dataset.word);

        button.textContent = "Copied!";

        setTimeout(() => {
            button.textContent = "Copy";
        }, 1000);

    } catch (error) {
        button.textContent = "Copy failed";
    }
});


// Start Woblist
loadDictionary();

// Set the default view button appearance
listViewButton.classList.remove("active");
gridViewButton.classList.add("active");
