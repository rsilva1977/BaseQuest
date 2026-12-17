/**
 * Motor matemático de sistemas de numeração (Decimal, Binário, Hexadecimal).
 * Módulo puro (sem dependências de DOM) para facilitar testes unitários.
 */

export const BASES = {
  dec: {
    id: 'dec',
    radix: 10,
    name: 'Decimal',
    short: 'DEC',
    subscript: '₁₀',
    prefix: '',
    digits: '0123456789',
    pattern: /^[0-9]+$/,
    color: 'var(--color-dec)',
  },
  bin: {
    id: 'bin',
    radix: 2,
    name: 'Binário',
    short: 'BIN',
    subscript: '₂',
    prefix: '0b',
    digits: '01',
    pattern: /^[01]+$/,
    color: 'var(--color-bin)',
  },
  hex: {
    id: 'hex',
    radix: 16,
    name: 'Hexadecimal',
    short: 'HEX',
    subscript: '₁₆',
    prefix: '0x',
    digits: '0123456789ABCDEF',
    pattern: /^[0-9A-Fa-f]+$/,
    color: 'var(--color-hex)',
  },
};

export const MAX_VALUE = 65535; // 16 bits (FFFF₁₆)

/**
 * Normaliza uma entrada textual para uma dada base (remove espaços, prefixos 0b/0x, etc.).
 */
export function normalizeInput(raw, baseId) {
  if (typeof raw !== 'string') raw = String(raw ?? '');
  let cleaned = raw.trim().replace(/[\s_]/g, '').toUpperCase();
  if (baseId === 'bin' && cleaned.startsWith('0B')) {
    cleaned = cleaned.slice(2);
  } else if (baseId === 'hex' && cleaned.startsWith('0X')) {
    cleaned = cleaned.slice(2);
  }
  return cleaned;
}

/**
 * Valida se uma string representa um número válido na base indicada (e dentro de maxVal).
 */
export function validateValue(raw, baseId, maxVal = MAX_VALUE) {
  const base = BASES[baseId];
  if (!base) return { valid: false, error: 'Base desconhecida.' };
  const cleaned = normalizeInput(raw, baseId);
  if (!cleaned) return { valid: false, error: 'Introduz um valor.' };
  if (!base.pattern.test(cleaned)) {
    return {
      valid: false,
      error: `Dígitos inválidos para ${base.name} (permitidos: ${base.digits}).`,
    };
  }
  const decimal = parseInt(cleaned, base.radix);
  if (!Number.isFinite(decimal) || decimal < 0 || decimal > maxVal) {
    return {
      valid: false,
      error: `O valor deve estar entre 0 e ${maxVal} (decimal).`,
    };
  }
  return { valid: true, cleaned, decimal };
}

/**
 * Converte um inteiro não-negativo para a base pedida.
 * @param {number} decimal
 * @param {'dec'|'bin'|'hex'} targetBase
 * @param {number} [minWidth=0]
 */
export function formatFromDecimal(decimal, targetBase, minWidth = 0) {
  const base = BASES[targetBase];
  if (!base) throw new Error(`Base inválida: ${targetBase}`);
  const n = Math.max(0, Math.floor(decimal));
  let str = n.toString(base.radix).toUpperCase();
  if (minWidth > 0 && str.length < minWidth) {
    str = str.padStart(minWidth, '0');
  }
  return str;
}

/**
 * Agrupa dígitos binários de 4 em 4 (da direita para a esquerda) para facilitar leitura.
 */
export function groupBinary(binStr, padToMultipleOf4 = false) {
  let clean = normalizeInput(binStr, 'bin');
  if (!clean) return '0';
  if (padToMultipleOf4) {
    const rem = clean.length % 4;
    if (rem !== 0) clean = clean.padStart(clean.length + (4 - rem), '0');
  }
  const groups = [];
  for (let i = clean.length; i > 0; i -= 4) {
    groups.unshift(clean.slice(Math.max(0, i - 4), i));
  }
  return groups.join(' ');
}

/**
 * Compara a resposta do aluno com o valor decimal esperado na base de destino.
 * Ignora zeros à esquerda (ex: "0101" == "101", "0A" == "A") e espaços/prefixos.
 */
export function checkAnswer(userRaw, expectedDecimal, targetBase) {
  const validation = validateValue(userRaw, targetBase, MAX_VALUE * 16);
  if (!validation.valid) {
    return {
      correct: false,
      invalid: true,
      error: validation.error,
      userDecimal: null,
      expectedFormatted: formatFromDecimal(expectedDecimal, targetBase),
    };
  }
  const correct = validation.decimal === expectedDecimal;
  return {
    correct,
    invalid: false,
    userDecimal: validation.decimal,
    userCleaned: validation.cleaned,
    expectedFormatted: formatFromDecimal(expectedDecimal, targetBase),
  };
}

/**
 * Converte um dígito hexadecimal (0-F) para o seu valor decimal (0-15).
 */
export function hexDigitToDec(ch) {
  return parseInt(ch.toUpperCase(), 16);
}

/**
 * Gera a tabela de referência 0..15 em Decimal, Binário (4 bits) e Hexadecimal.
 */
export function getNibbleTable() {
  return Array.from({ length: 16 }, (_, i) => ({
    dec: String(i),
    bin: i.toString(2).padStart(4, '0'),
    hex: i.toString(16).toUpperCase(),
  }));
}

/**
 * Gera os passos pedagógicos detalhados para converter um número de `fromBase` para `toBase`.
 * Retorna um objeto estruturado para renderização na UI.
 */
export function explainConversion(decimalValue, fromBase, toBase) {
  const n = Math.max(0, Math.floor(decimalValue));
  const fromStr = formatFromDecimal(n, fromBase);
  const toStr = formatFromDecimal(n, toBase);

  if (fromBase === toBase) {
    return {
      title: `O número já está em ${BASES[toBase].name}`,
      method: 'Identidade',
      fromStr,
      toStr,
      steps: [
        {
          heading: 'Sem conversão necessária',
          detail: `${fromStr}${BASES[fromBase].subscript} = ${toStr}${BASES[toBase].subscript}`,
        },
      ],
    };
  }

  // 1) Binário -> Decimal OU Hexadecimal -> Decimal (Expansão em potências)
  if (toBase === 'dec') {
    const radix = BASES[fromBase].radix;
    const digits = fromStr.split('');
    const len = digits.length;
    const terms = digits.map((d, idx) => {
      const power = len - 1 - idx;
      const val = parseInt(d, radix);
      const weight = radix ** power;
      return {
        digit: d,
        val,
        power,
        weight,
        product: val * weight,
      };
    });

    const activeTerms = terms.filter((t) => t.val > 0);
    const polyExpr = terms
      .map((t) => `(${t.val} × ${radix}^${t.power})`)
      .join(' + ');
    const productsExpr =
      activeTerms.length > 0
        ? activeTerms.map((t) => `${t.product}`).join(' + ')
        : '0';

    return {
      title: `${BASES[fromBase].name} → Decimal`,
      method: `Soma de potências de ${radix}`,
      fromStr,
      toStr,
      terms,
      steps: [
        {
          heading: `1. Identificar o peso de cada posição (potências de ${radix})`,
          detail: terms
            .map((t) => `${t.digit} → ${radix}^${t.power} = ${t.weight}`)
            .join('  |  '),
        },
        {
          heading: '2. Multiplicar cada dígito pelo seu peso',
          detail: polyExpr,
        },
        {
          heading: '3. Somar os resultados',
          detail: `${productsExpr} = ${n}₁₀`,
        },
      ],
    };
  }

  // 2) Decimal -> Binário OU Decimal -> Hexadecimal (Divisões sucessivas)
  if (fromBase === 'dec') {
    const radix = BASES[toBase].radix;
    const divisions = [];
    if (n === 0) {
      divisions.push({
        dividend: 0,
        divisor: radix,
        quotient: 0,
        remainder: 0,
        remainderDigit: '0',
      });
    } else {
      let current = n;
      while (current > 0) {
        const quotient = Math.floor(current / radix);
        const remainder = current % radix;
        divisions.push({
          dividend: current,
          divisor: radix,
          quotient,
          remainder,
          remainderDigit: remainder.toString(radix).toUpperCase(),
        });
        current = quotient;
      }
    }

    const remaindersReversed = divisions
      .map((d) => d.remainderDigit)
      .reverse()
      .join('');

    return {
      title: `Decimal → ${BASES[toBase].name}`,
      method: `Divisões sucessivas por ${radix}`,
      fromStr,
      toStr,
      divisions,
      steps: [
        {
          heading: `1. Dividir sucessivamente por ${radix} até o quociente ser 0`,
          detail: divisions
            .map(
              (d) =>
                `${d.dividend} ÷ ${radix} = ${d.quotient} (resto ${d.remainder}${
                  d.remainder >= 10 ? ` = ${d.remainderDigit}` : ''
                })`
            )
            .join('\n'),
        },
        {
          heading: '2. Ler os restos de baixo para cima (do último para o primeiro)',
          detail: `${n}₁₀ = ${remaindersReversed}${BASES[toBase].subscript}`,
        },
      ],
    };
  }

  // 3) Binário -> Hexadecimal (Agrupamento de 4 em 4 bits)
  if (fromBase === 'bin' && toBase === 'hex') {
    const paddedLen = Math.max(4, Math.ceil(fromStr.length / 4) * 4);
    const padded = fromStr.padStart(paddedLen, '0');
    const nibbles = [];
    for (let i = 0; i < padded.length; i += 4) {
      const bits = padded.slice(i, i + 4);
      const dec = parseInt(bits, 2);
      const hex = dec.toString(16).toUpperCase();
      nibbles.push({ bits, dec, hex });
    }

    return {
      title: 'Binário → Hexadecimal',
      method: 'Agrupamento em blocos de 4 bits (nibbles)',
      fromStr,
      toStr,
      nibbles,
      steps: [
        {
          heading: '1. Agrupar os bits de 4 em 4 da direita para a esquerda (completar com 0 à esquerda se necessário)',
          detail: nibbles.map((nb) => nb.bits).join('  |  '),
        },
        {
          heading: '2. Converter cada bloco de 4 bits no seu dígito hexadecimal',
          detail: nibbles
            .map((nb) => `${nb.bits}₂ = ${nb.dec}₁₀ = ${nb.hex}₁₆`)
            .join('  |  '),
        },
        {
          heading: '3. Juntar os dígitos hexadecimais',
          detail: `${fromStr}₂ = ${toStr}₁₆`,
        },
      ],
    };
  }

  // 4) Hexadecimal -> Binário (Cada dígito hex = 4 bits)
  if (fromBase === 'hex' && toBase === 'bin') {
    const nibbles = fromStr.split('').map((ch) => {
      const dec = parseInt(ch, 16);
      const bits = dec.toString(2).padStart(4, '0');
      return { hex: ch, dec, bits };
    });

    const fullBin = nibbles.map((nb) => nb.bits).join('');
    return {
      title: 'Hexadecimal → Binário',
      method: 'Expansão de cada dígito em 4 bits (nibble)',
      fromStr,
      toStr,
      nibbles,
      steps: [
        {
          heading: '1. Converter cada dígito hexadecimal para 4 bits binários',
          detail: nibbles
            .map((nb) => `${nb.hex}₁₆ (${nb.dec}₁₀) → ${nb.bits}₂`)
            .join('  |  '),
        },
        {
          heading: '2. Juntar todos os blocos de 4 bits',
          detail: `${fromStr}₁₆ = ${nibbles.map((nb) => nb.bits).join(' ')}₂${
            fullBin !== toStr ? ` (ou ${toStr}₂ sem zeros à esquerda)` : ''
          }`,
        },
      ],
    };
  }

  return {
    title: 'Conversão',
    method: '',
    fromStr,
    toStr,
    steps: [],
  };
}

/**
 * Gera uma dica curta e progressiva sem dar logo a resposta final.
 */
export function generateHint(decimalValue, fromBase, toBase) {
  const fromStr = formatFromDecimal(decimalValue, fromBase);

  if (fromBase === 'bin' && toBase === 'dec') {
    const bits = fromStr.split('');
    const activeWeights = bits
      .map((b, i) => (b === '1' ? 2 ** (bits.length - 1 - i) : null))
      .filter((w) => w !== null);
    if (activeWeights.length === 0) return 'Todos os bits são 0 — qual é o valor?';
    return `Soma os pesos das posições que têm o bit 1: ${activeWeights.join(' + ')} = ?`;
  }

  if (fromBase === 'dec' && toBase === 'bin') {
    if (decimalValue === 0) return 'O zero é 0 em qualquer base!';
    const highestPow = Math.floor(Math.log2(decimalValue));
    const highestWeight = 2 ** highestPow;
    return `A maior potência de 2 que cabe em ${decimalValue} é ${highestWeight} (2^${highestPow}). Sobra ${
      decimalValue - highestWeight
    } para distribuir pelos restantes bits!`;
  }

  if (fromBase === 'hex' && toBase === 'dec') {
    const digits = fromStr.split('');
    const parts = digits.map((d, idx) => {
      const p = digits.length - 1 - idx;
      const val = parseInt(d, 16);
      return `${d} (${val}) × 16^${p} (${16 ** p})`;
    });
    return `Multiplica cada dígito pela potência de 16 correspondente e soma: ${parts.join(' + ')}.`;
  }

  if (fromBase === 'dec' && toBase === 'hex') {
    const q = Math.floor(decimalValue / 16);
    const r = decimalValue % 16;
    if (q === 0) {
      return `Como ${decimalValue} é menor que 16, basta um único dígito (lembra-te: 10=A, 11=B, 12=C, 13=D, 14=E, 15=F).`;
    }
    return `Divide ${decimalValue} por 16: quociente = ${q}, resto = ${r}. Converte o quociente e o resto para dígitos Hex (0–9, A–F).`;
  }

  if (fromBase === 'bin' && toBase === 'hex') {
    const padded = fromStr.padStart(Math.max(4, Math.ceil(fromStr.length / 4) * 4), '0');
    const groups = [];
    for (let i = 0; i < padded.length; i += 4) {
      groups.push(padded.slice(i, i + 4));
    }
    return `Separa em grupos de 4 bits: [ ${groups.join(' ] [ ')} ]. Usa os pesos 8-4-2-1 em cada grupo e troca 10–15 por A–F!`;
  }

  if (fromBase === 'hex' && toBase === 'bin') {
    const digits = fromStr.split('');
    const vals = digits.map((d) => `${d} = ${parseInt(d, 16)}₁₀`);
    return `Transforma cada dígito Hex num bloco de 4 bits (pesos 8-4-2-1): ${vals.join(', ')}.`;
  }

  return 'Usa a tabela de referência ou decompõe o número em potências da base.';
}

/**
 * Gera uma questão aleatória dada uma configuração.
 */
export function generateQuestion({
  pairs,
  min = 1,
  max = 15,
  bitWidth = 4,
  inputMode = 'auto',
  excludeValue = null,
}) {
  const pair = pairs[Math.floor(Math.random() * pairs.length)];
  const [fromBase, toBase] = pair;

  let value = min;
  let attempts = 0;
  do {
    value = Math.floor(Math.random() * (max - min + 1)) + min;
    attempts++;
  } while (value === excludeValue && max > min && attempts < 10);

  const minWidthFrom =
    fromBase === 'bin' ? bitWidth : fromBase === 'hex' && max > 15 ? 2 : 0;

  let effectiveInputMode = inputMode;
  if (inputMode === 'auto') {
    // Se o destino é binário e cabe até 8 bits, os interruptores de bits são super divertidos!
    effectiveInputMode = toBase === 'bin' && bitWidth <= 8 ? 'switches' : 'keypad';
  }

  const promptValue = formatFromDecimal(value, fromBase, minWidthFrom);
  const promptDisplay =
    fromBase === 'bin' ? groupBinary(promptValue, true) : promptValue;

  return {
    value,
    fromBase,
    toBase,
    bitWidth,
    inputMode: effectiveInputMode,
    promptValue,
    promptDisplay,
    expected: formatFromDecimal(value, toBase),
  };
}
