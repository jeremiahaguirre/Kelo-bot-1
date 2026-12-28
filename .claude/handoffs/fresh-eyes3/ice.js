// (for --do of views.cjs with --thick by day of the year: how thick it is, and that the sheet is there)
applyIceLook(); await wait(3000); return ['ice cm', iceThicknessCm(), iceSheet.visible, 'opacity', iceSheet.material.opacity.toFixed(2), 'still', lakeWaterMesh.visible];
