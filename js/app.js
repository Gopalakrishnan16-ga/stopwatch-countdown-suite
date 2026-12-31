
import { Stopwatch } from './stopwatch.js';
import { Countdown } from './countdown.js';

const $ = selector => document.querySelector(selector);

const display = $('#timeDisplay');
const subtitle = $('#timeSubtitle');
const status = $('#timerStatus');

const startButton = $('#startButton');
const resetButton = $('#resetButton');
const lapButton = $('#lapButton');

const hoursInput = $('#hoursInput');
const minutesInput = $('#minutesInput');
const secondsInput = $('#secondsInput');

let mode = 'stopwatch';
let toastTimeout;
let soundEnabled = true;
let audioContext;

const formatTime = (milliseconds, hundredths = true) => {

    const centiseconds = Math.floor(milliseconds / 10);
    const seconds = Math.floor(centiseconds / 100);

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const fraction = centiseconds % 100;

    const base = hours > 0
        ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
        : `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return hundredths
        ? `${base}.${String(fraction).padStart(2, '0')}`
        : base;
};

const showToast = message => {

    const toast = $('#toast');

    toast.textContent = message;
    toast.classList.add('show');

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 2400);
};

const playSound = () => {

    if (!soundEnabled) return;

    try {
        audioContext ||= new (
            window.AudioContext || window.webkitAudioContext
        )();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = 'sine';

        oscillator.frequency.setValueAtTime(
            660, audioContext.currentTime
        );

        oscillator.frequency.setValueAtTime(
            880, audioContext.currentTime + 0.18
        );

        gain.gain.setValueAtTime(
            0.0001, audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.15, audioContext.currentTime + 0.03
        );

        gain.gain.exponentialRampToValueAtTime(
            0.0001, audioContext.currentTime + 0.55
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.58);

    } catch (error) {
        console.warn('Audio unavailable:', error);
    }
};

const getHistory = () => {

    try {
        const history = JSON.parse(
            localStorage.getItem('chrono-session-history') || '[]'
        );

        return Array.isArray(history) ? history : [];

    } catch {
        return [];
    }
};

const saveHistory = entry => {

    const history = [
        entry,
        ...getHistory()
    ].slice(0, 12);

    localStorage.setItem(
        'chrono-session-history',
        JSON.stringify(history)
    );

    renderHistory();
};

const renderHistory = () => {

    const history = getHistory();
    const historyList = $('#historyList');

    historyList.replaceChildren();

    if (!history.length) {
        const empty = document.createElement('p');

        empty.className = 'empty-state';
        empty.textContent = 'No sessions yet.';

        historyList.append(empty);
        return;
    }

    history.forEach(entry => {

        const item = document.createElement('article');
        item.className = 'history-item';

        const details = document.createElement('div');

        const title = document.createElement('strong');
        title.textContent = entry.mode;

        const date = document.createElement('small');
        date.textContent = new Date(
            entry.createdAt
        ).toLocaleString();

        const duration = document.createElement('span');
        duration.className = 'history-time';
        duration.textContent = entry.duration;

        details.append(title, date);
        item.append(details, duration);

        historyList.append(item);
    });
};

const updateDisplay = (milliseconds, total = 0) => {

    const [whole, fraction] = formatTime(milliseconds).split('.');

    display.replaceChildren(document.createTextNode(whole));

    const decimal = document.createElement('span');

    decimal.className = 'milliseconds';
    decimal.textContent = `.${fraction}`;

    display.append(decimal);

    if (mode === 'countdown') {

        const progress = total > 0
            ? milliseconds / total
            : 0;

        const circumference = 2 * Math.PI * 137;

        $('#progressRing').style.strokeDasharray = circumference;

        $('#progressRing').style.strokeDashoffset =
            circumference * (1 - progress);
    }
};

const stopwatch = new Stopwatch(elapsed => {
    updateDisplay(elapsed);
});

const countdown = new Countdown(

    (remaining, total) => {
        updateDisplay(remaining, total);
    },

    () => {

        setRunningUI(false);

        status.textContent = 'COMPLETE';

        subtitle.textContent = 'Time is up! Well done.';

        $('#sessionStat').textContent = 'Complete';

        saveHistory({
            mode: 'Countdown',
            duration: formatTime(countdown.total, false),
            createdAt: Date.now()
        });

        playSound();

        showToast('Countdown complete!');

        if (
            'Notification' in window &&
            Notification.permission === 'granted'
        ) {
            new Notification('Chrono timer complete', {
                body: 'Your countdown has finished.'
            });
        }
    }
);

const activeTimer = () => {
    return mode === 'stopwatch'
        ? stopwatch
        : countdown;
};

const setRunningUI = running => {

    $('#startText').textContent = running ? 'Pause' : 'Start';

    $('#startIcon').textContent = running ? 'Ⅱ' : '▶';

    status.textContent = running ? 'RUNNING' : 'PAUSED';

    status.classList.toggle('running', running);

    $('#sessionStat').textContent =
        running ? 'Running' : 'Paused';

    lapButton.disabled =
        mode !== 'stopwatch' || !running;
};

const updateStats = () => {

    $('#currentModeStat').textContent =
        mode === 'stopwatch' ? 'Stopwatch' : 'Countdown';

    $('#lapCountStat').textContent = stopwatch.laps.length;

    const best = stopwatch.laps.length
        ? Math.min(...stopwatch.laps.map(lap => lap.duration))
        : null;

    $('#bestLapStat').textContent =
        best === null ? '--:--' : formatTime(best, false);
};

const readCountdownInputs = () => {

    const h = Math.min(99, Math.max(0, Number(hoursInput.value) || 0));
    const m = Math.min(59, Math.max(0, Number(minutesInput.value) || 0));
    const s = Math.min(59, Math.max(0, Number(secondsInput.value) || 0));

    hoursInput.value = h;
    minutesInput.value = m;
    secondsInput.value = s;

    return (h * 3600 + m * 60 + s) * 1000;
};

const setMode = nextMode => {

    if (mode === nextMode) return;

    if (stopwatch.isRunning) stopwatch.pause();
    if (countdown.isRunning) countdown.pause();

    mode = nextMode;

    document.querySelectorAll('.mode-button').forEach(button => {

        const selected = button.dataset.mode === mode;

        button.classList.toggle('active', selected);
        button.setAttribute('aria-pressed', String(selected));
    });

    const isCountdown = mode === 'countdown';

    $('#countdownInputs').classList.toggle(
        'hidden',
        !isCountdown
    );

    $('#timeLabel').textContent =
        isCountdown ? 'TIME REMAINING' : 'ELAPSED TIME';

    $('#timerHeading').textContent =
        isCountdown ? 'Countdown' : 'Stopwatch';

    $('#modeEyebrow').textContent =
        isCountdown ? 'FOCUS & FINISH' : 'PRECISION TRACKING';

    subtitle.textContent =
        isCountdown ? 'Set a duration to begin' : 'Ready when you are';

    status.textContent = 'IDLE';

    status.classList.remove('running');

    $('#sessionStat').textContent = 'Ready';

    $('#startText').textContent = 'Start';
    $('#startIcon').textContent = '▶';

    lapButton.disabled = isCountdown;

    if (isCountdown) {
        countdown.setDuration(readCountdownInputs());
    } else {
        stopwatch.reset();
    }

    updateStats();
};

document.querySelectorAll('.mode-button').forEach(button => {

    button.addEventListener('click', () => {
        setMode(button.dataset.mode);
    });
});

startButton.addEventListener('click', () => {

    const timer = activeTimer();

    if (timer.isRunning) {

        timer.pause();

        setRunningUI(false);

        return;
    }

    if (mode === 'countdown' && timer.remaining <= 0) {

        const duration = readCountdownInputs();

        if (duration <= 0) {
            showToast('Enter a duration greater than zero.');
            return;
        }

        timer.setDuration(duration);
    }

    if (
        mode === 'countdown' &&
        'Notification' in window &&
        Notification.permission === 'default'
    ) {
        Notification.requestPermission().catch(() => {});
    }

    const started = mode === 'stopwatch'
        ? (timer.start(), true)
        : timer.start();

    if (!started) return;

    setRunningUI(true);

    subtitle.textContent =
        mode === 'stopwatch'
            ? 'You are on the clock'
            : 'Stay focused. You have this.';
});

resetButton.addEventListener('click', () => {

    activeTimer().reset();

    status.textContent = 'IDLE';

    status.classList.remove('running');

    subtitle.textContent = 'Timer reset';

    $('#sessionStat').textContent = 'Ready';

    $('#startText').textContent = 'Start';
    $('#startIcon').textContent = '▶';

    lapButton.disabled = mode !== 'stopwatch';

    updateStats();
});

lapButton.addEventListener('click', () => {

    if (mode !== 'stopwatch' || !stopwatch.isRunning) {
        return;
    }

    const lap = stopwatch.recordLap();

    if (!lap) return;

    updateStats();

    showToast(
        `Lap ${lap.number} recorded · ${formatTime(lap.duration)}`
    );

    saveHistory({
        mode: `Stopwatch · Lap ${lap.number}`,
        duration: formatTime(lap.duration),
        createdAt: Date.now()
    });
});

[hoursInput, minutesInput, secondsInput].forEach(input => {

    input.addEventListener('change', () => {

        if (mode !== 'countdown' || countdown.isRunning) {
            return;
        }

        countdown.setDuration(readCountdownInputs());

        status.textContent = 'IDLE';
    });
});

$('#clearHistoryButton').addEventListener('click', () => {

    localStorage.removeItem('chrono-session-history');

    renderHistory();

    showToast('Session history cleared.');
});

renderHistory();
updateStats();
