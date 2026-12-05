"use strict";

const featureCategories = [
    {
        name: "Productivity & Workflow",
        icon: "task_alt",
        description: "Plan your day and work with less friction.",
        features: [
            ["task-automation", "Task Automation", "Automate repetitive steps and routine tasks."],
            ["focus-mode", "Focus Mode", "Reduce distractions while you work."],
            ["performance-boost", "Performance Boost", "Optimise the experience for faster, smoother work."],
            ["calendar-integration", "Calendar Integration", "Connect your schedule and important events."],
            ["task-reminders", "Task Reminders", "Get reminders for tasks and deadlines."],
            ["workflow-templates", "Workflow Templates", "Start quickly with reusable workflow layouts."],
            ["time-tracking", "Time Tracking", "See how time is spent across your tasks."]
        ]
    },
    {
        name: "Security & Privacy",
        icon: "security",
        description: "Keep your account and information protected.",
        features: [
            ["advanced-security", "Advanced Security", "Add extra safeguards to your account."],
            ["two-factor-authentication", "Two-Factor Authentication", "Use a second verification step when signing in."],
            ["privacy-protection", "Privacy Protection", "Choose how your information is handled."],
            ["login-activity-monitoring", "Login Activity Monitoring", "Review recent account sign-in activity."],
            ["permission-controls", "Permission Controls", "Manage access and permissions."]
        ]
    },
    {
        name: "Data & Storage",
        icon: "database",
        description: "Organise, understand, and protect your data.",
        features: [
            ["smart-analytics", "Smart Analytics", "Turn activity and usage data into useful insights."],
            ["cloud-sync", "Cloud Sync", "Keep supported data in sync across devices."],
            ["automatic-backup", "Automatic Backup", "Back up important information automatically."],
            ["file-sharing", "File Sharing", "Share files with the people who need them."],
            ["data-export", "Data Export", "Export your data in a usable format."],
            ["version-history", "Version History", "Review earlier versions and changes."],
            ["storage-management", "Storage Management", "Review and organise your storage."]
        ]
    },
    {
        name: "Communication & Collaboration",
        icon: "forum",
        description: "Stay connected with people and projects.",
        features: [
            ["team-collaboration", "Team Collaboration", "Work together with teammates on shared tasks."],
            ["smart-notifications", "Smart Notifications", "Prioritise notifications that matter."],
            ["live-chat", "Live Chat", "Exchange messages in real time."],
            ["video-meetings", "Video Meetings", "Meet face to face from your workspace."],
            ["team-workspaces", "Team Workspaces", "Organise projects in shared team spaces."],
            ["activity-feed", "Activity Feed", "See recent updates in one place."]
        ]
    },
    {
        name: "Appearance & Accessibility",
        icon: "accessibility_new",
        description: "Make the interface comfortable for you.",
        features: [
            ["dark-mode", "Dark Mode", "Use a darker interface in low-light settings."],
            ["personalisation", "Personalisation", "Adjust supported settings to suit your preferences."],
            ["light-mode", "Light Mode", "Use a bright interface with a light background."],
            ["custom-accent-colours", "Custom Accent Colours", "Choose an accent colour for interface details."],
            ["compact-layout", "Compact Layout", "Fit more content into the available space."],
            ["reduced-motion", "Reduced Motion", "Reduce non-essential interface movement."]
        ]
    },
    {
        name: "AI & Automation",
        icon: "automation",
        description: "Use intelligent assistance to move work forward.",
        features: [
            ["ai-assistant", "AI Assistant", "Get help with questions, planning, and tasks."],
            ["smart-recommendations", "Smart Recommendations", "Discover suggestions based on your needs."],
            ["ai-writing-assistant", "AI Writing Assistant", "Get help drafting and improving text."],
            ["automatic-summaries", "Automatic Summaries", "Create concise summaries of longer content."],
            ["smart-scheduling", "Smart Scheduling", "Find suitable times for tasks and events."]
        ]
    }
];

const STORAGE_KEY = "featureflow-dashboard-v1";
const THEME_KEY = "featureflow-theme-v1";
const SEARCH_HISTORY_KEY = "featureflow-search-history-v1";
const MAX_RECENT_SEARCHES = 5;

// Build the richer search controls from JavaScript
// so the existing HTML can stay unchanged.
const searchWrap = document.querySelector(".search-wrap");

if (!searchWrap) {
    throw new Error(
        'The search container ".search-wrap" was not found in index.html.'
    );
}

let searchSuggestionsPanel = document.getElementById("search-suggestions");

if (!searchSuggestionsPanel) {
    searchSuggestionsPanel = document.createElement("div");
    searchSuggestionsPanel.id = "search-suggestions";
    searchSuggestionsPanel.setAttribute("role", "listbox");
    searchSuggestionsPanel.hidden = true;

    searchWrap.appendChild(searchSuggestionsPanel);
}

const searchSubmitButton =
    document.getElementById("search-submit");

if (!searchSubmitButton) {
    throw new Error(
        'The search icon button "#search-submit" was not found in index.html.'
    );
}

const searchInput = document.getElementById("feature-search");

if (!searchInput) {
    throw new Error(
        'The search input "#feature-search" was not found in index.html.'
    );
}

searchInput.setAttribute("aria-autocomplete", "list");
searchInput.setAttribute("aria-controls", "search-suggestions");
searchInput.setAttribute("aria-expanded", "false");

const state = {
    selected: new Set(),
    selectionOrder: [],
    search: "",
    searchHistory: [],
    suggestions: [],
    sort: "page",
    savedSnapshot: "",
    storageAvailable: true,
    selectionIntroPending: false
};

let selectionIntroTimer = null;

const elements = {
    featureList: document.getElementById("feature-list"),
    selectedList: document.getElementById("selected-feature-list"),
    search: searchInput,
    clearSearch: document.getElementById("clear-search"),
    searchSubmit: searchSubmitButton,
    searchSuggestions: searchSuggestionsPanel,
    selectAll: document.getElementById("select-all"),
    clearAll: document.getElementById("clear-all"),
    sort: document.getElementById("selected-sort"),
    save: document.getElementById("save-selections"),
    saveIcon: document.querySelector(".save-button-icon"),
    themeToggle: document.getElementById("theme-toggle"),
    themeIcon: document.getElementById("theme-icon"),
    themeLabel: document.getElementById("theme-label"),
    totalFeatureCount: document.getElementById("total-feature-count"),
    introSelectedCount: document.getElementById("intro-selected-count"),
    selectedCount: document.getElementById("selected-count"),
    visibleFeatureCount: document.getElementById("visible-feature-count"),
    noSearchResults: document.getElementById("no-search-results"),
    emptySelection: document.getElementById("empty-selection-message"),
    saveStatus: document.getElementById("save-status"),
    storageMessage: document.getElementById("storage-message")
};

// Check that the HTML elements required by the dashboard exist.
Object.entries(elements).forEach(([name, element]) => {
    if (!element) {
        throw new Error(
            `The HTML element for "${name}" could not be found.`
        );
    }
});

const allFeatureItems = [];
let pageOrder = 0;

featureCategories.forEach(category => {
    category.features.forEach(([id, name, description]) => {
        allFeatureItems.push({
            id,
            name,
            description,
            category: category.name,
            pageOrder: pageOrder++
        });
    });
});

const featureById = new Map(
    allFeatureItems.map(feature => [feature.id, feature])
);

const totalFeatures = allFeatureItems.length;

function safeStorageGet(key) {
    try {
        return window.localStorage.getItem(key);
    } catch (error) {
        state.storageAvailable = false;
        return null;
    }
}

function safeStorageSet(key, value) {
    try {
        window.localStorage.setItem(key, value);
        return true;
    } catch (error) {
        state.storageAvailable = false;

        showStorageMessage(
            "Saving is unavailable in this browser session. Your current choices are still active.",
            "error"
        );

        return false;
    }
}

function showStorageMessage(message, type) {
    elements.storageMessage.textContent = message;
    elements.storageMessage.className =
        "storage-feedback" + (type ? " " + type : "");
}

function getSnapshot() {
    return JSON.stringify({
        selected: allFeatureItems
            .filter(feature => state.selected.has(feature.id))
            .map(feature => feature.id),
        selectionOrder: state.selectionOrder.filter(
            id => state.selected.has(id)
        ),
        sort: state.sort
    });
}

function createSaveRipple(type, event) {
    const button = elements.save;
    const rect = button.getBoundingClientRect();

    const ripple = document.createElement("span");
    ripple.className = "save-ripple";

    if (type === "strong") {
        ripple.classList.add("save-ripple-strong");
    } else if (type === "subtle") {
        ripple.classList.add("save-ripple-subtle");
       
    } else if (type === "inward") {
        ripple.classList.add("save-ripple-inward");

        const surface = document.createElement("span");
        surface.className = "save-ripple-surface";

        const follower = document.createElement("span");
        follower.className = "save-ripple-follower";

        const dot = document.createElement("span");
        dot.className = "save-ripple-dot";

        const cursor = document.createElement("span");
        cursor.className = "save-ripple-cursor";

        const text = document.createElement("span");
        text.className = "save-ripple-text";
        text.textContent = "Save features";

        // Add the animation elements.
        ripple.append(
            follower,
            surface,
            dot,
            cursor,
            text
        );

        // Add the ripple to the button BEFORE measuring.
        button.appendChild(ripple);

        // Measure the actual text width.
        const textWidth = text.getBoundingClientRect().width;

        // The cursor starts at the centre.
        // It first moves left by half the text width.
        ripple.style.setProperty(
            "--rewrite-distance",
            `${textWidth / 2}px`
        );

        // Hide the original button label during animation.
        button.classList.add("is-rewriting");

        // Remove the ripple after the cursor disappears.
        cursor.addEventListener("animationend", function(event) {
            if (event.animationName === "save-cursor-hide") {
                ripple.remove();
                button.classList.remove("is-rewriting");
            }
        });
    }

    if (type !== "inward") {
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;

        if (event) {
            ripple.style.left =
                `${event.clientX - rect.left}px`;

            ripple.style.top =
                `${event.clientY - rect.top}px`;
        } else {
            ripple.style.left = `${centerX}px`;
            ripple.style.top = `${centerY}px`;
        }

        // Remove ordinary ripples after their animation.
        ripple.addEventListener("animationend", () => {
            ripple.remove();
        }, { once: true });

        // Add ordinary ripples to the button.
        button.appendChild(ripple);
    }
}

function updateSaveStatus() {
    const isSaved =
        state.savedSnapshot !== "" &&
        getSnapshot() === state.savedSnapshot;

    elements.saveIcon.textContent = isSaved
        ? "done_all"
        : "save";

    elements.saveStatus.textContent = isSaved
        ? "All changes saved"
        : "Changes not saved";

    elements.saveStatus.classList.toggle("is-saved", isSaved);

    elements.save.classList.toggle("is-saved", isSaved);

    document.getElementById(
        "save-status-description"
    ).textContent = isSaved
        ? ""
        : "Save manually to keep your setup after reload.";

}

function updateFeatureCounts(visibleCount) {
    const selectedCount = state.selected.size;

    elements.totalFeatureCount.textContent = String(totalFeatures);
    elements.introSelectedCount.textContent = String(selectedCount);
    elements.selectedCount.textContent = String(selectedCount);
    elements.visibleFeatureCount.textContent = String(visibleCount);

    elements.selectAll.checked = selectedCount === totalFeatures;

    elements.selectAll.indeterminate =
        selectedCount > 0 && selectedCount < totalFeatures;

    elements.selectAll.setAttribute(
        "aria-label",
        selectedCount === totalFeatures
            ? "Deselect all features by clearing all"
            : "Select all features"
    );
}

function createFeatureCheckboxCard(feature) {
    const label = document.createElement("label");
    label.className = "feature-card";
    label.dataset.featureId = feature.id;

    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "feature-checkbox";
    input.value = feature.id;
    input.checked = state.selected.has(feature.id);
    input.setAttribute("aria-label", feature.name);

    input.addEventListener("change", () => {
        setFeatureSelected(feature.id, input.checked);
    });

    const check = document.createElement("span");
    check.className = "custom-check material-symbols-outlined";
    check.setAttribute("aria-hidden", "true");
        
    label.addEventListener("pointerdown", event => {
        if (event.button !== 0) {
            return;
        }

        const rect = label.getBoundingClientRect();

        // Create a new ripple for every click.
        const ripple = document.createElement("span");
        ripple.className = "feature-ripple";

        // Position the ripple at the exact click location.
        ripple.style.left = `${event.clientX - rect.left}px`;
        ripple.style.top = `${event.clientY - rect.top}px`;

        // Add it without removing any existing ripples.
        label.appendChild(ripple);

        // Remove this ripple only after its own animation finishes.
        ripple.addEventListener("animationend", () => {
            ripple.remove();
        }, { once: true });
    });

    const content = document.createElement("span");
    content.className = "feature-content";

    const title = document.createElement("span");
    title.className = "feature-name";
    title.textContent = feature.name;

    const description = document.createElement("span");
    description.className = "feature-details";
    description.textContent = feature.description;

    const arrow = document.createElement("span");
    arrow.className = "feature-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";

    content.append(title, description);
    label.append(input, check, content, arrow);

    return label;
}

// Load recent searches from browser storage.
function loadSearchHistory() {
    const saved = safeStorageGet(SEARCH_HISTORY_KEY);

    if (!saved) {
        return;
    }

    try {
        const history = JSON.parse(saved);

        if (Array.isArray(history)) {
            state.searchHistory = history
                .filter(
                    item =>
                        typeof item === "string" &&
                        item.trim()
                )
                .map(item => item.trim())
                .slice(0, MAX_RECENT_SEARCHES);
        }
    } catch (error) {
        state.searchHistory = [];
        // A broken search history must not stop the dashboard.
    }
}

// Remember a search without storing duplicate queries.
function rememberSearch(query) {
    const cleanedQuery = query.trim();

    if (!cleanedQuery) {
        return;
    }

    state.searchHistory = [
        cleanedQuery,
        ...state.searchHistory.filter(
            item =>
                item.toLocaleLowerCase() !==
                cleanedQuery.toLocaleLowerCase()
        )
    ].slice(0, MAX_RECENT_SEARCHES);

    // Use the storage helper so blocked storage is handled safely.
    safeStorageSet(
        SEARCH_HISTORY_KEY,
        JSON.stringify(state.searchHistory)
    );
}

function hideSearchSuggestions() {
    elements.searchSuggestions.hidden = true;
    elements.search.setAttribute("aria-expanded", "false");
}

// Display matching features and recent searches.
function renderFeatureSearchSuggestions() {
    const query = elements.search.value
        .trim()
        .toLocaleLowerCase();

    const suggestions = [];

    if (!query) {
        // Show recent searches when the search field is empty.
        state.searchHistory.forEach(item => {
            suggestions.push({
                text: item,
                type: "recent"
            });
        });
    } else {
        // Find features matching the name, description, or category.
        allFeatureItems.forEach(feature => {
            const matches =
                feature.name.toLocaleLowerCase().includes(query) ||
                feature.description.toLocaleLowerCase().includes(query) ||
                feature.category.toLocaleLowerCase().includes(query);

            if (matches) {
                suggestions.push({
                    text: feature.name,
                    description: feature.description,
                    type: "feature"
                });
            }
        });

        // Include relevant recent searches without duplicates.
        state.searchHistory.forEach(item => {
            const matchesRecentSearch =
                item.toLocaleLowerCase().includes(query);

            const alreadyListed = suggestions.some(
                suggestion =>
                    suggestion.text.toLocaleLowerCase() ===
                    item.toLocaleLowerCase()
            );

            if (matchesRecentSearch && !alreadyListed) {
                suggestions.push({
                    text: item,
                    type: "recent"
                });
            }
        });
    }

    // Keep the dropdown compact.
    state.suggestions = suggestions.slice(0, 7);

    elements.searchSuggestions.replaceChildren();

    if (state.suggestions.length === 0) {
        hideSearchSuggestions();
        return;
    }

    state.suggestions.forEach(suggestion => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "search-suggestion";
        button.setAttribute("role", "option");
       
        const icon = document.createElement("span");
        icon.className = "suggestion-icon material-symbols-outlined";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = suggestion.type === "recent" ? "history_2" : "search";

        const content = document.createElement("span");
        content.className = "suggestion-content";

        const title = document.createElement("span");
        title.className = "suggestion-title";
        title.textContent = suggestion.text;

        content.appendChild(title);

        if (suggestion.description) {
            const description = document.createElement("span");
            description.className = "suggestion-description";
            description.textContent = suggestion.description;
            content.appendChild(description);
        }

        const type = document.createElement("span");
        type.className = "suggestion-type";
        type.textContent =
            suggestion.type === "recent" ? "Recent" : "Feature";

        button.append(icon, content, type);

        button.addEventListener("click", () => {
            elements.search.value = suggestion.text;
            applySearch();
            elements.search.focus();
        });

        elements.searchSuggestions.appendChild(button);
    });

    elements.searchSuggestions.hidden = false;
    elements.search.setAttribute("aria-expanded", "true");
}

// Apply the current search and remember it.
function applySearch() {
    state.search = elements.search.value;

    renderFeatureCategories();
    rememberSearch(state.search);
    hideSearchSuggestions();
}

function renderFeatureCategories() {
    const query = state.search
        .trim()
        .toLocaleLowerCase();

    let visibleCount = 0;

    elements.featureList.replaceChildren();

    featureCategories.forEach(category => {
        const matches = category.features
            .map(([id]) => featureById.get(id))
            .filter(feature => {
                if (!query) {
                    return true;
                }

                return (
                    feature.name.toLocaleLowerCase().includes(query) ||
                    feature.description.toLocaleLowerCase().includes(query) ||
                    feature.category.toLocaleLowerCase().includes(query)
                );
            });

        if (matches.length === 0) {
            return;
        }

        visibleCount += matches.length;

        const group = document.createElement("section");
        group.className = "feature-category";

        const heading = document.createElement("div");
        heading.className = "feature-category-heading";

        const icon = document.createElement("span");
        icon.className = "category-icon material-symbols-outlined";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = category.icon;

        const textWrap = document.createElement("div");
        textWrap.className = "category-heading-text";

        const title = document.createElement("h3");
        title.textContent = category.name;

        const subtitle = document.createElement("p");
        subtitle.textContent = category.description;

        const categoryCount = document.createElement("span");
        categoryCount.className = "category-count";
       
        const count = matches.length;

        categoryCount.textContent =
            `${count} ${count === 1 ? "feature" : "features"}`;


        textWrap.append(title, subtitle);
        heading.append(icon, textWrap, categoryCount);

        const cards = document.createElement("div");
        cards.className = "feature-card-list";

        matches.forEach(feature => {
            cards.appendChild(createFeatureCheckboxCard(feature));
        });

        group.append(heading, cards);
        elements.featureList.appendChild(group);
    });

    elements.noSearchResults.hidden = visibleCount !== 0;
    elements.featureList.hidden = visibleCount === 0;

    elements.clearSearch.hidden = state.search.length === 0;

    updateFeatureCounts(visibleCount);
}

function setFeatureSelected(id, shouldSelect) {
    if (!featureById.has(id)) {
        return;
    }

    // Check whether this feature actually needs to change.
    const wasSelected = state.selected.has(id);

    if (wasSelected === shouldSelect) {
        return;
    }

    // Check the saved state BEFORE changing the selection.
    const wasSaved =
        state.savedSnapshot !== "" &&
        getSnapshot() === state.savedSnapshot;

    // Update the selected features.
    if (shouldSelect) {
        state.selected.add(id);
        state.selectionOrder.push(id);
    } else {
        state.selected.delete(id);

        state.selectionOrder = state.selectionOrder.filter(
            selectedId => selectedId !== id
        );
    }

    // Play the inward animation only when a saved setup
    // becomes unsaved for the first time.
    if (
        wasSaved &&
        getSnapshot() !== state.savedSnapshot
    ) {
        createSaveRipple("inward");
    }

    // Update the existing checkbox instead of rebuilding all cards.
    const cards = elements.featureList.querySelectorAll(
        ".feature-card"
    );

    cards.forEach(card => {
        if (card.dataset.featureId === id) {
            const checkbox = card.querySelector(
                ".feature-checkbox"
            );

            if (checkbox) {
                checkbox.checked = shouldSelect;
            }
        }
    });

    // Update the counts without recreating the feature cards.
    const visibleCount = cards.length;
    updateFeatureCounts(visibleCount);

    // Refresh the selected-features panel.
    renderSelectedFeatures();
}

function checkSavedStateBeforeChange() {
    return (
        state.savedSnapshot !== "" &&
        getSnapshot() === state.savedSnapshot
    );
}

function selectAllFeatures() {
    const wasSaved = checkSavedStateBeforeChange();

    state.selected = new Set(
        allFeatureItems.map(feature => feature.id)
    );

    const priorOrder = state.selectionOrder.filter(
        id => state.selected.has(id)
    );

    const remaining = allFeatureItems
        .map(feature => feature.id)
        .filter(id => !priorOrder.includes(id));

    state.selectionOrder = [...priorOrder, ...remaining];

    if (
        wasSaved &&
        getSnapshot() !== state.savedSnapshot
    ) {
        createSaveRipple("inward");
    }

    renderFeatureCategories();
    renderSelectedFeatures();
    updateSaveStatus();
}

function clearAllFeatures() {
    const wasSaved = checkSavedStateBeforeChange();

    state.selected.clear();
    state.selectionOrder = [];

    if (
        wasSaved &&
        getSnapshot() !== state.savedSnapshot
    ) {
        createSaveRipple("inward");
    }

    renderFeatureCategories();
    renderSelectedFeatures();
    updateSaveStatus();
}

function getSelectedInOrder() {
    let selected = allFeatureItems.filter(
        feature => state.selected.has(feature.id)
    );

    if (state.sort === "alpha") {
        selected.sort((a, b) =>
            a.name.localeCompare(
                b.name,
                undefined,
                { sensitivity: "base" }
            )
        );
    } else if (state.sort === "time") {
        const orderIndex = new Map(
            state.selectionOrder.map((id, index) => [id, index])
        );

        selected.sort(
            (a, b) =>
                (orderIndex.get(a.id) ?? Infinity) -
                (orderIndex.get(b.id) ?? Infinity)
        );
    } else {
        selected.sort((a, b) => a.pageOrder - b.pageOrder);
    }

    return selected;
}


function animateSelectedPanelHeight(updateContent) {
    const contentArea = document.querySelector(
        ".selected-content-area"
    );

    if (!contentArea) {
        updateContent();
        return;
    }

    // Remember the current visible height.
    const startHeight = contentArea.getBoundingClientRect().height;

    // Temporarily disable the previous transition.
    contentArea.style.transition = "none";
    contentArea.style.overflow = "hidden";

    // Temporarily allow the wrapper to use its natural height.
    contentArea.style.height = "auto";

    // Update the selected features.
    updateContent();

    // Measure the actual natural height, including padding.
    const endHeight = contentArea.getBoundingClientRect().height;

    // Restore the original visible height before animating.
    contentArea.style.height = `${startHeight}px`;

    // Register the starting height.
    contentArea.offsetHeight;

    // If the height has not changed, restore normal layout.
    if (Math.abs(endHeight - startHeight) < 1) {
        contentArea.style.height = "auto";
        contentArea.style.overflow = "";
        contentArea.style.transition = "";
        return;
    }

    // Animate the wrapper's height.
    contentArea.style.transition = "height 720ms cubic-bezier(0.16, 1, 0.3, 1)";

    // Register the starting height before transitioning.
    contentArea.offsetHeight;

    // Animate towards the measured natural height.
    contentArea.style.height = `${endHeight}px`;

    // Restore automatic height after the animation.
    contentArea.addEventListener(
        "transitionend",
        function handleContentTransition(event) {
            if (
                event.target !== contentArea ||
                event.propertyName !== "height"
            ) {
                return;
            }

            contentArea.removeEventListener(
                "transitionend",
                handleContentTransition
            );

            contentArea.style.height = "auto";
            contentArea.style.overflow = "";
            contentArea.style.transition = "";
        }
    );
}

function renderSelectedFeatures() {
    const selected = getSelectedInOrder();

    // Start the empty-state exit and selected-feature entrance together.
    if (selected.length > 0 && !elements.emptySelection.hidden && !elements.emptySelection.classList.contains("is-leaving")) {
        if (!state.selectionIntroPending) {
            state.selectionIntroPending = true;

            // Preserve the current visible height.
            const contentArea = document.querySelector(
                ".selected-content-area"
            );

            if (contentArea) {
                contentArea.style.height =
                    `${contentArea.getBoundingClientRect().height}px`;
            }

            // Begin the empty-state blur animation.
            elements.emptySelection.classList.add("is-leaving");

            // Begin the selected-feature entrance animation.
            elements.selectedList.classList.add("is-entering");

            // Hide the empty state after its exit animation.
            selectionIntroTimer = setTimeout(() => {
                state.selectionIntroPending = false;
                selectionIntroTimer = null;

                if (state.selected.size === 0) {
                    elements.emptySelection.classList.remove("is-leaving");
                    return;
                }

                elements.emptySelection.hidden = true;
                elements.emptySelection.classList.remove("is-leaving");

            }, 430);

            // Render immediately instead of waiting for the timer.
            renderSelectedFeatures();

            // Remove the entrance class after the animation.
            setTimeout(() => {
                elements.selectedList.classList.remove("is-entering");
            }, 800);
        }

        updateSaveStatus();
        return;
    }

    // Cancel a pending entrance if all selections are cleared.
    if (selected.length === 0) {
        if (selectionIntroTimer !== null) {
            clearTimeout(selectionIntroTimer);
            selectionIntroTimer = null;
        }

        state.selectionIntroPending = false;
    }

    animateSelectedPanelHeight(() => {
        elements.selectedList.replaceChildren();

        if (selected.length > 0) {
            // Show the selected feature list.
            elements.selectedList.hidden = false;

            // Keep category headings and preserve chosen order
            // within categories.
            featureCategories.forEach(category => {
                const categoryFeatures = selected.filter(
                    feature => feature.category === category.name
                );

                if (categoryFeatures.length === 0) {
                    return;
                }

                const group = document.createElement("section");
                group.className = "selected-feature-category";

                const heading = document.createElement("h3");
                heading.textContent = category.name;

                const count = document.createElement("span");
                count.className = "selected-category-count";
                count.textContent = String(categoryFeatures.length);

                const headingRow = document.createElement("div");
                headingRow.className = "selected-category-heading";
                headingRow.append(heading, count);

                const list = document.createElement("ul");

                categoryFeatures.forEach(feature => {
                    const item = document.createElement("li");

                    const name = document.createElement("span");
                    name.className = "selected-feature-title";
                    name.textContent = feature.name;

                    const remove = document.createElement("button");
                    remove.type = "button";
                    remove.className = "remove-feature";
                    remove.textContent = "×";

                    remove.setAttribute(
                        "aria-label",
                        "Remove " + feature.name
                    );

                    remove.title = "Remove " + feature.name;

                    remove.addEventListener("click", () => {
                        setFeatureSelected(feature.id, false);
                    });

                    item.append(name, remove);
                    list.appendChild(item);
                });

                group.append(headingRow, list);
                elements.selectedList.appendChild(group);
            });
        } else {
            // Show the empty state.
            elements.selectedList.hidden = true;
            elements.emptySelection.hidden = false;

            // Restore the empty-state appearance.
            requestAnimationFrame(() => {
                elements.emptySelection.classList.remove("is-leaving");
            });
        }
    });

    updateSaveStatus();
}

function saveSelections() {
    const payload = {
        version: 1,
        selected: allFeatureItems
            .filter(feature => state.selected.has(feature.id))
            .map(feature => feature.id),
        selectionOrder: state.selectionOrder.filter(
            id => state.selected.has(id)
        ),
        sort: state.sort,
        savedAt: new Date().toISOString()
    };

    const succeeded = safeStorageSet(
        STORAGE_KEY,
        JSON.stringify(payload)
    );

    if (succeeded) {
        state.savedSnapshot = getSnapshot();
        updateSaveStatus();

        // Play the success animation.
        elements.save.classList.remove("save-success");
        void elements.save.offsetWidth;
        elements.save.classList.add("save-success");

    } else {
        showStorageMessage(
            "Could not save selections. Check your browser storage settings and try again.",
            "error"
        );
    }
}

function restoreSelections() {
    const raw = safeStorageGet(STORAGE_KEY);

    if (!raw) {
        if (!state.storageAvailable) {
            showStorageMessage(
                "Browser storage is unavailable. You can still use the dashboard, but saving may not work.",
                "error"
            );
        }

        return;
    }

    try {
        const saved = JSON.parse(raw);

        if (
            !saved ||
            saved.version !== 1 ||
            !Array.isArray(saved.selected)
        ) {
            throw new Error("Saved selection format is not supported.");
        }

        const validSelected = saved.selected.filter(
            id => typeof id === "string" && featureById.has(id)
        );

        state.selected = new Set(validSelected);

        const storedOrder = Array.isArray(saved.selectionOrder)
            ? saved.selectionOrder
            : [];

        const validOrder = storedOrder.filter(
            id => state.selected.has(id)
        );

        const missingFromOrder = validSelected.filter(
            id => !validOrder.includes(id)
        );

        state.selectionOrder = [
            ...new Set([...validOrder, ...missingFromOrder])
        ];

        if (["page", "alpha", "time"].includes(saved.sort)) {
            state.sort = saved.sort;
            elements.sort.value = saved.sort;
        }

        state.savedSnapshot = getSnapshot();
    } catch (error) {
        state.selected.clear();
        state.selectionOrder = [];
        state.savedSnapshot = "";

        showStorageMessage(
            "Saved data could not be read, so the dashboard started with an empty selection.",
            "error"
        );
    }
}

function applyTheme(theme, persist) {
    const nextTheme = theme === "light" ? "light" : "dark";

    document.documentElement.dataset.theme = nextTheme;

    const isDark = nextTheme === "dark";
        
    elements.themeIcon.textContent = isDark
        ? "light_mode"
        : "dark_mode";

    elements.themeLabel.textContent = isDark
        ? "Light mode"
        : "Dark mode";

    elements.themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    if (persist) {
        safeStorageSet(THEME_KEY, nextTheme);
    }
}

function initialiseTheme() {
    const savedTheme = safeStorageGet(THEME_KEY);

    if (savedTheme === "light" || savedTheme === "dark") {
        applyTheme(savedTheme, false);
        return;
    }

    let prefersLight = false;

    try {
        prefersLight = Boolean(
            window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: light)").matches
        );
    } catch (error) {
        // Use dark mode if the system preference cannot be read.
    }

    applyTheme(prefersLight ? "light" : "dark", false);
}

function attachEventListeners() {
    // Live search and suggestions.
    elements.search.addEventListener("input", () => {
        state.search = elements.search.value;

        renderFeatureCategories();
        renderFeatureSearchSuggestions();
    });

    elements.search.addEventListener(
        "focus",
        renderFeatureSearchSuggestions
    );

    // Keyboard controls for the search field.
    elements.search.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();
            applySearch();
        } else if (event.key === "Escape") {
            hideSearchSuggestions();
        } else if (
            event.key === "ArrowDown" &&
            !elements.searchSuggestions.hidden
        ) {
            const firstSuggestion =
                elements.searchSuggestions.querySelector(
                    ".search-suggestion"
                );

            if (firstSuggestion) {
                event.preventDefault();
                firstSuggestion.focus();
            }
        }
    });

    // Keyboard navigation inside the suggestions dropdown.
    elements.searchSuggestions.addEventListener("keydown", event => {
        const buttons = Array.from(
            elements.searchSuggestions.querySelectorAll(
                ".search-suggestion"
            )
        );

        const currentIndex = buttons.indexOf(document.activeElement);

        if (
            event.key === "ArrowDown" &&
            currentIndex < buttons.length - 1
        ) {
            event.preventDefault();
            buttons[currentIndex + 1].focus();
        } else if (event.key === "ArrowUp") {
            event.preventDefault();

            if (currentIndex <= 0) {
                elements.search.focus();
            } else {
                buttons[currentIndex - 1].focus();
            }
        } else if (event.key === "Escape") {
            hideSearchSuggestions();
            elements.search.focus();
        } else if (
            event.key === "Enter" &&
            document.activeElement.classList.contains("search-suggestion")
        ) {
            event.preventDefault();
            document.activeElement.click();
        }
    });

    // Search button.
    elements.searchSubmit.addEventListener("click", applySearch);

    // Close suggestions when clicking outside the search area.
    document.addEventListener("click", event => {
        if (!event.target.closest(".search-wrap")) {
            hideSearchSuggestions();
        }
    });

    // Clear the current search.
    elements.clearSearch.addEventListener("click", () => {
        elements.search.value = "";
        state.search = "";

        renderFeatureCategories();
        renderFeatureSearchSuggestions();

        elements.search.focus();
    });

    // Select all or clear all features.
    elements.selectAll.addEventListener("change", () => {
        if (elements.selectAll.checked) {
            selectAllFeatures();
        } else {
            clearAllFeatures();
        }
    });

    elements.clearAll.addEventListener("click", () => {
        // Restart the animation, even on consecutive clicks.
        elements.clearAll.classList.remove("is-activating");
        void elements.clearAll.offsetWidth;
        elements.clearAll.classList.add("is-activating");

        clearAllFeatures();
    });

    elements.clearAll.addEventListener("animationend", event => {
        if (event.animationName === "clear-all-press") {
            elements.clearAll.classList.remove("is-activating");
        }
    });

    // Change the ordering of selected features.
    elements.sort.addEventListener("change", () => {
        state.sort = ["page", "alpha", "time"].includes(
            elements.sort.value
        )
            ? elements.sort.value
            : "page";

        renderSelectedFeatures();
        updateSaveStatus();
    });

    // Make the `add_2` icon clickable
    const addFeatureShortcut =
        document.getElementById("browse-features-button");

    if (addFeatureShortcut) {
        addFeatureShortcut.addEventListener("click", () => {
            const featuresSection =
                document.querySelector(".feature-library");

            if (featuresSection) {
                featuresSection.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    }

    // Add a ripple when the Save button is clicked.
    elements.save.addEventListener("pointerdown", event => {
        if (event.button !== 0) {
            return;
        }

        const isSaved =
            state.savedSnapshot !== "" &&
            getSnapshot() === state.savedSnapshot;

        createSaveRipple(
            isSaved ? "subtle" : "strong",
            event
        );
    });

    elements.save.addEventListener("click", saveSelections);

    elements.save.addEventListener("animationend", event => {
        if (event.animationName === "save-success-pulse") {
            elements.save.classList.remove("save-success");
        }
    });

    // Toggle between dark and light themes.
    elements.themeToggle.addEventListener("click", () => {
        const current = document.documentElement.dataset.theme;

        applyTheme(
            current === "dark" ? "light" : "dark",
            true
        );
    });
}

function initialise() {
    elements.totalFeatureCount.textContent = String(totalFeatures);

    // Update the theme button immediately.
    initialiseTheme();

    restoreSelections();
    loadSearchHistory();
    attachEventListeners();

    renderFeatureCategories();
    renderSelectedFeatures();
    updateSaveStatus();
}

initialise();
