import React,{useEffect} from 'react';
import AnimatedContent from './react-bits/AnimatedContent.jsx';
import FadeContent from './react-bits/FadeContent.jsx';
import SpotlightCard from './react-bits/SpotlightCard.jsx';
import raw from './content.generated.json';
/* Application-specific adaptations of Foundry (tailthemes, MIT):
   Container, SectionHeading, Hero colophon rail, capabilities grid, SelectedWork
   case ledger, Manifesto composition, SiteHeader/CTA. All copy/assets are Unflesh,
   and no Foundry sample customer, metrics, team or placeholder material is used.
   Actual React Bits free components implement the motion primitives. */
const T=({en,zh,as:Tag='span',...rest})=><Tag data-zh={zh} {...rest}>{en}</Tag>;
const Icon=({name,className='',...rest})=><svg className={className} aria-hidden="true" {...rest}><use href={'#'+name}/></svg>;
const Raw=({html,as:Tag='div',className='',...rest})=><Tag className={className} {...rest} dangerouslySetInnerHTML={{__html:html}}/>;
const Container=({as:Tag='div',width='wide',className='',children,...props})=><Tag className={['foundry-container','container-'+width,className].filter(Boolean).join(' ')} {...props}>{children}</Tag>;
const Eyebrow=({en,zh})=><p className="foundry-eyebrow"><span className="eyebrow-line" aria-hidden="true"/><T en={en} zh={zh}/></p>;
function SectionHeading({index,en,zh,description,descriptionZh,action}){
 return <AnimatedContent className="foundry-section-heading" distance={18} duration={.55} initialOpacity={.82} ease="power2.out" style={{visibility:'visible'}}><div><Eyebrow en={index} zh={index}/><T as="h2" en={en} zh={zh}/></div><div className="foundry-heading-aside">{description&&<T as="p" en={description} zh={descriptionZh}/>}
 {action}</div></AnimatedContent>;
}
const StudioButton=({href,en,zh,secondary=false,icon='ne',className='',...rest})=><a href={href} className={`foundry-btn ${secondary?'foundry-secondary':'foundry-primary'} ${className}`} {...rest}><T en={en} zh={zh}/>{icon&&<Icon name={icon}/>}</a>;
const Spotlight=({className='',children})=><SpotlightCard className={`rb-card ${className}`} spotlightColor="#85b6ff" intensity={.09} borderGlow={.25} grain={.04} spotlightSize={290} proximity={34} style={{'--spotlight-card-surface':'#101827','--spotlight-card-border':'#304059','--spotlight-card-shadow':'none'}}>{children}</SpotlightCard>;
const nav=[['#services','Solutions','解决方案'],['#work','Work','作品'],['#products','Products','产品'],['#about','Studio','工作室']];
function SiteHeader(){return <header className="foundry-header"><Container className="mast"><a href="#top" className="brand"><Icon name="logo"/><span>Unflesh Studio</span></a><nav id="menu" aria-label="Main" data-aria-zh="主导航">{nav.map(([href,en,zh])=><T key={href} as="a" href={href} en={en} zh={zh}/>)}<T as="a" className="mobile-link" href="#contact" en="Get a quote" zh="项目询价"/></nav><div className="actions"><button id="lang" type="button" aria-label="切换中文"><Icon name="globe"/><span>中文</span></button><a href="#contact" className="foundry-btn foundry-primary nav-cta"><T en="Get a quote" zh="项目询价"/><Icon name="ne"/></a><button id="toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Menu" data-aria-zh="菜单"><Icon name="menu-icon" className="menu-open"/><Icon name="cross" className="menu-close"/></button></div></Container></header>}
function Hero(){return <section className="foundry-hero" aria-labelledby="intro-title"><div className="foundry-hero-stage"><figure className="foundry-hero-media" aria-labelledby="feature-title">
  <img src="flight/daybreak.webp" width="1600" height="1000" alt="UF–01 Daybreak, an original concept spaceplane over Earth" fetchPriority="high" decoding="async"/>
 </figure>
 <Container className="foundry-hero-inner"><AnimatedContent trigger="mount" duration={.72} distance={22} initialOpacity={.88} ease="power2.out" className="foundry-hero-title" style={{visibility:'visible'}}>
   <Eyebrow en="Independent design & technology studio" zh="独立设计与技术工作室"/>
   <h1 id="intro-title"><T en="Explore further." zh="探索更远。"/><br/><T en="Build with purpose." zh="创造有用之物。"/></h1>
 </AnimatedContent><FadeContent trigger="mount" delay={.1} duration={.65} initialOpacity={.85} style={{visibility:'visible'}} className="foundry-hero-deck">
  <T as="p" en="Product websites, interactive 3D and practical automation. We make complex products easier to understand and the next step easier to take." zh="产品网站、交互式 3D 与实用自动化。让复杂产品更易理解，让企业的下一步更明确。"/>
  <div className="hero-cta"><StudioButton href="#contact" en="Start a project" zh="聊聊项目"/><StudioButton href="#services" secondary className="hero-demo" icon="arrow-down" en="Explore services" zh="探索我们的服务"/><button className="reel" type="button" data-view="reel"><span className="disc"><Icon name="play"/></span><T en="Showreel" zh="工作室短片"/><time>00:20</time></button></div>
 </FadeContent><div className="foundry-hero-caption"><div><Eyebrow en="Flagship study / Independent concept" zh="旗舰概念作品 / 自主设计"/><T as="h2" id="feature-title" en="UF–01 Daybreak" zh="UF–01 破晓号"/></div><a className="feature-link" href="flight/" data-flight-link><T className="fly-text" en="Enter the study" zh="进入交互作品"/><Icon name="ne"/></a></div>
 </Container></div>
 <Container><Raw html={raw.record} className="foundry-colophon"/></Container></section>}
function Services(){return <section id="services" className="foundry-section foundry-services" aria-label="Solutions" data-aria-zh="解决方案"><Container>
 <SectionHeading index="01 / Solutions" en="Three disciplines. One direction." zh="三项能力，一个目标。" description="Select a practice and try the actual prototype. Every pilot is scoped to a result we can review together." descriptionZh="选择服务方向，亲自体验原型。每个试点都从能够共同验证的成果开始。"/>
 <div className="picker foundry-capability-grid" role="tablist" aria-label="Solutions" data-aria-zh="选择解决方案">{raw.tabs.map((html,i)=><Spotlight key={i} className="capability-card"><span className="capability-index" aria-hidden="true">0{i+1}</span><Raw html={html} className="capability-control"/></Spotlight>)}</div>
 <div className="solutions foundry-solutions"><div className="foundry-demo-wrap"><FadeContent initialOpacity={.9} duration={.4} style={{visibility:'visible'}}><Raw html={raw.sonic}/></FadeContent>{raw.panels.map((x,i)=><Raw key={i} html={x} className="panel-host"/>)}</div></div>
 </Container></section>}
function Work(){return <section id="work" className="gallery foundry-section foundry-work"><Container>
 <SectionHeading index="02 / Work archive" en="Ideas made visible." zh="让构想成为可见之物。" description="Four original studies in interaction, industrial design and film. Explore the actual work, not a promise." descriptionZh="四项独立交互、工业设计与影像作品，直接体验真实作品。"/>
 <div className="foundry-flagship"><FadeContent initialOpacity={.85} duration={.65} style={{visibility:'visible'}}><Raw html={raw.flagship}/></FadeContent></div>
 <div className="work-pair work-trio foundry-case-ledger">{raw.work.map((html,i)=><Spotlight key={i} className="foundry-case-row"><span className="case-plate-number" aria-hidden="true">0{i+2}</span><Raw className="case-fragment" html={html}/></Spotlight>)}</div>
 <Raw html={raw.exhibit} className="foundry-exhibit-host"/>
 </Container></section>}
function Products(){return <section id="products" className="foundry-section rows"><Container>
 <SectionHeading index="03 / Products" en="Built, not just designed." zh="不仅设计，也实际构建。" description="One live product and one interactive prototype. Try the software or explore our delivery workflow." descriptionZh="一个上线产品与一个交互原型，体验实际软件和交付流程。"/>
 <div className="foundry-product-grid">{raw.products.map((html,i)=><Spotlight key={i} className="foundry-product-card"><Raw html={html}/></Spotlight>)}</div>
 </Container></section>}
function About(){return <section id="about" className="foundry-section foundry-about"><Container>
 <AnimatedContent distance={16} duration={.55} initialOpacity={.88} style={{visibility:'visible'}}><Raw html={raw.charter} className="charter-host"/></AnimatedContent>
 <Raw html={raw.process} className="process-host"/>
 </Container></section>}
function Contact(){return <section id="contact" className="foundry-section foundry-contact"><Container>
 <Spotlight className="foundry-contact-desk"><Raw html={raw.contact}/></Spotlight>
 <Raw html={raw.footer}/>
 </Container></section>}
function useLegacy(){
 useEffect(()=>{
  const load=(path)=>new Promise((resolve,reject)=>{const e=document.createElement('script');e.src=path;e.onload=resolve;e.onerror=reject;document.body.append(e)});
  let active=true;(async()=>{try{await load('script.js?v=react-shell1');await load('studio.js?v=react-shell1');if(active)document.documentElement.dataset.shellReady='true'}catch(e){console.error('Studio interactive setup failed',e)}})();
  return()=>{active=false};
 },[]);
}
export default function Studio(){useLegacy();return <>
 <Raw html={raw.defs} className="definition-host"/>
 <T as="a" href="#services" className="skip" en="Skip to solutions" zh="跳至解决方案"/>
 <SiteHeader/><main><Hero/><Services/><Work/><Products/><About/><Contact/></main><Raw html={raw.dialogs} className="dialog-host"/>
 </>}