import { Star } from "lucide-react";

/**
 * Estrelas de avaliação (a nota nunca é exibida como número). Aceita valores fracionados:
 * 4,8 preenche quatro estrelas e 80% da quinta. O valor fica disponível só para leitores de tela.
 */
export function Stars({ value, className = "h-5 w-5" }: { value: number; className?: string }) {
  const v = Math.min(5, Math.max(0, value));
  const row = (tone: string) => (
    <span className={`flex ${tone}`} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => <Star key={i} className={`${className} shrink-0`} fill="currentColor" strokeWidth={1.5} />)}
    </span>
  );
  return (
    <span role="img" aria-label={`Nota ${String(v).replace(".", ",")} de 5 estrelas`} className="relative inline-flex">
      {row("text-ink/15")}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${(v / 5) * 100}%` }}>
        {row("text-brand-dark")}
      </span>
    </span>
  );
}
