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
Mapa Leaflet/OSM, GPS en primer plano, enlaces de navegación a pie, diez historias narradas por Web Speech API, alternativa de lectura, cámara y disparo experimental por GPS + brújula, progreso local y ayuda. Los puntos aproximados están marcados en el dataset. No hay reconocimiento visual del monumento: la orientación no prueba identidad. La reproducción automática puede estar bloqueada por el navegador; siempre existe control manual. No se guardan ni suben imágenes o posiciones. Los mapas y las rutas externas necesitan internet.

Pendiente: validar compilación, dispositivos iOS/Android, precisión de las zonas de llegada, audios MP3, modo offline real, ilustraciones originales por parada y accesibilidad en campo. No se ha desplegado en Vercel.

## Fuentes
- UNESCO: https://whc.unesco.org/en/list/747
- Museo de Colonia: https://www.museoscolonia.com.uy/esp-rebu
- Espacio Portugués: https://visitacolonia.com/listings/museo-espacio-portugues/
- Coordenadas OSM/Mapcarta: https://mapcarta.com/es/N1894012996, https://mapcarta.com/es/N6974190385, https://mapcarta.com/es/N2983902848 (referencia en Calle de los Suspiros), https://mapcarta.com/es/W178905261, https://mapcarta.com/es/N878894496, https://mapcarta.com/es/N2479078392 (referencia cercana a Plaza de Armas), https://mapcarta.com/es/W556082328, https://mapcarta.com/es/N6163511355, https://mapcarta.com/es/W254325075.
- Bastión San Pedro: punto de cámara aproximado en https://commons.wikimedia.org/wiki/File:Basti%C3%B3n_de_San_Pedro_de_Alc%C3%A1ntara-1.jpg
