// (behind lib of flight.js: sed '/^\/\/ A flight from/,$d' flight.js) a save loaded (play-check --save): where he and the machine are, whose it is; then a flight, or (not his) asked for in the chat
await ensureLaLoaded(); await wait(3000); const p0=keloGroup.position; N('NOTE loaded at', p0.x.toFixed(1),p0.y.toFixed(2),p0.z.toFixed(1),'| in LA',JSON.stringify(chatLaAway()), '| owned',penthouseOwned(),'| wallet',keloWalletAmount(),'| trust',state.trust,'| flights',laState().heliFlights||0,JSON.stringify(laState().heliSeen||[]),'| card',state.moodTitle);
await ensureLaLoaded(); await laKitsReady(); await enter(false); const H=laWorld.heli; N('NOTE heli', H.at.x.toFixed(2),H.at.y.toFixed(2),H.at.z.toFixed(2),'home',H.home.x.toFixed(2),H.home.y.toFixed(2),H.home.z.toFixed(2),'flying',H.flying,'rpm',H.rpm,'door',H.door,'gear',H.gear,'tied',H.tied,'busy',H.busy,'| can',laHeliCan(laWorld),'| owned',laPenthouseOwned());
await near('penthouse'); laLifeNow.at='penthouse';
if (penthouseOwned())
{const q=laHeliLocal(H,[LA_HELI.way[0][0],0,-5.4]);Object.assign(indoorTrip.pos,{x:q.x+LA_ORIGIN.x,y:q.y,z:q.z});await wait(1500);const n=laState().heliFlights||0;const r=await laHeliFlight(laWorld,'downtown');const p=laHere();N('NOTE flown',r,(laState().heliFlights||0)-n,'he',p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),'heli',H.at.x.toFixed(2),H.at.y.toFixed(2),H.at.z.toFixed(2),'rpm',H.rpm,'door',H.door.toFixed(2),'tied',H.tied,'wallet',keloWalletAmount(),'owned',penthouseOwned());window.__over=true;return 'done';}
else {
await say('take your helicopter up over downtown'); await wait(8000); N('NOTE after asking','aboard',H.aboard,'flying',H.flying,'heli?',Boolean(laTrip.heli),'card',state.moodTitle);window.__over=true;return 'done';
}
