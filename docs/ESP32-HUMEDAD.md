# ESP32 por USB · Humedad

Arduino Cloud Editor sirve para cargar el programa. El lector de Cortana usa el puerto USB-serie local. Windows detectó CP210x en COM3. Antes de abrir el lector, termina cualquier carga y cierra el Monitor Serie. Usa los mismos baudios del programa. Por defecto se usan 115200.

El programa debe enviar una línea JSON por muestra. Ejemplo de formato ficticio: `{"kind":"air","humidityPct":52.4}`. Usa air para humedad relativa del aire y soil para una escala de suelo calibrada. La cifra del ejemplo no es una lectura. El lector descarta registros inválidos y guarda la última muestra válida en .local/sensores.

Cortana inicia un lector USB al abrirse y al iniciar sesión en Windows. El lector busca puertos de CP210x, determinados CH34x y USB nativo de Espressif. Confirma la placa cuando recibe una muestra con el formato de Cortana. Si la desconectas o cambia de COM, vuelve a buscar sin reiniciar Cortana. La vista IoT se actualiza cada cinco segundos mientras está visible. Pasados 30 segundos sin datos nuevos la muestra se marca como antigua.

Para diagnosticar un puerto concreto puedes iniciar `./scripts/leer-humedad.ps1 -Puerto COM3 -Baudios 115200` después de cerrar el lector automático. Solo un lector puede usar el puerto. Cierra también el Monitor Serie de Arduino antes de volver a leer.

[Arduino Cloud Editor](https://docs.arduino.cc/arduino-cloud/guides/editor/) · [ESPHome](https://github.com/esphome/esphome)

El DHT11 conectado por COM3 entrega también temperatura en grados Celsius. Cortana asocia líneas consecutivas del sketch y muestra ambos datos en Hoy. Lectura real verificada el 20 de noviembre de 2026.
