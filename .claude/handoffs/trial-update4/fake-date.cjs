const o=+process.env.OFF*3600e3,R=Date; globalThis.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+o)} static now(){return R.now()+o}};
