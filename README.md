# Colonia a tu ritmo

Guía accesible para recorrer el Barrio Histórico de Colonia del Sacramento el 8 y 9 de diciembre de 2026. Diez paradas; sin cuentas.

## Desarrollo
- Node.js 22 recomendado.
- `npm install`
- `npm run dev`
- `npm run build`

## Vercel
Importar el repositorio, framework Vite, comando npm run build, salida dist. GPS y cámara requieren HTTPS (o localhost).

## MVP
Mapa Leaflet/OSM, GPS en primer plano, enlaces de navegación a pie, diez historias narradas por Web Speech API, alternativa de lectura, cámara y disparo experimental por GPS + brújula, progreso local y ayuda. Los puntos aproximados están marcados en el dataset. No hay reconocimiento visual del monumento: la orientación no prueba identidad. La reproducción automática puede estar bloqueada por el navegador; siempre existe control manual. No se guardan ni suben imágenes o posiciones de seguimiento. La posición del auto se guarda únicamente en localStorage al solicitarlo; Google Maps recibe el destino al abrir una ruta externa. Los mapas y las rutas externas necesitan internet.

Pendiente: validar compilación, dispositivos iOS/Android, precisión de las zonas de llegada, audios MP3, modo offline real, ilustraciones originales por parada y accesibilidad en campo. No se ha desplegado en Vercel.

## Fuentes
- UNESCO: https://whc.unesco.org/en/list/747
- Museo de Colonia: https://www.museoscolonia.com.uy/esp-rebu
- Espacio Portugués: https://visitacolonia.com/listings/museo-espacio-portugues/
- Coordenadas OSM/Mapcarta: https://mapcarta.com/es/N1894012996, https://mapcarta.com/es/N6974190385, https://mapcarta.com/es/N2983902848 (referencia en Calle de los Suspiros), https://mapcarta.com/es/W178905261, https://mapcarta.com/es/N878894496, https://mapcarta.com/es/N2479078392 (referencia cercana a Plaza de Armas), https://mapcarta.com/es/W556082328, https://mapcarta.com/es/N6163511355, https://mapcarta.com/es/W254325075.
- Bastión San Pedro: punto de cámara aproximado en https://commons.wikimedia.org/wiki/File:Basti%C3%B3n_de_San_Pedro_de_Alc%C3%A1ntara-1.jpg

## Hotel y estacionamiento
Dazzler by Wyndham Colonia: Av. Rambla de las Américas 1530. Dirección: https://dazzlercolonia.com/contacto/ ; coordenadas del edificio: https://mapcarta.com/es/W1177915723 . Marcador H independiente de las paradas. Marcador P para auto guardado, persistencia local, referencia opcional, confirmación para reemplazar/borrar y navegación a pie. El guardado rechaza mediciones GPS de más de 50 m de incertidumbre. No sincroniza entre dispositivos. Validar permisos GPS y persistencia en iOS/Android antes del viaje.

### Estacionamiento con foto
Captura desde la cámara trasera (según soporte del navegador), GPS actual tras seleccionar la foto y geocodificación inversa Photon: https://github.com/komoot/photon . Una consulta por acción explícita; servicio público para uso limitado, sin garantía de disponibilidad. Se envían las coordenadas al proveedor, nunca la foto. La dirección y lugar cercano son aproximados; la navegación utiliza siempre las coordenadas. Se conserva el GPS aunque falle la foto o la dirección. La imagen se comprime en el dispositivo a JPEG (máximo 1000 px y 400 KB codificados); se guarda con el GPS y referencia en localStorage. La alternativa sin foto y la referencia manual siguen disponibles. Validar cámara, formatos, permisos y conexión en iOS/Android.

### Tarjetas de paradas y alertas de cercanía
Tarjetas expandibles con fotos de Wikimedia Commons (autor y licencia visibles), acciones por parada y distancia aproximada. Aviso visual persistente mientras haya una parada no visitada a menos de 50 m, con precisión GPS de 40 m o mejor. Dos pulsos de vibración, una vez por parada durante la sesión, solo en páginas de recorrido y con la pestaña visible. La Vibration API requiere interacción previa y soporte del navegador; iOS Safari no la admite. No hay seguimiento en segundo plano garantizado. Las fotos externas necesitan conexión; enlace original si falla la miniatura. Validar en dispositivos reales.

### Ajustes de usabilidad para adultos mayores
Navegación persistente con Inicio, Paseo, Auto y hotel, y Ayuda. El recorrido muestra primero el estado y la acción recomendada; mapa desplegable, foto de referencia y paradas secundarias debajo. Audio iniciado por acción directa, controles de pausa y continuación, transcripción desplegable, progreso y preferencias de texto persistentes. Se puede posponer una parada sin marcarla como visitada. Los avisos de cercanía no cambian la parada seleccionada. No se afirma conformidad WCAG sin pruebas: validar zoom 200 %, lector de pantalla, teclado, permisos, imágenes y navegación en Android/iOS antes del viaje.
