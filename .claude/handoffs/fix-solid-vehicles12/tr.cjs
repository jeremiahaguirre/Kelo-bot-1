const x=require('./extra.cjs'); const src=x.dirt.play.toString().replace(".slice(-22)",".slice(-34)");
const d=(at,ex)=>({...x.dirt,play:{toString:()=>src},arg:{at,ex},game:900});
module.exports={ta:d([60,-30],[72,-35]),tb:d([60,-44],[72,-53]),tc:d([68,-32],[72,-53])};
