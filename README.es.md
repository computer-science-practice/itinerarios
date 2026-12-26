# Itinerarios

Web de **Computer Science Practice** para ver el plan de estudios de Ingeniería Informática de tu
universidad y marcar lo que llevas hecho. Está en construcción y todavía no se ha publicado.

No es una página oficial de ninguna universidad: los datos salen de lo que publica cada una, con enlace
a la guía y fecha de consulta, y siempre manda lo que diga la universidad.

## Qué hace

- Muestra el plan por cursos y semestres, con las optativas aparte hasta que se eligen, y deja
  elegir el itinerario en las universidades que los tienen.
- De cada asignatura explica de qué va, cuáles conviene haber hecho antes y cuáles abre. Dice si esa
  relación es necesaria o recomendada según la guía, o si la hemos añadido nosotros.
- Enlaza con las asignaturas de Computer Science Practice que sirven para repasarla y dice qué no tratan. Son un
  complemento: no sustituyen al material de la universidad.
- Cuenta los créditos hechos y los que quedan, y calcula una media orientativa.
- Guarda el progreso solo en el navegador, y deja descargarlo y cargarlo en un archivo JSON.

Universidades: Málaga, Nacional de Educación a Distancia, Oberta de Catalunya y Salamanca.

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

## Licencia

- **Textos** (`src/i18n/` y las explicaciones de `src/data/`): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es)
  ([texto legal](LICENSE-CONTENT)).
- **Código** (el resto): [licencia MIT](LICENSE).
