
export class Countdown {

    constructor(onTick, onComplete) {
        this.onTick = onTick;
        this.onComplete = onComplete;

        this.remaining = 0;
        this.total = 0;
        this.deadline = null;
        this.intervalId = null;
    }

    get isRunning() {
        return this.intervalId !== null;
    }

    setDuration(milliseconds) {
        if (this.isRunning) return false;

        this.total = Math.max(0, milliseconds);
        this.remaining = this.total;

        this.onTick(this.remaining, this.total);

        return true;
    }

    start() {
        if (this.isRunning || this.remaining <= 0) {
            return false;
        }

        this.deadline = Date.now() + this.remaining;

        this.intervalId = setInterval(() => {
            this.update();
        }, 100);

        this.update();

        return true;
    }

    update() {
        this.remaining = Math.max(
            0,
            this.deadline - Date.now()
        );

        this.onTick(this.remaining, this.total);

        if (this.remaining <= 0) {
            clearInterval(this.intervalId);

            this.intervalId = null;
            this.deadline = null;

            this.onComplete();
        }
    }

    pause() {
        if (!this.isRunning) return;

        this.remaining = Math.max(
            0,
            this.deadline - Date.now()
        );

        clearInterval(this.intervalId);

        this.intervalId = null;
        this.deadline = null;

        this.onTick(this.remaining, this.total);
    }

    reset() {
        this.pause();

        this.remaining = this.total;

        this.onTick(this.remaining, this.total);
    }
}
