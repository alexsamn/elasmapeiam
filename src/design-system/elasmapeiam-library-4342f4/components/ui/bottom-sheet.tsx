import {forwardRef,useEffect,useImperativeHandle,useLayoutEffect,useRef,useState,type HTMLAttributes,type PointerEvent as ReactPointerEvent,type ReactNode} from "react";
import {cn} from "../../lib/utils";
import {Button} from "./button";

type Snap="peek"|"half"|"full";
const SNAPS=["peek","half","full"] as const;
/** Movement (px) before a press becomes a drag; below it, it stays a tap. */
const DRAG_SLOP=8;
/** (10/12) Curva de gaveta do iOS; abrir leva 400ms e fechar, mais rápido, 320ms (skills do Emil Kowalski). */
const EASE_DRAWER="cubic-bezier(0.32, 0.72, 0, 1)";
const OPEN_MS=400, CLOSE_MS=320;

export interface BottomSheetProps extends HTMLAttributes<HTMLDivElement>{
  snap?:Snap;
  placement?:"floating"|"static";
  onSnapChange?:(snap:Snap)=>void;
  label?:string;
  sortLabel?:string;
  /** Replaces the default list header (ex.: summary of the selected place). Stays visible at every height. */
  header?:ReactNode;
  /** When this value changes, the content scrolls back to the top. */
  scrollResetKey?:unknown;
  /** (09/12) Space (px) kept free at the top at full height, so the sheet stops below the search bar. */
  topInset?:number;
  /** (09/12) "tight" = 4px entre o cabeçalho fixo e o conteúdo, quando o conteúdo continua o cabeçalho (tipo e confirmação do lugar). */
  headerGap?:"tight"|"default";
  /** (10/12) Altura final do painel, avisada no começo do movimento (o mapa se ajusta junto, não depois). */
  onHeightChange?:(height:number)=>void;
}

/**
 * Draggable sheet with three heights, like a map app:
 * peek = only the header, half = 50% of the parent, full = whole parent minus topInset.
 * Drag the header at any height (or anywhere at peek); at half and full the content scrolls.
 */
export const BottomSheet=forwardRef<HTMLDivElement,BottomSheetProps>(({snap="peek",placement="floating",onSnapChange,label="12 lugares por aqui",sortLabel="Mais perto primeiro",header,scrollResetKey,topInset=0,headerGap="default",onHeightChange,children,className,style,...props},ref)=>{
  const sheet=useRef<HTMLDivElement>(null);
  const top=useRef<HTMLDivElement>(null);
  const body=useRef<HTMLDivElement>(null);
  useImperativeHandle(ref,()=>sheet.current as HTMLDivElement);
  const [peek,setPeek]=useState(120);
  const [dragH,setDragH]=useState<number|null>(null);
  const [H,setH]=useState(0);
  const drag=useRef<{id:number;y:number;h:number;t:number;v:number;lastY:number;active:boolean;fromTop:boolean}|null>(null);
  // (10/12) A altura é aplicada direto no elemento: o movimento é feito com transform, que roda liso no celular.
  const applied=useRef<number|null>(null);
  const anim=useRef<Animation|null>(null);
  const [settleKey,setSettleKey]=useState(0);
  const lastSnap=useRef(snap);
  const lastSettle=useRef(0);
  const heightCb=useRef(onHeightChange); heightCb.current=onHeightChange;

  // Peek height = exactly the fixed top part (handle + header), so nothing shows half-cut.
  useLayoutEffect(()=>{ const el=top.current; if(!el) return; const m=()=>setPeek(Math.ceil(el.getBoundingClientRect().height)); m(); const ro=new ResizeObserver(m); ro.observe(el); return ()=>ro.disconnect(); },[]);
  // Parent height, measured in the browser (the server render falls back to the CSS heights).
  useLayoutEffect(()=>{ const el=sheet.current; if(!el) return; const target=(placement==="static"?el.offsetParent:null) as HTMLElement|null;
    const m=()=>setH(target?target.clientHeight:window.innerHeight-80); m();
    const ro=target?new ResizeObserver(m):null; ro?.observe(target as HTMLElement); window.addEventListener("resize",m);
    return ()=>{ro?.disconnect();window.removeEventListener("resize",m);}; },[placement]);
  useEffect(()=>{ body.current?.scrollTo?.({top:0}); },[scrollResetKey]);

  function heightOf(s:Snap){ return s==="peek"?peek:s==="half"?Math.round(H*0.5):Math.max(peek,H-topInset); }

  /** Altura que a pessoa vê agora (altura aplicada menos o deslocamento da animação em curso). */
  function visibleHeight(){ const el=sheet.current; if(!el) return 0; const r=el.getBoundingClientRect(); const parent=(placement==="static"?el.offsetParent:null) as HTMLElement|null;
    const bottom=parent?parent.getBoundingClientRect().bottom:window.innerHeight; return Math.max(0,bottom-r.top); }
  function setHeight(h:number){ applied.current=h; if(sheet.current) sheet.current.style.height=`${h}px`; }

  // Vai até a altura do snap: a caixa fica com a maior das duas alturas e só o deslocamento (translateY) anima.
  // Abrir: a altura nova entra na hora, escondida para baixo, e sobe. Fechar: desce e só no fim a altura diminui,
  // assim o conteúdo não some antes da hora. Se a pessoa mudar de ideia no meio, parte de onde o painel está.
  useLayoutEffect(()=>{
    const el=sheet.current; if(!el||!H) return;
    const target=heightOf(snap);
    // Só anima quando a pessoa muda a altura (toque, arrasto ou seleção); girar a tela ou medir de novo só ajusta.
    const moved=lastSnap.current!==snap||lastSettle.current!==settleKey; lastSnap.current=snap; lastSettle.current=settleKey;
    heightCb.current?.(target);
    const from=anim.current?visibleHeight():applied.current;
    anim.current?.cancel(); anim.current=null;
    const reduce=typeof window!=="undefined"&&window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if(from===null||reduce||typeof el.animate!=="function"||!moved||Math.abs(from-target)<1){ el.style.transform=""; setHeight(target); return; }
    const box=Math.max(target,from);
    setHeight(box);
    const a=el.animate([{transform:`translateY(${box-from}px)`},{transform:`translateY(${box-target}px)`}],{duration:target>from?OPEN_MS:CLOSE_MS,easing:EASE_DRAWER,fill:"forwards"});
    anim.current=a;
    a.onfinish=()=>{ if(anim.current!==a) return; anim.current=null; setHeight(target); a.cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[snap,settleKey,peek,H,topInset]);

  function onPointerDown(e:ReactPointerEvent<HTMLDivElement>){
    if(!onSnapChange||e.button>0) return;
    const fromTop=!!top.current?.contains(e.target as Node);
    // At half and full height the content scrolls natively; only the header drags.
    if(snap!=="peek"&&!fromTop) return;
    const h=anim.current?visibleHeight():(applied.current??sheet.current?.getBoundingClientRect().height??heightOf(snap));
    drag.current={id:e.pointerId,y:e.clientY,lastY:e.clientY,h,t:e.timeStamp,v:0,active:false,fromTop};
  }
  function onPointerMove(e:ReactPointerEvent<HTMLDivElement>){
    const d=drag.current; if(!d||d.id!==e.pointerId) return;
    const dy=e.clientY-d.y;
    if(!d.active){ if(Math.abs(dy)<DRAG_SLOP) return; d.active=true; sheet.current?.setPointerCapture?.(e.pointerId);
      // Pegou o painel no meio do movimento: ele para onde está e passa a seguir o dedo.
      if(anim.current){ anim.current.cancel(); anim.current=null; if(sheet.current) sheet.current.style.transform=""; } }
    const dt=Math.max(1,e.timeStamp-d.t); d.v=(e.clientY-d.lastY)/dt; d.lastY=e.clientY; d.t=e.timeStamp;
    const h=Math.max(peek,Math.min(heightOf("full"),d.h-dy)); setHeight(h); setDragH(h);
  }
  function onPointerUp(e:ReactPointerEvent<HTMLDivElement>){
    const d=drag.current; drag.current=null; if(!d||d.id!==e.pointerId||!onSnapChange) return;
    if(!d.active){ setDragH(null); return; }
    // Project the release with the finger speed, then go to the closest height.
    const projected=(d.h-(e.clientY-d.y))-d.v*180;
    const next=SNAPS.reduce((best,s)=>Math.abs(heightOf(s)-projected)<Math.abs(heightOf(best)-projected)?s:best,snap as Snap);
    setDragH(null); setSettleKey(k=>k+1); onSnapChange(next);
    // A drag must not also count as a tap on whatever is under the finger.
    const stop=(ev:Event)=>{ev.stopPropagation();ev.preventDefault();};
    window.addEventListener("click",stop,{capture:true,once:true}); setTimeout(()=>window.removeEventListener("click",stop,{capture:true}),300);
  }
  function cycle(){ onSnapChange?.(snap==="peek"?"half":snap==="half"?"full":"half"); }

  return <section ref={sheet} aria-label={label} data-snap={snap} data-placement={placement} data-dragging={dragH!==null||undefined}
    className={cn("sheet bg-fundo text-foreground flex flex-col overflow-hidden",className)}
    style={{...style,touchAction:snap==="peek"?"none":"auto"}}
    onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={()=>{drag.current=null;setDragH(null);}} {...props}>
    <div ref={top} className={cn("shrink-0 px-4 pt-2 touch-none select-none",headerGap==="tight"?"pb-1":"pb-3")}>
      {/* (09/12) Topo mais curto: alça com 24px de altura (alvo mínimo de toque) e 4px até o conteúdo. */}
      <div className="mb-1 flex justify-center">{onSnapChange?<Button variant="secondary" aria-label="Alterar altura do painel" title="Alterar altura do painel" onClick={cycle} onKeyDown={event=>{if(event.key==="ArrowUp"||event.key==="ArrowDown"){event.preventDefault();onSnapChange(SNAPS[Math.max(0,Math.min(2,SNAPS.indexOf(snap)+(event.key==="ArrowUp"?1:-1)))]);}}} className="h-6! w-16 rounded-input border-0 bg-transparent px-0 hover:bg-transparent"><span className="sheet-handle rounded-pill bg-handle"/></Button>:<span aria-hidden="true" className="sheet-handle rounded-pill bg-handle"/>}</div>
      {header??<header className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-sans text-title leading-body font-semibold">{label}</h2><span className="font-sans text-subtitle leading-subtitle text-muted-foreground">{sortLabel}</span></header>}
    </div>
    <div ref={body} className={cn("sheet-body min-h-0 flex-1 px-4",snap!=="peek"&&dragH===null?"overflow-y-auto overscroll-contain":"overflow-hidden")}>
      <div className="flex flex-col gap-3 pb-[calc(24px+env(safe-area-inset-bottom))] [&>*]:shrink-0">{children}</div>
    </div>
  </section>;
});
