
const searchInput = document.getElementById("searchInput");
const positionInput = document.getElementById("positionInput");
const positionType = document.getElementById("positionType");
const excludeInput = document.getElementById("excludeInput");
const firstSequenceInput = document.getElementById("firstSequenceInput");
const secondSequenceInput = document.getElementById("secondSequenceInput");
const frequencyInput = document.getElementById("frequencyInput");

const resultsContainer = document.getElementById("results");
const resultCount = document.getElementById("resultCount");

// Sorting buttons
const longestFirstButton = document.getElementById("longestFirst");
const shortestFirstButton = document.getElementById("shortestFirst");

// View buttons
const listViewButton = document.getElementById("listView");
const gridViewButton = document.getElementById("gridView");

// Search mode buttons and panels
const modeButtons = document.querySelectorAll(".mode-button");

const searchPanels = {
    sequence: document.getElementById("panel-sequence"),
    position: document.getElementById("panel-position"),
    "two-part": document.getElementById("panel-two-part"),
    frequency: document.getElementById("panel-frequency")
};

let words = [];

let currentSort = "longest";
let currentView = "grid";
let currentMode = "sequence";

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


// Check whether a search contains valid characters
function isValidSearch(value) {
    return /^[a-z'-]+$/.test(value);
}


// Escape HTML characters
function escapeHTML(text) {
    return text.replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


// Highlight matching sections of a word
function highlightWord(word, ranges = []) {
    if (ranges.length === 0) {
        return escapeHTML(word);
    }

    const sortedRanges = [...ranges].sort((a, b) => a.start - b.start);

    let result = "";
    let currentPosition = 0;

    for (const range of sortedRanges) {
        // Ignore overlapping highlight ranges
        if (range.start < currentPosition) {
            continue;
        }

        result += escapeHTML(
            word.slice(currentPosition, range.start)
        );

        result += `<span class="highlight">${escapeHTML(
            word.slice(range.start, range.end)
        )}</span>`;

        currentPosition = range.end;
    }

    result += escapeHTML(word.slice(currentPosition));

    return result;
}


// Find every occurrence of a sequence, including overlapping ones
function findOccurrences(word, sequence) {
    const positions = [];

    let position = word.indexOf(sequence);

    while (position !== -1) {
        positions.push(position);

        // Move forward by one to include overlapping occurrences
        position = word.indexOf(sequence, position + 1);
    }

    return positions;
}


// Change search mode
function changeMode(mode) {
    currentMode = mode;

    modeButtons.forEach(button => {
        const isActive = button.dataset.mode === mode;

        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));
    });

    Object.entries(searchPanels).forEach(([panelMode, panel]) => {
        panel.hidden = panelMode !== mode;
    });

    updateSortingLabels();

    renderResults();
}


// Update sorting labels depending on search mode
function updateSortingLabels() {
    if (currentMode === "frequency") {
        longestFirstButton.textContent = "Most occurrences";
        shortestFirstButton.textContent = "Fewest occurrences";
    } else {
        longestFirstButton.textContent = "Longest first";
        shortestFirstButton.textContent = "Shortest first";
    }
}


// Sort matching words by length
function sortByLength(matches) {
    if (currentSort === "longest") {
        matches.sort((a, b) =>
            b.length - a.length || (a < b ? -1 : a > b ? 1 : 0)
        );
    } else {
        matches.sort((a, b) =>
            a.length - b.length || (a < b ? -1 : a > b ? 1 : 0)
        );
    }

    return matches;
}


// Display and sort results
function renderResults() {
    resultsContainer.classList.toggle(
        "grid-view",
        currentView === "grid"
    );

    let matches = [];
    let frequencyCounts = new Map();
    let highlightRanges = new Map();


    // LETTER SEQUENCE SEARCH
    if (currentMode === "sequence") {
        const letters = searchInput.value.trim().toLowerCase();

        if (letters && !isValidSearch(letters)) {
            showMessage("Please enter letters, hyphens or apostrophes only.");
            return;
        }

        matches = letters
            ? words.filter(word => word.includes(letters))
            : words.slice();

        if (letters) {
            matches.forEach(word => {
                const position = word.indexOf(letters);

                highlightRanges.set(word, [{
                    start: position,
                    end: position + letters.length
                }]);
            });
        }

        sortByLength(matches);
    }


    // LETTER POSITION SEARCH
    else if (currentMode === "position") {
        const letters = positionInput.value.trim().toLowerCase();
        const excludedSequence = excludeInput.value.trim().toLowerCase();

        // With no main search term, show the full dictionary
        if (!letters) {
            matches = words.slice();
            sortByLength(matches);
        } else if (!isValidSearch(letters)) {
            showMessage("Please enter letters, hyphens or apostrophes only.");
            return;
        }

        else if (excludedSequence && !isValidSearch(excludedSequence)) {
            showMessage("Please enter a valid exclusion sequence.");
            return;
        }

        else if (positionType.value === "starts") {
            matches = words.filter(word => {
                if (!word.startsWith(letters)) {
                    return false;
                }

                // Check for the excluded sequence after the starting letters
                const remainingWord = word.slice(letters.length);

                if (
                    excludedSequence &&
                    remainingWord.includes(excludedSequence)
                ) {
                    return false;
                }

                return true;
            });

            matches.forEach(word => {
                highlightRanges.set(word, [{
                    start: 0,
                    end: letters.length
                }]);
            });

        } else {
            matches = words.filter(word => {
                if (!word.endsWith(letters)) {
                    return false;
                }

                // Check for the excluded sequence before the ending letters
                const precedingWord = word.slice(
                    0,
                    word.length - letters.length
                );

                if (
                    excludedSequence &&
                    precedingWord.includes(excludedSequence)
                ) {
                    return false;
                }

                return true;
            });

            matches.forEach(word => {
                highlightRanges.set(word, [{
                    start: word.length - letters.length,
                    end: word.length
                }]);
            });
        }

        sortByLength(matches);
    }


    // TWO-PART SEQUENCE SEARCH
    else if (currentMode === "two-part") {
        const first = firstSequenceInput.value.trim().toLowerCase();
        const second = secondSequenceInput.value.trim().toLowerCase();

        if ((first && !isValidSearch(first)) || (second && !isValidSearch(second))) {
            showMessage("Please enter letters, hyphens or apostrophes only.");
            return;
        }

        // Neither sequence entered: show the full dictionary
        if (!first && !second) {
            matches = words.slice();
            sortByLength(matches);
        }

        // Only one sequence entered: search for it anywhere in the word
        else if (!first || !second) {
            const letters = first || second;

            matches = words.filter(word => {
                const position = word.indexOf(letters);

                if (position === -1) {
                    return false;
                }

                highlightRanges.set(word, [{
                    start: position,
                    end: position + letters.length
                }]);

                return true;
            });

            sortByLength(matches);
        }

        // Both sequences entered: search for them in order
        else {
            matches = words.filter(word => {
                // Find a first sequence occurrence that has a second sequence after it
                let firstPosition = word.indexOf(first);
                let secondPosition = -1;

                while (firstPosition !== -1) {
                    secondPosition = word.indexOf(
                        second,
                        firstPosition + first.length
                    );

                    if (secondPosition !== -1) {
                        break;
                    }

                    firstPosition = word.indexOf(first, firstPosition + 1);
                }

                if (secondPosition === -1) {
                    return false;
                }

                highlightRanges.set(word, [
                    {
                        start: firstPosition,
                        end: firstPosition + first.length
                    },
                    {
                        start: secondPosition,
                        end: secondPosition + second.length
                    }
                ]);

                return true;
            });

            sortByLength(matches);
        }
    }


    // FREQUENCY SEARCH
    else if (currentMode === "frequency") {
        const letters = frequencyInput.value.trim().toLowerCase();

        // With no search term, show the full dictionary in normal length order
        if (!letters) {
            matches = words.slice();
            sortByLength(matches);
        } else if (!isValidSearch(letters)) {
            showMessage("Please enter letters, hyphens or apostrophes only.");
            return;
        }

        else {
            words.forEach(word => {
                const occurrences = findOccurrences(word, letters);

                // Include every word, even if the sequence occurs zero times
                matches.push(word);
                frequencyCounts.set(word, occurrences.length);

                // Only highlight the sequence when it appears in the word
                if (occurrences.length > 0) {
                    highlightRanges.set(
                        word,
                        occurrences.map(position => ({
                            start: position,
                            end: position + letters.length
                        }))
                    );
                }
            });

            // Sort by occurrence count
            matches.sort((a, b) => {
                const countDifference =
                    frequencyCounts.get(b) - frequencyCounts.get(a);

                if (countDifference !== 0) {
                    return currentSort === "longest"
                        ? countDifference
                        : -countDifference;
                }

                // Use word length to break ties
                return b.length - a.length || (a < b ? -1 : a > b ? 1 : 0);
            });
        }
    }


    // Update result count
    if (matches.length === 0) {
        showMessage("No matching words found.");
        return;
    }

    resultCount.textContent =
        `${matches.length.toLocaleString()} matching words`;


    // Display results
    const visibleMatches = matches.slice(0, maxResultsToShow);

    resultsContainer.innerHTML = visibleMatches.map(word => {
        const wordLength = word.length;

        const highlightedWord = highlightWord(
            word,
            highlightRanges.get(word) || []
        );

        const frequencyBadge = currentMode === "frequency" && frequencyInput.value.trim()
            ? `<span class="frequency-count">${frequencyCounts.get(word)} occurrences</span>`
            : "";

        return `
            <div class="result-item">
                <div>
                    <div class="word">${highlightedWord}</div>
                    <div class="word-length">${wordLength} letters</div>
                </div>

                ${frequencyBadge}

                <button class="copy-button" data-word="${escapeHTML(word)}">
                    Copy
                </button>
            </div>
        `;
    }).join("");


    // Show message when there are more results than the display limit
    if (matches.length > maxResultsToShow) {
        resultsContainer.innerHTML += `
            <p class="message">
                Showing the first ${maxResultsToShow} of
                ${matches.length.toLocaleString()} matching words.
            </p>
        `;
    }
}


// Display a message in the results area
function showMessage(message) {
    resultCount.textContent = "0 results";

    resultsContainer.innerHTML =
        `<p class="message">${escapeHTML(message)}</p>`;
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


// Search mode button events
modeButtons.forEach(button => {
    button.addEventListener("click", () => {
        changeMode(button.dataset.mode);
    });
});


// Search input events
searchInput.addEventListener("input", renderResults);
positionInput.addEventListener("input", renderResults);
positionType.addEventListener("change", renderResults);
excludeInput.addEventListener("input", renderResults);
firstSequenceInput.addEventListener("input", renderResults);
secondSequenceInput.addEventListener("input", renderResults);
frequencyInput.addEventListener("input", renderResults);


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

updateSortingLabels();
