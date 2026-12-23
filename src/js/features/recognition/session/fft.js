/** Transformée de Fourier rapide : du son vers ses fréquences. `size` est une puissance de 2. */

/** Rend une fonction `transform(real, imaginary)`, qui travaille sur place. */
export function createFourierTransform(size) {
  const cosines = new Float32Array(size / 2);
  const sines = new Float32Array(size / 2);
  for (let i = 0; i < size / 2; i++) {
    cosines[i] = Math.cos((2 * Math.PI * i) / size);
    sines[i] = Math.sin((2 * Math.PI * i) / size);
  }
  const order = createReversedOrder(size);

  return function transform(real, imaginary) {
    for (let i = 0; i < size; i++) {
      if (order[i] <= i) continue;
      swap(real, i, order[i]);
      swap(imaginary, i, order[i]);
    }
    for (let length = 2; length <= size; length *= 2) {
      const half = length / 2;
      const step = size / length;
      for (let start = 0; start < size; start += length) {
        for (let k = 0, angle = 0; k < half; k++, angle += step) {
          const a = start + k;
          const b = a + half;
          const x = real[b] * cosines[angle] + imaginary[b] * sines[angle];
          const y = imaginary[b] * cosines[angle] - real[b] * sines[angle];
          real[b] = real[a] - x;
          imaginary[b] = imaginary[a] - y;
          real[a] += x;
          imaginary[a] += y;
        }
      }
    }
  };
}

function swap(values, i, j) {
  const value = values[i];
  values[i] = values[j];
  values[j] = value;
}

/** Place de chaque valeur quand on lit les chiffres binaires de son numéro à l'envers. */
function createReversedOrder(size) {
  const digits = Math.log2(size);
  const order = new Uint16Array(size);
  for (let i = 0; i < size; i++) {
    let reversed = 0;
    for (let digit = 0; digit < digits; digit++) {
      reversed |= ((i >> digit) & 1) << (digits - 1 - digit);
    }
    order[i] = reversed;
  }
  return order;
}
