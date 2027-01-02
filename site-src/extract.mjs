import fs from 'node:fs';
import {load} from 'cheerio';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {Globe,ArrowUpRight,ArrowRight,Play,X,RotateCcw,Rotate3D,Layers3,Maximize,Copy,Workflow,PanelTop,Box,Menu,ChevronDown,Check,Compass,Code2,Film,FileText,ArrowDown} from 'lucide-react';
const $=load(fs.readFileSync(new URL('./content.html',import.meta.url),'utf8'));
const el=q=>{const x=$(q);if(x.length!==1)throw Error('Expected 1 '+q+', found '+x.length);return $.html(x.get(0))};
const inner=q=>$(q).html();
const symbols={globe:Globe,ne:ArrowUpRight,arrow:ArrowRight,play:Play,cross:X,turn:RotateCcw,rotate:Rotate3D,stack:Layers3,expand:Maximize,'copy-icon':Copy,workflow:Workflow,browser:PanelTop,cube:Box,'menu-icon':Menu,'chevron-down':ChevronDown,check:Check,compass:Compass,code:Code2,film:Film,'file-text':FileText,'arrow-down':ArrowDown};
const brand=el('symbol#logo');
const defs='<svg class="defs" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+brand+
 Object.entries(symbols).map(([id,I])=>'<symbol id="'+id+'" viewBox="0 0 24 24">'+renderToStaticMarkup(React.createElement(I)).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')+'</symbol>').join('')+'</svg>';
const raw={
 head:inner('head'),
 defs,
 record:el('.studio-record'),
 sonic:el('.sonic-strip'),
 tabs:$('.picker button').map((_,e)=>$.html(e)).get(),
 panels:$('.solutions .solution').map((_,e)=>$.html(e)).get(),
 flagship:el('article.daybreak'),
 work:$('.work-trio article').map((_,e)=>$.html(e)).get(),
 exhibit:el('.orbit-exhibit'),
 products:$('#products .product').map((_,e)=>$.html(e)).get(),
 charter:el('.studio-charter'),
 process:el('#process'),
 contact:el('.contact-grid'),
 footer:el('footer'),
 dialogs: $('body > dialog').map((_,e)=>$.html(e)).get().join(''),
};
if(raw.tabs.length!==3||raw.panels.length!==3||raw.work.length!==3||raw.products.length!==2)throw Error('Unexpected original portfolio shape');
fs.writeFileSync(new URL('./content.generated.json',import.meta.url),JSON.stringify(raw,null,2));