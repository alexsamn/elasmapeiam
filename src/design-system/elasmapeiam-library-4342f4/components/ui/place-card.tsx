import {forwardRef,useId,type HTMLAttributes,type ReactNode} from "react";
import {cn} from "../../lib/utils";
import {statusStyles,type PlaceStatus} from "../../lib/cycling";
import {criterionIconFor,findCriterion} from "../../lib/criteria";
import {Card} from "./card";
import {Button} from "./button";
import {Icon,iconSet,type IconName} from "./icon";
import {ULockIcon} from "./ulock-icon";
import {Skeleton} from "./feedback";

export interface PlaceCardProps extends HTMLAttributes<HTMLDivElement> {
  title:string;
  subtitle:string;
  status?:PlaceStatus;
  /** Overrides the chip label (ex.: "Quebrado" on the closed variant). */
  statusLabel?:string;
  expanded?:boolean;
  onExpandedChange:(expanded:boolean)=>void;
  /** Confirmed criteria: catalogue IDs, catalogue labels or ready-made labels. */
  criteria?:readonly string[];
  /** Confirmed negatives and warnings (ex.: "Não prende o quadro", "Costuma lotar"). */
  attention?:readonly string[];
  address?:string;
  /** Como chegar ou onde fica a vaga (texto livre). */
  access?:string;
  /** O que levar (ex.: "U-lock"). */
  bring?:string;
  /** Horário de funcionamento (ex.: "10h às 20h"). */
  hours?:string;
  confirmations?:number;
  /** Formatted date of the latest confirmation (ex.: "12/11"), shown under the title. */
  lastConfirmed?:string;
  onRoute?:()=>void;
  onShare?:()=>void;
  onDetails?:()=>void;
  loading?:boolean;
  actions?:ReactNode;
  children?:ReactNode;
}

/** (09/12) Uma linha por item do "Leve": o U-lock só aparece no cadeado; documento usa o crachá, o resto a mochila. */
function bringItems(bring?:string):string[]{
  return (bring??"").split(",").map(item=>item.trim()).filter(Boolean);
}

function labelsFor(values:readonly string[]):string[]{
  const out:string[]=[];
  for(const value of values){ const label=findCriterion(value)?.label??value; if(label&&!out.includes(label)) out.push(label); }
  return out;
}


/** Só aparece quando há confirmação; "Não confirmado" já está no selo de status. */
function lastConfirmedText(_confirmations:number,lastConfirmed?:string){
  return lastConfirmed??null;
}

export interface PlaceDetailsProps extends Omit<HTMLAttributes<HTMLDivElement>,"children"> {
  criteria?:readonly string[];
  attention?:readonly string[];
  address?:string;
  /** Como chegar ou onde fica a vaga (texto livre). */
  access?:string;
  /** O que levar (ex.: "U-lock"); vira a linha "Leve ..." no topo. */
  bring?:string;
  /** Horário de funcionamento; vira a linha "Horário: ..." no topo. */
  hours?:string;

  confirmations?:number;
  onRoute?:()=>void;
  onShare?:()=>void;
  onDetails?:()=>void;
  actions?:ReactNode;
  children?:ReactNode;
}

/** Body of a place: criteria, warnings, address, confirmations and actions. Used inside PlaceCard and in the map sheet. */
export function PlaceDetails({criteria=[],attention=[],address,access,bring,hours,confirmations:_confirmations=0,onRoute,onShare,onDetails,actions,children,className,...props}:PlaceDetailsProps){
  const confirmedLabels=labelsFor(criteria);
  const attentionLabels=labelsFor(attention);
  return <div className={cn("flex flex-col gap-5",className)} {...props}>
    {(bring||hours)&&<div className="flex flex-col gap-1.5 font-sans text-subtitle leading-subtitle font-medium text-foreground">
      {bringItems(bring).map(item=><p key={item} className="flex items-center gap-1.5">{/cadeado/i.test(item)?<ULockIcon size={16} strokeWidth={1.75} className="size-4"/>:<Icon name={/documento|\bRG\b|identidade|\bCNH\b/i.test(item)?"IdCard":"Backpack"} className="size-4 shrink-0"/>}<span className="min-w-0 break-words">Leve {item}</span></p>)}
      {hours&&<p className="flex items-center gap-1.5"><Icon name="CalendarClock" className="size-4 shrink-0"/><span className="min-w-0 break-words">Horário: {hours}</span></p>}
    </div>}
    {/* (09/12) Pontos de atenção antes dos critérios: o que pesa contra aparece primeiro. */}
    {attentionLabels.length>0&&<section><h3 className="mb-3 font-sans text-body leading-body font-semibold">Pontos de atenção</h3><ul className="flex flex-wrap gap-2">{attentionLabels.map(label=><li key={label} className="inline-flex min-h-8 max-w-full items-center gap-2 rounded-pill border border-borda bg-branco px-3 font-sans text-subtitle leading-subtitle font-regular text-unconfirmed-text"><Icon name="TriangleAlert" className="size-4 shrink-0"/><span className="min-w-0 break-words">{label}</span></li>)}</ul></section>}
    {confirmedLabels.length>0&&<section><h3 className="mb-3 font-sans text-body leading-body font-semibold">Critérios confirmados</h3><ul className="flex flex-wrap gap-2">{confirmedLabels.map(label=>{const icon=criterionIconFor(label);return <li key={label} className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-pill bg-borda px-3 font-sans text-subtitle leading-subtitle font-regular">{icon&&icon in iconSet&&<Icon name={icon as IconName} className="size-4 shrink-0 text-muted-foreground"/>}<span className="min-w-0 break-words">{label}</span></li>;})}</ul></section>}
    {address&&<section><h3 className="mb-2 font-sans text-body leading-body font-semibold">Endereço</h3><p className="font-sans text-body leading-body font-regular">{address}</p></section>}
    {access&&<section><h3 className="mb-2 font-sans text-body leading-body font-semibold">Como chegar</h3><p className="font-sans text-body leading-body font-regular text-muted-foreground">{access}</p></section>}
    {/* (07/12) Sem "Confirmado por N ciclistas": o tempo da última confirmação já aparece no topo do card. */}
    {/* (09/12) Rota e Copiar com texto, lado a lado; Contribuir continua sendo a ação principal, abaixo. */}
    <div className="flex gap-2">
      <Button variant="secondary" className="h-11 flex-1 gap-2 border-0 bg-borda hover:bg-handle" onClick={onRoute} disabled={!onRoute}><Icon name="Navigation" className="size-5 shrink-0"/>Rota</Button>
      <Button variant="secondary" className="h-11 flex-1 gap-2 border-0 bg-borda hover:bg-handle" onClick={onShare} disabled={!onShare}><Icon name="Copy" className="size-5 shrink-0"/>Copiar</Button>
    </div>
    {children}
    {actions??<Button variant="primary" className="w-full border-0" onClick={onDetails} disabled={!onDetails}>Ver detalhes</Button>}
  </div>;
}

/** Cor do texto de cada status: verde funcionando, âmbar não confirmado, cinza fechado. */
const statusTextColor:Record<PlaceStatus,string>={safe:"text-safe-text",unconfirmed:"text-unconfirmed-text",closed:"text-muted-foreground",shop:"text-foreground",alert:"text-error"};

/**
 * (09/12) Linha do status, inspirada na hierarquia "Aberto · Fecha 22:00": status em texto colorido + há quanto tempo.
 * Funcionando → "confirmado há…"; fechado/quebrado → "informado há…"; não confirmado → só o status (não há data).
 */
export function StatusLine({status="safe",statusLabel,lastConfirmed,className}:{status?:PlaceStatus;statusLabel?:string;lastConfirmed?:string;className?:string}){
  const label=statusLabel??statusStyles[status].label;
  const when=status==="unconfirmed"||!lastConfirmed?null:status==="closed"?lastConfirmed.replace(/^Confirmado/,"informado"):lastConfirmed.replace(/^Confirmado/,"confirmado");
  return <span className={cn("block font-sans text-subtitle leading-subtitle",className)}><span className={cn("font-semibold",statusTextColor[status])}>{label}</span>{when&&<span className="font-regular text-muted-foreground"> · {when}</span>}</span>;
}

export interface PlaceSummaryProps { title:string; subtitle:string; status?:PlaceStatus; statusLabel?:string; confirmations?:number; lastConfirmed?:string; className?:string; actions?:ReactNode;
  /** (09/12) false = só a linha do nome (para o cabeçalho fixo do painel); tipo e confirmação vão em PlaceMeta, que rola com o conteúdo. */
  showMeta?:boolean }

/** Tipo de vaga e linha de status. No painel do celular fica no começo do conteúdo e rola junto, sem animação nem salto. */
export function PlaceMeta({subtitle,status="safe",statusLabel,confirmations=0,lastConfirmed,className}:{subtitle:string;status?:PlaceStatus;statusLabel?:string;confirmations?:number;lastConfirmed?:string;className?:string}){
  const last=lastConfirmedText(confirmations,lastConfirmed)??undefined;
  return <div className={cn("min-w-0",className)}>
    <p className="font-sans text-subtitle leading-subtitle font-regular text-muted-foreground">{subtitle}</p>
    <StatusLine status={status} {...(statusLabel?{statusLabel}:{})} {...(last?{lastConfirmed:last}:{})}/>
  </div>;
}

/** Nome do lugar (20px) e, se showMeta, tipo e status. O X (actions) fica alinhado à primeira linha do nome. */
export function PlaceSummary({title,subtitle,status="safe",statusLabel,confirmations=0,lastConfirmed,className,actions,showMeta=true}:PlaceSummaryProps){
  return <div className={cn("min-w-0",className)}>
    <div className="flex items-start gap-3"><h2 className="min-w-0 flex-1 break-words font-sans text-place leading-place font-semibold">{title}</h2>{actions&&<div className="-mt-[3px] flex shrink-0 items-center">{actions}</div>}</div>
    {showMeta&&<PlaceMeta className="mt-1" subtitle={subtitle} status={status} {...(statusLabel?{statusLabel}:{})} confirmations={confirmations} {...(lastConfirmed?{lastConfirmed}:{})}/>}
  </div>;
}

/** Controlled place card; use one expanded ID in the parent and toggleExpanded. */
export const PlaceCard=forwardRef<HTMLDivElement,PlaceCardProps>(({title,subtitle,status="safe",statusLabel,expanded=false,onExpandedChange,criteria=[],attention=[],address,access,bring,hours,confirmations=0,lastConfirmed,onRoute,onShare,onDetails,loading=false,actions,children,className,onClick,...props},ref)=>{
  const id=useId();
  const lastLine=lastConfirmedText(confirmations,lastConfirmed);
  return <Card ref={ref} variant="default" className={cn(className,"h-auto min-h-0 max-h-none min-w-0 overflow-visible break-words bg-branco border-borda p-5 sm:p-5",expanded&&!loading&&"border-2 border-lilas")} aria-busy={loading||undefined} {...props} onClick={event=>{
    onClick?.(event);
    if(event.defaultPrevented||expanded||loading) return;
    if(event.target instanceof Element&&event.target.closest("button,a,input,select,textarea,[role='button']")) return;
    onExpandedChange(true);
  }}>
    {loading?<div role="status" aria-label="Carregando local" className="space-y-2">
      {/* (09/12) Esqueleto no formato do card: nome, tipo de vaga e linha de status. */}
      <Skeleton variant="line" className="w-place-skeleton-title max-w-full h-place-skeleton-title"/><Skeleton variant="line" className="w-place-skeleton-subtitle max-w-full h-place-skeleton-subtitle"/><Skeleton variant="line" className="w-place-skeleton-subtitle max-w-full h-place-skeleton-subtitle"/>
    </div>:<>
      {/* (09/12) Nome com a largura toda; embaixo, tipo de vaga e a linha de status (sem selo). */}
      <Button variant="secondary" aria-expanded={expanded} aria-controls={id} onClick={()=>onExpandedChange(!expanded)} className="h-auto! min-h-11 w-full min-w-0 items-start justify-start whitespace-normal rounded-input border-0 bg-transparent p-0 text-left text-foreground hover:bg-transparent">
        <span className="block w-full min-w-0">
          <span className="block min-w-0 break-words font-sans text-place leading-place font-semibold">{title}</span>
          <span className="mt-1 block font-sans text-subtitle leading-subtitle font-regular text-muted-foreground">{subtitle}</span>
          <StatusLine status={status} {...(statusLabel?{statusLabel}:{})} {...(lastLine?{lastConfirmed:lastLine}:{})}/>
        </span>
      </Button>
      <PlaceDetails id={id} hidden={!expanded} className={cn("mt-4",expanded?"flex":"hidden")} criteria={criteria} attention={attention} {...(address?{address}:{})} {...(access?{access}:{})} {...(bring?{bring}:{})} {...(hours?{hours}:{})} confirmations={confirmations} {...(onRoute?{onRoute}:{})} {...(onShare?{onShare}:{})} {...(onDetails?{onDetails}:{})} actions={actions}>{children}</PlaceDetails>
    </>}
  </Card>;
});
