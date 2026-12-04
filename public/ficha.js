// Campos de la ficha oficial del ejercicio 11, compartidos por la pantalla y la validación.
export const ficha = [
 ['imei','IMEI','identificador'],
 ['pulgadas','Pantalla (pulgadas)','decimal',1,30],
 ['megapixeles','Cámara principal (MP)','decimal',0,2000],
 ['ram','RAM (GB)','decimal',0.25,128],
 ['almacenamiento_secundario','Almacenamiento secundario (GB)','numero',0,32768],
 ['sistema_operativo','Sistema operativo','texto'],
 ['operador','Operador (o Libre)','texto'],
 ['tecnologia_banda','Tecnología de banda','texto'],
 ['camaras','Cantidad de cámaras','numero',0,20],
 ['marca_cpu','Marca del procesador','texto'],
 ['velocidad_cpu','Velocidad del procesador (GHz)','decimal',0.1,15],
 ['wifi','Wi-Fi','booleano'], ['bluetooth','Bluetooth','booleano'],
 ['nfc','NFC','booleano'], ['huella','Lector de huella','booleano'],
 ['ir','Infrarrojo (IR)','booleano'], ['resiste_agua','Resistencia al agua','booleano'],
 ['cantidad_sim','Cantidad de SIM','numero',0,8]
];
