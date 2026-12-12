// Music box arrangement of "Silent Night" by Franz Xaver Gruber (1818).
(() => {
  'use strict';
  let ctx, master, score, playing = false, timer, token = 0;
  const beat = 0.2, cycle = 12 * 12 * beat;

  // Each partial rings for a different length of time, like a struck metal tine.
  function note(bus, key, time, amp, life, bell = true) {
    const c = bus.context, hz = 440 * 2 ** ((key - 69) / 12);
    const tones = bell
      ? [[1, 1, 1], [2.002, .2, .46], [2.765, .09, .22], [5.4, .038, .09]]
      : [[1, 1, 1], [2, .15, .57], [3, .06, .32]];
    for (const [ratio, level, decay] of tones) {
      const osc = c.createOscillator(), env = c.createGain();
      osc.frequency.value = hz * ratio;
      const end = time + life * decay;
      env.gain.setValueAtTime(0, time);
      env.gain.linearRampToValueAtTime(amp * level, time + (bell ? .006 : .036));
      env.gain.exponentialRampToValueAtTime(amp * level * .001, end);
      osc.connect(env).connect(bus);
      osc.start(time);
      osc.stop(end);
    }
  }

  // Render a single cycle away from the animation thread. Fold the final
  // decays into the opening so that even a backgrounded tab loops cleanly.
  async function arrange() {
    const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const rate = 24000, length = Math.round(rate * cycle);
    const render = new Offline(2, length + 4 * rate, rate);
    const line = pos => {
      if (!render.createStereoPanner) return render.destination;
      const pan = render.createStereoPanner();
      pan.pan.value = pos;
      pan.connect(render.destination);
      return pan;
    };
    const melody = line(.12), bass = line(-.12), harp = line(-.32);
    const opening = [0,72, 3,74, 4,72, 6,69];
    const answer = [0,74, 4,74, 6,77, 9,76, 10,74];
    const bars = [
      [opening, [41,53,57,60,57,53]],
      [opening, [45,53,57,60,65,60]],
      [[0,79, 4,79, 6,76], [48,55,58,64,60,58]],
      [[0,77, 4,77, 6,72], [41,53,57,60,65,60]],
      [answer, [46,53,58,62,65,58]],
      [opening, [41,53,57,60,57,53]],
      [answer, [46,53,58,62,65,58]],
      [opening, [45,53,57,60,65,60]],
      [[0,79, 4,79, 6,82, 9,79, 10,76], [48,55,58,64,67,60]],
      [[0,77, 6,81], [41,53,57,60,65,60]],
      [[0,77, 3,72, 4,69, 6,72, 9,70, 10,67], [48,53,57,52,55,58]],
      [[0,65], [41,53,57,60,65]]
    ];
    bars.forEach(([tune, chord], i) => {
      const start = i * 12 * beat;
      for (let j = 0; j < tune.length; j += 2) {
        const t = tune[j], duration = (tune[j + 2] ?? 12) - t;
        note(melody, tune[j + 1], start + t * beat,
          t === 0 ? .175 : duration === 1 ? .112 : .143, 1.12 + duration * .2);
      }
      chord.forEach((key, j) => {
        note(j ? harp : bass, key, start + j * 2 * beat + .012,
          [.10, .048, .04, .057, .034, .032][j], j ? 1.9 : 3.3, false);
      });
    });
    const buffer = await render.startRendering();
    for (let k = 0; k < 2; k++) {
      const s = buffer.getChannelData(k);
      for (let i = length; i < s.length; i++) s[i - length] += s[i];
    }
    return buffer;
  }

  function setup() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const room = ctx.createConvolver(), wet = ctx.createGain();
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.65), ctx.sampleRate);
    for (let k = 0; k < 2; k++) {
      const data = impulse.getChannelData(k);
      for (let i = Math.floor(.02 * ctx.sampleRate); i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
      }
    }
    room.buffer = impulse;
    wet.gain.value = .26;
    master.connect(room).connect(wet).connect(ctx.destination);
  }

  function pause() {
    token++;
    playing = false;
    if (!ctx) return;
    master.gain.setTargetAtTime(0, ctx.currentTime, .028);
    clearTimeout(timer);
    timer = setTimeout(() => { if (!playing) ctx.suspend().catch(() => {}); }, 180);
  }

  window.NoelMusic = {
    async play() {
      clearTimeout(timer);
      const id = ++token;
      try {
        if (!ctx) setup();
        await ctx.resume();
        if (id !== token) return;
        if (!score) {
          const buffer = await arrange();
          if (id !== token) return;
          score = ctx.createBufferSource();
          score.buffer = buffer;
          score.loop = true;
          score.loopEnd = cycle;
          score.connect(master);
          score.start();
        }
        master.gain.setTargetAtTime(.86, ctx.currentTime, .018);
        playing = true;
      } catch (error) {
        if (id === token) pause();
        throw error;
      }
    },
    pause,
    chime(index = 0) {
      if (!playing || ctx.state !== 'running') return;
      const chord = [[77, 81, 84], [81, 84, 89], [84, 81, 77]][index % 3] || [77, 84];
      chord.forEach((n, i) => note(master, n, ctx.currentTime + i * .115, .067, 1.35));
    }
  };
})();
