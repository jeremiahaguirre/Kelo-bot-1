qs0|start|0|7|3000|quarry|quarry:shift|await (async () => { state.isPracticing = true; try { return await quarryShift(); } finally { state.isPracticing = false; } })()|
qs1|start|1|7|3000|quarry|quarry:shift|await (async () => { state.isPracticing = true; try { return await quarryShift(); } finally { state.isPracticing = false; } })()|
qf0|start|0|7|6000||quarry:from the start|await plan(() => quarryStartGoal('test'), quarryRunPlan)|
qf1|start|1|7|6000||quarry:from the start|await plan(() => quarryStartGoal('test'), quarryRunPlan)|
