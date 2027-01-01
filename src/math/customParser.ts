import { cleanZero, isClose } from './numbers';

export type CustomFnName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'csc'
  | 'sec'
  | 'cot'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'sqrt'
  | 'cbrt'
  | 'abs'
  | 'ln'
  | 'log10'
  | 'log2'
  | 'exp'
  | 'floor'
  | 'ceil'
  | 'round'
  | 'sign';

export type BinaryOp = '+' | '-' | '*' | '/' | '^';
export type UnaryOp = '+' | '-';

export type ExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'const'; name: 'pi' | 'e' }
  | { kind: 'var' }
  | { kind: 'unary'; op: UnaryOp; arg: ExprNode }
  | { kind: 'binary'; op: BinaryOp; left: ExprNode; right: ExprNode }
  | { kind: 'abs'; arg: ExprNode }
  | { kind: 'call'; fn: CustomFnName; arg: ExprNode };

export type RelOp = '<' | '<=' | '>' | '>=' | '=' | '!=';

export type PiecewiseCondition =
  | { kind: 'else' }
  | { kind: 'compare'; op: RelOp; value: number; valueAst: ExprNode }
  | {
      kind: 'range';
      lowOp: '<' | '<=';
      low: number;
      lowAst: ExprNode;
      highOp: '<' | '<=';
      high: number;
      highAst: ExprNode;
    };

export interface ParsedPiecewiseCase {
  expr: ExprNode;
  condition: PiecewiseCondition;
  exprText: string;
  condText: string;
}

export interface PiecewiseBranch {
  exprText: string;
  condText: string;
}

export type ParsedCustomFunction =
  | { kind: 'expr'; raw: string; ast: ExprNode }
  | { kind: 'piecewise'; raw: string; cases: ParsedPiecewiseCase[] };

export type CustomParseResult =
  | { ok: true; spec: ParsedCustomFunction }
  | { ok: false; error: string };

export interface CustomPreset {
  id: string;
  label: string;
  category: 'expr' | 'piecewise';
  expr: string;
  latexPreview: string;
  description: string;
}

export const MAX_CUSTOM_EXPR_LENGTH = 250;
const MAX_AST_DEPTH = 40;
const COND_EPS = 1e-9;

export const CUSTOM_PRESETS: readonly CustomPreset[] = [
  {
    id: 'semicircle',
    label: 'Semicírculo',
    category: 'expr',
    expr: 'sqrt(9 - x^2)',
    latexPreview: '\\sqrt{9 - x^2}',
    description: 'Mitad superior de una circunferencia de radio 3.',
  },
  {
    id: 'cubic-extrema',
    label: 'Cúbica con extremos',
    category: 'expr',
    expr: 'x^3 - 3x',
    latexPreview: 'x^3 - 3x',
    description: 'Polinomio cúbico con máximo local en −1 y mínimo en 1.',
  },
  {
    id: 'rational-asymptote',
    label: 'Racional',
    category: 'expr',
    expr: '(x + 1)/(x - 2)',
    latexPreview: '\\frac{x + 1}{x - 2}',
    description: 'Función racional con asíntota vertical en x = 2.',
  },
  {
    id: 'gaussian',
    label: 'Campana gaussiana',
    category: 'expr',
    expr: 'e^(-x^2)',
    latexPreview: 'e^{-x^2}',
    description: 'Curva exponencial simétrica con máximo en (0, 1).',
  },
  {
    id: 'abs-compound',
    label: 'Valor absoluto',
    category: 'expr',
    expr: '|x - 1| - |x + 2|',
    latexPreview: '|x - 1| - |x + 2|',
    description: 'Diferencia de dos valores absolutos con mesetas planas.',
  },
  {
    id: 'floor',
    label: 'Parte entera',
    category: 'expr',
    expr: 'floor(x)',
    latexPreview: '\\lfloor x \\rfloor',
    description: 'Función escalonada con saltos en cada entero.',
  },
  {
    id: 'piecewise-jump',
    label: 'A trozos (salto)',
    category: 'piecewise',
    expr: '{ x^2, x < 0; x + 1, x >= 0 }',
    latexPreview: '\\begin{cases} x^2 & x < 0 \\\\ x + 1 & x \\ge 0 \\end{cases}',
    description: 'Salto finito en x = 0 entre rama parabólica y lineal.',
  },
  {
    id: 'piecewise-bounded',
    label: 'A trozos (acotada)',
    category: 'piecewise',
    expr: '{ -x - 1, x < -1; x^2, -1 <= x <= 1; 2 - x, x > 1 }',
    latexPreview: '\\begin{cases} -x - 1 & x < -1 \\\\ x^2 & -1 \\le x \\le 1 \\\\ 2 - x & x > 1 \\end{cases}',
    description: 'Tres tramos con parábola central entre −1 y 1.',
  },
] as const;

const FN_ALIASES: Record<string, CustomFnName> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  csc: 'csc',
  sec: 'sec',
  cot: 'cot',
  asin: 'asin',
  arcsin: 'asin',
  acos: 'acos',
  arccos: 'acos',
  atan: 'atan',
  arctan: 'atan',
  sqrt: 'sqrt',
  cbrt: 'cbrt',
  abs: 'abs',
  ln: 'ln',
  log: 'log10',
  log10: 'log10',
  log2: 'log2',
  exp: 'exp',
  floor: 'floor',
  ceil: 'ceil',
  round: 'round',
  sign: 'sign',
  sgn: 'sign',
};

const FN_DISPLAY_NAME: Record<CustomFnName, string> = {
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  csc: 'csc',
  sec: 'sec',
  cot: 'cot',
  asin: 'arcsin',
  acos: 'arccos',
  atan: 'arctan',
  sqrt: 'sqrt',
  cbrt: 'cbrt',
  abs: 'abs',
  ln: 'ln',
  log10: 'log',
  log2: 'log2',
  exp: 'exp',
  floor: 'floor',
  ceil: 'ceil',
  round: 'round',
  sign: 'sgn',
};

const FN_LATEX_NAME: Record<CustomFnName, string> = {
  sin: '\\sin',
  cos: '\\cos',
  tan: '\\tan',
  csc: '\\csc',
  sec: '\\sec',
  cot: '\\cot',
  asin: '\\arcsin',
  acos: '\\arccos',
  atan: '\\arctan',
  sqrt: '\\sqrt',
  cbrt: '\\sqrt[3]',
  abs: '\\left|',
  ln: '\\ln',
  log10: '\\log',
  log2: '\\log_2',
  exp: 'e',
  floor: '\\lfloor',
  ceil: '\\lceil',
  round: '\\operatorname{round}',
  sign: '\\operatorname{sgn}',
};

class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParseError';
  }
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'var' }
  | { type: 'const'; name: 'pi' | 'e' }
  | { type: 'fn'; name: CustomFnName; raw: string }
  | { type: 'sqrt_op' }
  | { type: 'op'; op: BinaryOp }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'lbracket' }
  | { type: 'rbracket' }
  | { type: 'bar' }
  | { type: 'eof' };

function normalizeUnicodeExpr(raw: string): string {
  return raw
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00D7\u00B7\u22C5]/g, '*')
    .replace(/\u00F7/g, '/')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=');
}

function tokenizeExpression(input: string): Token[] {
  const s = normalizeUnicodeExpr(input);
  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === '²') {
      tokens.push({ type: 'op', op: '^' }, { type: 'num', value: 2 });
      i += 1;
      continue;
    }

    if (ch === '³') {
      tokens.push({ type: 'op', op: '^' }, { type: 'num', value: 3 });
      i += 1;
      continue;
    }

    if (ch === '√') {
      tokens.push({ type: 'sqrt_op' });
      i += 1;
      continue;
    }

    if (ch === 'π') {
      tokens.push({ type: 'const', name: 'pi' });
      i += 1;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', op: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === '[') {
      tokens.push({ type: 'lbracket' });
      i += 1;
      continue;
    }
    if (ch === ']') {
      tokens.push({ type: 'rbracket' });
      i += 1;
      continue;
    }
    if (ch === '|') {
      tokens.push({ type: 'bar' });
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const start = i;
      let hasDot = false;
      while (i < s.length && (/[0-9]/.test(s[i]) || (s[i] === '.' && !hasDot))) {
        if (s[i] === '.') hasDot = true;
        i += 1;
      }
      const numStr = s.slice(start, i);
      if (numStr === '.') {
        throw new ParseError('Número inválido "."');
      }
      if (i < s.length && s[i] === '.') {
        throw new ParseError(`Número inválido "${numStr}."`);
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        throw new ParseError(`Número fuera de rango "${numStr}"`);
      }
      tokens.push({ type: 'num', value });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        i += 1;
      }
      // Include trailing digits for log10 / log2
      let rawWord = s.slice(start, i);
      const lowerWord = rawWord.toLowerCase();
      if (lowerWord === 'log' && i < s.length && /[0-9]/.test(s[i])) {
        const digitStart = i;
        while (i < s.length && /[0-9]/.test(s[i])) {
          i += 1;
        }
        const candidate = `${lowerWord}${s.slice(digitStart, i)}`;
        if (Object.prototype.hasOwnProperty.call(FN_ALIASES, candidate)) {
          rawWord = s.slice(start, i);
        } else {
          i = digitStart;
        }
      }

      const lower = rawWord.toLowerCase();
      if (lower === 'x') {
        tokens.push({ type: 'var' });
        continue;
      }
      if (lower === 'pi') {
        tokens.push({ type: 'const', name: 'pi' });
        continue;
      }
      if (lower === 'e') {
        tokens.push({ type: 'const', name: 'e' });
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(FN_ALIASES, lower)) {
        tokens.push({ type: 'fn', name: FN_ALIASES[lower], raw: rawWord });
        continue;
      }
      // Allow compact implicit multiplication like xsin(x), xsqrt(x), xln(x)
      if (lower.startsWith('x') && Object.prototype.hasOwnProperty.call(FN_ALIASES, lower.slice(1))) {
        const fnPart = lower.slice(1);
        tokens.push({ type: 'var' });
        tokens.push({ type: 'fn', name: FN_ALIASES[fnPart], raw: rawWord.slice(1) });
        continue;
      }
      if (lower === 'pix') {
        tokens.push({ type: 'const', name: 'pi' });
        tokens.push({ type: 'var' });
        continue;
      }

      if (lower.length === 1) {
        throw new ParseError(`Variable desconocida "${rawWord}" (usa x)`);
      }
      throw new ParseError(`Función o variable desconocida "${rawWord}" (usa x)`);
    }

    if (ch === '{' || ch === '}') {
      throw new ParseError('Las llaves { ... } solo se usan para funciones a trozos');
    }
    if (ch === ',') {
      throw new ParseError('Coma inesperada "," (usa punto para decimales)');
    }
    throw new ParseError(`Carácter no válido "${ch}"`);
  }

  tokens.push({ type: 'eof' });
  return tokens;
}

class ExprParser {
  private readonly tokens: Token[];
  private pos = 0;
  private depth = 0;
  private readonly delimStack: Array<'paren' | 'bracket' | 'abs'> = [];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parseFull(): ExprNode {
    const first = this.peek();
    if (first.type === 'eof') {
      throw new ParseError('Escribe una expresión en x');
    }
    const node = this.parseAddSub();
    const trailing = this.peek();
    if (trailing.type !== 'eof') {
      if (trailing.type === 'rparen') {
        throw new ParseError('Paréntesis de cierre inesperado ")"');
      }
      if (trailing.type === 'rbracket') {
        throw new ParseError('Corchete de cierre inesperado "]"');
      }
      if (trailing.type === 'bar') {
        throw new ParseError('Barra de valor absoluto "|" sin abrir');
      }
      throw new ParseError('Expresión incompleta o sintaxis inesperada');
    }
    return node;
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'eof' };
  }

  private consume(): Token {
    const tok = this.peek();
    this.pos += 1;
    return tok;
  }

  private enterDepth(): void {
    this.depth += 1;
    if (this.depth > MAX_AST_DEPTH) {
      throw new ParseError('La expresión es demasiado compleja o está muy anidada');
    }
  }

  private leaveDepth(): void {
    this.depth -= 1;
  }

  private canStartImplicitMul(tok: Token): boolean {
    switch (tok.type) {
      case 'num':
      case 'var':
      case 'const':
      case 'fn':
      case 'sqrt_op':
      case 'lparen':
      case 'lbracket':
        return true;
      case 'bar':
        return this.delimStack[this.delimStack.length - 1] !== 'abs';
      default:
        return false;
    }
  }

  private parseAddSub(): ExprNode {
    let left = this.parseTerm();

    while (true) {
      const tok = this.peek();
      if (tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        this.consume();
        const rightTok = this.peek();
        if (
          rightTok.type === 'eof' ||
          rightTok.type === 'rparen' ||
          rightTok.type === 'rbracket' ||
          (rightTok.type === 'bar' && this.delimStack[this.delimStack.length - 1] === 'abs')
        ) {
          throw new ParseError(`Falta una expresión después de "${tok.op}"`);
        }
        const right = this.parseTerm();
        left = { kind: 'binary', op: tok.op, left, right };
      } else {
        break;
      }
    }

    return left;
  }

  private parseTerm(): ExprNode {
    let left = this.parseUnary();

    while (true) {
      const tok = this.peek();
      if (tok.type === 'op' && (tok.op === '*' || tok.op === '/')) {
        this.consume();
        const rightTok = this.peek();
        if (
          rightTok.type === 'eof' ||
          rightTok.type === 'rparen' ||
          rightTok.type === 'rbracket' ||
          (rightTok.type === 'bar' && this.delimStack[this.delimStack.length - 1] === 'abs')
        ) {
          throw new ParseError(`Falta una expresión después de "${tok.op}"`);
        }
        const right = this.parseUnary();
        left = { kind: 'binary', op: tok.op, left, right };
      } else if (this.canStartImplicitMul(tok)) {
        const right = this.parsePower();
        left = { kind: 'binary', op: '*', left, right };
      } else {
        break;
      }
    }

    return left;
  }

  private parseUnary(): ExprNode {
    const tok = this.peek();
    if (tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
      this.consume();
      const next = this.peek();
      if (
        next.type === 'eof' ||
        next.type === 'rparen' ||
        next.type === 'rbracket' ||
        (next.type === 'bar' && this.delimStack[this.delimStack.length - 1] === 'abs')
      ) {
        throw new ParseError(`Falta una expresión después de "${tok.op}"`);
      }
      this.enterDepth();
      const arg = this.parseUnary();
      this.leaveDepth();
      if (tok.op === '+') return arg;
      return { kind: 'unary', op: '-', arg };
    }
    return this.parsePower();
  }

  private parsePower(): ExprNode {
    const base = this.parseAtom();
    const tok = this.peek();
    if (tok.type === 'op' && tok.op === '^') {
      this.consume();
      const next = this.peek();
      if (
        next.type === 'eof' ||
        next.type === 'rparen' ||
        next.type === 'rbracket' ||
        (next.type === 'bar' && this.delimStack[this.delimStack.length - 1] === 'abs')
      ) {
        throw new ParseError('Falta el exponente después de "^"');
      }
      this.enterDepth();
      const exponent = this.parseUnary();
      this.leaveDepth();
      return { kind: 'binary', op: '^', left: base, right: exponent };
    }
    return base;
  }

  private parseAtom(): ExprNode {
    const tok = this.peek();

    if (tok.type === 'num') {
      this.consume();
      return { kind: 'num', value: tok.value };
    }

    if (tok.type === 'var') {
      this.consume();
      return { kind: 'var' };
    }

    if (tok.type === 'const') {
      this.consume();
      return { kind: 'const', name: tok.name };
    }

    if (tok.type === 'sqrt_op') {
      this.consume();
      this.enterDepth();
      const next = this.peek();
      if (
        next.type === 'eof' ||
        next.type === 'rparen' ||
        next.type === 'rbracket' ||
        (next.type === 'bar' && this.delimStack[this.delimStack.length - 1] === 'abs')
      ) {
        throw new ParseError('Falta una expresión después de "√"');
      }
      const arg = this.parseAtom();
      this.leaveDepth();
      return { kind: 'call', fn: 'sqrt', arg };
    }

    if (tok.type === 'fn') {
      this.consume();
      const open = this.peek();
      if (open.type !== 'lparen' && open.type !== 'lbracket') {
        throw new ParseError(`Se esperaba "(" después de "${tok.raw}"`);
      }
      const isBracket = open.type === 'lbracket';
      this.consume();
      this.enterDepth();
      this.delimStack.push(isBracket ? 'bracket' : 'paren');
      const next = this.peek();
      if (
        (isBracket && next.type === 'rbracket') ||
        (!isBracket && next.type === 'rparen')
      ) {
        throw new ParseError(`Falta el argumento de "${tok.raw}(...)"`);
      }
      const arg = this.parseAddSub();
      const close = this.peek();
      const expected = isBracket ? 'rbracket' : 'rparen';
      if (close.type !== expected) {
        throw new ParseError(isBracket ? 'Corchete sin cerrar' : 'Paréntesis sin cerrar');
      }
      this.consume();
      this.delimStack.pop();
      this.leaveDepth();
      if (tok.name === 'abs') {
        return { kind: 'abs', arg };
      }
      return { kind: 'call', fn: tok.name, arg };
    }

    if (tok.type === 'lparen' || tok.type === 'lbracket') {
      const isBracket = tok.type === 'lbracket';
      this.consume();
      this.enterDepth();
      this.delimStack.push(isBracket ? 'bracket' : 'paren');
      const next = this.peek();
      if (
        (isBracket && next.type === 'rbracket') ||
        (!isBracket && next.type === 'rparen')
      ) {
        throw new ParseError(
          isBracket ? 'Falta una expresión dentro de [...]' : 'Falta una expresión dentro de (...)',
        );
      }
      const inner = this.parseAddSub();
      const close = this.peek();
      const expected = isBracket ? 'rbracket' : 'rparen';
      if (close.type !== expected) {
        throw new ParseError(isBracket ? 'Corchete sin cerrar' : 'Paréntesis sin cerrar');
      }
      this.consume();
      this.delimStack.pop();
      this.leaveDepth();
      return inner;
    }

    if (tok.type === 'bar') {
      this.consume();
      this.enterDepth();
      this.delimStack.push('abs');
      const lookahead = this.tokens[this.pos + 1];
      if (
        this.peek().type === 'bar' &&
        (!lookahead ||
          lookahead.type === 'eof' ||
          lookahead.type === 'rparen' ||
          lookahead.type === 'rbracket' ||
          lookahead.type === 'op')
      ) {
        throw new ParseError('Falta una expresión dentro de |...|');
      }
      const inner = this.parseAddSub();
      if (this.peek().type !== 'bar') {
        throw new ParseError('Barra de valor absoluto "|" sin cerrar');
      }
      this.consume();
      this.delimStack.pop();
      this.leaveDepth();
      return { kind: 'abs', arg: inner };
    }

    if (tok.type === 'op') {
      throw new ParseError(`Operador inesperado "${tok.op}"`);
    }
    if (tok.type === 'rparen') {
      throw new ParseError('Paréntesis de cierre inesperado ")"');
    }
    if (tok.type === 'rbracket') {
      throw new ParseError('Corchete de cierre inesperado "]"');
    }
    throw new ParseError('Falta una expresión');
  }
}

function parseExprAst(input: string): ExprNode {
  const tokens = tokenizeExpression(input);
  const parser = new ExprParser(tokens);
  return parser.parseFull();
}

function astContainsVar(node: ExprNode): boolean {
  switch (node.kind) {
    case 'var':
      return true;
    case 'num':
    case 'const':
      return false;
    case 'unary':
    case 'abs':
    case 'call':
      return astContainsVar(node.arg);
    case 'binary':
      return astContainsVar(node.left) || astContainsVar(node.right);
  }
}

function evalNode(node: ExprNode, u: number): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'const':
      return node.name === 'pi' ? Math.PI : Math.E;
    case 'var':
      return u;
    case 'unary': {
      const val = evalNode(node.arg, u);
      return node.op === '-' ? -val : val;
    }
    case 'abs':
      return Math.abs(evalNode(node.arg, u));
    case 'binary': {
      const left = evalNode(node.left, u);
      if (!Number.isFinite(left)) return Number.NaN;
      const right = evalNode(node.right, u);
      if (!Number.isFinite(right)) return Number.NaN;
      switch (node.op) {
        case '+':
          return left + right;
        case '-':
          return left - right;
        case '*':
          return left * right;
        case '/':
          if (Math.abs(right) < 1e-12) return Number.NaN;
          return left / right;
        case '^':
          return Math.pow(left, right);
      }
    }
    case 'call': {
      const v = evalNode(node.arg, u);
      if (!Number.isFinite(v)) return Number.NaN;
      switch (node.fn) {
        case 'sin':
          return Math.sin(v);
        case 'cos':
          return Math.cos(v);
        case 'tan':
          if (Math.abs(Math.cos(v)) < 1e-12) return Number.NaN;
          return Math.tan(v);
        case 'csc': {
          const s = Math.sin(v);
          if (Math.abs(s) < 1e-12) return Number.NaN;
          return 1 / s;
        }
        case 'sec': {
          const c = Math.cos(v);
          if (Math.abs(c) < 1e-12) return Number.NaN;
          return 1 / c;
        }
        case 'cot': {
          const s = Math.sin(v);
          if (Math.abs(s) < 1e-12) return Number.NaN;
          return Math.cos(v) / s;
        }
        case 'asin':
          if (Math.abs(v) > 1 + 1e-12) return Number.NaN;
          return Math.asin(Math.max(-1, Math.min(1, v)));
        case 'acos':
          if (Math.abs(v) > 1 + 1e-12) return Number.NaN;
          return Math.acos(Math.max(-1, Math.min(1, v)));
        case 'atan':
          return Math.atan(v);
        case 'sqrt':
          if (v < -1e-12) return Number.NaN;
          return Math.sqrt(Math.max(0, v));
        case 'cbrt':
          return Math.cbrt(v);
        case 'abs':
          return Math.abs(v);
        case 'ln':
          if (v <= 1e-12) return Number.NaN;
          return Math.log(v);
        case 'log10':
          if (v <= 1e-12) return Number.NaN;
          return Math.log10(v);
        case 'log2':
          if (v <= 1e-12) return Number.NaN;
          return Math.log2(v);
        case 'exp':
          return Math.exp(v);
        case 'floor':
          return Math.floor(v + 1e-12);
        case 'ceil':
          return Math.ceil(v - 1e-12);
        case 'round':
          return Math.round(v);
        case 'sign':
          return Math.abs(v) < 1e-12 ? 0 : Math.sign(v);
      }
    }
  }
}

function parseConstantBound(raw: string): { value: number; ast: ExprNode } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ParseError('Falta el valor límite en la condición');
  }
  const ast = parseExprAst(trimmed);
  if (astContainsVar(ast)) {
    throw new ParseError('Los límites de la condición no deben depender de x');
  }
  const val = evalNode(ast, 0);
  if (!Number.isFinite(val)) {
    throw new ParseError(`Límite inválido "${trimmed}" en la condición`);
  }
  return { value: cleanZero(val), ast };
}

function normalizeRelOp(op: string): RelOp {
  if (op === '==') return '=';
  if (op === '≤') return '<=';
  if (op === '≥') return '>=';
  if (op === '≠') return '!=';
  return op as RelOp;
}

function flipRelOp(op: RelOp): RelOp {
  switch (op) {
    case '<':
      return '>';
    case '<=':
      return '>=';
    case '>':
      return '<';
    case '>=':
      return '<=';
    case '=':
      return '=';
    case '!=':
      return '!=';
  }
}

const ELSE_RE = /^(?:else|otro|en\s+otro\s+caso|otherwise|si\s+no|sino)$/i;
const CHAINED_RE = /^(.+?)(<=|<|>=|>)(.+?)(<=|<|>=|>)(.+)$/;
const SINGLE_REL_RE = /^(.+?)(<=|>=|!=|==|<|>|=)(.+)$/;

function parseCondition(rawCond: string): PiecewiseCondition {
  const cond = normalizeUnicodeExpr(rawCond).trim();
  if (!cond) {
    throw new ParseError('Falta la condición del tramo (ej. x < 0)');
  }
  if (ELSE_RE.test(cond)) {
    return { kind: 'else' };
  }

  const chained = CHAINED_RE.exec(cond);
  if (chained) {
    const [, rawLeft, rawOp1, rawMid, rawOp2, rawRight] = chained;
    if (rawMid.trim().toLowerCase() !== 'x') {
      throw new ParseError(`La variable central debe ser "x" en "${rawCond.trim()}"`);
    }
    const op1 = normalizeRelOp(rawOp1);
    const op2 = normalizeRelOp(rawOp2);
    if ((op1 === '<' || op1 === '<=') && (op2 === '<' || op2 === '<=')) {
      const low = parseConstantBound(rawLeft);
      const high = parseConstantBound(rawRight);
      if (low.value > high.value || (low.value === high.value && (op1 === '<' || op2 === '<'))) {
        throw new ParseError(`Rango inválido en la condición "${rawCond.trim()}"`);
      }
      return {
        kind: 'range',
        lowOp: op1,
        low: low.value,
        lowAst: low.ast,
        highOp: op2,
        high: high.value,
        highAst: high.ast,
      };
    }
    if ((op1 === '>' || op1 === '>=') && (op2 === '>' || op2 === '>=')) {
      const high = parseConstantBound(rawLeft);
      const low = parseConstantBound(rawRight);
      const lowOp: '<' | '<=' = op2 === '>' ? '<' : '<=';
      const highOp: '<' | '<=' = op1 === '>' ? '<' : '<=';
      if (low.value > high.value || (low.value === high.value && (lowOp === '<' || highOp === '<'))) {
        throw new ParseError(`Rango inválido en la condición "${rawCond.trim()}"`);
      }
      return {
        kind: 'range',
        lowOp,
        low: low.value,
        lowAst: low.ast,
        highOp,
        high: high.value,
        highAst: high.ast,
      };
    }
    throw new ParseError(`Rango encadenado inválido "${rawCond.trim()}"`);
  }

  const single = SINGLE_REL_RE.exec(cond);
  if (single) {
    const [, rawLeft, rawOp, rawRight] = single;
    const leftTrim = rawLeft.trim();
    const rightTrim = rawRight.trim();
    const op = normalizeRelOp(rawOp);

    if (leftTrim.toLowerCase() === 'x') {
      const bound = parseConstantBound(rightTrim);
      return { kind: 'compare', op, value: bound.value, valueAst: bound.ast };
    }
    if (rightTrim.toLowerCase() === 'x') {
      const bound = parseConstantBound(leftTrim);
      return { kind: 'compare', op: flipRelOp(op), value: bound.value, valueAst: bound.ast };
    }
    throw new ParseError(`La condición debe comparar x con un número o constante: "${rawCond.trim()}"`);
  }

  throw new ParseError(`Condición no válida "${rawCond.trim()}" (ej. x < 0 o -1 <= x <= 1)`);
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let parenDepth = 0;
  let bracketDepth = 0;
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === delimiter && parenDepth === 0 && bracketDepth === 0) {
      parts.push(input.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(input.slice(start));
  return parts;
}

function splitBranchExprAndCond(branchRaw: string): { exprText: string; condText: string } | null {
  const trimmed = branchRaw.trim();
  if (!trimmed) return null;

  let parenDepth = 0;
  let bracketDepth = 0;
  let inAbs = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '|') inAbs = !inAbs;
    else if ((ch === ',' || ch === ':') && parenDepth === 0 && bracketDepth === 0 && !inAbs) {
      return {
        exprText: trimmed.slice(0, i).trim(),
        condText: trimmed.slice(i + 1).trim(),
      };
    }
  }

  // Fallback: Spanish keyword "si"
  parenDepth = 0;
  bracketDepth = 0;
  inAbs = false;
  for (let i = 0; i < trimmed.length - 2; i++) {
    const ch = trimmed[i];
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === '|') inAbs = !inAbs;
    else if (
      parenDepth === 0 &&
      bracketDepth === 0 &&
      !inAbs &&
      /\s/.test(trimmed[i]) &&
      trimmed.slice(i + 1, i + 3).toLowerCase() === 'si' &&
      i + 3 < trimmed.length &&
      /\s/.test(trimmed[i + 3])
    ) {
      return {
        exprText: trimmed.slice(0, i).trim(),
        condText: trimmed.slice(i + 3).trim(),
      };
    }
  }

  return null;
}

export function serializePiecewiseBranches(branches: readonly PiecewiseBranch[]): string {
  const valid = branches.filter((b) => b.exprText.trim() !== '' || b.condText.trim() !== '');
  if (valid.length === 0) return '';
  return `{ ${valid.map((b) => `${b.exprText.trim()}, ${b.condText.trim()}`).join('; ')} }`;
}

export function parsePiecewiseBranches(raw: string): PiecewiseBranch[] {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return [
      { exprText: trimmed || 'x^2', condText: 'x < 0' },
      { exprText: 'x + 1', condText: 'x >= 0' },
    ];
  }

  const inner = trimmed.slice(1, -1).trim();
  if (!inner) {
    return [
      { exprText: '', condText: 'x < 0' },
      { exprText: '', condText: 'x >= 0' },
    ];
  }

  const rawBranches = splitTopLevel(inner, ';')
    .flatMap((part) => part.split(/\n+/))
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  return rawBranches.map((branch) => {
    const split = splitBranchExprAndCond(branch);
    if (!split) {
      return { exprText: branch, condText: '' };
    }
    return split;
  });
}

function stripLeadingFnAssignment(input: string): string {
  return input.replace(/^(?:f|g)\s*\(\s*x\s*\)\s*=\s*/i, '');
}

export function parseCustomFunction(raw: string): CustomParseResult {
  const original = raw.trim();
  if (!original) {
    return { ok: false, error: 'Escribe una expresión en x' };
  }
  if (original.length > MAX_CUSTOM_EXPR_LENGTH) {
    return {
      ok: false,
      error: `La expresión supera el límite de ${MAX_CUSTOM_EXPR_LENGTH} caracteres`,
    };
  }

  const cleaned = stripLeadingFnAssignment(original).trim();
  if (!cleaned) {
    return { ok: false, error: 'Escribe una expresión en x' };
  }

  try {
    if (cleaned.startsWith('{')) {
      if (!cleaned.endsWith('}')) {
        return { ok: false, error: 'Llave "}" sin cerrar en la función a trozos' };
      }
      const inner = cleaned.slice(1, -1).trim();
      if (!inner) {
        return { ok: false, error: 'Agrega al menos un tramo (ej. { x^2, x < 0; x + 1, x >= 0 })' };
      }

      const rawBranches = splitTopLevel(inner, ';')
        .flatMap((part) => part.split(/\n+/))
        .map((part) => part.trim())
        .filter((part) => part.length > 0);

      if (rawBranches.length === 0) {
        return { ok: false, error: 'Agrega al menos un tramo en la función a trozos' };
      }

      const cases: ParsedPiecewiseCase[] = [];
      for (let i = 0; i < rawBranches.length; i++) {
        const branch = rawBranches[i];
        const split = splitBranchExprAndCond(branch);
        if (!split) {
          return {
            ok: false,
            error: `Tramo ${i + 1}: usa formato "expresión, condición" (ej. x^2, x < 0)`,
          };
        }
        if (!split.exprText) {
          return { ok: false, error: `Tramo ${i + 1}: falta la expresión` };
        }
        if (!split.condText) {
          return { ok: false, error: `Tramo ${i + 1}: falta la condición` };
        }
        const expr = parseExprAst(split.exprText);
        const condition = parseCondition(split.condText);
        if (condition.kind === 'else' && i < rawBranches.length - 1) {
          return { ok: false, error: 'La cláusula "else" / "otro" debe ir en el último tramo' };
        }
        cases.push({
          expr,
          condition,
          exprText: split.exprText,
          condText: split.condText,
        });
      }

      return {
        ok: true,
        spec: { kind: 'piecewise', raw: original, cases },
      };
    }

    const ast = parseExprAst(cleaned);
    return { ok: true, spec: { kind: 'expr', raw: original, ast } };
  } catch (err) {
    if (err instanceof ParseError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: 'No se pudo interpretar la expresión' };
  }
}

function matchesCondition(condition: PiecewiseCondition, u: number): boolean {
  switch (condition.kind) {
    case 'else':
      return true;
    case 'compare': {
      const v = condition.value;
      switch (condition.op) {
        case '<':
          return u < v - COND_EPS;
        case '<=':
          return u <= v + COND_EPS;
        case '>':
          return u > v + COND_EPS;
        case '>=':
          return u >= v - COND_EPS;
        case '=':
          return Math.abs(u - v) <= COND_EPS;
        case '!=':
          return Math.abs(u - v) > COND_EPS;
      }
    }
    case 'range': {
      const okLow =
        condition.lowOp === '<' ? u > condition.low + COND_EPS : u >= condition.low - COND_EPS;
      const okHigh =
        condition.highOp === '<' ? u < condition.high - COND_EPS : u <= condition.high + COND_EPS;
      return okLow && okHigh;
    }
  }
}

export function evaluateCustomAstRaw(spec: ParsedCustomFunction, u: number): number | null {
  if (!Number.isFinite(u)) return null;
  try {
    if (spec.kind === 'expr') {
      const val = evalNode(spec.ast, u);
      return Number.isFinite(val) ? val : null;
    }

    for (const item of spec.cases) {
      if (matchesCondition(item.condition, u)) {
        const val = evalNode(item.expr, u);
        return Number.isFinite(val) ? val : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function evaluateCustomAst(spec: ParsedCustomFunction, u: number): number | null {
  const val = evaluateCustomAstRaw(spec, u);
  return val === null ? null : cleanZero(val);
}

function formatAstNumber(value: number): string {
  const cleaned = cleanZero(value);
  if (Math.abs(cleaned - Math.round(cleaned)) < 1e-9) {
    return String(Math.round(cleaned));
  }
  return cleaned.toFixed(6).replace(/\.?0+$/, '');
}

function nodePrecedence(node: ExprNode): number {
  switch (node.kind) {
    case 'num':
    case 'const':
    case 'var':
    case 'abs':
    case 'call':
      return 5;
    case 'binary':
      if (node.op === '+' || node.op === '-') return 1;
      if (node.op === '*' || node.op === '/') return 2;
      return 4;
    case 'unary':
      return 3;
  }
}

function startsWithSimpleFactor(node: ExprNode): boolean {
  return (
    node.kind === 'var' ||
    node.kind === 'const' ||
    node.kind === 'abs' ||
    node.kind === 'call' ||
    (node.kind === 'binary' && node.op === '^' && startsWithSimpleFactor(node.left))
  );
}

function nodeToLatex(node: ExprNode, parentPrec = 0, isRightOfSubOrDiv = false): string {
  switch (node.kind) {
    case 'num':
      return formatAstNumber(node.value);
    case 'const':
      return node.name === 'pi' ? '\\pi' : 'e';
    case 'var':
      return 'x';
    case 'abs':
      return `\\left|${nodeToLatex(node.arg, 0)}\\right|`;
    case 'unary': {
      const inner = nodeToLatex(node.arg, 3);
      const wrap =
        node.arg.kind === 'binary' && (node.arg.op === '+' || node.arg.op === '-');
      const res = `${node.op}${wrap ? `(${inner})` : inner}`;
      return parentPrec > 3 ? `(${res})` : res;
    }
    case 'call': {
      const inner = nodeToLatex(node.arg, 0);
      if (node.fn === 'sqrt') return `\\sqrt{${inner}}`;
      if (node.fn === 'cbrt') return `\\sqrt[3]{${inner}}`;
      if (node.fn === 'abs') return `\\left|${inner}\\right|`;
      if (node.fn === 'floor') return `\\lfloor ${inner} \\rfloor`;
      if (node.fn === 'ceil') return `\\lceil ${inner} \\rceil`;
      if (node.fn === 'exp') return `e^{${inner}}`;
      return `${FN_LATEX_NAME[node.fn]}(${inner})`;
    }
    case 'binary': {
      const myPrec = nodePrecedence(node);
      if (node.op === '/') {
        const num = nodeToLatex(node.left, 0);
        const den = nodeToLatex(node.right, 0);
        const frac = `\\frac{${num}}{${den}}`;
        return parentPrec > 2 && isRightOfSubOrDiv ? `(${frac})` : frac;
      }
      if (node.op === '^') {
        const needLeftParens =
          node.left.kind === 'binary' ||
          node.left.kind === 'unary' ||
          (node.left.kind === 'num' && node.left.value < 0);
        const leftRaw = nodeToLatex(node.left, 0);
        const leftStr = needLeftParens ? `(${leftRaw})` : leftRaw;
        const rightStr = nodeToLatex(node.right, 0);
        const isSingleAtom =
          (node.right.kind === 'num' && /^[0-9]$/.test(rightStr)) ||
          node.right.kind === 'var';
        const res = isSingleAtom ? `${leftStr}^${rightStr}` : `${leftStr}^{${rightStr}}`;
        return parentPrec > 4 ? `(${res})` : res;
      }
      if (node.op === '*') {
        const leftStr = nodeToLatex(node.left, 2);
        const rightNeedWrap =
          node.right.kind === 'binary' && (node.right.op === '+' || node.right.op === '-');
        const rightStr = nodeToLatex(node.right, 2, true);
        const canOmitDot =
          !rightNeedWrap &&
          node.right.kind !== 'num' &&
          node.right.kind !== 'unary' &&
          !(node.left.kind === 'call' && node.right.kind === 'call') &&
          (node.left.kind === 'num' ||
            node.left.kind === 'const' ||
            node.left.kind === 'var' ||
            node.left.kind === 'abs' ||
            node.left.kind === 'binary' ||
            node.right.kind === 'var' ||
            node.right.kind === 'abs');

        let res: string;
        if (canOmitDot && startsWithSimpleFactor(node.right)) {
          const needsMacroSpace =
            /\\[a-zA-Z]+$/.test(leftStr) && /^[a-zA-Z]/.test(rightStr);
          res = needsMacroSpace ? `${leftStr} ${rightStr}` : `${leftStr}${rightStr}`;
        } else if (
          rightNeedWrap &&
          (node.left.kind === 'num' ||
            node.left.kind === 'const' ||
            node.left.kind === 'var' ||
            node.left.kind === 'abs' ||
            (node.left.kind === 'binary' && (node.left.op === '+' || node.left.op === '-')))
        ) {
          res = `${leftStr}${rightStr}`;
        } else if (node.right.kind === 'unary') {
          res = `${leftStr} \\cdot (${rightStr})`;
        } else {
          res = `${leftStr} \\cdot ${rightStr}`;
        }
        return parentPrec > 2 ? `(${res})` : res;
      }

      const leftStr = nodeToLatex(node.left, 1);
      const rightRaw = nodeToLatex(node.right, node.op === '-' ? 2 : 1, node.op === '-');
      const rightStr =
        node.right.kind === 'unary' && !rightRaw.startsWith('(')
          ? `(${rightRaw})`
          : rightRaw;
      const res = `${leftStr} ${node.op} ${rightStr}`;
      const needsWrap =
        parentPrec > myPrec || (parentPrec === myPrec && isRightOfSubOrDiv);
      return needsWrap ? `(${res})` : res;
    }
  }
}

function relOpToLatex(op: RelOp): string {
  switch (op) {
    case '<=':
      return '\\le';
    case '>=':
      return '\\ge';
    case '!=':
      return '\\neq';
    default:
      return op;
  }
}

function conditionToLatex(cond: PiecewiseCondition): string {
  switch (cond.kind) {
    case 'else':
      return '\\text{en otro caso}';
    case 'compare':
      return `x ${relOpToLatex(cond.op)} ${nodeToLatex(cond.valueAst, 0)}`;
    case 'range':
      return `${nodeToLatex(cond.lowAst, 0)} ${relOpToLatex(cond.lowOp)} x ${relOpToLatex(cond.highOp)} ${nodeToLatex(cond.highAst, 0)}`;
  }
}

export function customSpecToLatex(spec: ParsedCustomFunction): string {
  if (spec.kind === 'expr') {
    return nodeToLatex(spec.ast, 0);
  }
  const rows = spec.cases.map(
    (c) => `${nodeToLatex(c.expr, 0)} & \\text{si } ${conditionToLatex(c.condition)}`,
  );
  return `\\begin{cases} ${rows.join(' \\\\ ')} \\end{cases}`;
}

function formatSuperscript(node: ExprNode): string | null {
  if (node.kind === 'num' && isClose(node.value, 2)) return '²';
  if (node.kind === 'num' && isClose(node.value, 3)) return '³';
  return null;
}

function nodeToUnicode(node: ExprNode, parentPrec = 0, isRightOfSubOrDiv = false): string {
  switch (node.kind) {
    case 'num':
      return formatAstNumber(node.value);
    case 'const':
      return node.name === 'pi' ? 'π' : 'e';
    case 'var':
      return 'x';
    case 'abs':
      return `|${nodeToUnicode(node.arg, 0)}|`;
    case 'unary': {
      const inner = nodeToUnicode(node.arg, 3);
      const wrap =
        node.arg.kind === 'binary' && (node.arg.op === '+' || node.arg.op === '-');
      const res = `${node.op === '-' ? '−' : '+'}${wrap ? `(${inner})` : inner}`;
      return parentPrec > 3 ? `(${res})` : res;
    }
    case 'call': {
      const inner = nodeToUnicode(node.arg, 0);
      if (node.fn === 'sqrt') {
        const simple =
          node.arg.kind === 'var' || node.arg.kind === 'num' || node.arg.kind === 'const';
        return simple ? `√${inner}` : `√(${inner})`;
      }
      if (node.fn === 'cbrt') return `∛(${inner})`;
      if (node.fn === 'abs') return `|${inner}|`;
      if (node.fn === 'floor') return `⌊${inner}⌋`;
      if (node.fn === 'ceil') return `⌈${inner}⌉`;
      if (node.fn === 'exp') return `e^(${inner})`;
      return `${FN_DISPLAY_NAME[node.fn]}(${inner})`;
    }
    case 'binary': {
      const myPrec = nodePrecedence(node);
      if (node.op === '^') {
        const needLeftParens =
          node.left.kind === 'binary' ||
          node.left.kind === 'unary' ||
          (node.left.kind === 'num' && node.left.value < 0);
        const leftRaw = nodeToUnicode(node.left, 0);
        const leftStr = needLeftParens ? `(${leftRaw})` : leftRaw;
        const sup = formatSuperscript(node.right);
        if (sup) return `${leftStr}${sup}`;
        const needRightParens = node.right.kind === 'binary' || node.right.kind === 'unary';
        const rightStr = nodeToUnicode(node.right, 0);
        const res = `${leftStr}^${needRightParens ? `(${rightStr})` : rightStr}`;
        return parentPrec > 4 ? `(${res})` : res;
      }
      if (node.op === '/') {
        const leftNeed = node.left.kind === 'binary' && (node.left.op === '+' || node.left.op === '-');
        const rightNeed =
          node.right.kind === 'binary' &&
          (node.right.op === '+' || node.right.op === '-' || node.right.op === '*' || node.right.op === '/');
        const leftStr = nodeToUnicode(node.left, leftNeed ? 2 : 0);
        const rightStr = nodeToUnicode(node.right, rightNeed ? 3 : 0, true);
        const res = `${leftStr}/${rightStr}`;
        return parentPrec > 2 ? `(${res})` : res;
      }
      if (node.op === '*') {
        const leftStr = nodeToUnicode(node.left, 2);
        const rightStr = nodeToUnicode(node.right, 2, true);
        const rightNeedWrap =
          node.right.kind === 'binary' && (node.right.op === '+' || node.right.op === '-');
        const canOmitDot =
          !rightNeedWrap &&
          node.right.kind !== 'num' &&
          node.right.kind !== 'unary' &&
          startsWithSimpleFactor(node.right);
        const res = canOmitDot ? `${leftStr}${rightStr}` : `${leftStr}·${rightStr}`;
        return parentPrec > 2 ? `(${res})` : res;
      }
      const opSym = node.op === '-' ? '−' : '+';
      const leftStr = nodeToUnicode(node.left, 1);
      const rightRaw = nodeToUnicode(node.right, node.op === '-' ? 2 : 1, node.op === '-');
      const rightStr =
        node.right.kind === 'unary' && !rightRaw.startsWith('(')
          ? `(${rightRaw})`
          : rightRaw;
      const res = `${leftStr} ${opSym} ${rightStr}`;
      const needsWrap =
        parentPrec > myPrec || (parentPrec === myPrec && isRightOfSubOrDiv);
      return needsWrap ? `(${res})` : res;
    }
  }
}

function relOpToUnicode(op: RelOp): string {
  switch (op) {
    case '<=':
      return '≤';
    case '>=':
      return '≥';
    case '!=':
      return '≠';
    default:
      return op;
  }
}

function conditionToUnicode(cond: PiecewiseCondition): string {
  switch (cond.kind) {
    case 'else':
      return 'en otro caso';
    case 'compare':
      return `x ${relOpToUnicode(cond.op)} ${nodeToUnicode(cond.valueAst, 0)}`;
    case 'range':
      return `${nodeToUnicode(cond.lowAst, 0)} ${relOpToUnicode(cond.lowOp)} x ${relOpToUnicode(cond.highOp)} ${nodeToUnicode(cond.highAst, 0)}`;
  }
}

export function customSpecToPlainUnicode(spec: ParsedCustomFunction): string {
  if (spec.kind === 'expr') {
    return nodeToUnicode(spec.ast, 0);
  }
  const rows = spec.cases.map(
    (c) => `${nodeToUnicode(c.expr, 0)} si ${conditionToUnicode(c.condition)}`,
  );
  return `{ ${rows.join('; ')} }`;
}
