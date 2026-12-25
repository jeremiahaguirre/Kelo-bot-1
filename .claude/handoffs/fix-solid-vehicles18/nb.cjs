const {v5b}=require('./solid-parts-vehicles.cjs'); const LL='A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer';
const mk=(n,put)=>({...v5b,arg:{...v5b.arg,fleet:v5b.arg.fleet.concat(n===LL?[LL]:[]),put:v5b.arg.put.filter(p=>p[0]!==n),trips:[[n,[72,-100],[30,-12]]]}});
module.exports={nbd:mk('A dump truck'),nbl:mk(LL),nbp:mk('A pickup truck')};
