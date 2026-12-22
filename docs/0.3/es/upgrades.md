# Copias y actualizaciones

Conserva juntos la base de datos, los archivos y la clave de aplicación cuando traslades o actualices una comunidad.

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

Usa una instalación aislada con la revisión anotada y volúmenes vacíos. Inicia solo Postgres con `docker compose up -d postgres`. Antes de que Ground arranque y aplique migraciones, restaura el volcado con `pg_restore` en la base vacía de Ground. Devuelve el contenido de `storage` a `/app/storage` con permiso de escritura para el usuario del contenedor y recupera la clave original. Mantén aisladas las integraciones salientes. Para probar el acceso, conserva el mismo origen en un entorno aislado o usa la [recuperación](account.md) en la copia con su nueva dirección. Comprueba notas y adjuntos antes de dar la copia por buena.

## Aplicar una actualización {#upgrade}

Lee las notas de la revisión elegida y compara su archivo Compose y opciones de entorno. Tras probar el cambio en una copia, cambia a esa revisión en la carpeta original y vuelve a compilar.

```sh
docker compose up --build -d
docker compose ps
docker compose logs --tail=80 ground
```

Comprueba el inicio de sesión, una nota guardada, un adjunto y una lectura del agente. Las migraciones se aplican al arrancar. Si el código anterior no admite el esquema migrado, recupera la revisión y la copia correspondientes. Restaurar una copia descarta los cambios posteriores.
