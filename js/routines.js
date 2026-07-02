// Routines.js - Handles editing, creating and listing routines/exercises
import { getRoutines, addOrUpdateRoutine, deleteRoutine, getRoutineById, getHistory } from './store.js';

// Predefined exercise database for the library drawer
const EXERCISE_LIBRARY = [
    { name: "Press de Banca", category: "pecho", sets: 4, reps: 10, weight: 60, rest: 90 },
    { name: "Press Inclinado Mancuernas", category: "pecho", sets: 4, reps: 10, weight: 20, rest: 90 },
    { name: "Aperturas con Mancuernas", category: "pecho", sets: 3, reps: 12, weight: 12, rest: 75 },
    { name: "Cruce de Poleas", category: "pecho", sets: 3, reps: 15, weight: 15, rest: 60 },
    { name: "Fondos en Paralelas", category: "pecho", sets: 3, reps: 10, weight: 0, rest: 90 },
    { name: "Dominadas", category: "espalda", sets: 4, reps: 8, weight: 0, rest: 90 },
    { name: "Remo con Barra", category: "espalda", sets: 4, reps: 10, weight: 50, rest: 90 },
    { name: "Jalón al Pecho", category: "espalda", sets: 4, reps: 10, weight: 45, rest: 75 },
    { name: "Remo en Polea Baja", category: "espalda", sets: 3, reps: 12, weight: 40, rest: 60 },
    { name: "Sentadillas con Barra", category: "piernas", sets: 4, reps: 8, weight: 80, rest: 120 },
    { name: "Prensa de Piernas", category: "piernas", sets: 4, reps: 10, weight: 120, rest: 90 },
    { name: "Peso Muerto Rumano", category: "piernas", sets: 3, reps: 10, weight: 70, rest: 90 },
    { name: "Extensión de Cuádriceps", category: "piernas", sets: 4, reps: 12, weight: 40, rest: 60 },
    { name: "Curl Femoral Tumbado", category: "piernas", sets: 3, reps: 12, weight: 30, rest: 60 },
    { name: "Press Militar Mancuernas", category: "hombros", sets: 4, reps: 8, weight: 16, rest: 90 },
    { name: "Elevaciones Laterales", category: "hombros", sets: 4, reps: 12, weight: 8, rest: 60 },
    { name: "Pájaros", category: "hombros", sets: 3, reps: 12, weight: 8, rest: 60 },
    { name: "Curl de Bíceps con Barra", category: "brazos", sets: 3, reps: 10, weight: 25, rest: 75 },
    { name: "Curl Martillo", category: "brazos", sets: 3, reps: 12, weight: 12, rest: 60 },
    { name: "Extensión Tríceps Polea", category: "brazos", sets: 3, reps: 12, weight: 25, rest: 60 },
    { name: "Press Francés", category: "brazos", sets: 3, reps: 10, weight: 20, rest: 75 },
    { name: "Plancha Abdominal", category: "core", sets: 3, reps: 60, weight: 0, rest: 45 },
    { name: "Elevaciones de Pierna", category: "core", sets: 3, reps: 15, weight: 0, rest: 60 },
    { name: "Crunches Abdominales", category: "core", sets: 3, reps: 20, weight: 0, rest: 45 }
];

// Renders the list of routines in a given container (Dashboard or Management view)
export function renderRoutinesList(container, { onStartWorkout, onEdit, onDelete, showActions = false }) {
    const routines = getRoutines();
    const history = getHistory();
    const todayStr = new Date().toDateString();
    container.innerHTML = '';

    if (routines.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                <p>No tienes rutinas creadas.</p>
                ${!showActions ? '<button id="btn-empty-add-routine" class="btn btn-primary">Crear Primera Rutina</button>' : ''}
            </div>
        `;
        
        const btnEmpty = container.querySelector('#btn-empty-add-routine');
        if (btnEmpty) {
            btnEmpty.addEventListener('click', () => {
                const navBtn = document.querySelector('button[data-view="routines"]');
                if (navBtn) navBtn.click();
                const addBtn = document.getElementById('btn-manage-add-routine');
                if (addBtn) addBtn.click();
            });
        }
        return;
    }

    routines.forEach(routine => {
        const card = document.createElement('div');
        card.className = `glass-panel routine-card ${routine.accent || 'cyan'}`;
        
        const exerciseCount = routine.exercises ? routine.exercises.length : 0;
        
        // Calculate status
        const completedToday = history.some(log => {
            const logDate = new Date(log.date).toDateString();
            return logDate === todayStr && log.routineName === routine.name;
        });

        let statusText = 'Pendiente';
        let statusClass = 'status-pending';

        if (completedToday) {
            statusText = 'Completado';
            statusClass = 'status-completed';
        } else if (routine.duration === 0 || routine.type.toLowerCase().includes('descanso')) {
            statusText = 'Descanso';
            statusClass = 'status-rest';
        }

        // Difficulty circles rendering
        const diffLevel = routine.difficulty || 3;
        const diffStars = '●'.repeat(diffLevel) + '○'.repeat(5 - diffLevel);

        card.innerHTML = `
            <div class="routine-card-header">
                <div>
                    <div class="routine-card-title-row">
                        <h3 class="routine-card-day">${escapeHtml(routine.name)}</h3>
                        <span class="routine-card-type">${escapeHtml(routine.type || 'Fuerza')}</span>
                    </div>
                    <div class="routine-card-stats" style="margin-top: 4px;">
                        <span>${exerciseCount} ejerc.</span>
                        <span>•</span>
                        <span>${routine.duration || 45} min</span>
                        <span>•</span>
                        <span class="routine-difficulty-stars">${diffStars}</span>
                    </div>
                </div>
                <span class="routine-card-status-badge ${statusClass}">${statusText}</span>
            </div>
            
            <!-- Collapsible details preview drawer -->
            <div class="routine-details-drawer" id="drawer-${routine.id}" style="display:none; margin-top: 8px; border-top: 1px solid var(--border-color); padding-top: 8px;">
                <ul style="list-style: none; padding-left: 4px; font-size:12px; color: var(--text-secondary); display:flex; flex-direction:column; gap:4px;">
                    ${routine.exercises ? routine.exercises.map(ex => `
                        <li><span style="color:var(--accent-${routine.accent || 'cyan'}); font-weight:700;">•</span> ${escapeHtml(ex.name)}: ${ex.sets}x${ex.reps} (${ex.weight}kg)</li>
                    `).join('') : '<li>Sin ejercicios</li>'}
                </ul>
            </div>

            <div class="routine-card-actions">
                ${!showActions 
                    ? `
                        <button class="btn btn-primary btn-start-rt" style="flex:1.5;" data-id="${routine.id}">Iniciar</button>
                        <button class="btn btn-secondary btn-view-rt" style="flex:1;" data-id="${routine.id}">Ver Rutina</button>
                      `
                    : `
                        <button class="btn btn-secondary btn-edit-rt" style="flex:1;" data-id="${routine.id}">Editar</button>
                        <button class="btn btn-danger btn-delete-rt" style="padding: 10px;" data-id="${routine.id}">
                            <svg viewBox="0 0 24 24" style="width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2;">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    `
                }
            </div>
        `;

        // Attach listeners
        if (!showActions) {
            card.querySelector('.btn-start-rt').addEventListener('click', () => {
                onStartWorkout(routine.id);
            });
            card.querySelector('.btn-view-rt').addEventListener('click', () => {
                const drawer = card.querySelector(`#drawer-${routine.id}`);
                const btnView = card.querySelector('.btn-view-rt');
                if (drawer.style.display === 'none') {
                    drawer.style.display = 'block';
                    btnView.innerText = 'Ocultar';
                } else {
                    drawer.style.display = 'none';
                    btnView.innerText = 'Ver Rutina';
                }
            });
        } else {
            card.querySelector('.btn-edit-rt').addEventListener('click', () => {
                onEdit(routine.id);
            });
            card.querySelector('.btn-delete-rt').addEventListener('click', () => {
                if (confirm(`¿Estás seguro de que quieres eliminar la rutina "${routine.name}"?`)) {
                    onDelete(routine.id);
                }
            });
        }

        container.appendChild(card);
    });
}

// Initialize the routine editor view behaviors
export function initRoutineEditor(container, { onSave, onSaveAndCreateAnother, onCancel }) {
    const form = container.querySelector('#routine-form');
    const exercisesContainer = container.querySelector('#editor-exercises-container');
    const btnAddExercise = container.querySelector('#btn-add-exercise');
    const btnCancel = container.querySelector('#btn-cancel-routine');

    // Drag and drop listeners
    exercisesContainer.addEventListener('dragover', e => {
        e.preventDefault();
        const afterElement = getDragAfterElement(exercisesContainer, e.clientY);
        const dragging = document.querySelector('.dragging');
        if (dragging) {
            if (afterElement == null) {
                exercisesContainer.appendChild(dragging);
            } else {
                exercisesContainer.insertBefore(dragging, afterElement);
            }
        }
    });

    // Add exercise button handler
    btnAddExercise.onclick = () => {
        addExerciseFormCard(exercisesContainer);
    };

    const getFormDataAndSave = () => {
        const id = container.querySelector('#edit-routine-id').value;
        const name = container.querySelector('#routine-name').value.trim();
        const type = container.querySelector('#routine-type').value.trim();
        const duration = parseInt(container.querySelector('#routine-duration').value) || 45;
        const difficulty = parseInt(container.querySelector('#routine-difficulty').value) || 3;
        const accent = container.querySelector('#routine-accent').value;
        
        if (!name) {
            alert('Por favor, introduce el nombre del día.');
            return null;
        }
        if (!type) {
            alert('Por favor, introduce el enfoque / grupo muscular.');
            return null;
        }

        // Grab exercises list
        const exerciseCards = exercisesContainer.querySelectorAll('.exercise-form-card');
        const exercises = [];
        
        let exercisesValid = true;
        exerciseCards.forEach(card => {
            const exNameInput = card.querySelector('.ex-name');
            const exName = exNameInput.value.trim();
            if (!exName) {
                exercisesValid = false;
                exNameInput.focus();
            }
            exercises.push({
                id: card.dataset.id || 'ex-' + Date.now() + Math.random().toString(36).substr(2, 5),
                name: exName,
                sets: parseInt(card.querySelector('.ex-sets').value) || 4,
                reps: parseInt(card.querySelector('.ex-reps').value) || 10,
                weight: parseFloat(card.querySelector('.ex-weight').value) || 0,
                rest: parseInt(card.querySelector('.ex-rest').value) || 90
            });
        });

        if (!exercisesValid) {
            alert('Por favor, rellena los nombres de todos los ejercicios.');
            return null;
        }

        if (exercises.length === 0) {
            alert('Debes agregar al menos un ejercicio a la rutina.');
            return null;
        }

        const routine = {
            id: id || null,
            name,
            type,
            duration,
            difficulty,
            accent,
            exercises
        };

        return addOrUpdateRoutine(routine);
    };

    // Form submit handler
    form.onsubmit = (e) => {
        e.preventDefault();
        const saved = getFormDataAndSave();
        if (saved && onSave) {
            onSave(saved);
        }
    };

    // Guardar y Crear Otra button handler
    const btnSaveAndCreateNew = container.querySelector('#btn-save-and-create-new-routine');
    if (btnSaveAndCreateNew) {
        btnSaveAndCreateNew.onclick = (e) => {
            e.preventDefault();
            const saved = getFormDataAndSave();
            if (saved && onSaveAndCreateAnother) {
                onSaveAndCreateAnother(saved);
            }
        };
    }

    btnCancel.onclick = () => {
        onCancel();
    };

    // Setup exercise library drawer
    initLibraryDrawer(exercisesContainer);
}

// Drag & drop helper algorithm
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.exercise-form-card:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, member: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).member;
}

// Opens the editor, filling fields if editing, resetting if creating new
export function openRoutineEditor(container, routineId = null) {
    const form = container.querySelector('#routine-form');
    const title = container.querySelector('#editor-view-title');
    const inputId = container.querySelector('#edit-routine-id');
    const inputName = container.querySelector('#routine-name');
    const inputType = container.querySelector('#routine-type');
    const inputDuration = container.querySelector('#routine-duration');
    const selectDifficulty = container.querySelector('#routine-difficulty');
    const selectAccent = container.querySelector('#routine-accent');
    const exercisesContainer = container.querySelector('#editor-exercises-container');

    form.reset();
    exercisesContainer.innerHTML = '';

    if (routineId) {
        title.innerText = 'Editar Rutina';
        const routine = getRoutineById(routineId);
        if (routine) {
            inputId.value = routine.id;
            inputName.value = routine.name;
            inputType.value = routine.type || '';
            inputDuration.value = routine.duration || 45;
            selectDifficulty.value = routine.difficulty || 3;
            selectAccent.value = routine.accent || 'cyan';
            
            if (routine.exercises && routine.exercises.length > 0) {
                routine.exercises.forEach(ex => {
                    addExerciseFormCard(exercisesContainer, ex);
                });
            } else {
                addExerciseFormCard(exercisesContainer);
            }
        }
    } else {
        title.innerText = 'Crear Rutina';
        inputId.value = '';
        inputType.value = '';
        inputDuration.value = 45;
        selectDifficulty.value = 3;
        selectAccent.value = 'cyan';
        addExerciseFormCard(exercisesContainer);
    }
}

// Appends an exercise element to the creator/editor form
function addExerciseFormCard(container, data = null) {
    const card = document.createElement('div');
    card.className = 'exercise-form-card';
    card.dataset.id = data ? data.id : '';
    card.draggable = true;
    
    card.innerHTML = `
        <div class="drag-handle">⋮⋮</div>
        <button type="button" class="btn btn-icon-only btn-remove" title="Eliminar ejercicio" style="position: absolute; top: 10px; right: 10px; padding: 4px;">
            <svg viewBox="0 0 24 24" style="width: 18px; height: 18px; stroke: var(--accent-rose); fill: none; stroke-width: 2.5;">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
        </button>
        <div class="form-group" style="padding-left: 20px; padding-right: 20px; margin-bottom: 8px;">
            <label class="form-label" style="font-size:11px;">Nombre del Ejercicio</label>
            <input type="text" class="form-input ex-name" placeholder="Ej: Press de Banca" value="${data ? escapeHtml(data.name) : ''}" required>
        </div>
        <div class="exercise-row-inputs" style="padding-left: 20px; padding-right: 20px;">
            <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px;">Sets</label>
                <input type="number" class="form-input ex-sets" min="1" max="25" value="${data ? data.sets : 4}" required>
            </div>
            <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px;">Reps</label>
                <input type="number" class="form-input ex-reps" min="1" max="100" value="${data ? data.reps : 10}" required>
            </div>
            <div class="form-group" style="margin-bottom:0;">
                <label class="form-label" style="font-size:11px;">Peso (kg)</label>
                <input type="number" class="form-input ex-weight" min="0" max="1000" step="0.5" value="${data ? data.weight : 0}" required>
            </div>
        </div>
        <div class="form-group" style="margin-top: 8px; margin-bottom: 0; padding-left: 20px; padding-right: 20px;">
            <label class="form-label" style="font-size:11px;">Descanso (segundos)</label>
            <input type="number" class="form-input ex-rest" min="0" max="600" step="5" value="${data ? data.rest : 90}" required>
        </div>
    `;

    // Native Drag and drop handlers
    card.addEventListener('dragstart', () => {
        card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
    });

    // Handle remove button click
    card.querySelector('.btn-remove').onclick = () => {
        const cardsCount = container.querySelectorAll('.exercise-form-card').length;
        if (cardsCount > 1) {
            card.remove();
        } else {
            alert('La rutina debe tener al menos un ejercicio.');
        }
    };

    container.appendChild(card);
}

// Initialise the library filter tags and list search functionality
function initLibraryDrawer(exercisesContainer) {
    const searchInput = document.getElementById('lib-search');
    const tagsContainer = document.getElementById('lib-tags');
    const resultsContainer = document.getElementById('lib-results');
    
    if (!searchInput || !tagsContainer || !resultsContainer) return;

    let activeCat = 'all';
    let searchQuery = '';

    const renderLibraryItems = () => {
        resultsContainer.innerHTML = '';
        
        const filtered = EXERCISE_LIBRARY.filter(item => {
            const matchesCat = activeCat === 'all' || item.category === activeCat;
            const matchesQuery = item.name.toLowerCase().includes(searchQuery.toLowerCase());
            return matchesCat && matchesQuery;
        });

        if (filtered.length === 0) {
            resultsContainer.innerHTML = `<span style="grid-column: span 2; font-size:11px; color: var(--text-muted); text-align:center; padding: 12px 0;">No se encontraron resultados</span>`;
            return;
        }

        filtered.forEach(item => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'lib-add-btn';
            btn.innerText = `+ ${item.name}`;
            btn.onclick = () => {
                addExerciseFormCard(exercisesContainer, item);
                // Trigger toast notification inside open context
                const message = `"${item.name}" agregado.`;
                const container = document.getElementById('toast-container');
                const toast = document.createElement('div');
                toast.className = `toast info`;
                toast.innerHTML = `<svg viewBox="0 0 24 24" style="width: 20px; height: 20px; stroke: var(--accent-cyan); fill: none; stroke-width: 2.5;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg> <span>${message}</span>`;
                container.appendChild(toast);
                setTimeout(() => {
                    toast.style.animation = 'fadeIn 0.3s ease reverse forwards';
                    setTimeout(() => toast.remove(), 300);
                }, 1500);
            };
            resultsContainer.appendChild(btn);
        });
    };

    // Filter tags click handlers
    const tags = tagsContainer.querySelectorAll('.lib-tag');
    tags.forEach(tag => {
        tag.onclick = () => {
            tags.forEach(t => t.classList.remove('active'));
            tag.classList.add('active');
            activeCat = tag.dataset.cat;
            renderLibraryItems();
        };
    });

    // Search input handler
    searchInput.oninput = (e) => {
        searchQuery = e.target.value.trim();
        renderLibraryItems();
    };

    // Initial render
    renderLibraryItems();
}

// Secure HTML encoding helper
function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
