// ================== Работа с API Flask ==================
async function api(path, options = {}) {
    const response = await fetch(path, {
        headers: {
            "Content-Type": "application/json"
        },
        ...options
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
        const message = data.error || data.message || `HTTP ${response.status}`;
        throw new Error(message);
    }
    return data;
}

// ================== Глобальные переменные ==================
let stackElement;
let valueInput;
let pushBtn;
let popBtn;
let peekBtn;
let clearBtn;
let stackSizeElement;
let topElement;
let stackStateElement;
let logContainer;

// ================== Операции стека ==================
async function pushValue() {
    const value = valueInput.value.trim();
    if (!value) {
        addLogEntry("Ошибка: введите значение перед добавлением", "error");
        return;
    }

    try {
        await api("/push", {
            method: "POST",
            body: JSON.stringify({ value })
        });

        valueInput.value = "";
        valueInput.focus();

        await updateStackFromServer();
        addLogEntry(`PUSH: добавлен элемент "${value}"`, "info");
    } catch (err) {
        addLogEntry(`Ошибка PUSH: ${err.message}`, "error");
    }
}

async function popValue() {
    try {
        const data = await api("/pop", { method: "POST" });

        await updateStackFromServer();
        addLogEntry(`POP: удалён элемент "${data.value}"`, "info");
    } catch (err) {
        addLogEntry(`POP: ${err.message}`, "error");
    }
}

async function peekValue() {
    try {
        const data = await api("/peek");

        if (data.value === null || data.value === undefined) {
            addLogEntry("PEEK: стек пуст!", "error");
            return;
        }

        addLogEntry(`PEEK: верхний элемент "${data.value}"`, "info");

        // Подсветка верхнего блока
        const items = stackElement.querySelectorAll(".stack-element-vis");
        if (items.length > 0) {
            const topItem = items[items.length - 1];
            const oldBg = topItem.style.backgroundColor;
            const oldColor = topItem.style.color;

            topItem.style.backgroundColor = "var(--accent)";
            topItem.style.color = "var(--primary-dark)";

            setTimeout(() => {
                topItem.style.backgroundColor = oldBg;
                topItem.style.color = oldColor;
            }, 800);
        }
    } catch (err) {
        addLogEntry(`PEEK: ${err.message}`, "error");
    }
}

async function clearStack() {
    try {
        await api("/clear", { method: "POST" });
        await updateStackFromServer();
        addLogEntry("Очистка стека", "info");
    } catch (err) {
        addLogEntry(`Ошибка очистки: ${err.message}`, "error");
    }
}

// ================== Визуализация стека ==================
async function updateStackFromServer() {
    const data = await api("/state");
    const items = data.items || [];

    renderStack(items);
    updateStackInfo(data);
}

function renderStack(items) {
    stackElement.innerHTML = "";

    items.forEach(item => {
        const el = document.createElement("div");
        el.className = "stack-element-vis";
        el.textContent = item;
        stackElement.appendChild(el);
    });
}

function updateStackInfo(data) {
    const size = data.size ?? 0;
    const top = data.top ?? null;

    stackSizeElement.textContent = size;
    topElement.textContent = top !== null && top !== undefined ? top : "-";
    stackStateElement.textContent = size === 0 ? "Пустой" : `Заполнен (${size})`;

    if (size === 0) {
        stackStateElement.style.color = "var(--error)";
    } else if (size < 5) {
        stackStateElement.style.color = "var(--success)";
    } else {
        stackStateElement.style.color = "var(--warning)";
    }
}

// ================== Лог операций ==================
function addLogEntry(message, type = "info") {
    const entry = document.createElement("div");
    entry.className = `log-entry ${type}`;

    const timestamp = new Date().toLocaleTimeString();
    entry.textContent = `[${timestamp}] ${message}`;

    logContainer.prepend(entry);

    // Ограничим длину журнала
    if (logContainer.children.length > 20) {
        logContainer.removeChild(logContainer.lastChild);
    }
}

// ================== Вкладки (табы) ==================
function initTabs() {
    const tabHeaders = document.querySelectorAll(".tab-header");
    const tabContents = document.querySelectorAll(".tab-content");

    if (!tabHeaders.length) return;

    tabHeaders.forEach(header => {
        header.addEventListener("click", () => {
            const tabId = header.dataset.tab;

            // снять active у всех
            tabHeaders.forEach(h => h.classList.remove("active"));
            tabContents.forEach(c => c.classList.remove("active"));

            // поставить active выбранным
            header.classList.add("active");
            const content = document.getElementById(tabId);
            if (content) {
                content.classList.add("active");
            }
        });
    });
}

// ================== Инициализация страницы ==================
document.addEventListener("DOMContentLoaded", async () => {
    // Находим элементы
    stackElement      = document.getElementById("stack");
    valueInput        = document.getElementById("valueInput");
    pushBtn           = document.getElementById("pushBtn");
    popBtn            = document.getElementById("popBtn");
    peekBtn           = document.getElementById("peekBtn");
    clearBtn          = document.getElementById("clearBtn");
    stackSizeElement  = document.getElementById("stackSize");
    topElement        = document.getElementById("topElement");
    stackStateElement = document.getElementById("stackState");
    logContainer      = document.getElementById("logContainer");

    // Кнопки
    if (pushBtn)  pushBtn.addEventListener("click", pushValue);
    if (popBtn)   popBtn.addEventListener("click", popValue);
    if (peekBtn)  peekBtn.addEventListener("click", peekValue);
    if (clearBtn) clearBtn.addEventListener("click", clearStack);

    // Enter в поле ввода = PUSH
    if (valueInput) {
        valueInput.addEventListener("keypress", e => {
            if (e.key === "Enter") {
                pushValue();
            }
        });
    }

    // Вкладки
    initTabs();

    // Плавная прокрутка по навигации
    document.querySelectorAll("nav a, .hero-buttons a").forEach(anchor => {
        anchor.addEventListener("click", function (e) {
            e.preventDefault();
            const targetId = this.getAttribute("href");
            const targetElement = document.querySelector(targetId);

            if (targetElement) {
                window.scrollTo({
                    top: targetElement.offsetTop - 80,
                    behavior: "smooth"
                });
            }
        });
    });

    // Первоначальная загрузка состояния стека
    try {
        await updateStackFromServer();
    } catch (err) {
        addLogEntry(`Ошибка загрузки стека: ${err.message}`, "error");
    }
});
