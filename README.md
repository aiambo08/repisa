# Repisa

Una biblioteca personal en 3D para guardar los libros que lees y lo que te llevas de ellos.

- Es una página estática, sin compilación. Para probarla en local: `python3 -m http.server` y abre `http://localhost:8000`.
- Los libros, las notas y las fotos se guardan solo en el navegador de quien la usa (IndexedDB).
- Los datos y las portadas de los libros vienen de [Open Library](https://openlibrary.org). Solo se le envía el texto de cada búsqueda, el título y autor o el ISBN.
- Las letras se sirven desde la propia web, en `letras`, con sus licencias OFL.
- El 3D usa [three.js](https://threejs.org), incluido en `vendor` con su licencia MIT.
