import { DROP_TIME, ERUPTION } from "../journeys/chase";
import type { TrackRun } from "../track-run";
import type { Simulation } from "../simulation";

/** Short synthesized cues. The context opens on a user gesture only. */
export class TourSound {
  private ctx?: AudioContext;
  private run?: TrackRun;
  private lastCue=0;
  private strike = -1;
  private capture?:object;
  private beat = -1;
  private lastKey = -1;
  private lastNoteAt = -Infinity;
  private phraseIndex = 0;
  private keys = new Map<number, number>();
  private cues = new Set<string>();
  constructor() {
    const enable = () => {
      if (!window.AudioContext) return;
      this.ctx ??= new AudioContext();
      if (this.ctx.state === "suspended")
        void this.ctx.resume().catch(() => {});
    };
    window.addEventListener("pointerdown", enable);
    window.addEventListener("keydown", enable);
  }
  private play(freq: number, duration: number, volume = 0.024, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const start = ctx.currentTime + delay;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
  private blast() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.8), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let rumble = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / buffer.sampleRate;
      const noise = 2 * Math.random() - 1;
      rumble += (noise - rumble) * 0.075;
      data[i] = 0.25 * (rumble + Math.exp(-12 * t) * noise) * Math.exp(-2.7 * t);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => source.disconnect();
    source.start();
    this.play(63, 1.25, 0.09);
    this.play(42, 1.6, 0.08, 0.08);
  }
  update(sim: Simulation) {
    const run = sim.trackRun;
    if(sim.journey.cue!==this.lastCue){
      this.lastCue=sim.journey.cue;
      const { pitch, fanfare } = sim.journey;
      if(this.lastCue && fanfare) {
        [392,523,659,784,1047].forEach((f,i)=>this.play(f,.8,.054,i*.16));
      } else if(this.lastCue && pitch) {
        this.play(pitch,.55,.074);
        this.play(2*pitch,.27,.026);
      } else if(this.lastCue){ this.play(392,.11); this.play(880,.16,.025,.06); }
    }
    if (run !== this.run) {
      this.run = run;
      this.keys.clear();
      this.lastKey = -1;
      this.lastNoteAt = -Infinity;
      this.phraseIndex = 0;
      this.cues.clear();
      this.beat = -1;
      this.strike = -1;
      this.capture = undefined;
    }
    const chase = sim.journey.chase;
    if (chase && run?.status === "running" && !document.hidden) {
      const strike=chase.storms?.playerStrike;
      if(strike && strike.at!==this.strike){
        this.strike=strike.at;
        this.play(1050,.075,.05);
        this.blast();
      }
      if(chase.capture && chase.capture!==this.capture){
        this.capture=chase.capture;
        if(chase.rail){
          this.play(117,.5,.06);
          this.play(51,.85,.12,.52);
        } else {
          for(let i=1;i<=4;i++){
            this.play(150,.13,.08,i*.55);
            this.play(68,.19,.06,i*.55+.06);
          }
        }
      }
      if (chase.rail && !this.cues.has("whistle")) {
        this.cues.add("whistle");
        for (const freq of [196, 247, 293]) {
          this.play(freq, 0.65, 0.022);
          this.play(freq, 1.4, 0.027, 0.41);
        }
      }
      if (chase.movie >= (chase.rail ? DROP_TIME : ERUPTION) && !this.cues.has("impact")) {
        this.cues.add("impact");
        this.blast();
      }
    }
    if (
      !run?.tour ||
      run.status !== "running" ||
      run.awaitingRespawn ||
      document.hidden
    )
      return;
    const tour = run.tour;
    if (tour.theme.landscape === "works") {
      const beat = Math.floor(run.elapsed * 2);
      if (beat !== this.beat) {
        this.beat = beat;
        this.play(beat % 2 ? 870 : 1250, 0.07, 0.011);
        if (tour.scene === "music" && beat === 0)
          for (let i = 0; i < 12; i++) this.play(523, 0.94, 0.028, i * 0.34);
      }
    }
    if (tour.theme.landscape === "toys")
      for (const { key, at } of sim.pianoPresses()) {
        if ((this.keys.get(key) ?? -1) + 0.21 >= at) continue;
        this.keys.set(key, at);
        if (tour.scene === "music" && this.lastKey !== key) {
          const connected =
            at >= this.lastNoteAt &&
            at - this.lastNoteAt <= 1.6 &&
            Math.abs(key - this.lastKey) === 1;
          this.phraseIndex = connected ? (this.phraseIndex + 1) % 6 : 0;
          this.lastKey = key;
          this.lastNoteAt = at;
          this.play(
            [261.63, 329.63, 392, 440, 493.88, 523.25][this.phraseIndex],
            0.7,
            0.043,
          );
          if (this.phraseIndex === 5)
            for (const note of [261.63, 329.63, 392])
              this.play(note, 1.05, 0.022, 0.06);
        } else this.play(261.63 * 2 ** ((key % 18) / 12), 0.68, 0.043);
      }
    if (tour.theme.landscape === "west" || tour.theme.landscape === "plant") {
      const p = sim.body.translation();
      for (const e of tour.events) {
        if (
          !["rail", "train", "boat"].includes(e.asset) ||
          this.cues.has(e.asset) ||
          Math.hypot(e.pose.x - p.x, e.pose.z - p.z) > 46
        )
          continue;
        this.cues.add(e.asset);
        const f = e.asset === "boat" ? 110 : 466;
        this.play(f, 0.85, 0.048);
        this.play(f * 1.22, 0.88, 0.038, 0.05);
      }
    }
  }
}
