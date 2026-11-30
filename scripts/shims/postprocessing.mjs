// Stand-in for the 'postprocessing' library, used only by scripts/vendor-three.mjs: N8AO's build defines
// N8AOPostPass on top of that library's Pass. The game uses N8AOPass (three's own EffectComposer), so
// N8AOPostPass is never made and this empty base class is all it needs to load.
class Pass {}
export { Pass };
