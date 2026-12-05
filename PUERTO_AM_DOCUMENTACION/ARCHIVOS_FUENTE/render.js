// usage: node render.js in.html out.pdf "Doc title"
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {execFileSync}=require('child_process');
(async()=>{const [inp,out,title='Documento']=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+path.resolve(inp));await p.evaluate(()=>document.fonts.ready);
const t=fs.readFileSync(__dirname+'/header_footer.html','utf8').split('<!-- footerTemplate (replace DOC_TITLE) -->');
const base={format:'A4',printBackground:true,preferCSSPageSize:true};
await p.pdf({...base,path:out+'.cover.pdf',pageRanges:'1'});
await p.pdf({...base,path:out+'.body.pdf',pageRanges:'2-',displayHeaderFooter:true,
 headerTemplate:t[0].replace(/<!--.*?-->/,''),footerTemplate:t[1].replace('DOC_TITLE',title)});
await b.close();execFileSync('pdfunite',[out+'.cover.pdf',out+'.body.pdf',out]);
fs.unlinkSync(out+'.cover.pdf');fs.unlinkSync(out+'.body.pdf');})();
