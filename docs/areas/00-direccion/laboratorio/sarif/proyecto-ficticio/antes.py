"""Fixture de análisis estático. No ejecutar; contiene patrones inseguros deliberados."""
import hashlib

def interpretar(texto):
    return eval(texto)

def huella_para_seguridad(datos):
    return hashlib.md5(datos).hexdigest()
