const DATA_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQKbC7zjvgN8K01XZEsR-nx-5FsLJ4xbO5n9KHUmtn1drZFQvnK-6r6Y_f53BhfkR9v1EseUjrfe9F9/pub?gid=343143113&single=true&output=csv";

let charts = {};

function parseCSV(text) {
    const delimiter = text.includes(';') ? ';' : ',';
    return text.trim().split('\n').map(row => row.split(delimiter));
}

async function updateDashboard() {
    try {
        const res = await fetch(`${DATA_URL}&t=${Date.now()}`);
        const rows = parseCSV(await res.text());

        // 1. Суточный график (Строки 1-25, колонки A, B, C)
        const dailyLabels = [], dailyToday = [], dailyYesterday = [];
        for (let i = 1; i < 25; i++) {
            dailyLabels.push(rows[i][0]);
            dailyToday.push(parseFloat(rows[i][1]) || 0);
            dailyYesterday.push(parseFloat(rows[i][2]) || 0);
        }
        charts.daily.data.labels = dailyLabels;
        charts.daily.data.datasets[0].data = dailyToday;
        charts.daily.data.datasets[1].data = dailyYesterday;
        charts.daily.update();

        // 2. Недельный график (Строки 1-8, колонки E-J и L-Q)
        const weeklyLabels = [], sThis = [], sPast = [], dark = [], hat = [], ely = [];
        for (let i = 1; i < 8; i++) {
            const r = rows[i];
            weeklyLabels.push(r[4]); // Колонка E (День)
            sThis.push(parseFloat(r[5]) || 0); // Колонка F (Support This)
            sPast.push(parseFloat(r[12]) || 0); // Колонка M (Support Past из таблицы L-Q)
            dark.push(parseFloat(r[7]) || 0);  // Колонка H (Darkness)
            hat.push(parseFloat(r[8]) || 0);   // Колонка I (Hatori)
            ely.push(parseFloat(r[9]) || 0);   // Колонка J (Elysium)
        }

        charts.main.data.labels = weeklyLabels;
        charts.main.data.datasets[0].data = sThis;
        charts.main.data.datasets[1].data = sPast;
        charts.main.update();

        // Маленькие графики
        const updateSub = (id, data) => {
            charts[id].data.labels = weeklyLabels;
            charts[id].data.datasets[0].data = data;
            charts[id].update();
        };
        updateSub('darknessChart', dark);
        updateSub('hatoriChart', hat);
        updateSub('elysiumChart', ely);

        // Текст
        document.getElementById('total-on-branch').innerText = sThis.reduce((a, b) => a + b, 0).toFixed(0);
        document.getElementById('max-online').innerText = Math.max(...sThis, 0);

    } catch (e) { console.error("Ошибка обновления:", e); }
}

function init() {
    const baseOpts = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };

    // Главный (Столбцы)
    charts.main = new Chart(document.getElementById('mainWeekly'), {
        type: 'bar',
        data: { labels: [], datasets: [
                { backgroundColor: '#cc3333', data: [], borderRadius: 5 }, // Текущая (Красный)
                { backgroundColor: 'rgba(255,255,255,0.2)', data: [], borderRadius: 5 } // Прошлая (Белый)
            ]},
        options: baseOpts
    });

    // Суточный (Линии)
    charts.daily = new Chart(document.getElementById('dailyActivity'), {
        type: 'line',
        data: { labels: [], datasets: [
                { borderColor: '#cc3333', tension: 0.4, data: [], fill: true, backgroundColor: 'rgba(204,51,51,0.1)' },
                { borderColor: 'rgba(255,255,255,0.3)', borderDash: [5,5], tension: 0.4, data: [] }
            ]},
        options: baseOpts
    });

    ['darknessChart', 'hatoriChart', 'elysiumChart'].forEach(id => {
        charts[id] = new Chart(document.getElementById(id), {
            type: 'bar',
            data: { labels: [], datasets: [{ backgroundColor: '#cc3333', data: [] }]},
            options: { ...baseOpts, scales: { x: { display: false }, y: { display: false } } }
        });
    });

    updateDashboard();
}
window.onload = init;
setInterval(updateDashboard, 60000);