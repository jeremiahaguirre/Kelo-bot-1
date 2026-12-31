(()=>{ if(window.__hooked) return 1; window.__hooked=1; window.__skip=null; const rb=renderer.renderBufferDirect;
 const nm=o=>{ if(o.__nm) return o.__nm; let n=o.name,p=o; while(p.parent&&p.parent.name!=='la-world'&&p.parent.parent){p=p.parent; if(p.name) n=p.name+'>'+n;} return o.__nm=(n||'?'); };
 window.__nm=nm;
 renderer.renderBufferDirect=function(cam,sc,geo,mat,o,gr){ if(window.__skip){ const n=(cam===camera?'':/Depth|Distance/.test(mat.type)?'S:':'X:')+nm(o)+'#'+(mat.name||mat.type)+(mat.transparent?'~t':''); if(window.__skip(n,o,mat)) return; } return rb.apply(this,arguments); }; return 2; })()
