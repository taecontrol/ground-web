# Copias y actualizaciones

Conserva juntos la base de datos, los archivos y la clave de aplicación cuando traslades o actualices una comunidad.

## Antes de iniciar Ground 0.4.1 {#search}

Revisa `SEMANTIC_SEARCH_ENABLED` en `.env` antes de actualizar. La búsqueda por significado viene desactivada. Si ya tienes el valor `true` y un proveedor configurado, Ground puede empezar a enviarle los títulos y el texto de las notas existentes y nuevas de todos los Espacios, incluso los de solo miembros. El proveedor también puede recibir las consultas de las personas mientras escriben y las de los agentes.

Para posponer el envío, establece `SEMANTIC_SEARCH_ENABLED=false` antes de iniciar la nueva versión. La búsqueda por palabras sigue funcionando. Avisa a los miembros antes de [activar la búsqueda por significado](configuration.md).

## Crear una copia {#backup}

Anota la revisión de Git en uso y acuerda una pausa del servicio. Con Compose por defecto, detén Ground y deja Postgres activo. Usa una carpeta privada nueva para cada copia.

```sh
umask 077
mkdir backup && docker compose stop ground &&
docker compose exec -T postgres pg_dump -U ground -Fc ground > backup/ground.dump &&
docker compose cp ground:/app/storage backup/storage &&
cp .env backup/.env &&
git rev-parse HEAD > backup/revision
```

Si falla un paso, comprueba si Ground quedó detenido. Conserva los volúmenes originales y resuelve el error antes de actualizar. Reinicia el servicio sin cambios con `docker compose start ground`. Protege la copia igual que la base en uso. Nunca ejecutes `docker compose down -v` si necesitas conservar los datos.

## Probar la recuperación {#restore}

Usa una copia aislada con la revisión anotada. En el `.env` de la copia, asigna a `COMPOSE_PROJECT_NAME` un nombre libre como `ground-test` para que Compose cree volúmenes separados. Si usas el mismo servidor, elige un puerto libre en el `compose.yaml` de la copia, por ejemplo `127.0.0.1:8001:8000`, y ajusta `APP_URL`. Confirma el nombre del proyecto con `docker compose config | grep '^name:'` antes de iniciar los servicios.

Inicia solo Postgres con `docker compose up -d postgres`. Antes de que Ground arranque y aplique migraciones, restaura el volcado con `pg_restore` en la base vacía de Ground. Devuelve el contenido de `storage` a `/app/storage` con permiso de escritura para el usuario del contenedor y recupera la clave original. Bloquea las conexiones salientes de la copia antes de iniciar Ground para evitar que envíe webhooks reales. Para probar el acceso, usa el mismo protocolo, servidor y puerto en una red aislada o usa la [recuperación](account.md) en la copia con su nueva dirección. Comprueba notas y adjuntos antes de dar la copia por buena.

## Aplicar una actualización {#upgrade}

Lee las [notas de la versión 0.4.1](https://github.com/taecontrol/ground/releases/tag/v0.4.1) y compara el archivo Compose y las opciones de entorno. Si actualizas desde una versión anterior a la 0.4.0, lee también las [notas de la versión 0.4.0](https://github.com/taecontrol/ground/releases/tag/v0.4.0). Prueba la actualización en una copia aislada. Luego ejecuta estos comandos en la carpeta original del proyecto y conserva tu `APP_KEY`.

Detén todas las instancias de Ground que escriben en la misma base de datos antes de actualizar. Las versiones anteriores a la 0.4.0 no registran los cambios de orden. Mantén esas instancias detenidas durante la migración y arráncalas solo cuando todas usen la nueva versión.

```sh
git fetch --tags &&
git switch --detach v0.4.1 &&
docker compose config | grep '^[[:space:]]*SEMANTIC_SEARCH_ENABLED:'
```

Una variable exportada en la terminal tiene prioridad sobre `.env`. Si falla algún comando o falta el valor, detente y revisa la configuración. Para mantener desactivada la búsqueda por significado, confirma que el resultado diga `"false"`. Si dice `"true"`, ejecuta `unset SEMANTIC_SEARCH_ENABLED`, asigna el valor `false` en `.env` y vuelve a comprobarlo. Cuando confirmes el valor, inicia Ground en la misma terminal.

```sh
docker compose up --build -d &&
docker compose ps &&
docker compose logs --tail=80 ground
```

Si actualizas desde una versión anterior a la 0.4.0, Ground guarda al arrancar el orden que veías en cada columna. Compara el tablero antes y después de actualizar. Comprueba el inicio de sesión, una nota guardada, un adjunto y una lectura del agente. Para volver a la versión anterior, restaura también la copia previa a la migración. Restaurar una copia descarta los cambios posteriores.
