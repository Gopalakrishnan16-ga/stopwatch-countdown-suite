
export class Stopwatch {

    constructor(onTick) {
        this.onTick = onTick;
        this.elapsed = 0;
        this.startedAt = null;
        this.intervalId = null;
        this.laps = [];
    }

    get isRunning() {
        return this.intervalId !== null;
    }

    getElapsed() {
        return this.isRunning
            ? this.elapsed + performance.now() - this.startedAt
            : this.elapsed;
    }

    start() {
        if (this.isRunning) return;

        this.startedAt = performance.now();

        this.intervalId = setInterval(() => {
            this.onTick(this.getElapsed());
        }, 31);
    }

    pause() {
        if (!this.isRunning) return;

        this.elapsed = this.getElapsed();

        clearInterval(this.intervalId);

        this.intervalId = null;
        this.startedAt = null;

        this.onTick(this.elapsed);
    }

    reset() {
        this.pause();

        this.elapsed = 0;
        this.laps = [];

        this.onTick(0);
    }

    recordLap() {
        if (!this.isRunning && this.elapsed === 0) {
            return null;
        }

        const lapTime = this.getElapsed();

        const previous = this.laps.length
            ? this.laps[this.laps.length - 1].total
            : 0;

        const lap = {
            number: this.laps.length + 1,
            duration: lapTime - previous,
            total: lapTime
        };

        this.laps.push(lap);

        return lap;
    }
}
