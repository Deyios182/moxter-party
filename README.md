# 🧸🧨 Monster Party! — MVP Fase 1 (Dinamita de Peluche)

Juego web multijugador estilo *Party Game* (inspirado estéticamente en *Happy Tree Friends* + *Party Animals*) construido con **React + TypeScript + Vite + Tailwind CSS**, motor **HTML5 Canvas 2D procedural** y arquitectura **Host-Authoritative** sobre **Firebase v10+ (Auth + Realtime Database)**.

## 🚀 Cómo Ejecutar

1. Instala dependencias (ya instaladas en este workspace):
   ```bash
   npm install
   ```
2. *(Opcional pero recomendado para multijugador online)* Copia `.env.example` a `.env` y rellena tus claves `VITE_FIREBASE_*` desde Firebase Console:
   - Habilita **Authentication → Sign-in method → Anónimo** (y opcionalmente **Google**).
   - Crea una instancia de **Realtime Database** y usa estas reglas recomendadas para desarrollo/MVP:
     ```json
     {
       "rules": {
         "rooms": {
           "$roomCode": {
             ".read": "auth != null",
             ".write": "auth != null"
           }
         }
       }
     }
     ```
   > **Nota:** Si ejecutas el proyecto antes de crear `.env`, se activa automáticamente el **Modo Local Multitab** (`BroadcastChannel` + `localStorage`) con exactamente la misma estructura de datos para que puedas probar salas entre varias pestañas del navegador o contra Bots de Peluche al instante.
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
