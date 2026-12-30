module.exports = {
 'xh:mica': { prep: '', run: "(async () => { state.belongings.push({ name: 'a chunk of mica that sparkles', category: 'material' }); state.unstoredItems = ['a chunk of mica that sparkles']; return putAwayItems(); })()" },
 'xh:second printer': { prep: '', run: "(async () => { setCarriedObject(buildItemModel3D('A 3D printer', { label: false })); await keloHandoffSettled(); state.unstoredItems = []; return handsLeftGo(); })()" }
};
