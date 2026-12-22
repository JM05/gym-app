# Gym

App para registrar tus entrenamientos desde el celular. Funciona sin señal y guarda todo en tu teléfono.

## Qué hace
- **Hoy**: la pantalla de inicio, con una frase que cambia cada día. Te dice qué rutina toca (o que descansas), tu racha de entrenos seguidos (los días de descanso de tu plan no la cortan), cómo vas en la semana, qué ejercicios te toca subir de peso, el resumen de lo que hiciste hoy y tu historial: totales, últimos 30 días, último récord y un calendario de las últimas 4 semanas.
- **Entrenar más ligero**: durante el entreno solo está abierto el ejercicio en el que vas; los demás quedan en una línea con su avance. Al terminar todas las series de uno, se abre el siguiente.
- **Plan semanal**: eliges qué días entrenas y el orden de tus rutinas (Push, Pull, Legs, Chest/back/abs). Cada semana las rutinas se acomodan en ese orden sobre tus días de entreno. Si descansas un día ("Hoy no puedo" o tocando el día), las que siguen se recorren un día y tu próximo descanso pasa a ser de entreno. Si entrenas un día de descanso, las que siguen se adelantan. Si deshaces el cambio, todo regresa como estaba, sin rutinas repetidas. Se edita en "Editar semana base".
- **Tus 4 rutinas precargadas** (Push, Pull, Legs, Chest/back/abs) con los pesos de tu última vez. Puedes renombrar, agregar, quitar y reordenar ejercicios, y cambiar el número de series.
- **Registro por serie**: peso × reps con botones − / +, y "Anterior" para ver lo que hiciste la vez pasada.
- **kg o lb**: cada ejercicio tiene su unidad (toca el botón kg/lb en el ejercicio). En Ajustes eliges tu unidad preferida de una lista, y la app te pregunta si también quieres pasar todos los ejercicios a esa unidad.
- **Temporizador de descanso**: arranca solo al marcar ✓, con sonido al terminar (90 s por defecto, configurable por ejercicio).
- **Récords**: marca PR cuando superas tu mejor 1RM estimado.
- **Progreso**: peso, IMC (lo capturas tú), % de grasa, grasa visceral, músculo esquelético, metabolismo en reposo y medidas, con gráficas. Al registrar te pide 4 fotos (frente, lado derecho, lado izquierdo y espalda; cada una opcional) y puedes compararlas lado a lado.
- **Diagnóstico por tendencia**: compara tus últimas 4 semanas (fuerza en tus cargas, peso, grasa, grasa visceral, músculo esquelético y cintura) y te dice si vas bien o si conviene cambiar algo.
- **Sugerencias sin internet**: cuándo subir peso, ejercicios estancados, músculos con poco volumen y desbalances. Cada semana se guardan solas (se ven en Progreso → Semanas anteriores y se respaldan en Drive). "Copiar resumen para Claude" incluye las últimas 8 semanas para revisarlas en tu chat.
- **Respaldo**: sincronización automática de tus datos con tu Google Drive cuando hay señal. Las fotos se suben solo cuando tú lo pides.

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
- **Data**: `gym-datos.json` (tus datos al día), `gym-datos-dia-anterior.json`, una copia por semana `gym-AAAA-semanaNN.json` (se conservan las últimas 12) y la carpeta `Photos` con tus fotos: una carpeta por semana en que las subes (por ejemplo `Photos/2026-semana52`, solo se crea si esa semana subes alguna), con nombres como `2026-12-22_frente_ab12cd34.jpg`.
  También `Resúmenes/gym-resumen-AAAA-semanaNN.md`: el resumen para Claude de cada semana, que la app guarda sola al sincronizar (se reemplaza durante la semana, así queda el más reciente). Puedes pedirle a Claude "revisa mi semana" y lo lee directo de tu Drive.

Instalación:
1. En Drive, entra a la carpeta **GYM App** → **Nuevo → Más → Google Apps Script**. Ponle de nombre "Gym respaldo".
2. Borra el código que trae y pega el de `sync-apps-script.gs`. También puedes copiarlo desde la app: **Ajustes → Respaldo en Google Drive → Copiar el código del script**. Guarda.
3. Arriba, en el selector de funciones, elige **crearClave** y presiona **Ejecutar**. Google te pide permiso para usar tu Drive; como el script es tuyo, aparece "Google no verificó esta app": entra a *Configuración avanzada* → *Ir a Gym respaldo*. En el registro de ejecución aparece `Tu clave: ...`. Cópiala.
4. **Implementar → Nueva implementación** → tipo **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**. Implementa y copia la URL que termina en `/exec`.
5. En la app: **Ajustes → Respaldo en Google Drive**, pega la URL y la clave y toca **Conectar**. Lo que pegas se guarda aunque salgas de la app a copiar el otro dato.

Cómo se comporta:
- Una vez conectado, Ajustes muestra el estado ("Al día con tu Drive") y tres botones: **Sincronizar ahora**, **Guardar y cerrar** y **Desconectar**.
- Se sincroniza solo al abrir la app y unos segundos después de cada cambio, cuando hay señal. Durante un entreno espera a que lo termines.
- **Sincronizar ahora** junta los dos lados: sube lo nuevo de este celular y trae lo nuevo de Drive. Los entrenos y medidas de ambos lados se conservan; lo que borras en uno se borra en el otro; para rutinas, plan y ajustes gana la versión más reciente.
- **Guardar y cerrar** sincroniza y te confirma que ya puedes cerrar la app. También está arriba en la pantalla Hoy.
- Sin señal registras normal y todo se guarda en el celular; se sube cuando vuelve la señal.
- Las fotos nunca se suben solas, para no gastar datos móviles (una app instalada en iPhone no puede saber si estás en wifi o en datos). Cuando estés en wifi, toca **Subir fotos ahora** en Progreso → Fotos: sube las que falten y baja las que estén en Drive y no tengas en ese celular. Si borras una foto, se borra también en Drive en la siguiente sincronización.
- En un celular nuevo, instala la app y conecta el mismo script: trae tus datos de Drive.
- Si actualizas el script: pega el código nuevo, guarda y ve a **Implementar → Gestionar implementaciones → lápiz → Versión: Nueva versión → Implementar**. Así la URL y la clave no cambian.

Nota para quien edite la app: `index.html` trae una copia del script dentro de `<script id="gs-code">` para el botón "Copiar el código del script". Si cambias `sync-apps-script.gs`, actualiza también esa copia.

## Actualizar
Cuando cambies archivos, sube el número en `sw.js` (ahora está en `gym-v11`; la siguiente sería `gym-v12`). El celular baja la versión nueva la siguiente vez que abras la app con señal, y la usa a partir de la apertura siguiente.

## A tener en cuenta
- Si no conectas Drive, tus datos viven solo en ese celular: si borras la app de inicio o los datos de Safari, se pierden. Conecta Drive para no perderlos.
- En iPhone no hay vibración (Safari no la permite); el aviso es con sonido y un destello. Si sales de la app o bloqueas la pantalla, el sonido no llega, pero el tiempo sigue contando bien al volver. La opción "Mantener la pantalla encendida" ayuda.
- Los rangos de repeticiones de cada ejercicio los puse yo como punto de partida; ajústalos tocando el ejercicio.
