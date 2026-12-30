const R=JSON.parse(require('fs').readFileSync(process.argv[2])),n=+(process.argv[3]||60);
R.slow.slice(0,n).forEach(s=>console.log(s.t,s.ms.toFixed(0),'own',s.own.toFixed(0),'gc',s.gc,'gl',s.gl,'|',s.who&&String(s.who).slice(0,20),'|',s.top.slice(0,8).join(', '),'||',(s.self||[]).slice(0,4).map(x=>Array.isArray(x)?x[0]+' '+(+x[1]).toFixed(0):x).join(', ')))
