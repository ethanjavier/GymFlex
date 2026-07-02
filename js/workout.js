// Workout.js - Controls the active workout state and tracking interface
import { saveActiveWorkout, getActiveWorkout, clearActiveWorkout, addHistoryLog, getRoutineById } from './store.js';

let workoutTimerInterval = null;
let restTimerInterval = null;
let currentWorkoutState = null;

// Audio synth beep using Web Audio API
function playBeepSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        
        // Play double beep
        const playBeep = (time, freq) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = freq;
            
            gain.gain.setValueAtTime(0.1, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(time);
            osc.stop(time + 0.2);
        };
        
        const now = ctx.currentTime;
        playBeep(now, 880);      // High A
        playBeep(now + 0.25, 880); // High A second beep
    } catch (err) {
        console.warn('Audio Context beep blocked or unsupported:', err);
    }
}

// Start a fresh workout session
export function startWorkout(routineId, { onFinished, onCancelled, onFinishAndStartNew, showToast }) {
    const routine = getRoutineById(routineId);
    if (!routine) return;

    // Initialize state
    currentWorkoutState = {
        routineId: routine.id,
        name: routine.name,
        accent: routine.accent,
        startTime: Date.now(),
        elapsedSeconds: 0,
        exercises: routine.exercises.map(ex => ({
            id: ex.id,
            name: ex.name,
            rest: ex.rest || 90,
            sets: Array.from({ length: ex.sets }, (_, i) => ({
                setIndex: i + 1,
                targetReps: ex.reps,
                targetWeight: ex.weight,
                reps: ex.reps,
                weight: ex.weight,
                completed: false
            }))
        }))
    };

    saveActiveWorkout(currentWorkoutState);
    initWorkoutView(onFinished, onCancelled, onFinishAndStartNew, showToast);
}

// Resumes a saved active workout (if any)
export function resumeWorkoutIfActive({ onFinished, onCancelled, onFinishAndStartNew, showToast }) {
    const saved = getActiveWorkout();
    if (!saved) return false;

    // Calculate time elapsed since user was gone if we want continuity, 
    // or just use the saved seconds. Since workout time is active timer, 
    // let's adjust by adding time difference if user refreshed, or keep it simple.
    // Let's do a simple calculation: active elapsed = saved elapsed + (now - saved timestamp if active)
    // Actually, keeping simple:
    currentWorkoutState = saved;
    // Recalculate elapsed seconds if we can:
    if (saved.lastActiveTime) {
        const passedSeconds = Math.floor((Date.now() - saved.lastActiveTime) / 1000);
        // If elapsed is large, we can ask or just add it. Let's add it to make it accurate!
        if (passedSeconds > 0 && passedSeconds < 7200) { // under 2 hours limit to avoid crazy numbers
            currentWorkoutState.elapsedSeconds += passedSeconds;
        }
    }

    initWorkoutView(onFinished, onCancelled, onFinishAndStartNew, showToast);
    return true;
}

// Main initialization of workout view listeners and timers
function initWorkoutView(onFinished, onCancelled, onFinishAndStartNew, showToast) {
    const view = document.getElementById('view-workout');
    const titleEl = document.getElementById('active-workout-title');
    const timerEl = document.getElementById('active-workout-timer');
    const exercisesContainer = document.getElementById('active-workout-exercises');

    titleEl.innerText = currentWorkoutState.name;
    
    // Clear intervals if any existed
    clearInterval(workoutTimerInterval);
    clearInterval(restTimerInterval);
    hideRestTimerWidget();

    // Start workout timer
    updateTimerDisplay(timerEl, currentWorkoutState.elapsedSeconds);
    workoutTimerInterval = setInterval(() => {
        currentWorkoutState.elapsedSeconds++;
        currentWorkoutState.lastActiveTime = Date.now();
        saveActiveWorkout(currentWorkoutState);
        updateTimerDisplay(timerEl, currentWorkoutState.elapsedSeconds);
    }, 1000);

    // Render exercise logs table
    renderWorkoutExercises(exercisesContainer, showToast);
    
    // Update sets progress initial state
    updateSetsProgress();

    // Setup action buttons
    document.getElementById('btn-finish-workout').onclick = () => {
        // Ensure at least some work is done
        const totalSets = currentWorkoutState.exercises.flatMap(e => e.sets);
        const completedCount = totalSets.filter(s => s.completed).length;

        if (completedCount === 0) {
            if (!confirm('No has marcado ninguna serie como completada. ¿Seguro que quieres finalizar el entrenamiento?')) {
                return;
            }
        } else {
            if (!confirm('¿Deseas finalizar y guardar este entrenamiento?')) {
                return;
            }
        }

        finishActiveWorkout();
        onFinished();
    };

    document.getElementById('btn-cancel-workout').onclick = () => {
        if (confirm('¿Estás seguro de que quieres descartar el entrenamiento actual? Perderás todo el progreso registrado de hoy.')) {
            cancelActiveWorkout();
            onCancelled();
        }
    };

    const btnFinishAndStartNew = document.getElementById('btn-finish-and-start-new');
    if (btnFinishAndStartNew) {
        btnFinishAndStartNew.onclick = () => {
            const totalSets = currentWorkoutState.exercises.flatMap(e => e.sets);
            const completedCount = totalSets.filter(s => s.completed).length;

            if (completedCount === 0) {
                if (!confirm('No has marcado ninguna serie como completada. ¿Seguro que quieres finalizar el entrenamiento?')) {
                    return;
                }
            } else {
                if (!confirm('¿Deseas finalizar y guardar este entrenamiento para iniciar otra rutina?')) {
                    return;
                }
            }

            finishActiveWorkout();
            if (onFinishAndStartNew) {
                onFinishAndStartNew();
            }
        };
    }
}

// Updates duration timer text
function updateTimerDisplay(el, totalSeconds) {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    
    let timeStr = '';
    if (hrs > 0) {
        timeStr += `${hrs.toString().padStart(2, '0')}:`;
    }
    timeStr += `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    el.innerText = timeStr;
}

// Renders the list of exercises inside active workout
function renderWorkoutExercises(container, showToast) {
    container.innerHTML = '';
    
    currentWorkoutState.exercises.forEach((ex, exIdx) => {
        const card = document.createElement('div');
        card.className = 'glass-panel workout-exercise-card';
        
        let rowsHtml = '';
        ex.sets.forEach((set, setIdx) => {
            rowsHtml += `
                <tr class="set-row ${set.completed ? 'completed' : ''}" data-ex-idx="${exIdx}" data-set-idx="${setIdx}">
                    <td class="set-index">${set.setIndex}</td>
                    <td style="color: var(--text-muted); font-size: 13px;">
                        ${set.targetWeight}kg x ${set.targetReps}
                    </td>
                    <td>
                        <input type="number" class="form-input set-input-short input-weight" 
                               value="${set.weight}" min="0" step="0.5" ${set.completed ? 'disabled' : ''}>
                    </td>
                    <td>
                        <input type="number" class="form-input set-input-short input-reps" 
                               value="${set.reps}" min="0" ${set.completed ? 'disabled' : ''}>
                    </td>
                    <td style="text-align: right; width: 45px;">
                        <button class="checkbox-btn ${set.completed ? 'checked' : ''}" title="Completar Serie">
                            <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
                        </button>
                    </td>
                </tr>
            `;
        });

        card.innerHTML = `
            <div class="workout-exercise-header">
                <h3 class="workout-exercise-name">${exIdx + 1}. ${escapeHtml(ex.name)}</h3>
                <span style="font-size: 12px; color: var(--accent-lime);">Descanso: ${ex.rest}s</span>
            </div>
            <table class="set-table">
                <thead>
                    <tr>
                        <th style="text-align: center;">Serie</th>
                        <th>Objetivo</th>
                        <th>Peso (kg)</th>
                        <th>Reps</th>
                        <th style="text-align: right;">Hecho</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
        `;

        // Attach listeners for weight & reps inputs, and checkbox toggle
        const rows = card.querySelectorAll('.set-row');
        rows.forEach(row => {
            const exIndex = parseInt(row.dataset.exIdx);
            const setIndex = parseInt(row.dataset.setIdx);
            const weightInput = row.querySelector('.input-weight');
            const repsInput = row.querySelector('.input-reps');
            const checkBtn = row.querySelector('.checkbox-btn');

            // Save adjustments to reps/weight
            const updateSetValues = () => {
                const w = parseFloat(weightInput.value) || 0;
                const r = parseInt(repsInput.value) || 0;
                currentWorkoutState.exercises[exIndex].sets[setIndex].weight = w;
                currentWorkoutState.exercises[exIndex].sets[setIndex].reps = r;
                saveActiveWorkout(currentWorkoutState);
            };

            weightInput.oninput = updateSetValues;
            repsInput.oninput = updateSetValues;

            // Checkbox trigger
            checkBtn.onclick = () => {
                const isCompleted = !currentWorkoutState.exercises[exIndex].sets[setIndex].completed;
                currentWorkoutState.exercises[exIndex].sets[setIndex].completed = isCompleted;
                
                // Toggle display classes
                if (isCompleted) {
                    row.classList.add('completed');
                    checkBtn.classList.add('checked');
                    weightInput.disabled = true;
                    repsInput.disabled = true;
                    
                    // Show rest timer if set complete and rest seconds > 0
                    if (ex.rest > 0) {
                        startRestTimer(ex.rest, showToast);
                    }
                } else {
                    row.classList.remove('completed');
                    checkBtn.classList.remove('checked');
                    weightInput.disabled = false;
                    repsInput.disabled = false;
                }
                
                saveActiveWorkout(currentWorkoutState);
                updateSetsProgress();
            };
        });

        container.appendChild(card);
    });
}

// Calculate and render active workout progress ratio
function updateSetsProgress() {
    if (!currentWorkoutState) return;
    const totalSets = currentWorkoutState.exercises.flatMap(e => e.sets);
    const completedSets = totalSets.filter(s => s.completed).length;
    const progressText = document.getElementById('workout-sets-progress-text');
    const progressBar = document.getElementById('workout-sets-progress-bar');
    
    if (progressText && progressBar) {
        progressText.innerText = `${completedSets}/${totalSets.length} series`;
        const pct = totalSets.length > 0 ? (completedSets / totalSets.length) * 100 : 0;
        progressBar.style.width = `${pct}%`;
    }
}

// Rest timer countdown module
function startRestTimer(seconds, showToast) {
    clearInterval(restTimerInterval);
    const widget = document.getElementById('rest-timer-widget');
    const counterEl = document.getElementById('rest-timer-count');
    
    let timeLeft = seconds;
    
    const updateDisplay = () => {
        const m = Math.floor(timeLeft / 60);
        const s = timeLeft % 60;
        counterEl.innerText = `${m > 0 ? m + ':' : ''}${s.toString().padStart(2, '0')}`;
    };

    updateDisplay();
    widget.classList.add('show');

    restTimerInterval = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(restTimerInterval);
            hideRestTimerWidget();
            playBeepSound();
            if (showToast) showToast('¡Fin del descanso! Próxima serie.', 'success');
        } else {
            updateDisplay();
        }
    }, 1000);

    // Setup rest widget buttons
    document.getElementById('btn-rest-sub15').onclick = () => {
        timeLeft = Math.max(0, timeLeft - 15);
        if (timeLeft === 0) {
            clearInterval(restTimerInterval);
            hideRestTimerWidget();
        } else {
            updateDisplay();
        }
    };

    document.getElementById('btn-rest-add15').onclick = () => {
        timeLeft += 15;
        updateDisplay();
    };

    document.getElementById('btn-rest-skip').onclick = () => {
        clearInterval(restTimerInterval);
        hideRestTimerWidget();
    };
}

function hideRestTimerWidget() {
    const widget = document.getElementById('rest-timer-widget');
    widget.classList.remove('show');
}

// Finalizes workout, saves to history, and cleans cache
export function finishActiveWorkout() {
    if (!currentWorkoutState) return;
    clearInterval(workoutTimerInterval);
    clearInterval(restTimerInterval);
    hideRestTimerWidget();

    // Compile log object
    const finalLog = {
        routineName: currentWorkoutState.name,
        accent: currentWorkoutState.accent,
        durationSeconds: currentWorkoutState.elapsedSeconds,
        exercises: currentWorkoutState.exercises.map(ex => ({
            name: ex.name,
            sets: ex.sets.map(s => ({
                weight: s.weight,
                reps: s.reps,
                completed: s.completed
            }))
        }))
    };

    addHistoryLog(finalLog);
    clearActiveWorkout();
    currentWorkoutState = null;
}

// Discards active workout
export function cancelActiveWorkout() {
    clearInterval(workoutTimerInterval);
    clearInterval(restTimerInterval);
    hideRestTimerWidget();
    
    clearActiveWorkout();
    currentWorkoutState = null;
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
