// Runs one of the LA machine's proof modules (module.exports = async (page, shot)) in my browser kit
const { open } = require('../lib');
(async () => {
  const G = await open({ port: +(process.env.PORT || 8956) }); const { page, errors, shot } = G;
  await require(process.argv[2])(page, shot);
  console.log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
