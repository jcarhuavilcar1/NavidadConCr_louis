# Amigos CR_LOUIS · versión web (diseño original)

Mismo diseño que el proyecto original (aurora, árbol, nevada, tarjetas), en HTML/CSS/JS puro.
Único cambio funcional: el código de invitación se reemplazó por verificación con DNI.

## Abrir en Visual Studio Code
1. Archivo → Abrir carpeta… y elige esta carpeta.
2. Instala la extensión **Live Server** (VS Code la sugiere).
3. Clic derecho en `index.html` → **Open with Live Server**.
Necesitas internet para cargar la tipografía y los íconos (CDN).

## Cómo entra la gente
Cualquier persona escribe su DNI (8 dígitos) y su nombre, y ve un saludo simple. El mensaje especial está cifrado en `amigos.js` y solo se abre con el DNI de la amiga destacada; sin él no se puede leer ni siquiera mirando el código. Anfitrión: configurado en amigos.js.

## Agregar amigos reales
Abre `agregar-amigo.html`, genera la línea y pégala en `amigos.js` (el DNI no queda escrito). Borra los de prueba y cambia el PIN ahí mismo.

Importante: al abrir `index.html`, el archivo que se carga es el `amigos.js` que está en esta misma carpeta (`web2/amigos.js`). Si trabajas con el ZIP externo, no edites únicamente la copia que está fuera de `web2`.

## Límites
- Sin servidor: las notas se guardan en el navegador de cada persona (localStorage) y no se comparten entre dispositivos. Para un muro compartido usa `amigosmuro-project.zip`.
- La verificación corre en el navegador; sirve como puerta entre amigos, no para datos sensibles.
- No se consulta RENIEC: validar = que el DNI esté en tu lista.
