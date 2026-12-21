# Gym

App para registrar tus entrenamientos desde el celular. Funciona sin señal y guarda todo en tu teléfono.

## Qué hace
- **Hoy**: la pantalla de inicio. Te dice qué rutina toca (o que descansas), tu racha de entrenos seguidos (los días de descanso de tu plan no la cortan), cómo vas en la semana, qué ejercicios te toca subir de peso, el resumen de lo que hiciste hoy y tu historial: totales, últimos 30 días, último récord y un calendario de las últimas 4 semanas.
- **Entrenar más ligero**: durante el entreno solo está abierto el ejercicio en el que vas; los demás quedan en una línea con su avance. Al terminar todas las series de uno, se abre el siguiente.
- **Plan semanal**: cada día de la semana tiene su rutina (empieza como Lun Push, Mar Pull, Mié Legs, Vie Chest/back/abs; cámbialo en "Editar semana base"). Si un día no puedes, "Hoy no puedo" pasa esa rutina a mañana y recorre las siguientes un día hasta tu próximo descanso. Si ayer no registraste la rutina que tocaba, la app te ofrece recorrer desde ayer.
- **Tus 4 rutinas precargadas** (Push, Pull, Legs, Chest/back/abs) con los pesos de tu última vez. Puedes renombrar, agregar, quitar y reordenar ejercicios, y cambiar el número de series.
- **Registro por serie**: peso × reps con botones − / +, y "Anterior" para ver lo que hiciste la vez pasada.
- **kg o lb**: cada ejercicio tiene su unidad (toca el botón kg/lb en el ejercicio). En Ajustes eliges la unidad preferida o pasas todo a kg o a lb.
- **Temporizador de descanso**: arranca solo al marcar ✓, con sonido al terminar (90 s por defecto, configurable por ejercicio).
- **Récords**: marca PR cuando superas tu mejor 1RM estimado.
- **Progreso**: peso, % de grasa, grasa visceral, masa muscular y medidas con gráficas, fotos de progreso y comparador lado a lado.
- **Diagnóstico por tendencia**: compara tus últimas 4 semanas (fuerza en tus cargas, peso, grasa, grasa visceral, masa muscular y cintura) y te dice si vas bien o si conviene cambiar algo.
- **Sugerencias sin internet**: cuándo subir peso, ejercicios estancados, músculos con poco volumen y desbalances. Para un análisis más profundo, "Copiar resumen para Claude" y pégalo en tu chat.
- **Respaldo**: automático en tu Google Drive cuando hay señal (fotos opcionales), y también exportar e importar un archivo.

## Publicar con GitHub Pages
1. En tu repositorio `JM05/gym-app` (debe ser público para que GitHub Pages funcione gratis), sube estos archivos sueltos, todos en la raíz, sin carpetas: `index.html`, `sw.js`, `manifest.json`, `sync-apps-script.gs`, `README.md`, `icon-192.png`, `icon-512.png`. El zip no hace falta subirlo.
2. En el repositorio entra a **Settings → Pages**. En "Branch" elige `main` y la carpeta `/ (root)`, y guarda.
3. En un par de minutos queda en `https://jm05.github.io/gym-app/`.
4. Ábrela en Safari del iPhone → Compartir → **Agregar a inicio**. Ábrela una vez con señal; desde ahí funciona sin internet.

El repositorio es público, pero tus datos no están ahí: viven en tu celular y en tu Drive. La URL del script y la clave solo se guardan en la app, nunca en el repositorio.

## Respaldo en Google Drive (opcional)
Funciona como tus apps de dinero, hábitos y GRE: un script de Google en tu propia cuenta guarda tus datos en tu Drive.

Cómo queda la carpeta **GYM App** en tu Drive:
- **Apps Script** del gym (lo creas tú en el paso 1).
- **git files**: copia de todos los archivos del repositorio, para tener a la mano la última versión.
- **Data**: `gym-datos.json` (tus datos al día), `gym-datos-dia-anterior.json`, una copia por semana `gym-AAAA-semanaNN.json` (se conservan las últimas 12) y la carpeta `fotos` si activas su respaldo.

Instalación:
1. En Drive, entra a la carpeta **GYM App** → **Nuevo → Más → Google Apps Script**. Ponle de nombre "Gym respaldo".
2. Borra el código que trae y pega el de `sync-apps-script.gs`. También puedes copiarlo desde la app: **Ajustes → Copiar el código del script**. Guarda.
3. Arriba, en el selector de funciones, elige **crearClave** y presiona **Ejecutar**. Google te pide permiso para usar tu Drive; como el script es tuyo, aparece "Google no verificó esta app": entra a *Configuración avanzada* → *Ir a Gym respaldo*. En el registro de ejecución aparece `Tu clave: ...`. Cópiala.
4. **Implementar → Nueva implementación** → tipo **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**. Implementa y copia la URL que termina en `/exec`.
5. En la app: **Ajustes → Respaldo en Google Drive**. Usa **Pegar** en cada campo (URL y clave) y toca **Conectar**. Lo que pegas se guarda aunque salgas de la app a copiar el otro dato. Con **Copiar URL** y **Copiar clave** los pasas a otro celular.

Cómo se comporta:
- Sin señal registras normal y todo se guarda en el celular. Cuando vuelve la señal, los cambios suben solos (al terminar un entrenamiento, al abrir la app o al recuperar señal).
- Las fotos son opcionales: activa "Respaldar también las fotos" en Ajustes. Mejor con wifi la primera vez.
- Si cambias de celular, instala la app, conecta el mismo script y la app te ofrece traer tu respaldo.
- Si Drive y el celular no coinciden, la app te pregunta cuál conservar.
- Si actualizas el script: pega el código nuevo, guarda y ve a **Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar**. Así la URL y la clave no cambian.

Nota para quien edite la app: `index.html` trae una copia del script dentro de `<script id="gs-code">` para el botón "Copiar el código del script". Si cambias `sync-apps-script.gs`, actualiza también esa copia.

## Actualizar
Cuando cambies archivos, sube el número en `sw.js` (ahora está en `gym-v5`; la siguiente sería `gym-v6`). El celular baja la versión nueva la siguiente vez que abras la app con señal, y la usa a partir de la apertura siguiente.

## A tener en cuenta
- Si no conectas Drive, tus datos viven solo en ese celular: si borras la app de inicio o los datos de Safari, se pierden. Conecta Drive o exporta un respaldo de vez en cuando.
- En iPhone no hay vibración (Safari no la permite); el aviso es con sonido y un destello. Si sales de la app o bloqueas la pantalla, el sonido no llega, pero el tiempo sigue contando bien al volver. La opción "Mantener la pantalla encendida" ayuda.
- Los rangos de repeticiones de cada ejercicio los puse yo como punto de partida; ajústalos tocando el ejercicio.
