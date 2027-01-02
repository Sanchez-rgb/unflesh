// Self-host beside index.html and load this script once per document.
(()=>{
  if(customElements.get('forma-s1'))return;
  const source=new URL('index.html',document.currentScript.src);
  class SpeakerViewer extends HTMLElement{
    connectedCallback(){
      if(this.frame)return;
      const root=this.shadowRoot || this.attachShadow({mode:'open'});
      const entry=new URL(source);
      const lang=this.lang==='zh'||this.lang==='zh-CN'?'zh':'en';
      entry.searchParams.set('embed','1');entry.searchParams.set('lang',lang);
      for(const k of ['finish','stand','qty']){
        const x=this.getAttribute(k);
        if(x!==null)entry.searchParams.set(k,x);
      }
      const style=document.createElement('style');
      style.textContent=':host{display:block;container-type:inline-size}iframe{display:block;border:0;width:100%;height:var(--forma-height,710px);background:#0b0e14;border-radius:var(--forma-radius,14px)}@container(max-width:815px){iframe{height:var(--forma-height,780px)}}';
      const f=this.frame=document.createElement('iframe');
      f.allow='clipboard-write';
      f.title=lang==='zh'?'Forma S1 桌面音箱选配器':'Forma S1 desktop speaker configurator';
      f.loading='lazy';f.src=entry.href;
      this.listener=ev=>{
        if(ev.source!==f.contentWindow||ev.origin!==entry.origin)return;
        const c=ev.data?.sonicConfig;
        if(!c||!['silver','graphite','champagne','blue'].includes(c.finish)||![0,1].includes(c.stand)||!Number.isInteger(c.qty)||c.qty<1||c.qty>24)return;
        this.selection=Object.freeze({finish:c.finish,stand:!!c.stand,qty:c.qty});
        this.dispatchEvent(new CustomEvent('forma-change',{bubbles:true,detail:this.selection}));
      };
      window.addEventListener('message',this.listener);
      root.replaceChildren(style,f);
    }
    disconnectedCallback(){
      window.removeEventListener('message',this.listener);
      this.shadowRoot.replaceChildren();this.frame=null;
    }
  }
  customElements.define('forma-s1',SpeakerViewer);
})();
