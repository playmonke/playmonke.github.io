# Rebuilds ../index.html. Run "npm install" here once, then "bash build.sh".
npx esbuild main.js --bundle --minify --format=esm --charset=utf8 --outfile=/tmp/mb.js --log-level=warning && node -e "
const f=require('fs');const h=f.readFileSync('page.html','utf8'),j=f.readFileSync('/tmp/mb.js','utf8').replace(/<\/script/g,'<\\\\/script');f.writeFileSync('../index.html',h.replace('/*GAME*/',()=>j))"
