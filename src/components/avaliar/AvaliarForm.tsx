import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Shield } from "lucide-react";
import { Button, FilterChip, Input, Textarea } from "@/design-system/elasmapeiam-library-4342f4";
import { criterionIconFor } from "@/design-system/elasmapeiam-library-4342f4/lib/criteria";
import type { IconName } from "@/design-system/elasmapeiam-library-4342f4/components/ui/icon";
import { sendReport } from "@/data/places";
import {
  alternarPilula,
  COMENTARIO_MAX,
  montarAvaliacao,
  PILULAS,
  type MotivoNao,
  type PilulaId,
  type Resposta,
} from "@/lib/avaliacao";

// (10/12) Ícones nas cores do app no lugar dos emojis (cada sistema desenhava um emoji diferente).
// Verde = funcionando, âmbar = ponto de atenção, vermelho = não dá (mesmas cores do card).
const RESPOSTAS: { id: Resposta; label: string; icon: ReactNode }[] = [
  { id: "sim", label: "Sim", icon: <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--safe-dot)"/><path d="m8 12.5 2.5 2.5L16 9.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg> },
  { id: "ressalvas", label: "Com ressalvas", icon: <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" fill="var(--unconfirmed-dot)"/><path d="M12 9v4" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/><path d="M12 17h.01" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"/></svg> },
  { id: "nao", label: "Não", icon: <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="var(--vermelho-forte)"/><path d="m9 9 6 6M15 9l-6 6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/></svg> },
];
/** Gratuito e Pago saem dos chips e viram uma escolha única ("Custo"). */
const CHIPS = PILULAS.filter(p => p.id !== "gratuito" && p.id !== "pago");
const CUSTO = PILULAS.filter(p => p.id === "gratuito" || p.id === "pago");
/** Mesmo ícone do card ("Critérios confirmados"): o que a pessoa marca aqui é o que aparece lá. */
const iconFor = (label: string): IconName => (label === "Costuma lotar" ? "TriangleAlert" : (criterionIconFor(label) as IconName | undefined) ?? "Check");
const MOTIVOS: { id: MotivoNao; label: string }[] = [
  { id: "fechado", label: "Fechado" },
  { id: "quebrado", label: "Quebrado" },
  { id: "nao_existe_mais", label: "Não existe mais" },
];

const legend = "mb-3 font-sans text-body leading-body font-semibold";
const opcao =
  "relative flex min-h-12 cursor-pointer items-center gap-3 rounded-input border border-borda bg-branco px-4 py-2 font-sans text-body leading-body font-medium has-checked:border-[1.5px] has-checked:border-preto has-checked:bg-fundo has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-preto";

/** Resposta lado a lado: ícone em cima, texto embaixo, 68px de altura. */
const resposta3 =
  "relative flex h-17 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-input border border-borda bg-branco px-1 text-center font-sans text-subtitle leading-subtitle font-medium transition-transform duration-160 ease-out-strong active:scale-[0.97] has-checked:border-[1.5px] has-checked:border-preto has-checked:bg-fundo has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-preto";

export interface AvaliarFormProps {
  /** Lugar do mapa. Sem lugar, é uma sugestão de lugar novo. (O tipo e o bairro aparecem no cabeçalho da janela.) */
  lugar: { id: string; title: string } | null;
  onSent: () => void;
  /** (10/12) Na tela /contribuir (sem janela) o rodapé fixo usa as margens da página. */
  naPagina?: boolean;
}

/** Formulário de avaliação: "Dá pra parar a bike aqui?", pílulas e comentário opcional. */
export function AvaliarForm({ lugar, onSent, naPagina = false }: AvaliarFormProps) {
  const ids = { nome: useId(), comentario: useId(), contador: useId() };
  const [lugarTexto, setLugarTexto] = useState("");
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [motivo, setMotivo] = useState<MotivoNao | null>(null);
  const [pilulas, setPilulas] = useState<PilulaId[]>([]);
  const [comentario, setComentario] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(event: FormEvent) {
    event.preventDefault();
    const r = montarAvaliacao({ lugarId: lugar?.id ?? null, lugarTexto, resposta, motivo, pilulas, comentario });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setEnviando(true);
    const res = await sendReport(r.avaliacao);
    setEnviando(false);
    if (res.ok) onSent();
    else setErro(res.message);
  }

  const custo = pilulas.find(p => p === "gratuito" || p === "pago") ?? null;

  return (
    <form onSubmit={enviar} className="flex flex-col gap-7" noValidate>
      {!lugar && (
        <Input
          id={ids.nome}
          label="Qual lugar?"
          value={lugarTexto}
          maxLength={120}
          onChange={e => setLugarTexto(e.target.value)}
          placeholder="Nome ou endereço. Ex.: Sesc Pinheiros, entrada da R. Paes Leme"
        />
      )}

      <fieldset>
        <legend className={legend}>Dá pra parar a bike aqui?</legend>
        {/* (10/12) As 3 respostas lado a lado (ícone em cima): a janela cabe sem rolar numa tela comum. */}
        <div className="grid grid-cols-3 gap-2">
          {RESPOSTAS.map(o => (
            <label key={o.id} className={resposta3}>
              <input type="radio" name="resposta" value={o.id} checked={resposta === o.id}
                onChange={() => { setResposta(o.id); if (o.id !== "nao") setMotivo(null); else setPilulas([]); }} className="sr-only" />
              {o.icon}{o.id === "ressalvas" ? <><span className="md:hidden">{o.label}</span><span className="hidden md:inline">Sim, com ressalvas</span></> : o.label}
            </label>
          ))}
        </div>
        {resposta === "nao" && (
          <fieldset className="mt-4">
            <legend className={legend}>O que aconteceu?</legend>
            <div className="flex flex-wrap gap-2">
              {MOTIVOS.map(m => (
                <label key={m.id} className={opcao}>
                  <input type="radio" name="motivo" value={m.id} checked={motivo === m.id} onChange={() => setMotivo(m.id)} className="sr-only" />
                  {m.label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </fieldset>

      {/* (10/12) Com "Não" (fechado, quebrado, não existe mais) não faz sentido marcar coberto, vigia etc. */}
      {resposta !== "nao" && (
        <fieldset>
          <legend className={legend}>O que você viu? <span className="font-normal text-muted-foreground">(opcional)</span></legend>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map(p => {
              const ativa = pilulas.includes(p.id);
              const atencao = p.id === "costuma_lotar";
              return (
                <FilterChip key={p.id} type="button" selected={ativa} icon={iconFor(p.label)}
                  className={atencao && !ativa ? "text-unconfirmed-text [&_svg]:text-unconfirmed-text" : undefined}
                  onSelectedChange={() => setPilulas(atual => alternarPilula(atual, p.id))}>
                  {p.label}
                </FilterChip>
              );
            })}
          </div>
          <div role="radiogroup" aria-label="Custo" className="mt-4 flex items-center gap-3">
            <span aria-hidden="true" className="w-11 shrink-0 font-sans text-subtitle leading-subtitle text-muted-foreground">Custo</span>
            <div className="flex flex-1 gap-1 rounded-pill bg-fundo p-1">
              {CUSTO.map(p => {
                const ativa = custo === p.id;
                return (
                  // Tocar de novo desmarca: o custo é opcional.
                  <button key={p.id} type="button" role="radio" aria-checked={ativa}
                    onClick={() => setPilulas(atual => alternarPilula(atual, p.id))}
                    className={`h-9 flex-1 rounded-pill font-sans text-subtitle leading-subtitle transition-[background-color,color,transform] duration-160 ease-out-strong active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-preto ${ativa ? "bg-preto font-medium text-branco" : "text-foreground hover:bg-borda"}`}>
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </fieldset>
      )}

      <div className="space-y-2">
        <label htmlFor={ids.comentario} className="block font-sans text-subtitle leading-subtitle font-semibold">
          Quer contar mais? <span className="font-normal text-muted-foreground">(opcional)</span>
        </label>
        {/* (10/12) Começa com 2 linhas e cresce enquanto a pessoa escreve (até ~8 linhas, depois rola). */}
        <Textarea id={ids.comentario} value={comentario} maxLength={COMENTARIO_MAX} rows={2}
          className="min-h-18 max-h-60 resize-none overflow-y-auto"
          aria-describedby={ids.contador}
          onChange={e => { setComentario(e.target.value); const t = e.currentTarget; t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; }}
          placeholder="Horário que lota, onde fica a entrada, o que levar…" />
        <div className="flex items-start justify-between gap-3 font-sans text-chip leading-chip text-muted-foreground">
          <p>Não escreva nomes de pessoas, telefones ou placas.</p>
          <p id={ids.contador} className="shrink-0" aria-live="polite">{comentario.trim().length}/{COMENTARIO_MAX}</p>
        </div>
      </div>

      {erro && <p role="alert" className="font-sans text-subtitle leading-subtitle text-error">{erro}</p>}

      {/* (10/12) Rodapé fixo: o Enviar fica sempre à vista, com o aviso de privacidade resumido em cima. */}
      <div className={`sticky z-10 flex flex-col gap-3 border-t border-borda pt-3 ${naPagina ? "bottom-0 -mx-4 bg-fundo px-4 pb-[max(16px,env(safe-area-inset-bottom))]" : "bottom-[calc(-24px-env(safe-area-inset-bottom))] -mx-6 -mb-[calc(24px+env(safe-area-inset-bottom))] md:bottom-[-32px] bg-card px-6 pb-[calc(24px+env(safe-area-inset-bottom))] md:-mx-8 md:-mb-8 md:px-8 md:pb-8"}`}>
        <p className="flex items-start gap-2 font-sans text-chip leading-chip text-muted-foreground">
          <Shield aria-hidden="true" className="mt-px size-4 shrink-0" strokeWidth={2} />
          Uma pessoa revisa antes de publicar. Uma IA tira dados pessoais do comentário. Não pedimos nome, telefone nem e-mail.
        </p>
        <Button type="submit" variant="primary" className="w-full" loading={enviando}>
          {lugar ? "Enviar" : "Enviar sugestão"}
        </Button>
      </div>
    </form>
  );
}
