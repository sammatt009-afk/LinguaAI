
const sourceText = document.getElementById("sourceText");
const translatedText = document.getElementById("translatedText");

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");

const translateButton = document.getElementById("translateButton");
const errorMessage = document.getElementById("errorMessage");
const resultStatus = document.getElementById("resultStatus");

const characterCount = document.getElementById("characterCount");
const historyList = document.getElementById("historyList");

const HISTORY_KEY = "linguaAI_history";

let history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
let currentTranslation = "";

const languageNames = {
    en: "English",
    fr: "French",
    es: "Spanish",
    de: "German",
    pt: "Portuguese",
    ar: "Arabic",
    zh: "Chinese",
    ja: "Japanese",
    ko: "Korean",
    hi: "Hindi",
    yo: "Yoruba",
    ig: "Igbo",
    ha: "Hausa",
    sw: "Swahili",
    ru: "Russian",
    it: "Italian",
    nl: "Dutch",
    tr: "Turkish",
    bn: "Bengali",
    zu: "Zulu"
};

const speechCodes = {
    en: "en-US",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    pt: "pt-PT",
    ar: "ar-SA",
    zh: "zh-CN",
    ja: "ja-JP",
    ko: "ko-KR",
    hi: "hi-IN",
    yo: "yo-NG",
    ig: "ig-NG",
    ha: "ha-NG",
    sw: "sw-KE",
    ru: "ru-RU",
    it: "it-IT",
    nl: "nl-NL",
    tr: "tr-TR",
    bn: "bn-BD",
    zu: "zu-ZA"
};

function showError(message) {
    errorMessage.textContent = message;
}

// CHARACTER COUNTER

sourceText.addEventListener("input", () => {
    characterCount.textContent =
        `${sourceText.value.length} / 4000`;
});

// TRANSLATION

translateButton.addEventListener("click", async () => {
    const text = sourceText.value.trim();
    const from = sourceLanguage.value;
    const to = targetLanguage.value;

    showError("");

    if (!text) {
        showError("Please enter text to translate.");
        return;
    }

    if (from === to) {
        showError("Please select two different languages.");
        return;
    }

    translateButton.disabled = true;
    translateButton.textContent = "Translating...";

    translatedText.textContent = "Please wait...";
    resultStatus.textContent = "Connecting to translation service";

    try {
        const url =
            "https://api.mymemory.translated.net/get?q=" +
            encodeURIComponent(text) +
            "&langpair=" + encodeURIComponent(from + "|" + to);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Translation service is unavailable.");
        }

        const data = await response.json();

        if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
            throw new Error(
                data.responseDetails || "Translation could not be completed."
            );
        }

        currentTranslation = data.responseData.translatedText;

        translatedText.textContent = currentTranslation;
        resultStatus.textContent = "Translation complete";

        saveTranslation({
            original: text,
            translation: currentTranslation,
            from: from,
            to: to,
            date: new Date().toISOString()
        });

    } catch (error) {
        translatedText.textContent = "Translation unavailable.";
        resultStatus.textContent = "Translation failed";

        showError(
            error.message + " Check your internet connection and try again."
        );
    } finally {
        translateButton.disabled = false;
        translateButton.textContent = "✦ Translate now";
    }
});

// SWAP LANGUAGES

document.getElementById("swapLanguages").addEventListener("click", () => {
    const oldSource = sourceLanguage.value;

    sourceLanguage.value = targetLanguage.value;
    targetLanguage.value = oldSource;

    if (currentTranslation) {
        sourceText.value = currentTranslation;
        translatedText.innerHTML =
            '<span class="placeholder">Ready for a new translation...</span>';

        currentTranslation = "";
        resultStatus.textContent = "Languages swapped";

        characterCount.textContent =
            `${sourceText.value.length} / 4000`;
    }
});

// CLEAR SOURCE

document.getElementById("clearSource").addEventListener("click", () => {
    sourceText.value = "";
    characterCount.textContent = "0 / 4000";
});

// CLEAR ALL

document.getElementById("clearAll").addEventListener("click", () => {
    sourceText.value = "";

    translatedText.innerHTML =
        '<span class="placeholder">Your translation will appear here...</span>';

    currentTranslation = "";

    characterCount.textContent = "0 / 4000";
    resultStatus.textContent = "Waiting for translation";

    showError("");
});

// COPY TRANSLATION

document.getElementById("copyResult").addEventListener("click", async () => {
    if (!currentTranslation) {
        showError("There is no translation to copy.");
        return;
    }

    try {
        await navigator.clipboard.writeText(currentTranslation);
        resultStatus.textContent = "Copied successfully!";
    } catch {
        showError("Could not copy the translation.");
    }
});

// TEXT TO SPEECH

function speakText(text, language) {
    if (!text.trim()) {
        showError("There is no text to read.");
        return;
    }

    if (!("speechSynthesis" in window)) {
        showError("Your browser does not support text-to-speech.");
        return;
    }

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = speechCodes[language] || "en-US";
    speech.rate = 0.9;

    speechSynthesis.speak(speech);
}

document.getElementById("speakSource").addEventListener("click", () => {
    speakText(sourceText.value, sourceLanguage.value);
});

document.getElementById("speakResult").addEventListener("click", () => {
    speakText(currentTranslation, targetLanguage.value);
});

// SAVE HISTORY

function saveTranslation(item) {
    history.unshift(item);
    history = history.slice(0, 20);

    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));

    displayHistory();
}

// DISPLAY HISTORY

function displayHistory() {
    historyList.innerHTML = "";

    if (history.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                Your recent translations will appear here.
            </div>
        `;
        return;
    }

    history.forEach(item => {
        const card = document.createElement("div");
        card.className = "history-item";

        const content = document.createElement("div");
        content.className = "history-content";

        const languages = document.createElement("div");
        languages.className = "history-languages";
        languages.textContent =
            `${languageNames[item.from]} → ${languageNames[item.to]}`;

        const original = document.createElement("p");
        original.className = "history-text";
        original.textContent = item.original;

        const date = document.createElement("div");
        date.className = "history-date";
        date.textContent = new Date(item.date).toLocaleString();

        const button = document.createElement("button");
        button.className = "history-use";
        button.textContent = "View translation";

        button.addEventListener("click", () => {
            sourceText.value = item.original;
            sourceLanguage.value = item.from;
            targetLanguage.value = item.to;

            currentTranslation = item.translation;
            translatedText.textContent = item.translation;

            characterCount.textContent =
                `${item.original.length} / 4000`;

            resultStatus.textContent = "Loaded from history";

            document.getElementById("translator").scrollIntoView({
                behavior: "smooth"
            });
        });

        content.append(languages, original, date);
        card.append(content, button);

        historyList.appendChild(card);
    });
}

// CLEAR HISTORY

document.getElementById("clearHistory").addEventListener("click", () => {
    if (!history.length) return;

    if (confirm("Delete all translation history?")) {
        history = [];
        localStorage.removeItem(HISTORY_KEY);
        displayHistory();
    }
});

// START APPLICATION

displayHistory();
