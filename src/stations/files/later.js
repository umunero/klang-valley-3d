// Every place gets a file of its own in the built game, loaded when it is needed, see ../../transit/late.js. By the name of
// the file a function that loads it. The version for claude.ai takes whole.js instead, see vite.config.js. The tests run
// without Vite: they have no list and add their files with know().
export default import.meta.env ? import.meta.glob(['../*.js', '!../index.js', '!../parts.js', '!../boards.js', '!../hall.js'], { import: 'default' }) : {};
