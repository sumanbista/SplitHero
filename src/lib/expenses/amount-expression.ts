// Lets the amount field take simple sums such as "12.50+8*2".
// Arithmetic is done on exact BigInt fractions so no cent is lost to floats.

type Fraction = { num: bigint; den: bigint };

const MAX_LENGTH = 100;
const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const HUNDRED = BigInt(100);

function normalise(input: string) {
  return input
    .replace(/[×xX]/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/\s+/g, "");
}

export function isAmountExpression(input: string) {
  return /[+\-*/()]/.test(normalise(input));
}

function evaluate(source: string): Fraction | null {
  let position = 0;

  function number(): Fraction | null {
    const match = /^(\d+(\.\d{0,4})?|\.\d{1,4})/.exec(source.slice(position));
    if (!match) return null;
    position += match[0].length;
    const [whole, decimals = ""] = match[0].split(".");
    return {
      num: BigInt(`${whole || "0"}${decimals}`),
      den: BigInt(`1${"0".repeat(decimals.length)}`),
    };
  }

  function factor(): Fraction | null {
    if (source[position] !== "(") return number();
    position += 1;
    const inner = sum();
    if (!inner || source[position] !== ")") return null;
    position += 1;
    return inner;
  }

  function product(): Fraction | null {
    let left = factor();
    while (left && (source[position] === "*" || source[position] === "/")) {
      const operator = source[position];
      position += 1;
      const right = factor();
      if (!right || (operator === "/" && right.num === ZERO)) return null;
      left =
        operator === "*"
          ? { num: left.num * right.num, den: left.den * right.den }
          : { num: left.num * right.den, den: left.den * right.num };
    }
    return left;
  }

  function sum(): Fraction | null {
    let left = product();
    while (left && (source[position] === "+" || source[position] === "-")) {
      const sign = source[position] === "+" ? ONE : -ONE;
      position += 1;
      const right = product();
      if (!right) return null;
      left = {
        num: left.num * right.den + sign * right.num * left.den,
        den: left.den * right.den,
      };
    }
    return left;
  }

  const result = sum();
  return position === source.length ? result : null;
}

/** Cents for a valid sum that comes to more than zero, otherwise null. */
export function evaluateAmountExpression(input: string): number | null {
  if (input.length > MAX_LENGTH) return null;
  let result = evaluate(normalise(input));
  if (!result) return null;
  if (result.den < ZERO) result = { num: -result.num, den: -result.den };
  if (result.num <= ZERO) return null;

  // Round half up to the nearest cent.
  const cents = Number(
    (result.num * HUNDRED * TWO + result.den) / (result.den * TWO),
  );
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

/**
 * The value to submit for what was typed. A finished sum becomes "28.50";
 * anything else is passed through so the normal validation handles it.
 */
export function resolveAmountInput(input: string) {
  if (!isAmountExpression(input)) return input;
  const cents = evaluateAmountExpression(input);
  return cents === null ? input : (cents / 100).toFixed(2);
}
