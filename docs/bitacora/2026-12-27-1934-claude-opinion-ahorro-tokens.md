# Opinión sobre el piloto de ahorro de tokens del WhatsApp (Moca)

**Pedido:** el dueño mandó el plan del piloto (vigilante del cuadro y puerta de rondas sin IA, en sombra solo en Moca) con 5 preguntas. Solo se opinó: **no se cambió nada** y no se envió nada.

**Medido en la base (solo lectura, 14 días, 13–26 dic, de 8:00 a 19:00, rondas de 10 min simuladas):**

| Puerta | Moca | Las 4 líneas conectadas |
|---|---|---|
| «Hay alguien esperando más de 15 min» (la del plan) | evita 7 % de las rondas | evita 0 % |
| «Hay una espera nueva desde la ronda anterior» | evita 52 % | evita 4 % |

- Límites: no distingue un «Ok» de cierre y solo cubre las 4 líneas conectadas al taller; el plan habla de 7 números.
- Según las cifras del plan, el horario nocturno y el ejecutor del cuadro son ~92 % de las activaciones (798 de 864). Activaciones no es lo mismo que tokens.
- La base del taller ya recibe cada mensaje al momento (`whatsapp-webhook`), así que la señal de mensajes nuevos existe sin sondear Zernio.

**Recomendado:** (1) rondas solo en horario; (2) que el cuadro avise al guardar, o revisarlo dentro de cada ronda; (3) no usar el archivo de casos ejecutados como señal: solo cambia después de ejecutar; (4) acortar lo que lee cada ronda; (5) decidir por casos perdidos, no por la peor espera.
**Pendiente:** decisión del dueño.
