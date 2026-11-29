const subjects = [
  {
    id: 'software', name: 'Software para Sistemas Ciber-Físicos', topic: 'Decisiones en el umbral de un sensor',
    tool: {label: 'Python Tutor', url: 'https://pythontutor.com/visualize.html'},
    exercises: [
      ['Un indicador usa la regla encendido = temperatura >= 30. Predice su estado para 29, 30 y 31 °C. Explica el caso de 30 °C.', 'Comprueba si la igualdad está incluida.', '29 °C: apagado. 30 y 31 °C: encendido. El operador >= incluye la igualdad.'],
      ['Una alarma usa presion < 12. Predice su estado para 11, 12 y 13 kPa. ¿Qué cambiarías para que avise también a 12?', 'Compara < con <= en el valor límite.', '11 kPa activa la alarma. 12 y 13 kPa la dejan apagada. Con <= también se activaría a 12.'],
      ['Un ventilador arranca si humedad > 70 y puerta_cerrada. Predice los estados para (70, sí), (71, no) y (71, sí).', 'Una conjunción exige que ambas condiciones sean verdaderas.', 'Apagado, apagado, encendido. Igualar 70 no supera el umbral y una puerta abierta impide el arranque.']
    ]
  },
  {
    id: 'electromagnetismo', name: 'Electricidad y Magnetismo y Laboratorio', topic: 'Superposición de campos eléctricos', tool: null,
    exercises: [
      ['Dos cargas puntuales +q están a igual distancia del punto medio. Indica el campo neto allí. Invierte el signo de la carga derecha y predice su nueva dirección.', 'Dibuja por separado el campo de cada carga en el mismo punto.', 'Al principio los campos tienen igual magnitud y sentidos opuestos: se cancelan. Con −q a la derecha ambos apuntan hacia la derecha y se suman.'],
      ['Una carga −q está a la izquierda y +q a la derecha. En el punto medio, ¿hacia dónde apunta el campo neto? ¿Y la fuerza sobre un electrón allí?', 'El campo sale de la positiva y entra en la negativa. La fuerza es qE.', 'Los dos campos apuntan a la izquierda. La fuerza sobre la carga negativa del electrón apunta a la derecha.'],
      ['Coloca +2q a la izquierda y +q a la derecha a igual distancia del punto medio. Compara los dos campos allí e indica la dirección del neto.', 'A igual distancia el módulo del campo es proporcional al valor absoluto de la carga.', 'El campo de +2q apunta a la derecha y duplica el campo hacia la izquierda de +q. El neto apunta a la derecha.']
    ]
  },
  {
    id: 'circuitos', name: 'Circuitos I y Laboratorio', topic: 'Corriente y caída de tensión en serie',
    tool: {label: 'Simulador PhET de circuitos', url: 'https://phet.colorado.edu/en/simulations/circuit-construction-kit-dc'},
    exercises: [
      ['Una fuente ideal de 6 V alimenta dos resistencias de 1 kΩ en serie. Calcula la corriente y ambas caídas. Comprueba la suma.', 'Suma las resistencias y usa I = V/R total.', 'La resistencia total es 2 kΩ, la corriente es 3 mA y caen 3 V en cada resistencia. La suma es 6 V.'],
      ['Una fuente ideal de 6 V alimenta 1 kΩ y 2 kΩ en serie. Predice la corriente y la tensión en cada resistencia.', 'La misma corriente cruza ambas resistencias y cada caída es I por R.', 'R total = 3 kΩ. I = 2 mA. Caen 2 V en 1 kΩ y 4 V en 2 kΩ. Juntas dan 6 V.'],
      ['Una fuente ideal de 12 V alimenta 3 kΩ y 1 kΩ en serie. ¿Cuál tiene la caída mayor, cuánto vale y qué corriente circula?', 'Compara resistencias antes de dividir la tensión.', 'I = 12 V / 4 kΩ = 3 mA. La resistencia de 3 kΩ tiene la mayor caída, 9 V; la de 1 kΩ tiene 3 V.']
    ]
  },
  {
    id: 'ingles', name: 'Inglés I', topic: 'Explicar la función de un dispositivo', tool: null,
    exercises: [
      ['Escribe en inglés dos frases sobre un sensor de temperatura. Indica qué mide y una aplicación. Puedes ensayarlas primero en voz alta.', 'Empieza con “It measures…” y usa otro verbo para el uso.', 'Ejemplo válido: “It measures temperature. We use it to control a fan.” Revisa que ambas ideas sean comprensibles y que “it” lleve verbo en tercera persona.'],
      ['Explica en dos frases en inglés qué mide un sensor de distancia y cómo lo usaría un robot.', 'Prueba “The sensor measures…” y “The robot uses it to…”.', 'Una posibilidad: “The sensor measures distance. The robot uses it to avoid obstacles.” Acepta otra respuesta con significado equivalente y verbos bien empleados.'],
      ['Un compañero pregunta “What does a light sensor do?” Contesta en inglés y añade un ejemplo de uso.', 'Distingue lo que mide de la acción del sistema que lo utiliza.', 'Por ejemplo: “It measures light intensity. A lamp uses it to turn on when it is dark.” Comprueba que explicaste la medida y una aplicación.']
    ]
  },
  {
    id: 'ecuaciones', name: 'Ecuaciones Diferenciales', topic: 'Elegir un método y verificar la solución', tool: null,
    exercises: [
      ['Para y′ = xy con y(0)=2, elige un método, encuentra y y comprueba la condición inicial.', 'Separa las variables. La derivada de x²/2 es x.', 'Por separación, y = 2 exp(x²/2). Al derivar se obtiene xy; en x = 0 vale 2. También es válida la resolución como ecuación lineal.'],
      ['Para y′ + y = x con y(0)=0, elige un método, encuentra y y verifica por sustitución.', 'El factor integrante es exp(x); también puedes buscar una solución particular lineal.', 'y = x − 1 + exp(−x). Su derivada es 1 − exp(−x), así que y′ + y = x y y(0)=0.'],
      ['Para y′ = −2y con y(0)=3, predice si al principio crece o decrece y comprueba una solución.', 'Busca una exponencial cuya derivada sea −2 veces la función.', 'y = 3 exp(−2x), con y′ = −6 exp(−2x). Cumple la condición inicial y su pendiente en 0 es −6, así que decrece.']
    ]
  },
  {
    id: 'calculo', name: 'Cálculo en Varias Variables', topic: 'Dirección de crecimiento y gradiente',
    tool: {label: 'GeoGebra 3D', url: 'https://www.geogebra.org/3d'},
    exercises: [
      ['Para z=x²+2y², calcula el gradiente en (1,1). Da un vector unitario en la dirección de máximo crecimiento.', 'Deriva respecto a cada variable y normaliza el vector.', 'Gradiente (2,4). Una dirección unitaria de máximo crecimiento es (1,2)/√5.'],
      ['Para z=x²+2y², calcula el gradiente en (−1,1) y la máxima derivada direccional para un vector unitario.', 'La máxima derivada direccional es la norma del gradiente.', 'Gradiente (−2,4). La máxima derivada direccional vale √20 = 2√5.'],
      ['Para z=3x²+y² en (1,−1), compara la derivada direccional al avanzar en el eje x positivo o en el eje y positivo.', 'Haz el producto escalar del gradiente con (1,0) y (0,1).', 'Gradiente (6,−2). Las derivadas son 6 y −2 respectivamente: en el sentido positivo de x aumenta y en el de y disminuye.']
    ]
  }
];
module.exports = {subjects};
