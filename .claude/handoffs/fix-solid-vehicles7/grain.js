(async () => { const r = await farmHaulSale('wheat', 6, {}); const v = farmMachineOf('truck'); return JSON.stringify(r) + ' at ' + (v ? v.x.toFixed(1) + ',' + v.z.toFixed(1) : 'no truck'); })()
