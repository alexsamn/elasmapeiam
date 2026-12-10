import {forwardRef,useEffect,useRef,useImperativeHandle,useId,type DialogHTMLAttributes} from "react";
import {cn} from "../../lib/utils";
import {Button} from "./button";
import {Icon} from "./icon";
export interface ModalProps extends Omit<DialogHTMLAttributes<HTMLDialogElement>,"open"|"title">{open:boolean;onOpenChange:(open:boolean)=>void;title:string;size?:"small"|"large";
  /** (10/12) Linha abaixo do título (ex.: "Shopping · Pompeia"). */ subtitle?:string;
  /** (10/12) "place" = título como o nome do lugar no card (Inter 20 semibold); "display" = Archivo Black. */ titleVariant?:"display"|"place"}
/** Native modal dialog with focus trapping, Escape and focus restoration.
 * (10/12) Celular: sobe da borda de baixo, como o painel (curva de gaveta, 400ms; sai em 280ms).
 * Computador: aparece de 96% para 100%, centralizado (200ms). O fundo escurece junto.
 * Fechar pelo Esc não anima (ação de teclado). O conteúdo fica na tela durante a saída. */
const EASE_DRAWER="cubic-bezier(0.32, 0.72, 0, 1)", EASE_OUT="cubic-bezier(0.23, 1, 0.32, 1)";
function motionFor(dialog:HTMLDialogElement,dir:"in"|"out"){
  if(typeof dialog.animate!=="function"||window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  const sheet=window.matchMedia?.("(max-width: 767px)").matches;
  const hidden=sheet?{transform:"translateY(100%)"}:{transform:"scale(0.96)",opacity:0};
  const shown=sheet?{transform:"translateY(0)"}:{transform:"scale(1)",opacity:1};
  const opts:KeyframeAnimationOptions=dir==="in"?{duration:sheet?400:200,easing:sheet?EASE_DRAWER:EASE_OUT,fill:"both"}:{duration:sheet?280:150,easing:sheet?EASE_DRAWER:EASE_OUT,fill:"both"};
  try{dialog.animate(dir==="in"?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}],{...opts,pseudoElement:"::backdrop"});}catch{/* navegador sem animação no fundo: segue sem */}
  return dialog.animate(dir==="in"?[hidden,shown]:[shown,hidden],opts);
}
export const Modal=forwardRef<HTMLDialogElement,ModalProps>(({open,onOpenChange,title,subtitle,titleVariant="display",size="small",children,className,onCancel,onClose,...props},ref)=>{const local=useRef<HTMLDialogElement>(null);const id=useId();useImperativeHandle(ref,()=>local.current as HTMLDialogElement);
  // Guarda o último título e conteúdo para a janela não esvaziar enquanto desce.
  const last=useRef({title,subtitle,children});if(open)last.current={title,subtitle,children};
  const leaving=useRef<Animation|null>(null);
  useEffect(()=>{const dialog=local.current;if(!dialog)return;
    if(open){if(leaving.current){leaving.current.cancel();leaving.current=null;}if(!dialog.open){dialog.showModal();motionFor(dialog,"in");}}
    else if(dialog.open){const a=motionFor(dialog,"out");if(!a){dialog.close();return;}leaving.current=a;a.onfinish=()=>{if(leaving.current!==a)return;leaving.current=null;dialog.close();a.cancel();};}
  },[open]);
  return <dialog ref={local} data-size={size} aria-labelledby={id} className={cn("system-modal",className)} onCancel={e=>{onCancel?.(e);if(!e.defaultPrevented)onOpenChange(false);}} onClose={e=>{leaving.current?.cancel();leaving.current=null;onClose?.(e);onOpenChange(false);}} {...props}>{(()=>{const shown=open?{title,subtitle}:last.current;return titleVariant==="place"
    ? <div className="mb-7 flex items-start gap-3"><div className="min-w-0 flex-1"><h2 id={id} className="font-sans text-place leading-place font-semibold">{shown.title}</h2>{shown.subtitle&&<p className="mt-0.5 font-sans text-subtitle leading-subtitle text-muted-foreground">{shown.subtitle}</p>}</div><Button variant="icon" aria-label="Fechar janela" onClick={()=>onOpenChange(false)} className="relative size-8! bg-borda hover:bg-handle [&_svg]:size-4! after:absolute after:-inset-1.5 after:content-['']"><Icon name="X"/></Button></div>
    : <div className="mb-6 flex items-start justify-between gap-4"><h2 id={id} className="font-display text-h1 leading-h1 font-regular">{shown.title}</h2><Button variant="icon" aria-label="Fechar janela" onClick={()=>onOpenChange(false)}><Icon name="X"/></Button></div>;})()}{open?children:last.current.children}</dialog>});
