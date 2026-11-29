# Altum-Lumen-S.A.C.
Altum Lumen es un ecosistema de servicios integrales: impulsa proyectos con visión desde la idea hasta la ejecución; fortalece educación con posgrado y actualización; y brinda respaldo legal y contable a personas, empresas e instituciones públicas y privadas, para que crezcan con seguridad y resultados. Somos Altum Lumen, excelencia que transforma.

## Publicaciones y directorio

Las páginas de Documentos legales y el Directorio se generan a partir de `data/publicaciones.json` y `data/directorio.json`. Registra allí solo los datos y PDF destinados a publicación. `issuedOn` es la fecha de emisión del acto.

El contenido de la portada y las páginas corporativas está en `scripts/portal-pages.cjs`. Ejecuta `node scripts/build-institucional.cjs` para regenerar el portal, el catálogo, el directorio y los actos recientes de la portada. Ejecuta `node scripts/build-institucional.cjs --check` antes de subir los cambios a GitHub Pages.

En el directorio, cada cargo tiene un identificador estable y un orden según la estructura orgánica. Conserva el campo `id` de los cargos publicados para que sus fichas sigan accesibles desde sus enlaces. En `designation` registra el código y el artículo del acto que sustenta cada cargo.

## Gestor del portal (SGD)

La opción de Inicio se habilita para cuentas responsables de OIII al conectar el puente con GitHub. El registro de solicitudes, resultados y motivos de retiro permanece en la hoja interna `PUBLICACIONES_SGD`. La fecha pública sigue siendo la de emisión.

Para instalar, integrar `sgd-apps-script/PublicacionesPortal.gs` en el código activo mediante `node scripts/integrar-publicaciones-sgd.cjs <codigo-activo> <codigo-integrado>`. Conservar el despliegue `/exec` y el archivo nativo `Index.html` y trasladar a este último los cambios de la interfaz si también se ofrece acceso directo desde Apps Script. El integrador valida los puntos de inserción y rechaza una ruta POST existente para evitar reemplazarla.

Usar una GitHub App instalada solo en este repositorio, con permisos de escritura en Contents. En las propiedades privadas de Apps Script configurar `ALTUM_PORTAL_APP_ID`, `ALTUM_PORTAL_INSTALLATION_ID`, `ALTUM_PORTAL_APP_KEY` (PEM PKCS#8) y `ALTUM_PORTAL_WORKER_KEY` (secreto aleatorio de al menos 32 bytes). La misma clave del proceso va en Secrets de Actions y la URL vigente en la variable `ALTUM_PORTAL_ENDPOINT`. La publicación debe usar el despliegue existente desde `main`.

El botón importa un JSON con `code` y al menos `article1` o `summary`. Opcionalmente acepta `issuedOn` para comprobar la fecha. Los datos del acto y el PDF se toman del SGD. Ejecutar `node tests/sgd-publications.cjs` y `node scripts/build-institucional.cjs --check` al integrar.

El retiro actúa sobre las publicaciones gestionadas por el módulo. El portal vigente deja de servir sus PDF y su ficha. El expediente y los originales permanecen en el SGD. Las revisiones de un repositorio público pueden conservar copias anteriores.
