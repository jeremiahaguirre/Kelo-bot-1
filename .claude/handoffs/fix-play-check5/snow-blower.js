for (const n of ['A battery snow blower','A snow shovel','A pair of leather work gloves']) if (!ownedItemNames().includes(n)) state.belongings.push({ name: n, category: 'tool', at: Date.now() });
put(4, -9); await wait(1500); return clearTheSnow();
