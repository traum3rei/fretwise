class Capture extends AudioWorkletProcessor {
  constructor(opts) {
    super();
    this.channel = opts.processorOptions.channel;
    this.a = new Float32Array(opts.processorOptions.hop || 2048);
    this.i = 0;
  }
  process(inputs) {
    const input = inputs[0][this.channel] || inputs[0][0];
    if (input)
      for (let j = 0; j < input.length; j++) {
        this.a[this.i++] = input[j];
        if (this.i === this.a.length) {
          const block = this.a;
          this.port.postMessage(
            { block, end: (currentFrame + j + 1) / sampleRate },
            [block.buffer],
          );
          this.a = new Float32Array(this.i);
          this.i = 0;
        }
      }
    return true;
  }
}
registerProcessor("capture", Capture);
