"""Variante corregida para comparar análisis estático; sin ejecución de datos."""
import hashlib
import json

def interpretar(texto):
    return json.loads(texto)

def huella_para_integridad(datos):
    return hashlib.sha256(datos).hexdigest()
