
// Získání HTML elementů
const $ = id => document.getElementById(id);

const STORAGE_KEY = "losovaniStudentuV1";

let isDrawing = false;
let audioContext = null;

// Výchozí data s fiktivními studenty
const defaultData = {
    activeClass: "demo",
    classes: {
        demo: {
            name: "Ukázková třída",
            students: [
                { id: "1", name: "Jan Novák" },
                { id: "2", name: "Petr Svoboda" },
                { id: "3", name: "Anna Dvořáková" },
                { id: "4", name: "Tomáš Černý" },
                { id: "5", name: "Lucie Veselá" }
            ],
            history: []
        }
    },
    settings: {
        excludeDrawn: true,
        sound: false,
        questions: false,
        questionCount: 25,
        duration: 3,
        theme: "dark"
    }
};

// Načtení uložených dat
function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            return JSON.parse(saved);
        }
    } catch (error) {
        console.error("Chyba při načítání dat:", error);
    }

    return JSON.parse(JSON.stringify(defaultData));
}

let data = loadData();

// Automatické ukládání dat
function saveData() {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(data)
        );
    } catch (error) {
        console.error("Chyba při ukládání:", error);
        alert("Data se nepodařilo uložit.");
    }
}

// Vytvoření unikátního identifikátoru
function createId() {
    return Date.now().toString(36)
        + Math.random().toString(36).slice(2);
}

// Získání aktuální třídy
function getClass() {
    return data.classes[data.activeClass];
}

// Získání dostupných studentů
function getAvailableStudents() {
    const currentClass = getClass();

    if (!data.settings.excludeDrawn) {
        return currentClass.students;
    }

    const drawnIds = new Set(
        currentClass.history.map(item => item.studentId)
    );

    return currentClass.students.filter(
        student => !drawnIds.has(student.id)
    );
}

// Aktualizace celé aplikace
function render() {
    renderClasses();
    renderStudents();
    renderHistory();
    renderSettings();

    $("remainingCount").textContent =
        "Zbývá " + getAvailableStudents().length + " studentů";

    $("drawButton").disabled =
        isDrawing || getAvailableStudents().length === 0;
}

// Zobrazení tříd
function renderClasses() {
    const select = $("classSelect");

    select.replaceChildren();

    Object.entries(data.classes).forEach(([id, item]) => {
        const option = document.createElement("option");

        option.value = id;
        option.textContent = item.name;

        select.appendChild(option);
    });

    select.value = data.activeClass;
}

// Přidání nové třídy
function addClass() {
    if (isDrawing) return;

    const name = $("className").value.trim();

    if (!name) {
        alert("Zadej název třídy.");
        return;
    }

    const exists = Object.values(data.classes).some(
        item => item.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("Třída s tímto názvem již existuje.");
        return;
    }

    const id = createId();

    data.classes[id] = {
        name: name,
        students: [],
        history: []
    };

    data.activeClass = id;

    $("className").value = "";

    clearResult();
    saveData();
    render();
}

// Odstranění třídy
function deleteClass() {
    if (isDrawing) return;

    if (Object.keys(data.classes).length <= 1) {
        alert("Musí zůstat alespoň jedna třída.");
        return;
    }

    if (!confirm("Opravdu chceš odstranit celou třídu?")) {
        return;
    }

    delete data.classes[data.activeClass];

    data.activeClass = Object.keys(data.classes)[0];

    clearResult();
    saveData();
    render();
}

// Přepínání tříd
$("classSelect").addEventListener("change", event => {
    if (isDrawing) return;

    data.activeClass = event.target.value;

    clearResult();
    saveData();
    render();
});

// Přidání studenta
function addStudent(name) {
    if (isDrawing) return false;

    name = name.trim();

    if (!name) return false;

    const students = getClass().students;

    const exists = students.some(
        student => student.name.toLowerCase()
            === name.toLowerCase()
    );

    if (exists) return false;

    students.push({
        id: createId(),
        name: name
    });

    return true;
}

// Přidání jednoho studenta
function addSingleStudent() {
    if (isDrawing) return;

    const name = $("studentName").value;

    if (!addStudent(name)) {
        alert("Zadej platné jméno, které ještě není v seznamu.");
        return;
    }

    $("studentName").value = "";

    saveData();
    render();
}

// Přidání celého seznamu studentů
function addBulkStudents() {
    if (isDrawing) return;

    const names = $("bulkStudents").value
        .split(/\r?\n|;/)
        .map(name => name.trim())
        .filter(Boolean);

    let added = 0;

    names.forEach(name => {
        if (addStudent(name)) {
            added++;
        }
    });

    $("bulkStudents").value = "";

    saveData();
    render();

    if (added === 0) {
        alert("Nebyl přidán žádný nový student.");
    }
}

// Odstranění studenta
function removeStudent(id) {
    if (isDrawing) return;

    const currentClass = getClass();

    currentClass.students = currentClass.students.filter(
        student => student.id !== id
    );

    clearResult();
    saveData();
    render();
}

// Zobrazení seznamu studentů
function renderStudents() {
    const list = $("studentList");
    const students = getClass().students;

    const drawnIds = new Set(
        getClass().history.map(item => item.studentId)
    );

    list.replaceChildren();

    $("studentCount").textContent = students.length;

    students.forEach(student => {
        const li = document.createElement("li");
        const name = document.createElement("span");
        const button = document.createElement("button");

        name.textContent = student.name;

        if (
            data.settings.excludeDrawn &&
            drawnIds.has(student.id)
        ) {
            li.classList.add("drawn");
            name.textContent = "✓ " + student.name;
        }

        button.textContent = "×";
        button.title = "Odstranit studenta";
        button.disabled = isDrawing;

        button.addEventListener("click", () => {
            removeStudent(student.id);
        });

        li.append(name, button);
        list.appendChild(li);
    });

    if (students.length === 0) {
        const message = document.createElement("li");
        message.textContent = "Zatím zde nejsou žádní studenti.";
        list.appendChild(message);
    }
}

// Jednoduché zpracování CSV včetně uvozovek
function parseCSV(text, delimiter) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    text = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < text.length; i++) {
        const char = text[i];

        if (char === '"') {
            if (quoted && text[i + 1] === '"') {
                field += '"';
                i++;
            } else {
                quoted = !quoted;
            }
        } else if (char === delimiter && !quoted) {
            row.push(field.trim());
            field = "";
        } else if (char === "\n" && !quoted) {
            row.push(field.trim());
            rows.push(row);
            row = [];
            field = "";
        } else if (char !== "\r") {
            field += char;
        }
    }

    row.push(field.trim());
    rows.push(row);

    return rows.filter(item => item.some(Boolean));
}

// Import studentů z CSV
$("csvInput").addEventListener("change", async event => {
    if (isDrawing) return;

    const file = event.target.files[0];

    if (!file) return;

    const targetClass = data.activeClass;

    try {
        const text = await file.text();

        if (isDrawing || data.activeClass !== targetClass) {
            alert("Import byl přerušen. Zkus to znovu.");
            return;
        }

        const firstLine = text.split(/\r?\n/)[0];

        const delimiter = firstLine.includes(";")
            ? ";"
            : ",";

        const rows = parseCSV(text, delimiter);

        let added = 0;

        rows.forEach((columns, index) => {
            const name = columns.filter(Boolean).join(" ");

            const headers = [
                "jméno",
                "jmeno",
                "student",
                "name",
                "jméno příjmení",
                "příjmení jméno",
                "jméno a příjmení",
                "first name last name"
            ];

            if (
                index === 0 &&
                headers.includes(name.toLowerCase())
            ) {
                return;
            }

            if (addStudent(name)) {
                added++;
            }
        });

        saveData();
        render();

        alert("Importováno studentů: " + added);

    } catch (error) {
        alert("CSV soubor se nepodařilo načíst.");
    } finally {
        event.target.value = "";
    }
});

// Náhodný výběr položky z pole
function randomItem(array) {
    const index = Math.floor(
        Math.random() * array.length
    );

    return array[index];
}

// Zvukové efekty
function playSound(frequency = 600, duration = 0.1) {
    if (!data.settings.sound) return;

    try {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContext) {
            audioContext = new AudioContextClass();
        }

        if (audioContext.state === "suspended") {
            audioContext.resume().catch(() => {});
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(
            0.07,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
        console.error("Zvuk není dostupný.");
    }
}

// Zablokování ovládacích prvků během losování
function lockControls(locked) {
    const controls = document.querySelectorAll(
        "main button, main input, main select, main textarea"
    );

    controls.forEach(control => {
        control.disabled = locked;
    });
}

// Hlavní funkce losování
function drawStudent() {
    if (isDrawing) return;

    const available = getAvailableStudents();

    if (available.length === 0) {
        alert("Nejsou dostupní žádní studenti.");
        return;
    }

    isDrawing = true;

    lockControls(true);

    const result = $("result");
    const duration = data.settings.duration * 1000;

    // Výherce je náhodně vybrán před animací
    const winner = randomItem(available);

    const question = data.settings.questions
        ? Math.floor(
            Math.random() * data.settings.questionCount
        ) + 1
        : null;

    result.classList.remove("winner");
    result.classList.add("rolling");

    $("questionResult").textContent = "";
    $("drawButton").textContent = "Probíhá losování...";

    playSound(350, 0.08);

    // Animace střídání jmen
    const animation = setInterval(() => {
        result.textContent = randomItem(available).name;
        playSound(350, 0.05);
    }, 100);

    // Ukončení animace a zobrazení výsledku
    setTimeout(() => {
        clearInterval(animation);

        result.classList.remove("rolling");
        result.classList.add("winner");

        result.textContent = winner.name;

        if (question !== null) {
            $("questionResult").textContent =
                "Maturitní otázka č. " + question;
        }

        // Uložení výsledku do historie
        getClass().history.push({
            studentId: winner.id,
            name: winner.name,
            question: question,
            time: new Date().toISOString()
        });

        playSound(800, 0.4);

        isDrawing = false;

        lockControls(false);

        $("drawButton").textContent = "Vylosovat studenta";

        saveData();
        render();

    }, duration);
}

// Zobrazení historie
function renderHistory() {
    const list = $("historyList");
    const history = getClass().history;

    list.replaceChildren();

    [...history].reverse().forEach((item, index) => {
        const li = document.createElement("li");
        const content = document.createElement("div");
        const number = document.createElement("span");
        const name = document.createElement("span");
        const time = document.createElement("span");

        number.className = "history-number";
        number.textContent = "#" + (history.length - index);

        name.className = "history-name";
        name.textContent = item.name;

        time.className = "history-time";
        time.textContent = new Date(item.time)
            .toLocaleString("cs-CZ");

        content.append(number, name);

        if (item.question !== null) {
            const question = document.createElement("div");

            question.className = "muted";
            question.textContent =
                "Otázka č. " + item.question;

            content.appendChild(question);
        }

        content.appendChild(time);

        li.appendChild(content);
        list.appendChild(li);
    });

    if (history.length === 0) {
        const message = document.createElement("li");

        message.textContent = "Zatím nikdo nebyl vylosován.";

        list.appendChild(message);
    }
}

// Vymazání zobrazeného výsledku
function clearResult() {
    $("result").textContent = "Připraveno k losování";
    $("result").classList.remove("winner", "rolling");
    $("questionResult").textContent = "";
}

// Resetování losování
function resetDrawing() {
    if (isDrawing) return;

    if (!confirm("Opravdu chceš vymazat historii losování?")) {
        return;
    }

    getClass().history = [];

    clearResult();
    saveData();
    render();
}

// Nastavení aplikace
function renderSettings() {
    const settings = data.settings;

    $("excludeDrawn").checked = settings.excludeDrawn;
    $("soundEnabled").checked = settings.sound;
    $("questionEnabled").checked = settings.questions;
    $("questionCount").value = settings.questionCount;
    $("animationDuration").value = settings.duration;

    $("questionCount").disabled =
        isDrawing || !settings.questions;

    $("durationValue").textContent =
        settings.duration + " s";

    document.body.classList.toggle(
        "light",
        settings.theme === "light"
    );

    $("themeButton").textContent =
        settings.theme === "dark"
            ? "☀ Světlý režim"
            : "☾ Tmavý režim";
}

// Vyřazování vylosovaných studentů
$("excludeDrawn").addEventListener("change", event => {
    data.settings.excludeDrawn = event.target.checked;
    saveData();
    render();
});

// Zapnutí a vypnutí zvuku
$("soundEnabled").addEventListener("change", event => {
    data.settings.sound = event.target.checked;

    if (data.settings.sound) {
        playSound(600, 0.15);
    }

    saveData();
});

// Losování maturitních otázek
$("questionEnabled").addEventListener("change", event => {
    data.settings.questions = event.target.checked;

    saveData();
    renderSettings();
});

// Nastavení počtu otázek
$("questionCount").addEventListener("change", event => {
    let count = Math.floor(Number(event.target.value));

    if (!Number.isFinite(count)) {
        count = 25;
    }

    count = Math.max(1, Math.min(200, count));

    data.settings.questionCount = count;

    saveData();
    renderSettings();
});

// Nastavení délky animace
$("animationDuration").addEventListener("input", event => {
    data.settings.duration = Number(event.target.value);

    $("durationValue").textContent =
        data.settings.duration + " s";

    saveData();
});

// Přepínání světlého a tmavého režimu
$("themeButton").addEventListener("click", () => {
    data.settings.theme =
        data.settings.theme === "dark" ? "light" : "dark";

    saveData();
    renderSettings();
});

// Režim celé obrazovky
$("fullscreenButton").addEventListener("click", async () => {
    try {
        if (!document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch (error) {
        alert("Režim celé obrazovky není dostupný.");
    }
});

document.addEventListener("fullscreenchange", () => {
    $("fullscreenButton").textContent =
        document.fullscreenElement
            ? "⛶ Ukončit celou obrazovku"
            : "⛶ Celá obrazovka";
});

// Propojení tlačítek s funkcemi
$("addClass").addEventListener("click", addClass);
$("deleteClass").addEventListener("click", deleteClass);
$("addStudent").addEventListener("click", addSingleStudent);
$("addBulk").addEventListener("click", addBulkStudents);
$("drawButton").addEventListener("click", drawStudent);
$("resetButton").addEventListener("click", resetDrawing);

// Potvrzení pomocí klávesy Enter
$("studentName").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addSingleStudent();
    }
});

$("className").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addClass();
    }
});

// První spuštění aplikace
render();
