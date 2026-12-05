# Checklist de seguridad — Puerto A&M
Leyenda: [I] Imprescindible · [R] Recomendable · [O] Opcional para el futuro

## Configuración inicial
- [ ] [I] 2FA en Google, bancos, Hostinger, Supabase, OpenRouter, GitHub, Claude, ChatGPT
- [ ] [I] Administrador de contraseñas con todas las cuentas
- [ ] [I] Clave de cifrado de n8n (N8N_ENCRYPTION_KEY) guardada en el gestor
- [ ] [I] Claves de API solo en Credentials de n8n / servidor
- [ ] [I] RLS activo en todas las tablas de Supabase; secret key fuera del frontend
- [ ] [I] Webhooks de n8n con autenticación
- [ ] [R] Proyectos Supabase separados: prod y lab
- [ ] [R] Una API key de OpenRouter por uso, con límite de crédito
- [ ] [R] Privacidad de OpenRouter: sin entrenamiento; ZDR para datos reales
- [ ] [O] Passkeys / llaves físicas

## Semanal (10 min)
- [ ] [R] Ejecuciones fallidas en n8n
- [ ] [R] Consumo en OpenRouter (Activity)

## Mensual (30 min)
- [ ] [I] Exportar workflows de n8n y dump de Supabase; guardar fuera de Supabase
- [ ] [R] Actualizar n8n después del respaldo
- [ ] [R] Revisar uso del plan Free de Supabase
- [ ] [R] Revisar apps conectadas a Google y accesos temporales
- [ ] [O] Prueba de restauración (trimestral)

## Ante una incidencia
1. Contener: revocar clave / cerrar sesiones / cambiar contraseña
2. Evaluar qué se expuso
3. Recuperar desde respaldo
4. Avisar a bancos si hay riesgo financiero
5. Registrar en docs/troubleshooting/INCIDENTES.md
