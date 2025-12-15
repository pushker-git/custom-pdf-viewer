const contentDisposition = require('content-disposition');

const header1 = contentDisposition(`
    '😆testing event😆😒📚-attendants'.slice(0,20)-${new Date().toUTCString()}`);

console.log(header1);