// Store.js - Local Storage Management and Persistence

const STORAGE_KEYS = {
    ROUTINES: 'flexgym_routines',
    HISTORY: 'flexgym_history',
    ACTIVE_WORKOUT: 'flexgym_active_workout',
    USER_PROFILE: 'flexgym_user_profile',
    SAVED_PROGRAMS: 'flexgym_saved_programs',
    ACTIVE_PROGRAM: 'flexgym_active_program',
};

// Initial default routines if storage is empty
const DEFAULT_ROUTINES = [
    {
        id: 'default-lunes',
        name: 'Lunes',
        type: 'Pecho & Tríceps',
        accent: 'cyan',
        duration: 45,
        difficulty: 3,
        exercises: [
            { id: 'ex-lunes-1', name: 'Press de Banca', sets: 4, reps: 10, weight: 60, rest: 90 },
            { id: 'ex-lunes-2', name: 'Press Inclinado con Mancuernas', sets: 4, reps: 10, weight: 20, rest: 90 },
            { id: 'ex-lunes-3', name: 'Extensión de Tríceps en Polea', sets: 3, reps: 12, weight: 25, rest: 60 }
        ]
    },
    {
        id: 'default-martes',
        name: 'Martes',
        type: 'Espalda & Bíceps',
        accent: 'lime',
        duration: 50,
        difficulty: 4,
        exercises: [
            { id: 'ex-martes-1', name: 'Dominadas', sets: 4, reps: 8, weight: 0, rest: 90 },
            { id: 'ex-martes-2', name: 'Remo con Barra', sets: 4, reps: 10, weight: 50, rest: 90 },
            { id: 'ex-martes-3', name: 'Curl de Bíceps con Mancuernas', sets: 3, reps: 12, weight: 12, rest: 60 }
        ]
    },
    {
        id: 'default-miercoles',
        name: 'Miércoles',
        type: 'Descanso Activo',
        accent: 'orange',
        duration: 30,
        difficulty: 1,
        exercises: [
            { id: 'ex-miercoles-1', name: 'Caminata Ligera', sets: 1, reps: 1, weight: 0, rest: 0 },
            { id: 'ex-miercoles-2', name: 'Estiramiento General', sets: 1, reps: 1, weight: 0, rest: 0 }
        ]
    },
    {
        id: 'default-jueves',
        name: 'Jueves',
        type: 'Pierna Completa',
        accent: 'rose',
        duration: 60,
        difficulty: 5,
        exercises: [
            { id: 'ex-jueves-1', name: 'Sentadillas con Barra', sets: 4, reps: 8, weight: 80, rest: 120 },
            { id: 'ex-jueves-2', name: 'Prensa de Piernas', sets: 4, reps: 10, weight: 120, rest: 90 },
            { id: 'ex-jueves-3', name: 'Peso Muerto Rumano', sets: 3, reps: 10, weight: 70, rest: 90 }
        ]
    },
    {
        id: 'default-viernes',
        name: 'Viernes',
        type: 'Hombros & Abdomen',
        accent: 'cyan',
        duration: 45,
        difficulty: 3,
        exercises: [
            { id: 'ex-viernes-1', name: 'Press Militar con Mancuernas', sets: 4, reps: 10, weight: 16, rest: 90 },
            { id: 'ex-viernes-2', name: 'Elevaciones Laterales', sets: 4, reps: 12, weight: 8, rest: 60 },
            { id: 'ex-viernes-3', name: 'Elevación de Piernas Colgado', sets: 3, reps: 15, weight: 0, rest: 60 }
        ]
    },
    {
        id: 'default-sabado',
        name: 'Sábado',
        type: 'Cardio & Core',
        accent: 'lime',
        duration: 35,
        difficulty: 2,
        exercises: [
            { id: 'ex-sabado-1', name: 'Plancha Abdominal', sets: 3, reps: 60, weight: 0, rest: 45 },
            { id: 'ex-sabado-2', name: 'Correr en Cinta', sets: 1, reps: 1, weight: 0, rest: 0 }
        ]
    },
    {
        id: 'default-domingo',
        name: 'Domingo',
        type: 'Descanso Completo',
        accent: 'orange',
        duration: 0,
        difficulty: 1,
        exercises: [
            { id: 'ex-domingo-1', name: 'Meditación', sets: 1, reps: 1, weight: 0, rest: 0 }
        ]
    }
];

// Helper to safely parse localStorage items
function getLocalItem(key, defaultValue) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
        console.error(`Error reading ${key} from localStorage:`, e);
        return defaultValue;
    }
}

// Helper to save to localStorage
function setLocalItem(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.error(`Error saving ${key} to localStorage:`, e);
    }
}

export function getRoutines() {
    let routines = getLocalItem(STORAGE_KEYS.ROUTINES, null);
    
    // Check if the user has old default routines or routines without the extended fields.
    // If they do, reset to the new weekday defaults so it renders Lunes-Domingo.
    if (routines && Array.isArray(routines)) {
        const hasNewDefaults = routines.some(r => r.id && r.id.startsWith('default-lunes'));
        const hasExtendedFields = routines.every(r => 'type' in r && 'difficulty' in r && 'duration' in r);
        if (!hasNewDefaults || routines.length !== 7 || !hasExtendedFields) {
            routines = null;
        }
    }

    if (!routines) {
        routines = DEFAULT_ROUTINES;
        setLocalItem(STORAGE_KEYS.ROUTINES, routines);
    }
    return routines;
}

export function saveRoutines(routines) {
    setLocalItem(STORAGE_KEYS.ROUTINES, routines);
}

export function getRoutineById(id) {
    const routines = getRoutines();
    return routines.find(r => r.id === id);
}

export function addOrUpdateRoutine(routine) {
    const routines = getRoutines();
    if (!routine.id) {
        routine.id = 'rt-' + Date.now();
        routines.push(routine);
    } else {
        const index = routines.findIndex(r => r.id === routine.id);
        if (index !== -1) {
            routines[index] = routine;
        } else {
            routines.push(routine);
        }
    }
    saveRoutines(routines);
    return routine;
}

export function deleteRoutine(id) {
    const routines = getRoutines();
    const filtered = routines.filter(r => r.id !== id);
    saveRoutines(filtered);
}

// --- Saved Programs (collections of routines) ---
export function getSavedPrograms() {
    return getLocalItem(STORAGE_KEYS.SAVED_PROGRAMS, []);
}

export function saveProgramsList(programs) {
    setLocalItem(STORAGE_KEYS.SAVED_PROGRAMS, programs);
}

export function getActiveProgramName() {
    return getLocalItem(STORAGE_KEYS.ACTIVE_PROGRAM, null);
}

export function setActiveProgramName(name) {
    setLocalItem(STORAGE_KEYS.ACTIVE_PROGRAM, name);
}

// Save current routines as a named program, then reset to defaults
export function saveCurrentProgramAndReset(programName) {
    const currentRoutines = getRoutines();
    const programs = getSavedPrograms();

    const newProgram = {
        id: 'prog-' + Date.now(),
        name: programName.trim(),
        savedAt: new Date().toISOString(),
        routines: JSON.parse(JSON.stringify(currentRoutines))
    };

    programs.push(newProgram);
    saveProgramsList(programs);

    // Reset routines to defaults
    saveRoutines(JSON.parse(JSON.stringify(DEFAULT_ROUTINES)));
    setActiveProgramName(null);

    return newProgram;
}

// Load a saved program into the active routines
export function loadProgram(programId) {
    const programs = getSavedPrograms();
    const program = programs.find(p => p.id === programId);
    if (!program) return null;

    saveRoutines(JSON.parse(JSON.stringify(program.routines)));
    setActiveProgramName(program.name);
    return program;
}

// Delete a saved program
export function deleteProgram(programId) {
    const programs = getSavedPrograms();
    const filtered = programs.filter(p => p.id !== programId);
    saveProgramsList(filtered);
}

// Get the default routines (exposed for reference)
export function getDefaultRoutines() {
    return JSON.parse(JSON.stringify(DEFAULT_ROUTINES));
}

// --- History ---
export function getHistory() {
    return getLocalItem(STORAGE_KEYS.HISTORY, []);
}

export function saveHistory(history) {
    setLocalItem(STORAGE_KEYS.HISTORY, history);
}

export function addHistoryLog(workoutLog) {
    const history = getHistory();
    // Add date details
    const dateObj = new Date();
    workoutLog.id = 'log-' + Date.now();
    workoutLog.date = dateObj.toISOString();
    workoutLog.formattedDate = dateObj.toLocaleDateString('es-ES', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    history.unshift(workoutLog); // Newest first
    saveHistory(history);
    return workoutLog;
}

export function clearHistory() {
    saveHistory([]);
}

// --- Active Workout State ---
export function getActiveWorkout() {
    return getLocalItem(STORAGE_KEYS.ACTIVE_WORKOUT, null);
}

export function saveActiveWorkout(workoutState) {
    setLocalItem(STORAGE_KEYS.ACTIVE_WORKOUT, workoutState);
}

export function clearActiveWorkout() {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_WORKOUT);
}

// --- User Profile & Gamification ---
export function getUserProfile() {
    const defaultProfile = {
        name: 'Ethan',
        xp: 750
    };
    return getLocalItem(STORAGE_KEYS.USER_PROFILE, defaultProfile);
}

export function saveUserProfile(profile) {
    setLocalItem(STORAGE_KEYS.USER_PROFILE, profile);
}

export function addXP(amount) {
    const profile = getUserProfile();
    const prevXP = profile.xp;
    const prevLevel = Math.floor(prevXP / 1000) + 1;
    
    profile.xp += amount;
    const newXP = profile.xp;
    const newLevel = Math.floor(newXP / 1000) + 1;
    
    saveUserProfile(profile);
    
    return {
        previousXP: prevXP,
        newXP: newXP,
        previousLevel: prevLevel,
        newLevel: newLevel,
        levelUp: newLevel > prevLevel
    };
}

// --- Export / Import ---
export function exportAllData() {
    const data = {
        routines: getRoutines(),
        history: getHistory(),
        profile: getUserProfile()
    };
    return JSON.stringify(data, null, 2);
}

export function importAllData(jsonString) {
    try {
        const parsed = JSON.parse(jsonString);
        if (parsed && Array.isArray(parsed.routines) && Array.isArray(parsed.history)) {
            saveRoutines(parsed.routines);
            saveHistory(parsed.history);
            if (parsed.profile) {
                saveUserProfile(parsed.profile);
            }
            return true;
        }
        return false;
    } catch (e) {
        console.error('Error importing data:', e);
        return false;
    }
}

// --- Statistics Helpers ---
export function getStats() {
    const history = getHistory();
    const totalWorkouts = history.length;
    
    let totalDurationSeconds = 0;
    let totalWeightLifted = 0;
    let streak = 0;
    let maxStreak = 0;
    
    if (totalWorkouts > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const workoutDates = new Set(history.map(log => {
            const d = new Date(log.date);
            return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
        }));
        
        // Sum weights and duration
        history.forEach(log => {
            totalDurationSeconds += (log.durationSeconds || 0);
            if (log.exercises) {
                log.exercises.forEach(ex => {
                    if (ex.sets) {
                        ex.sets.forEach(set => {
                            if (set.completed) {
                                totalWeightLifted += (set.weight || 0) * (set.reps || 0);
                            }
                        });
                    }
                });
            }
        });
        
        // Current streak
        const dateStrToday = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        const dateStrYesterday = `${yesterday.getFullYear()}-${yesterday.getMonth() + 1}-${yesterday.getDate()}`;
        
        let checkDate = null;
        if (workoutDates.has(dateStrToday)) {
            checkDate = today;
        } else if (workoutDates.has(dateStrYesterday)) {
            checkDate = yesterday;
        }
        
        if (checkDate) {
            const tempCheck = new Date(checkDate);
            while (true) {
                const dateStr = `${tempCheck.getFullYear()}-${tempCheck.getMonth() + 1}-${tempCheck.getDate()}`;
                if (workoutDates.has(dateStr)) {
                    streak++;
                    tempCheck.setDate(tempCheck.getDate() - 1);
                } else {
                    break;
                }
            }
        }
        
        // Max streak calculation
        const datesArray = Array.from(workoutDates).map(dStr => {
            const [y, m, d] = dStr.split('-').map(Number);
            return new Date(y, m - 1, d).getTime();
        }).sort((a, b) => b - a); // descending
        
        if (datesArray.length > 0) {
            let tempStreak = 1;
            maxStreak = 1;
            for (let i = 0; i < datesArray.length - 1; i++) {
                const diffTime = datesArray[i] - datesArray[i+1];
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays === 1) {
                    tempStreak++;
                    maxStreak = Math.max(maxStreak, tempStreak);
                } else if (diffDays > 1) {
                    tempStreak = 1;
                }
            }
        }
    }
    
    return {
        totalWorkouts,
        streak,
        totalDurationSeconds,
        totalWeightLifted,
        maxStreak
    };
}

