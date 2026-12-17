import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeInput,
  validateValue,
  formatFromDecimal,
  groupBinary,
  checkAnswer,
  getNibbleTable,
  explainConversion,
  generateHint,
  generateQuestion,
} from '../js/conversions.js';

test('normalizeInput limpa espaços, sublinhados e prefixos', () => {
  assert.equal(normalizeInput(' 0b1010 0101 ', 'bin'), '10100101');
  assert.equal(normalizeInput('0xaf', 'hex'), 'AF');
  assert.equal(normalizeInput(' 255 ', 'dec'), '255');
});

test('validateValue aceita válidos e rejeita inválidos', () => {
  assert.deepEqual(validateValue('1010', 'bin').decimal, 10);
  assert.deepEqual(validateValue('FF', 'hex').decimal, 255);
  assert.equal(validateValue('102', 'bin').valid, false);
  assert.equal(validateValue('G1', 'hex').valid, false);
  assert.equal(validateValue('70000', 'dec', 65535).valid, false);
  assert.equal(validateValue('', 'dec').valid, false);
});

test('formatFromDecimal converte corretamente para dec, bin e hex', () => {
  assert.equal(formatFromDecimal(0, 'bin', 4), '0000');
  assert.equal(formatFromDecimal(10, 'hex'), 'A');
  assert.equal(formatFromDecimal(165, 'bin', 8), '10100101');
  assert.equal(formatFromDecimal(165, 'hex', 2), 'A5');
  assert.equal(formatFromDecimal(255, 'dec'), '255');
});

test('groupBinary agrupa bits de 4 em 4 corretamente', () => {
  assert.equal(groupBinary('10100101'), '1010 0101');
  assert.equal(groupBinary('101', true), '0101');
  assert.equal(groupBinary('11010', true), '0001 1010');
});

test('checkAnswer ignora zeros à esquerda e caixa de texto', () => {
  assert.equal(checkAnswer('00001010', 10, 'bin').correct, true);
  assert.equal(checkAnswer('0a', 10, 'hex').correct, true);
  assert.equal(checkAnswer('0xA5', 165, 'hex').correct, true);
  assert.equal(checkAnswer('164', 165, 'dec').correct, false);
  assert.equal(checkAnswer('XYZ', 10, 'hex').invalid, true);
});

test('getNibbleTable devolve exatamente 16 entradas consistentes', () => {
  const table = getNibbleTable();
  assert.equal(table.length, 16);
  assert.deepEqual(table[0], { dec: '0', bin: '0000', hex: '0' });
  assert.deepEqual(table[10], { dec: '10', bin: '1010', hex: 'A' });
  assert.deepEqual(table[15], { dec: '15', bin: '1111', hex: 'F' });
});

test('explainConversion funciona para todas as 6 direções e zero', () => {
  const pairs = [
    ['dec', 'bin'],
    ['dec', 'hex'],
    ['bin', 'dec'],
    ['hex', 'dec'],
    ['bin', 'hex'],
    ['hex', 'bin'],
  ];
  for (const val of [0, 1, 10, 42, 165, 255, 4095]) {
    for (const [from, to] of pairs) {
      const exp = explainConversion(val, from, to);
      assert.equal(exp.toStr, formatFromDecimal(val, to));
      assert.ok(exp.steps.length >= 2);
      const hint = generateHint(val, from, to);
      assert.ok(hint.length > 5);
    }
  }
});

test('generateQuestion respeita limites e pares configurados', () => {
  for (let i = 0; i < 30; i++) {
    const q = generateQuestion({
      pairs: [['dec', 'bin'], ['bin', 'hex']],
      min: 5,
      max: 200,
      bitWidth: 8,
    });
    assert.ok(q.value >= 5 && q.value <= 200);
    assert.ok(['dec', 'bin'].includes(q.fromBase));
    assert.equal(checkAnswer(q.expected, q.value, q.toBase).correct, true);
  }
});
