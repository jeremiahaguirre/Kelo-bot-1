// Kelo-bot-1 — js/soundwatch.js
// What is making a noise right now, and which noise: the tables of sounds, and the look at the game's own state that
// starts them (js/soundwork.js plays them). Loaded after everything it looks at. Nothing here changes the game: it
// reads, or goes round a work function to know when it starts and ends (its end counts however it ends).

// Running sounds. a, b: tones [wave, Hz, share]; cut: how dull the tones are; n: noise [filter, Hz, narrow, share];
// beat: [wave, Hz, depth] a throb; vol: its level at the source (set from measured loudness, scripts/sound-lab.cjs);
// near, far: how it falls away (units); start, stop: seconds to come up and run down
const SND_LOOPS = {
  diesel:    { a: ['sawtooth', 48, 0.5], b: ['triangle', 96, 0.4], cut: 420, n: ['lowpass', 500, 0.5, 0.35], beat: ['sine', 12, 0.35], vol: 0.187, near: 16, far: 90, start: 0.2, stop: 0.2 },
  petrol:    { a: ['sawtooth', 78, 0.45], b: ['triangle', 156, 0.35], cut: 700, n: ['bandpass', 700, 0.6, 0.25], beat: ['sine', 19, 0.25], vol: 0.151, near: 14, far: 75, start: 0.15, stop: 0.12 },
  emotor:    { a: ['triangle', 210, 0.3], b: ['sine', 420, 0.25], cut: 1500, n: ['bandpass', 900, 0.8, 0.2], vol: 0.044, near: 8, far: 35 },
  car:       { a: ['sawtooth', 62, 0.18], b: ['triangle', 124, 0.15], cut: 400, n: ['bandpass', 750, 0.5, 0.7], vol: 0.121, near: 10, far: 60, start: 0.3, stop: 0.3 },
  heli:      { a: ['sawtooth', 34, 0.4], b: ['triangle', 104, 0.4], cut: 500, n: ['lowpass', 700, 0.6, 0.7], beat: ['sine', 17.7, 0.6], vol: 0.228, near: 20, far: 160, stop: 0.3 },
  prop:      { a: ['sawtooth', 98, 0.5], b: ['sawtooth', 197, 0.25], cut: 900, n: ['bandpass', 600, 0.5, 0.4], beat: ['sine', 24, 0.3], vol: 0.170, near: 18, far: 140, stop: 0.25 },
  burner:    { n: ['lowpass', 900, 0.5, 1], beat: ['sine', 7, 0.15], vol: 0.240, near: 12, far: 90, start: 0.05 },
  tracks:    { a: ['square', 60, 0.12], cut: 900, n: ['bandpass', 1300, 0.9, 0.6], beat: ['square', 7, 0.6], vol: 0.198, near: 12, far: 60 },
  hydraulic: { a: ['sawtooth', 190, 0.25], b: ['triangle', 380, 0.3], cut: 1100, n: ['bandpass', 1500, 0.8, 0.3], vol: 0.082, near: 10, far: 45, start: 0.12, stop: 0.12 },
  beeper:    { a: ['square', 1150, 0.4], cut: 2600, beat: ['square', 1, 0.5], vol: 0.069, near: 14, far: 70, start: 0.02, stop: 0.03 },
  crusher:   { a: ['sawtooth', 54, 0.5], cut: 260, n: ['lowpass', 900, 0.6, 0.8], beat: ['sine', 4.6, 0.45], vol: 0.255, near: 22, far: 120, start: 0.3, stop: 0.5 },
  screen:    { a: ['triangle', 92, 0.3], cut: 500, n: ['bandpass', 2100, 0.6, 0.8], beat: ['sine', 14, 0.5], vol: 0.127, near: 16, far: 90, start: 0.3, stop: 0.4 },
  plant:     { a: ['sawtooth', 58, 0.4], b: ['triangle', 146, 0.3], cut: 500, n: ['lowpass', 1100, 0.5, 0.6], beat: ['sine', 1.3, 0.3], vol: 0.149, near: 18, far: 100, start: 0.4, stop: 0.5 },
  roar:      { a: ['triangle', 70, 0.2], cut: 300, n: ['lowpass', 520, 0.5, 1], beat: ['sine', 5, 0.12], vol: 0.204, near: 14, far: 90, start: 0.3, stop: 0.3 },
  conveyor:  { a: ['triangle', 108, 0.5], b: ['sine', 216, 0.3], cut: 420, n: ['bandpass', 500, 0.8, 0.3], beat: ['sine', 6, 0.15], vol: 0.064, near: 12, far: 60, start: 0.15, stop: 0.2 },
  implement: { a: ['sawtooth', 66, 0.3], cut: 500, n: ['bandpass', 850, 0.5, 0.8], beat: ['sine', 9, 0.35], vol: 0.154, near: 14, far: 80, start: 0.2, stop: 0.2 },
  mill:      { a: ['sawtooth', 180, 0.3], b: ['triangle', 720, 0.15], cut: 1500, n: ['bandpass', 2300, 0.7, 0.6], beat: ['sine', 11, 0.2], vol: 0.114, near: 9, far: 45, start: 0.3, stop: 0.4 },
  router:    { a: ['sawtooth', 330, 0.3], b: ['triangle', 660, 0.25], cut: 2200, n: ['bandpass', 3400, 0.7, 0.6], beat: ['sine', 5, 0.15], vol: 0.098, near: 9, far: 45, start: 0.2, stop: 0.3 },
  sawblade:  { a: ['sawtooth', 250, 0.35], b: ['square', 500, 0.12], cut: 2400, n: ['bandpass', 3600, 0.6, 0.7], vol: 0.084, near: 9, far: 48, start: 0.25, stop: 0.45 },
  planer:    { a: ['sawtooth', 145, 0.45], b: ['sawtooth', 290, 0.25], cut: 1500, n: ['bandpass', 1900, 0.5, 0.7], beat: ['sine', 21, 0.2], vol: 0.103, near: 10, far: 50, start: 0.3, stop: 0.5 },
  lathe:     { a: ['triangle', 92, 0.4], b: ['sawtooth', 184, 0.15], cut: 700, n: ['bandpass', 1700, 0.8, 0.55], beat: ['sine', 13, 0.3], vol: 0.088, near: 8, far: 40, start: 0.3, stop: 0.4 },
  drill:     { a: ['sawtooth', 150, 0.4], b: ['triangle', 310, 0.3], cut: 1300, n: ['bandpass', 2200, 0.7, 0.4], beat: ['sine', 24, 0.2], vol: 0.079, near: 8, far: 38, start: 0.05, stop: 0.1 },
  jackhammer:{ a: ['square', 70, 0.4], cut: 600, n: ['bandpass', 1400, 0.5, 0.9], beat: ['square', 18, 0.5], vol: 0.130, near: 12, far: 80, start: 0.03, stop: 0.04 },
  sander:    { a: ['sawtooth', 170, 0.2], cut: 900, n: ['bandpass', 2700, 0.5, 0.8], vol: 0.054, near: 7, far: 35 },
  grinder:   { a: ['sawtooth', 260, 0.3], b: ['sawtooth', 523, 0.2], cut: 2600, n: ['highpass', 3200, 0.5, 0.6], beat: ['sine', 8, 0.15], vol: 0.073, near: 9, far: 48, start: 0.04, stop: 0.2 },
  arc:       { a: ['sawtooth', 100, 0.12], cut: 1200, n: ['bandpass', 2300, 0.5, 1], beat: ['square', 37, 0.45], vol: 0.098, near: 9, far: 45, start: 0.01, stop: 0.02 },
  laser:     { a: ['sine', 120, 0.2], b: ['triangle', 940, 0.1], cut: 1600, n: ['bandpass', 1100, 0.5, 0.6], vol: 0.053, near: 7, far: 30 },
  servo:     { a: ['triangle', 320, 0.35], b: ['sine', 487, 0.3], cut: 1500, n: ['bandpass', 700, 0.7, 0.15], beat: ['sine', 2.6, 0.45], vol: 0.043, near: 6, far: 26 },
  fan:       { a: ['sine', 118, 0.25], cut: 500, n: ['bandpass', 620, 0.4, 0.7], vol: 0.039, near: 7, far: 30, start: 0.3, stop: 0.4 },
  furnace:   { a: ['sine', 120, 0.35], cut: 400, n: ['lowpass', 320, 0.5, 0.9], vol: 0.052, near: 8, far: 36, start: 0.3, stop: 0.4 },
  compressor:{ a: ['square', 58, 0.35], b: ['triangle', 116, 0.4], cut: 480, n: ['bandpass', 900, 0.6, 0.4], beat: ['sine', 14.5, 0.45], vol: 0.096, near: 10, far: 55, stop: 0.15 },
  pump:      { a: ['triangle', 116, 0.45], b: ['sine', 232, 0.25], cut: 600, n: ['bandpass', 520, 0.8, 0.4], beat: ['sine', 5, 0.15], vol: 0.055, near: 8, far: 40, stop: 0.12 },
  impact:    { a: ['square', 210, 0.3], cut: 1700, n: ['bandpass', 2600, 0.6, 0.7], beat: ['square', 17, 0.5], vol: 0.117, near: 9, far: 50, start: 0.02, stop: 0.04 },
  blastair:  { n: ['highpass', 2400, 0.4, 1], vol: 0.032, near: 8, far: 40, start: 0.04, stop: 0.05 },
  spray:     { n: ['highpass', 3800, 0.4, 1], beat: ['sine', 1.1, 0.4], vol: 0.027, near: 6, far: 26, start: 0.04, stop: 0.05 },
  water:     { n: ['bandpass', 1500, 0.5, 1], beat: ['sine', 6.3, 0.25], vol: 0.068, near: 6, far: 30, start: 0.08, stop: 0.12 },
  mower:     { a: ['triangle', 175, 0.4], b: ['sawtooth', 350, 0.15], cut: 1200, n: ['bandpass', 1200, 0.5, 0.6], beat: ['sine', 23, 0.2], vol: 0.097, near: 10, far: 55, start: 0.2, stop: 0.3 },
  handsaw:   { n: ['bandpass', 2500, 1.1, 1], beat: ['sine', 2.35, 0.5], vol: 0.112, near: 6, far: 32, start: 0.04, stop: 0.05 },
  rub:       { n: ['bandpass', 3100, 0.8, 1], beat: ['sine', 1.7, 0.45], vol: 0.049, near: 5, far: 24, start: 0.05, stop: 0.06 },
  scrape:    { n: ['bandpass', 1300, 1, 1], beat: ['sine', 9, 0.2], vol: 0.090, near: 7, far: 34, start: 0.04, stop: 0.06 },
  sizzle:    { n: ['highpass', 4200, 0.4, 1], beat: ['sine', 7, 0.2], vol: 0.016, near: 5, far: 22, start: 0.4, stop: 0.4 },
  fire:      { n: ['lowpass', 480, 0.6, 1], beat: ['sine', 3.1, 0.3], vol: 0.127, near: 6, far: 28, start: 0.5, stop: 0.6 },
  rolldoor:  { a: ['sawtooth', 84, 0.3], cut: 500, n: ['bandpass', 1500, 0.8, 0.7], beat: ['square', 11, 0.45], vol: 0.139, near: 10, far: 50, start: 0.05, stop: 0.07 },
  lift:      { a: ['triangle', 72, 0.5], b: ['sine', 144, 0.35], cut: 420, n: ['lowpass', 420, 0.5, 0.4], vol: 0.054, near: 9, far: 40, start: 0.15, stop: 0.2 },
  crane:     { a: ['sawtooth', 130, 0.3], b: ['triangle', 260, 0.3], cut: 800, n: ['bandpass', 800, 0.8, 0.3], beat: ['sine', 7, 0.2], vol: 0.119, near: 12, far: 55, start: 0.1, stop: 0.12 },
  bell:      { a: ['square', 740, 0.3], b: ['sine', 1480, 0.3], cut: 3000, beat: ['square', 2, 0.5], vol: 0.080, near: 16, far: 110, start: 0.02, stop: 0.05 },
  train:     { a: ['triangle', 88, 0.35], b: ['sawtooth', 176, 0.12], cut: 600, n: ['lowpass', 650, 0.5, 0.8], beat: ['sine', 2.2, 0.3], vol: 0.178, near: 18, far: 130, start: 0.3, stop: 0.3 },
  coaster:   { a: ['sawtooth', 70, 0.2], cut: 500, n: ['bandpass', 520, 0.5, 0.9], beat: ['sine', 8, 0.3], vol: 0.189, near: 14, far: 80, start: 0.2, stop: 0.3 },
  ride:      { a: ['triangle', 110, 0.4], b: ['sine', 220, 0.3], cut: 700, n: ['bandpass', 640, 0.7, 0.3], beat: ['sine', 0.7, 0.3], vol: 0.059, near: 10, far: 50, start: 0.4, stop: 0.5 },
  crowd:     { n: ['bandpass', 560, 0.9, 1], a: ['triangle', 165, 0.06], cut: 600, beat: ['sine', 2.7, 0.3], vol: 0.140, near: 14, far: 50, start: 0.5, stop: 0.5 },
  winch:     { a: ['sawtooth', 118, 0.3], b: ['triangle', 354, 0.2], cut: 1100, n: ['bandpass', 1500, 0.8, 0.4], beat: ['square', 7, 0.25], vol: 0.09, near: 10, far: 55, start: 0.1, stop: 0.12 },
  slidedoor: { a: ['triangle', 140, 0.12], cut: 600, n: ['bandpass', 1900, 0.6, 0.8], vol: 0.05, near: 6, far: 30, start: 0.04, stop: 0.05 },
  // (two notes 31 Hz apart make the trill, the beat the chirps: about 2.4 a second on a warm evening)
  cricket:   { a: ['sine', 4300, 0.5], b: ['sine', 4331, 0.5], cut: 9000, beat: ['square', 2.4, 0.5], vol: 0.02, near: 10, far: 48, start: 0.5, stop: 0.12 }
};
// Blows. n: noise [filter, Hz, narrow, level, attack, length, end Hz]; grains, over: that many bursts over that long;
// o: the body, r: the ring [wave, Hz, end Hz, level, length]
const SND_HITS = {
  hammer:   { n: ['bandpass', 2600, 0.9, 0.6, 0.002, 0.035], o: ['triangle', 260, 130, 0.8, 0.07], r: ['sine', 2150, 0, 0.18, 0.11], vol: 0.145, near: 9, far: 60 },
  axe:      { n: ['bandpass', 1500, 0.8, 0.8, 0.002, 0.05], o: ['triangle', 190, 85, 1, 0.12], vol: 0.128, near: 10, far: 75 },
  crack:    { grains: 4, over: 0.12, n: ['bandpass', 2100, 0.8, 1, 0.002, 0.03], o: ['triangle', 240, 110, 0.7, 0.1], vol: 0.201, near: 10, far: 75 },
  pick:     { n: ['bandpass', 3000, 1.2, 0.6, 0.002, 0.04], o: ['triangle', 170, 90, 0.6, 0.07], r: ['sine', 2700, 0, 0.25, 0.14], vol: 0.146, near: 10, far: 75 },
  shovel:   { grains: 3, over: 0.16, n: ['bandpass', 1700, 0.8, 0.9, 0.012, 0.09], o: ['sine', 120, 70, 0.5, 0.08], vol: 0.227, near: 7, far: 45 },
  dirt:     { grains: 6, over: 0.26, n: ['bandpass', 800, 0.7, 0.8, 0.006, 0.05], o: ['sine', 85, 55, 0.6, 0.12], vol: 0.129, near: 7, far: 40 },
  drag:     { grains: 7, over: 0.55, n: ['bandpass', 2300, 0.7, 0.8, 0.02, 0.09], vol: 0.108, near: 6, far: 34 },
  ratchet:  { grains: 6, over: 0.25, even: 1, n: ['bandpass', 3600, 2.5, 1, 0.002, 0.014], vol: 0.113, near: 5, far: 26 },
  key:      { n: ['bandpass', 3000, 1.4, 0.7, 0.002, 0.016], o: ['triangle', 420, 260, 0.25, 0.025], vol: 0.089, near: 4, far: 18 },
  brush:    { n: ['bandpass', 3800, 0.6, 0.8, 0.04, 0.16], vol: 0.039, near: 4, far: 16 },
  pat:      { n: ['lowpass', 600, 0.7, 0.8, 0.006, 0.06], o: ['sine', 105, 62, 0.8, 0.08], vol: 0.067, near: 6, far: 28 },
  pickup:   { n: ['bandpass', 1300, 0.8, 0.5, 0.008, 0.04], o: ['triangle', 210, 260, 0.25, 0.05], vol: 0.126, near: 5, far: 24 },
  setdown:  { n: ['bandpass', 950, 0.8, 0.6, 0.003, 0.04], o: ['triangle', 150, 82, 0.9, 0.09], vol: 0.078, near: 6, far: 32 },
  doorshut: { n: ['bandpass', 900, 0.7, 0.8, 0.003, 0.06], o: ['triangle', 98, 58, 1, 0.16], vol: 0.084, near: 9, far: 50 },
  cardoor:  { n: ['bandpass', 1400, 0.8, 0.6, 0.003, 0.05], o: ['triangle', 125, 66, 1, 0.14], vol: 0.100, near: 9, far: 50 },
  splash:   { n: ['bandpass', 900, 0.9, 1, 0.03, 0.26, 330], vol: 0.279, near: 12, far: 65 },
  rubble:   { grains: 10, over: 1.1, n: ['bandpass', 750, 0.6, 1, 0.01, 0.1], o: ['sine', 70, 42, 0.8, 0.4], vol: 0.164, near: 16, far: 95 },
  treefall: { grains: 7, over: 0.5, n: ['bandpass', 1300, 0.5, 0.9, 0.006, 0.08], o: ['sine', 62, 32, 1, 0.5], vol: 0.193, near: 16, far: 110 },
  blast:    { n: ['lowpass', 850, 0.6, 1, 0.012, 1.45, 110], o: ['sine', 105, 27, 1, 1.1], vol: 0.352, near: 40, far: 330 },
  firework: { grains: 9, over: 0.6, n: ['bandpass', 1900, 0.6, 0.7, 0.004, 0.06], o: ['sine', 120, 38, 1, 0.45], vol: 0.157, near: 30, far: 190 },
  hawk:     { o: ['triangle', 1920, 1280, 1, 0.42], vol: 0.055, near: 50, far: 160 },
  trainhorn:{ o: ['sawtooth', 277, 0, 0.5, 0.65], r: ['sawtooth', 349, 0, 0.5, 0.65], vol: 0.115, near: 28, far: 200 },
  walkbeep: { r: ['sine', 1650, 0, 0.8, 0.05], vol: 0.031, near: 6, far: 26 },
  hen:      { grains: 3, over: 0.4, n: ['bandpass', 1100, 3, 0.5, 0.02, 0.07], o: ['triangle', 620, 430, 0.5, 0.12], vol: 0.081, near: 7, far: 36 },
  cow:      { o: ['sawtooth', 135, 98, 0.35, 0.95], r: ['triangle', 270, 196, 0.4, 0.9], vol: 0.124, near: 12, far: 70 },
  latch:    { n: ['bandpass', 2400, 1.4, 0.7, 0.002, 0.02], o: ['triangle', 310, 180, 0.4, 0.035], vol: 0.07, near: 6, far: 30 },
  clang:    { n: ['bandpass', 1500, 0.8, 0.7, 0.002, 0.06], o: ['triangle', 120, 70, 0.8, 0.14], r: ['sine', 640, 0, 0.3, 0.35], vol: 0.12, near: 12, far: 70 },
  // birds: song: { w, up, notes: [second, Hz, end Hz, length, level] } (from memory of the real calls, not from recordings)
  robin:    { song: { w: 'sine', up: ['sine', 2, 0.12], notes: [[0, 2100, 2750, 0.14, 0.8], [0.17, 2700, 2050, 0.16, 1], [0.38, 2300, 2950, 0.12, 0.8], [0.95, 2850, 2150, 0.17, 1], [1.15, 2200, 2650, 0.13, 0.8], [1.32, 2600, 2000, 0.16, 0.9], [1.95, 2050, 2800, 0.15, 0.9], [2.13, 2750, 2200, 0.17, 0.9]] }, vol: 0.05, near: 22, far: 130 },
  feebee:   { song: { w: 'sine', notes: [[0, 3950, 3850, 0.42, 1], [0.5, 3400, 3350, 0.2, 0.8], [0.73, 3380, 3300, 0.26, 0.8]] }, vol: 0.035, near: 18, far: 105 },
  deedee:   { song: { w: 'triangle', up: ['sawtooth', 1.13, 0.4], notes: [[0, 6200, 5200, 0.05, 0.6], [0.08, 5400, 4600, 0.05, 0.6], [0.2, 3700, 3500, 0.14, 1], [0.39, 3700, 3500, 0.14, 0.95], [0.58, 3680, 3480, 0.15, 0.9]] }, vol: 0.03, near: 16, far: 85 },
  jay:      { song: { w: 'sawtooth', up: ['sawtooth', 1.37, 0.7], notes: [[0, 1650, 1350, 0.1, 1], [0.16, 1650, 1350, 0.1, 1], [0.32, 1640, 1340, 0.1, 1], [0.48, 1620, 1320, 0.11, 0.9], [0.65, 1600, 1300, 0.12, 0.85]] }, vol: 0.03, near: 20, far: 120 },
  meadowlark: { song: { w: 'sine', up: ['sine', 2, 0.1], notes: [[0, 2350, 2350, 0.22, 0.8], [0.27, 3050, 3000, 0.2, 1], [0.52, 2700, 2050, 0.11, 0.9], [0.64, 3000, 2200, 0.1, 1], [0.75, 2500, 1850, 0.1, 0.9], [0.86, 2750, 1900, 0.11, 0.9], [0.98, 2150, 1700, 0.16, 0.8]] }, vol: 0.05, near: 26, far: 150 },
  gull:     { song: { w: 'sawtooth', up: ['triangle', 2, 0.6], notes: [[0, 900, 1250, 0.12, 0.6], [0.13, 1250, 760, 0.38, 1], [0.62, 1230, 800, 0.24, 0.9], [0.93, 1210, 800, 0.22, 0.85], [1.21, 1190, 790, 0.22, 0.75]] }, vol: 0.04, near: 20, far: 120 },
  mew:      { song: { w: 'sawtooth', up: ['triangle', 2, 0.6], notes: [[0, 820, 1120, 0.18, 0.7], [0.18, 1120, 700, 0.5, 1]] }, vol: 0.035, near: 20, far: 120 }
};

// --- His own hands: the moment of contact in each clip (js/kelo-clips.js), in the clip's seconds -------------
// hits: [second, sound, rate]; runs: [from, to, running sound]
const SND_CLIPS = {
  hammer: { hits: [[0.5, 'hammer'], [0.99, 'hammer'], [1.48, 'hammer']] }, pick: { hits: [[0.89, 'pick']] }, chop: { hits: [[0.83, 'axe']] },
  dig: { hits: [[0.5, 'shovel'], [1.58, 'dirt']] }, rake: { hits: [[0.6, 'drag'], [1.85, 'drag']] }, saw: { runs: [[0, 9, 'handsaw']] }, sand: { runs: [[0, 9, 'rub']] },
  drillBench: { runs: [[0.38, 1.42, 'drill']] }, drill: { runs: [[0.62, 1.16, 'drill']] }, jackhammer: { runs: [[0.3, 1.5, 'jackhammer']] },
  twist: { hits: [[0.62, 'ratchet'], [1.57, 'ratchet']] }, plantScoop: { hits: [[0.47, 'dirt', 1.3]] }, plantPat: { hits: [[0.87, 'pat'], [1.12, 'pat']] },
  typeBurst: { hits: [0.12, 0.25, 0.36, 0.49, 0.61, 0.72, 0.85, 0.97, 1.09, 1.2, 1.33, 1.45, 1.56].map(t => [t, 'key']) },
  paintDab: { hits: [[0.32, 'brush'], [0.74, 'brush'], [1.16, 'brush']] }, paintStroke: { hits: [[0.38, 'brush', 0.8]] }
};
const sndHands = { name: '', t: 0, up: null, down: null, upOn: false, handAt: 0 };
const SND_LATHES = /lathe|turn|glass|glory|marver/;
function sndHandsFrame() {
      if (typeof keloClip === 'undefined' || typeof keloGroup === 'undefined' || !keloGroup || !sndS.ctx) return;
      const H = sndHands, P = keloGroup.position, cur = keloClip.cur;
      // (upper-body clips go on while he walks: no blow lands then)
      const c = cur && cur.phase === 'loop' && keloClip.w > 0.5 && !state.isWalking && !state.riding ? SND_CLIPS[cur.clip.name] : null;
      if (!c) H.name = '';
      else {
        const fresh = H.name !== cur.clip.name, was = fresh ? cur.t : H.t, now = cur.t;
        H.name = cur.clip.name; H.t = now;
        const ry = keloGroup.rotation.y, x = P.x + Math.sin(ry), z = P.z + Math.cos(ry), y = P.y + 0.9;
        if (c.hits) for (const h of c.hits) if (now >= was ? h[0] > was && h[0] <= now : h[0] > was || h[0] <= now) keloSound(h[1], x, y, z, 1, h[2] || 1);
        // (holding a gouge or a glass pipe uses the drilling clip: those have their own machine's sound)
        if (c.runs && !(H.name === 'drillBench' && sndStep.kind && SND_LATHES.test(sndStep.kind + sndStep.key))) for (const r of c.runs) if (now >= r[0] && now < r[1]) keloSoundLoop('hands', r[2], x, y, z);
      }
      // what he takes up and puts down, as his hands close on it and as it lands
      if (typeof keloHand !== 'undefined') {
        const up = keloHand.up, dn = keloHand.down;
        if (up && up !== H.up) H.upOn = Boolean(up.attached);
        if (up && up.attached && !H.upOn) { H.upOn = true; keloSound('pickup', P.x, P.y + 1, P.z); }
        if (H.down && !dn) keloSound('setdown', P.x, P.y + 0.7, P.z);
        H.up = up; H.down = dn;
      }
    }

// --- Machines in the Workshop buildings ----------------------------------------------------------------------
// The step under way (js/machines.js machineStep) and the sound it makes; null: a step with no machine noise
const sndStep = { kind: null, key: '', title: '' };
const SND_STEP_TITLES = [
  [/flood coolant|^Milling (?!the traces)|^Tool change/, 'mill'], [/^Milling the traces/, 'router'], [/^Routing/, 'router'], [/vacuum table|down to a vacuum|with argon|under helium/, 'pump'],
  [/MIG weld|Plasma cutting/i, 'arc'], [/^Laser cutting/, 'laser'], [/^Sawing it off/, 'sawblade'], [/impact wrench/, 'impact'], [/the compressor/, 'compressor'], [/inflating/, 'blastair'],
  [/brake rotors|^Truing|^Turning the bowl|while it spins/, 'lathe'], [/on the balancer/, 'lathe'], [/tire changer|old tire/, 'hydraulic'], [/^Raising the/, 'hydraulic'],
  [/^Washing/, 'water'], [/^Homing|^Parking the gantry|^Placing the components|^Printing|^Jetting|^Binder jetting|^Gluing and cutting|AOI/, 'servo'],
  [/^Sintering|^Laser-melting|^Fusing|^EBM|^Depositing|^Curing|cool down/, 'fan'], [/^Preheating|^Reflow|solder wave|^Annealing|^Reheating|^Gathering|^Stress-relief/, 'furnace'],
  [/^Sanding through/, 'sander'], [/^Finishing it in|spray/i, 'spray']
];
const SND_STEP_KEYS = {
  tablesaw: 'sawblade', mitresaw: 'sawblade', woodbandsaw: 'sawblade', bandsaw: 'sawblade', planer: 'planer', jointer: 'planer', routertable: 'router', drillpress: 'drill',
  sanders: 'sander', spraybooth: 'spray', beadblast: 'blastair', waterjet: 'water', edm: 'water', press: 'hydraulic', plasma: 'arc', depowder: 'blastair', mjfstation: 'blastair'
};
// (a step that only moves or looks at things makes no machine noise, whatever it stands at)
const SND_STEP_QUIET = /^(Loading|Clamping|Picking|Measuring|Writing|Slicing|Checking|Letting|Rolling|Taking|Lifting|Opening|Setting|Glue|Shaking|Solder paste|Marking|Carrying)/;
function sndStepKind(key, title) {
      if (SND_STEP_QUIET.test(title)) return null;
      for (const [re, k] of SND_STEP_TITLES) if (re.test(title)) return k;
      return SND_STEP_KEYS[key] || null;
    }
// The unattended ones, by machine (they run on after he has left the building, js/machines.js WS_CYCLES)
const SND_CYCLES = {
  haasvs1: 'mill', haasvs3: 'mill', taurus: 'mill', pcbmill: 'router', avid4896: 'router', avid60120: 'router', altmill: 'router', shopsaber: 'router', laguna: 'router', fdm: 'servo', polyjet: 'servo', binder: 'servo', lom: 'servo',
  pcbline: 'servo', pnp: 'servo', sla: 'fan', dlp: 'fan', msla: 'fan', sls: 'fan', dmls: 'fan', mjf: 'fan', ebm: 'fan', ded: 'fan', cure: 'fan', wash: 'pump', partswasher: 'water', edm: 'water', furnace: 'furnace', annealer: 'furnace'
};
const sndPt = { x: 0, y: 0, z: 0 };
function sndMachineAt(key) {
      const d = typeof WORKSHOP_MACHINES !== 'undefined' ? WORKSHOP_MACHINES[key] : null;
      if (!d || !d.at) return null;
      const B = d.building === 'north' ? NORTH_BUILDING : d.building === 'hall' ? GARAGE_HALL : d.building === 'hangar' && typeof NORTH_HANGAR !== 'undefined' ? NORTH_HANGAR : WORKSHOP_SITE;
      const fl = d.building === 'north' && B.floors ? B.floors[(d.floor || 1) - 1] : d.building ? 0 : wsFloorY(d.floor || 1);
      sndPt.x = B.x + d.at.x; sndPt.z = B.z + d.at.z; sndPt.y = (Number.isFinite(fl) ? fl : 0) + 1;
      return sndPt;
    }
// Goes round a work function: `on(args)` as it starts (what it returns is handed to `off`), `off` however it ends
function sndRound(fn, on, off) {
      return async function (...a) {
        let r = null;
        try { r = on(a); } catch (e) {}
        try { return await fn.apply(this, a); } finally { try { off(r); } catch (e) {} }
      };
    }
const sndJobs = new Set();   // running sounds at his side while a function runs: { kind }
const sndJobOn = kind => { const j = { kind }; sndJobs.add(j); return j; }, sndJobOff = j => { sndJobs.delete(j); };
if (typeof machineStep === 'function') {
  machineStep = sndRound(machineStep, ([ctx, title]) => {
    if (typeof wsCycleRun !== 'undefined' && wsCycleRun && wsCycleRun.leave) return null;
    const stop = typeof workshopTrip !== 'undefined' && workshopTrip.stop ? workshopTrip.stop.key : '', key = String(stop || (ctx && ctx.def && ctx.def.key) || '');
    const was = { kind: sndStep.kind, key: sndStep.key, title: sndStep.title };
    sndStep.key = key; sndStep.title = String(title); sndStep.kind = sndStepKind(key, sndStep.title);
    return was;
  }, was => { if (was) Object.assign(sndStep, was); });
}
if (typeof fuelPumpWait === 'function') fuelPumpWait = sndRound(fuelPumpWait, () => sndJobOn('pump'), sndJobOff);
if (typeof projectSawStack === 'function') projectSawStack = sndRound(projectSawStack, () => sndJobOn('handsaw'), sndJobOff);
if (typeof hallLiftTo === 'function') hallLiftTo = sndRound(hallLiftTo, () => sndJobOn('hydraulic'), sndJobOff);
if (typeof woodHandsWork === 'function') woodHandsWork = sndRound(woodHandsWork, a => (a[3] === 'saw' ? sndJobOn('handsaw') : a[3] === 'sand' || a[3] === 'pare' ? sndJobOn('rub') : null), sndJobOff);
if (typeof truckTip === 'function') truckTip = sndRound(truckTip, a => { const v = a[0], m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null; if (m) keloSound('rubble', m.position.x, m.position.y + 0.5, m.position.z, 1, 1, 2); return null; }, () => {});
if (typeof splitStroke === 'function') {
  const sndSplitBase = splitStroke;
  splitStroke = function (k) {
    const had = splitWork.round, out = sndSplitBase(k);
    if (had && !splitWork.round) keloSound('crack', had.position.x, had.position.y, had.position.z);
    return out;
  };
}

// --- Vehicles ------------------------------------------------------------------------------------------------
const SND_HEAVY = /truck|excavator|dozer|grader|roller|paver|combine|tractor|crusher|screen|loader|wrecker/i, SND_PETROL = /pickup|kart|snowmobile|snow ?machine|car\b|coupe/i;
const SND_TRACKED = /excavator|dozer|crusher|screen|paver/i;
const sndVehKinds = new Map();
// What it runs on: { eng, heavy, tracked }; eng null: nothing to hear (a bike, a boat, a trailer)
function sndVehKind(v) {
      let k = sndVehKinds.get(v.name);
      if (k) return k;
      const n = String(v.name), T = (typeof vehicleTypeFor === 'function' && vehicleTypeFor(n)) || {};
      const eng = T.mode === 'water' ? 'boat' : /balloon/i.test(n) ? 'burner' : /glider/i.test(n) || T.mode === 'tow' || T.kind === 'bike' ? null : /helicopter|gyrocopter/i.test(n) ? 'heli' : T.mode === 'air' ? 'prop'
        : /scooter|forklift|electric/i.test(n) ? 'emotor' : SND_PETROL.test(n) ? 'petrol' : 'diesel';
      sndVehKinds.set(v.name, k = { eng, heavy: eng === 'diesel' && SND_HEAVY.test(n), tracked: SND_TRACKED.test(n), fork: /forklift/i.test(n) });
      return k;
    }
// The low-loader (js/lowloader.js): the winch while its cable is out, the ramps as they fold, and their ends on the ground
const sndRigs = new Map();
function sndLowloader(v, u) {
      let S = sndRigs.get(v.id);
      if (!S) sndRigs.set(v.id, S = { ramp: null, moving: false, winch: 'winch' + v.id, hyd: 'ramps' + v.id });
      sndDoorV = sndDoorV || new THREE.Vector3();
      if (u.cable && u.cable.visible) { u.cable.getWorldPosition(sndDoorV); keloSoundLoop(S.winch, 'winch', sndDoorV.x, sndDoorV.y, sndDoorV.z); }
      if (!u.ramps) return;
      const r = u.ramps.rotation.z, moving = S.ramp !== null && Math.abs(r - S.ramp) > 0.002;
      if (moving || S.moving) {
        u.ramps.getWorldPosition(sndDoorV);
        if (moving) keloSoundLoop(S.hyd, 'hydraulic', sndDoorV.x, sndDoorV.y, sndDoorV.z);
        else if (typeof LL_RAMP !== 'undefined' && Math.abs(r - LL_RAMP.down) < 0.02) keloSound('clang', sndDoorV.x, sndDoorV.y, sndDoorV.z);
      }
      S.moving = moving; S.ramp = r;
    }
const sndVeh = new Map();   // id -> { row, door } from one look to the next
function sndVehicles() {
      if (typeof state === 'undefined' || !state.vehicles || typeof vehicleMeshes === 'undefined' || typeof vehicleRideStates === 'undefined') return;
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id], rs = m && vehicleRideStates.get(m);
        if (m && m.userData.lowloader) sndLowloader(v, m.userData);
        if (!rs) continue;
        const K = sndVehKind(v), P = m.position, sp = Math.abs(rs.speed || 0), rid = state.riding === v.id, y = P.y + 1;
        let S = sndVeh.get(v.id);
        if (!S) sndVeh.set(v.id, S = { row: -1, door: 0, ids: ['eng', 'trk', 'hyd', 'rev'].map(s => s + v.id) });
        const turned = m.userData.door && m.userData.door.rotation ? Math.abs(m.userData.door.rotation.y) : 0;
        if (S.door > 0.05 && turned <= 0.05) keloSound('cardoor', P.x, y, P.z);
        S.door = turned;
        if (K.eng === 'boat') {
          const ph = rs.rowPhase || 0;
          if ((rs.oarAmp || 0) > 0.08) { if (S.row >= 0 && S.row < Math.PI * 0.6 && ph >= Math.PI * 0.6) keloSound('splash', P.x, P.y, P.z); S.row = ph; } else S.row = -1;
          continue;
        }
        if (K.eng === 'heli' || K.eng === 'prop') { if ((rs.rotor || 0) > 0.03) keloSoundLoop(S.ids[0], K.eng, P.x, y, P.z, 0.3 + 0.7 * rs.rotor, 0.35 + 0.65 * rs.rotor + Math.min(0.12, sp * 0.02)); }
        else if (K.eng === 'burner') { const f = rid && m.userData.flame ? m.userData.flame.scale.y : 0; if (f > 0.9) keloSoundLoop(S.ids[0], 'burner', P.x, y + 3, P.z, Math.min(1, f / 2.4)); }
        else if (K.eng && (rid || (K.fork && sp > 0.05))) {
          const k = Math.min(1, sp / 3);
          if (K.eng !== 'emotor') keloSoundLoop(S.ids[0], K.eng, P.x, y, P.z, 0.6 + 0.4 * k, 0.8 + 0.75 * k + Math.max(0, Math.min(0.15, (rs.acc || 0) * 0.1)));
          else if (sp > 0.05) keloSoundLoop(S.ids[0], 'emotor', P.x, y, P.z, 0.4 + 0.6 * k, 0.7 + 0.9 * k);
          if (K.tracked && sp > 0.05) keloSoundLoop(S.ids[1], 'tracks', P.x, P.y, P.z, 0.5 + 0.5 * k, 0.6 + k);
          if ((K.heavy || K.fork) && rs.speed < -0.05) keloSoundLoop(S.ids[3], 'beeper', P.x, y, P.z);
        }
        if (rs.hyd) for (let i = 0; i < rs.hyd.length; i++) if (rs.hyd[i].goal !== undefined) { keloSoundLoop(S.ids[2], 'hydraulic', P.x, y, P.z); break; }
      }
    }

// --- The rest of the valley ------------------------------------------------------------------------------------
const sndSeen = { blast: null, timber: false, crane: new Map(), train: null, trainAt: 0, animal: 0, beep: 0, gull: 0, firework: null, lights: null };
function sndAtHim(id, kind, vol, rate) { const P = keloGroup.position; keloSoundLoop(id, kind, P.x, P.y + 1, P.z, vol, rate); }
let sndDoorV = null;
function sndBuildings() {
      if (sndStep.kind) sndAtHim('step', sndStep.kind);
      for (const j of sndJobs) sndAtHim('job-' + j.kind, j.kind);
      const cyc = state.workshop && state.workshop.cycles;
      if (cyc && cyc.length) for (const c of cyc) {
        const key = c.stopKey || c.key, k = SND_CYCLES[key];
        if (!k || !c.alone || !(wsCycleLeft(c) > 0)) continue;
        const p = sndMachineAt(key) || sndMachineAt(c.key);
        if (p) keloSoundLoop('cyc' + key, k, p.x, p.y, p.z, 0.8);
      }
      if (typeof weldRig !== 'undefined' && weldRig.built) {
        if (weldArcLook.core && weldArcLook.core.visible) { const p = weldRig.arcAt; keloSoundLoop('arc', 'arc', p.x, p.y, p.z); }
        if (weldRig.grinding && weldRig.grindAt) { const p = weldRig.grindAt; keloSoundLoop('grind', 'grinder', p.x, p.y, p.z); }
      }
      if (typeof keloAnim !== 'undefined' && keloAnim.mode === 'weld' && typeof keloClipValue === 'function' && keloClipValue('lit', 0) > 0.5) sndAtHim('arc', 'arc');
      if (typeof indoorTrip !== 'undefined' && indoorTrip.ride) sndAtHim('lift', 'lift');
      if (typeof WS_DOOR_LIST !== 'undefined') for (const d of WS_DOOR_LIST) {
        const moving = d.open !== d.want;
        if (moving || d.sndWas) {
          if (!d.host) continue;
          sndDoorV = sndDoorV || new THREE.Vector3();
          if (d.along === 'x') sndDoorV.set(d.c, 1, d.p); else sndDoorV.set(d.p, 1, d.c);
          d.host.localToWorld(sndDoorV);
          if (moving) { if (d.kind === 'roll') keloSoundLoop(d.sndId || (d.sndId = 'door' + WS_DOOR_LIST.indexOf(d)), 'rolldoor', sndDoorV.x, sndDoorV.y, sndDoorV.z); }
          else if (d.open === 0) keloSound('doorshut', sndDoorV.x, sndDoorV.y, sndDoorV.z, d.kind === 'roll' ? 1 : 0.55, d.kind === 'roll' ? 0.8 : 1.3);
          d.sndWas = moving;
        }
      }
      if (typeof wsCraneRigs !== 'undefined') for (const id in wsCraneRigs) {
        const r = wsCraneRigs[id], q = r && r.pose;
        if (!q || !r.block) continue;
        const sum = (q.b || 0) + (q.t || 0) * 7 + (q.d || 0) * 53, was = sndSeen.crane.get(id);
        sndSeen.crane.set(id, sum);
        if (was !== undefined && Math.abs(was - sum) > 0.002) { sndDoorV = sndDoorV || new THREE.Vector3(); r.block.getWorldPosition(sndDoorV); keloSoundLoop('crane' + id, 'crane', sndDoorV.x, sndDoorV.y, sndDoorV.z); }
      }
      if (typeof asrsActiveOrder !== 'undefined' && asrsActiveOrder && typeof STOREHOUSE !== 'undefined') keloSoundLoop('asrs', 'conveyor', STOREHOUSE.x, 1.5, STOREHOUSE.z);
      const pr = state.printer && state.printer.running;
      if (pr && typeof PRINTER_SPOT !== 'undefined' && typeof runningPrintProgress === 'function' && runningPrintProgress(pr) < (pr.stopAt === undefined ? 1 : pr.stopAt)) keloSoundLoop('printer', 'servo', PRINTER_SPOT.x, 1, PRINTER_SPOT.z);
    }
function sndAny(o) { for (const k in o) if (o[k] === true || (typeof o[k] === 'number' && o[k] > 0)) return true; return false; }
function sndOutdoors(now) {
      const gy = (x, z) => (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(x, z) : 0);
      if (typeof quarryCrushing !== 'undefined' && quarryCrushing && typeof SITE !== 'undefined' && SITE.quarry) {
        const c = SITE.quarry.crusher || { x: -190, z: -205 };
        keloSoundLoop('crusher', 'crusher', c.x, gy(c.x, c.z) + 2, c.z); keloSoundLoop('screens', 'screen', -175, gy(-175, -192) + 2, -192);
      }
      if (typeof blastFx !== 'undefined' && blastFx !== sndSeen.blast) {
        // (heard after the sound has come that far: 343 m a second)
        if (blastFx && blastFx.t < 0.6) { const p = blastFx.root.position, E = sndS.ear; keloSound('blast', p.x, p.y, p.z, 1, 1, Math.hypot(E.x - p.x, E.y - p.y, E.z - p.z) / 549); }
        sndSeen.blast = blastFx;
      }
      const timber = state.speechBubble === 'Timber!';
      if (timber && !sndSeen.timber) keloSound('treefall', keloGroup.position.x, 0.5, keloGroup.position.z, 1, 1, 0.95);
      sndSeen.timber = timber;
      if (typeof plantViz !== 'undefined' && typeof plantSpot === 'function') {
        if (plantViz.batch && sndAny(plantViz.batch)) { const p = plantSpot('batch', 'mixer'); if (p) keloSoundLoop('batch', 'plant', p.x, 2, p.z); }
        if (plantViz.asphalt && sndAny(plantViz.asphalt)) { const p = plantSpot('asphalt', 'burner'); if (p) keloSoundLoop('asphalt', plantViz.asphalt.burner ? 'roar' : 'plant', p.x, 2, p.z); }
      }
      if (typeof farmImplState !== 'undefined' && farmImplState.working && typeof farmImplMeshes !== 'undefined') { const m = farmImplMeshes[farmImplState.working]; if (m) keloSoundLoop('impl', 'implement', m.position.x, m.position.y + 0.5, m.position.z); }
      if (typeof farm2V !== 'undefined' && farm2V.sprites && now > sndSeen.animal) {
        sndSeen.animal = now + 2500 + Math.random() * 5000;
        // one animal near the listener now and then, never a dead one
        let best = null, bd = 60;
        for (const s of farm2V.sprites.values()) { if (s.mode === 'dead' || !(s.kind === 'hen' || s.kind === 'dairy' || s.kind === 'beef')) continue; const d = Math.hypot(s.x - sndS.ear.x, s.z - sndS.ear.z) * (0.6 + Math.random()); if (d < bd) { bd = d; best = s; } }
        if (best) keloSound(best.kind === 'hen' ? 'hen' : 'cow', best.x, gy(best.x, best.z) + 0.8, best.z, 1, 0.9 + Math.random() * 0.2);
      }
      if (typeof choreMachines !== 'undefined') for (const k of ['mower', 'blower']) { const m = choreMachines[k]; if (m && m.on) keloSoundLoop(k, 'mower', m.x, gy(m.x, m.z) + 0.5, m.z, 1, k === 'blower' ? 0.75 : 1); }
      if (typeof snowPush !== 'undefined' && snowPush.blade === 1 && !state.riding) sndAtHim('snow', 'scrape');
      const w = typeof pcWater !== 'undefined' && pcWater && pcWater.source ? pcWater.source() : null;
      if (w) { const p = w.pos || keloGroup.position; keloSoundLoop('water', 'water', p.x, p.y, p.z); }
      if (typeof solarKit !== 'undefined' && solarKit.water && solarKit.pole && solarKit.pole.mode === 'work') sndAtHim('water', 'water');
      if (typeof pastimeStoveGroup !== 'undefined' && pastimeStoveGroup && pastimeStoveGroup.userData.cooking) keloSoundLoop('stove', 'sizzle', PASTIME_SPOTS.stove.x, 1, PASTIME_SPOTS.stove.z);
      if (typeof pastimeFire !== 'undefined' && pastimeFire && pastimeFire.light && pastimeFire.light.intensity > 0.3) keloSoundLoop('fire', 'fire', PASTIME_SPOTS.campfire.x, gy(PASTIME_SPOTS.campfire.x, PASTIME_SPOTS.campfire.z), PASTIME_SPOTS.campfire.z);
      if (typeof ambCar !== 'undefined' && ambCar && ambCar.model && ambCar.model.visible && ambCar.wait <= 0) { const p = ambCar.model.position; keloSoundLoop('towncar', 'car', p.x, p.y + 0.5, p.z); }
      if (typeof laTrainOnLine === 'function' && typeof railCrossings !== 'undefined' && railShown) {
        const tr = laTrainOnLine();
        if (tr) for (let i = 0; i < railCrossings.length; i++) { const c = railCrossings[i]; if (Math.hypot(tr.x - c.x, tr.z - c.z) < 140) keloSoundLoop('xing' + i, 'bell', c.x, gy(c.x, c.z) + 2, c.z); }
      }
    }
// Songbirds: the real flocks (js/wildlife.js), one bird of a flock that has settled, by day. They sing in spring and
// early summer, most at dawn; the rest of the year they only call; seldom in rain and in a strong wind
const SND_BIRDS = {
  'American robin': { sing: 'robin' }, 'Black-capped chickadee': { sing: 'feebee', call: 'deedee' }, "Steller's jay": { call: 'jay' }, 'Western meadowlark': { sing: 'meadowlark' }
};
const SND_BIRD_GAP = { Spring: 9, Summer: 14, Autumn: 32, Winter: 42 };   // seconds from one song or call to the next, about
function sndBirds(now) {
      if (typeof wildBirdFlocks === 'undefined' || !wildBirdFlocks.length) return;
      const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      if (dark > 0.4) return;
      for (const f of wildBirdFlocks) {
        const B = f.sp && SND_BIRDS[f.sp.name];
        if (!B || now < (f.sndAt || 0)) continue;
        const w = worldNow(), gap = (SND_BIRD_GAP[w.season] || 20) * (w.hour < 8.5 ? 0.6 : w.hour > 11 && w.hour < 16 ? 1.4 : 1) * (typeof isRaining === 'function' && isRaining() ? 3 : 1) * (windNow().strength > 0.65 ? 2 : 1);
        const first = !f.sndAt;
        f.sndAt = now + gap * 1000 * (0.4 + Math.random() * 1.2);
        if (first || f.mode !== 'down' || f.roost) continue;
        const b = f.birds[Math.floor(Math.random() * f.birds.length)], season = w.season === 'Spring' || w.season === 'Summer';
        const kind = season && B.sing && (!B.call || Math.random() < 0.65) ? B.sing : B.call;
        if (kind && b) keloSound(kind, b.pos.x, b.pos.y, b.pos.z, 1, 0.96 + Math.random() * 0.08);
      }
    }
// Crickets: from dusk to dawn in summer, fainter in autumn, none in rain. Each has its own place in the grass (about
// one in two squares of SND_CRICKET.cell units); the three nearest the listener are heard, and one stops while Kelo is by it
const SND_CRICKET = { cell: 13, near: 5, hush: 7000 };
const sndCrickets = { cells: new Map(), at: 0, list: [], season: '', left: 0, more: false };
function sndCricketIn(ix, iz) {
      const C = sndCrickets, key = ix + ',' + iz;
      let q = C.cells.get(key);
      if (q !== undefined) return q;
      if (C.left <= 0) { C.more = true; return null; }   // (a few new places a look, not all at once: what grows there takes a while to work out)
      C.left--;
      if (C.cells.size > 600) C.cells.clear();
      const h = n => ((Math.sin(ix * 127.1 + iz * 311.7 + n * 74.7) * 43758.5453) % 1 + 1) % 1, x = (ix + 0.15 + h(1) * 0.7) * SND_CRICKET.cell, z = (iz + 0.15 + h(2) * 0.7) * SND_CRICKET.cell;
      q = h(3) < 0.5 && groundKindAt(x, z) === 'grass' && !sndRoomAt(x, 0.5, z) ? { id: 'cricket' + key, x, z, y: getAnalyticalGroundHeight(x, z) + 0.1, rate: 0.95 + h(4) * 0.1, hush: 0, d: 0 } : null;
      C.cells.set(key, q);
      return q;
    }
function sndCricketsNow(now) {
      const C = sndCrickets, dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
      if (dark < 0.25 || typeof groundKindAt !== 'function') return;
      const season = worldNow().season, k = (season === 'Summer' ? 1 : season === 'Autumn' ? 0.5 : 0) * Math.min(1, 0.3 + (dark - 0.25) / 0.2);
      if (!k || (typeof isRaining === 'function' && isRaining())) return;
      if (season !== C.season) { C.season = season; C.cells.clear(); C.at = 0; }
      const E = sndS.ear;
      if (now >= C.at) {
        C.at = now + 500; C.list.length = 0; C.left = 2; C.more = false;
        const cx = Math.floor(E.x / SND_CRICKET.cell), cz = Math.floor(E.z / SND_CRICKET.cell);
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const q = sndCricketIn(cx + a, cz + b); if (q) { q.d = Math.hypot(q.x - E.x, q.z - E.z); C.list.push(q); } }
        if (C.more) C.at = now;
        C.list.sort((a, b) => a.d - b.d); if (C.list.length > 3) C.list.length = 3;
      }
      const P = keloGroup.position;
      for (const q of C.list) {
        if (state.isWalking && Math.hypot(P.x - q.x, P.z - q.z) < SND_CRICKET.near) q.hush = now + SND_CRICKET.hush;
        if (now >= q.hush) keloSoundLoop(q.id, 'cricket', q.x, q.y, q.z, k, q.rate);
      }
    }
// The train by how far it came since the last look
function sndTrain(now) {
      const tr = typeof laTrip !== 'undefined' ? laTrip.train : null;
      if (!tr || !tr.cars || !tr.cars[0] || !Number.isFinite(tr.s)) { sndSeen.train = null; return; }
      const dt = (now - sndSeen.trainAt) / 1000, sp = sndSeen.train === null || dt <= 0 ? 0 : Math.abs(tr.s - sndSeen.train) / dt;
      sndSeen.train = tr.s; sndSeen.trainAt = now;
      if (sp < 0.2) return;
      sndDoorV = sndDoorV || new THREE.Vector3(); tr.cars[0].group.getWorldPosition(sndDoorV);
      keloSoundLoop('train', 'train', sndDoorV.x, sndDoorV.y + 1, sndDoorV.z, Math.min(1, 0.35 + sp / 25), 0.6 + Math.min(0.9, sp / 28));
    }

// --- Los Angeles -------------------------------------------------------------------------------------------------
const sndCars = [{ id: 'la-car0', car: null, d: 0 }, { id: 'la-car1', car: null, d: 0 }, { id: 'la-car2', car: null, d: 0 }];
const sndPier = { x: 0, z: 0 };
function sndLA(now) {
      const W = laWorld, E = sndS.ear, O = LA_ORIGIN;
      const T = W.traffic;
      if (T) {
        // the three nearest cars that are moving; a car keeps its voice while it is one of them
        const near = (c, lim) => { const p = c.pos; return p && Math.abs(c.v || 0) > 0.3 ? Math.hypot(O.x + p.x - E.x, O.z + p.z - E.z) : lim; };
        for (const s of sndCars) { s.d = s.car ? near(s.car, 1e9) : 1e9; if (s.d > 60) { s.car = null; s.d = 1e9; } }
        for (const list of [T.cars, T.others]) if (list) for (const c of list) {
          const d = near(c, 1e9);
          if (d > 60 || sndCars.some(s => s.car === c)) continue;
          const far = sndCars.reduce((a, b) => (a.d >= b.d ? a : b));
          if (d < far.d - 6) { far.car = c; far.d = d; }
        }
        for (const s of sndCars) if (s.car) { const v = Math.abs(s.car.v); keloSoundLoop(s.id, 'car', O.x + s.car.pos.x, (O.y || 0) + 0.6, O.z + s.car.pos.z, Math.min(1, 0.25 + v / 14), 0.7 + Math.min(0.7, v / 18)); }
      }
      // the Kuber's door, on its latch and shut (js/lalife.js laKuberDoor)
      if (T && T.others) for (const c of T.others) {
        const dr = c.rig && c.rig.door, at = c.car && c.car.position;
        if (!dr || !at || !dr.rotation) continue;
        const a = Math.abs(dr.rotation.y), was = c.sndDoor || 0; c.sndDoor = a;
        if (was <= 0.02 && a > 0.02) keloSound('latch', at.x, at.y + 1, at.z); else if (was > 0.02 && a <= 0.02) keloSound('cardoor', at.x, at.y + 1, at.z);
      }
      // the shops' doors (js/lashops.js laAnimateDoor): the latch, a sliding leaf's rollers, the leaf home in its frame
      if (W.shops) for (const id in W.shops) {
        const s = W.shops[id], D = s.doorCtrl;
        if (!D || !s.g) continue;
        const o = D.getOpen(), was = s.sndOpen || 0; s.sndOpen = o;
        if (o === was) continue;
        sndDoorV = sndDoorV || new THREE.Vector3(); sndDoorV.set(s.door.x, 1.2, s.door.z); s.g.localToWorld(sndDoorV);
        if (o > 0 && D.leaves && D.leaves[0]) s.sndSlide = D.leaves[0].pivot.rotation.y === 0;   // (a sliding leaf never turns)
        if (s.sndSlide && o > 0) keloSoundLoop('shop' + id, 'slidedoor', sndDoorV.x, sndDoorV.y, sndDoorV.z);
        if (was === 0 && !s.sndSlide) keloSound('latch', sndDoorV.x, sndDoorV.y, sndDoorV.z);
        if (o === 0) keloSound('doorshut', sndDoorV.x, sndDoorV.y, sndDoorV.z, s.sndSlide ? 0.3 : 0.55, 1.3);
      }
      // the gulls over the beach: a long call standing, a mew on the wing; quiet at night
      if (W.gulls && W.gulls.length && now > sndSeen.gull) {
        const first = !sndSeen.gull; sndSeen.gull = now + 5000 + Math.random() * 11000;
        const u = W.gulls[Math.floor(Math.random() * W.gulls.length)];
        if (!first && !(typeof skyDarkness === 'function' && skyDarkness() > 0.5)) keloSound(u.mode === 'stand' ? 'gull' : 'mew', O.x + u.x, u.y + 0.4, O.z + u.z, 1, 0.92 + Math.random() * 0.16);
      }
      const P = W.crowd && W.crowd.people;
      if (P) {
        let n = 0, x = 0, z = 0;
        for (const p of P) { const r = p.root && p.root.position; if (r && p.root.visible !== false && Math.hypot(O.x + r.x - E.x, O.z + r.z - E.z) < 30) { n++; x += r.x; z += r.z; } }
        if (n > 1) keloSoundLoop('crowd', 'crowd', O.x + x / n, 1.6, O.z + z / n, Math.min(1, n / 14));
      }
      if (typeof laPierPt === 'function') {
        const at = (p, id, kind, vol, rate) => { if (!p) return; const q = laPierPt(p, sndPier) || sndPier; keloSoundLoop(id, kind, O.x + q.x, 3, O.z + q.z, vol, rate); };
        if (W.coaster && Math.abs(W.coaster.v || 0) > 0.3 && W.coaster.cars && W.coaster.cars[0]) at(W.coaster.cars[0].position, 'coaster', 'coaster', Math.min(1, 0.4 + W.coaster.v / 25), 0.7 + Math.min(1, W.coaster.v / 22));
        if (W.wheel && W.wheel.phase === 'turn') at(W.wheel.c, 'wheel', 'ride');
        if (W.carousel && W.carousel.w > 0.02) at(W.carousel.c, 'carousel', 'ride', 1, 1.5);
      }
      if (W.fireworkAt && W.fireworkAt !== sndSeen.firework) { const f = sndSeen.firework = W.fireworkAt; keloSound('firework', O.x + f[0], f[1], O.z + f[2], 1, 1, Math.min(1.2, Math.hypot(O.x + f[0] - E.x, O.z + f[2] - E.z) / 549)); }
      if (W.streets && W.streets.crossings && (W.signalNs === 'green' || W.signalEw === 'green') && now > sndSeen.beep) {
        sndSeen.beep = now + 1000;
        let b = null, bd = 26;
        for (const c of W.streets.crossings) { const d = Math.hypot(O.x + c.x - E.x, O.z + c.z - E.z); if (d < bd) { bd = d; b = c; } }
        if (b) keloSound('walkbeep', O.x + b.x, 2.4, O.z + b.z);
      }
    }

// --- Ten times a second, from js/soundwork.js sndTick. Each part by itself: one that fails never silences the rest --------
function sndGuard(name, fn, now) {
      if (sndS.bad.has(name)) return;
      try { fn(now); } catch (e) { sndS.bad.add(name); if (typeof console !== 'undefined') console.warn('sound: ' + name + ' stopped:', e); }
    }
function sndWatch(now) {
      if (typeof state === 'undefined' || typeof keloGroup === 'undefined' || !keloGroup) return;
      sndGuard('vehicles', sndVehicles, now); sndGuard('train', sndTrain, now); sndGuard('buildings', sndBuildings, now);
      if (typeof laTrip !== 'undefined' && laTrip.inLA) { if (typeof laWorld !== 'undefined' && laWorld) sndGuard('la', sndLA, now); }
      else { sndGuard('outdoors', sndOutdoors, now); sndGuard('birds', sndBirds, now); sndGuard('crickets', sndCricketsNow, now); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(now => sndGuard('hands', sndHandsFrame, now));
