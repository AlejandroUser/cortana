const detectionId=/^\{?([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\}?$/i;
const actionNames={1:'limpieza',2:'cuarentena',3:'eliminación',6:'permitido',9:'sin acción',10:'bloqueo'};
function threatTimeline(events){
 if(!Array.isArray(events))return null;
 const timeline=[];
 const records=new Set(),detections=new Map();
 for(const event of [...events].sort((a,b)=>a?.record-b?.record)){
  if(![1116,1117].includes(event?.event)||!Number.isSafeInteger(event.record)||event.record<1||
   typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||records.has(event.record))continue;
  records.add(event.record);
  const id=typeof event.detection==='string'?event.detection.match(detectionId)?.[1].toLowerCase():null;
  const row={source:'Microsoft Defender Antivirus',record:event.record,event:event.event,at:event.at};
  if(event.event===1116){
   if(id)detections.set(id,event.record);
   row.state='detección registrada';
  }else{
   row.state='acción registrada';
   row.action=Number.isInteger(event.action)?actionNames[event.action]??null:null;
   row.detectionRecord=id?detections.get(id)??null:null;
  }
  timeline.push(row);
 }
 return timeline.reverse();
}
module.exports={threatTimeline};
