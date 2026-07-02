// History.js - Renders and manages the completed workouts logs view
import { getHistory, clearHistory, getStats, addOrUpdateRoutine } from './store.js';

function showToastLocal(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    let iconSvg = `<svg viewBox="0 0 24 24" style="width: 20px; height: 20px; stroke: var(--accent-lime); fill: none; stroke-width: 2.5;"><polyline points="20 6 9 17 4 12"/></svg>`;
    toast.innerHTML = `${iconSvg} <span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

export function renderHistory(container, { onHistoryCleared }) {
    const history = getHistory();
    const btnClear = document.getElementById('btn-clear-history');
    
    // Render Stats Metrics
    renderHistoryMetrics();
    
    // Render Weekly Graph
    renderWeeklyGraph();
    
    // Render Fitness Calendar
    renderFitnessCalendar();

    container.innerHTML = '';

    if (history.length === 0) {
        if (btnClear) btnClear.style.display = 'none';
        container.innerHTML = `
            <div class="empty-state" style="padding: 24px 0;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 48px; height: 48px;"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                <p>No tienes entrenamientos registrados en el historial.</p>
                <p style="font-size:12px; color:var(--text-muted);">Completa un entrenamiento para comenzar tu timeline.</p>
            </div>
        `;
        return;
    }

    if (btnClear) {
        btnClear.style.display = 'block';
        btnClear.onclick = () => {
            if (confirm('¿Estás seguro de que quieres borrar todo tu historial de entrenamientos? Esta acción es irreversible.')) {
                clearHistory();
                onHistoryCleared();
            }
        };
    }

    history.forEach(log => {
        const item = document.createElement('div');
        item.className = `glass-panel history-item ${log.accent || 'cyan'}`;
        
        // Stats calculations
        const totalExercises = log.exercises ? log.exercises.length : 0;
        let totalSets = 0;
        let completedSets = 0;

        if (log.exercises) {
            log.exercises.forEach(ex => {
                if (ex.sets) {
                    totalSets += ex.sets.length;
                    completedSets += ex.sets.filter(s => s.completed).length;
                }
            });
        }

        // Format duration
        const durationStr = formatDuration(log.durationSeconds || 0);

        item.innerHTML = `
            <div class="history-item-header" style="cursor: pointer; display: flex; justify-content: space-between; align-items: flex-start;">
                <div>
                    <h3 style="font-size: 15px; margin-bottom: 2px;">${escapeHtml(log.routineName)}</h3>
                    <span class="history-item-date">${log.formattedDate}</span>
                </div>
                <div style="text-align: right;">
                    <div style="font-size: 14px; font-weight: 800; color: var(--accent-${log.accent || 'cyan'});">${durationStr}</div>
                    <span style="font-size: 11px; color: var(--text-muted); font-weight:700;">${completedSets}/${totalSets} Series</span>
                </div>
            </div>
            
            <div class="history-item-details" id="details-${log.id}">
                ${log.exercises ? log.exercises.map(ex => {
                    const exCompletedSets = ex.sets ? ex.sets.filter(s => s.completed).length : 0;
                    const exTotalSets = ex.sets ? ex.sets.length : 0;
                    
                    return `
                        <div class="history-exercise-log" style="margin-bottom: 8px;">
                            <div class="history-exercise-log-name">${escapeHtml(ex.name)} (${exCompletedSets}/${exTotalSets})</div>
                            <div class="history-exercise-log-sets" style="margin-top: 4px; display:flex; flex-wrap:wrap; gap:6px;">
                                ${ex.sets ? ex.sets.map((s, idx) => `
                                    <span style="font-size: 11px; padding: 2px 6px; border-radius: 4px; background: rgba(255,255,255,0.02); ${s.completed ? 'color: var(--accent-lime); border: 1px solid rgba(163,255,18,0.1);' : 'color: var(--text-muted); text-decoration: line-through; border: 1px solid transparent;' }">
                                        S${idx+1}: ${s.weight}kg x ${s.reps}${s.completed ? ' ✓' : ' ✗'}
                                    </span>
                                `).join('') : ''}
                            </div>
                        </div>
                    `;
                }).join('') : '<p>Sin detalles de ejercicios.</p>'}
                <div style="margin-top: 14px; border-top: 1px solid var(--border-color); padding-top: 12px; display: flex; justify-content: flex-end;">
                    <button class="btn btn-secondary btn-save-as-routine" style="padding: 6px 12px; font-size: 11px; display: inline-flex; align-items: center; gap: 6px;">
                        <svg viewBox="0 0 24 24" style="width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 2.5;"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                        Guardar como Rutina
                    </button>
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 4px; pointer-events: none;">
                <svg class="chevron-icon" viewBox="0 0 24 24" style="width: 14px; height: 14px; fill: none; transition: var(--transition-smooth); stroke: var(--text-muted);">
                    <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
            </div>
        `;

        // Toggle details expand/collapse on header click
        const header = item.querySelector('.history-item-header');
        const details = item.querySelector('.history-item-details');
        const chevron = item.querySelector('.chevron-icon');
        
        header.onclick = () => {
            const isShowing = details.classList.contains('show');
            if (isShowing) {
                details.classList.remove('show');
                chevron.style.transform = 'rotate(0deg)';
            } else {
                details.classList.add('show');
                chevron.style.transform = 'rotate(180deg)';
            }
        };

        const btnSaveAsRoutine = item.querySelector('.btn-save-as-routine');
        if (btnSaveAsRoutine) {
            btnSaveAsRoutine.onclick = (e) => {
                e.stopPropagation();
                const name = prompt('Introduce el nombre para la nueva rutina:', `Rutina ${log.routineName}`);
                if (name && name.trim()) {
                    const exercises = log.exercises.map(ex => ({
                        id: 'ex-' + Date.now() + Math.random().toString(36).substr(2, 5),
                        name: ex.name,
                        sets: ex.sets ? ex.sets.length : 4,
                        reps: ex.sets && ex.sets[0] ? ex.sets[0].reps : 10,
                        weight: ex.sets && ex.sets[0] ? ex.sets[0].weight : 0,
                        rest: 90
                    }));

                    const newRoutine = {
                        id: 'rt-' + Date.now(),
                        name: name.trim(),
                        type: log.routineName,
                        duration: Math.round((log.durationSeconds || 0) / 60) || 45,
                        difficulty: 3,
                        accent: log.accent || 'cyan',
                        exercises: exercises
                    };

                    addOrUpdateRoutine(newRoutine);
                    showToastLocal(`Rutina "${name.trim()}" guardada con éxito.`);
                }
            };
        }

        container.appendChild(item);
    });
}

function renderHistoryMetrics() {
    const stats = getStats();
    const history = getHistory();
    
    // Total Weight Lifted
    const weightEl = document.getElementById('metric-total-weight');
    if (weightEl) {
        weightEl.innerText = stats.totalWeightLifted >= 1000 
            ? `${(stats.totalWeightLifted / 1000).toFixed(1)} t` 
            : `${stats.totalWeightLifted} kg`;
    }
    
    // Max Streak
    const streakEl = document.getElementById('metric-max-streak');
    if (streakEl) {
        streakEl.innerText = `${stats.maxStreak}d`;
    }
    
    // Weekly Average
    const avgEl = document.getElementById('metric-weekly-avg');
    if (avgEl) {
        let weeklyAvg = 0;
        if (history.length > 0) {
            const oldestDate = new Date(history[history.length - 1].date);
            const newestDate = new Date(history[0].date);
            const diffMs = newestDate - oldestDate;
            const diffWeeks = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24 * 7)));
            weeklyAvg = Math.round((history.length / diffWeeks) * 10) / 10;
        }
        avgEl.innerText = `${weeklyAvg}/sem`;
    }
}

function renderWeeklyGraph() {
    const history = getHistory();
    const now = new Date();
    
    // Find current week Monday
    const dayOfWeek = now.getDay(); // 0 is Sun, 1 is Mon
    const distanceToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + distanceToMon);
    monday.setHours(0,0,0,0);
    
    const nextMonday = new Date(monday);
    nextMonday.setDate(monday.getDate() + 7);
    
    // Filter current week logs
    const currentWeekLogs = history.filter(log => {
        const d = new Date(log.date);
        return d >= monday && d < nextMonday;
    });
    
    // Map to Mon-Sun
    const durations = [0, 0, 0, 0, 0, 0, 0];
    currentWeekLogs.forEach(log => {
        const d = new Date(log.date);
        let dayIdx = d.getDay();
        let targetIdx = dayIdx === 0 ? 6 : dayIdx - 1; // Mon -> 0, Sun -> 6
        durations[targetIdx] += (log.durationSeconds || 0);
    });
    
    const maxDuration = Math.max(...durations);
    const daysIds = ['bar-mon', 'bar-tue', 'bar-wed', 'bar-thu', 'bar-fri', 'bar-sat', 'bar-sun'];
    
    daysIds.forEach((id, idx) => {
        const el = document.getElementById(id);
        if (el) {
            const height = maxDuration > 0 ? (durations[idx] / maxDuration) * 100 : 0;
            el.style.height = `${Math.max(height, durations[idx] > 0 ? 12 : 0)}%`;
            el.title = durations[idx] > 0 ? `${Math.round(durations[idx] / 60)} min` : 'Sin registros';
        }
    });
}

function renderFitnessCalendar() {
    const grid = document.getElementById('calendar-days-grid');
    const title = document.getElementById('calendar-month-title');
    if (!grid || !title) return;
    
    grid.innerHTML = '';
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    const monthNames = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    
    title.innerText = `Calendario Fitness - ${monthNames[currentMonth]} ${currentYear}`;
    
    // First day of current month
    const firstDay = new Date(currentYear, currentMonth, 1);
    let startDayIdx = firstDay.getDay(); 
    startDayIdx = startDayIdx === 0 ? 6 : startDayIdx - 1; // Adjust Mon -> 0, Sun -> 6
    
    // Days in current month
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    const history = getHistory();
    const workoutDaysSet = new Set(history.map(log => {
        const d = new Date(log.date);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    }));
    
    // Add empty cells for offset
    for (let i = 0; i < startDayIdx; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day-node empty-day';
        grid.appendChild(empty);
    }
    
    // Add day cells
    for (let day = 1; day <= daysInMonth; day++) {
        const node = document.createElement('div');
        node.className = 'calendar-day-node';
        node.innerText = day;
        
        const checkKey = `${currentYear}-${currentMonth}-${day}`;
        if (workoutDaysSet.has(checkKey)) {
            node.classList.add('active-workout-day');
        }
        
        grid.appendChild(node);
    }
}

function formatDuration(totalSeconds) {
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const mins = Math.floor(totalSeconds / 60);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hrs}h ${remainingMins}m`;
}

function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
