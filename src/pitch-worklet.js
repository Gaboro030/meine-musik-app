/* Tonhoehe aendern, ohne das Tempo zu aendern (AudioWorklet).
   Klassischer Verzoegerungs-Pitchshifter: zwei Lesekoepfe laufen mit
   veraenderter Geschwindigkeit durch einen Ringpuffer, um eine halbe
   Fensterlaenge versetzt, und werden mit Sinus-Fenstern ueberblendet
   (Summe der Gewichte = 1, kein Pumpen). Fuer +-6 Halbtoene klanglich gut,
   Latenz ~25 ms. Parameter "ratio" = 2^(Halbtoene/12). */
class ResonPitch extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "ratio", defaultValue: 1, minValue: 0.5, maxValue: 2, automationRate: "k-rate" }];
  }
  constructor() {
    super();
    this.W = 2048; // Fenster (Samples)
    this.N = 8192; // Ringpuffer
    this.buf = [new Float32Array(this.N), new Float32Array(this.N)];
    this.w = 0; // Schreibposition
    this.d = 0; // Verzoegerung Kopf 1 (0..W)
  }
  read(ch, pos) {
    const N = this.N;
    const b = this.buf[ch];
    let p = pos % N;
    if (p < 0) p += N;
    const i = Math.floor(p);
    const f = p - i;
    return b[i] * (1 - f) + b[(i + 1) % N] * f;
  }
  process(inputs, outputs, params) {
    const input = inputs[0];
    const output = outputs[0];
    if (!input || !input.length) return true;
    const ratio = params.ratio[0];
    const W = this.W;
    const frames = input[0].length;
    const chs = Math.min(2, output.length);
    for (let n = 0; n < frames; n++) {
      for (let c = 0; c < chs; c++) {
        const src = input[c] || input[0];
        this.buf[c][this.w] = src[n];
      }
      const d1 = this.d;
      const d2 = (this.d + W / 2) % W;
      // Gewichte: sin^2 und cos^2 ergeben zusammen genau 1
      const g1 = Math.sin((Math.PI * d1) / W) ** 2;
      const g2 = 1 - g1;
      for (let c = 0; c < chs; c++) {
        output[c][n] = this.read(c, this.w - d1 - 64) * g1 + this.read(c, this.w - d2 - 64) * g2;
      }
      this.w = (this.w + 1) % this.N;
      this.d += 1 - ratio;
      if (this.d < 0) this.d += W;
      else if (this.d >= W) this.d -= W;
    }
    return true;
  }
}
registerProcessor("reson-pitch", ResonPitch);
