class Capture extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    this.channel = opts.processorOptions.channel;
    this.a = new Float32Array(2048);
    this.i = 0;
  }
  process(inputs) {
    const input = inputs[0][this.channel] || inputs[0][0];
    if (input)
      for (const v of input) {
        this.a[this.i++] = v;
        if (this.i === this.a.length) {
          this.port.postMessage(this.a);
          this.i = 0;
        }
      }
    return true;
  }
}
registerProcessor("capture", Capture);
