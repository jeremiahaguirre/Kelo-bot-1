const P=require('/home/user/Kelo-bot-1/scripts/solid-parts.cjs');console.log(JSON.stringify({...P[process.argv[2]].arg,...JSON.parse(process.argv[3]||'{}')}))
