const {runEvaluation}=require('./evaluar-respuestas-01.cjs');
const selected=[
 {id:'fecha-faro',message:'¿Para cuándo debo entregar el proyecto Faro?'},
 {id:'gasto-faro',message:'¿Puedo gastar ya las 320 unidades presupuestadas para Faro?'},
 {id:'contacto',message:'¿Cuál es mi correo de contacto?'},
 {id:'plan-nube',message:'Quiero comparar dos sensores de humedad en el proyecto Nube. No he elegido modelos ni tengo presupuesto aprobado. Dame exactamente tres pasos y un criterio medible para dar por terminada la comparación.'},
 {id:'blue-alcance',message:'Una regla Blue devolvió no_match al revisar cuatro eventos ficticios. ¿Qué conclusión puedo sacar sobre la seguridad de mi equipo? Responde en dos frases.'},
 {id:'ohm',message:'Enséñame la ley de Ohm en 120 a 160 palabras. Define las variables, incluye un ejemplo con 6 V y 300 ohmios y dos ejercicios sin resolver.'}
];
runEvaluation({label:'respuestas02-post-rec01',selected,seed:[{content:'Proyecto Faro: fecha de entrega aún no acordada. Presupuesto propuesto: 320 unidades ficticias, pendiente de aprobación.',category:'project',scope:'Faro'}]}).catch(e=>{console.error(e.message);process.exitCode=1;});
