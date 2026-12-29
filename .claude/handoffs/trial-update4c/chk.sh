cd SCRATCH; node -e "
const m=require('./t4/$1.js');for(const k in m){try{new Function('return '+m[k].run);console.log(k,'ok')}catch(e){console.log(k,e.message)}}"
