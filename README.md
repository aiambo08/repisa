# Repisa

Una biblioteca personal en 3D para guardar los libros que lees y lo que te llevas de ellos.

- Es una página estática, sin compilación. Para probarla en local: `python3 -m http.server` y abre `http://localhost:8000`.
- Los libros, las notas y las fotos se guardan solo en el navegador de quien la usa (IndexedDB).
- Sincronización opcional entre dispositivos con Firebase (`nube.js`): se activa al rellenar `nube-config.js` y publicar las reglas de `firestore.rules`. Sin eso, todo funciona solo en el navegador.
- Los datos y las portadas de los libros vienen de [Open Library](https://openlibrary.org). Solo se le envía el texto de cada búsqueda, el título y autor o el ISBN.
- Las letras se sirven desde la propia web, en `letras`, con sus licencias OFL.
- El 3D usa [three.js](https://threejs.org), incluido en `vendor` con su licencia MIT.
- Los libros de ejemplo son clásicos en español de dominio público, con cubiertas dibujadas para esta web. Desaparecen al añadir el primer libro propio.
- En cada balda hay como mucho un libro de cara. Cambia cada día y se puede quitar desde el menú.
- Escanear subrayados (`escaner.js`, `pagina.js`, `lector.js`): aplana la foto de una página, encuentra lo subrayado a lápiz y lo pasa a texto. Todo ocurre en el dispositivo; las fotos no se envían ni se guardan. La lectura usa [Tesseract.js](https://github.com/naptha/tesseract.js), incluido en `vendor/tesseract` con su licencia Apache 2.0.
