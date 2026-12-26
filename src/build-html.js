// Fills the turbine dots into index.html and writes the page to the site root.
import fs from 'fs';
const here=new URL('.',import.meta.url);
fs.writeFileSync(new URL('../index.html',here),fs.readFileSync(new URL('index.html',here),'utf8').replace('/*WT*/[]',fs.readFileSync(new URL('mapwt.json',here),'utf8')));
