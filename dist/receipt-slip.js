import {icon} from './icons.js';
import {money,ceiling,total,balance} from './order.js';

const dateFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
const dated=time=>dateFormat.format(new Date(time));
const charge=(label,amount,strong=false)=>({label,value:money(amount),strong});

export function receiptDetails(order){
  if(order.stage!=='receipt')throw Error('Confirm payment to issue a receipt.');
  const original=order.original;
  const sections=[{title:'Original agreement',date:dated(original.at),rows:[
    charge('Visit charge',original.visit),charge('Labour',original.labour),
    charge('Parts up to',original.parts),charge('Original maximum',original.visit+original.labour+original.parts)
  ]}];
  for(const change of order.changes){
    sections.push({title:'Parts change · '+change.status,date:dated(change.decisionAt||change.at),
      note:change.reason,rows:[{label:'Proposed parts limit',value:money(change.from)+' to '+money(change.to)}]});
  }
  sections.push({title:'Final charges',rows:[
    charge('Approved parts limit',order.cap),charge('Approved maximum',ceiling(order)),
    charge('Visit charge',order.draft.visit),charge('Labour',order.draft.labour),charge('Actual parts',order.actual),
    charge('Final bill',total(order),true),charge((order.method||'Payment')+' received',order.paid),charge('Balance due',balance(order),true)
  ]});
  return {id:order.id,job:original.job,issued:dated(order.closed),sections};
}

const ink='#183c30',muted='#506251',paper='#fffdf1',edge='#c4c8a9';
const pageWidth=398,pageHeight=580,margin=32;
function rule(){
  return {canvas:[{type:'line',x1:0,x2:pageWidth-margin*2,y1:0,y2:0,lineWidth:.7,lineColor:edge,dash:{length:3,space:3}}]};
}
function background(){
  const left=13,right=pageWidth-left,bottom=pageHeight-16;
  const points=[{x:left,y:13},{x:right,y:13},{x:right,y:bottom}];
  const teeth=38,step=(right-left)/teeth;
  for(let i=0;i<teeth;i++)points.push({x:right-(i+.5)*step,y:bottom+4},{x:right-(i+1)*step,y:bottom});
  return {canvas:[{type:'polyline',points,closePath:true,color:paper,lineColor:edge,lineWidth:.6}]};
}
const rowLayout={vLineWidth:()=>0,paddingLeft:()=>0,paddingRight:()=>0,paddingTop:()=>1,paddingBottom:()=>1};
function definition(slip){
  const content=[{text:slip.job,bold:true,fontSize:17,margin:[0,0,0,2]},
    {text:'Issued '+slip.issued,fontSize:9,color:muted,margin:[0,0,0,6]}];
  for(const section of slip.sections){
    const heading=[rule(),{text:section.title,bold:true,fontSize:11,margin:[0,5,0,1]}];
    if(section.date)heading.push({text:section.date,fontSize:8,color:muted,margin:[0,0,0,3]});
    const rows=section.rows.map(row=>[
      {text:row.label,color:row.strong?ink:muted,bold:row.strong,margin:[0,2,0,1]},
      {text:row.value,bold:true,alignment:'right',fontSize:row.strong?14:10,margin:[0,1,0,1]}
    ]);
    // Keep the section heading with its first row, including at a page break.
    const summaryLine=i=>Boolean(section.rows[i-1]?.strong);
    const layout={...rowLayout,hLineWidth:i=>summaryLine(i) ? 0.6 : 0,hLineColor:()=>edge,
      hLineStyle:()=>({dash:{length:3,space:3}})};
    const group=[{margin:[0,5,0,0],layout,table:{widths:['*','auto'],headerRows:1,keepWithHeaderRows:1,dontBreakRows:true,
      body:[[{stack:heading,colSpan:2},{}],...rows]}}];
    if(section.note)group.push({text:section.note,color:muted,fontSize:10,margin:[0,2,0,4]});
    content.push({stack:group,unbreakable:Boolean(section.note && section.note.length<=350)});
  }
  return {info:{title:'KaamParchi work slip '+slip.id,author:'KaamParchi'},pageSize:{width:pageWidth,height:pageHeight},
    pageMargins:[margin,72,margin,34],background,
    defaultStyle:{font:'Receipt',fontSize:10,color:ink,lineHeight:1.05},
    header:()=>({margin:[margin,22,margin,0],stack:[
      {columnGap:5,columns:[{width:17,margin:[0,3,0,0],svg:icon('receipt').replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#183c30" stroke-width="1.8" ' )},{text:'Work slip',bold:true,fontSize:18},{width:'auto',table:{body:[[{text:'Receipt',fillColor:'#f1e6be',bold:true,fontSize:9,margin:[4,1,4,1]}]]},layout:'noBorders'}]},
      {text:'KaamParchi   /   '+slip.id,color:muted,fontSize:9,margin:[0,0,0,5]},rule()]}),
    footer:(page,count)=>({text:count>1?page+' / '+count:'',alignment:'right',margin:[0,0,margin,0],fontSize:8,color:muted}),content};
}

let engine;
async function loadEngine(){
  await import('./vendor/pdfmake/pdfmake.min.js');
  const pdf=window.pdfMake;
  const fonts=await Promise.all(['Regular','Bold'].map(async name=>{
    const response=await fetch(new URL('./vendor/receipt-font/'+name+'.ttf',import.meta.url));
    if(!response.ok)throw Error('Receipt font unavailable.');
    const bytes=new Uint8Array(await response.arrayBuffer());
    return [name+'.ttf',{data:bytes,encoding:'binary'}];
  }));
  pdf.addVirtualFileSystem(Object.fromEntries(fonts));
  pdf.setFonts({Receipt:{normal:'Regular.ttf',bold:'Bold.ttf'}});
  return pdf;
}
export async function receiptFile(slip){
  engine??=loadEngine().catch(error=>{engine=null;throw error;});
  const pdf=await engine;
  const blob=await pdf.createPdf(definition(slip)).getBlob();
  return new File([blob],slip.id+'-receipt.pdf',{type:'application/pdf'});
}

