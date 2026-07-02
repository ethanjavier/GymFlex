// App.js - Application Orchestrator and SPA Router
import { getStats, exportAllData, importAllData, getActiveWorkout, getUserProfile, addXP, getHistory, getRoutines, getSavedPrograms, saveCurrentProgramAndReset, loadProgram, deleteProgram, getActiveProgramName, setActiveProgramName } from './store.js';
import { renderRoutinesList, initRoutineEditor, openRoutineEditor } from './routines.js';
import { startWorkout, resumeWorkoutIfActive, finishActiveWorkout, cancelActiveWorkout } from './workout.js';
import { renderHistory } from './history.js';
import { initAiGeneratorView } from './ai-generator.js';

// DOM Views references
const VIEWS = {
    dashboard: document.getElementById('view-dashboard'),
    routines: document.getElementById('view-routines'),
    editor: document.getElementById('view-routine-editor'),
    workout: document.getElementById('view-workout'),
    history: document.getElementById('view-history'),
    'ai-generator': document.getElementById('view-ai-generator')
};

// DOM Navigation
const NAV_ITEMS = document.querySelectorAll('.bottom-nav .nav-item');

// Active view state
let currentView = 'dashboard';

// Motivational quotes array
const MOTIVATIONAL_QUOTES = [
    "La disciplina vence la motivación.",
    "Un entrenamiento más cerca de tu meta.",
    "Tu yo futuro te lo agradecerá.",
    "El único entrenamiento malo es el que no se hizo.",
    "La fuerza no proviene de la capacidad física, sino de una voluntad indomable.",
    "No te detengas cuando te canses, detente cuando hayas terminado.",
    "La constancia es la clave del éxito. ¡Sigue adelante!",
    "Cada gota de sudor es un paso hacia tu mejor versión."
];

// --- View Router ---
export function navigateTo(viewName) {
    if (!VIEWS[viewName]) return;

    // Save active view
    currentView = viewName;

    // Hide all views
    Object.values(VIEWS).forEach(view => {
        view.classList.remove('active-view');
    });

    // Show targeted view
    VIEWS[viewName].classList.add('active-view');

    // Update bottom nav highlighting
    NAV_ITEMS.forEach(item => {
        if (item.dataset.view === viewName) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // If bottom nav is clicked while inside editor or active workout, 
    // handle navigation highlighting gracefully (e.g. 'routines' highlighted for editor, 'dashboard' for workout).
    if (viewName === 'editor') {
        highlightNavItem('routines');
    } else if (viewName === 'workout') {
        highlightNavItem('dashboard');
    }

    // Trigger re-renders for the specific view
    onViewLoaded(viewName);
}

function highlightNavItem(dataViewName) {
    NAV_ITEMS.forEach(item => {
        if (item.dataset.view === dataViewName) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
}

// Refresh loaded views data
function onViewLoaded(viewName) {
    updateGlobalStats();
    checkActiveWorkoutBanner();

    switch (viewName) {
        case 'dashboard':
            updateHeroCard();
            updateMotivationalQuote();
            updateActiveProgramBadge();
            renderRoutinesList(document.getElementById('dashboard-routine-list'), {
                onStartWorkout: handleStartWorkout,
                showActions: false
            });
            break;
            
        case 'routines':
            renderRoutinesList(document.getElementById('manage-routine-list'), {
                onEdit: handleEditRoutine,
                onDelete: handleDeleteRoutine,
                showActions: true
            });
            break;
            
        case 'history':
            renderHistory(document.getElementById('history-list'), {
                onHistoryCleared: () => {
                    showToast('Historial borrado con éxito.', 'success');
                    onViewLoaded('history');
                }
            });
            break;

        case 'ai-generator':
            // No custom action needed on view load, just standard checks
            break;
    }
}

// --- Hero Card recommended workout ---
function updateHeroCard() {
    const routines = getRoutines();
    if (routines.length === 0) return;
    
    // Find routine for today based on weekday name
    const daysEn = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
    const todayDayName = daysEn[new Date().getDay()];
    
    const recommended = routines.find(r => {
        const nameNorm = r.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return nameNorm === todayDayName;
    }) || routines[0];
    
    const heroName = document.getElementById('hero-workout-name');
    const heroExercises = document.getElementById('hero-workout-exercises');
    const heroDuration = document.getElementById('hero-workout-duration');
    const heroStartBtn = document.getElementById('btn-hero-start');
    const heroCard = document.getElementById('hero-workout-card');
    
    if (recommended && heroName) {
        heroName.innerText = recommended.name + (recommended.type ? ` - ${recommended.type}` : '');
        const exCount = recommended.exercises ? recommended.exercises.length : 0;
        heroExercises.innerText = `${exCount} Ejercicios`;
        heroDuration.innerText = `${recommended.duration || 45} min`;
        
        heroCard.className = `glass-panel hero-card ${recommended.accent || 'cyan'}`;
        
        heroStartBtn.onclick = () => {
            handleStartWorkout(recommended.id);
        };
    }
}

// --- Motivational quotes ---
function updateMotivationalQuote() {
    const textEl = document.getElementById('motivation-text');
    if (textEl) {
        const randomIndex = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length);
        textEl.innerText = `"${MOTIVATIONAL_QUOTES[randomIndex]}"`;
    }
}

// --- Stats & Banners ---
function updateGlobalStats() {
    const stats = getStats();
    const profile = getUserProfile();
    const currentLevel = Math.floor(profile.xp / 1000) + 1;
    const currentLevelXP = profile.xp % 1000;
    
    // Render Stats
    document.getElementById('stat-workouts').innerText = stats.totalWorkouts;
    document.getElementById('stat-streak').innerText = `${stats.streak}d`;
    
    const statTime = document.getElementById('stat-time');
    if (statTime) {
        statTime.innerText = `${Math.round(stats.totalDurationSeconds / 3600)}h`;
    }
    
    const statLevel = document.getElementById('stat-level');
    if (statLevel) {
        statLevel.innerText = `Niv. ${currentLevel}`;
    }
    
    // Render XP Bar
    const xpNumericalRatio = document.getElementById('xp-numerical-ratio');
    const xpBarInner = document.getElementById('xp-bar-inner');
    if (xpNumericalRatio) {
        xpNumericalRatio.innerText = `${currentLevelXP} / 1000 XP`;
    }
    if (xpBarInner) {
        xpBarInner.style.width = `${currentLevelXP / 10}%`;
    }
    
    // Render Achievements/Badges
    const badgeFirst = document.getElementById('badge-first');
    const badge7 = document.getElementById('badge-7days');
    const badge30 = document.getElementById('badge-30days');
    const badge50 = document.getElementById('badge-50workouts');
    
    if (badgeFirst) {
        if (stats.totalWorkouts >= 1) badgeFirst.classList.remove('locked');
        else badgeFirst.classList.add('locked');
    }
    if (badge7) {
        if (stats.streak >= 7) badge7.classList.remove('locked');
        else badge7.classList.add('locked');
    }
    if (badge30) {
        if (stats.streak >= 30) badge30.classList.remove('locked');
        else badge30.classList.add('locked');
    }
    if (badge50) {
        if (stats.totalWorkouts >= 50) badge50.classList.remove('locked');
        else badge50.classList.add('locked');
    }
    
    // Check Daily Missions
    const history = getHistory();
    const todayStr = new Date().toDateString();
    const workedOutToday = history.some(log => new Date(log.date).toDateString() === todayStr);
    
    const missionWorkout = document.getElementById('mission-workout');
    if (missionWorkout) {
        if (workedOutToday) missionWorkout.classList.add('completed');
        else missionWorkout.classList.remove('completed');
    }
    
    const totalTodaySeconds = history
        .filter(log => new Date(log.date).toDateString() === todayStr)
        .reduce((sum, log) => sum + (log.durationSeconds || 0), 0);
    const worked20MinToday = totalTodaySeconds >= 1200; // 20 mins
    
    const missionTime = document.getElementById('mission-time');
    if (missionTime) {
        if (worked20MinToday) missionTime.classList.add('completed');
        else missionTime.classList.remove('completed');
    }
}

function checkActiveWorkoutBanner() {
    const banner = document.getElementById('dashboard-active-workout');
    const nameEl = document.getElementById('dashboard-active-name');
    const active = getActiveWorkout();
    
    if (active && currentView !== 'workout') {
        if (banner) banner.style.display = 'flex';
        if (nameEl) nameEl.innerText = active.name;
    } else {
        if (banner) banner.style.display = 'none';
    }
}

// --- Active Program Badge ---
function updateActiveProgramBadge() {
    const badge = document.getElementById('active-program-badge');
    const nameText = document.getElementById('active-program-name-text');
    const activeName = getActiveProgramName();
    
    if (badge && nameText) {
        if (activeName) {
            badge.style.display = 'flex';
            nameText.innerText = activeName;
        } else {
            badge.style.display = 'none';
        }
    }
}

// --- Render Programs Modal List ---
function renderProgramsModal() {
    const container = document.getElementById('programs-list-container');
    if (!container) return;
    
    const programs = getSavedPrograms();
    container.innerHTML = '';
    
    if (programs.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 24px 0;">
                <svg viewBox="0 0 24 24" style="width: 40px; height: 40px; fill: none; stroke: var(--text-muted); stroke-width: 1.5; margin-bottom: 8px;"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                <p style="font-size: 13px; color: var(--text-muted);">No tienes rutinas guardadas aún.</p>
                <p style="font-size: 11px; color: var(--text-muted); margin-top: 4px;">Usa el botón "Nueva Rutina" para guardar tu rutina actual y empezar una nueva.</p>
            </div>
        `;
        return;
    }
    
    programs.forEach(prog => {
        const card = document.createElement('div');
        card.className = 'glass-panel';
        card.style.cssText = 'padding: 14px 16px; border-left: 3px solid var(--accent-cyan); cursor: default;';
        
        const savedDate = new Date(prog.savedAt);
        const dateStr = savedDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
        const routineCount = prog.routines ? prog.routines.length : 0;
        
        card.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
                <div>
                    <h4 style="font-size: 15px; font-weight: 800; color: var(--text-primary); margin-bottom: 2px;">${escapeHtmlLocal(prog.name)}</h4>
                    <span style="font-size: 11px; color: var(--text-muted);">${dateStr} · ${routineCount} d\u00edas</span>
                </div>
            </div>
            <div style="display: flex; gap: 8px; margin-top: 6px;">
                <button class="btn btn-primary btn-load-program" style="flex: 1; padding: 8px; font-size: 12px;" data-id="${prog.id}">Cargar</button>
                <button class="btn btn-danger btn-delete-program" style="padding: 8px; font-size: 12px;" data-id="${prog.id}" data-name="${escapeHtmlLocal(prog.name)}">
                    <svg viewBox="0 0 24 24" style="width: 14px; height: 14px; stroke: currentColor; fill: none; stroke-width: 2.5;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
        `;
        
        card.querySelector('.btn-load-program').onclick = () => {
            if (confirm(`\u00bfCargar la rutina "${prog.name}"? Esto reemplazar\u00e1 tus d\u00edas actuales. (Puedes guardar los actuales primero con "Nueva Rutina").`)) {
                loadProgram(prog.id);
                document.getElementById('programs-modal').style.display = 'none';
                showToast(`Rutina "${prog.name}" cargada.`, 'success');
                navigateTo('dashboard');
            }
        };
        
        card.querySelector('.btn-delete-program').onclick = () => {
            if (confirm(`\u00bfEliminar la rutina guardada "${prog.name}"? Esta acci\u00f3n es irreversible.`)) {
                deleteProgram(prog.id);
                showToast(`Rutina "${prog.name}" eliminada.`, 'info');
                renderProgramsModal();
            }
        };
        
        container.appendChild(card);
    });
}

function escapeHtmlLocal(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// --- Toast Notifications ---
export function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `<svg viewBox="0 0 24 24" style="width: 20px; height: 20px; stroke: var(--accent-lime); fill: none; stroke-width: 2.5;"><polyline points="20 6 9 17 4 12"/></svg>`;
    } else if (type === 'error') {
        iconSvg = `<svg viewBox="0 0 24 24" style="width: 20px; height: 20px; stroke: var(--accent-rose); fill: none; stroke-width: 2.5;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
    } else {
        iconSvg = `<svg viewBox="0 0 24 24" style="width: 20px; height: 20px; stroke: var(--accent-cyan); fill: none; stroke-width: 2.5;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
    }

    toast.innerHTML = `
        ${iconSvg}
        <span>${message}</span>
    `;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'fadeIn 0.3s ease reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// --- Workout Session Callbacks ---
function handleStartWorkout(routineId) {
    const active = getActiveWorkout();
    if (active && active.routineId !== routineId) {
        const transitionModal = document.getElementById('workout-transition-modal');
        const textEl = document.getElementById('workout-transition-text');
        
        if (transitionModal && textEl) {
            textEl.innerText = `Ya tienes un entrenamiento en curso ("${active.name}"). ¿Qué deseas hacer con él antes de iniciar la nueva rutina?`;
            transitionModal.style.display = 'flex';
            
            // Save & Start
            document.getElementById('btn-transition-save').onclick = () => {
                finishActiveWorkout();
                
                // Add XP and check Level Up
                const result = addXP(250);
                if (result.levelUp) {
                    const lvlModal = document.getElementById('levelup-modal');
                    const lvlVal = document.getElementById('levelup-value');
                    if (lvlModal && lvlVal) {
                        lvlVal.innerText = result.newLevel;
                        lvlModal.style.display = 'flex';
                    }
                }
                
                showToast('Entrenamiento anterior guardado. +250 XP', 'success');
                transitionModal.style.display = 'none';
                
                // Start new workout
                initiateNewWorkout(routineId);
            };
            
            // Discard & Start
            document.getElementById('btn-transition-discard').onclick = () => {
                cancelActiveWorkout();
                showToast('Entrenamiento anterior descartado.', 'info');
                transitionModal.style.display = 'none';
                
                // Start new workout
                initiateNewWorkout(routineId);
            };
            
            // Cancel / Go back to active
            document.getElementById('btn-transition-cancel').onclick = () => {
                transitionModal.style.display = 'none';
                navigateTo('workout');
            };
            
            return;
        }
    }
    
    initiateNewWorkout(routineId);
}

function initiateNewWorkout(routineId) {
    startWorkout(routineId, {
        onFinished: () => {
            handleFinishedWorkout();
        },
        onCancelled: () => {
            showToast('Entrenamiento descartado.', 'info');
            navigateTo('dashboard');
        },
        onFinishAndStartNew: () => {
            handleFinishedWorkoutAndStartNew();
        },
        showToast
    });
    
    navigateTo('workout');
}

function handleFinishedWorkout() {
    const result = addXP(250);
    
    // Level Up validation
    if (result.levelUp) {
        const lvlModal = document.getElementById('levelup-modal');
        const lvlVal = document.getElementById('levelup-value');
        if (lvlModal && lvlVal) {
            lvlVal.innerText = result.newLevel;
            lvlModal.style.display = 'flex';
        }
    }
    
    showToast('¡Entrenamiento guardado con éxito! +250 XP', 'success');
    navigateTo('history');
}

function handleFinishedWorkoutAndStartNew() {
    const result = addXP(250);
    
    // Level Up validation
    if (result.levelUp) {
        const lvlModal = document.getElementById('levelup-modal');
        const lvlVal = document.getElementById('levelup-value');
        if (lvlModal && lvlVal) {
            lvlVal.innerText = result.newLevel;
            lvlModal.style.display = 'flex';
        }
    }
    
    showToast('¡Entrenamiento anterior guardado! +250 XP. Selecciona la nueva rutina.', 'success');
    navigateTo('dashboard');
}

// --- Routine Editor Callbacks ---
function handleEditRoutine(routineId) {
    openRoutineEditor(VIEWS.editor, routineId);
    navigateTo('editor');
}

function handleDeleteRoutine(routineId) {
    const active = getActiveWorkout();
    if (active && active.routineId === routineId) {
        alert('No puedes eliminar una rutina que está siendo ejecutada actualmente.');
        return;
    }
    // Perform deletion
    import('./store.js').then(store => {
        store.deleteRoutine(routineId);
        showToast('Rutina eliminada.', 'info');
        onViewLoaded('routines');
    });
}

// --- Initialize App ---
document.addEventListener('DOMContentLoaded', () => {
    // 1. Setup Bottom Nav bar clicking
    NAV_ITEMS.forEach(item => {
        item.addEventListener('click', () => {
            const targetView = item.dataset.view;
            
            // Prevent leaving workout page by mistake using bottom nav
            const active = getActiveWorkout();
            if (active && currentView === 'workout' && targetView !== 'workout') {
                if (!confirm('Tu entrenamiento actual sigue corriendo en segundo plano. ¿Deseas salir de la pantalla de registro? (Podrás regresar presionando el banner de Inicio).')) {
                    return;
                }
            }
            
            navigateTo(targetView);
        });
    });

    // 2. Setup Resume banner button
    document.getElementById('btn-resume-workout').onclick = () => {
        navigateTo('workout');
    };

    // 3. Setup New Program button
    document.getElementById('btn-new-program').onclick = () => {
        const name = prompt('Introduce un nombre para guardar tu rutina actual (ej: "PPL Octubre", "Volumen 2025"):');
        if (name && name.trim()) {
            saveCurrentProgramAndReset(name.trim());
            showToast(`Rutina "${name.trim()}" guardada. Días reiniciados.`, 'success');
            navigateTo('dashboard');
        }
    };
    
    document.getElementById('btn-manage-add-routine').onclick = () => {
        openRoutineEditor(VIEWS.editor);
        navigateTo('editor');
    };
    
    document.getElementById('btn-editor-back').onclick = () => {
        navigateTo('routines');
    };

    // 4. Initialize Routine form submit callbacks
    initRoutineEditor(VIEWS.editor, {
        onSave: (savedRoutine) => {
            showToast(`Rutina "${savedRoutine.name}" guardada.`, 'success');
            navigateTo('routines');
        },
        onSaveAndCreateAnother: (savedRoutine) => {
            showToast(`Rutina "${savedRoutine.name}" guardada.`, 'success');
            // Reset the editor interface to a fresh empty state for another routine
            openRoutineEditor(VIEWS.editor);
        },
        onCancel: () => {
            navigateTo('routines');
        }
    });

    // 5. Setup Level Up Close Button
    const lvlModal = document.getElementById('levelup-modal');
    const lvlClose = document.getElementById('btn-levelup-close');
    if (lvlClose && lvlModal) {
        lvlClose.onclick = () => {
            lvlModal.style.display = 'none';
        };
    }

    // 5b. Setup Programs Modal
    const programsModal = document.getElementById('programs-modal');
    const btnSavedPrograms = document.getElementById('btn-saved-programs');
    const btnProgramsClose = document.getElementById('btn-programs-close');

    if (btnSavedPrograms) {
        btnSavedPrograms.onclick = () => {
            renderProgramsModal();
            programsModal.style.display = 'flex';
        };
    }
    if (btnProgramsClose) {
        btnProgramsClose.onclick = () => {
            programsModal.style.display = 'none';
        };
    }
    if (programsModal) {
        programsModal.onclick = (e) => {
            if (e.target === programsModal) {
                programsModal.style.display = 'none';
            }
        };
    }

    // 6. Setup Import / Export Backups Modal
    const backupModal = document.getElementById('backup-modal');
    const btnGlobalExport = document.getElementById('btn-global-export');
    const btnBackupClose = document.getElementById('btn-backup-close');
    const btnExportData = document.getElementById('btn-export-data');
    const btnImportTrigger = document.getElementById('btn-import-trigger');
    const importFileInput = document.getElementById('import-file-input');

    if (btnGlobalExport) {
        btnGlobalExport.onclick = () => {
            backupModal.style.display = 'flex';
        };
    }

    if (btnBackupClose) {
        btnBackupClose.onclick = () => {
            backupModal.style.display = 'none';
        };
    }

    // Clicking outside modal content to close
    if (backupModal) {
        backupModal.onclick = (e) => {
            if (e.target === backupModal) {
                backupModal.style.display = 'none';
            }
        };
    }

    const transitionModal = document.getElementById('workout-transition-modal');
    if (transitionModal) {
        transitionModal.onclick = (e) => {
            if (e.target === transitionModal) {
                transitionModal.style.display = 'none';
                navigateTo('workout');
            }
        };
    }

    if (btnExportData) {
        btnExportData.onclick = () => {
            try {
                const dataStr = exportAllData();
                const blob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                
                const dateStr = new Date().toISOString().split('T')[0];
                const a = document.createElement('a');
                a.href = url;
                a.download = `flexgym_backup_${dateStr}.json`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                showToast('Datos exportados correctamente.', 'success');
            } catch (e) {
                showToast('Error al exportar datos.', 'error');
            }
        };
    }

    if (btnImportTrigger) {
        btnImportTrigger.onclick = () => {
            importFileInput.click();
        };
    }

    if (importFileInput) {
        importFileInput.onchange = (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = (evt) => {
                const imported = importAllData(evt.target.result);
                if (imported) {
                    showToast('Datos importados y actualizados.', 'success');
                    backupModal.style.display = 'none';
                    // Reload dashboard stats and routine list
                    navigateTo('dashboard');
                } else {
                    showToast('Archivo JSON inválido o corrupto.', 'error');
                }
            };
            reader.readAsText(file);
            // Clear value so the same file can be selected again
            importFileInput.value = '';
        };
    }

    // 6b. Initialize AI Generator View
    initAiGeneratorView(VIEWS['ai-generator']);

    // 7. Check if there's an ongoing active workout to resume
    const hasResumed = resumeWorkoutIfActive({
        onFinished: () => {
            handleFinishedWorkout();
        },
        onCancelled: () => {
            showToast('Entrenamiento descartado.', 'info');
            navigateTo('dashboard');
        },
        onFinishAndStartNew: () => {
            handleFinishedWorkoutAndStartNew();
        },
        showToast
    });

    if (hasResumed) {
        navigateTo('workout');
    } else {
        // Load default view
        navigateTo('dashboard');
    }
});
