# Itinerarios

Web de **Computer Science Practice** para consultar el plan de estudios de Ingeniería Informática de tu
universidad y registrar tu progreso.

Web: https://computer-science-practice.github.io/itinerarios/

No es una página oficial ni tiene contacto con las universidades: los datos proceden de lo que publica
cada una, con enlace a la guía y fecha de consulta, y la página oficial siempre tiene preferencia.

## Qué hace

- Muestra el plan por cursos y semestres, con las optativas aparte hasta que se eligen, y deja
  elegir el itinerario en las universidades que los tienen.
- De cada asignatura resume el contenido e indica cuáles conviene cursar antes y para cuáles sirve de base. Dice si esa
  relación es necesaria o recomendada según la guía, o si la hemos añadido nosotros.
- Enlaza con las asignaturas de Computer Science Practice que sirven para repasarla y dice qué no tratan. Son un
  complemento: no sustituyen al material de la universidad.
- Cuenta los créditos superados y los pendientes, y calcula una media orientativa.
- Está en español y en inglés; los nombres de las asignaturas se quedan en su idioma oficial.
- Guarda el progreso solo en el navegador, y deja descargarlo y cargarlo en un archivo JSON.

Universidades: Complutense de Madrid, Europea de Madrid, Granada, Internacional de La Rioja (UNIR), Internacional de Valencia (VIU), Málaga, Nacional de Educación a Distancia (UNED), Oberta de Catalunya (UOC), Politécnica de Madrid (UPM), Politècnica de Catalunya (UPC), Politècnica de València (UPV), Salamanca, Sevilla (tres grados) y Zaragoza.

## Estructura

```
src/data/       ← una ficha por universidad y la lista de nuestras asignaturas
src/i18n/       ← textos de la web
src/lib/        ← lectura de las fichas y cálculo del progreso
src/scripts/    ← lo que se ejecuta en el navegador
src/components/ ← tarjeta y detalle de una asignatura
src/pages/      ← elección de universidad y plan
test/           ← pruebas del cálculo y de las fichas
```

Las fichas de `src/data/` se generan con un programa: no se corrigen a mano.

## Trabajar en local

Requiere Node.js 22.23 o posterior.

```sh
npm install
npm run dev     # http://localhost:4321/itinerarios/
npm test        # pruebas
npm run build   # compila la web en dist/
```

En local no funcionan los enlaces a la portada y a las asignaturas, que son otras webs.

## Despliegue

Se compila y publica en GitHub Pages en cada push a `main`, con el flujo común de
[toolkit](https://github.com/computer-science-practice/toolkit).

## Licencia

- **Textos** (`src/i18n/` y las explicaciones de `src/data/`): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es)
  ([texto legal](LICENSE-CONTENT)).
- **Código** (el resto): [licencia MIT](LICENSE).
