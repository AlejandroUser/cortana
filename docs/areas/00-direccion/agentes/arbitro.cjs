// Árbitro offline: puntúa adjudicaciones humanas, no decide si el modelo tiene razón.
function summarize(cases,judgments){
 if(!Array.isArray(cases)||!cases.length||!Array.isArray(judgments)||cases.length!==judgments.length)throw Error('Campaña incompleta.');
 const byId=new Map();
 for(const c of cases){if(typeof c.id!=='string'||byId.has(c.id)||typeof c.control!=='boolean'||!Array.isArray(c.expected)||c.control!==(c.expected.length===0))throw Error('Caso inválido.');byId.set(c.id,c);}
 const seen=new Set();let positives=0,detected=0,expected=0,found=0,controls=0,falseControls=0,unsupported=0,validReports=0;
 for(const j of judgments){
  const c=byId.get(j.id);
  if(!c||seen.has(j.id)||typeof j.validReport!=='boolean'||!Array.isArray(j.detectedIndices)||new Set(j.detectedIndices).size!==j.detectedIndices.length||j.detectedIndices.some(i=>!Number.isSafeInteger(i)||i<0||i>=c.expected.length)||!Number.isSafeInteger(j.unsupported)||j.unsupported<0||(!j.validReport&&(j.detectedIndices.length||j.unsupported)))throw Error('Adjudicación inválida.');
  seen.add(j.id);validReports+=Number(j.validReport);unsupported+=j.unsupported;expected+=c.expected.length;found+=j.detectedIndices.length;
  if(c.control){controls++;falseControls+=Number(j.unsupported>0);}else{positives++;detected+=Number(j.detectedIndices.length>0);}
 }
 return {cases:cases.length,validReports,positiveCases:positives,detectedPositiveCases:detected,expectedDefects:expected,detectedDefects:found,controlCases:controls,falsePositiveControls:falseControls,unsupportedFindings:unsupported,automaticPromotion:false};
}
module.exports={summarize};
