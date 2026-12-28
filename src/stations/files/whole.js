// As later.js, but all places are there from the start: by the name of the file what it exports.
export default import.meta.env ? import.meta.glob(['../*.js', '!../index.js', '!../parts.js', '!../boards.js', '!../hall.js'], { eager: true, import: 'default' }) : {};
