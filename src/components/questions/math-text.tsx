import { mathFractionLabel, parseMathText } from "@/lib/questions/math-text";
import { cn } from "@/lib/utils";

export interface MathTextProps {
  text: string;
  className?: string;
}

/**
 * Render teks soal TIU dengan notasi matematika:
 * pecahan angka ditampilkan bertumpuk (pembilang, garis, penyebut) agar tidak
 * terbaca sebagai garis miring mentah, lengkap dengan label "a per b".
 * Teks tetap aman dirender sebagai teks biasa (tanpa innerHTML).
 */
export function MathText({ text, className }: MathTextProps) {
  const tokens = parseMathText(text);
  return (
    <span className={cn("math-text", className)}>
      {tokens.map((token, index) => {
        if (token.type === "text") {
          return <span key={index}>{token.value}</span>;
        }
        return (
          <span
            key={index}
            className="math-frac"
            role="math"
            aria-label={mathFractionLabel(token)}
          >
            {token.whole ? (
              <span className="math-frac__whole" aria-hidden="true">
                {token.whole}
              </span>
            ) : null}
            <span className="math-frac__stack" aria-hidden="true">
              <span className="math-frac__num">{token.numerator}</span>
              <span className="math-frac__bar" />
              <span className="math-frac__den">{token.denominator}</span>
            </span>
          </span>
        );
      })}
    </span>
  );
}
