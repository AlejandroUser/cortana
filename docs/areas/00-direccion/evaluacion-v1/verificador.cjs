function checkWords(text,checks={}){
 if(typeof text!=='string')throw Error('Respuesta de texto requerida');
 const count=text.trim()?text.trim().split(/\s+/u).length:0;
 if(checks.wordsMin===undefined&&checks.wordsMax===undefined)return {status:'not_applicable',count};
 const {wordsMin:min,wordsMax:max}=checks;
 if(!Number.isInteger(min)||!Number.isInteger(max)||min<1||max<min||max>2000)throw Error('Rango de palabras inválido');
 return {status:count<min?'too_short':count>max?'too_long':'passed',count,min,max};
}
module.exports={checkWords};
