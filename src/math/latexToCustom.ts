import {
  customSpecToLatex,
  parseCustomFunction,
} from './customParser';

interface GroupResult {
  content: string;
  end: number;
}

const PRESENTATION_NOISE_RE =
  /\\(?:displaystyle|textstyle|allowbreak|quad|qquad|limits|nolimits)\b/g;

function skipSpaces(input: string, index: number): number {
  let i = index;
  while (i < input.length && /\s/.test(input[i])) {
    i += 1;
  }
  return i;
}

function readBracedGroup(input: string, start: number): GroupResult | null {
  const i = skipSpaces(input, start);
  if (i >= input.length || input[i] !== '{') return null;

  let depth = 0;
  for (let pos = i; pos < input.length; pos += 1) {
    const ch = input[pos];
    if (ch === '\\' && pos + 1 < input.length) {
      pos += 1;
      continue;
    }
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(i + 1, pos), end: pos + 1 };
      }
    }
  }
  return null;
}

function readDelimitedPair(
  input: string,
  start: number,
  openToken: string,
  closeToken: string,
): GroupResult | null {
  if (!input.startsWith(openToken, start)) return null;

  let depth = 1;
  let pos = start + openToken.length;
  while (pos < input.length) {
    if (input.startsWith(openToken, pos)) {
      depth += 1;
      pos += openToken.length;
      continue;
    }
    if (input.startsWith(closeToken, pos)) {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(start + openToken.length, pos), end: pos + closeToken.length };
      }
      pos += closeToken.length;
      continue;
    }
    if (input[pos] === '\\' && pos + 1 < input.length) {
      pos += 2;
      continue;
    }
    pos += 1;
  }
  return null;
}

function readOptionalBracketGroup(input: string, start: number): GroupResult | null {
  const i = skipSpaces(input, start);
  if (i >= input.length || input[i] !== '[') return null;

  let depth = 0;
  for (let pos = i; pos < input.length; pos += 1) {
    const ch = input[pos];
    if (ch === '\\' && pos + 1 < input.length) {
      pos += 1;
      continue;
    }
    if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(i + 1, pos), end: pos + 1 };
      }
    }
  }
  return null;
}

function readParenGroup(input: string, start: number): GroupResult | null {
  const i = skipSpaces(input, start);
  if (i >= input.length || input[i] !== '(') return null;

  let depth = 0;
  for (let pos = i; pos < input.length; pos += 1) {
    const ch = input[pos];
    if (ch === '\\' && pos + 1 < input.length) {
      pos += 1;
      continue;
    }
    if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth === 0) {
        return { content: input.slice(i + 1, pos), end: pos + 1 };
      }
    }
  }
  return null;
}

function readSimpleArg(input: string, start: number): GroupResult {
  const i = skipSpaces(input, start);
  if (i >= input.length) return { content: '', end: i };

  // Unary sign prefix inside \sin -x
  if (input[i] === '-' || input[i] === '+') {
    const rest = readSimpleArg(input, i + 1);
    return { content: `${input[i]}${rest.content}`, end: rest.end };
  }

  const paren = readParenGroup(input, i);
  if (paren) return paren;

  const braced = readBracedGroup(input, i);
  if (braced) return braced;

  // Read contiguous term until top-level operator or whitespace
  let pos = i;
  let braceDepth = 0;
  let parenDepth = 0;
  while (pos < input.length) {
    const ch = input[pos];
    if (ch === '\\' && pos + 1 < input.length) {
      // Stop before closing delimiters like \right, \rfloor, \rceil
      const ahead = input.slice(pos);
      if (/^\\(?:right|rfloor|rceil|rvert|le|leq|ge|geq|ne|neq|quad|qquad)\b/.test(ahead)) {
        break;
      }
      const cmdMatch = /^\\[a-zA-Z]+/.exec(ahead);
      if (cmdMatch) {
        pos += cmdMatch[0].length;
        continue;
      }
      pos += 2;
      continue;
    }
    if (ch === '{') braceDepth += 1;
    else if (ch === '}') {
      if (braceDepth === 0) break;
      braceDepth -= 1;
    } else if (ch === '(') parenDepth += 1;
    else if (ch === ')') {
      if (parenDepth === 0) break;
      parenDepth -= 1;
    } else if (braceDepth === 0 && parenDepth === 0) {
      if (ch === '+' || ch === '-' || ch === '=' || ch === '<' || ch === '>' || ch === ';' || ch === ',') {
        break;
      }
      if (/\s/.test(ch)) {
        break;
      }
    }
    pos += 1;
  }

  return { content: input.slice(i, pos), end: pos };
}

function isSimpleAtom(expr: string): boolean {
  const trimmed = expr.trim();
  return /^(?:\d+(?:\.\d+)?|x|e|pi)$/.test(trimmed);
}

function stripOuterParens(expr: string): string {
  let result = expr.trim();
  while (result.startsWith('(') && result.endsWith(')')) {
    let depth = 0;
    let enclosesWhole = true;
    for (let i = 0; i < result.length; i += 1) {
      if (result[i] === '(') depth += 1;
      else if (result[i] === ')') depth -= 1;
      if (depth === 0 && i < result.length - 1) {
        enclosesWhole = false;
        break;
      }
    }
    if (enclosesWhole && depth === 0) {
      result = result.slice(1, -1).trim();
    } else {
      break;
    }
  }
  return result;
}

function wrapIfCompound(expr: string): string {
  const clean = expr.trim();
  if (!clean) return '';
  if (isSimpleAtom(clean)) return clean;
  if (/^[a-zA-Z0-9]+\([^()]*\)$/.test(clean)) return clean;
  if (clean.startsWith('(') && clean.endsWith(')')) {
    // Check if outer parens wrap the whole expression
    if (stripOuterParens(clean) !== clean) return clean;
  }
  return `(${clean})`;
}

function formatFractionExpr(rawNum: string, rawDen: string): string {
  const num = convertLatexSegment(rawNum).trim();
  const den = convertLatexSegment(rawDen).trim();
  if (!num && !den) return '';
  const n = isSimpleAtom(num) ? num : `(${num})`;
  const d = isSimpleAtom(den) ? den : `(${den})`;
  return `(${n}/${d})`;
}

function normalizeSpacingAndArtifacts(raw: string): string {
  let out = raw;
  out = out.replace(/\\placeholder\{[^{}]*\}/g, '');
  out = out.replace(/\\placeholder\[\]/g, '');
  out = out.replace(/\\[,;:!]/g, ' ');
  out = out.replace(/−/g, '-');
  out = out.replace(/×/g, '*');
  out = out.replace(/·/g, '*');
  out = out.replace(/÷/g, '/');
  out = out.replace(/π/g, 'pi');
  out = out.replace(/²/g, '^2');
  out = out.replace(/³/g, '^3');
  out = out.replace(/√/g, '\\sqrt');
  out = out.replace(/∛/g, '\\sqrt[3]');
  // Convert \mathrm{...} and \operatorname{...} to inner plain text
  out = out.replace(/\\(?:mathrm|operatorname)\{([^{}]*)\}/g, '$1');
  return out;
}

const TRIG_COMMAND_MAP: Record<string, string> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  csc: 'csc',
  sec: 'sec',
  cot: 'cot',
  arcsin: 'arcsin',
  arccos: 'arccos',
  arctan: 'arctan',
};

const INVERSE_TRIG_MAP: Record<string, string> = {
  sin: 'arcsin',
  cos: 'arccos',
  tan: 'arctan',
};

function appendToken(out: string, token: string): string {
  if (!token) return out;
  if (out.length === 0) return token;
  const last = out[out.length - 1];
  const first = token[0];
  // Avoid merging identifiers like "pi" + "x" -> "pix" or "sin" + "x"
  if (/[a-zA-Z]/.test(last) && /[a-zA-Z]/.test(first)) {
    return `${out} ${token}`;
  }
  return `${out}${token}`;
}

function convertLatexSegment(input: string): string {
  let out = '';
  let i = 0;

  while (i < input.length) {
    // Handle \left| ... \right| as balanced abs(...)
    if (input.startsWith('\\left|', i)) {
      const pair = readDelimitedPair(input, i, '\\left|', '\\right|');
      if (pair) {
        out = appendToken(out, `abs(${convertLatexSegment(pair.content)})`);
        i = pair.end;
        continue;
      }
      out = appendToken(out, '|');
      i += 6;
      continue;
    }

    // Handle \lvert ... \rvert as balanced abs(...)
    if (input.startsWith('\\lvert', i)) {
      const pair = readDelimitedPair(input, i, '\\lvert', '\\rvert');
      if (pair) {
        out = appendToken(out, `abs(${convertLatexSegment(pair.content)})`);
        i = pair.end;
        continue;
      }
      i += 6;
      continue;
    }

    // Handle \lfloor ... \rfloor
    if (input.startsWith('\\lfloor', i)) {
      const pair = readDelimitedPair(input, i, '\\lfloor', '\\rfloor');
      if (pair) {
        out = appendToken(out, `floor(${convertLatexSegment(pair.content)})`);
        i = pair.end;
        continue;
      }
      i += 7;
      continue;
    }

    // Handle \lceil ... \rceil
    if (input.startsWith('\\lceil', i)) {
      const pair = readDelimitedPair(input, i, '\\lceil', '\\rceil');
      if (pair) {
        out = appendToken(out, `ceil(${convertLatexSegment(pair.content)})`);
        i = pair.end;
        continue;
      }
      i += 6;
      continue;
    }

    // Handle \left( / \right) / \left[ / \right] by preserving delimiter
    if (input.startsWith('\\left', i) && i + 5 < input.length && !/[a-zA-Z]/.test(input[i + 5])) {
      i += 5;
      continue;
    }
    if (input.startsWith('\\right', i) && i + 6 < input.length && !/[a-zA-Z]/.test(input[i + 6])) {
      i += 6;
      continue;
    }

    // Backslash commands
    if (input[i] === '\\') {
      const cmdMatch = /^\\([a-zA-Z]+)/.exec(input.slice(i));
      if (!cmdMatch) {
        const nextChar = input[i + 1] ?? '';
        if (nextChar === '{' || nextChar === '}' || nextChar === '|') {
          out = appendToken(out, nextChar);
        } else if (nextChar === ' ') {
          out = appendToken(out, ' ');
        }
        i += 2;
        continue;
      }

      const cmd = cmdMatch[1];
      const afterCmd = i + cmdMatch[0].length;

      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const num = readBracedGroup(input, afterCmd);
        const den = num ? readBracedGroup(input, num.end) : null;
        if (num && den) {
          out = appendToken(out, formatFractionExpr(num.content, den.content));
          i = den.end;
          continue;
        }
      }

      if (cmd === 'sqrt') {
        const optIdx = readOptionalBracketGroup(input, afterCmd);
        const bodyStart = optIdx ? optIdx.end : afterCmd;
        const body = readBracedGroup(input, bodyStart) ?? readSimpleArg(input, bodyStart);
        const inner = convertLatexSegment(body.content).trim();
        if (optIdx) {
          const indexStr = convertLatexSegment(optIdx.content).trim();
          if (indexStr === '3') {
            out = appendToken(out, `cbrt(${inner})`);
          } else {
            out = appendToken(out, `${wrapIfCompound(inner)}^(1/(${indexStr}))`);
          }
        } else {
          out = appendToken(out, `sqrt(${inner})`);
        }
        i = body.end;
        continue;
      }

      if (cmd === 'log') {
        let pos = skipSpaces(input, afterCmd);
        let fnName = 'log';
        if (input[pos] === '_') {
          const subBraced = readBracedGroup(input, pos + 1);
          if (subBraced) {
            const base = subBraced.content.trim();
            if (base === '2') fnName = 'log2';
            else if (base === '10') fnName = 'log';
            else fnName = `log${base}`;
            pos = subBraced.end;
          } else {
            const subChar = input[pos + 1];
            if (subChar === '2') {
              fnName = 'log2';
              pos += 2;
            } else if (subChar === '1' && input[pos + 2] === '0') {
              fnName = 'log';
              pos += 3;
            }
          }
        }
        const arg = readSimpleArg(input, pos);
        const inner = convertLatexSegment(arg.content).trim();
        out = appendToken(out, `${fnName}(${inner})`);
        i = arg.end;
        continue;
      }

      if (cmd === 'ln' || cmd === 'exp' || cmd === 'abs' || cmd === 'floor' || cmd === 'ceil' || cmd === 'round' || cmd === 'sign' || cmd === 'sgn') {
        const arg = readSimpleArg(input, afterCmd);
        const inner = convertLatexSegment(arg.content).trim();
        out = appendToken(out, `${cmd}(${inner})`);
        i = arg.end;
        continue;
      }

      if (cmd in TRIG_COMMAND_MAP) {
        const fnName = TRIG_COMMAND_MAP[cmd];
        const pos = skipSpaces(input, afterCmd);
        let powerRaw: string | null = null;
        let argStart = pos;

        if (input[pos] === '^') {
          const powBraced = readBracedGroup(input, pos + 1);
          if (powBraced) {
            powerRaw = powBraced.content.trim();
            argStart = powBraced.end;
          } else {
            const pPos = skipSpaces(input, pos + 1);
            if (pPos < input.length) {
              powerRaw = input[pPos];
              argStart = pPos + 1;
            }
          }
        }

        const arg = readSimpleArg(input, argStart);
        const inner = convertLatexSegment(arg.content).trim();

        if (powerRaw !== null) {
          const powClean = convertLatexSegment(powerRaw).trim();
          if (powClean === '-1' && cmd in INVERSE_TRIG_MAP) {
            out = appendToken(out, `${INVERSE_TRIG_MAP[cmd]}(${inner})`);
          } else {
            const powFormatted = /^[0-9]$/.test(powClean) ? powClean : `(${powClean})`;
            out = appendToken(out, `(${fnName}(${inner}))^${powFormatted}`);
          }
        } else {
          out = appendToken(out, `${fnName}(${inner})`);
        }
        i = arg.end;
        continue;
      }

      if (cmd === 'pi') {
        out = appendToken(out, 'pi');
        i = afterCmd;
        continue;
      }

      if (cmd === 'cdot' || cmd === 'times') {
        out = appendToken(out, '*');
        i = afterCmd;
        continue;
      }

      if (cmd === 'div') {
        out = appendToken(out, '/');
        i = afterCmd;
        continue;
      }

      if (cmd === 'le' || cmd === 'leq') {
        out = appendToken(out, '<=');
        i = afterCmd;
        continue;
      }

      if (cmd === 'ge' || cmd === 'geq') {
        out = appendToken(out, '>=');
        i = afterCmd;
        continue;
      }

      if (cmd === 'ne' || cmd === 'neq') {
        out = appendToken(out, '!=');
        i = afterCmd;
        continue;
      }

      if (cmd === 'text') {
        const grp = readBracedGroup(input, afterCmd);
        if (grp) {
          out = appendToken(out, grp.content.trim());
          i = grp.end;
          continue;
        }
      }

      // Skip known formatting commands silently
      if (cmd === 'left' || cmd === 'right' || cmd === 'placeholder') {
        if (cmd === 'placeholder') {
          const grp = readBracedGroup(input, afterCmd);
          i = grp ? grp.end : afterCmd;
        } else {
          i = afterCmd;
        }
        continue;
      }

      // Unknown macro: keep bare name so parser can report a clear error if invalid
      out = appendToken(out, cmd);
      i = afterCmd;
      continue;
    }

    // Exponents with braces: ^{...}
    if (input[i] === '^') {
      const braced = readBracedGroup(input, i + 1);
      if (braced) {
        const expInner = convertLatexSegment(braced.content).trim();
        if (/^[0-9]$/.test(expInner) || expInner === 'x' || expInner === 'e') {
          out += `^${expInner}`;
        } else {
          out += `^(${expInner})`;
        }
        i = braced.end;
        continue;
      }
      out += '^';
      i += 1;
      continue;
    }

    // Remaining brace groups become parentheses
    if (input[i] === '{') {
      const braced = readBracedGroup(input, i);
      if (braced) {
        const inner = convertLatexSegment(braced.content).trim();
        out = appendToken(out, inner ? `(${inner})` : '');
        i = braced.end;
        continue;
      }
    }

    out = appendToken(out, input[i]);
    i += 1;
  }

  return out;
}

export function latexToCustomExpr(latex: string): string {
  const prepped = normalizeSpacingAndArtifacts(latex).replace(PRESENTATION_NOISE_RE, '');
  const converted = convertLatexSegment(prepped)
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .replace(/\^\s+/g, '^')
    .trim();

  // Strip a single redundant outer pair (e.g. \frac{x+1}{x-2} -> (x+1)/(x-2))
  if (converted.startsWith('(') && converted.endsWith(')')) {
    const stripped = stripOuterParens(converted);
    if (stripped && !stripped.includes(' ') && stripped.includes('/')) {
      return stripped;
    }
    // Check if the fraction itself was wrapped as ((num)/(den))
    if (/^\([^()]*\/[^()]*\)$/.test(converted) || stripped !== converted) {
      return stripped;
    }
  }
  return converted;
}

export function latexToCustomCondition(latex: string): string {
  const raw = latex.trim();
  if (!raw) return '';

  const textNormalized = raw
    .replace(/\\text\{\s*([^{}]*?)\s*\}/gi, '$1')
    .replace(/\\(?:left|right|displaystyle|textstyle)\b/g, '')
    .trim();

  if (/^(?:else|otro|en\s+otro\s+caso)$/i.test(textNormalized)) {
    return 'else';
  }

  const withOps = normalizeSpacingAndArtifacts(textNormalized)
    .replace(/\\(?:le|leq)\b/g, ' <= ')
    .replace(/\\(?:ge|geq)\b/g, ' >= ')
    .replace(/\\(?:ne|neq)\b/g, ' != ')
    .replace(/≤/g, ' <= ')
    .replace(/≥/g, ' >= ')
    .replace(/≠/g, ' != ');

  const tokens = withOps.split(/(<=|>=|!=|<|>|=)/);
  if (tokens.length === 1) {
    return latexToCustomExpr(raw);
  }

  return tokens
    .map((part, idx) => {
      if (idx % 2 === 1) return part;
      const side = part.trim();
      if (!side) return '';
      const converted = latexToCustomExpr(side);
      const unwrappedNegFrac = /^-\(([a-zA-Z0-9.]+\/[a-zA-Z0-9.]+)\)$/.exec(converted);
      return unwrappedNegFrac ? `-${unwrappedNegFrac[1]}` : converted;
    })
    .filter((part, idx) => idx % 2 === 1 || part !== '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function exprToMathLiveLatex(rawExpr: string): string {
  const trimmed = rawExpr.trim();
  if (!trimmed) return '';

  const parsed = parseCustomFunction(trimmed);
  if (parsed.ok && parsed.spec.kind === 'expr') {
    return customSpecToLatex(parsed.spec);
  }

  // Partial typing fallback: keep readable LaTeX tokens without destroying user input
  return trimmed
    .replace(/−/g, '-')
    .replace(/≤/g, '\\le ')
    .replace(/≥/g, '\\ge ')
    .replace(/≠/g, '\\neq ')
    .replace(/\bpi\b|π/gi, '\\pi ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function conditionToMathLiveLatex(rawCond: string): string {
  const trimmed = rawCond.trim();
  if (!trimmed) return '';

  if (/^(?:else|otro|en\s+otro\s+caso)$/i.test(trimmed)) {
    return '\\text{en otro caso}';
  }

  // Reuse customParser's exact condition & LaTeX serializer by wrapping in a dummy piecewise case
  const wrapped = parseCustomFunction(`{ 0, ${trimmed} }`);
  if (wrapped.ok && wrapped.spec.kind === 'piecewise' && wrapped.spec.cases.length === 1) {
    const fullLatex = customSpecToLatex(wrapped.spec);
    const match = /\\text\{si\s*\}\s*(.+?)\s*\\end\{cases\}/.exec(fullLatex);
    if (match) {
      return match[1].trim();
    }
  }

  return trimmed
    .replace(/−/g, '-')
    .replace(/<=/g, ' \\le ')
    .replace(/>=/g, ' \\ge ')
    .replace(/!=/g, ' \\neq ')
    .replace(/≤/g, ' \\le ')
    .replace(/≥/g, ' \\ge ')
    .replace(/≠/g, ' \\neq ')
    .replace(/\bpi\b|π/gi, '\\pi ')
    .replace(/\s+/g, ' ')
    .trim();
}
