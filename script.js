// Ссылка на CSV опубликованного листа Processed_Stats
const DATA_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQKbC7zjvgN8K01XZEsR-nx-5FsLJ4xbO5n9KHUmtn1drZFQvnK-6r6Y_f53BhfkR9v1EseUjrfe9F9/pub?gid=343143113&single=true&output=csv";

let charts = {};

// Настройки графиков
const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#888', font: { size: 10 } } },
        x: { grid: { display: false }, ticks: { color: '#888', font: { size: 10 } } }
    }
};

// Парсинг CSV
function parseCSV(text) {
    const delimiter = text.includes(';') ? ';' : ',';
    return text.trim().split('\n').map(row => row.split(delimiter));
}

// Главная функция обновления
async function updateDashboard() {
    try {
        const timestamp = Date.now();
        const res = await fetch(`${DATA_URL}&t=${timestamp}`);
        const rows = parseCSV(await res.text());

        if (rows.length < 2) return;

        // --- 1. ОБНОВЛЯЕМ СУТОЧНЫЙ ГРАФИК (Строки 1-25, колонки A, B, C) ---
        const dailyLabels = [], dailyToday = [], dailyYesterday = [];
        for (let i = 1; i < 25; i++) {
            if (!rows[i]) continue;
            dailyLabels.push(rows[i][0]); // Час (A)
            dailyToday.push(parseFloat(String(rows[i][1]).replace(',', '.')) || 0);     // Сегодня (B)
            dailyYesterday.push(parseFloat(String(rows[i][2]).replace(',', '.')) || 0); // Вчера (C)
        }
        charts.daily.data.labels = dailyLabels;
        charts.daily.data.datasets[0].data = dailyToday;
        charts.daily.data.datasets[1].data = dailyYesterday;
        charts.daily.update();

        // --- 2. ОБНОВЛЯЕМ НЕДЕЛЬНУЮ СТАТИСТИКУ (Строки 1-8) ---
        const weeklyLabels = [], sThis = [], sPast = [], dark = [], hat = [], ely = [];
        for (let i = 1; i < 8; i++) {
            const r = rows[i];
            if (!r || r.length < 13) continue;

            weeklyLabels.push(r[4]); // День недели (E)
            const val = (v) => parseFloat(String(v || 0).replace(',', '.')) || 0;

            sThis.push(val(r[5]));  // Support_This (F)
            sPast.push(val(r[12])); // Support_Past (Из таблицы L-Q, колонка M, индекс 12)
            dark.push(val(r[7]));   // Darkness (H)
            hat.push(val(r[8]));    // Hatori (I)
            ely.push(val(r[9]));    // Elysium (J)
        }

        // Обновляем главный недельный график
        charts.main.data.labels = weeklyLabels;
        charts.main.data.datasets[0].data = sThis;
        charts.main.data.datasets[1].data = sPast;
        charts.main.update();

        // Обновляем маленькие графики веток
        const updateSub = (id, data) => {
            charts[id].data.labels = weeklyLabels;
            charts[id].data.datasets[0].data = data;
            charts[id].update();
        };
        updateSub('darknessChart', dark);
        updateSub('hatoriChart', hat);
        updateSub('elysiumChart', ely);

        // --- 3. ОБНОВЛЯЕМ ТЕКСТОВЫЕ БЛОКИ ---

        // "Всего на ветке" берем из ячейки F11 (Строка индекс 10, колонка индекс 5)
        if (rows[10] && rows[10][5]) {
            document.getElementById('total-on-branch').innerText = rows[10][5].trim();
        }

        // Максимальный онлайн за текущую неделю
        document.getElementById('max-online').innerText = Math.max(...sThis, 0).toFixed(0);

        console.log("Данные успешно обновлены:", new Date().toLocaleTimeString());
    } catch (e) {
        console.error("Ошибка при обновлении данных:", e);
    }
}

// Инициализация графиков
function init() {
    // Главный график (Support Текущая vs Прошлая)
    charts.main = new Chart(document.getElementById('mainWeekly'), {
        type: 'bar',
        data: {
            labels: [],
            datasets: [
                { label: 'Текущая', backgroundColor: '#cc3333', data: [], borderRadius: 5 },
                { label: 'Прошлая', backgroundColor: 'rgba(255,255,255,0.2)', data: [], borderRadius: 5 }
            ]
        },
        options: baseOptions
    });

    // Суточная активность (Линия)
    charts.daily = new Chart(document.getElementById('dailyActivity'), {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                { label: 'Сегодня', borderColor: '#cc3333', backgroundColor: 'rgba(204,51,51,0.1)', fill: true, tension: 0.4, data: [] },
                { label: 'Вчера', borderColor: 'rgba(255,255,255,0.3)', borderDash: [5, 5], tension: 0.4, data: [] }
            ]
        },
        options: baseOptions
    });

    // Маленькие графики веток
    ['darknessChart', 'hatoriChart', 'elysiumChart'].forEach(id => {
        charts[id] = new Chart(document.getElementById(id), {
            type: 'bar',
            data: { labels: [], datasets: [{ backgroundColor: '#cc3333', data: [], borderRadius: 3 }]},
            options: { ...baseOptions, scales: { x: { display: false }, y: { display: false } } }
        });
    });

    updateDashboard();
}

window.onload = init;
// Обновление каждую минуту
setInterval(updateDashboard, 60000);
