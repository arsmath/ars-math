/* Разбивка прежних решений на читаемые блоки без изменений формул.
   Формулы защищены до разделения текста: точки, запятые и а/б внутри TeX не трогаем. */
function examSolution(t){
 const src=String(t.sol||'');if(src.includes('class="exam-part"'))return src;
 const math=[];
 let text=src.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)/g,s=>'\uE000'+(math.push(s)-1)+'\uE001');
 text=text.replace(/<br\s*\/?>/gi,'\n\n').replace(/(^|\s)([абв])\)\s*/g,'\n\n$2) ');
 const restore=s=>s.replace(/\uE000(\d+)\uE001/g,(_,i)=>math[+i]);
 const blocks=text.split(/\n\s*\n|(?<=[.!?])\s+(?=[А-ЯЁ\uE000])/u).map(s=>s.trim()).filter(Boolean);
 let html='',part=false;
 for(let block of blocks){
  const label=/^([абв])\)\s*/.exec(block);
  if(label){if(part)html+='</section>';part=true;html+='<section class="exam-part"><h4>Пункт '+label[1]+')</h4>';block=block.slice(label[0].length)}
  const only=/^\uE000(\d+)\uE001[.;]?$/.exec(block);
  if(only&&/^\$[^$]*\$$/.test(math[+only[1]]))html+='<div class="exam-equation">\\['+math[+only[1]].slice(1,-1)+'\\]</div>';
  else if(block)html+='<p class="exam-paragraph">'+restore(block)+'</p>';
 }
 if(part)html+='</section>';
 return html;
}
