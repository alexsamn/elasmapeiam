/**
 * Canonical criterion identities, labels and icons for place forms and cards.
 * Bicicletário: as chaves são as mesmas do JSON que a IA extrai do relato
 * (prompt v1). Oficina: lista fechada, só indicações positivas.
 */
export const criteria = {
  parking: [
    {id:"vigiado",label:"Tem vigia",icon:"ShieldCheck"},
    {id:"camera",label:"Tem câmera",icon:"Cctv"},
    {id:"controle_de_acesso",label:"Cadastro na entrada",icon:"IdCard"},
    {id:"coberto",label:"Coberto",icon:"Umbrella"},
    {id:"movimentado",label:"Movimentado",icon:"Users"},
    {id:"prende_o_quadro",label:"Prende o quadro",icon:"KeyRound"},
  ],
  shop: [
    {id:"price_explained",label:"Preço explicado antes",icon:"Receipt"},
    {id:"respectful_service",label:"Atendimento respeitoso",icon:"HeartHandshake"},
    {id:"deadline_met",label:"Prazo cumprido",icon:"Clock"},
    {id:"service_explained",label:"Explica o serviço",icon:"MessageCircle"},
  ],
} as const;
export type Criterion = (typeof criteria)[keyof typeof criteria][number];
export type CriterionId = Criterion["id"];
export function findCriterion(value:string):Criterion|undefined {
  return [...criteria.parking,...criteria.shop].find(criterion=>criterion.id===value||criterion.label===value);
}
/**
 * (08/12) Ícone de cada pílula do card. Custo (Gratuito / Pago) não é critério da lista, mas ganha o cifrão.
 * "Prende o quadro" usa chave; o U-lock fica para "Leve cadeado" e o U invertido (paraciclo) para o pino.
 */
export function criterionIconFor(label:string):string|undefined {
  if(/^(gratuito|pago)/i.test(label)) return "CircleDollarSign";
  return findCriterion(label)?.icon;
}
/** Accept canonical IDs or existing canonical labels; omit unknown legacy criteria. */
export function resolveCriteria(values:readonly string[]):Criterion[] {
  const resolved:Criterion[]=[];
  for(const value of values){
    const criterion=findCriterion(value);
    if(criterion&&!resolved.some(item=>item.id===criterion.id)) resolved.push(criterion);
  }
  return resolved;
}

/** Negative labels shown as "Pontos de atenção" when a criterion is confirmed as "nao". */
const negativeLabels:Record<string,string>={
  vigiado:"Sem vigia",
  camera:"Sem câmera",
  controle_de_acesso:"Sem cadastro na entrada",
  coberto:"Descoberto",
  movimentado:"Pouco movimento",
  prende_o_quadro:"Não prende o quadro",
};

/**
 * Turns the stored criteria object (same shape as the AI output) into card labels.
 * Only values someone confirmed appear; "nao_informado" is never shown.
 */
/**
 * (08/12) Tudo que é de travar a bike (cadeado, próprio cadeado, U-lock, trava, corrente) vira só "cadeado".
 * Outros itens (ex.: RG) continuam como a ciclista escreveu. Sem repetidos.
 */
const LOCK_WORDS=/cadeado|u[\s-]?lock|\btrava|corrente/i;
/** (09/12) Documento de identidade, RG, CNH, documento com foto: um nome só. */
const DOC_WORDS=/documento|\bRG\b|identidade|\bCNH\b/i;
function bringList(items:unknown[]):string|undefined {
  const out:string[]=[];
  for(const raw of items){
    if(typeof raw!=="string"||!raw.trim()) continue;
    const item=LOCK_WORDS.test(raw)?"cadeado":DOC_WORDS.test(raw)?"documento com foto":raw.trim();
    if(!out.some(x=>x.toLowerCase()===item.toLowerCase())) out.push(item);
  }
  // Cadeado primeiro: é o item que vale para quase todo lugar.
  out.sort((x,y)=>Number(y==="cadeado")-Number(x==="cadeado"));
  return out.length?out.join(", "):undefined;
}

export function describeCriteria(stored:Record<string,unknown>|null|undefined):{confirmed:string[];attention:string[];access?:string;bring?:string;hours?:string} {
  const c=stored??{};
  const confirmed:string[]=[];
  const attention:string[]=[];
  for(const item of [...criteria.parking,...criteria.shop]){
    if(c[item.id]==="sim") confirmed.push(item.label);
    else if(c[item.id]==="nao"&&negativeLabels[item.id]) attention.push(negativeLabels[item.id]);
  }
  if(c["custo"]==="gratuito") confirmed.push("Gratuito");
  if(c["custo"]==="pago") confirmed.push(typeof c["valor"]==="string"&&c["valor"]?`Pago: ${c["valor"]}`:"Pago");
  // (08/12) O que levar sai das pílulas de critério: vira a linha "Leve ..." no topo do card.
  const bring=Array.isArray(c["o_que_levar"])?bringList(c["o_que_levar"]):undefined;
  if(c["costuma_lotar"]==="sim") attention.push(typeof c["horarios_de_lotacao"]==="string"&&c["horarios_de_lotacao"]?`Costuma lotar: ${c["horarios_de_lotacao"]}`:"Costuma lotar");
  // Dica de acesso é texto longo: vai para a seção "Como chegar", não para as pílulas.
  const access=typeof c["dica_de_acesso"]==="string"&&c["dica_de_acesso"].trim()?c["dica_de_acesso"].trim():undefined;
  // (09/12) Horário de funcionamento, quando houver: linha no topo do card, junto com "Leve".
  const hours=typeof c["horario"]==="string"&&c["horario"].trim()?c["horario"].trim():undefined;
  return {confirmed,attention,...(access?{access}:{}),...(bring?{bring}:{}),...(hours?{hours}:{})};
}
