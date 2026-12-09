import {forwardRef,useId,type HTMLAttributes,type ReactNode} from "react";
import {cn} from "../../lib/utils";
import type {PlaceStatus} from "../../lib/cycling";
import {criterionIconFor,findCriterion} from "../../lib/criteria";
import {Card} from "./card";
import {Button} from "./button";
import {Icon,iconSet,type IconName} from "./icon";
import {StatusChip} from "./status-chip";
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

/** Linha da última confirmação: ícone de relógio + texto curto, numa linha só, em tom secundário. */
function LastConfirmedLine({text}:{text:string}){
  return <span className="mt-1 flex min-w-0 items-center gap-1.5 font-sans text-subtitle leading-subtitle font-regular text-muted-foreground"><Icon name="Clock" className="size-4 shrink-0"/><span className="min-w-0 truncate">{text}</span></span>;
}

export interface PlaceSummaryProps { title:string; subtitle:string; status?:PlaceStatus; statusLabel?:string; confirmations?:number; lastConfirmed?:string; className?:string; actions?:ReactNode;
  /** (09/12) false = só a linha do nome (para o cabeçalho fixo do painel); tipo e confirmação vão em PlaceMeta, que rola com o conteúdo. */
  showMeta?:boolean }

/** Tipo de vaga e última confirmação. No painel do celular fica no começo do conteúdo e rola junto, sem animação nem salto. */
export function PlaceMeta({subtitle,confirmations=0,lastConfirmed,className}:{subtitle:string;confirmations?:number;lastConfirmed?:string;className?:string}){
  const lastLine=lastConfirmedText(confirmations,lastConfirmed);
  return <div className={cn("min-w-0",className)}>
    <p className="font-sans text-subtitle leading-subtitle font-regular text-muted-foreground">{subtitle}</p>
    {lastLine&&<LastConfirmedLine text={lastLine}/>}
  </div>;
}

/** Title, status and last confirmation of a place, for headers outside the card. */
export function PlaceSummary({title,subtitle,status="safe",statusLabel,confirmations=0,lastConfirmed,className,actions,showMeta=true}:PlaceSummaryProps){
  // Só o título divide a linha com o status; subtítulo e confirmação usam a largura toda. O nome nunca é cortado.
  return <div className={cn("min-w-0",className)}>
    <div className="flex items-start gap-3"><h2 className="min-w-0 flex-1 break-words font-sans text-title leading-body font-semibold">{title}</h2><div className="flex shrink-0 items-center gap-2"><StatusChip variant={status}>{statusLabel}</StatusChip>{actions}</div></div>
    {showMeta&&<PlaceMeta className="mt-1" subtitle={subtitle} confirmations={confirmations} {...(lastConfirmed?{lastConfirmed}:{})}/>}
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
    {loading?<div role="status" aria-label="Carregando local" className="flex items-start gap-3">
      <div className="min-w-0 flex-1 space-y-2"><Skeleton variant="line" className="w-place-skeleton-title max-w-full h-place-skeleton-title"/><Skeleton variant="line" className="w-place-skeleton-subtitle max-w-full h-place-skeleton-subtitle"/></div>
      <Skeleton className="w-place-skeleton-chip h-7 shrink-0 rounded-pill"/>
    </div>:<>
      {/* Só o título divide a linha com o status; subtítulo e confirmação usam a largura toda do card. */}
      <Button variant="secondary" aria-expanded={expanded} aria-controls={id} onClick={()=>onExpandedChange(!expanded)} className="h-auto! min-h-11 w-full min-w-0 items-start justify-start whitespace-normal rounded-input border-0 bg-transparent p-0 text-left text-foreground hover:bg-transparent">
        <span className="block w-full min-w-0">
          <span className="flex items-start gap-3"><span className="min-w-0 flex-1 break-words font-sans text-title leading-body font-semibold">{title}</span><StatusChip variant={status} className="shrink-0">{statusLabel}</StatusChip></span>
          <span className="mt-1 block font-sans text-subtitle leading-subtitle font-regular text-muted-foreground">{subtitle}</span>
          {lastLine&&<LastConfirmedLine text={lastLine}/>}
        </span>
      </Button>
      <PlaceDetails id={id} hidden={!expanded} className={cn("mt-4",expanded?"flex":"hidden")} criteria={criteria} attention={attention} {...(address?{address}:{})} {...(access?{access}:{})} {...(bring?{bring}:{})} {...(hours?{hours}:{})} confirmations={confirmations} {...(onRoute?{onRoute}:{})} {...(onShare?{onShare}:{})} {...(onDetails?{onDetails}:{})} actions={actions}>{children}</PlaceDetails>
    </>}
  </Card>;
});
