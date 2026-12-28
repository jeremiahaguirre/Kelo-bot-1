quarryRefresh(); __put(-215,-225); state.isPracticing=true; for(let i=0;i<260;i++)await C.go(33);
for(const [n,e,a] of [['drill',[-222,10,-215],[-178,2,-252]],['ramp',[-216,12,-262],[-214,2,-205]]]) for(const far of [0,1]){ if(quarryDrill.still){quarryDrill.still.visible=!far;quarryDrill.far.visible=!!far;} const K=quarryRampFar.now; if(K&&K.far){K.m.visible=!far;K.far.visible=!!far;} await shoot(n+(far?'far':'near'),e,a,n==='ramp'?38:16); }
for(const g of [quarryDrill.far,quarryRampFar.now.far])out.push(g.children.map(o=>o.material.name).join());
